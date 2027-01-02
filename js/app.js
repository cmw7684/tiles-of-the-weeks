// Tiles of the Weeks: home screen, routing, the drill runner, progress, card and options.
import { store, today, addDays, oldLevel, WIND, prettyDate, rng, esc, $, toast, confetti, fmtTime } from './util.js';
import { IX, tileAt, counts } from './tiles.js';
import { rank, near, liveFrom } from './engine.js';
import { LINES, lineHtml, cardYear, YEAR, card } from './card.js';
import { startCard, unlock, choose, forget, hasCard } from './mycard.js';
import { DRILLS, maxOf, headed } from './drills.js';

const view = $('#view');
const sheet = $('#sheet'), cardBtn = $('#cardBtn');
let cleanup = null, practice = null;
const back = (t = 'Today') => `<button class="back" data-go="">‹ ${t}</button>`;
function go(name) { if (location.hash.slice(1) === name) route(); else location.hash = name; }
view.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });

function route() {
  if (cardYear(today()) !== YEAR) return location.reload(); // left open into a new card year
  cleanup?.(); cleanup = null; window.scrollTo(0, 0); sheet.close(); document.body.classList.remove('playing'); cardBtn.hidden = true;
  if (!store.get().name) return welcome();
  const name = location.hash.slice(1), d = DRILLS.find(x => x.id === name);
  if (d) return drill(d, today());
  if (name.startsWith('practice-')) { const p = DRILLS.find(x => x.id === name.slice(9)); if (p) return drill(p, null); }
  return ({ practice: practicePage, progress, card: cardPage, notes: notesPage, options }[name] || home)();
}

// ---------- scores ----------
const secs = st => Math.round((st.ms || 0) / 1000) + 10 * st.p.filter(x => !x).length;
const levelOf = (st, date) => st.lv ?? oldLevel(date); // a drill keeps the level it was dealt at
const total = st => st.p.reduce((a, b) => a + b, 0);
const day = date => store.get().days[date] || {};
const allDone = date => DRILLS.every(d => day(date)[d.id]?.done);
function streak() { let n = 0, d = today(); const any = x => DRILLS.some(k => day(x)[k.id]?.done); if (!any(d)) d = addDays(d, -1); while (any(d)) { n++; d = addDays(d, -1); } return n; }

