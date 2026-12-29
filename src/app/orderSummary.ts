import type { Order } from '../domain/types';

/** One-line summary of an order for confirmation dialogs. Empty when there is no order. */
export function orderSummary(order: Order | undefined): string {
  return order
    ? `${order.address?.fullName || 'Customer'} · ${order.items.length} item(s) · ₹${order.itemTotal}`
    : '';
}
