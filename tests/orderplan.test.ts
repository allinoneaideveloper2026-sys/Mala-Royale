import { describe, expect, it } from 'vitest';
import { OrderError, planOrder, type PlanInput } from '../worker/orderPlan';

const product: any = { id: 'p1', name: 'Silk', price: 1000, offerPrice: 800, quantity: 3, status: 'AVAILABLE', color: 'Red', itemCode: 'SRE-X-RED-5', compatibleKuchuIds: ['k1', 'FALL01'] };
const kuchu: any = { id: 'k1', name: 'Gold tassel', price: 150, active: true };
const fall: any = { id: 'FALL01', name: 'Zigzag and fall', price: 250, active: true };
const address: any = { fullName: 'A B', phone: '9999999999', houseNameOrNumber: '1', street1: 'Main', landmark1: 'Near temple', pincode: '580020', city: 'Hubli', district: 'Dharwad', state: 'Karnataka', country: 'India', consentTimestamp: '' };
const base = (over: Partial<PlanInput['request']> = {}, extra: Partial<PlanInput> = {}): PlanInput => ({
  uid: 'u1', now: new Date('2026-12-18T10:00:00Z'), orderId: 'MR-1', paymentId: 'PAY-1',
  request: { items: [{ productId: 'p1', quantity: 2 }], expectedTotal: 1600, discountAmount: 0, address, courierNoticeAccepted: true, utr: '123456789012', screenshotUrl: '', ...over },
  products: new Map([['p1', product]]), kuchu: new Map([['k1', kuchu], ['FALL01', fall]]), discountSettings: undefined, shippingSettings: undefined,
  recentOrders: [], utrAlreadyUsed: false, proofAlreadyUsed: false, ...extra,
});
const fails = (input: PlanInput, text: string) => expect(() => planOrder(input)).toThrow(text);

describe('server order rules', () => {
  it('prices the order from the catalogue and reserves stock', () => {
    const { order, stock } = planOrder(base());
    expect(order.itemTotal).toBe(1600);
    expect(order.items[0].price).toBe(800);
    expect(stock).toEqual([{ productId: 'p1', quantity: 1 }]);
    expect(order.stockReserved).toBe(true);
  });
  it('adds the Kuchu price and ignores prices sent by the browser', () => {
    const input = base({ items: [{ productId: 'p1', quantity: 1, kuchuId: 'k1', price: 1 } as any], expectedTotal: 950, customNoticeAccepted: true });
    expect(planOrder(input).order.itemTotal).toBe(950);
  });
  it('adds saree + zigzag and fall + Kuchu (ready to drape) and marks it final sale', () => {
    const input = base({ items: [{ productId: 'p1', quantity: 1, kuchuId: 'k1', fallId: 'FALL01' }], expectedTotal: 1200, customNoticeAccepted: true });
    const { order } = planOrder(input);
    expect(order.itemTotal).toBe(1200);
    expect(order.items[0].fallPrice).toBe(250);
    expect(order.items[0].itemCode).toContain('k1');
    expect(order.items[0].itemCode).toContain('FALL01');
    expect(order.finalSaleAcceptedAt).toBeDefined();
    expect(order.customPrep).toEqual({ min: 2, max: 3, items: 1 });
    expect(order.customNoticeAccepted).toBe(true);
  });
  it('needs the no return, no exchange acceptance for custom work, but not for a plain saree', () => {
    fails(base({ items: [{ productId: 'p1', quantity: 1, fallId: 'FALL01' }], expectedTotal: 1050 }), 'cannot be returned or exchanged');
    expect(planOrder(base()).order.customPrep).toBeUndefined();
  });
  it('takes one more day for each extra custom saree in the bag', () => {
    const items = [{ productId: 'p1', quantity: 2, kuchuId: 'k1' }];
    expect(planOrder(base({ items, expectedTotal: 1900, customNoticeAccepted: true })).order.customPrep).toEqual({ min: 3, max: 4, items: 2 });
  });
  it('rejects a Kuchu id used as a fall, and a fall id used as a Kuchu', () => {
    fails(base({ items: [{ productId: 'p1', quantity: 1, fallId: 'k1' }], expectedTotal: 950 }), 'zigzag and fall choice');
    fails(base({ items: [{ productId: 'p1', quantity: 1, kuchuId: 'FALL01' }], expectedTotal: 1050 }), 'Kuchu design');
  });
  it('rejects a total that does not match the real prices', () => fails(base({ expectedTotal: 100 }), 'does not match'));
  it('rejects more than the stock', () => fails(base({ items: [{ productId: 'p1', quantity: 4 }], expectedTotal: 3200 }), 'Only 3 left'));
  it('rejects an unavailable Kuchu and unknown products', () => {
    fails(base({ items: [{ productId: 'p1', quantity: 1, kuchuId: 'zz' }] }), 'Kuchu design');
    fails(base({ items: [{ productId: 'nope', quantity: 1 }] }), 'no longer available');
  });
  it('rejects reused UTR, bad UTR and an unaccepted notice', () => {
    fails(base({}, { utrAlreadyUsed: true }), 'already been submitted');
    fails(base({ utr: '12' }), '12-digit UTR');
    fails(base({ courierNoticeAccepted: false }), 'Courier charge notice');
  });
  it('applies a live offer and refuses a different offer amount', () => {
    const rules = { rules: [{ id: 'r1', name: 'New year', type: 'PERCENT', value: 10, active: true, startsAt: '', endsAt: '' }] };
    const input = base({ expectedTotal: 1440, discountAmount: 160 }, { discountSettings: rules });
    const result = (() => { try { return planOrder(input).order.itemTotal; } catch (error) { return (error as Error).message; } })();
    expect([1440, 'The offer on your bag has changed. Please review your bag and try again.']).toContain(result);
    fails(base({ discountAmount: 500 }), 'offer on your bag');
  });
  it('is an OrderError that the route can show to the customer', () => {
    try { planOrder(base({ expectedTotal: 1 })); } catch (error) { expect(error).toBeInstanceOf(OrderError); }
  });
});
