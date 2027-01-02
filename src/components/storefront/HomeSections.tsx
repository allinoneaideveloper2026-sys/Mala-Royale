import { colorLabel } from '../../domain/itemCode';
import React from 'react';
import { SareeIcon, SparkleIcon, TasselIcon, TruckIcon } from './Icons';

/** Full-width banner with the brand artwork and two shortcuts. */
export function HeroBanner({ onShop, onKuchu, tr }: { onShop: () => void; onKuchu?: () => void; tr: (text: string) => string }) {
  return (
    <section className="mr-hero" aria-label="Mala Royale">
      <h1 className="mr-sr-only">Mala Royale - Where Tradition Meets Royalty</h1>
      <img src="./brand/hero-banner.webp" srcSet="./brand/hero-banner-640.webp 640w, ./brand/hero-banner-1024.webp 1024w, ./brand/hero-banner.webp 1254w" sizes="(max-width: 900px) 100vw, 1254px" alt="" width="1254" height="578" fetchPriority="high" />
      <div className="mr-hero-cta">
        <button type="button" className="mr-btn mr-btn-gold" onClick={onShop}>{tr('Shop Sarees')}</button>
        {onKuchu && <button type="button" className="mr-btn mr-btn-ghost" onClick={onKuchu}>{tr('Sarees with Kuchu')}</button>}
      </div>
    </section>
  );
}

export interface CategoryTile {
  name: string;
  count: number;
  image?: string;
}

const iconFor = (name: string) => (/kuchu/i.test(name) ? './brand/icon-kuchu.png' : /saree/i.test(name) ? './brand/icon-sarees.png' : './brand/icon-collections.png');

/** Round category tiles with the first product photo of each category (Nykaa-style browsing row). */
export function CategoryTiles({ tiles, active, onSelect, tr, kuchu }: { tiles: CategoryTile[]; active: string; onSelect: (name: string) => void; tr: (text: string) => string; kuchu?: { count: number; active: boolean; onOpen: () => void } }) {
  if (tiles.length === 0 && !(kuchu && kuchu.count > 0)) return null;
  return (
    <section className="mr-wrap" aria-label={tr('Shop by category')}>
      <div className="mr-row-title"><h2>{tr('Shop by category')}</h2></div>
      <div className="mr-tiles">
        {tiles.map(tile => (
          <button key={tile.name} type="button" className="mr-tile" aria-pressed={active === tile.name} onClick={() => onSelect(tile.name)}>
            <div className="mr-tile-img">
              <span>
                {tile.image
                  ? <img src={tile.image} alt="" loading="lazy" />
                  : <img className="mr-tile-icon" src={iconFor(tile.name)} alt="" loading="lazy" />}
              </span>
            </div>
            <div className="mr-tile-label">{tr(tile.name)} <span style={{ color: '#888', fontWeight: 400 }}>({tile.count})</span></div>
          </button>
        ))}
        {kuchu && kuchu.count > 0 && (
          <button type="button" className="mr-tile mr-tile-kuchu" aria-pressed={kuchu.active} onClick={kuchu.onOpen}>
            <div className="mr-tile-img"><span><img className="mr-tile-icon" src="./brand/icon-kuchu.png" alt="" loading="lazy" /></span></div>
            <div className="mr-tile-label">{tr('Kuchu available')} <span style={{ color: '#888', fontWeight: 400 }}>({kuchu.count})</span></div>
            <div className="mr-tile-note">{tr('Tassel work for certain sarees')}</div>
          </button>
        )}
      </div>
    </section>
  );
}

const TRUST = [
  { Icon: SareeIcon, title: 'Saree boutique', text: 'Genuine, trending, luxurious sarees' },
  { Icon: TasselIcon, title: 'Saree + Kuchu work', text: 'Hand-finished tassels matched to your saree' },
  { Icon: SparkleIcon, title: 'Ready to drape', text: 'Fall, pico and Kuchu: a fully finished saree' },
  { Icon: TruckIcon, title: 'Delivery across India', text: 'India Post, DTDC and Blue Dart' },
];

export function TrustRow({ tr }: { tr: (text: string) => string }) {
  return (
    <section className="mr-wrap mr-trust" aria-label={tr('Why Mala Royale')}>
      {TRUST.map(item => (
        <div key={item.title} className="mr-trust-card">
          <span className="mr-trust-icon" aria-hidden="true"><item.Icon /></span>
          <strong>{tr(item.title)}</strong>
          <span>{tr(item.text)}</span>
        </div>
      ))}
    </section>
  );
}

export interface ColorTile {
  name: string;
  hex: string;
  count: number;
}

/** "Shop by colour": tap a colour to see every design that comes in it. */
export function ColorRow({ colors, active, onSelect, tr }: { colors: ColorTile[]; active: string; onSelect: (name: string) => void; tr: (text: string) => string }) {
  if (colors.length === 0) return null;
  return (
    <section className="mr-wrap" aria-label={tr('Shop by colour')}>
      <div className="mr-row-title"><h2>{tr('Shop by colour')}</h2>{active && <button type="button" className="mr-chip" onClick={() => onSelect('')}>{tr('Clear colour')}</button>}</div>
      <div className="mr-colors">
        {colors.map(color => (
          <button key={color.name} type="button" className="mr-color" aria-pressed={active === color.name} onClick={() => onSelect(active === color.name ? '' : color.name)}>
            <span className="mr-color-dot" style={{ background: color.hex }} />
            {tr(colorLabel(color.name))}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Placeholder cards shown while the catalog loads, so the page never looks empty. */
export function ProductSkeletons({ count = 6 }: { count?: number }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.8rem' }} aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} style={{ background: '#fff', borderRadius: '10px', overflow: 'hidden' }}>
          <div className="mr-skeleton" style={{ height: '300px', borderRadius: 0 }} />
          <div style={{ padding: '1rem', display: 'grid', gap: '0.6rem' }}>
            <div className="mr-skeleton" style={{ height: '18px', width: '70%' }} />
            <div className="mr-skeleton" style={{ height: '14px', width: '40%' }} />
            <div className="mr-skeleton" style={{ height: '36px' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
