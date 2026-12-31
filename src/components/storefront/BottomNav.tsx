import React from 'react';
import { BagIcon, HeartIcon, HomeIcon, SearchIcon, UserIcon } from './Icons';
import { useTr } from '../../lang/ui';

/** Phone navigation along the bottom of the screen. CSS shows it on phones only. */
export default function BottomNav({ onHome, onSearch, onSaved, onBag, onAccount }: { onHome: () => void; onSearch: () => void; onSaved: () => void; onBag: () => void; onAccount: () => void }) {
  const tr = useTr();
  const items = [
    { label: tr('Home'), Icon: HomeIcon, onClick: onHome },
    { label: tr('Search'), Icon: SearchIcon, onClick: onSearch },
    { label: tr('Saved'), Icon: HeartIcon, onClick: onSaved },
    { label: tr('Bag'), Icon: BagIcon, onClick: onBag },
    { label: tr('Account'), Icon: UserIcon, onClick: onAccount },
  ];
  return (
    <nav className="mr-bottom-nav" aria-label={tr('Quick navigation')}>
      {items.map(item => (
        <button key={item.label} type="button" onClick={item.onClick}>
          <item.Icon />
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
