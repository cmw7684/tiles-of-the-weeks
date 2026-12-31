// The player's own card. It sits in content/card.enc.json, encrypted, because this site is public:
// without the password the app just uses its practice hands. The opened copy stays on the player's phone.
import { useCard } from './card.js';
import { store } from './util.js';
const KEY = 'totw.card';
const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let mine = null;
async function getFile() { let r; try { r = await fetch('content/card.enc.json', { cache: 'no-cache' }); } catch { throw new Error('offline'); } if (!r.ok) throw new Error('offline'); return r.json(); }
export const tidy = w => w.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).join(' ');
async function open(f, words) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(tidy(words)), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(f.salt), iterations: f.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return { ...JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(f.iv) }, key, b64(f.data)))), id: f.id };
}
const keep = d => { mine = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* opens again next time */ } };
export const hasCard = () => !!mine;
export async function unlock(words) { const d = await open(await getFile(), words); const s = store.get(); s.cardWords = tidy(words); s.cardOff = 0; store.save(); keep(d); useCard(d); }
export function choose(on) { store.get().cardOff = on ? 0 : 1; store.save(); useCard(on ? mine : null); }
export function forget() { const s = store.get(); delete s.cardWords; delete s.cardOff; store.save(); mine = null; try { localStorage.removeItem(KEY); } catch { /* nothing kept */ } useCard(null); }
// Uses the saved copy straight away, then looks for a newer card (a new year, or a correction).
export function startCard(changed) {
  const s = store.get(); if (!s.cardWords) return;
  try { mine = JSON.parse(localStorage.getItem(KEY)); } catch { mine = null; }
  if (mine && !s.cardOff) useCard(mine);
  getFile().then(async f => { if (mine?.id === f.id) return; keep(await open(f, s.cardWords)); if (!s.cardOff && !document.body.classList.contains('playing')) { useCard(mine); changed(); } }).catch(() => { /* keep what we have */ });
}
