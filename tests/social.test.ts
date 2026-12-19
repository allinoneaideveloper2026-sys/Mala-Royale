import { describe, expect, it } from 'vitest';
import { cleanLink, cleanSocial, cleanStudio } from '../src/domain/social';

describe('social links', () => {
  it('accepts only https links to the expected site', () => {
    expect(cleanLink('instagram', 'instagram.com/malaroyale')).toBe('https://instagram.com/malaroyale');
    expect(cleanLink('instagram', 'https://evil.com/instagram.com')).toBe('');
    expect(cleanLink('facebook', 'http://facebook.com/x')).toBe('');
    expect(cleanLink('whatsapp', 'javascript:alert(1)')).toBe('');
    expect(cleanLink('whatsapp', 'https://whatsapp.com/channel/abc')).toContain('whatsapp.com');
  });
  it('drops bad studio rows and keeps good ones', () => {
    const items = cleanStudio([{ title: 'Reel', url: 'https://www.instagram.com/reel/abc' }, { title: 'Bad', url: 'https://example.com/x' }]);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('Reel');
    expect(cleanSocial({ instagram: 'x', facebook: '', whatsapp: '' })).toEqual({ instagram: '', facebook: '', whatsapp: '' });
  });
});
