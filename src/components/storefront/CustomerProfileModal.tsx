import React, { useEffect, useRef, useState } from 'react';
import type { CustomerAddress, PincodeCheck, SavedDeliveryAddress } from '../../domain/types';
import { isAddressComplete } from '../../domain/address';
import { nextAddressLabel, showWhatsApp, sortAddresses, validateProfileFields, type CustomerProfile } from '../../domain/profile';
import DeliveryAddressFields from '../checkout/DeliveryAddressFields';

const emptyAddress = (name: string, phone: string): CustomerAddress => ({
  fullName: name, phone, street1: '', street2: '', landmark1: '', landmark2: '', city: '', taluk: '', district: '', state: '', country: 'India', pincode: '', googleMapsPin: '', consentTimestamp: '',
} as CustomerAddress);

const summary = (address: CustomerAddress) => [address.fullName, address.street1, address.landmark1, address.city, address.district, address.state, address.pincode].filter(Boolean).join(', ');

/** "My profile": Customer ID, Gmail, name, WhatsApp number, and saved delivery addresses with one marked Primary. */
export default function CustomerProfileModal({
  profile,
  loadError,
  onSignOut,
  gmail,
  addresses,
  onSaveProfile,
  onSaveAddress,
  onDeleteAddress,
  onSetPrimary,
  checkPincode,
  onClose,
  tr,
}: {
  profile: CustomerProfile | null;
  loadError?: string;
  onSignOut: () => void;
  gmail: string;
  addresses: SavedDeliveryAddress[];
  onSaveProfile: (fields: { name: string; whatsappNumber: string }) => Promise<void>;
  onSaveAddress: (address: CustomerAddress, options: { id?: string; label: string; makePrimary: boolean }) => Promise<void>;
  onDeleteAddress: (id: string) => Promise<void>;
  onSetPrimary: (id: string) => Promise<void>;
  checkPincode: (pincode: string) => Promise<PincodeCheck>;
  onClose: () => void;
  tr: (text: string) => string;
}) {
  const [name, setName] = useState(profile?.name || '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsappNumber ? showWhatsApp(profile.whatsappNumber) : '');
  const [profileError, setProfileError] = useState('');
  const [profileNote, setProfileNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const [editing, setEditing] = useState<null | { id?: string }>(null);
  const [draft, setDraft] = useState<CustomerAddress>(emptyAddress('', ''));
  const [label, setLabel] = useState('Home');
  const [makePrimary, setMakePrimary] = useState(true);
  const [checking, setChecking] = useState(false);
  const [addressError, setAddressError] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  // The profile arrives a moment after sign-in: fill the boxes once, when it first loads.
  useEffect(() => {
    if (!profile) return;
    setName(current => current || profile.name);
    setWhatsapp(current => current || (profile.whatsappNumber ? showWhatsApp(profile.whatsappNumber) : ''));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.customerId]);

  const profileChanged = profile ? name.trim() !== profile.name || whatsapp.replace(/\D/g, '') !== profile.whatsappNumber.replace(/\D/g, '') : false;

  const saveProfile = async () => {
    const problem = validateProfileFields({ name, whatsappNumber: whatsapp });
    if (problem) { setProfileError(problem); setProfileNote(''); return; }
    setBusy(true);
    setProfileError('');
    try {
      await onSaveProfile({ name, whatsappNumber: whatsapp });
      setProfileNote(tr('Saved.'));
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : tr('Could not save your profile.'));
    } finally {
      setBusy(false);
    }
  };

  const copyId = async () => {
    if (!profile) return;
    try { await navigator.clipboard.writeText(profile.customerId); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked: the ID is still on screen */ }
  };

  const startAdd = () => {
    setDraft(emptyAddress(name.trim(), whatsapp.replace(/\D/g, '').slice(-10)));
    setLabel(nextAddressLabel(addresses));
    setMakePrimary(addresses.length === 0);
    setAddressError('');
    setEditing({});
  };

  const startEdit = (address: SavedDeliveryAddress) => {
    const { id, label: savedLabel, isPrimary, ...rest } = address;
    setDraft(rest as CustomerAddress);
    setLabel(savedLabel || 'Address');
    setMakePrimary(Boolean(isPrimary));
    setAddressError('');
    setEditing({ id });
  };

  const check = async () => {
    if (!/^\d{6}$/.test(draft.pincode)) return;
    setChecking(true);
    try {
      const result = await checkPincode(draft.pincode);
      setDraft(current => ({ ...current, city: current.city || result.city || '', district: current.district || result.district || '', state: result.state || current.state, country: current.country || 'India', pincodeCheck: result }));
    } finally {
      setChecking(false);
    }
  };

  const saveAddress = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAddressComplete(draft)) { setAddressError(tr('Please fill every required address field.')); return; }
    setBusy(true);
    setAddressError('');
    try {
      await onSaveAddress({ ...draft, consentTimestamp: new Date().toISOString() }, { id: editing?.id, label: label.trim() || 'Address', makePrimary });
      setEditing(null);
    } catch (error) {
      setAddressError(error instanceof Error ? error.message : tr('Could not save the address.'));
    } finally {
      setBusy(false);
    }
  };

  const field = { padding: '0.55rem', border: '1px solid var(--mr-line)', borderRadius: '8px', width: '100%', boxSizing: 'border-box', fontSize: '0.95rem' } as const;
  const sorted = sortAddresses(addresses);

  return (
    <div className="mr-modal-back" role="presentation" onClick={onClose}>
      <div className="mr-modal" role="dialog" aria-modal="true" aria-label={tr('My profile')} onClick={event => event.stopPropagation()} style={{ width: 'min(720px, 100%)' }}>
        <div className="mr-modal-bar"><button ref={closeRef} type="button" className="mr-modal-close" onClick={onClose}>✕ {tr('Close')}</button></div>
        <div style={{ padding: '1.4rem' }}>
          <h2 style={{ margin: '0 0 0.2rem', color: 'var(--mr-primary)' }}>{tr('My profile')}</h2>
          <hr className="mr-gold-rule" />
          <p className="mr-note" style={{ marginBottom: '0.8rem' }}>{"This site is in English. To read it in another language, use your browser's Google Translate."}</p>

          <div style={{ display: 'grid', gap: '0.7rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem' }}>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('Customer ID')}
                <span style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <input readOnly value={profile ? profile.customerId : loadError ? tr('Not created') : tr('Creating...')} aria-label={tr('Customer ID')} style={{ ...field, background: 'var(--mr-tint)', fontFamily: 'ui-monospace, Menlo, monospace', fontWeight: 700 }} />
                  <button type="button" className="mr-chip" onClick={() => void copyId()} disabled={!profile}>{copied ? tr('Copied') : tr('Copy')}</button>
                </span>
              </label>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('Gmail')}
                <input readOnly value={gmail} aria-label="Gmail" style={{ ...field, background: 'var(--mr-tint)' }} />
              </label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem' }}>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('Name')}
                <input value={name} onChange={event => { setName(event.target.value); setProfileNote(''); }} maxLength={60} autoComplete="name" style={field} />
              </label>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('WhatsApp number')}
                <input value={whatsapp} onChange={event => { setWhatsapp(event.target.value); setProfileNote(''); }} inputMode="tel" maxLength={18} placeholder="98765 43210" autoComplete="tel" style={field} />
              </label>
            </div>
            {profileError && <p role="alert" style={{ margin: 0, color: '#b00020', fontSize: '0.85rem' }}>{profileError}</p>}
            {!profile && loadError && <p role="alert" style={{ color: '#b00020' }}>{tr('We could not set up your profile. Please reload the page and try again.')} ({loadError})</p>}
            <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'center' }}>
              <button type="button" className="mr-chip" onClick={onSignOut}>{tr('Sign out')}</button>
              <button type="button" className="mr-btn" disabled={busy || !profile || !profileChanged} onClick={() => void saveProfile()}>{tr('Save profile')}</button>
              {profileNote && <span role="status" style={{ color: '#1b5e20', fontSize: '0.88rem' }}>{profileNote}</span>}
            </div>
          </div>

          <h3 style={{ margin: '1.6rem 0 0.4rem', color: 'var(--mr-primary)' }}>{tr('Saved delivery addresses')}</h3>
          {sorted.length === 0 && !editing && <p style={{ color: '#666', margin: '0.3rem 0' }}>{tr('No saved addresses yet. Add one to check out faster.')}</p>}
          <div role="radiogroup" aria-label={tr('Primary address')} style={{ display: 'grid', gap: '0.6rem' }}>
            {sorted.map(address => (
              <div key={address.id} style={{ border: address.isPrimary ? '2px solid var(--mr-gold)' : '1px solid var(--mr-line)', borderRadius: '12px', padding: '0.7rem', background: address.isPrimary ? 'var(--mr-tint)' : '#fff', display: 'grid', gap: '0.4rem' }}>
                <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center', cursor: 'pointer', fontWeight: 700 }}>
                    <input type="radio" name="primary-address" checked={Boolean(address.isPrimary)} onChange={() => void onSetPrimary(address.id)} />
                    {address.label || tr('Address')}
                    {address.isPrimary && <span style={{ fontSize: '0.72rem', background: 'var(--mr-primary)', color: 'var(--mr-gold)', borderRadius: '999px', padding: '0.1rem 0.55rem' }}>{tr('Primary')}</span>}
                  </label>
                  <span style={{ marginLeft: 'auto', display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="mr-chip" onClick={() => startEdit(address)}>{tr('Edit')}</button>
                    <button type="button" className="mr-chip" style={{ color: '#b00020' }} onClick={() => { if (window.confirm(tr('Delete this address?'))) void onDeleteAddress(address.id); }}>{tr('Delete')}</button>
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', color: '#444' }}>{summary(address)}</div>
              </div>
            ))}
          </div>

          {!editing && <button type="button" className="mr-btn mr-btn-ghost" style={{ marginTop: '0.8rem' }} onClick={startAdd}>+ {tr('Add address')}</button>}

          {editing && (
            <form onSubmit={saveAddress} style={{ marginTop: '0.9rem', border: '1px dashed var(--mr-gold)', borderRadius: '12px', padding: '0.9rem', display: 'grid', gap: '0.6rem' }}>
              <strong>{editing.id ? tr('Edit address') : tr('New address')}</strong>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('Label (for example Home or Work)')}
                <input value={label} onChange={event => setLabel(event.target.value)} maxLength={20} style={field} />
              </label>
              <DeliveryAddressFields address={draft} setAddress={setDraft} isCheckingPincode={checking} onCheckPincode={() => void check()} />
              <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={makePrimary} onChange={event => setMakePrimary(event.target.checked)} />
                {tr('Make this my primary address')}
              </label>
              {addressError && <p role="alert" style={{ margin: 0, color: '#b00020', fontSize: '0.85rem' }}>{addressError}</p>}
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="submit" className="mr-btn" disabled={busy}>{busy ? tr('Saving...') : tr('Save address')}</button>
                <button type="button" className="mr-btn mr-btn-ghost" onClick={() => setEditing(null)}>{tr('Cancel')}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
