import React, { useEffect, useState } from 'react';
import { firebaseConfigured } from '../../firebase';
import { approveReview, deleteReview, markStockRequestNotified, subscribeOpenStockRequests, subscribePendingReviews, type ProductReview, type StockRequest } from '../../domain/firestoreStore';

/** Host screen: approve or delete reviews (only approved reviews show on the product page), and see back-in-stock requests. */
export default function ModerationPanel({ productNames }: { productNames: Record<string, string> }) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [requests, setRequests] = useState<StockRequest[]>([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    const onError = (error: Error) => setNote(error.message);
    const stopReviews = subscribePendingReviews(setReviews, onError);
    const stopRequests = subscribeOpenStockRequests(setRequests, onError);
    return () => { stopReviews(); stopRequests(); };
  }, []);

  const run = async (action: () => Promise<void>, done: string) => {
    try { await action(); setNote(done); } catch (error) { setNote(error instanceof Error ? error.message : 'Could not save.'); }
  };
  const name = (productId: string) => productNames[productId] || productId;
  const card: React.CSSProperties = { display: 'grid', gap: '0.3rem', padding: '0.7rem', border: '1px solid #e4dccb', borderRadius: '10px', background: '#fffdf7' };

  return (
    <section style={{ display: 'grid', gap: '1.2rem', padding: '0.6rem 0' }}>
      <h3 style={{ margin: 0 }}>Reviews waiting for approval ({reviews.length})</h3>
      <p style={{ margin: 0, fontSize: '0.85rem' }}>Customers see a review only after you approve it.</p>
      {reviews.length === 0 && <p style={{ margin: 0 }}>No reviews waiting.</p>}
      {reviews.map(item => (
        <article key={item.id} style={card}>
          <strong>{name(item.productId)}</strong>
          <span>{item.name} · {'★'.repeat(item.rating)}</span>
          <p style={{ margin: 0 }}>{item.text}</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="mr-btn" onClick={() => void run(() => approveReview(item.id), 'Review approved and now visible.')}>Approve</button>
            <button type="button" className="mr-btn mr-btn-ghost" onClick={() => void run(() => deleteReview(item.id), 'Review deleted.')}>Delete</button>
          </div>
        </article>
      ))}

      <h3 style={{ margin: 0 }}>Back-in-stock requests ({requests.length})</h3>
      {requests.length === 0 && <p style={{ margin: 0 }}>No open requests.</p>}
      {requests.map(item => (
        <article key={item.id} style={card}>
          <strong>{item.productName || name(item.productId)}</strong>
          <span>{item.name} · WhatsApp {item.phone}</span>
          <button type="button" className="mr-btn mr-btn-ghost" onClick={() => void run(() => markStockRequestNotified(item.id), 'Marked as messaged.')}>Mark as messaged</button>
        </article>
      ))}

      {note && <p role="status" style={{ margin: 0 }}>{note}</p>}
    </section>
  );
}
