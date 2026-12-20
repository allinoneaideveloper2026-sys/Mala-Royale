import { auth } from '../firebase';
import type { Order } from '../domain/types';

/**
 * Places the order through the shop's server, which checks prices, offers and stock itself.
 * Returns null when the server is not set up yet (the website then uses the older way).
 */
export async function createOrderViaServer(body: Record<string, unknown>): Promise<Order | null> {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error('Sign in with Google first.');
  const response = await fetch('/api/create-order', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  if (response.status === 501 || response.status === 404) return null;
  const data = await response.json().catch(() => ({})) as { order?: Order; error?: string; code?: string };
  if (!response.ok || !data.order) throw new Error(`${data.error || 'We could not place the order just now. Please try again. If you have already paid, do not pay again.'}${data.code ? ` (ref: ${data.code})` : ''}`);
  return data.order;
}
