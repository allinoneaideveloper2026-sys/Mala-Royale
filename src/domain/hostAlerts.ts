// New-order alerts for the shop's WhatsApp group. WhatsApp group invite links only let people JOIN a group; they cannot be used to
// post into one. So the link is saved for the "Open group" button, and the alert text can be shared to the group with one tap
// or sent by the server to a group target / webhook when those are set up (see worker/hostAlertService.ts).
import { acceptedTotal } from './orderItems';
import type { Order } from './types';

export interface HostAlertSettings {
  /** An invite link (https://chat.whatsapp.com/...) or a group id. */
  groupLink: string;
  active: boolean;
  updatedAt?: string;
}

export const DEFAULT_HOST_ALERTS: HostAlertSettings = { groupLink: '', active: false };

const INVITE_PATTERN = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,40}$/;
const GROUP_ID_PATTERN = /^\d{10,25}(@g\.us)?$/;

export type GroupTarget = { kind: 'link'; value: string } | { kind: 'id'; value: string } | { kind: 'none' } | { kind: 'invalid' };

/** Accepts a WhatsApp group invite link or a group id; empty means "not set". */
export function parseGroupTarget(input: string): GroupTarget {
  const value = input.trim();
  if (!value) return { kind: 'none' };
  if (INVITE_PATTERN.test(value)) return { kind: 'link', value };
  if (GROUP_ID_PATTERN.test(value)) return { kind: 'id', value };
  return { kind: 'invalid' };
}

export function validateGroupTarget(input: string): string {
  return parseGroupTarget(input).kind === 'invalid' ? 'Paste the group invite link (https://chat.whatsapp.com/...) or the group id (digits, optionally ending in @g.us).' : '';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "23 Nov 2026, 10:42 am IST", whatever the time zone of the server or phone. */
export function formatIst(iso: string): string {
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return '';
  const ist = new Date(parsed + 330 * 60_000);
  const hours24 = ist.getUTCHours();
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]} ${ist.getUTCFullYear()}, ${hours12}:${String(ist.getUTCMinutes()).padStart(2, '0')} ${hours24 < 12 ? 'am' : 'pm'} IST`;
}

const clean = (value: string | undefined, max: number) => (value || '').replace(/\s+/g, ' ').trim().slice(0, max);

/** The short alert: order, customer, what was ordered (colour and Kuchu included), total, and when. */
export function composeHostAlert(order: Order): string {
  const lines = (order.items || []).filter(item => item.status !== 'REJECTED').map(item => {
    const parts = [clean(item.name, 60), item.color ? `(${clean(item.color, 24)})` : '', item.kuchuName ? `+ Kuchu ${clean(item.kuchuName, 30)}` : '', `x${item.quantity}`].filter(Boolean);
    return `• ${parts.join(' ')} - ₹${item.price * item.quantity}`;
  });
  const customer = [clean(order.address?.fullName, 50) || 'Customer', order.customerId ? `(${order.customerId})` : ''].filter(Boolean).join(' ');
  return [
    `🆕 New order ${order.orderId}`,
    `Customer: ${customer}`,
    ...lines,
    `Total: ₹${acceptedTotal(order)}${order.discount ? ` (offer ${clean(order.discount.name, 30)}: -₹${order.discount.amount})` : ''}`,
    `Placed: ${formatIst(order.createdAt)}`,
  ].join('\n');
}

export interface HostAlertPayload {
  event: 'order.placed';
  orderId: string;
  customerName: string;
  customerId?: string;
  items: Array<{ name: string; color?: string; kuchu?: string; quantity: number; amount: number }>;
  total: number;
  placedAtIst: string;
  text: string;
}

/** The JSON sent to a webhook (for example a chat or automation service). */
export function hostAlertPayload(order: Order): HostAlertPayload {
  return {
    event: 'order.placed',
    orderId: order.orderId,
    customerName: clean(order.address?.fullName, 50) || 'Customer',
    ...(order.customerId ? { customerId: order.customerId } : {}),
    items: (order.items || []).filter(item => item.status !== 'REJECTED').map(item => ({
      name: clean(item.name, 60),
      ...(item.color ? { color: clean(item.color, 24) } : {}),
      ...(item.kuchuName ? { kuchu: clean(item.kuchuName, 30) } : {}),
      quantity: item.quantity,
      amount: item.price * item.quantity,
    })),
    total: acceptedTotal(order),
    placedAtIst: formatIst(order.createdAt),
    text: composeHostAlert(order),
  };
}

/** One tap: opens WhatsApp's share screen with the alert text, so the host picks the group. */
export const shareLink = (text: string): string => `https://wa.me/?text=${encodeURIComponent(text)}`;
