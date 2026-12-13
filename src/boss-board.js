// The board beside the boss on the boss fights' page: the quickest wins over him at the level in hand, of today, this
// week or all time, as Patch keeps them (main.js `keepTime`). A podium, after oddava's Leaderboards in Small Magic:
// Eclipse (oddava/small-magic, src/boss-ui.js): the first place the largest, then the second and third, then the rest
// to ten, and you in gold, under them after a gap when you are further down. Over it, your best there and your place.
//
// Each board is read from Patch when it is first shown, and again when the page is shown after a time was kept.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** A boss fight's time: seconds under a minute (20.3s), else minutes (1:04.2). */
export const timeOf = (t) => (t < 60 ? `${t.toFixed(1)}s` : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`);
export const WHEN = [['day', 'Today'], ['week', 'This week'], ['all', 'All time']];
/**
 * A boss's board on Patch, at a level, of a time (`all`, `week` or `day`). The sun's (Hyperion's) are the first ones
 * kept, `boss-<level>`; every boss after him has his own, `boss-<id>-<level>`: a new boss's wins are posted there.
 */
export const boardKey = (boss, level, when = 'all') => `boss-${boss && boss !== 'sun' ? `${boss}-` : ''}${level}${when === 'all' ? '' : `-${when}`}`;

export const BOARD_CSS = `
  #bosses .side { position: relative; width: min(34vw, 62vh); min-height: var(--h); display: flex; flex-direction: column; color: #f6ead0; text-shadow: 0 .2vh 1vh rgba(8,4,14,.9); }
  #bosses .side .mine { font-size: 1.7vh; letter-spacing: .2em; text-transform: uppercase; color: #ffe9b8; opacity: .85; min-height: 1.4em; font-variant-numeric: tabular-nums; }
  #bosses .side .when { display: flex; gap: 2.6vh; margin: 2.6vh 0 1.6vh; }
  #lobby #bosses .side button.w { all: unset; cursor: pointer; padding: .4vh .2vh; font-size: 1.6vh; letter-spacing: .28em; text-transform: uppercase; color: #f1d9a4; opacity: .4; border-bottom: .2vh solid transparent; transition: opacity .2s, border-color .2s; }
  #lobby #bosses .side button.w::before { display: none; }
  #lobby #bosses .side button.w:hover { opacity: .75; }
  #lobby #bosses .side button.w.at { opacity: 1; border-bottom-color: #f1d9a4; }
  #bosses .side ol { list-style: none; margin: 0; padding: 0; }
  /* (one set of columns for every row, so all start at the same edge: the first three only larger in name and time, and
     their places struck as gold, silver and bronze seals) */
  #bosses .side li { display: grid; grid-template-columns: 4.4vh 5.8vh 1fr auto; align-items: center; gap: 1.4vh; padding: .25vh 0; font-size: 1.9vh; font-variant-numeric: tabular-nums; opacity: 0; animation: bb-in .45s cubic-bezier(.2,.7,.2,1) forwards; animation-delay: calc(var(--i) * 35ms); }
  @keyframes bb-in { from { opacity: 0; translate: 0 .6vh; } to { opacity: 1; translate: 0; } }
  #bosses .side li .pos { justify-self: center; text-align: center; opacity: .7; }
  #bosses .side li .face { justify-self: center; width: 4.2vh; height: 4.2vh; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 1.9vh; background: hsl(var(--hue) 35% 30%); color: #f6ead0; box-shadow: 0 0 0 .12vh rgba(241,217,164,.35); }
  #bosses .side li .face img { width: 100%; height: 100%; object-fit: cover; }
  #bosses .side li .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #bosses .side li .val { color: #ffe9b8; }
  #bosses .side li.r1 .nm, #bosses .side li.r1 .val { font-size: 3.2vh; }
  #bosses .side li.r2 .nm, #bosses .side li.r2 .val, #bosses .side li.r3 .nm, #bosses .side li.r3 .val { font-size: 2.5vh; }
  #bosses .side li.r1 .face, #bosses .side li.r2 .face, #bosses .side li.r3 .face { width: 5.6vh; height: 5.6vh; font-size: 2.6vh; }
  #bosses .side li.r1 .val { color: #ffd88a; text-shadow: 0 0 1.6vh rgba(255,190,90,.5), 0 .2vh 1vh rgba(8,4,14,.9); }
  #bosses .side li.r1 .pos, #bosses .side li.r2 .pos, #bosses .side li.r3 .pos { display: grid; place-items: center; width: 3.6vh; height: 3.6vh; transform: rotate(45deg); border-radius: .5vh; opacity: 1; color: #1a1206; font-weight: 700; font-size: 1.8vh; text-shadow: none; box-shadow: 0 0 0 .25vh rgba(10,7,22,.85), 0 .3vh 1vh rgba(0,0,0,.5); }
  #bosses .side li .pos b { display: block; font-weight: inherit; transform: rotate(-45deg); }
  #bosses .side li.r1 .pos { background: radial-gradient(circle at 35% 30%, #fff6cf, #f3d58c 40%, #b8862f); box-shadow: 0 0 0 .25vh rgba(10,7,22,.85), 0 0 2.2vh rgba(243,213,140,.6); }
  #bosses .side li.r2 .pos { background: radial-gradient(circle at 35% 30%, #ffffff, #cfd6de 45%, #7d8794); }
  #bosses .side li.r3 .pos { background: radial-gradient(circle at 35% 30%, #ffe0c2, #d69a64 45%, #7c4a22); }
  #bosses .side li.r3 { margin-bottom: .8vh; }
  #bosses .side li.me .nm, #bosses .side li.me .val, #bosses .side li.me .pos { color: #ffd88a; opacity: 1; }
  #bosses .side li.me.r1 .pos, #bosses .side li.me.r2 .pos, #bosses .side li.me.r3 .pos { color: #1a1206; }
  #bosses .side li.me { background: linear-gradient(90deg, rgba(255,200,110,0), rgba(255,200,110,.14) 20%, rgba(255,200,110,.14) 80%, rgba(255,200,110,0)); }
  #bosses .side li.gap { display: block; text-align: left; padding: 0 0 0 1.5vh; letter-spacing: .3em; opacity: .5; }
  #bosses .side .quiet { font-size: 1.8vh; opacity: .7; padding: 1vh 0; }
  #lobby #bosses .side button.sign { all: unset; cursor: pointer; margin-top: 1.6vh; font-size: 1.7vh; color: #ffe9b8; border-bottom: .15vh solid rgba(255,233,184,.5); align-self: flex-start; }
  #lobby #bosses .side button.sign::before { display: none; }
  #bosses .side.sealed .mine, #bosses .side.sealed .when { visibility: hidden; }`;

/**
 * The board for the boss fights' page. `boss()`: the boss in hand ({ id, sealed }); `level()`: the level in hand;
 * `kept(level, id)`: your best kept on this device.
 * The duels' page lays its boards the same way (duel-select.js): its own `whens` (the boards along the top, [id, name]),
 * `key(when)` (the board's key on Patch), `value(v)` (a value as it is written), `mine(when, me, total)` (the line
 * over the board, of your place on it) and `none(when)` (what an empty board says).
 */
export function createBossBoard({ boss = () => ({ id: 'sun' }), level = () => null, title = () => '', kept = () => NaN, hear = () => {}, whens = WHEN, key = null, value = timeOf, mine: mineSaid = null, none = null }) {
  const el = document.createElement('div'); el.className = 'side';
  el.innerHTML = `<div class="ttl"></div><div class="mine"></div><div class="when">${whens.map(([id, name]) => `<button class="w" data-w="${id}">${name}</button>`).join('')}</div><div class="list"></div>`;
  let when = whens[0][0], me, reading = null;
  const boards = {};
  const patch = () => window.patch;
  const face = (p) => {
    const name = p?.name ?? p?.handle ?? '?', h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    // (a picture that can't be had leaves the first letter of the name, as one never given does)
    return `<span class="face" style="--hue:${h}" data-l="${esc(name.trim()[0]?.toUpperCase() ?? '?')}">${p?.picture ? `<img src="${esc(p.picture)}" alt="" onerror="this.parentNode.textContent=this.parentNode.dataset.l">` : esc(name.trim()[0]?.toUpperCase() ?? '?')}</span>`;
  };
  const row = (e, i, mine) => `<li class="${e.rank <= 3 ? `r${e.rank}` : ''}${mine ? ' me' : ''}" style="--i:${i}"><span class="pos">${e.rank <= 3 ? `<b>${e.rank}</b>` : e.rank}</span>${face(e.player)}<span class="nm">${esc(e.player?.name ?? e.player?.handle ?? 'A wizard')}</span><span class="val">${value(e.value)}</span></li>`;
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
    const who = boss() ?? {}, list = el.querySelector('.list');
    el.classList.toggle('sealed', Boolean(who.sealed));
    el.querySelector('.ttl').textContent = who.sealed ? '' : title();
    // (one to come: no board yet)
    if (who.sealed) { list.innerHTML = ''; return; }
    const l = level(), keyOf = key ? (lv, w) => key(w) : (lv, w) => boardKey(who.id, lv, w), at = keyOf(l, when), b = boards[at];
    for (const w of el.querySelectorAll('.w')) w.classList.toggle('at', w.dataset.w === when);
    // (your best here: Patch's, with its place, or else what this device kept)
    const all = boards[mineSaid ? at : keyOf(l, 'all')], mine = all?.me, t = kept(l, who.id);
    el.querySelector('.mine').textContent = mineSaid ? mineSaid(when, mine, all?.total) : mine ? `Your best ${timeOf(mine.value)} · #${mine.rank} of ${all.total}` : t > 0 ? `Your best ${timeOf(t)}` : 'Not beaten yet';
    if (!patch()?.leaderboard) { list.innerHTML = '<div class="quiet">The boards are kept when playing on Patch.</div>'; return; }
    if (b === undefined) read(at);
    if (!mineSaid && all === undefined) read(keyOf(l, 'all'));
    if (!b) { list.innerHTML = '<div class="quiet">Reading</div>'; return; }
    // (not read: nothing shown, as an empty board, rather than an error)
    if (b.failed) { list.innerHTML = ''; return; }
    if (!b.entries.length) { list.innerHTML = `<div class="quiet">${none ? none(when) : when === 'day' ? 'Nobody has beaten him today. Be the first.' : 'Nobody is on it yet. Be the first.'}</div>`; return; }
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
    step(by) { const i = whens.findIndex(([id]) => id === when); when = whens[(i + by + whens.length) % whens.length][0]; hear('move'); draw(); },
    /** Read again when next shown (a time was kept). */
    stale() { for (const k of Object.keys(boards)) delete boards[k]; reading = null; },
  };
}
