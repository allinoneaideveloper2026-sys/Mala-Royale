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

/** Brand icons that link to the shop's pages. An icon appears only when the host has added that link. */
export function SocialIcons({ links }: { links: SocialLinks }) {
  const common = { target: '_blank', rel: 'noopener noreferrer', className: 'mr-social-icon' } as const;
  if (!links.instagram && !links.facebook && !links.whatsapp) return null;
  return (
    <div className="mr-social-icons" style={{ display: 'flex', gap: '0.7rem', marginTop: '0.9rem' }}>
      {links.instagram && (
        <a {...common} href={links.instagram} aria-label="Instagram" title="Instagram">
          <svg viewBox="0 0 40 40" width="38" height="38" role="img" aria-hidden="true">
            <defs><linearGradient id="mr-ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#feda75" /><stop offset=".35" stopColor="#fa7e1e" /><stop offset=".6" stopColor="#d62976" /><stop offset=".85" stopColor="#962fbf" /><stop offset="1" stopColor="#4f5bd5" /></linearGradient></defs>
            <rect width="40" height="40" rx="10" fill="url(#mr-ig)" />
            <rect x="10" y="10" width="20" height="20" rx="6" fill="none" stroke="#fff" strokeWidth="2.2" />
            <circle cx="20" cy="20" r="4.8" fill="none" stroke="#fff" strokeWidth="2.2" />
            <circle cx="26.3" cy="13.7" r="1.4" fill="#fff" />
          </svg>
        </a>
      )}
      {links.facebook && (
        <a {...common} href={links.facebook} aria-label="Facebook" title="Facebook">
          <svg viewBox="0 0 40 40" width="38" height="38" role="img" aria-hidden="true">
            <circle cx="20" cy="20" r="20" fill="#1877F2" />
            <path fill="#fff" d="M22.2 33V21.6h3.7l.6-4.4h-4.3v-2.8c0-1.3.4-2.1 2.2-2.1h2.3V8.4c-.4 0-1.8-.2-3.4-.2-3.4 0-5.7 2.1-5.7 5.8v3.2H14v4.4h3.6V33z" />
          </svg>
        </a>
      )}
      {links.whatsapp && (
        <a {...common} href={links.whatsapp} aria-label="WhatsApp" title="WhatsApp">
          <svg viewBox="0 0 40 40" width="38" height="38" role="img" aria-hidden="true">
            <circle cx="20" cy="20" r="20" fill="#25D366" />
            <path fill="#fff" d="M20.1 9.5a10.4 10.4 0 0 0-8.9 15.7L9.7 30.5l5.4-1.4a10.4 10.4 0 1 0 5-19.6zm0 18.9c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.2.8.9-3.1-.2-.3a8.5 8.5 0 1 1 7.2 4zm4.7-6.3c-.3-.1-1.5-.7-1.8-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.5-.7-2.4-1.3-3.4-2.9-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.7.7-1 1.600-1 2.600s.7 2 .8 2.100c.1.100 1.900 3 4.700 4.100 1.700.7 2.400.7 3.300.6.500-.1 1.600-.7 1.800-1.300.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.6-.3z" />
          </svg>
        </a>
      )}
    </div>
  );
}
