import { describe, expect, it } from 'vitest';
import { stateFromPincode } from '../src/domain/pincodeState';

describe('state from pincode', () => {
  it('fills known states and leaves shared ranges blank', () => {
    expect(stateFromPincode('580004')).toBe('Karnataka');
    expect(stateFromPincode('403001')).toBe('Goa');
    expect(stateFromPincode('605001')).toBeUndefined();
    expect(stateFromPincode('123')).toBeUndefined();
  });
});
