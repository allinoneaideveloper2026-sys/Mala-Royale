import React, { useState } from 'react';
import { composeHostAlert, parseGroupTarget, shareLink, validateGroupTarget, type HostAlertSettings as Settings } from '../../domain/hostAlerts';
import type { Order } from '../../domain/types';

const sampleOrder = (): Order => ({
  orderId: 'MR-TEST01',
  userId: 'test',
  stage: 'ORDER_RECEIVED',
  createdAt: new Date().toISOString(),
  itemTotal: 4250,
  address: { fullName: 'Test Customer' },
  items: [{ productId: 'p1', name: 'Sample Silk Saree', price: 4000, quantity: 1, color: 'Maroon', kuchuName: 'Baby', kuchuPrice: 250 }],
} as unknown as Order);

/** Where new-order alerts go: the shop's WhatsApp group link or id, and an on/off switch. */
export default function HostAlertSettings({ settings, onSave }: { settings: Settings; onSave: (settings: Settings) => Promise<void> }) {
  const [link, setLink] = useState(settings.groupLink);
  const [active, setActive] = useState(settings.active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const dirty = link.trim() !== settings.groupLink || active !== settings.active;
  const target = parseGroupTarget(link);

  const save = async () => {
    const problem = validateGroupTarget(link);
    if (problem) { setError(problem); return; }
    setBusy(true);
    setError('');
    try {
      await onSave({ groupLink: link.trim(), active });
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#fff', padding: '1.2rem', border: '1px solid #ddd', borderRadius: '8px', marginBottom: '2rem' }}>
      <h3 style={{ margin: '0 0 0.4rem' }}>New-order alerts to the WhatsApp group</h3>
      <p style={{ margin: '0 0 0.8rem', color: '#666', fontSize: '0.9rem' }}>
        Paste your team's WhatsApp group invite link (or the group id). When a customer places an order, a new-order card appears here on your screen with the short alert text
        (order number, customer, items with colour and Kuchu, total and time in IST) and a button that opens WhatsApp so you can send it to the group in one tap.
        <strong> Note:</strong> a WhatsApp invite link only lets people join the group; WhatsApp does not allow a website to post into a group from a link. Fully automatic posting needs the server option described in DEPLOY_CLOUDFLARE.md.
      </p>
      <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
        WhatsApp group invite link or group id
        <input value={link} onChange={event => { setLink(event.target.value); setSaved(false); setError(''); }} placeholder="https://chat.whatsapp.com/..." style={{ padding: '0.55rem', border: '1px solid var(--mr-line)', borderRadius: '8px', fontWeight: 400 }} />
      </label>
      {link.trim() && target.kind === 'invalid' && <p role="alert" style={{ color: '#b00020', fontSize: '0.85rem', margin: '0.3rem 0' }}>{validateGroupTarget(link)}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.8rem', alignItems: 'center', marginTop: '0.7rem' }}>
        <label className="mr-switch" style={{ margin: 0 }}>
          <input type="checkbox" checked={active} onChange={event => { setActive(event.target.checked); setSaved(false); }} aria-label="New-order alerts on or off" />
          <span className="mr-switch-track" aria-hidden="true" />
          <strong>{active ? 'Alerts ON' : 'Alerts OFF'}</strong>
        </label>
        {target.kind === 'link' && <a className="mr-btn mr-btn-ghost" href={target.value} target="_blank" rel="noreferrer">Open the group</a>}
        <a className="mr-btn mr-btn-ghost" href={shareLink(composeHostAlert(sampleOrder()))} target="_blank" rel="noreferrer">Send a test alert</a>
      </div>
      {error && <p role="alert" style={{ color: '#b00020' }}>{error}</p>}
      <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center', marginTop: '0.9rem' }}>
        <button type="button" className="mr-btn" disabled={!dirty || busy} onClick={() => void save()}>{busy ? 'Saving...' : 'Save alert settings'}</button>
        {saved && !dirty && <span role="status" style={{ color: '#1b5e20' }}>Saved{active ? '. You will get a card for each new order.' : '. Alerts are off.'}</span>}
      </div>
    </div>
  );
}
