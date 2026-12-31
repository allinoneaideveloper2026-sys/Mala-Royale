import React from 'react';
import { BagIcon, HeartIcon, SearchIcon, UserIcon } from './Icons';

/** Sticky header: logo, category menu, search, saved items and the bag. */
export default function SiteHeader({
  links,
  account,
  onHome,
  search,
  onSearch,
  wishlistCount,
  wishlistActive,
  onWishlist,
  cartCount,
  onCart,
  onOrders,
  orderCount = 0,
  shopping,
  tr,
}: {
  /** Page links such as About us and Contact. */
  links: Array<{ label: string; onClick: () => void }>;
  /** The shopper's profile button (or Sign in when signed out). */
  account?: { signedIn: boolean; text?: string; label: string; onClick: () => void };
  onHome: () => void;
  search: string;
  onSearch: (value: string) => void;
  wishlistCount: number;
  wishlistActive: boolean;
  onWishlist: () => void;
  cartCount: number;
  onCart: () => void;
  onOrders?: () => void;
  orderCount?: number;
  /** Staff do not need the bag and saved-items buttons. */
  shopping: boolean;
  tr: (text: string) => string;
}) {
  return (
    <header className="mr-header">
      <div className="mr-header-row">
        <a className="mr-logo" href="#top" aria-label="Mala Royale home" onClick={event => { event.preventDefault(); onHome(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
          <img src="./brand/logo-monogram.png" alt="Mala Royale - Where Tradition Meets Royalty" width="56" height="56" style={{ height: '56px', width: '56px' }} />
        </a>
        {shopping && (
          <div className="mr-search" role="search">
            <SearchIcon />
            <input type="search" value={search} onChange={event => onSearch(event.target.value)} placeholder={tr('Search sarees, colours, Kuchu...')} aria-label={tr('Search')} />
          </div>
        )}
        <div style={{ display: 'flex', gap: '0.2rem', marginLeft: shopping ? 0 : 'auto' }}>
          {account && (
            <button type="button" className="mr-icon-btn mr-account" onClick={account.onClick} aria-label={account.text || (account.signedIn ? `${tr('My profile')}: ${account.label}` : tr('Sign in'))} title={account.signedIn ? account.label : `${account.label}. This site is in English; use your browser's Google Translate for other languages.`}>
              <UserIcon />
              <span className="mr-account-label">{account.text || (account.signedIn ? tr('Profile') : tr('Sign in'))}</span>
            </button>
          )}
          {shopping && (
            <button type="button" className="mr-icon-btn" onClick={onWishlist} aria-pressed={wishlistActive} aria-label={`${tr('Saved items')} (${wishlistCount})`} style={wishlistActive ? { background: 'var(--mr-tint-strong)' } : undefined}>
              <HeartIcon filled={wishlistActive} />
              {wishlistCount > 0 && <span className="mr-badge-dot">{wishlistCount}</span>}
            </button>
          )}
          {shopping && (
            <>
            {onOrders && <button type="button" className="mr-icon-btn mr-orders-link" onClick={onOrders} style={{ width: 'auto', padding: '0 0.7rem', fontWeight: 600 }} aria-label={tr('My orders')}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 3h12v18H6z" /><path d="M9 8h6M9 12h6M9 16h4" /></svg><span className="mr-orders-text">{tr('My orders')}{orderCount > 0 ? ` (${orderCount})` : ''}</span></button>}
            <button type="button" className="mr-icon-btn" onClick={onCart} aria-label={`${tr('Bag')} (${cartCount})`}>
              <BagIcon />
              {cartCount > 0 && <span key={cartCount} className="mr-badge-dot mr-bump">{cartCount}</span>}
            </button>
            </>
          )}
        </div>
      </div>
      {links.length > 0 && (
        <nav className="mr-nav" aria-label={tr('Information')}>
          {links.map(link => <button key={link.label} type="button" onClick={link.onClick}>{link.label}</button>)}
        </nav>
      )}
    </header>
  );
}