// ---------- pictures ----------
const I = p => `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICON = {
  charleston: I('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'), discard: I('<rect x="7" y="2.500" width="10" height="13" rx="2"/><path d="M4 21h16M12 7v5M9.800 10l2.200 2.200L14.200 10"/>'),
  table: I('<path d="M2 12s3.500-6 10-6 10 6 10 6-3.500 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.600" fill="#fff"/>'), match: I('<circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 1.500M9.500 2.500h5"/>'),
  calls: I('<path d="M4 5h16v11h-9l-5 4v-4H4Z"/><path d="M9 10.500h6"/>'), practice: I('<path d="M4 12a8 8 0 1 0 3-6.200M4 4v4.500h4.500"/>'), progress: I('<path d="M4 20V13M10 20V8M16 20V11M21 20V4"/>'), card: I('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
};
const rays = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 + i / 12), b = a + .11; return `<path d="M268 132L${(268 + 330 * Math.cos(a)).toFixed(0)} ${(132 + 330 * Math.sin(a)).toFixed(0)}L${(268 + 330 * Math.cos(b)).toFixed(0)} ${(132 + 330 * Math.sin(b)).toFixed(0)}Z"/>`; }).join('');
const SCENE = `<svg class="scene" viewBox="0 0 400 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <g fill="var(--ray)">${rays}</g><circle cx="268" cy="132" r="58" fill="#ffb938"/><circle cx="268" cy="132" r="44" fill="#ffd27a"/>
  <path d="M0 126H400V190H0Z" fill="#2b7fcb"/><path d="M214 134H322M228 143H308M244 152H292" stroke="#ffd27a" stroke-width="3.500" stroke-linecap="round"/>
  <path d="M0 150Q50 143 100 150T200 150T300 150T400 150V190H0Z" fill="#1763ae"/>
  <g transform="translate(70 14)"><path d="M56 84L54 142M66 84L70 108L60 122" stroke="#c2335c" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M86 62L114 74L84 82Z" fill="#f2a03c"/><path d="M24 70C34 50 66 46 100 70C86 92 44 98 24 70Z" fill="#ff9dba"/><path d="M38 68C54 52 80 56 104 72C86 78 68 90 48 84C42 80 38 74 38 68Z" fill="#f0608f"/><path d="M40 66C48 58 60 57 70 61C62 68 50 72 41 72Z" fill="#cf1f55"/><path d="M30 72C2 60 42 40 24 20C20 16 14 16 11 20" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/><path d="M26 74C16 68 17 62 21 57C28 60 34 66 34 74Z" fill="#ffc3d3"/><path d="M12 12C0 16 -13 25 -21 32C-33 30 -41 38 -37 47C-31 56 -18 52 -15 41C-7 35 4 29 15 27C21 24 20 13 12 12Z" fill="#a9ad97"/><path d="M4 21C-6 26 -14 32 -20 38M-31 41C-29 38 -26 37 -23 38" fill="none" stroke="#6f745f" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="18.500" r="2.600" fill="#d11f3f"/><circle cx="10" cy="18.500" r="1.200" fill="#0c2342"/></g>
  <path d="M0 176H400V190H0Z" fill="#0c2342"/>
  ${['1B', 'F', 'F', '2D', '4C', '6D', '8C', 'J', 'O'].map((t, i) => tileAt(IX[t], 146 + i * 28, 141 + (i === 7 ? -7 : 0), .45, i === 7 ? 5 : 0)).join('')}
  <path d="M136 176H400V183H136Z" fill="#072a52"/></svg>`;
const strengthBar = l => (l ? `<i>${[1, 2, 3, 4, 5, 6].map(n => `<b class="${n <= l ? 'on' : ''}"></b>`).join('')}</i>` : '');
const tile = (id, title, sub, status, done, color, icon = id) => `<button class="tile" data-go="${id}"><span class="ico" style="background:${color}">${ICON[icon]}</span><span><h3>${title}</h3><p>${sub}</p></span><span class="st ${done ? 'done' : ''}">${status}</span></button>`;

// ---------- home ----------
function home() {
  const s = store.get(), d = today(), w = WIND[s.level], h = new Date().getHours(), xmas = d.slice(5) === '12-25';
  const hello = xmas ? 'Merry Christmas' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening', n = streak();
  view.innerHTML = `<section class="hero"><div class="greet">${hello}, ${esc(s.name)}</div><div class="sub">${prettyDate(d, true)}</div><button class="wind" data-go="options" aria-label="Difficulty: ${w.name}. Change">${strengthBar(w.level)}${w.name}</button>${SCENE}</section>
    <div class="tiles">${DRILLS.map(k => { const st = day(d)[k.id]; return tile(k.id, k.title, k.sub, st?.done ? (k.timed ? fmtTime(secs(st)) : `${total(st)}/${maxOf(k)}`) : st?.p.length ? 'Carry on' : 'Play', st?.done, k.color); }).join('')}</div>
    ${n > 1 || allDone(d) ? `<div class="card foot"><p>${allDone(d) ? '<b>All five done.</b> New tiles tomorrow. ' : ''}${n > 1 ? `<b>${n} days in a row.</b>` : ''}</p></div>` : ''}
    <h2 class="sect">Get better</h2><div class="tiles">${tile('practice', 'Practice', 'As many rounds as you like', 'Open', 0, 'var(--deep)')}${tile('progress', 'Your Progress', 'Where you are strong, and what to work on', 'Open', 0, 'var(--indigo)')}${card.sheet ? tile('notes', 'Cheat Sheet', `Your notes for the ${card.year} card`, 'Open', 0, 'var(--sky)', 'calls') : ''}${tile('card', card.year ? 'My Card' : 'The Practice Card', card.year ? `Your ${card.year} League card` : `${LINES.length} hands made for this app`, 'Open', 0, 'var(--blue)')}</div>`;
}

// ---------- playing a drill ----------
function drill(d, date) {
  const s = store.get(); let st, items;
  if (date) { const all = (s.days[date] ??= {}); st = all[d.id];
    // The racks are dealt from the card, so a drill left half done under a different card starts again.
    if (!st || (!st.done && d.id !== 'calls' && (st.cd || 'practice') !== card.id)) st = all[d.id] = { p: [], lv: st?.lv ?? s.level, cd: card.id }; items = d.make(rng(`${d.id}|${date}`), levelOf(st, date), date); }
  else { if (practice?.id !== d.id || practice.cd !== card.id) practice = { id: d.id, cd: card.id, seed: Math.random(), level: s.level, st: { p: [] } }; st = practice.st; items = d.make(rng(practice.seed), practice.level, null); }
  const name = date ? WIND[levelOf(st, date)].name : WIND[practice.level].name; let t0 = 0, iv;
  const tick = () => { const c = $('#clock'); if (c) c.textContent = fmtTime(Math.floor(((st.ms || 0) + (t0 ? Date.now() - t0 : 0)) / 1000) + 10 * st.p.filter(x => !x).length); };
  const stop = () => { if (t0) { st.ms = (st.ms || 0) + Date.now() - t0; t0 = 0; } if (date) store.save(); };
  const hide = () => { if (document.hidden) stop(); else if (d.timed && $('[data-live]')) { t0 = Date.now(); } };
  document.addEventListener('visibilitychange', hide); cleanup = () => { stop(); clearInterval(iv); document.removeEventListener('visibilitychange', hide); };
  if (d.timed) iv = setInterval(tick, 500);
  const start = () => {
    const i = st.p.length; if (i >= items.length) return finish();
    view.innerHTML = `${back(date ? 'Today' : 'Home')}<div class="pagehead"><h1>${d.title}</h1><span class="timer">${d.timed ? '<span id="clock">0:00</span>' : `${i + 1} of ${items.length}`}</span></div>
      <div class="progress" role="img" aria-label="Round ${i + 1} of ${items.length}">${items.map((_, k) => `<span class="${k < i ? ['no', d.per === 2 ? 'near' : 'ok', 'ok'][st.p[k]] : k === i ? 'cur' : ''}"></span>`).join('')}</div>${i ? '' : `<p class="how">${d.how}</p>`}<div id="round" data-live></div>`;
    document.body.classList.add('playing'); cardBtn.hidden = false;
    const el = $('#round'); if (d.timed) t0 = Date.now(); tick();
    d.view(el, items[i], st, pts => {
      stop(); delete el.dataset.live; st.p.push(pts); if (st.p.length >= items.length) { st.done = 1; if (!date) { const a = (s.prac[d.id] ??= []); a.push([total(st), maxOf(d)]); if (a.length > 200) a.shift(); } } store.save(); tick();
      const n = $('[data-next]', el); if (st.p.length >= items.length) n.textContent = 'See your score';
      n.onclick = () => { window.scrollTo(0, 0); start(); }; const v = $('.verdict', el); v?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  };
  const finish = () => {
    document.body.classList.remove('playing'); cardBtn.hidden = true;
    const sc = total(st), m = maxOf(d); if (sc === m && !st.party) { st.party = 1; store.save(); confetti(); }
    const next = date && DRILLS.find(k => !day(date)[k.id]?.done);
    view.innerHTML = `${back(date ? 'Today' : 'Home')}<div class="card center"><p class="muted">${d.title}, ${name}</p><div class="big">${sc}/${m}</div>${d.timed ? `<p><b>${fmtTime(secs(st))}</b> with penalties</p>` : ''}<p class="muted">${sc === m ? 'A perfect round.' : sc >= m * .7 ? 'Strong play.' : sc >= m * .4 ? 'Getting there.' : 'Tough tiles. It happens.'}</p>
      ${next ? `<button class="btn wide" data-go="${next.id}">Next: ${next.title}</button>` : ''}<button class="btn sun wide" id="more">${date ? 'Practice more of these' : 'Deal another'}</button></div>`;
    $('#more').onclick = () => { practice = null; go(`practice-${d.id}`); };
  };
  start();
}

// ---------- difficulty: one setting, used by the daily drills and by practice ----------
const levelPicker = () => `<div class="card"><p class="lead">Difficulty</p><div class="levels" role="group" aria-label="Difficulty">${WIND.slice(1).map(w => `<button data-l="${w.level}" aria-pressed="${w.level === store.get().level}"><span class="wind">${strengthBar(w.level)}</span>${w.name}</button>`).join('')}</div><p class="muted small">It stays here until you change it. A drill you've already started today keeps its level. Make the Call is the same at every level.</p></div>`;
function bindLevels() {
  $('.levels').onclick = e => { const b = e.target.closest('button'); if (!b) return; store.get().level = +b.dataset.l; store.save(); $('.levels').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
}

// ---------- practice ----------
function practicePage() {
  const s = store.get(); practice = null;
  view.innerHTML = `${back()}<div class="pagehead"><h1>Practice</h1></div>${levelPicker()}
    <div class="tiles gap">${DRILLS.map(d => tile(`practice-${d.id}`, d.title, d.sub, `${s.prac[d.id]?.length || 0} played`, 0, d.color, d.id)).join('')}</div>`;
  bindLevels();
}

// ---------- progress ----------
const TIPS = {
  charleston: 'Before you pass, pick two or three hands you like and keep tiles that serve more than one. Look at pairs first: they are the hardest thing to replace.',
  discard: 'Ask which tile helps none of your two closest hands. Protect pairs, because jokers and calls will not rebuild them.',
  table: 'Count the size of each exposure as well as the tile. A pung and a kong of the same tile usually mean different hands.',
  match: 'Look for the shape first (runs, one number, winds), then count suits, then check the group sizes.',
  calls: 'When a ruling comes up at your table, settle it before the next deal. That is when it sticks.',
};
function progress() {
  const d = today(), dates = Array.from({ length: 14 }, (_, i) => addDays(d, i - 13)), s = store.get();
  const rows = DRILLS.map(k => {
    const pts = dates.map(x => { const st = day(x)[k.id]; return st?.done ? total(st) / maxOf(k) : null; }), got = pts.filter(x => x != null), pr = (s.prac[k.id] || []).slice(-20).map(([a, b]) => a / b), all = got.concat(pr);
    return { k, pts, avg: all.length ? all.reduce((a, b) => a + b, 0) / all.length : null, n: all.length };
  });
  const weak = rows.filter(r => r.n >= 2).sort((a, b) => a.avg - b.avg)[0];
  view.innerHTML = `${back()}<div class="pagehead"><h1>Your Progress</h1></div>
    ${weak ? `<div class="card work"><p>Work on this next</p><h2>${weak.k.title}</h2><p>${TIPS[weak.k.id]}</p><button class="btn sun wide" data-go="practice-${weak.k.id}">Practice it</button></div>` : '<div class="card"><p class="lead">Play a couple of days and this page will show which skill to work on, and how your scores are moving.</p></div>'}
    <h2 class="sect">Last 14 days</h2><div class="card">${rows.map(r => `<div class="pr"><div><b>${r.k.title}</b><span>${r.avg == null ? 'Not played yet' : Math.round(r.avg * 100) + '% average'}</span></div><div class="bars" role="img" aria-label="${r.k.title}, last 14 days">${r.pts.map(p => `<i>${p == null ? '' : `<u style="height:${Math.max(8, p * 100)}%;background:${r.k.color}"></u>`}</i>`).join('')}</div></div>`).join('')}<p class="muted small">Averages include your last 20 practice games.</p></div>`;
}

// ---------- the practice card ----------
const KEYTEXT = '<div class="card key"><p>Different colors mean different suits, in any order. <b>F</b> flower, <b>D</b> dragon, <b>N E W S</b> winds, <b>0</b> Soap. Runs are shown starting at 1. <b>X</b> can be exposed, <b>C</b> is concealed.</p></div>';
const cardLines = () => [...new Set(LINES.map(l => l.sec))].map(x => `<h2 class="sect">${x}</h2><div class="card lines">${LINES.filter(l => l.sec === x).map(l => `<div><div>${lineHtml(l)}<small>${l.note}</small></div><span>${l.x} ${l.pts}</span></div>`).join('')}</div>`).join('');
function cardPage() {
  view.innerHTML = `${back()}<div class="pagehead"><h1>${card.year ? 'My Card' : 'The Practice Card'}</h1></div>${card.year ? `<p class="how">The hands from your ${card.year} League card, for your own use. If one doesn't match your printed card, go by the printed one.</p>` : `<p class="how">These hands were written for this app. They use the same kinds of patterns as a League card, so the habits carry over, but they are not the League's hands.</p>`}${hasCard() ? '' : unlockForm()}${KEYTEXT}${cardLines()}`;
  bindUnlock();
}
// Her own notes travel inside the locked card, so they only show once it's open.
const notesHtml = () => card.sheet.map(x => `<h2 class="sect">${esc(x.h)}</h2><div class="card"><ul class="notes">${x.p.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('');
function notesPage() {
  if (!card.sheet) return go('card');
  view.innerHTML = `${back()}<div class="pagehead"><h1>Cheat Sheet</h1></div><p class="how">Your notes for the ${card.year} card, checked against its hands.</p>${notesHtml()}`;
}
// Pops up over a drill. With a rack in play it opens on the hands those tiles fit best.
function openCard(mine, notes) {
  const hand = $('#round')?.hand; mine &&= !!hand;
  let body = cardLines() + `<h2 class="sect">Reading the card</h2>${KEYTEXT}`;
  if (mine) { const c = counts(hand), top = rank(c, liveFrom(c), near(c, 4)); body = `<p class="how">The hands your tiles fit best, strongest first. Faded tiles are the ones you still need.</p>${headed(top, hand, 6)}`; }
  if (notes) body = notesHtml();
  sheet.innerHTML = `<div class="sh"><h2>${notes ? 'Cheat sheet' : mine ? 'Your best hands' : card.year ? `My ${card.year} card` : 'The practice card'}</h2><button data-close>Close</button></div>${hand || card.sheet ? `<div class="tabs">${hand ? `<button data-m="1" aria-pressed="${!!mine && !notes}">Fits my rack</button>` : ''}<button data-m="" aria-pressed="${!mine && !notes}">Whole card</button>${card.sheet ? `<button data-m="n" aria-pressed="${!!notes}">Cheat sheet</button>` : ''}</div>` : ''}<div class="sbody" tabindex="0">${body}</div>`;
  if (!sheet.open) sheet.showModal();
}
cardBtn.onclick = () => openCard(true);
sheet.onclick = e => { if (e.target === sheet || e.target.closest('[data-close]')) return sheet.close(); const b = e.target.closest('[data-m]'); if (b) openCard(b.dataset.m === '1', b.dataset.m === 'n'); };

// ---------- first visit and options ----------
const nameForm = (v, b) => `<form class="card" id="who"><div class="field"><label for="player">What should we call you?</label><input id="player" value="${esc(v)}" maxlength="24" autocomplete="off"></div><button class="btn wide">${b}</button></form>`;
let draft = '';
function bindName(then) { $('#player').oninput = e => (draft = e.target.value); $('#who').onsubmit = e => { e.preventDefault(); const n = $('#player').value.trim(); if (!n) return $('#player').focus(); store.get().name = n; store.save(); draft = ''; then(); }; }
function welcome() {
  view.innerHTML = `<section class="hero"><div class="greet">Welcome to your table</div><div class="sub">Five mahjong drills, new every day.</div>${SCENE}</section>${nameForm(draft, 'Deal me in')}`; bindName(route);
}
// ---------- her own card, locked with a password ----------
const unlockForm = () => `<form class="card" id="unlock"><div class="field"><label for="cardwords">Have a card password?</label><input id="cardwords" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></div><button class="btn wide">Unlock my card</button><p class="muted small" id="unmsg" role="status">You only need to do this once on this phone.</p></form>`;
function bindUnlock() {
  const f = $('#unlock'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault(); const w = $('#cardwords').value; if (!w.trim()) return $('#cardwords').focus();
    const b = $('button', f); b.disabled = true; $('#unmsg').textContent = 'Checking…';
    try { await unlock(w); toast('Your card is in'); go('card'); }
    catch (x) { b.disabled = false; $('#unmsg').textContent = x.message === 'offline' ? "Couldn't reach the card. Check your connection and try again." : "That password didn't work. Check the spelling of each word."; }
  };
}
const cardChoice = () => hasCard() ? `<div class="card"><p class="lead">Play with</p><div class="levels" id="which" role="group" aria-label="Card"><button data-c="1" aria-pressed="${!!card.year}">My League card</button><button data-c="" aria-pressed="${!card.year}">Practice hands</button></div><button class="btn alt wide" id="forget" style="margin-top:12px">Remove my card from this phone</button></div>` : unlockForm();
function bindCard() {
  bindUnlock(); if (!$('#which')) return;
  $('#which').onclick = e => { const b = e.target.closest('button'); if (b) { choose(!!b.dataset.c); options(); } };
  let sure = 0; $('#forget').onclick = e => { if (!sure) { sure = 1; e.target.textContent = 'Tap again to remove it'; return; } forget(); options(); };
}

// ---------- refresh ----------
const BUILD = 'January 2, 2027'; // change this with every update: it's how anyone can tell which version a phone has
async function refresh(b) {
  b.disabled = true; b.textContent = 'Checking…';
  try {
    // HEAD goes straight to the site. An ordinary request could be answered from this phone's offline copy.
    if (!(await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' })).ok) throw 0;
    // Fetch every file again past the browser's saved copies, then restart. Scores and the card are stored separately and stay.
    const files = [...new Set([location.pathname, ...performance.getEntriesByType('resource').map(x => x.name).filter(u => u.startsWith(location.origin))])];
    const got = await Promise.all(files.map(u => fetch(u, { cache: 'reload' }))); if (!got[0].ok) throw 0;
    await (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {});
    try { sessionStorage.setItem('totw.fresh', '1'); } catch { /* no message, that's all */ }
    location.reload();
  } catch { b.disabled = false; b.textContent = 'Refresh the app'; $('#rfmsg').textContent = "Couldn't connect. Check your signal and try again."; }
}
function options() {
  view.innerHTML = `${back()}<div class="pagehead"><h1>Options</h1></div>${levelPicker()}<div class="gap">${nameForm(store.get().name, 'Save')}</div>
    <h2 class="sect">Your card</h2>${cardChoice()}<h2 class="sect">Put it on your Home Screen</h2><div class="card"><p><b>iPhone:</b> open this page in Safari, tap Share, then Add to Home Screen.</p><p><b>Android:</b> open it in Chrome, tap the menu, then Add to Home screen.</p></div>
    <h2 class="sect">What difficulty changes</h2><div class="card"><p>As you go up, racks start further from a finished hand, fewer throws count as right, wrong answers look more tempting, and passes are graded more strictly. New drills come every day at the level you've picked. Your scores are kept on this phone.</p></div>
    <h2 class="sect">How throws and passes are graded</h2><div class="card"><p>The app looks at every hand on the card you're using and how many tiles you still need. Pairs count as harder, because jokers can't fill them and you can't call for them. It then favors the play that keeps the most good hands alive. Players can disagree with it, and sometimes they'll be right.</p></div>
    <h2 class="sect">Get the latest version</h2><div class="card"><p id="rfmsg" role="status">This version is from ${BUILD}. Refreshing keeps your scores, streak and card.</p><button class="btn wide" id="refresh">Refresh the app</button></div>
    <p class="muted small">Not connected to the National Mah Jongg League.</p>`;
  bindLevels(); bindCard(); $('#refresh').onclick = e => refresh(e.target); bindName(() => toast('Saved'));
}

// ---------- start ----------
$('#brand').onclick = () => go(''); $('#optBtn').onclick = () => go('options');
addEventListener('hashchange', route);
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ practice, draft }));
const boot = d => { practice = d?.practice || null; draft = d?.draft || ''; startCard(() => { if (!document.body.classList.contains('playing')) route(); }); route(); };
hot?.ready ? hot.ready(boot) : boot(hot?.data);

try { if (sessionStorage.getItem('totw.fresh')) { sessionStorage.removeItem('totw.fresh'); toast('You have the latest version'); } } catch { /* fine */ }

// Works without a signal once it has been opened, where it is hosted on its own site.
if ('serviceWorker' in navigator && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
