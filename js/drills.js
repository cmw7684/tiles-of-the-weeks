// The five daily drills. Each one deals its rounds from a seed, so a day always has the same tiles.
// view(el, item, st, done) draws a round; done(points, note) records it. st.x keeps choices a later round needs.
import { IDS, COPIES, F, J, nameOf, sortTiles, counts, tileSvg, row } from './tiles.js';
import { LINES, VARS, lineHtml, card, YEAR } from './card.js';
import { away, rank, near, liveFrom, gradeThrows, gradePasses, fits, after } from './engine.js';
import { CALLS } from './calls.js';
import { puzzlers } from './puzzlers.js';
import { shuffle, pick, rng, $, dayNumber, store } from './util.js';

const lvl = (level, r) => level || 1 + Math.floor(r() * 6);
const wall = () => COPIES.flatMap((n, i) => Array(n).fill(i));
const tilesOf = v => v.t.flatMap((t, i) => Array(v.n[i]).fill(t));
const list = a => { const c = [...new Set(a)].map(t => { const n = a.filter(x => x === t).length; return n > 1 ? `${n} × ${nameOf(t)}` : nameOf(t); }); return c.length < 2 ? c.join('') : c.slice(0, -1).join(', ') + ' and ' + c.at(-1); };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Shows a version of a hand with the tiles still missing faded out.
export function target(v, hand) {
  const c = counts(hand); let jk = c[J];
  const cells = v.t.map((t, i) => { const h = Math.min(c[t], v.n[i]); let s = tileSvg(t).repeat(h), m = v.n[i] - h, room = v.n[i] - Math.max(h, v.p[i]); while (room && jk) { s += tileSvg(J); m--; room--; jk--; } return `<span>${s}${tileSvg(t).replace('class="t"', 'class="t gone"').repeat(m)}</span>`; });
  return `<div class="target">${cells.join('')}</div>`;
}
export function headed(top, hand, n = 2) {
  return top.slice(0, n).map(x => {
    const c = counts(hand), d = away(x.v, c), pair = x.v.t.filter((t, i) => c[t] < x.v.p[i]);
    return `<div class="toward"><div class="lh">${lineHtml(x.line)}<em>${d ? plural(d, 'tile') + ' away' : 'Complete'}</em></div>${target(x.v, hand)}${pair.length ? `<p>Jokers can't help with ${list(pair)}.</p>` : ''}</div>`;
  }).join('');
}
const verdict = (cls, h, t) => `<div class="verdict ${cls}" role="status"><b>${h}</b> ${t}</div>`;
const cont = '<button class="btn wide" data-next>Next</button>';
function choices(el, opts, onPick) {
  const box = $('.opts', el); box.innerHTML = opts.map((o, i) => `<button data-i="${i}">${o}</button>`).join('');
  box.onclick = e => { const b = e.target.closest('button'); if (!b || box.dataset.done) return; box.dataset.done = 1; onPick(+b.dataset.i); };
}
function markChoices(el, right, mine) { el.querySelectorAll('.opts button').forEach((b, i) => { b.disabled = true; if (i === right) b.classList.add('right'); else if (i === mine) b.classList.add('wrong'); }); }
function fresh(hand, c) { for (const t of hand) c[t]--; return c.every(x => x >= 0); }

