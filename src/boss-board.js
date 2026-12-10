// The board beside the boss on the boss fights' page: the quickest wins over him at the level in hand, of today, this
// week or all time, as Patch keeps them (main.js `keepTime`). A podium, after oddava's Leaderboards in Small Magic:
// Eclipse (oddava/small-magic, src/boss-ui.js): the first place the largest, then the second and third, then the rest
// to ten, and you in gold, under them after a gap when you are further down. Over it, the one line of how he is beaten
// at that level, and your best there.
//
// Each board is read from Patch when it is first shown, and again when the page is shown after a time was kept.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const timeOf = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
export const WHEN = [['day', 'Today'], ['week', 'This week'], ['all', 'All time']];
const keyOf = (level, when) => `boss-${level}${when === 'all' ? '' : `-${when}`}`;
/** How he is beaten, a line for each level (what the first fights there most often miss). */
const HOW = {
  easy: 'Start here. Dash (Shift) over his slams, then hit him while he recovers.',
  normal: 'Cut his thrown sun out of the air with the Cleave.',
  hard: 'Come through his Supernova: dash away from the hole, then up over the blast.',
};

export const BOARD_CSS = `
  #bosses .side { position: relative; width: min(34vw, 62vh); min-height: var(--h); display: flex; flex-direction: column; color: #f6ead0; text-shadow: 0 .2vh 1vh rgba(8,4,14,.9); }
  #bosses .side .how { font-size: 1.9vh; line-height: 1.4; font-style: italic; color: #f1d9a4; opacity: .9; min-height: 2.8em; }
  #bosses .side .mine { margin-top: .8vh; font-size: 1.7vh; letter-spacing: .2em; text-transform: uppercase; color: #ffe9b8; opacity: .85; min-height: 1.4em; font-variant-numeric: tabular-nums; }
  #bosses .side .when { display: flex; gap: 2.6vh; margin: 2.6vh 0 1.6vh; }
  #lobby #bosses .side button.w { all: unset; cursor: pointer; padding: .4vh .2vh; font-size: 1.6vh; letter-spacing: .28em; text-transform: uppercase; color: #f1d9a4; opacity: .4; border-bottom: .2vh solid transparent; transition: opacity .2s, border-color .2s; }
  #lobby #bosses .side button.w::before { display: none; }
  #lobby #bosses .side button.w:hover { opacity: .75; }
  #lobby #bosses .side button.w.at { opacity: 1; border-bottom-color: #f1d9a4; }
  #bosses .side ol { list-style: none; margin: 0; padding: 0; }
  #bosses .side li { display: grid; grid-template-columns: 2.4em 1.7em 1fr auto; align-items: center; gap: .7em; padding: .32em 0; font-size: 1.9vh; font-variant-numeric: tabular-nums; opacity: 0; animation: bb-in .45s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: calc(var(--i) * 35ms); }
  @keyframes bb-in { from { opacity: 0; translate: 0 .6vh; } to { opacity: 1; translate: 0; } }
  #bosses .side li .pos { text-align: right; opacity: .7; }
  #bosses .side li .face { width: 1.7em; height: 1.7em; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 80%; background: hsl(var(--hue) 35% 30%); color: #f6ead0; box-shadow: 0 0 0 .12vh rgba(241,217,164,.35); }
  #bosses .side li .face img { width: 100%; height: 100%; object-fit: cover; }
  #bosses .side li .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #bosses .side li .val { color: #ffe9b8; }
  #bosses .side li.r1 { font-size: 3.6vh; }
  #bosses .side li.r1 .pos, #bosses .side li.r1 .val { color: #ffd88a; opacity: 1; text-shadow: 0 0 1.6vh rgba(255,190,90,.55), 0 .2vh 1vh rgba(8,4,14,.9); }
  #bosses .side li.r2, #bosses .side li.r3 { font-size: 2.6vh; }
  #bosses .side li.r3 { margin-bottom: .8vh; }
  #bosses .side li.me .nm, #bosses .side li.me .val, #bosses .side li.me .pos { color: #ffd88a; opacity: 1; }
  #bosses .side li.me { background: linear-gradient(90deg, rgba(255,200,110,0), rgba(255,200,110,.14) 20%, rgba(255,200,110,.14) 80%, rgba(255,200,110,0)); }
  #bosses .side li.gap { display: block; text-align: center; letter-spacing: .5em; opacity: .5; padding: .1em 0; }
  #bosses .side .quiet { font-size: 1.8vh; opacity: .7; padding: 1vh 0; }
  #lobby #bosses .side button.sign { all: unset; cursor: pointer; margin-top: 1.6vh; font-size: 1.7vh; color: #ffe9b8; border-bottom: .15vh solid rgba(255,233,184,.5); align-self: flex-start; }
  #lobby #bosses .side button.sign::before { display: none; }`;

