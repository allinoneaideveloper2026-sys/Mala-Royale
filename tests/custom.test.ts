import { describe, expect, it } from 'vitest';
import { customCount, customPrep, prepText } from '../src/domain/custom';

describe('custom work preparation time', () => {
  it('is 2 to 3 days for one custom saree and grows by a day for each extra one', () => {
    expect(customPrep(0)).toBeNull();
    expect(customPrep(1)).toEqual({ min: 2, max: 3, items: 1 });
    expect(customPrep(2)).toEqual({ min: 3, max: 4, items: 2 });
    expect(customPrep(4)).toEqual({ min: 5, max: 6, items: 4 });
    expect(prepText(customPrep(1)!)).toBe('2 to 3 days');
  });
  it('counts only sarees that carry custom work', () => {
    expect(customCount([{ quantity: 2, kuchu: {} }, { quantity: 3 }, { quantity: 1, fall: {} }])).toBe(3);
    expect(customCount([{ quantity: 1, kuchuId: 'K' }, { quantity: 1, fallId: 'F' }])).toBe(2);
    expect(customCount([{ quantity: 4 }])).toBe(0);
  });
});
