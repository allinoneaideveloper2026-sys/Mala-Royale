import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleCreateOrder } from '../worker/orderService';
import { decodeFields, encodeValue } from '../worker/firestoreRest';

// A small pretend Firestore + Google sign-in, so the whole order route can run without the real services.
async function makeKey() {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']);
  const der = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  let binary = ''; der.forEach(byte => { binary += String.fromCharCode(byte); });
  return `-----BEGIN PRIVATE KEY-----\n${btoa(binary).match(/.{1,64}/g)!.join('\n')}\n-----END PRIVATE KEY-----\n`;
}

const address = { fullName: 'A B', phone: '9999999999', houseNameOrNumber: '1', street1: 'Main', landmark1: 'Near temple', pincode: '580020', city: 'Hubli', district: 'Dharwad', state: 'Karnataka', country: 'India', consentTimestamp: '' };
afterEach(() => vi.unstubAllGlobals());

describe('server order route against a pretend database', () => {
  it('places an order, reserves stock and records the payment references', async () => {
    const store = new Map<string, Record<string, unknown>>();
    store.set('products/p1', { name: 'Silk', price: 1000, offerPrice: 800, quantity: 3, status: 'AVAILABLE', color: 'Red', itemCode: 'SRE-X-RED-5', image: 'https://res.cloudinary.com/x/a.jpg', compatibleKuchuIds: ['KCH01', 'FALL01'] });
    store.set('kuchu/KCH01', { id: 'KCH01', name: 'Tassel', price: 150, active: true, photos: [] });
    store.set('kuchu/FALL01', { id: 'FALL01', name: 'Zigzag (pico) and fall', price: 250, active: true, photos: [] });
    const log: string[] = [];
    vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('https://oauth2.googleapis.com/token')) return new Response(JSON.stringify({ access_token: 't', expires_in: 3600 }));
      const method = url.split('documents:')[1];
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      log.push(method);
      const encode = (data: Record<string, unknown>) => Object.fromEntries(Object.entries(data).map(([key, value]) => [key, encodeValue(value)]));
      if (method === 'beginTransaction') return new Response(JSON.stringify({ transaction: 'tx1' }));
      if (method === 'batchGet') return new Response(JSON.stringify(body.documents.map((name: string) => { const path = name.split('/documents/')[1]; const data = store.get(path); return data ? { found: { name, fields: encode(data) } } : { missing: name }; })));
      if (method === 'runQuery') return new Response(JSON.stringify([{ readTime: 'now' }]));
      if (method === 'commit') {
        for (const write of body.writes) {
          const path = write.update.name.split('/documents/')[1];
          if (write.currentDocument?.exists === false && store.has(path)) return new Response('exists', { status: 409 });
          const incoming = decodeFields(write.update.fields);
          store.set(path, write.updateMask ? { ...(store.get(path) || {}), ...incoming } : incoming);
        }
        return new Response('{}');
      }
      return new Response('unexpected', { status: 500 });
    });
    const request = { items: [{ productId: 'p1', quantity: 2 }], expectedTotal: 1600, discountAmount: 0, address, courierNoticeAccepted: true, utr: '123456789012', screenshotUrl: 'https://res.cloudinary.com/x/proof.jpg', proofFingerprint: 'abc', consent: { email: 'a@b.com', whatsapp: '9999999999', consentEmail: false, consentWhatsapp: true, consentPromos: false } };
    const env = { FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'sa@p.iam.gserviceaccount.com', private_key: await makeKey() }), FIREBASE_PROJECT_ID: 'p' };
    const response = await handleCreateOrder(new Request('https://x/api/create-order', { method: 'POST', body: JSON.stringify(request) }), env, 'u1');
    const result = await response.json() as { order?: { orderId: string; itemTotal: number }; error?: string; code?: string };
    expect(result.error, `${result.code} ${result.error}`).toBeUndefined();
    expect(response.status).toBe(200);
    expect(result.order?.itemTotal).toBe(1600);
    expect(store.get('products/p1')?.quantity).toBe(1);
    expect(store.has(`orders/${result.order?.orderId}`)).toBe(true);
    expect(store.get('orderers/u1')?.userId).toBe('u1');
    expect(Array.from(store.keys()).filter(key => key.startsWith('paymentReferences/')).length).toBe(2);
    expect(log).toEqual(['runQuery', 'beginTransaction', 'batchGet', 'commit']);

    // A second order: ready-to-drape (saree + zigzag/pico and fall + Kuchu), with the no return, no exchange acceptance.
    const custom = { ...request, items: [{ productId: 'p1', quantity: 1, kuchuId: 'KCH01', fallId: 'FALL01' }], expectedTotal: 1200, discountAmount: 0, utr: '210987654321', proofFingerprint: 'def', customNoticeAccepted: true };
    const second = await handleCreateOrder(new Request('https://x/api/create-order', { method: 'POST', body: JSON.stringify(custom) }), env, 'u1');
    const secondResult = await second.json() as { order?: { itemTotal: number; customPrep?: { min: number; max: number } }; error?: string; code?: string };
    expect(secondResult.error, `${secondResult.code} ${secondResult.error}`).toBeUndefined();
    expect(secondResult.order?.itemTotal).toBe(1200);
    expect(secondResult.order?.customPrep).toMatchObject({ min: 2, max: 3 });
    expect(store.get('products/p1')?.quantity).toBe(0);
  });
});

import { KeyError, adminToken, resetTokenCache } from '../worker/adminFirestore';
describe('reading the pasted key', () => {
  beforeEach(() => resetTokenCache());
  const okFetch = async () => new Response(JSON.stringify({ access_token: 't', expires_in: 3600 }));
  it('accepts the key file as downloaded, with quotes added, or with literal backslash-n', async () => {
    vi.stubGlobal('fetch', okFetch);
    const pem = await makeKey();
    const account = { type: 'service_account', client_email: 'sa@p.iam.gserviceaccount.com', private_key: pem };
    expect(await adminToken(JSON.stringify(account))).toBe('t');
    resetTokenCache();
    expect(await adminToken(JSON.stringify(JSON.stringify({ ...account, client_email: 'b@p.iam.gserviceaccount.com' })))).toBe('t');
    resetTokenCache();
    expect(await adminToken(JSON.stringify({ ...account, client_email: 'c@p.iam.gserviceaccount.com', private_key: pem.replace(/\n/g, '\\n') }))).toBe('t');
  });
  it('copes with escaped carriage returns, doubled backslashes and stray quotes', async () => {
    vi.stubGlobal('fetch', okFetch);
    const pem = await makeKey();
    const base = { type: 'service_account', client_email: 'e@p.iam.gserviceaccount.com' };
    for (const key of [pem.replace(/\n/g, '\\r\\n'), pem.replace(/\n/g, '\\\\n'), `"${pem}"`, pem.replace(/\n/g, ' ')]) {
      resetTokenCache();
      expect(await adminToken(JSON.stringify({ ...base, private_key: key }))).toBe('t');
    }
  });
  it('says what is wrong with a bad key', async () => {
    vi.stubGlobal('fetch', okFetch);
    await expect(adminToken(JSON.stringify({ type: 'authorized_user', client_email: 'x@y.z', private_key: 'k' }))).rejects.toThrow('not a service-account key');
    await expect(adminToken(JSON.stringify({ client_email: 'x@y.z' }))).rejects.toThrow('private_key is missing');
    await expect(adminToken(JSON.stringify({ client_email: 'd@y.z', private_key: '-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----' }))).rejects.toBeInstanceOf(KeyError);
  });
});
