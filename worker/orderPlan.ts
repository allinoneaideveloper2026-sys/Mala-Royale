// The rules for placing an order, run on the server. Pure logic: it is given what the database holds and returns
// what to write, so it can be tested without a database. Prices, offers, courier rules and stock all come from
// the database here; whatever the browser says about them is ignored (except the total the customer saw, which must still match).
import { isAddressComplete } from '../src/domain/address';
import { bestDiscount, parseRules } from '../src/domain/discounts';
import { designKind, itemCodeWithKuchu, lineRegularPrice, lineUnitPrice } from '../src/domain/kuchu';
import { newConsent } from '../src/domain/notifications';
import { PAID_HELP, isProofUrl, isValidUtr } from '../src/domain/paymentProof';
import { customCount, customPrep } from '../src/domain/custom';
import { evaluateCourierRules, DEFAULT_SHIPPING, type ShippingConfig } from '../src/domain/shipping';
import type { CustomerAddress, KuchuDesign, Order, PaymentRecord, Product } from '../src/domain/types';

export class OrderError extends Error {}

export interface OrderRequest {
  items: Array<{ productId: string; quantity: number; kuchuId?: string; fallId?: string }>;
  expectedTotal: number;
  discountAmount: number;
  address: CustomerAddress;
  courierNoticeAccepted: boolean;
  /** Needed when the bag has custom work: the customer accepts no return and no exchange. */
  customNoticeAccepted?: boolean;
  utr: string;
  screenshotUrl: string;
  proofFingerprint?: string;
  proofCheck?: Record<string, unknown>;
  consent?: { email: string; whatsapp: string; consentEmail: boolean; consentWhatsapp: boolean; consentPromos: boolean };
}

export interface PlanInput {
  uid: string;
  now: Date;
  orderId: string;
  paymentId: string;
  request: OrderRequest;
  products: Map<string, Product>;
  kuchu: Map<string, KuchuDesign>;
  discountSettings: unknown;
  shippingSettings: Record<string, unknown> | undefined;
  customerId?: string;
  recentOrders: Order[];
  utrAlreadyUsed: boolean;
  proofAlreadyUsed: boolean;
}

export interface OrderPlan { order: Order; stock: Array<{ productId: string; quantity: number }> }

const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '');

