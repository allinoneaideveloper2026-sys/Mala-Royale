import React, { useState } from 'react';

/** An on/off switch for host decisions. The parent decides what happens (and asks to confirm) when it is flipped. */
export default function ToggleSwitch({ checked, label, onChange, disabled = false }: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => Promise<void> | void;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const flip = async () => {
    setBusy(true);
    try { await onChange(!checked); } finally { setBusy(false); }
  };
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled || busy} onClick={() => void flip()} className={`mr-switch${checked ? ' mr-switch-on' : ''}`}>
      <span className="mr-switch-track"><span className="mr-switch-knob" /></span>
      <span>{label}</span>
    </button>
  );
}
