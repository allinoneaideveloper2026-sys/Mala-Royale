import type { KuchuDesign, Product } from '../domain/types';
import { designKind } from '../domain/kuchu';

/**
 * Short labels shown on a product tile: SAREE, KUCHU and ZIGZAG + FALL.
 * Kuchu and fall use the same compatibility rule as the shop's "Kuchu available" and
 * "Zigzag (pico) and fall" filters, so the stickers and the filters always agree.
 */
export function productStickers(product: Product, kuchuList: KuchuDesign[]): string[] {
  const labels: string[] = [];
  if (/saree/i.test(product.category)) labels.push('SAREE');
  const compatible = kuchuList.filter(design => (product.compatibleKuchuIds || []).includes(design.id));
  if (/kuchu/i.test(product.category) || compatible.some(design => designKind(design) === 'KUCHU')) labels.push('KUCHU');
  if (compatible.some(design => designKind(design) === 'FALL')) labels.push('ZIGZAG + FALL');
  return labels;
}
