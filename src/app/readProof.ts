import { auth, firebaseConfigured } from '../firebase';
import { payeeAppears, type Shop, classifyAmount, classifyPaymentTime, extractUtr, readPaymentTime, type AmountStatus, type TimeStatus } from '../domain/paymentProof';
import type { PaymentStatus, ProofReading, ProofVerdict } from '../domain/proofVerdict';
import { compressImage } from './imageCompress';
import { readScreenshotText } from './readScreenshot';

export interface ProofResult {
  source: 'server' | 'browser';
  utr: string;
  amountStatus: AmountStatus;
  seen: number[];
  timeStatus: TimeStatus;
  /** Payment time as printed in the screenshot, when it could be read. */
  paidAtIso: string;
  paymentStatus: PaymentStatus;
  payeeFound: boolean;
  reader: 'ai' | 'backup';
}

const toDataUrl = (file: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(new Error('Could not read the screenshot.'));
  reader.readAsDataURL(file);
});

async function readOnServer(file: File, expectedAmount: number, shop: Shop): Promise<ProofResult> {
  const user = auth?.currentUser;
  if (!firebaseConfigured || !user) throw new Error('No signed-in session.');
  const token = await user.getIdToken();
  const small = await compressImage(file, 1600, 0.85);
  const image = await toDataUrl(small);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch('/api/read-proof', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ image, expectedAmount }),
      signal: controller.signal,
    });
    const body = await response.json() as { ok: boolean; error?: string; reading?: ProofReading; verdict?: ProofVerdict };
    if (!response.ok || !body.ok || !body.reading || !body.verdict) throw new Error(body.error || 'The reader is not available.');
    // An answer without a UTR or amount is a failed read: let the browser reader try.
    if (!body.reading.utr && body.reading.amount === null) throw new Error('The reader found nothing.');
    return {
      source: 'server',
      reader: 'ai',
      payeeFound: payeeAppears(body.reading.payee || '', shop),
      utr: body.reading.utr,
      amountStatus: body.verdict.amountStatus,
      seen: body.verdict.seen,
      timeStatus: body.verdict.timeStatus,
      paidAtIso: body.verdict.paidAtIso || '',
      paymentStatus: body.reading.paymentStatus,
    };
  } finally {
    window.clearTimeout(timer);
  }
}

async function readInBrowser(file: File, expectedAmount: number, shop: Shop, onProgress?: (fraction: number) => void): Promise<ProofResult> {
  const first = parseText(await readScreenshotText(file, onProgress), expectedAmount, shop);
  if (first.utr && first.amountStatus === 'match' && first.timeStatus !== 'unknown' && first.payeeFound) return first;
  // Something is missing: read a high-contrast copy and fill only the gaps.
  const text = await readScreenshotText(file, onProgress, 40000, true).catch(() => '');
  const next = parseText(text, expectedAmount, shop);
  const amount = first.amountStatus === 'match' || next.amountStatus === 'notfound' ? first : next;
  const time = first.timeStatus !== 'unknown' ? first : next;
  return {
    ...first,
    payeeFound: first.payeeFound || next.payeeFound,
    utr: first.utr || next.utr,
    amountStatus: amount.amountStatus,
    seen: amount.seen,
    timeStatus: time.timeStatus,
    paidAtIso: time.paidAtIso,
    paymentStatus: first.paymentStatus === 'unknown' ? next.paymentStatus : first.paymentStatus,
  };
}

function parseText(text: string, expectedAmount: number, shop: Shop): ProofResult {
  const amount = classifyAmount(text, expectedAmount);
  const paid = readPaymentTime(text);
  const paymentStatus: PaymentStatus = /\b(failed|declined|unsuccessful|rejected)\b/i.test(text) ? 'failed' : /\b(pending|in progress|processing)\b/i.test(text) ? 'pending' : 'unknown';
  return {
    source: 'browser',
    reader: 'backup',
    payeeFound: payeeAppears(text, shop),
    utr: extractUtr(text),
    amountStatus: amount.status,
    seen: amount.seen,
    timeStatus: classifyPaymentTime(paid),
    paidAtIso: paid ? paid.date.toISOString() : '',
    paymentStatus,
  };
}

/**
 * Reads the UTR, amount, date and time from a payment screenshot. The server reader (AI model) is tried first because it
 * is far more accurate; if it is unavailable the reader inside the browser is used; if both fail the customer types the UTR.
 */
export async function readPaymentProof(file: File, expectedAmount: number, shop: Shop, onProgress?: (fraction: number) => void): Promise<ProofResult> {
  try {
    const server = await readOnServer(file, expectedAmount, shop);
    if (server.utr && server.timeStatus !== 'unknown' && server.payeeFound) return server;
    // The AI missed something: ask the backup reader to fill only the gaps.
    const second = await readInBrowser(file, expectedAmount, shop, onProgress).catch(() => null);
    if (!second) return server;
    const time = server.timeStatus !== 'unknown' ? server : second;
    const filled = (!server.utr && second.utr) || (!server.payeeFound && second.payeeFound) || time === second && second.timeStatus !== 'unknown';
    return {
      ...server,
      utr: server.utr || second.utr,
      payeeFound: server.payeeFound || second.payeeFound,
      timeStatus: time.timeStatus,
      paidAtIso: time.paidAtIso,
      reader: filled ? 'backup' : 'ai',
    };
  } catch {
    return readInBrowser(file, expectedAmount, shop, onProgress);
  }
}
