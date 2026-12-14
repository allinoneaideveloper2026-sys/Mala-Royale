// Sends the "new order" alert to the shop's team. Two ways, both switched OFF until configured in the Worker's settings:
//   "webhook":         POST a JSON payload (signed with a secret) to an https address, for example a chat or automation service.
//   "whatsapp-group":  WhatsApp Cloud API message to a group id (needs Meta's Groups API access for your business number).
// Secrets and targets live only in Cloudflare settings, never in the website code.
import { composeHostAlert, hostAlertPayload, parseGroupTarget } from '../src/domain/hostAlerts';
import type { Order } from '../src/domain/types';

export interface HostAlertEnv {
  HOST_ALERT_PROVIDER?: string; // 'off' | 'webhook' | 'whatsapp-group'
  HOST_ALERT_WEBHOOK_URL?: string;
  HOST_ALERT_WEBHOOK_SECRET?: string;
  WHATSAPP_GROUP_ID?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
}

type FetchFn = (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

export type AlertResult = 'sent' | `skipped: ${string}` | `failed: ${string}`;

/** Only plain https addresses to a named host are allowed: no http, no logins in the address, no IP addresses, no localhost. */
export function validateWebhookUrl(raw: string | undefined): string | null {
  if (!raw || raw.length > 400) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (!host.includes('.') || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':') || host.startsWith('[')) return null;
  return url.toString();
}

async function hmacHex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function sendHostAlert({ env, order, fetchFn }: { env: HostAlertEnv; order: Order; fetchFn: FetchFn }): Promise<AlertResult> {
  const mode = env.HOST_ALERT_PROVIDER || 'off';
  try {
    if (mode === 'webhook') {
      const url = validateWebhookUrl(env.HOST_ALERT_WEBHOOK_URL);
      if (!url) return 'skipped: the webhook address is missing or not a safe https address';
      const body = JSON.stringify(hostAlertPayload(order));
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (env.HOST_ALERT_WEBHOOK_SECRET) headers['X-Mala-Signature'] = `sha256=${await hmacHex(env.HOST_ALERT_WEBHOOK_SECRET, body)}`;
      const response = await fetchFn(url, { method: 'POST', headers, body });
      return response.ok ? 'sent' : `failed: webhook answered ${response.status}`;
    }
    if (mode === 'whatsapp-group') {
      const target = parseGroupTarget(env.WHATSAPP_GROUP_ID || '');
      if (target.kind !== 'id') return 'skipped: WHATSAPP_GROUP_ID is missing or not a group id';
      if (!env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) return 'skipped: WhatsApp keys are not set';
      const response = await fetchFn(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}` },
        body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'group', to: target.value.replace('@g.us', ''), type: 'text', text: { body: composeHostAlert(order) } }),
      });
      return response.ok ? 'sent' : `failed: WhatsApp answered ${response.status}`;
    }
    return 'skipped: host alerts are switched off';
  } catch (error) {
    return `failed: ${error instanceof Error ? error.message : String(error)}`;
  }
}
