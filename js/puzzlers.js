// Make the Call puzzles that the app deals and works out for itself.
import { IX, J, nameOf, tileSvg } from './tiles.js';
import { pick, shuffle, rng } from './util.js';
const W = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], up = s => s[0].toUpperCase() + s.slice(1);
const GROUP = { 2: 'pair', 3: 'pung', 4: 'kong', 5: 'quint' }, money = c => (c < 100 ? `${c} cents` : `$${(c / 100).toFixed(2)}`);
const int = (r, a, b) => a + Math.floor(r() * (b - a + 1)), some = (r, n) => shuffle([...Array(34).keys()], r).slice(0, n);
const rowOf = (label, a) => `<p>${label}</p><div class="trow">${a.map(tileSvg).join('')}</div>`, rep = (t, n) => Array(n).fill(t);
// Three numbers in a row with the answer in a random spot.
function nums(ans, r, min = 0, say = n => up(W[n])) { const lo = Math.max(min, ans - int(r, 0, 2)); return { o: [lo, lo + 1, lo + 2].map(say), a: ans - lo }; }

const TYPES = [
  // What does everyone owe?
  r => {
    const v = pick([25, 30, 35, 40, 45, 50], r), self = r() < .5, nj = v < 50 && r() < .5, base = nj ? v * 2 : v;
    const ask = pick(self ? ['each', 'all'] : ['thrower', 'other', 'all'], r), ans = { each: base * 2, thrower: base * 2, other: base, all: self ? base * 6 : base * 4 }[ask];
    const o = shuffle([ans, ...shuffle([...new Set([v, v * 2, v * 3, v * 4, v * 6, base * 4, base * 6])].filter(x => x !== ans), r).slice(0, 2)], r);
    return { q: `You win a ${v} cent hand ${nj ? 'with no jokers' : v < 50 ? 'that has a joker in it' : 'from singles and pairs'} ${self ? 'by picking your own tile' : 'on a discard'}. ${{ each: 'What does each player pay you?', thrower: 'What does the player who threw it pay?', other: 'What does each of the other two players pay?', all: 'How much do you collect in all?' }[ask]}`,
      o: o.map(money), a: o.indexOf(ans), why: `${nj ? `Jokerless doubles it to ${money(base)}. ` : v === 50 ? 'Singles and pairs get no jokerless bonus. ' : ''}${self ? `Self-picked, so all three pay double: ${money(base * 2)} each, ${money(base * 6)} in all.` : `The thrower pays double, ${money(base * 2)}. The other two pay ${money(base)} each. That makes ${money(base * 4)}.`}` };
  },
  // Hidden tiles
  r => { const s = pick([[3, 3], [3, 4], [4, 4], [3, 5], [4, 5], [3, 3, 3], [3, 3, 4], [3, 4, 4]], r), t = some(r, s.length), sum = s.reduce((a, b) => a + b); return { q: 'She has made these exposures. How many tiles are hidden on her rack between turns?', show: `<p>Her exposures</p>${s.map((n, i) => { const k = n === 5 ? 1 : +(r() < .4); return `<div class="trow">${tileSvg(t[i]).repeat(n - k)}${tileSvg(J).repeat(k)}</div>`; }).join('')}`, ...nums(13 - sum, r, 1), why: `13 between turns, less the ${sum} you can see.` }; },
  // Fewest jokers
  r => { const t = some(r, 1)[0], size = pick([3, 4, 4, 5], r), out = int(r, 1, 3), have = int(r, 0, 4 - out), max = Math.min(size, 4 - out), ans = size - max; return { q: `Your hand needs a ${GROUP[size]} of ${nameOf(t)}. ${up(W[out])} ${out > 1 ? 'are' : 'is'} already on the table${have ? `, and you hold ${W[have]}` : ' and you hold none'}. What is the least number of jokers you will need?`, ...nums(ans, r), why: `There are four in the set, so you can hold ${W[4 - out]} at most. A ${GROUP[size]} takes ${W[size]}.` }; },
  // Pair still alive?
  r => { const t = some(r, 5), dead = t[0], hold = shuffle(t.slice(0, 3), r), table = shuffle([...rep(dead, 3), ...rep(t[1], int(r, 1, 2)), ...rep(t[2], int(r, 0, 2)), t[3], t[4]], r); return { q: 'You hold one of each of these. Which pair can no longer be made?', show: rowOf('On your rack', hold) + rowOf('On the table', table), o: hold.map(nameOf), a: hold.indexOf(dead), why: `Three are on the table and you hold the fourth ${nameOf(dead)}. Jokers can't make a pair.` }; },
  // Biggest group you could show
  r => { const [t, x, y] = some(r, 3), m = int(r, 0, 3), k = int(r, 0, 2), n = m + k + 1, o = ['Nothing, you can\'t call it', 'A pung', 'A kong', 'A quint', 'A sextet'], a = n < 3 ? 0 : n - 2, from = Math.max(0, Math.min(2, a - int(r, 0, 2))); return { q: `${nameOf(t)} is thrown. What is the biggest group you could expose with it right now?`, show: rowOf('Thrown', [t]) + rowOf('Part of your rack', [x, ...rep(t, m), y, ...rep(J, k)]), o: o.slice(from, from + 3), a: a - from, why: `The discard, ${W[m]} of your own and ${k ? W[k] : 'no'} ${k === 1 ? 'joker' : 'jokers'} ${n < 3 ? 'is not enough. You need three or more to call' : `makes ${W[n]}`}.` }; },
  // Jokers you can redeem this turn
  r => { const t = some(r, 5), ex = [0, 1, 2].map(i => ({ t: t[i], n: int(r, 3, 4), k: int(r, 1, 2), h: 0 })); ex.forEach(e => (e.h = Math.min(int(r, 0, 2), 4 - (e.n - e.k)))); const ans = ex.reduce((s, e) => s + Math.min(e.h, e.k), 0); return { q: 'It is your turn and you have picked. How many of these jokers can you redeem?', show: `<p>Exposed around the table</p>${ex.map(e => `<div class="trow">${tileSvg(e.t).repeat(e.n - e.k)}${tileSvg(J).repeat(e.k)}</div>`).join('')}${rowOf('Part of your rack', shuffle([t[3], t[4], ...ex.flatMap(e => rep(e.t, e.h))], r))}`, ...nums(ans, r), why: ans ? `One natural tile frees one joker, and you can do as many as you have tiles for.` : 'None of your tiles match a group with a joker in it.' }; },
  // Who gets the tile?
  r => { const P = ['East', 'South', 'West', 'North'], d = int(r, 0, 3), [a, b] = shuffle([1, 2, 3], r).slice(0, 2).sort(), A = P[(d + a) % 4], B = P[(d + b) % 4], k = int(r, 0, 3), w = [['a pung', 'a kong'], ['mah jongg', 'mah jongg'], ['a pung', 'mah jongg'], ['mah jongg', 'a pung']][k], win = k === 2 ? B : A, said = shuffle([[A, w[0]], [B, w[1]]], r); return { q: `${P[d]} throws a tile. ${said[0][0]} wants it for ${said[0][1]} and ${said[1][0]} wants it for ${said[1][1]}. Who gets it?`, o: shuffle([A, B], r), win, why: k < 2 ? `They want it for the same kind of claim, so it goes to the one next in turn. Play runs East, South, West, North.` : 'Mah jongg beats an exposure, whatever the turn order.' }; },
  // Naturals still out
  r => { const [t, x, y, z] = some(r, 4), h = int(r, 1, 2), out = int(r, 0, 4 - h), ans = 4 - h - out; return { q: `How many ${nameOf(t)}s are still out there for you?`, show: rowOf('Part of your rack', shuffle([...rep(t, h), x, y], r)) + rowOf('On the table', shuffle([...rep(t, out), x, y, z, z], r)), ...nums(ans, r), why: `Four in the set, less ${W[h]} on your rack and ${W[out]} on the table.` }; },
];
const deal = (type, r) => { const x = TYPES[type](r); if (x.win) x.a = x.o.indexOf(x.win); return x; };
// n puzzles with no two alike, and never the same type twice running.
export function puzzlers(seed, n) {
  const r = rng(seed), seen = new Set(), out = [], order = shuffle(TYPES.map((_, i) => i), r);
  for (let i = 0; i < n; i++) for (let k = 0; ; k++) { const x = deal(order[(i + (k > 400 ? k : 0)) % order.length], r), key = x.q + (x.show || ''); if (seen.has(key)) continue; seen.add(key); out.push(x); break; }
  return out;
}
