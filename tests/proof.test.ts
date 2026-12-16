import { describe, expect, it } from 'vitest';
import { buildVerdict, sanitizeReading } from '../src/domain/proofVerdict';
import { classifyAmount, classifyPaymentTime, extractUtr, isPaymentExpired, payeeAppears, readPaymentTime } from '../src/domain/paymentProof';

describe('payment screenshot reading', () => {
  it('reads amounts written with a currency prefix', () => {
    expect(sanitizeReading({ amount: 'Rs. 1,250.00' }).amount).toBe(1250);
    expect(sanitizeReading({ amount: '₹500' }).amount).toBe(500);
  });
  it('reads 12-hour times', () => {
    expect(sanitizeReading({ time: '10:29 PM' }).time).toBe('22:29');
    expect(sanitizeReading({ time: '12:05 am' }).time).toBe('00:05');
    expect(sanitizeReading({ time: '22:29' }).time).toBe('22:29');
  });
  it('does not treat unsuccessful as success', () => {
    expect(sanitizeReading({ status: 'Unsuccessful' }).paymentStatus).toBe('failed');
  });
});

describe('15 minute rule', () => {
  const now = Date.parse('2026-12-16T10:00:00Z'); // 15:30 India time
  const check = (time: string | null) => buildVerdict(sanitizeReading({ amount: 500, date: '2026-12-16', time }), 500, now).timeStatus;
  it('needs a time and rejects payments older than 15 minutes', () => {
    expect(check('15:15')).toBe('fresh');
    expect(check('15:14')).toBe('stale');
    expect(check(null)).toBe('unknown');
  });
  it('expires while the form is open', () => {
    expect(isPaymentExpired(new Date(now - 10 * 60000).toISOString(), now)).toBe(false);
    expect(isPaymentExpired(new Date(now - 17 * 60000).toISOString(), now)).toBe(true);
    expect(isPaymentExpired(undefined, now)).toBe(true);
  });
});

describe('PhonePe dark screen', () => {
  // Text as read from a high-contrast copy (made-up UTR).
  const text = '11:02 AM on 16 Nov 2026\nTY Name 1,100\nUTR: 123456789012\npayments up to 10,000.';
  it('reads amount, time and UTR, and ignores the advert amount', () => {
    expect(classifyAmount(text, 1100).status).toBe('match');
    expect(classifyAmount(text, 10000).status).not.toBe('match');
    expect(extractUtr(text)).toBe('123456789012');
    expect(classifyPaymentTime(readPaymentTime(text), new Date(2026, 10, 16, 11, 10))).toBe('fresh');
  });
});

describe('receiver check', () => {
  const shop = { upiId: 'shop-1@okbizaxis', payeeName: 'Mala Royale' };
  it('matches the shop by UPI ID or name only', () => {
    expect(payeeAppears('Paid to\nShop-1@OKBIZAXIS', shop)).toBe(true);
    expect(payeeAppears('To: MALA ROYALE', shop)).toBe(true);
    expect(payeeAppears('Paid to Someone else@ybl', shop)).toBe(false);
  });
});
