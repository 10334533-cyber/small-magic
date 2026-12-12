// The duels' page of the title: for duels against other players what the boss fights' page (boss-select.js) is for the
// bosses. A page of the title's menu that draws itself (menu.js `own`): the menu hands it the keys, a pad's the same.
// On it, under the page's name, your rating and the rank it has reached; the ways into a duel, Quick match first and
// largest, then Play a friend and Practise; and under them the duels' boards, laid as a boss's are (boss-board.js):
// Ranked, this week's wins and all time's.
// Left and right move along the ways and Enter (or a click) takes one; Tab, or Q and E, the board; Esc goes back.
import { createBossBoard, BOARD_CSS } from './boss-board.js';
import { BACK_BUTTON, BACK_CSS } from './back-button.js';
import { RANKS } from './badges.js';

const n = (v) => Math.round(v ?? 0).toLocaleString('en');
/** The duels' boards on Patch: [key, name]. */
const BOARDS = [['rating', 'Ranked'], ['wins-week', 'Wins this week'], ['wins', 'Wins']];
/** The ways into a duel: [what the title's menu does for it, its name]. */
const WAYS = [['quick', 'Quick match'], ['friend', 'Play a friend'], ['practise', 'Practise']];

const CSS = `
  #duels { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity .5s ease; --h: 41vh; }
  #duels::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 46%, rgba(10,7,22,.5), rgba(10,7,22,.86) 78%); }
  #duels.on { opacity: 1; pointer-events: auto; }
  #duels .side { width: min(46vw, 80vh); min-height: 80vh; padding-top: 11vh; box-sizing: border-box; }
  #duels .side .ttl:empty { display: none; }
  #duels .head { margin: 0 0 2.2vh; font-size: 2vh; letter-spacing: .42em; text-transform: uppercase; color: #f1d9a4; opacity: .8; }
  #duels .name b { display: block; font-weight: 400; font-size: 6vh; line-height: 1.05; color: #fff3d6; font-variant-numeric: tabular-nums; }
  #duels .name i { display: block; margin: .5vh 0 0 .2vh; font-size: 2vh; color: #e9c987; min-height: 1.2em; }
  #duels .go-row { display: flex; align-items: center; gap: 3.4vh; margin: 2.2vh 0 2.6vh; }
  #lobby #duels button.way { all: unset; cursor: pointer; padding: .5vh .3vh; font-size: 1.9vh; letter-spacing: .32em; text-indent: .32em; text-transform: uppercase; white-space: nowrap; color: #f1d9a4; opacity: .5; border-bottom: .2vh solid transparent; transition: opacity .2s, border-color .2s, transform .15s ease, box-shadow .2s ease, filter .2s ease; }
  #lobby #duels button.way::before { display: none; }
  #lobby #duels button.way:hover { opacity: .85; }
  #lobby #duels button.way.at { opacity: 1; border-bottom-color: #f1d9a4; }
  /* (Quick match: the boss fights' Fight, in gold) */
  #lobby #duels button.way.big { position: relative; opacity: 1; padding: 1.5vh 4.4vh; border: 1px solid #fff0c4; border-radius: 99px; font-size: 2.3vh; font-weight: 600; color: #2a1606; background: linear-gradient(180deg, #ffe7a8, #e9b65a 55%, #c98a2e); box-shadow: 0 0 2.4vh rgba(255,196,92,.55), 0 .5vh 1.4vh rgba(10,7,22,.6), inset 0 .2vh 0 rgba(255,255,255,.6); text-shadow: 0 1px 0 rgba(255,240,200,.5); }
  #lobby #duels button.way.big.at { animation: ds-go 2.4s ease-in-out infinite; }
  #lobby #duels button.way.big:hover { transform: scale(1.05); filter: brightness(1.08); }
  #lobby #duels button.way.big:active { transform: scale(.97); }
  @keyframes ds-go { 50% { box-shadow: 0 0 3.6vh rgba(255,196,92,.85), 0 .5vh 1.4vh rgba(10,7,22,.6), inset 0 .2vh 0 rgba(255,255,255,.6); } }
  #lobby #duels button.way[disabled] { opacity: .22; cursor: default; animation: none; filter: grayscale(.7); }
  #lobby #duels button.way.big[disabled] { box-shadow: none; }
  #duels .note { margin: -1vh 0 2.2vh; font-size: 1.7vh; font-style: italic; color: #f6ead0; opacity: .6; }
`;

/**
 * `root`: the title's menu. `play(way)`: a way into a duel is taken ('quick', 'friend', 'practise'), as the title's
 * menu takes it. `online()`: whether duels against other players can be played here. `back()`: it is left.
 * `hear(what)`: 'move', 'back'.
 */
