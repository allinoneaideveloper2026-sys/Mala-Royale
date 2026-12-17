import { describe, expect, it } from 'vitest';
import { orderPriceProblems } from '../src/domain/orderCheck';

const product: any = { id: 'p1', name: 'Silk', price: 1000 };
const order = (price: number, itemTotal: number): any => ({ items: [{ productId: 'p1', name: 'Silk', price, quantity: 2 }], itemTotal });

describe('order price check', () => {
  it('passes a normal order', () => expect(orderPriceProblems(order(1000, 2000), [product])).toEqual([]));
  it('flags a low price and a wrong total', () => {
    expect(orderPriceProblems(order(100, 200), [product])).toHaveLength(1);
    expect(orderPriceProblems(order(1000, 500), [product])).toHaveLength(1);
  });
});
