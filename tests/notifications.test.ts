import { describe, expect, it } from 'vitest';
import { composeMessage, isEmail, newConsent, normalizeWhatsAppNumber } from '../src/domain/notifications';
import { decodeFields } from '../worker/firestoreRest';
import { emailProviderFor, sendNotifications, whatsappProviderFor } from '../worker/notificationService';

const order = (over: any = {}) => ({
  orderId: 'MR-ABC123', userId: 'u1', stage: 'ORDER_RECEIVED', itemTotal: 6000,
  address: { fullName: 'Asha' },
  items: [{ productId: 'p1', name: 'Saree A', price: 2500, quantity: 1 }, { productId: 'p2', name: 'Saree B', color: 'Maroon', price: 3500, quantity: 1 }],
  consent: { consent_email: true, consent_whatsapp: true, consent_promos: false, email: 'asha@example.com', whatsapp: '919876543210', at: 'x' },
  ...over,
}) as any;

const recorder = () => {
  const calls: Array<{ url: string; body: any }> = [];
  const fetchFn = async (url: string, init?: any) => {
    calls.push({ url, body: init?.body ? JSON.parse(init.body) : null });
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true }) };
  };
  return { calls, fetchFn };
};

describe('consent and contact details', () => {
  it('normalizes WhatsApp numbers and emails', () => {
    expect(normalizeWhatsAppNumber('98765 43210')).toBe('919876543210');
    expect(normalizeWhatsAppNumber('09876543210')).toBe('919876543210');
    expect(normalizeWhatsAppNumber('123')).toBe('');
    expect(isEmail('a@b.com')).toBe(true);
    expect(isEmail('nope')).toBe(false);
  });
  it('only records a consent for a channel that has a usable contact', () => {
    const consent = newConsent({ email: 'bad', whatsapp: '9876543210', consentEmail: true, consentWhatsapp: true, consentPromos: true }, 'now');
    expect(consent.consent_email).toBe(false);
    expect(consent.consent_whatsapp).toBe(true);
    expect(consent.whatsapp).toBe('919876543210');
    expect(consent.consent_promos).toBe(true);
  });
});

describe('message text', () => {
  const shop = { name: 'Mala Royale', siteUrl: 'https://example.com' };
  it('confirms a new order with the items and total', () => {
    const message = composeMessage('ORDER_PLACED', order(), shop);
    expect(message.subject).toBe('We received your order MR-ABC123');
    expect(message.text.includes('Saree B (Maroon)')).toBe(true);
    expect(message.text.includes('Items total: Rs 6000')).toBe(true);
    expect(message.whatsappParams).toEqual(['Asha', 'MR-ABC123', 'Order received']);
  });
  it('mentions the courier charge, tracking and refunds', () => {
    expect(composeMessage('COURIER_QUOTE_ADDED', order({ courierBill: { courierName: 'DTDC', amount: 80, trackingId: 'T1' } }), shop).text.includes('Rs 80')).toBe(true);
    expect(composeMessage('DISPATCHED', order({ courierBill: { courierName: 'DTDC', amount: 80, trackingId: 'T1' } }), shop).text.includes('tracking T1')).toBe(true);
    const rejected = order({ items: [{ productId: 'p1', name: 'Saree A', price: 2500, quantity: 1 }, { productId: 'p2', name: 'Saree B', price: 3500, quantity: 1, status: 'REJECTED', rejectionReason: 'Damaged piece' }], refundDue: 3500 });
    const text = composeMessage('ITEM_REJECTED', rejected, shop).text;
    expect(text.includes('Damaged piece')).toBe(true);
    expect(text.includes('refund Rs 3500')).toBe(true);
  });
  it('escapes HTML in names', () => {
    expect(composeMessage('DELIVERED', order({ address: { fullName: '<b>X</b>' } }), shop).html.includes('<b>X</b>')).toBe(false);
  });
});

describe('sending', () => {
  it('sends nothing while the channels are switched off', async () => {
    const { calls, fetchFn } = recorder();
    const results = await sendNotifications({ env: { EMAIL_PROVIDER: 'off', WHATSAPP_PROVIDER: 'off' }, event: 'ORDER_PLACED', order: order(), fetchFn });
    expect(calls.length).toBe(0);
    expect(results.email).toBe('skipped: email is switched off');
    expect(results.whatsapp).toBe('skipped: WhatsApp is switched off');
  });
  it('sends email through the Gmail script when switched on', async () => {
    const { calls, fetchFn } = recorder();
    const env = { EMAIL_PROVIDER: 'gmail', GMAIL_SCRIPT_URL: 'https://script.example/exec', GMAIL_SCRIPT_SECRET: 's3cret' };
    const results = await sendNotifications({ env, event: 'PAYMENT_VERIFIED', order: order(), fetchFn });
    expect(results.email).toBe('sent');
    expect(calls[0].body.to).toBe('asha@example.com');
    expect(calls[0].body.secret).toBe('s3cret');
  });
  it('does not send to a customer who did not agree', async () => {
    const { calls, fetchFn } = recorder();
    const env = { EMAIL_PROVIDER: 'gmail', GMAIL_SCRIPT_URL: 'https://script.example/exec', GMAIL_SCRIPT_SECRET: 's' };
    const results = await sendNotifications({ env, event: 'DELIVERED', order: order({ consent: { consent_email: false, consent_whatsapp: false, consent_promos: false, at: 'x' } }), fetchFn });
    expect(calls.length).toBe(0);
    expect(results.email).toBe('skipped: not agreed');
  });
  it('sends a WhatsApp template and Resend email when configured', async () => {
    const { calls, fetchFn } = recorder();
    const env = { EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 're_x', EMAIL_FROM: 'shop@example.com', WHATSAPP_PROVIDER: 'cloud', WHATSAPP_ACCESS_TOKEN: 't', WHATSAPP_PHONE_NUMBER_ID: '123' };
    const results = await sendNotifications({ env, event: 'DISPATCHED', order: order(), fetchFn });
    expect(results.email).toBe('sent');
    expect(results.whatsapp).toBe('sent');
    expect(calls.some(call => call.url === 'https://api.resend.com/emails')).toBe(true);
    const whatsapp = calls.find(call => call.url.includes('graph.facebook.com'));
    expect(whatsapp?.body.template.name).toBe('mr_dispatched');
    expect(whatsapp?.body.to).toBe('919876543210');
  });
  it('reports a failure without throwing', async () => {
    const failing = async () => ({ ok: false, status: 500, text: async () => 'boom' });
    const results = await sendNotifications({ env: { EMAIL_PROVIDER: 'resend', RESEND_API_KEY: 'k', EMAIL_FROM: 'a@b.com' }, event: 'DELIVERED', order: order(), fetchFn: failing });
    expect(results.email.startsWith('failed:')).toBe(true);
  });
  it('needs the keys before a provider is used', () => {
    const { fetchFn } = recorder();
    expect(emailProviderFor({ EMAIL_PROVIDER: 'gmail' }, fetchFn)).toBe(null);
    expect(whatsappProviderFor({ WHATSAPP_PROVIDER: 'cloud' }, fetchFn)).toBe(null);
  });
});

