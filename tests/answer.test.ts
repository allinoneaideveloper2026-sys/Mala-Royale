import { describe, expect, it } from 'vitest';
import { wholeSentences } from '../src/domain/assistant';

describe('assistant answers', () => {
  it('never stops in the middle of a word', () => {
    expect(wholeSentences('No returns. In that case we refund you.', 22)).toBe('No returns.');
    expect(wholeSentences('Short answer.', 100)).toBe('Short answer.');
  });
});
