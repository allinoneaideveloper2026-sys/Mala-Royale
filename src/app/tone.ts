import type { KuchuDesign, Product } from '../domain/types';
import { designKind } from '../domain/kuchu';

/** Border colour family for a product tile: offer, zigzag and fall, Kuchu, or plain saree. */
export type Tone = 'offer' | 'fall' | 'kuchu' | 'saree';

export function productTone(product: Product, kuchuList: KuchuDesign[]): Tone {
  if (product.offerPrice !== undefined && product.offerPrice < product.price) return 'offer';
  const compatible = kuchuList.filter(design => (product.compatibleKuchuIds || []).includes(design.id));
  if (compatible.some(design => designKind(design) === 'FALL')) return 'fall';
  if (/kuchu/i.test(product.category) || compatible.length > 0) return 'kuchu';
  return 'saree';
}
