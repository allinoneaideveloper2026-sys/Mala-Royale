import React, { useEffect, useState } from 'react';
import { benefitText, offerEnds, offerHeadline, ruleIsLive, type DiscountRule } from '../../domain/discounts';
import type { Product } from '../../domain/types';
import { SparkleIcon } from './Icons';
import { buildOffers, type BrowsingContext, type OfferAction } from '../AIOfferBanner/offerEngine';

interface Slide { id: string; title: string; line: string; small: string; cta: string; image?: string; go: () => void }

/** One banner under the header: the host's live offers first, then suggestions built from the catalogue and browsing. */
export default function OfferBanner({ rules, products, context, activeCategory, cartCount, onAction, onShop, tr }: {
  rules: DiscountRule[];
  products: Product[];
  context: BrowsingContext;
  activeCategory: string;
  cartCount: number;
  onAction: (action: OfferAction) => void;
  onShop: () => void;
  tr: (text: string) => string;
}) {
  const now = Date.now();
  const hostSlides: Slide[] = rules.filter(rule => ruleIsLive(rule, now)).map(rule => {
    const ends = offerEnds(rule);
    return {
      id: rule.id, title: rule.name, line: offerHeadline(rule),
      small: `${tr('Applied automatically at checkout')}${ends ? ` · ${tr('ends')} ${ends}` : ''}`,
      cta: tr('Shop now'), go: onShop,
    };
  });
  const dynamicSlides: Slide[] = buildOffers({ products, context, activeCategory, cartCount, now }).map(offer => ({
    id: `auto-${offer.id}`, title: offer.headline, line: offer.subline, small: offer.badge || '',
    cta: offer.cta.label, image: offer.imageUrl, go: () => onAction(offer.cta.action),
  }));
  const slides = [...hostSlides, ...dynamicSlides];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (slides.length < 2 || paused) return undefined;
    const timer = window.setInterval(() => setIndex(current => current + 1), 5000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);
  if (slides.length === 0) return null;
  const slide = slides[index % slides.length];
  return (
    <section className="mr-promo" aria-label={tr('Offers')} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mr-promo-inner" key={slide.id}>
        {slide.image
          ? <img loading="lazy" src={slide.image} alt="" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '10px' }} />
          : <span className="mr-promo-spark" aria-hidden="true"><SparkleIcon /></span>}
        <div style={{ textAlign: 'center' }}>
          <div className="mr-promo-title">{slide.title}</div>
          <div className="mr-promo-line">{slide.line}</div>
          {slide.small && <div className="mr-promo-small">{slide.small}</div>}
        </div>
        <button type="button" className="mr-btn mr-btn-gold" onClick={slide.go} style={{ padding: '0.5rem 1.2rem' }}>{slide.cta}</button>
      </div>
      {slides.length > 1 && (
        <div className="mr-promo-dots" aria-hidden="true">{slides.map((item, position) => <i key={item.id} style={{ opacity: position === index % slides.length ? 1 : 0.35 }} />)}</div>
      )}
      <span className="mr-sr-only">{hostSlides.length > 0 ? benefitText(rules.filter(rule => ruleIsLive(rule, now))[0]) : ''}</span>
    </section>
  );
}
