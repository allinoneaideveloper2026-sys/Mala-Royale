import React from 'react';

const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const SearchIcon = () => <svg {...base} width={18} height={18}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>;
export const BagIcon = () => <svg {...base}><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
export const HeartIcon = ({ filled = false }: { filled?: boolean }) => (
  <svg {...base} fill={filled ? 'currentColor' : 'none'}><path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9Z" /></svg>
);
export const DressIcon = () => <svg {...base}><path d="M9 3h6l3 5-2 2v11H8V10L6 8l3-5Z" /><path d="M9 3a3 3 0 0 0 6 0" /></svg>;
export const SareeIcon = () => <svg {...base}><path d="M8 3h8l1.5 4-3 2.5L17 21H7l2.5-11.5-3-2.5L8 3Z" /><path d="M10.5 9.5V21" /><path d="M12 9.5V21" /><path d="M13.5 9.5V21" /><path d="M5.5 7.5h13" /></svg>;
export const TasselIcon = () => <svg {...base}><path d="M12 3v7" /><path d="M8.5 10h7" /><path d="M9 10l-1 11" /><path d="M12 10v11" /><path d="M15 10l1 11" /></svg>;
export const SparkleIcon = () => <svg {...base}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /></svg>;
export const TruckIcon = () => <svg {...base}><path d="M3 7h11v9H3Z" /><path d="M14 10h4l3 3v3h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></svg>;
export const CheckIcon = () => <svg {...base}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const GemIcon = () => <svg {...base}><path d="M7 4h10l4 5-9 11L3 9l4-5Z" /><path d="M3 9h18" /><path d="M10 4l-1 5 3 11 3-11-1-5" /></svg>;
export const CrownIcon = () => <svg {...base}><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8Z" /></svg>;
export const ChatIcon = () => <svg {...base}><path d="M4 5h16v11H9l-5 4V5Z" /></svg>;
export const PinIcon = () => <svg {...base}><path d="M12 21s-6-5.2-6-10a6 6 0 0 1 12 0c0 4.8-6 10-6 10Z" /><circle cx="12" cy="11" r="2.2" /></svg>;
export const LinkIcon = () => <svg {...base}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>;
export const HomeIcon = () => <svg {...base}><path d="M4 11l8-7 8 7v9H4v-9Z" /><path d="M10 20v-5h4v5" /></svg>;
export const SearchIcon = () => <svg {...base}><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" /></svg>;
export const BagIcon = () => <svg {...base}><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
export const UserIcon = () => <svg {...base}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
