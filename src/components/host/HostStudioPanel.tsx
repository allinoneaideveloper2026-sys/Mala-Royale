import React, { useState } from 'react';
import { cleanLink, cleanSocial, cleanStudio, type SocialLinks, type StudioItem } from '../../domain/social';
import ToggleSwitch from './ToggleSwitch';

export interface ProductReel { id: string; name: string; code: string; url: string; enabled: boolean }

/** Host / developer: the shop's social pages and the Studio. Everything here is optional and can be switched off. */
export default function HostStudioPanel({ social, studio, studioEnabled, productReels, onToggleProductReel, onSaveSocial, onSaveStudio, uploadCover }: {
  social: SocialLinks; studio: StudioItem[]; studioEnabled: boolean; productReels: ProductReel[];
  onToggleProductReel: (productId: string, enabled: boolean) => Promise<void>;
  uploadCover: (file: File) => Promise<string>;
  onSaveSocial: (links: SocialLinks) => Promise<void>; onSaveStudio: (items: StudioItem[], enabled: boolean) => Promise<void>;
}) {
  const [links, setLinks] = useState<SocialLinks>(social);
  const [items, setItems] = useState<StudioItem[]>(studio);
  const [enabled, setEnabled] = useState(studioEnabled);
  const [reels, setReels] = useState(productReels);
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState('');
  const field: React.CSSProperties = { padding: '0.55rem', borderRadius: '8px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box' };
  const run = async (action: () => Promise<void>, done: string) => { try { await action(); setNote(done); } catch (error) { setNote(error instanceof Error ? error.message : 'Could not save.'); } };
  const saveStudio = async () => {
    const filled = items.filter(item => item.url.trim());
    const clean = cleanStudio(filled);
    const rejected = filled.filter(item => !cleanLink('video', item.url));
    await onSaveStudio(clean, enabled);
    setItems(clean);
    setNote(`Studio saved: ${clean.length} reel${clean.length === 1 ? '' : 's'}.${rejected.length ? ` Not saved because the link is not an Instagram, Facebook or YouTube link: ${rejected.map(item => item.title || item.url).join(', ')}. Check the link and add it again.` : ''}`);
  };
  return (
    <div style={{ display: 'grid', gap: '1.4rem' }}>
      <section>
        <h3 style={{ marginTop: 0 }}>Social media pages</h3>
        <p style={{ color: '#555', fontSize: '0.9rem' }}>Customers see these under "Social media" on the home page. Leave a box empty to hide it. For WhatsApp, use a channel or community link: a wa.me link shows your number to everyone.</p>
        {(['instagram', 'facebook', 'whatsapp'] as const).map(name => (
          <label key={name} style={{ display: 'block', margin: '0.5rem 0', textTransform: 'capitalize' }}>{name} link
            <input style={field} value={links[name]} placeholder={name === 'whatsapp' ? 'https://whatsapp.com/channel/...' : `https://www.${name}.com/yourpage`} onChange={event => setLinks({ ...links, [name]: event.target.value })} />
            {links[name].trim() && !cleanLink(name, links[name]) && <small role="alert" style={{ color: '#b00020' }}>This is not a valid {name} link.</small>}
          </label>
        ))}
        <button type="button" className="mr-btn" onClick={() => void run(() => onSaveSocial(cleanSocial(links)), 'Social media pages saved.')}>Save social pages</button>
      </section>
      <section>
        <h3 style={{ marginTop: 0 }}>Mala Royale Studio: reels and videos</h3>
        <ToggleSwitch checked={enabled} label={enabled ? 'Reels are ON: Studio and reel buttons show to customers' : 'Reels are OFF: nothing is shown to customers'} onChange={async next => { setEnabled(next); await run(() => onSaveStudio(cleanStudio(items), next), next ? 'Reels switched on.' : 'Reels switched off. Customers no longer see the Studio or any reel button.'); }} />
        <p style={{ color: '#555', fontSize: '0.9rem' }}>Reels can be added in two ways: here, as general videos, or on a saree when you upload or edit it (the reel is then tagged to that saree and shows on its page and in the Studio with its item ID). Each reel has its own switch.</p>

        <h4>General videos</h4>
        {items.map((item, index) => (
          <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '0.5rem', margin: '0.6rem 0', opacity: item.enabled === false ? 0.6 : 1 }}>
            <input style={field} aria-label="Title" placeholder="Title" value={item.title} maxLength={80} onChange={event => setItems(items.map((row, i) => (i === index ? { ...row, title: event.target.value } : row)))} />
            <div>
              <input style={field} aria-label="Reel or video link" placeholder="https://www.instagram.com/reel/..." value={item.url} onChange={event => setItems(items.map((row, i) => (i === index ? { ...row, url: event.target.value } : row)))} />
              {item.url.trim() && !cleanLink('video', item.url) && <small role="alert" style={{ color: '#b00020' }}>Use a link from Instagram, Facebook or YouTube.</small>}
            </div>
            <button type="button" className="mr-chip" onClick={() => setItems(items.filter((_, i) => i !== index))}>Remove</button>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.85rem' }}>
              <ToggleSwitch checked={item.enabled !== false} label={item.enabled === false ? 'Hidden' : 'Showing'} onChange={next => setItems(rows => rows.map(row => (row.id === item.id ? { ...row, enabled: next } : row)))} />
              {item.image && <img loading="lazy" src={item.image} alt="" style={{ width: '44px', height: '56px', objectFit: 'cover', borderRadius: '8px' }} />}
              <label>Cover picture (optional): <input type="file" accept="image/*" disabled={uploading === item.id} onChange={event => { const file = event.target.files?.[0]; if (!file) return; setUploading(item.id); void uploadCover(file).then(url => setItems(rows => rows.map(row => (row.id === item.id ? { ...row, image: url } : row)))).catch(error => setNote(error instanceof Error ? error.message : 'Upload failed.')).finally(() => setUploading('')); }} /></label>
              {uploading === item.id && <span>Uploading...</span>}
              {item.image && <button type="button" className="mr-chip" onClick={() => setItems(rows => rows.map(row => (row.id === item.id ? { id: row.id, title: row.title, url: row.url, ...(row.enabled === false ? { enabled: false } : {}) } : row)))}>Remove cover</button>}
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
          <button type="button" className="mr-btn mr-btn-ghost" disabled={items.length >= 30} onClick={() => setItems([...items, { id: `v${Date.now()}`, title: '', url: '' }])}>+ Add video</button>
          <button type="button" className="mr-btn" onClick={() => void run(saveStudio, '')}>Save general videos</button>
        </div>

        <h4>Reels tagged to sarees</h4>
        {reels.length === 0 && <p style={{ color: '#555', fontSize: '0.9rem' }}>None yet. Add a reel link in the upload form or the edit row of any saree.</p>}
        {reels.map(reel => (
          <div key={reel.id} style={{ display: 'flex', gap: '0.8rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.4rem 0', borderBottom: '1px solid #eee' }}>
            <ToggleSwitch checked={reel.enabled} label={reel.enabled ? 'Showing' : 'Hidden'} onChange={async next => { await onToggleProductReel(reel.id, next); setReels(rows => rows.map(row => (row.id === reel.id ? { ...row, enabled: next } : row))); }} />
            <span><strong>{reel.name}</strong> <small>(ID: {reel.code})</small></span>
            <a href={reel.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem' }}>Open reel</a>
          </div>
        ))}
      </section>
      {note && <p role="status" style={{ fontWeight: 600 }}>{note}</p>}
    </div>
  );
}
