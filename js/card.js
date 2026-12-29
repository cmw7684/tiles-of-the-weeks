// The practice card: hands written for this app. It is NOT the National Mah Jongg League card.
// Token = count:tile. Tiles: a number or n, n1, n2.. (a run, or any one number) + suit letter a/b/c,
// Da/Db/Dc = the dragon that matches that suit, X/Y = any two different dragons, N E W S, F.
// Ya = the four digits of the card year as singles, La = that year's own digit (6 for 2026), O = Soap as zero.
import { IX } from './tiles.js';
import { today } from './util.js';
// A new card year starts each April, about when the League's card comes out. Nothing here needs editing for it.
export const cardYear = d => +d.slice(0, 4) - (d.slice(5, 7) < '04' ? 1 : 0);
export const YEAR = cardYear(today());
const DIG = String(YEAR), OWN = '02'.includes(DIG[3]) ? DIG[2] : DIG[3];
const RAW = [
  [DIG, '4:F 4:Ya 3:2b 3:Lb', 'X', 30, 'Two suits'],
  [DIG, '3:2a 4:O 3:2b 4:Lb', 'X', 25, 'Two suits, Soap for the zeros'],
  [DIG, '2:F 4:Ya 4:2b 4:Lc', 'X', 30, 'Three suits'],
  [DIG, '2:F 2:E 2:W 4:Ya 4:Yb', 'C', 50, 'Two suits, no jokers'],
  ['Evens', '3:2a 3:4a 3:6a 3:8a 2:F', 'X', 25, 'One suit'],
  ['Evens', '4:2a 2:4b 2:6b 4:8a 2:F', 'X', 25, 'Two suits'],
  ['Evens', '3:2a 4:4b 3:6a 2:8b 2:F', 'X', 30, 'Two suits'],
  ['Evens', '2:2a 2:4a 3:6b 3:8b 4:Dc', 'X', 30, 'Three suits, dragon matches the third'],
  ['Odds', '4:1a 2:3b 3:5a 2:7b 3:F', 'X', 25, 'Two suits'],
  ['Odds', '3:3a 4:5a 3:7a 4:Da', 'X', 25, 'One suit, matching dragon'],
  ['Odds', '4:F 2:1a 3:9a 2:1b 3:9b', 'X', 30, 'Two suits'],
  ['Odds', '2:5a 3:7a 3:9a 3:7b 3:9b', 'C', 35, 'Two suits'],
  ['Runs', '3:na 4:n1a 3:n2a 4:F', 'X', 25, 'Any 3 in a row, one suit'],
  ['Runs', '2:na 3:n1a 2:nb 3:n1b 4:F', 'X', 30, 'Any 2 in a row, the same in two suits'],
  ['Runs', '4:na 2:n1b 2:n2b 4:n3a 2:F', 'X', 30, 'Any 4 in a row, two suits'],
  ['Runs', '3:na 2:n1a 4:n2a 2:n3a 3:n4a', 'X', 30, 'Any 5 in a row, one suit'],
  ['Runs', '3:na 4:n1a 3:n2b 4:n3b', 'X', 25, 'Any 4 in a row, two suits'],
  ['Runs', '3:na 3:n1b 3:n2c 3:Da 2:F', 'C', 35, 'Any 3 in a row, three suits, dragon matches the first'],
  ['3-6-9', '3:3a 2:6a 3:9a 3:3b 3:9b', 'X', 30, 'Two suits'],
  ['3-6-9', '4:F 2:3a 3:6a 2:9b 3:6b', 'X', 30, 'Two suits'],
  ['3-6-9', '4:3a 3:6b 4:9a 3:6c', 'X', 25, 'Three suits'],
  ['Like numbers', '4:F 4:na 2:nb 4:nc', 'X', 30, 'Any one number, three suits'],
  ['Like numbers', '3:na 3:nb 2:nc 3:Da 3:Db', 'X', 35, 'Any one number, dragons match the pungs'],
  ['Winds and dragons', '3:N 3:E 2:W 3:S 3:F', 'X', 30, 'Only West is the pair'],
  ['Winds and dragons', '3:N 3:S 4:X 4:Y', 'X', 25, 'Any two dragons'],
  ['Winds and dragons', '3:E 3:W 2:F 3:X 3:Y', 'C', 35, 'Any two dragons'],
  ['Winds and dragons', '2:E 2:W 4:na 4:nb 2:Dc', 'X', 35, 'Any one number, dragon matches the third suit'],
  ['Quints', '2:F 5:na 2:n1a 5:n2a', 'X', 45, 'Any 3 in a row, one suit'],
  ['Quints', '5:F 4:Da 5:na', 'X', 40, 'Any number, matching dragon'],
  ['Singles and pairs', '2:F 2:E 2:W 2:na 2:n1a 2:n2a 2:Da', 'C', 50, 'Any 3 in a row, matching dragon'],
  ['Singles and pairs', '2:2a 2:4a 2:6a 2:8a 2:2b 2:8b 2:F', 'C', 50, 'Two suits'],
  ['Singles and pairs', '1:F 1:1a 1:2a 1:3a 1:4a 1:5a 1:6a 1:7a 1:8a 1:9a 2:Db 2:Dc', 'C', 50, 'One suit, dragons match the other two'],
];
const DR = { B: 'G', C: 'R', D: 'O' };
const PERMS = ['BCD', 'BDC', 'CBD', 'CDB', 'DBC', 'DCB'];
const DPAIR = ['RG', 'GR', 'RO', 'OR', 'GO', 'OG'];
export const LINES = [], VARS = [];
RAW.forEach(([sec, spec, x, pts, note], id) => {
  const g = spec.split(' ').map(s => { const [n, k] = s.split(':'); return { n: +n, k }; });
  const run = /:n/.test(spec), off = Math.max(0, ...[...spec.matchAll(/:n(\d)/g)].map(m => +m[1])), seen = new Set();
  const line = { id, sec, x, pts, note, g };
  LINES.push(line);
  for (let n = 1; n <= (run ? 9 - off : 1); n++) for (const p of PERMS) for (const d of DPAIR) {
    const sx = { a: p[0], b: p[1], c: p[2] };
    const v = g.flatMap(({ n, k }) => (k[0] === 'Y' && k[1] ? [...DIG].map(x => ({ n: 1, k: x === '0' ? 'O' : x + k[1] })) : [{ n, k: k[0] === 'L' ? OWN + k[1] : k, own: 1 }])).map(({ n: c, k, own }) => {
      const e = x => [x, c, own];
      if (k === 'X') return e(IX[d[0]]); if (k === 'Y') return e(IX[d[1]]);
      if (k.length === 1) return e(IX[k]);
      if (k[0] === 'D') return e(IX[DR[sx[k[1]]]]);
      const s = sx[k.at(-1)], num = k[0] === 'n' ? n + (+k.slice(1, -1) || 0) : +k[0];
      return e(IX[num + s]);
    }).reduce((a, x) => { const o = !x[2] && a.find(y => y[0] === x[0]); if (o) o[1]++; else a.push(x); return a; }, []);
    // Repeated digits (two 2s) merge into one entry. Three or more would look like a pung, which singles are not.
    if (v.some(x => !x[2] && x[1] > 2) || new Set(v.map(x => x[0])).size < v.length) continue;
    const key = v.map(a => a[0] + '.' + a[1]).sort().join();
    if (seen.has(key)) continue; seen.add(key);
    VARS.push({ line: id, t: v.map(a => a[0]), n: v.map(a => a[1]) });
  }
});
// Printed the way a card is: colors mean "different suits", not particular ones.
export function lineHtml(l) {
  return `<span class="line">${l.g.map(({ n, k }) => {
    if (k === 'X' || k === 'Y') return `<b class="s0">${'D'.repeat(n)}</b>`;
    if (k.length === 1) return `<b class="s0">${(k === 'O' ? '0' : k).repeat(n)}</b>`;
    if (k[0] === 'Y') return `<b class="s${k[1]}">${DIG}</b>`;
    const s = 's' + k.at(-1), ch = k[0] === 'D' ? 'D' : k[0] === 'L' ? OWN : k[0] === 'n' ? String(1 + (+k.slice(1, -1) || 0)) : k[0];
    return `<b class="${s}">${ch.repeat(n)}</b>`;
  }).join(' ')}</span>`;
}
// Drop a hand that this year's digits can't make.
for (const l of LINES.slice()) if (!VARS.some(v => v.line === l.id)) l.off = 1;
