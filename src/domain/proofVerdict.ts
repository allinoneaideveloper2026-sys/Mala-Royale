// Pure helpers for reading a payment screenshot with an AI model (used by the Worker and by the tests).
// The model returns loose text; this turns it into a checked reading and compares it with the order.
import type { AmountStatus, TimeStatus } from './paymentProof';

export type PaymentStatus = 'success' | 'failed' | 'pending' | 'unknown';

export interface ProofReading {
  utr: string;
  amount: number | null;
  date: string | null; // YYYY-MM-DD as printed in the screenshot (India time)
  time: string | null; // HH:MM, 24 hour
  paymentStatus: PaymentStatus;
  /** Receiver name and UPI ID as printed. */
  payee?: string;
}

/** Takes the first JSON object found in the model's answer. */
export function parseModelJson(text: string): Record<string, unknown> | null {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

const toAmount = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    // Take the number itself, so the dot in "Rs. 500" is not read as ".500".
    const cleaned = (value.match(/\d[\d,]*(?:\.\d+)?/)?.[0] || '').replace(/,/g, '');
    const parsed = Number(cleaned);
    return cleaned && Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

/** Accepts "22:05" as well as "10:05 PM"; returns 24-hour HH:MM. */
const toTime = (value: unknown): string | null => {
  const match = /^(\d{1,2}):([0-5]\d)(?::\d{2})?\s*([ap])?\.?(?:m\.?)?$/i.exec(String(value ?? '').trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const half = (match[3] || '').toLowerCase();
  if (half && (hours < 1 || hours > 12)) return null;
  if (half) hours = (hours % 12) + (half === 'p' ? 12 : 0);
  return hours > 23 ? null : `${String(hours).padStart(2, '0')}:${match[2]}`;
};

export function sanitizeReading(raw: Record<string, unknown> | null): ProofReading {
  if (!raw) return { utr: '', amount: null, date: null, time: null, paymentStatus: 'unknown' };
  const utrDigits = String(raw.utr ?? '').replace(/\D/g, '');
  const date = typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date.trim()) ? raw.date.trim() : null;
  const time = toTime(raw.time);
  const status = String(raw.status ?? '').toLowerCase();
  // Failure words are checked first: "unsuccessful" also contains "succe".
  const paymentStatus: PaymentStatus = /fail|declin|reject|unsucc|not\s+succ/.test(status) ? 'failed'
    : /pend|process|progress/.test(status) ? 'pending'
      : /succe|complet|paid|done/.test(status) ? 'success' : 'unknown';
  return { utr: utrDigits.length === 12 ? utrDigits : '', amount: toAmount(raw.amount), date, time, paymentStatus, payee: [raw.payee, raw.payeeUpi].filter(part => typeof part === 'string').join(' ') };
}

export interface ProofVerdict {
  amountStatus: AmountStatus;
  seen: number[];
  timeStatus: TimeStatus;
  paidAtIso: string | null;
}

export const FRESH_MINUTES = 15;
const FUTURE_TOLERANCE_MINUTES = 5;
const IST_OFFSET_MINUTES = 330;

/** Compares a reading with the order: exact amount, and a payment time close to now (screenshot times are India time). */
export function buildVerdict(reading: ProofReading, expectedAmount: number, nowMs: number): ProofVerdict {
  const amountStatus: AmountStatus = reading.amount === null ? 'notfound' : Math.abs(reading.amount - expectedAmount) < 0.005 ? 'match' : 'mismatch';
  const seen = reading.amount === null ? [] : [reading.amount];

  // Both the date and the time must be readable.
  if (!reading.date || !reading.time) return { amountStatus, seen, timeStatus: 'unknown', paidAtIso: null };
  const [year, month, day] = reading.date.split('-').map(Number);
  const [hours, minutes] = reading.time.split(':').map(Number);
  const paidMs = Date.UTC(year, month - 1, day, hours, minutes) - IST_OFFSET_MINUTES * 60000;
  const diff = (nowMs - paidMs) / 60000;
  const timeStatus: TimeStatus = diff < -FUTURE_TOLERANCE_MINUTES ? 'future' : diff > FRESH_MINUTES ? 'stale' : 'fresh';
  return { amountStatus, seen, timeStatus, paidAtIso: new Date(paidMs).toISOString() };
}
