import React, { useEffect, useRef, useState } from 'react';

export interface ReportOutcome {
  status: 'sent' | 'needs-signin' | 'error';
  message?: string;
}

const KINDS = ['A problem with the website', 'A problem with an order or payment', 'A suggestion'] as const;
const MAX_CHARS = 100;

/** "Report a problem": a short form for website problems, order or payment problems, and suggestions. */
export default function ReportProblemModal({
  onSubmit,
  onSignIn,
  onClose,
  tr,
}: {
  onSubmit: (input: { name: string; text: string }) => Promise<ReportOutcome>;
  onSignIn: () => void;
  onClose: () => void;
  tr: (text: string) => string;
}) {
  const [kind, setKind] = useState<string>(KINDS[0]);
  const [orderId, setOrderId] = useState('');
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<ReportOutcome | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  const prefix = `[${kind === KINDS[0] ? 'Website' : kind === KINDS[1] ? 'Order/payment' : 'Idea'}${orderId.trim() ? ` ${orderId.trim().toUpperCase().slice(0, 14)}` : ''}] `;
  const room = Math.max(0, MAX_CHARS - prefix.length);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const message = text.trim();
    if (message.length < 3) return;
    setBusy(true);
    setOutcome(null);
    try {
      setOutcome(await onSubmit({ name: name.trim() || 'Customer', text: `${prefix}${message}`.slice(0, MAX_CHARS) }));
    } catch {
      setOutcome({ status: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const field = { padding: '0.55rem', border: '1px solid var(--mr-line)', borderRadius: '8px', width: '100%', boxSizing: 'border-box', fontSize: '0.95rem' } as const;

  return (
    <div className="mr-modal-back" role="presentation" onClick={onClose}>
      <div className="mr-modal" role="dialog" aria-modal="true" aria-label={tr('Report a problem')} onClick={event => event.stopPropagation()} style={{ width: 'min(560px, 100%)' }}>
        <div className="mr-modal-bar"><button ref={closeRef} type="button" className="mr-modal-close" onClick={onClose}>✕ {tr('Close')}</button></div>
        <div style={{ padding: '1.4rem' }}>
          <h2 style={{ margin: '0 0 0.2rem', color: 'var(--mr-primary)' }}>{tr('Report a problem')}</h2>
          <hr className="mr-gold-rule" />
          {outcome?.status === 'sent' ? (
            <div role="status" style={{ padding: '1rem', background: '#e8f5e9', border: '1px solid #a5d6a7', borderRadius: '10px' }}>
              <strong>{tr('Thank you. Your report was sent.')}</strong>
              <p style={{ margin: '0.4rem 0 0' }}>{outcome.message || tr('We will look into it and get back to you if needed.')}</p>
              <button type="button" className="mr-btn" style={{ marginTop: '0.8rem' }} onClick={onClose}>{tr('Close')}</button>
            </div>
          ) : (
            <form onSubmit={submit} style={{ display: 'grid', gap: '0.7rem' }}>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('What is it about?')}
                <select value={kind} onChange={event => setKind(event.target.value)} style={field}>
                  {KINDS.map(option => <option key={option} value={option}>{tr(option)}</option>)}
                </select>
              </label>
              {kind === KINDS[1] && (
                <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                  {tr('Order number (if you have it)')}
                  <input value={orderId} onChange={event => setOrderId(event.target.value)} maxLength={14} placeholder="MR-XXXXXX" style={field} />
                </label>
              )}
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('Your name (optional)')}
                <input value={name} onChange={event => setName(event.target.value)} maxLength={40} autoComplete="name" style={field} />
              </label>
              <label style={{ display: 'grid', gap: '0.25rem', fontSize: '0.8rem', fontWeight: 700 }}>
                {tr('Tell us what happened')}
                <textarea value={text} onChange={event => setText(event.target.value.slice(0, room))} rows={4} maxLength={room} required style={{ ...field, resize: 'vertical', fontWeight: 400 }} />
                <span style={{ fontWeight: 400, color: '#666', fontSize: '0.75rem' }}>{text.length} / {room}</span>
              </label>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#6b7280' }}>{tr('Please do not write phone numbers or payment details here.')}</p>
              {outcome?.status === 'needs-signin' && (
                <p role="alert" style={{ margin: 0, color: '#8a4b08' }}>{outcome.message || tr('Please sign in with Google to send a report.')} <button type="button" className="mr-chip" onClick={onSignIn}>{tr('Sign in with Google')}</button></p>
              )}
              {outcome?.status === 'error' && <p role="alert" style={{ margin: 0, color: '#b00020' }}>{outcome.message || tr('Could not send your report. Please try again, or message us on WhatsApp.')}</p>}
              <div style={{ display: 'flex', gap: '0.6rem' }}>
                <button type="submit" className="mr-btn" disabled={busy || text.trim().length < 3}>{busy ? tr('Sending...') : tr('Send report')}</button>
                <button type="button" className="mr-btn mr-btn-ghost" onClick={onClose}>{tr('Cancel')}</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
