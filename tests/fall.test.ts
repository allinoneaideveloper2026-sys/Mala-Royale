import { describe, expect, it } from 'vitest';
import { compatibleKuchu, designKind, lineKey, lineRegularPrice, lineUnitPrice, validateKuchuId } from '../src/domain/kuchu';

const product: any = { id: 'p1', price: 1000, offerPrice: 800, compatibleKuchuIds: ['KCH01', 'FALL01'] };
const kuchu: any = { id: 'KCH01', name: 'Tassel', price: 150, active: true };
const fall: any = { id: 'FALL01', name: 'Zigzag and fall', price: 250, active: true };

describe('zigzag and saree fall', () => {
  it('tells fall designs apart by their FALL id', () => {
    expect(designKind(fall)).toBe('FALL');
    expect(designKind(kuchu)).toBe('KUCHU');
  });
  it('offers each kind only in its own drop-down, and only the ones the host ticked', () => {
    expect(compatibleKuchu(product, [kuchu, fall])).toEqual([kuchu]);
    expect(compatibleKuchu(product, [kuchu, fall], 'FALL')).toEqual([fall]);
    expect(compatibleKuchu({ ...product, compatibleKuchuIds: ['KCH01'] }, [kuchu, fall], 'FALL')).toEqual([]);
    expect(compatibleKuchu(product, [kuchu, { ...fall, active: false }], 'FALL')).toEqual([]);
  });
  it('adds both extras to the price: the ready-to-drape saree', () => {
    expect(lineUnitPrice(product, kuchu, fall)).toBe(1200);
    expect(lineRegularPrice(product, kuchu, fall)).toBe(1400);
    expect(lineUnitPrice(product, null, fall)).toBe(1050);
    expect(lineUnitPrice(product, kuchu)).toBe(950);
  });
  it('keeps cart lines with different finishing apart', () => {
    expect(lineKey({ product, kuchu, fall })).not.toBe(lineKey({ product, kuchu }));
  });
  it('keeps the ID rules: fall ids start with FALL, Kuchu ids do not', () => {
    expect(validateKuchuId('FALL02', [], undefined, 'FALL')).toBe('');
    expect(validateKuchuId('KCH02', [], undefined, 'FALL')).not.toBe('');
    expect(validateKuchuId('FALL03', [], undefined, 'KUCHU')).not.toBe('');
    expect(validateKuchuId('KCH02', [], undefined, 'KUCHU')).toBe('');
  });
});
