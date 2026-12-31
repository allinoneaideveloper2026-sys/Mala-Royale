import type { Order } from '../domain/types';

export type HostOrderSort = 'NEWEST' | 'OLDEST' | 'NAME';

export const HOST_ORDER_SORTS: Array<{ value: HostOrderSort; label: string }> = [
  { value: 'NEWEST', label: 'Newest first' },
  { value: 'OLDEST', label: 'Oldest first' },
  { value: 'NAME', label: 'Customer name A to Z' },
];

/** Returns a sorted copy. Dates are ISO strings, so comparing them as text sorts by time. */
export function sortHostOrders(orders: Order[], sort: HostOrderSort): Order[] {
  const copy = [...orders];
  if (sort === 'NAME') {
    return copy.sort((a, b) => (a.address?.fullName || '').localeCompare(b.address?.fullName || ''));
  }
  const direction = sort === 'NEWEST' ? -1 : 1;
  return copy.sort((a, b) => direction * (a.createdAt || '').localeCompare(b.createdAt || ''));
}
