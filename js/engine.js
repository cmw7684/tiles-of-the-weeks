// Works out how close a rack is to every hand on the practice card.
import { COPIES, F, J, counts } from './tiles.js';
import { LINES, VARS } from './card.js';

// Tiles still missing for one version of a hand. Jokers fill groups of 3 or more, never pairs or singles.
export function away(v, c) {
  let nat = 0, room = 0;
  for (let i = 0; i < v.t.length; i++) { const h = Math.min(c[v.t[i]], v.n[i]); nat += h; room += v.n[i] - Math.max(h, v.p[i]); }
  return 14 - nat - Math.min(c[J], room);
}
// How hard the missing tiles are to get: pairs cost more (no jokers, no calling), scarce tiles cost more.
function cost(v, c, live) {
  let sum = 0; const u = [];
  for (let i = 0; i < v.t.length; i++) {
    const t = v.t[i], h = Math.min(c[t], v.n[i]); if (h === v.n[i]) continue;
    const must = Math.max(0, v.p[i] - h), need = v.n[i] - h - must; // real tiles only, then tiles a joker could be
    if (must) { if (live[t] < must) return 99; sum += must * (t === F ? 1.1 : live[t] > must ? 1.6 : 1.9); }
    for (let k = must; k < must + need; k++) u.push(live[t] - k > 1 ? 1 : live[t] - k === 1 ? 1.3 : 1.8);
  }
  if (c[J]) { u.sort((a, b) => b - a); u.splice(0, c[J]); }
  for (const x of u) sum += x;
  return LINES[v.line].x === 'C' ? sum * 1.12 : sum;
}
export const liveFrom = seen => COPIES.map((n, i) => n - seen[i]);
export function near(c, slack = 3) {
  let best = 14; const a = VARS.map(v => { const d = away(v, c); if (d < best) best = d; return d; });
  return VARS.filter((_, i) => a[i] <= best + slack);
}
export function rank(c, live, vars = VARS) {
  const by = new Map();
  for (const v of vars) { const k = cost(v, c, live), o = by.get(v.line); if (k < 50 && (!o || k < o.cost)) by.set(v.line, { v, cost: k, line: LINES[v.line] }); }
  return [...by.values()].sort((a, b) => a.cost - b.cost);
}
export const strength = r => r.reduce((s, x) => s + 3 ** -x.cost, 0);

// Grades every possible throw from 14 tiles.
export function gradeThrows(hand) {
  const c = counts(hand), live = liveFrom(c), vars = near(c), out = [];
  for (const t of new Set(hand)) { c[t]--; const r = rank(c, live, vars); out.push({ t, v: strength(r), top: r }); c[t]++; }
  out.sort((a, b) => b.v - a.v); for (const o of out) o.q = o.v / out[0].v; return out;
}
// Grades every three-tile pass. Jokers can't be passed.
export function gradePasses(hand) {
  const c = counts(hand), live = liveFrom(c), vars = near(c), a = hand.filter(t => t !== J).sort((x, y) => x - y), seen = new Map();
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) for (let k = j + 1; k < a.length; k++) {
    const key = [a[i], a[j], a[k]].join(); if (seen.has(key)) continue;
    c[a[i]]--; c[a[j]]--; c[a[k]]--; seen.set(key, strength(rank(c, live, vars))); c[a[i]]++; c[a[j]]++; c[a[k]]++;
  }
  const best = [...seen].sort((x, y) => y[1] - x[1])[0];
  return { best: best[0].split(',').map(Number), q: p => (seen.get(p.slice().sort((x, y) => x - y).join()) || 0) / best[1] };
}
// The groups a hand still has to fill once these exposures are taken out, or null if they don't fit it.
export function after(v, exp) { const g = v.g.slice(); for (const [t, n] of exp) { const i = g.findIndex(x => x[0] === t && x[1] === n); if (i < 0) return null; g.splice(i, 1); } return g; }
// Which hands fit what a player has exposed?
export const fits = exp => VARS.filter(v => LINES[v.line].x === 'X' && after(v, exp));