describe('reading Firestore documents', () => {
  it('turns the REST format into plain values', () => {
    const data = decodeFields({
      orderId: { stringValue: 'MR-1' }, itemTotal: { integerValue: '6000' }, ok: { booleanValue: true },
      address: { mapValue: { fields: { fullName: { stringValue: 'Asha' } } } },
      items: { arrayValue: { values: [{ mapValue: { fields: { price: { doubleValue: 2500.5 } } } }] } },
    } as any) as any;
    expect(data.itemTotal).toBe(6000);
    expect(data.address.fullName).toBe('Asha');
    expect(data.items[0].price).toBe(2500.5);
  });
});

import { sendHostAlert, validateWebhookUrl } from '../worker/hostAlertService';

describe('new order alert for the shop team', () => {
  const placed = order({ createdAt: '2026-11-23T05:12:00.000Z', customerId: 'CUST-AB12CD34' });
  const calls = () => {
    const seen: Array<{ url: string; headers: any; body: any }> = [];
    const fetchFn = async (url: string, init?: any) => { seen.push({ url, headers: init?.headers, body: init?.body ? JSON.parse(init.body) : null }); return { ok: true, status: 200, text: async () => '' }; };
    return { seen, fetchFn };
  };

  it('does nothing while switched off', async () => {
    const { seen, fetchFn } = calls();
    expect(await sendHostAlert({ env: {}, order: placed, fetchFn })).toBe('skipped: host alerts are switched off');
    expect(seen.length).toBe(0);
  });
  it('only allows safe https webhook addresses', () => {
    expect(validateWebhookUrl('https://hooks.example.com/abc')).toBe('https://hooks.example.com/abc');
    expect(validateWebhookUrl('http://hooks.example.com/abc')).toBe(null);
    expect(validateWebhookUrl('https://localhost/abc')).toBe(null);
    expect(validateWebhookUrl('https://10.0.0.5/abc')).toBe(null);
    expect(validateWebhookUrl('https://user:pass@hooks.example.com/abc')).toBe(null);
    expect(validateWebhookUrl(undefined)).toBe(null);
  });
  it('posts a signed JSON payload to the webhook', async () => {
    const { seen, fetchFn } = calls();
    const result = await sendHostAlert({ env: { HOST_ALERT_PROVIDER: 'webhook', HOST_ALERT_WEBHOOK_URL: 'https://hooks.example.com/abc', HOST_ALERT_WEBHOOK_SECRET: 's3cret' }, order: placed, fetchFn });
    expect(result).toBe('sent');
    expect(seen[0].body.orderId).toBe('MR-ABC123');
    expect(seen[0].body.placedAtIst).toBe('23 Nov 2026, 10:42 am IST');
    expect(seen[0].headers['X-Mala-Signature'].startsWith('sha256=')).toBe(true);
  });
  it('sends to a WhatsApp group id and refuses an invite link as a target', async () => {
    const { seen, fetchFn } = calls();
    const env = { HOST_ALERT_PROVIDER: 'whatsapp-group', WHATSAPP_ACCESS_TOKEN: 't', WHATSAPP_PHONE_NUMBER_ID: '123' };
    expect(await sendHostAlert({ env: { ...env, WHATSAPP_GROUP_ID: 'https://chat.whatsapp.com/ABCdef1234567' }, order: placed, fetchFn })).toBe('skipped: WHATSAPP_GROUP_ID is missing or not a group id');
    expect(await sendHostAlert({ env: { ...env, WHATSAPP_GROUP_ID: '120363025246125000@g.us' }, order: placed, fetchFn })).toBe('sent');
    expect(seen[0].body.recipient_type).toBe('group');
    expect(seen[0].body.to).toBe('120363025246125000');
    expect(seen[0].body.text.body.includes('New order MR-ABC123')).toBe(true);
  });
  it('reports a failure without throwing', async () => {
    const failing = async () => ({ ok: false, status: 500, text: async () => '' });
    expect(await sendHostAlert({ env: { HOST_ALERT_PROVIDER: 'webhook', HOST_ALERT_WEBHOOK_URL: 'https://hooks.example.com/abc' }, order: placed, fetchFn: failing })).toBe('failed: webhook answered 500');
  });
});