// ---------- 1. The Charleston ----------
const DIRS = ['right', 'across', 'left'];
const less = (a, b) => { const x = a.slice(); for (const t of b) { const i = x.indexOf(t); if (i >= 0) x.splice(i, 1); } return x; };
const join = (a, w = 'and') => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${w} ` + a.at(-1));
// Groups [name, count] pairs that share a count, biggest count first.
const byCount = a => [3, 2, 1].map(n => [a.filter(x => x[1] === n).map(x => x[0]), n]).filter(x => x[0].length);
const HOW = ['none', 'one', 'two', 'all three'];
// Says why the best pass is best: what it lets go, what it keeps, and what a different pass gave up.
export function whyPass(hand, best, mine) {
  const kept = less(hand, best), c = counts(kept), live = liveFrom(counts(hand)), top = rank(c, live).slice(0, 3), lead = top[0], out = [];
  // How many of the three strongest hands could still use one more of this tile?
  const wants = (t, have) => top.filter(x => { const i = x.v.t.indexOf(t); return i >= 0 && x.v.n[i] > have[t]; }).length;
  const free = [], spare = [], some = [];
  for (const t of new Set(best)) { const n = wants(t, c); if (n) some.push([t, n]); else if (c[t] && top.some(x => x.v.t.includes(t))) spare.push(t); else free.push(t); }
  const names = a => join([...new Set(a)].map(t => { const n = best.filter(x => x === t).length; return n > 1 ? `your ${n === 2 ? 'pair of' : 'three'} ${nameOf(t)}${t === F ? 's' : ''}` : nameOf(t); }), 'or');
  if (free.length) out.push(`<b>What it lets go:</b> none of your three strongest hands use ${names(free)}.`);
  if (spare.length) out.push(`<b>Spare tiles:</b> you still have enough ${list(spare)} without ${best.filter(t => spare.includes(t)).length > 1 ? 'them' : 'it'}.`);
  if (some.length) out.push(`<b>The smallest loss:</b> ${byCount(some.map(([t, n]) => [nameOf(t), n])).map(([a, n]) => `${join(a)} ${a.length > 1 ? 'fit' : 'fits'} ${n === 3 ? 'all three' : `only ${HOW[n]}`} of your three strongest hands`).join(', and ')}, but your other tiles are worth more.`);
  const word = { 2: 'pair of', 3: 'three', 4: 'four' }, keep = [];
  for (const t of new Set(kept)) {
    if (t === J) continue; const n = top.filter(x => { const i = x.v.t.indexOf(t); return i >= 0 && x.v.n[i] >= 2; }).length;
    if (c[t] >= 2 && n) keep.push([`your ${word[c[t]] || c[t]} ${nameOf(t)}${t === F ? 's' : ''}`, n, c[t]]);
  }
  keep.sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  const say = byCount(keep.slice(0, 4)).map(([a, n]) => `${join(a)} (used in ${n === 3 ? 'all three' : `${HOW[n]} of the three`})`); if (c[J]) say.push(c[J] > 1 ? `your ${c[J]} jokers` : 'your joker');
  if (say.length) out.push(`<b>What it keeps:</b> ${join(say)}.`);
  const d = away(lead.v, c); out.push(`<b>Where it leaves you:</b> ${plural(d, 'tile')} away from your strongest hand${mine.slice().sort().join() === best.slice().sort().join() ? '' : `:${target(lead.v, kept)}`}`);
  const gave = less(mine, best);
  if (gave.length) {
    const mk = counts(less(hand, mine)), lost = [...new Set(gave)].map(t => [t, wants(t, mk)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    const md = Math.min(...VARS.filter(v => v.line === lead.line.id).map(v => away(v, mk)));
    out.push(`<b>Your pass:</b> ${lost.length ? `you gave up ${byCount(lost.map(([t, n]) => [nameOf(t), n])).map(([a, n]) => `${join(a)}, needed by ${n === 3 ? 'all three' : `${HOW[n]} of the three`}`).join(', and ')}.` : 'it kept those three hands going, but left you a little less to fall back on.'}${md > d ? ` It leaves that hand ${plural(md, 'tile')} away instead of ${d}.` : ''}`);
  }
  return `<ul class="why">${out.map(x => `<li>${x}</li>`).join('')}</ul>`;
}
// What a pass could hand to the player who gets it. This never changes the score, which is about her own hand.
export function giving(p) {
  const id = p.map(t => IDS[t]), wind = id.filter(t => 'NEWS'.includes(t)), dragon = id.filter(t => 'RGO'.includes(t)), fl = id.filter(t => t === 'F').length, out = [];
  const digits = [...new Set(String(card.year || YEAR).replace(/0/g, ''))], dated = p.filter((t, i) => id[i].length === 2 && digits.includes(id[i][0]));
  if (fl) out.push(fl > 1 ? `${fl === 2 ? 'two' : 'three'} flowers together, which is a big gift` : 'a flower, which fits hands all over the card');
  for (const t of new Set(p)) { const n = p.filter(x => x === t).length; if (n > 1 && t !== F) out.push(`a ready-made ${GROUPS[n]} of ${nameOf(t)}`); }
  if (new Set(wind).size > 1) out.push('two or more winds together');
  if (id.includes('O') && dated.length) out.push(`Soap with ${join([...new Set(dated)].map(nameOf))}, the start of a year hand`);
  if (fl && dragon.length) out.push(`${fl > 1 ? 'flowers' : 'a flower'} with a dragon`);
  if (dragon.length && wind.length) out.push('a dragon and a wind together');
  return out;
}
const GROUPS = { 2: 'pair', 3: 'pung' };
function caution(mine, best, same) {
  const a = giving(mine), b = same ? [] : giving(best); if (!a.length && !b.length) return '';
  return `<h3>What you're handing over</h3><div class="note">${a.length ? `<p>Your pass gives the next player ${join(a)}.</p>` : ''}${b.length ? `<p>${a.length ? 'The' : 'One catch: the'} best pass for your own hand gives away ${join(b)}.</p>` : ''}<p class="muted">This doesn't change your score. It's something to weigh up when two passes look about equal.</p></div>`;
}
// The sections a rack suits, strongest first: every hand in a section counts, close ones far more.
export function sections(hand) {
  const c = counts(hand), m = new Map();
  for (const x of rank(c, liveFrom(c))) { const e = m.get(x.line.sec) || { sec: x.line.sec, v: 0, top: x }; e.v += 3 ** -x.cost; m.set(x.line.sec, e); }
  return [...m.values()].sort((a, b) => b.v - a.v);
}
function askSection(el, hand, st, next) {
  const all = sections(hand), best = all[0], opts = [best.sec, ...shuffle(all.slice(1, 6), rng(hand.join())).slice(0, 3).map(x => x.sec)], order = LINES.map(l => l.sec), c = counts(hand);
  opts.sort((a, b) => order.indexOf(a) - order.indexOf(b)); el.hand = hand;
  el.innerHTML = `<h2>First, which section suits this rack?</h2><div class="rack still">${hand.map(tileSvg).join('')}</div><div class="opts two"></div><div class="after"></div>`;
  choices(el, opts, i => {
    const me = all.find(x => x.sec === opts[i]), q = me.v / best.v, ok = q >= .7; markChoices(el, ok ? i : opts.indexOf(best.sec), i);
    const d = away(best.top.v, c), how = x => `${plural(away(x.top.v, c), 'tile')} away`;
    $('.after', el).innerHTML = verdict(ok ? 'ok' : q >= .35 ? 'near' : 'no', me === best ? 'Good eye.' : ok ? 'Good choice.' : q >= .35 ? 'Possible.' : 'Not the strongest.', me === best ? `${best.sec} is your best direction.` : ok ? `It's about as strong as ${best.sec}.` : `${best.sec} gives you more to work with. Its best hand is ${how(best)}, and the best in ${me.sec} is ${how(me)}.`)
      + `<h3>Your best hand in ${best.sec}</h3><div class="toward"><div class="lh">${lineHtml(best.top.line)}<em>${plural(d, 'tile')} away</em></div>${target(best.top.v, hand)}</div><p class="muted">Keep ${all[1].sec} in mind as a backup. This question isn't scored.</p><button class="btn wide" data-go-pass>Now pass three right</button>`;
    st.sec = 1; store.save(); $('[data-go-pass]', el).onclick = () => { window.scrollTo(0, 0); next(); };
  });
}
const charleston = {
  id: 'charleston', title: 'Charleston', sub: 'Right, across, left', color: 'var(--blue)', per: 2,
  how: 'Find your section first, then pick three tiles to pass. You score for passes that keep your best hands alive.',
  make(r, level) {
    for (;;) {
      const w = shuffle(wall(), r), hand = w.slice(0, 13); if (hand.filter(t => t === J).length > 2) continue;
      // People rarely pass flowers, and never jokers.
      const rest = w.slice(13).filter(t => t !== J && (t !== F || r() < .15));
      return [0, 1, 2].map(i => ({ i, level, hand, get: rest.slice(i * 3, i * 3 + 3), all: rest }));
    }
  },
  view(el, it, st, done) {
    let hand = it.hand.slice(); st.x ??= [];
    for (let k = 0; k < it.i; k++) { for (const t of st.x[k]) hand.splice(hand.indexOf(t), 1); hand.push(...it.all.slice(k * 3, k * 3 + 3)); }
    hand = sortTiles(hand); if (!it.i && !st.sec) return askSection(el, hand, st, () => this.view(el, it, st, done));
    el.hand = hand; const sel = new Set();
    el.innerHTML = `<h2>Pass three ${DIRS[it.i]}</h2>${it.i ? `<p class="muted">You were passed ${list(it.all.slice(it.i * 3 - 3, it.i * 3))}.</p>` : ''}
      <div class="rack">${hand.map((t, i) => `<button data-i="${i}" aria-pressed="false" ${t === J ? 'disabled' : ''}>${tileSvg(t)}</button>`).join('')}</div>
      <div class="after"><button class="btn wide" id="pass" disabled>Pick three tiles</button></div>`;
    $('.rack', el).onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const i = +b.dataset.i;
      if (sel.has(i)) sel.delete(i); else if (sel.size < 3) sel.add(i); else return;
      b.setAttribute('aria-pressed', sel.has(i)); const p = $('#pass', el); p.disabled = sel.size < 3; p.textContent = sel.size < 3 ? `Pick ${3 - sel.size} more` : `Pass ${DIRS[it.i]}`;
    };
    $('#pass', el).onclick = () => {
      const L = it.level || 4, mine = [...sel].map(i => hand[i]), g = gradePasses(hand), q = g.q(mine), pts = q >= [.6, .68, .74, .8, .86, .92][L - 1] ? 2 : q >= [.3, .35, .4, .45, .5, .6][L - 1] ? 1 : 0;
      const kept = hand.slice(); for (const t of mine) kept.splice(kept.indexOf(t), 1);
      const after = kept.concat(it.get), kc = counts(kept), top = rank(kc, liveFrom(counts(hand)));
      el.querySelectorAll('.rack button').forEach(b => (b.disabled = true)); st.x[it.i] = mine;
      $('.after', el).innerHTML = verdict(['no', 'near', 'ok'][pts], ['That pass hurt.', 'Not bad.', 'Good pass.'][pts], pts === 2 ? 'Your best hands are all still there.' : pts ? 'A different three would keep more open.' : 'You broke up tiles your best hands needed.')
        + (q < .999 ? `<h3>${pts === 2 ? 'The very best pass' : 'A stronger pass'}</h3>${row(sortTiles(g.best), 'sm')}<h3>Why it's the best</h3>` : '<h3>Why it works</h3>') + whyPass(hand, q < .999 ? g.best : mine, mine) + caution(mine, g.best, q >= .999)
        + `<h3>What you're building toward${q < .999 ? ' after your pass' : ''}</h3>${headed(top, kept)}`
        + (it.i === 2 ? `<h3>Last three passed to you</h3>${row(sortTiles(it.get), 'sm')}<p class="muted">After the Charleston, your closest hand is ${plural(Math.min(...near(counts(after), 0).map(v => away(v, counts(after)))), 'tile')} away.</p>` : '') + cont;
      done(pts);
    };
  },
};

