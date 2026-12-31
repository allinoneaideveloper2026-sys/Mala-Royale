import type { Order } from './types';

/** Working days (Monday to Saturday) after the day the courier takes the parcel. */
export type DeliveryRange = '1-3' | '3-5' | '5-7' | '7-10';

export interface DeliveryEstimate {
  range?: DeliveryRange;
  manualFrom?: string; // yyyy-mm-dd, as given by the courier
  manualTo?: string;
}

const RANGE_DAYS: Record<DeliveryRange, [number, number]> = {
  '1-3': [1, 3],
  '3-5': [3, 5],
  '5-7': [5, 7],
  '7-10': [7, 10],
};

/** Adds working days, skipping Sundays. Public holidays are not excluded. */
export function addWorkingDays(start: Date, days: number): Date {
  const date = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  let remaining = days;
  while (remaining > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) remaining -= 1;
  }
  return date;
}

const formatDay = (date: Date) => date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const formatIsoDay = (iso: string) => formatDay(new Date(`${iso}T00:00:00`));

/** The sentence shown to the customer, or null when no estimate has been set. */
export function expectedDeliveryText(order: Pick<Order, 'shipment' | 'deliveryEstimate'>): string | null {
  const estimate = order.deliveryEstimate;
  if (!estimate) return null;
  if (estimate.range && order.shipment?.handedOverAt) {
    const [min, max] = RANGE_DAYS[estimate.range];
    const handedOver = new Date(order.shipment.handedOverAt);
    return `Expected delivery: ${formatDay(addWorkingDays(handedOver, min))} to ${formatDay(addWorkingDays(handedOver, max))}. Counted from ${formatDay(handedOver)} (${min} to ${max} working days). Timing depends on the courier.`;
  }
  if (estimate.manualFrom) {
    const to = estimate.manualTo ? ` to ${formatIsoDay(estimate.manualTo)}` : '';
    return `Expected delivery: ${formatIsoDay(estimate.manualFrom)}${to}, as given by the courier.`;
  }
  return null;
}
