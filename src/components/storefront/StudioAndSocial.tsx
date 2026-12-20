import React from 'react';
import { platformOf, type SocialLinks, type StudioItem } from '../../domain/social';

export interface StudioCard { id: string; title: string; url: string; image?: string; productId?: string; code?: string }

/** "Mala Royale Studio": reels and videos the host added. Shown only when there is at least one. */
export function StudioSection({ cards, onOpenProduct, tr }: { cards: StudioCard[]; onOpenProduct: (id: string) => void; tr: (text: string) => string }) {
  if (cards.length === 0) return null;
  return (
    <section className="mr-wrap mr-studio" aria-label={tr('Mala Royale Studio')}>
      <div className="mr-row-title"><h2>{tr('Mala Royale Studio')}</h2></div>
      <p className="mr-studio-sub">{tr('Reels and videos from the Mala Royale universe.')}</p>
      <div className="mr-studio-row">
        {cards.map(card => (
          <article key={card.id} className="mr-studio-card">
            <a className="mr-studio-cover" href={card.url} target="_blank" rel="noopener noreferrer" aria-label={`${tr('Watch')}: ${card.title}`}>
              {card.image && <img src={card.image} alt="" loading="lazy" />}
              <span className="mr-studio-play" aria-hidden="true">▶</span>
              <span className="mr-studio-platform">{platformOf(card.url)}</span>
            </a>
            <strong>{card.title}</strong>
            {card.code && <small className="mr-studio-code">{tr('Item ID')}: {card.code}</small>}
            <div className="mr-studio-actions">
              <a className="mr-btn" href={card.url} target="_blank" rel="noopener noreferrer">{tr('Watch')}</a>
              {card.productId && <button type="button" className="mr-btn mr-btn-ghost" onClick={() => onOpenProduct(card.productId as string)}>{tr('View saree')}</button>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** "Follow Mala Royale": shown only for the pages the host has added. */
export function SocialSection({ links, tr }: { links: SocialLinks; tr: (text: string) => string }) {
  const entries = ([['Instagram', links.instagram], ['Facebook', links.facebook], ['WhatsApp', links.whatsapp]] as const).filter(([, url]) => url);
  if (entries.length === 0) return null;
  return (
    <section className="mr-wrap mr-social" aria-label={tr('Social media')}>
      <div className="mr-row-title"><h2>{tr('Social media')}</h2></div>
      <div className="mr-social-row">
        {entries.map(([name, url]) => <a key={name} className="mr-btn mr-btn-ghost" href={url} target="_blank" rel="noopener noreferrer">{name}</a>)}
      </div>
    </section>
  );
}

export type { StudioItem };