// ---------- 2. What would you throw? ----------
function throwHand(level, r) {
  for (let tries = 0; tries < 400; tries++) {
    const L = lvl(level, r), a = pick(VARS, r), pool = COPIES.slice(), keep = [11, 10, 10, 9, 9, 8][L - 1], jk = r() < .35 ? 0 : r() < .7 ? 1 : 2;
    let hand = shuffle(tilesOf(a), r).slice(0, keep - jk).concat(Array(jk).fill(J));
    const c = counts(hand), rivals = shuffle(VARS, r).slice(0, 60).filter(v => v.line !== a.line).sort((x, y) => away(x, c) - away(y, c));
    if (rivals[0]) { const need = shuffle(tilesOf(rivals[0]), r).filter(t => !hand.includes(t)); hand = hand.concat(need.slice(0, L > 3 ? 3 : 2)); }
    if (!fresh(hand, pool)) continue;
    const rest = shuffle(pool.flatMap((n, i) => (i === J ? [] : Array(n).fill(i))), r);
    hand = hand.concat(rest).slice(0, 14);
    const hc = counts(hand); if (near(hc, 0).some(v => away(v, hc) < 2)) continue;
    const g = gradeThrows(hand), ok = g.filter(x => x.q >= .88).length;
    if (g[0].t === J || ok > (L < 3 ? 3 : L < 5 ? 2 : 1) || (L > 3 && g[1].q < .3)) continue;
    return { hand: sortTiles(hand) };
  }
  return { hand: sortTiles(shuffle(wall(), r).slice(0, 14)) };
}
const discard = {
  id: 'discard', title: 'What Would You Throw?', sub: '5 racks, one discard each', color: 'var(--deep)', per: 2,
  how: 'It is early in the game and you have 14 tiles. Tap the one you would throw.',
  make: (r, level) => Array.from({ length: 5 }, () => throwHand(level, r)),
  view(el, it, st, done) {
    const { hand } = it; el.hand = hand;
    el.innerHTML = `<h2>What would you throw?</h2><div class="rack">${hand.map(t => `<button data-t="${t}">${tileSvg(t)}</button>`).join('')}</div><div class="after"></div>`;
    $('.rack', el).onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const t = +b.dataset.t, g = gradeThrows(hand), me = g.find(x => x.t === t), pts = me.q >= .88 ? 2 : me.q >= .5 ? 1 : 0, best = g[0];
      const good = g.filter(x => x.q >= .88), kept = hand.slice(); kept.splice(kept.indexOf(best.t), 1);
      el.querySelectorAll('.rack button').forEach(x => { x.disabled = true; if (good.some(o => o.t === +x.dataset.t)) x.classList.add('right'); }); if (pts < 2) b.classList.add('wrong'); else b.classList.add('mine');
      const c = counts(hand), use = best.top.find(x => { const i = x.v.t.indexOf(t); return i >= 0 && c[t] <= x.v.n[i]; });
      const why = t === J ? 'Never throw a joker this early. It fits almost any hand.' : pts === 2 ? `${nameOf(t)} does the least for the hands you're closest to.` : use ? `${nameOf(t)} is part of a hand you're close to. ${nameOf(best.t)} gives up less.` : `It costs you some options. ${nameOf(best.t)} gives up less.`;
      $('.after', el).innerHTML = verdict(['no', 'near', 'ok'][pts], ['That one costs you.', 'Close.', 'Good throw.'][pts], why)
        + `<h3>${good.length > 1 ? 'Best throws' : 'Best throw'}</h3>${row(good.map(x => x.t), 'sm')}<h3>What that keeps alive</h3>${headed(best.top, kept)}${cont}`;
      done(pts);
    };
  },
};