export function createDuelSelect({ root, play, back, online = () => true, hear = () => {} }) {
  const el = document.createElement('div'); el.id = 'duels';
  el.innerHTML = `<style>${CSS}${BOARD_CSS.replaceAll('#bosses', '#duels')}${BACK_CSS}</style>${BACK_BUTTON}`;
  root.appendChild(el);
  let shown = false, at = 0, me, stats = null, reading = null;
  const mine = (when, m, total) => {
    const of = m ? ` · #${m.rank}${total ? ` of ${n(total)}` : ''}` : '';
    if (when === 'rating') return m ? `Your place #${m.rank}${total ? ` of ${n(total)}` : ''}` : 'Not ranked yet';
    if (when === 'wins-week') return m ? `Your wins this week ${n(m.value)}${of}` : 'No wins this week';
    return m ? `Your wins ${n(m.value)}${of}` : 'No wins yet';
  };
  const board = createBossBoard({ boss: () => ({ id: 'duel' }), whens: BOARDS, key: (w) => w, value: n, mine, hear, none: (w) => (w === 'wins-week' ? 'Nobody has won this week. Be the first.' : 'Nobody is on it yet. Be the first.') });
  el.appendChild(board.el);
  const top = document.createElement('div');
  top.innerHTML = `<div class="head">Duels</div><div class="name"><b></b><i></i></div><div class="go-row">${WAYS.map(([id, name], i) => `<button class="way${i === 0 ? ' big' : ''}" data-way="${id}">${name}</button>`).join('')}</div><div class="note" hidden>Duels against other players are played on Patch</div>`;
  board.el.prepend(...top.children);
  const ways = [...el.querySelectorAll('.way')];
  const off = (i) => WAYS[i][0] !== 'practise' && !online();

  // (your rating, and the rank it has reached: read when the page is first shown, and again once a match is kept)
  function readMe() {
    const p = window.patch;
    if (!p?.getPlayer) { me = null; return Promise.resolve(); }
    return p.getPlayer().then((x) => { me = x ?? null; return me ? p.stats().catch(() => ({})) : null; }, () => { me = null; }).then((s) => { stats = s ?? null; });
  }
  function drawName() {
    const nm = el.querySelector('.name'), r = stats?.rating;
    const rank = r == null ? null : RANKS.filter(([from]) => r >= from).pop();
    nm.querySelector('b').textContent = r != null ? n(r) : 'Unranked';
    nm.querySelector('i').textContent = r != null ? `Rating · ${rank[2]}` : me === null && window.patch ? 'Sign in to play ranked' : '';
  }
  function mark() {
    for (const [i, b] of ways.entries()) { b.classList.toggle('at', i === at); b.disabled = off(i); }
    el.querySelector('.note').hidden = online();
  }
  const go = (to) => { to = Math.min(ways.length - 1, Math.max(0, to)); if (to === at) return; at = to; mark(); hear('move'); };
  const take = (i = at) => { if (off(i)) return; play(WAYS[i][0]); };

  el.addEventListener('click', (e) => {
    if (e.target.closest?.('.back-btn')) { e.stopPropagation(); hear('back'); back(); return; }
    const w = e.target.closest?.('.way'); if (w) { e.stopPropagation(); at = ways.indexOf(w); mark(); take(); }
  });
  el.addEventListener('pointerover', (e) => { const w = e.target.closest?.('.way'); if (w && !w.disabled && ways.indexOf(w) !== at) { at = ways.indexOf(w); mark(); } });

  return {
    el,
    get shown() { return shown; },
    show() {
      if (shown) return; shown = true; at = off(0) ? 2 : 0; mark(); drawName(); board.draw();
      reading ??= readMe(); reading.then(() => { if (shown) drawName(); });
      void el.offsetWidth; el.classList.add('on');
    },
    hide() { if (!shown) return; shown = false; el.classList.remove('on'); },
    /** A match was kept: your rating and the boards are read again when next shown. */
    stale() { reading = null; board.stale(); },
    /** A key (or a pad's, as one): true if it was taken. */
    key(e) {
      if (!shown) return false;
      const c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') go(at - 1);
      else if (c === 'ArrowRight' || c === 'KeyD') go(at + 1);
      else if (c === 'Tab' || c === 'KeyE' || c === 'ArrowDown' || c === 'KeyS') { e.preventDefault?.(); board.step(e.shiftKey ? -1 : 1); }
      else if (c === 'KeyQ' || c === 'ArrowUp' || c === 'KeyW') board.step(-1);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) take(); }
      else if (c === 'Escape' || c === 'Backspace') { if (!e.repeat) { hear('back'); back(); } }
      else return false;
      return true;
    },
  };
}
