import React, { useEffect, useState } from 'react';
import { firebaseConfigured } from '../../firebase';
import { answerQuestion, approveReview, deleteReview, markStockRequestNotified, subscribeOpenStockRequests, subscribePendingQuestions, subscribePendingReviews, type ProductQuestion, type ProductReview, type StockRequest } from '../../domain/firestoreStore';

/** Host screen: approve reviews, answer product questions, and see back-in-stock requests. */
export default function ModerationPanel({ productNames }: { productNames: Record<string, string> }) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [questions, setQuestions] = useState<ProductQuestion[]>([]);
  const [requests, setRequests] = useState<StockRequest[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    const onError = (error: Error) => setNote(error.message);
    const stopReviews = subscribePendingReviews(setReviews, onError);
    const stopQuestions = subscribePendingQuestions(setQuestions, onError);
    const stopRequests = subscribeOpenStockRequests(setRequests, onError);
    return () => { stopReviews(); stopQuestions(); stopRequests(); };
  }, []);

  const run = async (action: () => Promise<void>, done: string) => {
    try { await action(); setNote(done); } catch (error) { setNote(error instanceof Error ? error.message : 'Could not save.'); }
  };
  const name = (productId: string) => productNames[productId] || productId;

  return (
    <section style={{ display: 'grid', gap: '1.2rem', padding: '0.6rem 0' }}>
      <h3 style={{ margin: 0 }}>Pending reviews ({reviews.length})</h3>
      {reviews.length === 0 && <p style={{ margin: 0 }}>No reviews waiting for approval.</p>}
      {reviews.map(item => (
        <article key={item.id} style={{ display: 'grid', gap: '0.3rem', padding: '0.7rem', border: '1px solid #e4dccb', borderRadius: '10px', background: '#fffdf7' }}>
          <strong>{name(item.productId)}</strong>
          <span>{item.name} · {'★'.repeat(item.rating)}</span>
          <p style={{ margin: 0 }}>{item.text}</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="mr-btn" onClick={() => void run(() => approveReview(item.id), 'Review approved and now visible.')}>Approve</button>
            <button type="button" className="mr-btn mr-btn-ghost" onClick={() => void run(() => deleteReview(item.id), 'Review deleted.')}>Delete</button>
          </div>
        </article>
      ))}

      <h3 style={{ margin: 0 }}>Questions to answer ({questions.length})</h3>
      {questions.length === 0 && <p style={{ margin: 0 }}>No questions waiting for an answer.</p>}
      {questions.map(item => (
        <article key={item.id} style={{ display: 'grid', gap: '0.3rem', padding: '0.7rem', border: '1px solid #e4dccb', borderRadius: '10px', background: '#fffdf7' }}>
          <strong>{name(item.productId)}</strong>
          <span>{item.name}: {item.question}</span>
          <textarea aria-label="Answer" placeholder="Your answer" rows={2} value={answers[item.id] || ''} onChange={event => setAnswers({ ...answers, [item.id]: event.target.value })} />
          <button type="button" className="mr-btn" disabled={!(answers[item.id] || '').trim()} onClick={() => void run(() => answerQuestion(item.id, answers[item.id].trim()), 'Answer published.')}>Publish answer</button>
        </article>
      ))}

      <h3 style={{ margin: 0 }}>Back-in-stock requests ({requests.length})</h3>
      {requests.length === 0 && <p style={{ margin: 0 }}>No open requests.</p>}
      {requests.map(item => (
        <article key={item.id} style={{ display: 'grid', gap: '0.3rem', padding: '0.7rem', border: '1px solid #e4dccb', borderRadius: '10px', background: '#fffdf7' }}>
          <strong>{item.productName || name(item.productId)}</strong>
          <span>{item.name} · WhatsApp {item.phone}</span>
          <button type="button" className="mr-btn mr-btn-ghost" onClick={() => void run(() => markStockRequestNotified(item.id), 'Marked as messaged.')}>Mark as messaged</button>
        </article>
      ))}

      {note && <p role="status" style={{ margin: 0 }}>{note}</p>}
    </section>
  );
}
