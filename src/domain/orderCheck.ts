import type { Order, Product } from './types';

/** Things the host should look at before confirming an order. Empty means nothing odd was found. */
export function orderPriceProblems(order: Order, products: Product[]): string[] {
  const problems: string[] = [];
  const lines = order.items || [];
  const lineSum = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const expected = lineSum - (order.discount?.amount || 0);
  if (Math.abs(expected - order.itemTotal) > 1) {
    problems.push(`The order total is ₹${order.itemTotal}, but its items add up to ₹${expected}.`);
  }
  for (const line of lines) {
    const product = products.find(item => item.id === line.productId);
    if (!product) continue;
    const current = (product.offerPrice || product.price) + (line.kuchuPrice || 0);
    if (line.price < current - 0.5) problems.push(`"${line.name}" was ordered at ₹${line.price}, below its current price of ₹${current}.`);
  }
  return problems;
}
