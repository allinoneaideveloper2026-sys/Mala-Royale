import type { KuchuDesign, Product } from '../domain/types';
import { designKind } from '../domain/kuchu';

export type StickerKind = 'saree' | 'kuchu' | 'fall' | 'ready';
export interface StickerTag { kind: StickerKind; label: string }

/**
 * Tags shown on a product photo. Kuchu and fall use the same compatibility rule as the
 * shop's filters. A saree with Kuchu and zigzag + fall gets one combined tag.
 */
export function productStickers(product: Product, kuchuList: KuchuDesign[]): StickerTag[] {
  const compatible = kuchuList.filter(design => (product.compatibleKuchuIds || []).includes(design.id));
  const isSaree = /saree/i.test(product.category);
  const hasKuchu = /kuchu/i.test(product.category) || compatible.some(design => designKind(design) === 'KUCHU');
  const hasFall = compatible.some(design => designKind(design) === 'FALL');
  if (isSaree && hasKuchu && hasFall) return [{ kind: 'ready', label: 'Ready-to-drape saree' }];
  const tags: StickerTag[] = [];
  if (isSaree) tags.push({ kind: 'saree', label: 'Saree' });
  if (hasKuchu) tags.push({ kind: 'kuchu', label: 'Kuchu' });
  if (hasFall) tags.push({ kind: 'fall', label: 'Zigzag + fall' });
  return tags;
}
