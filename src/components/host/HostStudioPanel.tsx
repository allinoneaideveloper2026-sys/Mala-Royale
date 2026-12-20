import React, { useState } from 'react';
import { cleanLink, cleanSocial, cleanStudio, type SocialLinks, type StudioItem } from '../../domain/social';

/** Host / developer: the shop's social pages and the Studio videos. Everything here is optional. */
export default function HostStudioPanel({ social, studio, onSaveSocial, onSaveStudio, uploadCover }: {
  uploadCover: (file: File) => Promise<string>;
  social: SocialLinks; studio: StudioItem[];
  onSaveSocial: (links: SocialLinks) => Promise<void>; onSaveStudio: (items: StudioItem[]) => Promise<void>;
}) {
  const [links, setLinks] = useState<SocialLinks>(social);
  const [items, setItems] = useState<StudioItem[]>(studio);
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState('');
  const field: React.CSSProperties = { padding: '0.55rem', borderRadius: '8px', border: '1px solid #ccc', width: '100%', boxSizing: 'border-box' };
  const run = async (action: () => Promise<void>, done: string) => { try { await action(); setNote(done); } catch (error) { setNote(error instanceof Error ? error.message : 'Could not save.'); } };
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
        <h3 style={{ marginTop: 0 }}>Studio: Instagram and Facebook reels and videos</h3>
        <p style={{ color: '#555', fontSize: '0.9rem' }}>Add links to reels or videos. They appear in "Mala Royale Studio" on the home page. You can also add a reel link to a single saree when you upload it, and it appears here automatically. The studio stays hidden until something is added.</p>
        {items.map((item, index) => (
          <div key={item.id} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '0.5rem', margin: '0.4rem 0' }}>
            <input style={field} aria-label="Title" placeholder="Title" value={item.title} maxLength={80} onChange={event => setItems(items.map((row, i) => (i === index ? { ...row, title: event.target.value } : row)))} />
            <input style={field} aria-label="Reel or video link" placeholder="https://www.instagram.com/reel/..." value={item.url} onChange={event => setItems(items.map((row, i) => (i === index ? { ...row, url: event.target.value } : row)))} />
            <button type="button" className="mr-chip" onClick={() => setItems(items.filter((_, i) => i !== index))}>Remove</button>
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.6rem', alignItems: 'center', fontSize: '0.85rem' }}>
              {item.image && <img src={item.image} alt="" style={{ width: '44px', height: '56px', objectFit: 'cover', borderRadius: '8px' }} />}
              <label>Cover picture (optional): <input type="file" accept="image/*" disabled={uploading === item.id} onChange={event => { const file = event.target.files?.[0]; if (!file) return; setUploading(item.id); void uploadCover(file).then(url => setItems(rows => rows.map(row => (row.id === item.id ? { ...row, image: url } : row)))).catch(error => setNote(error instanceof Error ? error.message : 'Upload failed.')).finally(() => setUploading('')); }} /></label>
              {uploading === item.id && <span>Uploading...</span>}
              {item.image && <button type="button" className="mr-chip" onClick={() => setItems(items.map(row => (row.id === item.id ? { id: row.id, title: row.title, url: row.url } : row)))}>Remove cover</button>}
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.6rem' }}>
          <button type="button" className="mr-btn mr-btn-ghost" disabled={items.length >= 30} onClick={() => setItems([...items, { id: `v${Date.now()}`, title: '', url: '' }])}>+ Add video</button>
          <button type="button" className="mr-btn" onClick={() => void run(async () => { const clean = cleanStudio(items); await onSaveStudio(clean); setItems(clean); }, 'Studio saved. Rows without a valid Instagram, Facebook or YouTube link were dropped.')}>Save studio</button>
        </div>
      </section>
      {note && <p role="status" style={{ fontWeight: 600 }}>{note}</p>}
    </div>
  );
}
