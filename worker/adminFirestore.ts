// Firestore access with the shop's own service account, so the Worker can write orders that customers may not write themselves.
// The key is stored in the Cloudflare secret FIREBASE_SERVICE_ACCOUNT and never appears in the website or on GitHub.
import { decodeFields, encodeValue } from './firestoreRest';

interface ServiceAccount { client_email: string; private_key: string; project_id?: string }
let cached: { token: string; expires: number } | null = null;

const b64url = (input: ArrayBuffer | string) => {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** The pasted key could not be used. The message says what is wrong and never contains the key. */
export class KeyError extends Error {}
/** Forgets the saved sign-in (used by tests). */
export const resetTokenCache = () => { cached = null; };

function readAccount(secret: string): ServiceAccount {
  let parsed: unknown = JSON.parse(secret);
  if (typeof parsed === 'string') parsed = JSON.parse(parsed); // pasted with an extra layer of quotes
  const account = parsed as Partial<ServiceAccount> & { type?: string };
  if (!account || typeof account !== 'object') throw new KeyError('the secret is not a JSON object');
  if (account.type !== undefined && account.type !== 'service_account') throw new KeyError(`this is a "${String(account.type)}" file, not a service-account key`);
  if (!account.client_email) throw new KeyError('client_email is missing: paste the whole key file');
  if (!account.private_key) throw new KeyError('private_key is missing: paste the whole key file');
  return account as ServiceAccount;
}

async function importKey(privateKey: string): Promise<CryptoKey> {
  // Drop the header lines, any escaped line breaks left over from copying (\\n, \\r, even doubled), and anything that is not key text.
  const body = privateKey.replace(/-----[A-Z ]+-----/g, '').replace(/\\+[rnt]/g, '').replace(/[^A-Za-z0-9+/=]/g, '');
  let der: Uint8Array;
  // A real 2048-bit key is about 1,600 characters of key text and starts with MII. Only these facts are shown, never the key.
  const facts = `found ${body.length} characters (a real key has about 1,600), starts with MII: ${body.startsWith('MII') ? 'yes' : 'no'}`;
  try { der = Uint8Array.from(atob(body), char => char.charCodeAt(0)); } catch { throw new KeyError(`private_key is not valid text, ${facts}. Copy the whole file again`); }
  try { return await crypto.subtle.importKey('pkcs8', der as unknown as ArrayBuffer, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']); } catch { throw new KeyError(`private_key could not be read, ${facts}. It is cut off or damaged`); }
}

export async function adminToken(secret: string): Promise<string> {
  if (cached && cached.expires > Date.now() + 60_000) return cached.token;
  const account = readAccount(secret);
  const key = await importKey(account.private_key);
  const iat = Math.floor(Date.now() / 1000);
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }))}`;
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${unsigned}.${b64url(signature)}`,
  });
  if (!response.ok) throw new DbError('sign-in', response.status, (await response.text().catch(() => '')).slice(0, 400));
  const body = await response.json() as { access_token: string; expires_in: number };
  cached = { token: body.access_token, expires: Date.now() + body.expires_in * 1000 };
  return body.access_token;
}

export class Aborted extends Error {}
/** A database call that failed. The short code (step and status) is safe to show; the detail only goes to the log. */
export class DbError extends Error { constructor(public step: string, public status: number, public detail: string) { super(`Database ${step} failed (${status}).`); } }

export class AdminDb {
  constructor(private projectId: string, private token: string) {}
  private get root() { return `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents`; }
  private name(path: string) { return `projects/${this.projectId}/databases/(default)/documents/${path}`; }
  private async call<T>(method: string, body: unknown): Promise<T> {
    const response = await fetch(`${this.root}:${method}`, { method: 'POST', headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (response.status === 409) throw new Aborted('Database busy.');
    if (!response.ok) throw new DbError(method, response.status, (await response.text().catch(() => '')).slice(0, 400));
    return response.json() as Promise<T>;
  }
  async begin(): Promise<string> { return (await this.call<{ transaction: string }>('beginTransaction', { options: { readWrite: {} } })).transaction; }
  /** Reads documents inside the transaction. Missing documents are absent from the result. */
  async read(paths: string[], transaction: string): Promise<Map<string, Record<string, unknown>>> {
    const result = new Map<string, Record<string, unknown>>();
    if (!paths.length) return result;
    const rows = await this.call<Array<{ found?: { name: string; fields?: Record<string, never> } }>>('batchGet', { documents: paths.map(path => this.name(path)), transaction });
    rows.forEach(row => { if (row.found) result.set(row.found.name.split('/documents/')[1], decodeFields(row.found.fields || {})); });
    return result;
  }
  async whereEquals(collection: string, field: string, value: string, limit: number): Promise<Array<Record<string, unknown>>> {
    const rows = await this.call<Array<{ document?: { fields?: Record<string, never> } }>>('runQuery', { structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: { stringValue: value } } }, limit } });
    return rows.filter(row => row.document).map(row => decodeFields(row.document?.fields || {}));
  }
  async commit(transaction: string, creates: Array<{ path: string; data: Record<string, unknown> }>, updates: Array<{ path: string; data: Record<string, unknown> }>, sets: Array<{ path: string; data: Record<string, unknown> }> = []): Promise<void> {
    const fields = (data: Record<string, unknown>) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined).map(([key, value]) => [key, encodeValue(value)]));
    await this.call('commit', { transaction, writes: [
      ...creates.map(item => ({ update: { name: this.name(item.path), fields: fields(item.data) }, currentDocument: { exists: false } })),
      ...sets.map(item => ({ update: { name: this.name(item.path), fields: fields(item.data) } })),
      ...updates.map(item => ({ update: { name: this.name(item.path), fields: fields(item.data) }, updateMask: { fieldPaths: Object.keys(item.data) }, currentDocument: { exists: true } })),
    ] });
  }
}
