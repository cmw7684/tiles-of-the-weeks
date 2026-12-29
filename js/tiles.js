// The 36 kinds of tile in an American set, and how each one is drawn.
export const IDS = [];
for (const s of 'BCD') for (let n = 1; n <= 9; n++) IDS.push(n + s);
IDS.push('N', 'E', 'W', 'S', 'R', 'G', 'O', 'F', 'J');
export const IX = Object.fromEntries(IDS.map((t, i) => [t, i]));
export const F = IX.F, J = IX.J;
export const COPIES = IDS.map(t => (t === 'F' || t === 'J' ? 8 : 4));
const SUIT = { B: 'Bam', C: 'Crak', D: 'Dot' };
const NAMES = { N: 'North', E: 'East', W: 'West', S: 'South', R: 'Red Dragon', G: 'Green Dragon', O: 'Soap', F: 'Flower', J: 'Joker' };
export const nameOf = i => { const t = IDS[i]; return t.length === 2 ? `${t[0]} ${SUIT[t[1]]}` : NAMES[t]; };

// Racks sort flowers first, then suits, winds, dragons and jokers.
const order = i => (i === F ? -1 : i);
export const sortTiles = a => a.slice().sort((x, y) => order(x) - order(y));
export const counts = a => { const c = new Array(36).fill(0); for (const t of a) c[t]++; return c; };

const cap = (t, f = '#3a2b33') => `<text x="30" y="72" font-size="13" font-weight="700" fill="${f}">${t}</text>`;
const spoonbill = '<path d="M33 66V54M38 66V53" stroke="#c2335c" stroke-width="2"/><path d="M44 45L54 50L44 53Z" fill="#f2a03c"/><path d="M21 48C24 40 38 38 49 48C43 57 27 58 21 48Z" fill="#ff8fb0"/><path d="M29 47C35 43 43 45 49 48C43 54 34 55 29 47Z" fill="#e8447c"/><path d="M25 49C15 43 30 36 23 28C21 26 19 26 18 28" fill="none" stroke="#f7b3c8" stroke-width="5" stroke-linecap="round"/><path d="M18 24.500C13 27 10 30 9 32C4 32 2 36 4 39.500C7 43 12 41 12.500 36.500C14 34 17 32 20 31Z" fill="#8f9480"/><circle cx="18.500" cy="26.500" r="1.200" fill="#0c2342"/>';
function face(t) {
  if (t.length === 2) {
    const n = t[0], s = t[1], col = { B: '#0b7a46', C: '#c4202f', D: '#1c54b8' }[s];
    if (t === '1B') return `<text x="46" y="28" font-size="27" fill="${col}">1</text>${spoonbill}`;
    const mark = s === 'B' ? '<g fill="#0b7a46"><rect x="17" y="45" width="7" height="25" rx="3"/><rect x="26.500" y="45" width="7" height="25" rx="3"/><rect x="36" y="45" width="7" height="25" rx="3"/></g><path d="M15 57.500H45" stroke="#fffaf0" stroke-width="2.500"/>'
      : s === 'C' ? '<text x="30" y="70" font-size="27" fill="#c4202f">萬</text>'
        : '<circle cx="30" cy="57" r="12.500" fill="#1c54b8"/><circle cx="30" cy="57" r="8" fill="#fffaf0"/><circle cx="30" cy="57" r="4.500" fill="#c4202f"/>';
    return `<text x="30" y="37" font-size="37" fill="${col}">${n}</text>${mark}`;
  }
  if ('NEWS'.includes(t)) return `<text x="30" y="49" font-size="44" fill="#2a1a24">${t}</text>${cap(NAMES[t])}`;
  if (t === 'R') return `<text x="30" y="49" font-size="40" fill="#c4202f">中</text>${cap('Red', '#c4202f')}`;
  if (t === 'G') return `<text x="30" y="49" font-size="40" fill="#0b7a46">發</text>${cap('Green', '#0b7a46')}`;
  if (t === 'O') return `<rect x="15" y="13" width="30" height="40" rx="3" fill="none" stroke="#1c54b8" stroke-width="4"/><rect x="21" y="19" width="18" height="28" fill="none" stroke="#1c54b8" stroke-width="1.500"/>${cap('Soap', '#1c54b8')}`;
  if (t === 'F') return `<path d="M30 40C30 52 28 58 24 64" stroke="#0b7a46" stroke-width="3" fill="none"/><path d="M27 57C36 48 44 50 47 54C40 60 33 61 27 57Z" fill="#0b7a46"/>${[0, 72, 144, 216, 288].map(a => `<ellipse cx="30" cy="16" rx="8" ry="11" fill="#ef4c86" transform="rotate(${a} 30 28)"/>`).join('')}<circle cx="30" cy="28" r="6" fill="#ffb938"/>`;
  return `<path d="M10 46C6 30 9 20 14 14C20 24 24 28 26 34C26 22 28 14 30 9C32 14 34 22 34 34C36 28 40 24 46 14C51 20 54 30 50 46Z" fill="#7a2f8f"/><path d="M30 9C32 14 34 22 34 34L30 46L26 34C26 22 28 14 30 9Z" fill="#ffb938"/><rect x="10" y="46" width="40" height="7" rx="3" fill="#ffb938"/><circle cx="14" cy="13" r="4" fill="#ffb938"/><circle cx="46" cy="13" r="4" fill="#ffb938"/><circle cx="30" cy="8" r="4" fill="#ff6f91"/>${cap('Joker', '#7a2f8f')}`;
}
const body = i => `<rect x="1" y="5" width="58" height="78" rx="9" fill="#1d5fa8"/><rect x="1" y="3" width="58" height="76" rx="9" fill="#d9c9ad"/><rect x="1" y="1" width="58" height="75" rx="9" fill="#fffaf0"/><g text-anchor="middle" font-family="Figtree,system-ui,sans-serif" font-weight="800">${face(IDS[i])}</g>`;
export const tileSvg = i => `<svg class="t" viewBox="0 0 60 84" role="img" aria-label="${nameOf(i)}">${body(i)}</svg>`;
export const tileAt = (i, x, y, k, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">${body(i)}</g>`;
export const row = (a, cls = '') => `<div class="trow ${cls}">${a.map(tileSvg).join('')}</div>`;