// ---------- 3. Read the table ----------
function tableRound(level, r) {
  for (let tries = 0; tries < 3000; tries++) {
    const L = lvl(level, r), v = pick(VARS, r); if (LINES[v.line].x !== 'X') continue;
    const big = v.g.filter(([, n]) => n >= 3); if (big.length < 2) continue;
    const exp = shuffle(big, r).slice(0, 2), fit = fits(exp), lines = [...new Set(fit.map(x => x.line))];
    if (L < 3 && lines.length > 1) continue; if (L > 4 && fit.length < 2) continue;
    // Decoys: hands that match one exposure but not both.
    const half = [...new Set([...fits([exp[0]]), ...fits([exp[1]])].map(x => x.line))].filter(l => !lines.includes(l));
    const others = LINES.filter(l => !l.off && l.x === 'X' && !lines.includes(l.id) && !half.includes(l.id)).map(l => l.id);
    const opts = shuffle([v.line, ...shuffle(half, r), ...shuffle(others, r)].slice(0, 4), r);
    const need = new Set(); for (const f of fit) for (const [t] of after(f, exp)) need.add(t);
    if (need.size < 3) continue;
    const nums = [...need].filter(t => t < 27).map(t => t % 9);
    const safe = IDS.map((_, i) => i).filter(i => i !== J && i !== F && !need.has(i)), tempting = safe.filter(i => i < 27 && nums.includes(i % 9) && !exp.some(e => e[0] === i));
    const s = pick(L > 2 && tempting.length ? tempting : safe, r);
    const jk = exp.map(([, n]) => (n >= 5 ? n - 4 + Math.floor(r() * 2) : r() < .4 ? 1 : 0));
    return { exp, jk, fit: lines, need: [...need], opts, right: opts.indexOf(v.line), tiles: shuffle([s, ...shuffle([...need], r).slice(0, 3)], r), safe: s, vars: fit };
  }
}
const table = {
  id: 'table', title: 'Read the Table', sub: 'Name her hand, then throw safe', color: 'var(--indigo)', per: 1,
  how: 'Another player has made two exposures. Work out what she could be playing, then what is safe to throw.',
  make: (r, level) => Array.from({ length: 3 }, () => tableRound(level, r)).flatMap(x => [{ ...x, part: 0 }, { ...x, part: 1 }]),
  view(el, it, st, done) {
    const show = it.exp.map(([t, n], i) => `<div class="trow">${tileSvg(t).repeat(n - it.jk[i])}${tileSvg(J).repeat(it.jk[i])}</div>`).join('');
    el.innerHTML = `<h2>${it.part ? 'Which of these is safe to throw?' : 'Which hand could she be playing?'}</h2><div class="felt"><p>Her exposures</p>${show}</div><div class="opts ${it.part ? 'ts' : ''}"></div><div class="after"></div>`;
    if (!it.part) choices(el, it.opts.map(o => lineHtml(LINES[o]) + `<small>${LINES[o].note}</small>`), i => {
      const ok = i === it.right; markChoices(el, it.right, i);
      const also = it.fit.length > 1 ? ` She could also be on ${plural(it.fit.length - 1, 'other hand')} from the card, so keep that in mind.` : ' Nothing else on the card fits both.';
      $('.after', el).innerHTML = verdict(ok ? 'ok' : 'no', ok ? 'You read her.' : 'Not that one.', (ok ? 'Both exposures fit.' : 'Check the size of each group as well as the tile.') + also) + cont; done(ok ? 1 : 0);
    });
    else choices(el, it.tiles.map(tileSvg), i => {
      const ok = it.tiles[i] === it.safe; markChoices(el, it.tiles.indexOf(it.safe), i);
      $('.after', el).innerHTML = verdict(ok ? 'ok' : 'no', ok ? 'Safe.' : 'Risky.', ok ? `No hand that fits her exposures uses ${nameOf(it.safe)}.` : `She may need ${nameOf(it.tiles[i])}. ${nameOf(it.safe)} isn't in any hand that fits.`)
        + `<h3>What she could still need</h3>${it.need.length > 14 ? `<p class="muted">With these exposures it could be any of ${it.need.length} different tiles.</p>` : row(sortTiles(it.need), 'sm')}<h3>${it.fit.length > 1 ? 'Hands that fit' : 'The hand that fits'}</h3>${it.fit.map(l => `<p class="fit">${lineHtml(LINES[l])}</p>`).join('')}${cont}`; done(ok ? 1 : 0);
    });
  },
};

