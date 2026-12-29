// Shared helpers: dates, seeded randomness, storage.
export const WIND = [
  { name: 'All Four Winds', level: 0 }, // only for days played before difficulty became a setting
  { name: 'Calm', level: 1 }, { name: 'Light Breeze', level: 2 },
  { name: 'Fresh Breeze', level: 3 }, { name: 'Strong Breeze', level: 4 }, { name: 'Gale', level: 5 }, { name: 'Storm', level: 6 },
];
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
export const today = () => ymd(new Date());
export const dayNumber = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
export const oldLevel = s => parseYmd(s).getDay(); // the weekday used to set the level
export const prettyDate = (s, long) => parseYmd(s).toLocaleDateString('en-US', long ? { weekday: 'long', month: 'long', day: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' });

// Same seed, same puzzle: everyone gets the same tiles on the same day.
function hashStr(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}
export function rng(seed) {
  let a = hashStr(String(seed));
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (arr, r) => arr[Math.floor(r() * arr.length)];

const KEY = 'totw.v1';
let mem = null;
export const store = {
  get() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { mem = {}; }
    mem.days ??= {}; mem.prac ??= {}; mem.level ??= 3;
    return mem;
  },
  save() { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* private mode: stays in memory */ } },
};

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const fmtTime = s => `${Math.floor(s / 60)}:${pad(Math.round(s) % 60)}`;
let tt;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2600); }
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#2f7fd1', '#ffb938', '#8fc8f5', '#fffaf0', '#0f4c8a'];
  box.innerHTML = Array.from({ length: 60 }, () => `<i style="left:${Math.random() * 100}%;background:${cols[Math.floor(Math.random() * 5)]};animation-delay:${Math.random() * .5}s;animation-duration:${1.4 + Math.random()}s"></i>`).join('');
  document.body.append(box); setTimeout(() => box.remove(), 3000);
}