/** The board for the boss fights' page. `level()`: the level in hand; `kept(level)`: your best kept on this device. */
export function createBossBoard({ level, kept = () => NaN, hear = () => {} }) {
  const el = document.createElement('div'); el.className = 'side';
  el.innerHTML = `<div class="how"></div><div class="mine"></div><div class="when">${WHEN.map(([id, name]) => `<button class="w" data-w="${id}">${name}</button>`).join('')}</div><div class="list"></div>`;
  let when = 'day', me, reading = null;
  const boards = {};
  const patch = () => window.patch;
  const face = (p) => {
    const name = p?.name ?? p?.handle ?? '?', h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    // (a picture that can't be had leaves the first letter of the name, as one never given does)
    return `<span class="face" style="--hue:${h}" data-l="${esc(name.trim()[0]?.toUpperCase() ?? '?')}">${p?.picture ? `<img src="${esc(p.picture)}" alt="" onerror="this.parentNode.textContent=this.parentNode.dataset.l">` : esc(name.trim()[0]?.toUpperCase() ?? '?')}</span>`;
  };
  const row = (e, i, mine) => `<li class="${e.rank <= 3 ? `r${e.rank}` : ''}${mine ? ' me' : ''}" style="--i:${i}"><span class="pos">${e.rank}</span>${face(e.player)}<span class="nm">${esc(e.player?.name ?? e.player?.handle ?? 'A wizard')}</span><span class="val">${timeOf(e.value)}</span></li>`;
  function read(key) {
    const p = patch();
    if (!p?.leaderboard || boards[key] !== undefined) return;
    boards[key] = null;
    reading ??= p.getPlayer().then((x) => { me = x ?? null; }, () => { me = null; });
    Promise.all([p.leaderboard(key, { limit: 10 }), reading.then(() => (me ? p.leaderboard(key, { around: 'me', limit: 1 }).catch(() => null) : null))])
      .then(([top, mine]) => { boards[key] = { entries: top?.entries ?? [], total: top?.total ?? 0, me: mine?.me ?? null }; }, () => { boards[key] = { failed: true }; })
      .finally(() => draw());
  }
  function draw() {
    const l = level(), key = keyOf(l, when), b = boards[key];
    el.querySelector('.how').textContent = HOW[l] ?? '';
    for (const w of el.querySelectorAll('.w')) w.classList.toggle('at', w.dataset.w === when);
    // (your best here: Patch's, with its place, or else what this device kept)
    const all = boards[keyOf(l, 'all')], mine = all?.me, t = kept(l);
    el.querySelector('.mine').textContent = mine ? `Your best ${timeOf(mine.value)} · #${mine.rank} of ${all.total}` : t > 0 ? `Your best ${timeOf(t)}` : 'Not beaten yet';
    const list = el.querySelector('.list');
    if (!patch()?.leaderboard) { list.innerHTML = '<div class="quiet">The boards are kept when playing on Patch.</div>'; return; }
    if (b === undefined) read(key);
    if (all === undefined) read(keyOf(l, 'all'));
    if (!b) { list.innerHTML = '<div class="quiet">Reading</div>'; return; }
    if (b.failed) { list.innerHTML = '<div class="quiet">The board could not be read.</div>'; return; }
    if (!b.entries.length) { list.innerHTML = `<div class="quiet">${when === 'day' ? 'Nobody has beaten him today. Be the first.' : 'Nobody is on it yet. Be the first.'}</div>`; return; }
    const myId = b.me?.player?.id ?? me?.id ?? null, inTop = b.entries.some((e) => e.player?.id === myId);
    list.innerHTML = `<ol>${b.entries.map((e, i) => row(e, i, e.player?.id === myId)).join('')}${b.me && !inTop ? `<li class="gap" style="--i:10">&middot; &middot; &middot;</li>${row(b.me, 11, true)}` : ''}</ol>${me ? '' : '<button class="sign">Sign in to be on the board</button>'}`;
  }
  el.addEventListener('click', (e) => {
    const w = e.target.closest?.('.w'); if (w) { e.stopPropagation(); if (w.dataset.w !== when) { when = w.dataset.w; hear('move'); draw(); } return; }
    if (e.target.closest?.('.sign')) { e.stopPropagation(); hear('choose'); patch()?.getPlayer({ signIn: true }).then((x) => { me = x ?? null; reading = Promise.resolve(); for (const k of Object.keys(boards)) delete boards[k]; draw(); }, () => {}); }
  });
  return {
    el,
    draw,
    /** Today, this week, all time: one along (-1 or 1). */
    step(by) { const i = WHEN.findIndex(([id]) => id === when); when = WHEN[(i + by + WHEN.length) % WHEN.length][0]; hear('move'); draw(); },
    /** Read again when next shown (a time was kept). */
    stale() { for (const k of Object.keys(boards)) delete boards[k]; reading = null; },
  };
}
