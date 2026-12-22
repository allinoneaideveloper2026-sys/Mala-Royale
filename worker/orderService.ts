import type { KuchuDesign, Order, Product } from '../src/domain/types';
import { Aborted, AdminDb, DbError, KeyError, adminToken } from './adminFirestore';
import { OrderError, planOrder, type OrderRequest } from './orderPlan';

const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value.trim()))), byte => byte.toString(16).padStart(2, '0')).join('');
const newId = () => crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Places an order: checks everything against the database and writes the order and the stock change together. */
export async function handleCreateOrder(request: Request, env: { FIREBASE_SERVICE_ACCOUNT?: string; FIREBASE_PROJECT_ID: string }, uid: string): Promise<Response> {
  if (!env.FIREBASE_SERVICE_ACCOUNT) return json({ error: 'Server orders are not set up yet.', code: 'not-configured' }, 501);
  let body: OrderRequest;
  try { body = await request.json() as OrderRequest; } catch { return json({ error: 'Invalid request.' }, 400); }
  if (!body || !Array.isArray(body.items)) return json({ error: 'Invalid request.' }, 400);
  try {
    const db = new AdminDb(env.FIREBASE_PROJECT_ID, await adminToken(env.FIREBASE_SERVICE_ACCOUNT));
    const recent = (await db.whereEquals('orders', 'userId', uid, 50)) as unknown as Order[];
    const productIds = Array.from(new Set(body.items.map(item => String(item.productId))));
    const kuchuIds = Array.from(new Set(body.items.flatMap(item => [item.kuchuId, item.fallId]).filter((id): id is string => Boolean(id)).map(String)));
    const utrKey = typeof body.utr === 'string' ? await hash(body.utr) : '';
    const proofKey = body.proofFingerprint ? await hash(`proof:${body.proofFingerprint}`) : '';
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const transaction = await db.begin();
        const docs = await db.read([
          ...productIds.map(id => `products/${id}`), ...kuchuIds.map(id => `kuchu/${id}`),
          'settings/discounts', 'settings/shipping', `customers/${uid}`, ...(utrKey ? [`paymentReferences/${utrKey}`] : []), ...(proofKey ? [`paymentReferences/${proofKey}`] : []),
        ], transaction);
        const products = new Map<string, Product>(); productIds.forEach(id => { const data = docs.get(`products/${id}`); if (data) products.set(id, { ...data, id } as unknown as Product); });
        const kuchu = new Map<string, KuchuDesign>(); kuchuIds.forEach(id => { const data = docs.get(`kuchu/${id}`); if (data) kuchu.set(id, { ...data, id } as unknown as KuchuDesign); });
        const now = new Date();
        const orderId = `MR-${newId()}`;
        const plan = planOrder({
          uid, now, orderId, paymentId: `PAY-${newId()}`, request: body, products, kuchu,
          discountSettings: docs.get('settings/discounts'), shippingSettings: docs.get('settings/shipping'),
          customerId: typeof docs.get(`customers/${uid}`)?.customerId === 'string' ? String(docs.get(`customers/${uid}`)?.customerId) : undefined,
          recentOrders: recent, utrAlreadyUsed: docs.has(`paymentReferences/${utrKey}`), proofAlreadyUsed: proofKey ? docs.has(`paymentReferences/${proofKey}`) : false,
        });
        const stamp = { userId: uid, orderId, createdAt: now.toISOString() };
        await db.commit(transaction,
          [{ path: `orders/${orderId}`, data: plan.order as unknown as Record<string, unknown> }, { path: `paymentReferences/${utrKey}`, data: stamp }, ...(proofKey ? [{ path: `paymentReferences/${proofKey}`, data: stamp }] : [])],
          plan.stock.map(item => ({ path: `products/${item.productId}`, data: { quantity: item.quantity, lastReservationOrderId: orderId } })),
          [{ path: `orderers/${uid}`, data: { userId: uid, lastOrderId: orderId, updatedAt: now.toISOString() } }]);
        return json({ order: plan.order });
      } catch (error) {
        if (!(error instanceof Aborted) || attempt === 2) throw error;
      }
    }
    return json({ error: 'The shop is busy. Please try again.' }, 503);
  } catch (error) {
    if (error instanceof OrderError) return json({ error: error.message }, 422);
    const code = error instanceof DbError ? `${error.step}-${error.status}` : error instanceof KeyError || error instanceof SyntaxError ? 'key-format' : `internal-${error instanceof Error ? error.name : 'unknown'}`;
    console.error('create-order failed', code, error instanceof DbError ? error.detail : error);
    return json({ error: 'We could not place the order just now. Please try again. If you have already paid, do not pay again.', code }, 500);
  }
}