export function planOrder(input: PlanInput): OrderPlan {
  const { request, uid, products, kuchu } = input;
  if (!request.courierNoticeAccepted) throw new OrderError('Courier charge notice must be accepted prior to order placement.');
  if (typeof request.utr !== 'string' || !isValidUtr(request.utr)) throw new OrderError('Enter the 12-digit UTR shown in your payment app.');
  if (!Array.isArray(request.items) || request.items.length === 0 || request.items.length > 30) throw new OrderError('Your bag is empty or too large.');
  if (request.screenshotUrl && !isProofUrl(request.screenshotUrl)) throw new OrderError('The payment screenshot link is not valid. Please attach it again.');
  const address = request.address;
  if (!address || typeof address !== 'object' || !isAddressComplete(address)) throw new OrderError('Please complete your delivery address.');
  if (input.utrAlreadyUsed) throw new OrderError('UTR has already been submitted for another order.');
  if (input.proofAlreadyUsed) throw new OrderError('This payment screenshot was already used for another order. Please attach your own payment screenshot.');

  // Every line is rebuilt from the catalogue: only the product, Kuchu and quantity come from the browser.
  const lines: Order['items'] = [];
  for (const asked of request.items) {
    const quantity = Math.floor(Number(asked.quantity));
    if (!(quantity >= 1 && quantity <= 99)) throw new OrderError('Please check the quantity of each item in your bag.');
    const product = products.get(String(asked.productId));
    if (!product) throw new OrderError(`An item in your cart is no longer available. Please refresh the page and try again. ${PAID_HELP}`);
    const design = asked.kuchuId ? kuchu.get(String(asked.kuchuId)) : undefined;
    if (asked.kuchuId && (!design || design.active === false || designKind(design) !== 'KUCHU' || !(product.compatibleKuchuIds || []).includes(String(asked.kuchuId)))) {
      throw new OrderError(`The Kuchu design for "${product.name}" is no longer available. Please choose again. ${PAID_HELP}`);
    }
    const fall = asked.fallId ? kuchu.get(String(asked.fallId)) : undefined;
    if (asked.fallId && (!fall || fall.active === false || designKind(fall) !== 'FALL' || !(product.compatibleKuchuIds || []).includes(String(asked.fallId)))) {
      throw new OrderError(`The zigzag and fall choice for "${product.name}" is no longer available. Please choose again. ${PAID_HELP}`);
    }
    const withKuchu = design ? itemCodeWithKuchu(product.itemCode, design.id) : product.itemCode;
    const code = fall ? itemCodeWithKuchu(withKuchu, fall.id) : withKuchu;
    lines.push({
      productId: product.id, name: product.name, price: lineUnitPrice(product, design, fall), regularPrice: lineRegularPrice(product, design, fall), quantity,
      ...(product.color ? { color: product.color } : {}), ...(code ? { itemCode: code } : {}), ...(product.image ? { image: product.image } : {}),
      ...(design ? { kuchuId: design.id, kuchuName: design.name, kuchuPrice: design.price } : {}),
      ...(fall ? { fallId: fall.id, fallName: fall.name, fallPrice: fall.price } : {}),
    });
  }
  const prep = customPrep(customCount(lines));
  if (prep && request.customNoticeAccepted !== true) throw new OrderError('Please accept that custom work cannot be returned or exchanged before you place the order.');
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const discount = bestDiscount(subtotal, parseRules(input.discountSettings && typeof input.discountSettings === 'object' ? (input.discountSettings as { rules?: unknown }).rules : []), input.now.getTime());
  if ((Number(request.discountAmount) || 0) !== (discount?.amount || 0)) throw new OrderError('The offer on your bag has changed. Please review your bag and try again.');
  const itemTotal = subtotal - (discount?.amount || 0);
  if (Math.abs(itemTotal - Number(request.expectedTotal)) > 0.005) throw new OrderError('Your cart total does not match the current prices. Please check your cart and try again.');

  // Stock: block what was asked for, the moment the order is placed.
  const wanted = new Map<string, number>();
  lines.forEach(line => wanted.set(line.productId, (wanted.get(line.productId) || 0) + line.quantity));
  const stock: OrderPlan['stock'] = [];
  wanted.forEach((requested, productId) => {
    const product = products.get(productId) as Product;
    if (product.status === 'COMING_SOON' || product.status === 'OUT_OF_STOCK') throw new OrderError(`"${product.name}" is not available right now. Please remove it from your cart. ${PAID_HELP}`);
    if (typeof product.quantity !== 'number') return;
    if (product.quantity < requested) {
      throw new OrderError(product.quantity > 0
        ? `Only ${product.quantity} left of "${product.name}". Please lower the quantity in your cart. ${PAID_HELP}`
        : `"${product.name}" has just sold out. Please remove it from your cart. ${PAID_HELP}`);
    }
    stock.push({ productId, quantity: product.quantity - requested });
  });

  const shipping = input.shippingSettings;
  const config: ShippingConfig = {
    ruleAEnabled: shipping ? shipping.ruleAEnabled !== false : DEFAULT_SHIPPING.ruleAEnabled,
    ruleBEnabled: shipping ? shipping.ruleBEnabled !== false : DEFAULT_SHIPPING.ruleBEnabled,
    bangalorePrefixes: shipping && Array.isArray(shipping.bangalorePrefixes) ? shipping.bangalorePrefixes.filter((item): item is string => typeof item === 'string') : DEFAULT_SHIPPING.bangalorePrefixes,
  };
  const courier = evaluateCourierRules({ items: lines.map(line => ({ quantity: line.quantity })), pincode: address.pincode || '', userId: uid, recentOrders: input.recentOrders, config, now: input.now.getTime() });

  const nowIso = input.now.toISOString();
  const proofCheck = request.proofCheck && typeof request.proofCheck === 'object'
    ? Object.fromEntries(Object.entries(request.proofCheck).filter(([key, value]) => key !== 'blocking' && ['string', 'number', 'boolean'].includes(typeof value)))
    : undefined;
  const itemPayment: PaymentRecord = {
    paymentId: input.paymentId, kind: 'ITEM', amount: itemTotal, utr: request.utr.trim(), screenshotUrl: request.screenshotUrl || '', verified: false,
    ...(proofCheck && Object.keys(proofCheck).length ? { proofCheck: proofCheck as never } : {}),
  };
  const consentInput = request.consent;
  const order: Order = {
    orderId: input.orderId, userId: uid, items: lines, itemTotal, stage: 'ORDER_RECEIVED', isWithheld: false, courierNoticeAccepted: true,
    address: { ...address, country: text(address.country, 60).trim() || 'India', consentTimestamp: nowIso },
    itemPayment, createdAt: nowIso, updatedAt: nowIso,
    courierRule: courier.rule, courierWaived: courier.waived, courierRuleReason: courier.reason,
    ...(lines.some(line => line.kuchuId || line.fallId) ? { finalSaleAcceptedAt: nowIso } : {}),
    ...(consentInput ? { consent: newConsent({ email: text(consentInput.email, 120), whatsapp: text(consentInput.whatsapp, 20), consentEmail: consentInput.consentEmail === true, consentWhatsapp: consentInput.consentWhatsapp === true, consentPromos: consentInput.consentPromos === true }, nowIso) } : {}),
    ...(discount ? { discount, subtotal } : {}),
    ...(input.customerId ? { customerId: input.customerId } : {}),
    stockReserved: true,
    ...(prep ? { customPrep: prep, customNoticeAccepted: true } : {}),
  };
  return { order, stock };
}
