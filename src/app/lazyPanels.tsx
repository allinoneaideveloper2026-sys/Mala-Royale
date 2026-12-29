import { lazy } from 'react';

// Heavy, staff-only or rarely used screens are loaded on demand so the customer storefront bundle stays small.
export const HostAnalytics = lazy(() => import('../components/host/HostAnalytics'));
export const ShopperSignals = lazy(() => import('../components/host/ShopperSignals'));
export const MasterLedger = lazy(() => import('../components/host/MasterLedger'));
export const FeedbackPanel = lazy(() => import('../components/host/FeedbackPanel'));
export const HostOrderActions = lazy(() => import('../components/host/HostOrderActions'));
export const ParcelSheet = lazy(() => import('../components/host/ParcelSheet'));
export const ShareMenu = lazy(() => import('../components/storefront/ShareMenu'));
export const LazyFallback = () => <p style={{ padding: '0.75rem', color: '#6b6b6b' }}>Loading…</p>;
