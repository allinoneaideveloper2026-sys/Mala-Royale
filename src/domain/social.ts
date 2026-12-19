// Social pages and "Studio" reels. All links are checked here, so only real https links to known sites can be saved or shown.
export interface SocialLinks { instagram: string; facebook: string; whatsapp: string }
export interface StudioItem { id: string; title: string; url: string }

const HOSTS: Record<'instagram' | 'facebook' | 'whatsapp' | 'video', RegExp> = {
  instagram: /(^|\.)instagram\.com$/i,
  facebook: /(^|\.)(facebook\.com|fb\.com|fb\.watch|fb\.me)$/i,
  whatsapp: /(^|\.)(wa\.me|whatsapp\.com)$/i,
  video: /(^|\.)(instagram\.com|facebook\.com|fb\.watch|fb\.com|youtube\.com|youtu\.be)$/i,
};

/** Returns the cleaned https link, or '' when it is empty or not from the expected site. */
export function cleanLink(kind: keyof typeof HOSTS, value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === 'https:' && HOSTS[kind].test(url.hostname) ? url.toString() : '';
  } catch {
    return '';
  }
}

export const EMPTY_SOCIAL: SocialLinks = { instagram: '', facebook: '', whatsapp: '' };

export function cleanSocial(data: Partial<Record<keyof SocialLinks, unknown>> | undefined): SocialLinks {
  return { instagram: cleanLink('instagram', data?.instagram), facebook: cleanLink('facebook', data?.facebook), whatsapp: cleanLink('whatsapp', data?.whatsapp) };
}

export function cleanStudio(items: unknown): StudioItem[] {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 30).flatMap((item, index) => {
    const url = cleanLink('video', (item as { url?: unknown })?.url);
    const title = String((item as { title?: unknown })?.title ?? '').trim().slice(0, 80);
    return url ? [{ id: String((item as { id?: unknown })?.id || `v${index}`), title: title || 'Watch on social media', url }] : [];
  });
}

export const platformOf = (url: string): 'Instagram' | 'Facebook' | 'YouTube' =>
  /instagram\.com/i.test(url) ? 'Instagram' : /youtu/i.test(url) ? 'YouTube' : 'Facebook';
