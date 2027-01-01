import React, { useState } from 'react';
import { colorLabel } from '../../domain/itemCode';
import type { CategoryTile, ColorTile } from './HomeSections';

const PRICE_BANDS: Array<[string, string]> = [['0-500', 'Under ₹500'], ['500-1000', '₹500 to ₹1,000'], ['1000-1500', '₹1,000 to ₹1,500'], ['1500-2000', '₹1,500 to ₹2,000'], ['2000-100000000', 'Above ₹2,000']];

export interface FilterPanelProps {
  categories: CategoryTile[]; category: string; onCategory: (name: string) => void; totalCount: number;
  kuchu: { count: number; active: boolean; onToggle: () => void };
  fall?: { count: number; active: boolean; onToggle: () => void };
  colors: ColorTile[]; color: string; onColor: (name: string) => void;
  priceBand: string; onPrice: (band: string) => void;
  toggles: Array<{ label: string; on: boolean; onToggle: () => void }>;
  tr: (text: string) => string;
}

/** The left-hand filters (laptop) or the Filters drawer (phone). Long lists show the first few, with a link for the rest. */
export default function FilterPanel(p: FilterPanelProps) {
  const [allCategories, setAllCategories] = useState(false);
  const [allColors, setAllColors] = useState(false);
  const categories = allCategories ? p.categories : p.categories.slice(0, 6);
  const colors = allColors ? p.colors : p.colors.slice(0, 8);
  return (
    <div className="mr-fp">
      <details open className="mr-fp-group" data-group="category">
        <summary>{p.tr('Shop by category')}</summary>
        <button type="button" className="mr-fp-item" aria-pressed={p.category === 'All' && !p.kuchu.active} onClick={() => { p.onCategory('All'); if (p.kuchu.active) p.kuchu.onToggle(); }}><span>{p.tr('All sarees')}</span><span>{p.totalCount}</span></button>
        {categories.map(item => <button key={item.name} type="button" className="mr-fp-item" aria-pressed={p.category === item.name} onClick={() => p.onCategory(p.category === item.name ? 'All' : item.name)}><span>{p.tr(item.name)}</span><span>{item.count}</span></button>)}
        {p.categories.length > 6 && <button type="button" className="mr-fp-more" onClick={() => setAllCategories(value => !value)}>{allCategories ? p.tr('Show fewer') : `${p.tr('Show all')} (${p.categories.length})`}</button>}
        {p.kuchu.count > 0 && <button type="button" className="mr-fp-item mr-fp-kuchu" aria-pressed={p.kuchu.active} onClick={p.kuchu.onToggle}><span>{p.tr('Kuchu available')}</span><span>{p.kuchu.count}</span></button>}
        {p.fall && p.fall.count > 0 && <button type="button" className="mr-fp-item mr-fp-kuchu" aria-pressed={p.fall.active} onClick={p.fall.onToggle}><span>{p.tr('Zigzag (pico) and fall available')}</span><span>{p.fall.count}</span></button>}
      </details>
      {p.colors.length > 0 && (
        <details open className="mr-fp-group" data-group="colour">
          <summary>{p.tr('Shop by colour')}</summary>
          <div className="mr-fp-colors">
            {colors.map(item => (
              <button key={item.name} type="button" className="mr-fp-color" aria-pressed={p.color === item.name} title={`${colorLabel(item.name)} (${item.count})`} onClick={() => p.onColor(p.color === item.name ? '' : item.name)}>
                <i style={{ background: item.hex }} />{p.tr(colorLabel(item.name))}
              </button>
            ))}
          </div>
          {p.colors.length > 8 && <button type="button" className="mr-fp-more" onClick={() => setAllColors(value => !value)}>{allColors ? p.tr('Show fewer') : `${p.tr('More colours')} (${p.colors.length - 8})`}</button>}
        </details>
      )}
      <details open className="mr-fp-group" data-group="price">
        <summary>{p.tr('Price')}</summary>
        {PRICE_BANDS.map(([band, label]) => <button key={band} type="button" className="mr-fp-item" aria-pressed={p.priceBand === band} onClick={() => p.onPrice(p.priceBand === band ? '' : band)}><span>{p.tr(label)}</span></button>)}
      </details>
      <details open className="mr-fp-group" data-group="show">
        <summary>{p.tr('Show only')}</summary>
        {p.toggles.map(item => <button key={item.label} type="button" className="mr-fp-item" aria-pressed={item.on} onClick={item.onToggle}><span>{p.tr(item.label)}</span><span>{item.on ? p.tr('On') : ''}</span></button>)}
      </details>
    </div>
  );
}
