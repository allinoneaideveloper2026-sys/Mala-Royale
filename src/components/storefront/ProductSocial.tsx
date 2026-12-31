import React, { useEffect, useMemo, useState } from 'react';
import { auth, firebaseConfigured } from '../../firebase';
import { subscribeApprovedReviews, submitReview, submitStockAlert, type ProductReview } from '../../domain/firestoreStore';
import { useTr } from '../../lang/ui';

/**
 * Reviews and a back-in-stock request, shown on the product page.
 * Only reviews the host has approved are loaded here.
 */
export default function ProductSocial({ productId, productName, purchasable, hasOrdered }: { productId: string; productName: string; purchasable: boolean; hasOrdered: boolean }) {
  const tr = useTr();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [name, setName] = useState('');
  const [rating, setRating] = useState('5');
  const [text, setText] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    return subscribeApprovedReviews(productId, setReviews, () => setNote(tr('Could not load reviews right now.')));
  }, [productId, tr]);

  const average = useMemo(() => (reviews.length ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length : 0), [reviews]);
  const send = async (action: () => Promise<void>, done: string) => {
    if (!firebaseConfigured) { setNote(tr('This needs the shop to be online. Please try again later.')); return; }
    try { await action(); setNote(done); } catch { setNote(tr('Could not send. Please sign in and try again.')); }
  };
  const userId = auth?.currentUser?.uid || '';

  return (
    <div style={{ padding: '0 1.2rem 1.2rem', display: 'grid', gap: '1.2rem' }}>
      <section aria-label={tr('Reviews')}>
        <h3 style={{ margin: '0 0 0.4rem', color: 'var(--mr-primary)' }}>{tr('Reviews')}</h3>
        {reviews.length > 0
          ? <p style={{ margin: '0 0 0.6rem' }}>{average.toFixed(1)} / 5 · {reviews.length} {tr('reviews')}</p>
          : <p style={{ margin: '0 0 0.6rem', color: '#555' }}>{tr('No reviews yet.')}</p>}
        <ul style={{ margin: 0, paddingLeft: '1.1rem', display: 'grid', gap: '0.5rem' }}>
          {reviews.map(item => <li key={item.id}><strong>{item.name}</strong> · {'★'.repeat(item.rating)}<br /><span>{item.text}</span></li>)}
        </ul>
        {hasOrdered && (
          <form
            onSubmit={event => { event.preventDefault(); void send(() => submitReview({ productId, userId, name: name.trim(), rating: Number(rating), text: text.trim() }), tr('Thank you. Your review will show after it is checked.')).then(() => setText('')); }}
            style={{ display: 'grid', gap: '0.4rem', marginTop: '0.6rem' }}
          >
            <input aria-label={tr('Your name')} placeholder={tr('Your name')} value={name} onChange={event => setName(event.target.value)} required maxLength={80} />
            <select aria-label={tr('Rating')} value={rating} onChange={event => setRating(event.target.value)}>
              {[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} ★</option>)}
            </select>
            <textarea aria-label={tr('Your review')} placeholder={tr('Your review')} value={text} onChange={event => setText(event.target.value)} required maxLength={600} rows={3} />
            <button type="submit" className="mr-btn">{tr('Submit review')}</button>
          </form>
        )}
        {!hasOrdered && <p style={{ margin: '0.6rem 0 0', color: '#555', fontSize: '0.85rem' }}>{tr('Only customers who have ordered this saree can review it.')}</p>}
      </section>

      {!purchasable && (
        <section aria-label={tr('Back in stock')}>
          <h3 style={{ margin: '0 0 0.4rem', color: 'var(--mr-primary)' }}>{tr('Back in stock')}</h3>
          <p style={{ margin: '0 0 0.6rem', color: '#555' }}>{tr('Leave your WhatsApp number and we will message you when this saree is back.')}</p>
          <form
            onSubmit={event => { event.preventDefault(); void send(() => submitStockAlert({ productId, productName, userId, name: name.trim(), phone: phone.trim() }), tr('Thank you. We will message you when it is back.')).then(() => setPhone('')); }}
            style={{ display: 'grid', gap: '0.4rem' }}
          >
            <input aria-label={tr('Your name')} placeholder={tr('Your name')} value={name} onChange={event => setName(event.target.value)} required maxLength={80} />
            <input type="tel" aria-label={tr('WhatsApp number')} placeholder={tr('WhatsApp number')} value={phone} onChange={event => setPhone(event.target.value)} required maxLength={20} />
            <button type="submit" className="mr-btn">{tr('Tell me when it is back')}</button>
          </form>
        </section>
      )}

      {note && <p role="status" style={{ margin: 0, fontSize: '0.85rem' }}>{note}</p>}
    </div>
  );
}
