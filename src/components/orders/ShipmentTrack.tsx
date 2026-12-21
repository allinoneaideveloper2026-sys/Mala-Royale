import React, { useState } from 'react';
import { COURIERS, OTHER_COURIER, findCourier, shipmentOf, type Shipment } from '../../domain/couriers';
import type { Order } from '../../domain/types';

/** Copies the tracking number (most partner sites ask for it) and opens the partner's tracking page. */
export function TrackButton({ shipment, tr }: { shipment: Shipment; tr: (text: string) => string }) {
  const courier = findCourier(shipment.partner);
  const [copied, setCopied] = useState(false);
  if (!courier) return null;
  const open = () => {
    if (shipment.trackingId) void navigator.clipboard?.writeText(shipment.trackingId).then(() => setCopied(true)).catch(() => undefined);
    window.open(courier.url, '_blank', 'noopener,noreferrer');
  };
  return (
    <span style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
      <button type="button" className="mr-btn" onClick={open} style={{ padding: '0.4rem 0.9rem', fontSize: '0.85rem' }}>{tr('Track on')} {courier.name}</button>
      {copied && <small>{tr('Tracking number copied. Paste it on the tracking page.')}</small>}
    </span>
  );
}

/** What the customer (and the host) sees once a delivery partner and tracking number are saved. */
export function ShipmentInfo({ order, tr }: { order: Order; tr: (text: string) => string }) {
  const shipment = shipmentOf(order);
  if (!shipment) return null;
  return (
    <div style={{ marginTop: '0.6rem', backgroundColor: '#e8f5e9', padding: '0.8rem', borderRadius: '6px', fontSize: '0.9rem', display: 'grid', gap: '0.4rem' }}>
      <span>{tr('Delivery partner:')} <strong>{shipment.partner || '-'}</strong></span>
      {shipment.trackingId && <span>{tr('Tracking ID:')} <strong>{shipment.trackingId}</strong></span>}
      <TrackButton shipment={shipment} tr={tr} />
    </div>
  );
}

/** A drop-down of delivery partners, with a text box for any other partner. */
export function PartnerSelect({ value, onChange, required = false }: { value: string; onChange: (name: string) => void; required?: boolean }) {
  const known = COURIERS.find(courier => courier.name === value);
  const [other, setOther] = useState(Boolean(value) && !known);
  return (
    <span style={{ display: 'grid', gap: '0.4rem' }}>
      <select aria-label="Delivery partner" required={required} value={other ? OTHER_COURIER : known?.name || ''} onChange={event => { if (event.target.value === OTHER_COURIER) { setOther(true); onChange(''); } else { setOther(false); onChange(event.target.value); } }}>
        <option value="">Choose delivery partner</option>
        {COURIERS.map(courier => <option key={courier.id} value={courier.name}>{courier.name}</option>)}
        <option value={OTHER_COURIER}>Other</option>
      </select>
      {other && <input aria-label="Other delivery partner" placeholder="Delivery partner name" value={value} onChange={event => onChange(event.target.value)} required={required} />}
      {known && <small style={{ color: '#555' }}>{known.blurb}</small>}
    </span>
  );
}

/** Host: choose the delivery partner and add the tracking number, with a one-click link to the partner's tracking page. */
export function ShipmentForm({ order, onSave }: { order: Order; onSave: (orderId: string, partner: string, trackingId: string) => Promise<void> }) {
  const current = shipmentOf(order);
  const [partner, setPartner] = useState(current?.partner || '');
  const [trackingId, setTrackingId] = useState(current?.trackingId || '');
  const [note, setNote] = useState('');
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try { await onSave(order.orderId, partner.trim(), trackingId.trim()); setNote('Saved. The customer can now see it in My orders.'); } catch (error) { setNote(error instanceof Error ? error.message : 'Could not save.'); }
  };
  return (
    <form onSubmit={save} style={{ display: 'grid', gap: '0.5rem', margin: '0.6rem 0', padding: '0.7rem', border: '1px solid #e4dccb', borderRadius: '10px', background: '#fffdf7' }}>
      <strong>Delivery partner and tracking</strong>
      <PartnerSelect value={partner} onChange={setPartner} />
      <input aria-label="Tracking number" placeholder="Tracking number (AWB)" value={trackingId} onChange={event => setTrackingId(event.target.value)} />
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="submit" className="mr-btn" style={{ padding: '0.4rem 0.9rem' }}>Save tracking</button>
        <TrackButton shipment={{ partner, trackingId }} tr={text => text} />
      </div>
      {note && <small role="status">{note}</small>}
    </form>
  );
}
