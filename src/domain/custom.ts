// Custom work (Kuchu, and zigzag/pico with saree fall) is made for each order. It takes 2 to 3 days for one saree,
// and one more day for every extra custom saree in the same order. Nothing is returned or exchanged.
export interface CustomPrep { min: number; max: number; items: number }

export const CUSTOM_BASE_MIN_DAYS = 2;
export const CUSTOM_BASE_MAX_DAYS = 3;
export const CUSTOM_NO_RETURN_LINE = 'NO RETURN, NO EXCHANGE: custom work is made for you.';

/** Number of sarees in the bag that carry custom work. */
export const customCount = (lines: Array<{ quantity: number; kuchu?: unknown; fall?: unknown; kuchuId?: string; fallId?: string }>): number =>
  lines.reduce((total, line) => total + (line.kuchu || line.fall || line.kuchuId || line.fallId ? Math.max(1, Math.floor(line.quantity)) : 0), 0);

export function customPrep(count: number): CustomPrep | null {
  if (!(count >= 1)) return null;
  const extra = Math.min(Math.floor(count) - 1, 10);
  return { min: CUSTOM_BASE_MIN_DAYS + extra, max: CUSTOM_BASE_MAX_DAYS + extra, items: Math.floor(count) };
}

export const prepText = (prep: CustomPrep): string => `${prep.min} to ${prep.max} days`;