// ---------- 4. Quick match (timed) ----------
function matchRound(level, r) {
  for (let tries = 0; tries < 3000; tries++) {
    const L = lvl(level, r), v = pick(VARS, r), gap = L > 3 ? 4 : 3, jk = r() < .5 ? 1 : 0, pool = COPIES.slice();
    let hand = shuffle(tilesOf(v), r).slice(0, 14 - gap - jk).concat(Array(jk).fill(J)); if (!fresh(hand, pool)) continue;
    hand = hand.concat(shuffle(pool.flatMap((n, i) => (i === J ? [] : Array(n).fill(i))), r)).slice(0, 13);
    const c = counts(hand), d = LINES.map(() => 14); for (const x of VARS) d[x.line] = Math.min(d[x.line], away(x, c));
    const others = LINES.filter(l => !l.off).map(l => l.id).filter(l => l !== v.line && d[l] >= d[v.line] + 2); if (others.length < 6 || d.some((x, l) => l !== v.line && x < d[v.line])) continue;
    others.sort((a, b) => d[a] - d[b]);
    const opts = shuffle([v.line, ...(L > 2 ? others.slice(0, 3) : shuffle(others, r).slice(0, 3))], r);
    return { hand: sortTiles(hand), opts, right: opts.indexOf(v.line), d: opts.map(o => d[o]), v: VARS.filter(x => x.line === v.line).sort((a, b) => away(a, c) - away(b, c))[0] };
  }
}
const match = {
  id: 'match', title: 'Quick Match', sub: '8 racks against the clock', color: 'var(--mango-d)', per: 1, timed: true,
  how: 'See a rack, tap the hand it is closest to. The clock runs while you choose, and a miss adds 10 seconds.',
  make: (r, level) => Array.from({ length: 8 }, () => matchRound(level, r)),
  view(el, it, st, done) {
    el.innerHTML = `<h2>Which hand is this closest to?</h2><div class="rack still">${it.hand.map(tileSvg).join('')}</div><div class="opts"></div><div class="after"></div>`;
    choices(el, it.opts.map(o => lineHtml(LINES[o]) + `<small>${LINES[o].note}</small>`), i => {
      const ok = i === it.right; markChoices(el, it.right, i);
      $('.after', el).innerHTML = verdict(ok ? 'ok' : 'no', ok ? 'Got it.' : 'Plus 10 seconds.', `It's ${plural(it.d[it.right], 'tile')} away${ok ? '' : `. Yours was ${it.d[i]} away`}.`) + target(it.v, it.hand) + cont; done(ok ? 1 : 0);
    });
  },
};

