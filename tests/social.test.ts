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

import { youtubeThumb } from '../src/domain/social';
describe('studio covers', () => {
  it('finds YouTube covers and keeps only Cloudinary uploads', () => {
    expect(youtubeThumb('https://youtu.be/abcdEFG1234')).toBe('https://img.youtube.com/vi/abcdEFG1234/hqdefault.jpg');
    expect(youtubeThumb('https://www.youtube.com/watch?v=abcdEFG1234')).toContain('abcdEFG1234');
    expect(youtubeThumb('https://www.instagram.com/reel/abc')).toBe('');
    const [ok, bad] = cleanStudio([{ title: 'a', url: 'https://instagram.com/reel/a', image: 'https://res.cloudinary.com/x/y.jpg' }, { title: 'b', url: 'https://instagram.com/reel/b', image: 'https://evil.com/y.jpg' }]);
    expect(ok.image).toContain('cloudinary');
    expect(bad.image).toBeUndefined();
  });
});

import { reelIsOn } from '../src/domain/social';
describe('reel switches', () => {
  it('shows a saree reel only when it has a valid link and is not switched off', () => {
    expect(reelIsOn({ reelUrl: 'https://www.instagram.com/reel/abc' })).toBe(true);
    expect(reelIsOn({ reelUrl: 'https://www.instagram.com/reel/abc', reelEnabled: false })).toBe(false);
    expect(reelIsOn({ reelUrl: 'https://example.com/x' })).toBe(false);
    expect(reelIsOn({})).toBe(false);
  });
  it('keeps the off state of a studio row and accepts instagr.am links', () => {
    const [row] = cleanStudio([{ title: 'a', url: 'https://instagr.am/reel/a', enabled: false }]);
    expect(row.enabled).toBe(false);
  });
});