// ---------- 5. Table calls ----------
const calls = {
  id: 'calls', title: 'Make the Call', sub: 'One ruling, two table puzzles', color: 'var(--sky)', per: 1,
  how: 'Three quick questions, League style. Your own table may do some things differently.',
  // Each day: one written question and two dealt puzzles. A cycle lasts as many days as there are
  // written questions (over six months), then everything is reshuffled and the puzzles are new.
  make(r, level, date) {
    if (!date) { const p = puzzlers(r(), 2); return [pick(CALLS, r), ...p]; }
    const n = dayNumber(date) - dayNumber('2026-12-25'), len = CALLS.length, cycle = Math.floor(n / len), i = n - cycle * len;
    return [shuffle(CALLS, rng(`calls|${cycle}`))[i], ...puzzlers(`puzzlers|${cycle}`, len * 2).slice(i * 2, i * 2 + 2)];
  },
  view(el, it, st, done) {
    el.innerHTML = `<h2 class="q">${it.q}</h2>${it.show ? `<div class="felt">${it.show}</div>` : ''}<div class="opts"></div><div class="after"></div>`;
    choices(el, it.o, i => { const ok = i === it.a; markChoices(el, it.a, i); $('.after', el).innerHTML = verdict(ok ? 'ok' : 'no', ok ? 'Right.' : 'Not quite.', it.why) + cont; done(ok ? 1 : 0); });
  },
};
export const DRILLS = [charleston, discard, table, match, calls];
export const maxOf = d => ({ charleston: 6, discard: 10, table: 6, match: 8, calls: 3 }[d.id]);
