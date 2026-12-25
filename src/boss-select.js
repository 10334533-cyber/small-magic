// The boss fights' page of the title: a row of tall painted cards in the middle of the view, one for each boss, and
// sealed ones for those not in the game yet. It is a page of the title's menu that draws itself (menu.js `own`): the
// menu hands it the keys, and a pad's are the same keys.
//
// A boss's card is one painted picture, frame and all (public/ui). The one chosen is brought alive over it:
//   - what is molten in the picture (his seams, his sun) is found from the picture itself, and beats;
//   - his sun flickers, and throws its light over the card;
//   - embers rise through it;
//   - the card leans to the mouse, and a light runs over its gold as it leans.
// Left and right move along the row; Enter (or a click) fights the one chosen; Esc (or a click on Back) goes back. Under the row is how hard
// the fight is to be (`levels`): up and down, or a click, choose it, and the card's best time is that level's.
//
// With the board (`board`): on the left every boss's card, two by two (four fit; more and the cards scroll), the
// chosen one lit and the rest dimmed; on the right the chosen one's name, the levels, Fight, and his board at that
// level, as oddava's Leaderboards in Small Magic: Eclipse lay theirs. The arrows move about the cards, Q and E choose
// the level, Tab the board's time (today, this week, all time); Enter, or a click on the chosen card, fights.
import { createBossBoard, BOARD_CSS } from './boss-board.js';
import { BACK_BUTTON, BACK_CSS } from './back-button.js';
import { glyph } from './pads.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const CSS = `
  #lobby.own .col { opacity: 0; pointer-events: none; }
  #lobby .col { transition: opacity .45s ease; }
  #bosses { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0; pointer-events: none; transition: opacity .5s ease; --h: min(66vh, 37vw); }
  #bosses::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 46%, rgba(10,7,22,.5), rgba(10,7,22,.86) 78%); }
  #bosses.on { opacity: 1; pointer-events: auto; }
  #bosses .head { position: relative; margin-bottom: 3.2vh; font-size: 2vh; letter-spacing: .42em; text-indent: .42em; text-transform: uppercase; color: #f1d9a4; opacity: .8; text-shadow: 0 .2vh 1.2vh rgba(10,7,22,.9); }
  #bosses .row { position: relative; display: flex; align-items: center; justify-content: center; gap: calc(var(--h) * -.06); }
  #lobby #bosses button.card { all: unset; position: relative; flex: none; height: var(--h); aspect-ratio: 2 / 3; cursor: pointer; opacity: 1; padding: 0; transform: scale(.8); filter: brightness(.5) saturate(.75); transition: transform .32s cubic-bezier(.2,.7,.2,1), filter .32s ease; perspective: calc(var(--h) * 2.2); }
  #lobby #bosses button.card::before { display: none; }
  #lobby #bosses button.card.at { transform: scale(1); filter: none; z-index: 2; }
  #lobby #bosses button.card.sealed.at { filter: brightness(.82); }
  #bosses .tilt { position: absolute; inset: 0; transform-style: preserve-3d; will-change: transform; }
  #bosses .tilt > * { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  #bosses img.art { object-fit: contain; filter: drop-shadow(0 calc(var(--h) * .02) calc(var(--h) * .04) rgba(4,2,10,.75)); }
  #bosses canvas.hot { mix-blend-mode: screen; opacity: 0; }
  #bosses .at canvas.hot { animation: boss-beat 2.9s ease-in-out infinite; }
  @keyframes boss-beat { 0%, 100% { opacity: .12; } 42% { opacity: .62; } 60% { opacity: .34; } }
  #bosses .sun { inset: auto; width: 10%; height: auto; aspect-ratio: 1; border-radius: 50%; transform: translate(-50%, -50%); background: radial-gradient(circle, rgba(255,236,170,.85) 0, rgba(255,170,60,.42) 28%, rgba(255,120,20,.12) 52%, rgba(255,120,20,0) 70%); mix-blend-mode: screen; opacity: 0; }
  #bosses .at .sun { animation: boss-sun-a 1.7s ease-in-out infinite, boss-sun-b .53s steps(5) infinite; }
  @keyframes boss-sun-a { 0%, 100% { opacity: .5; } 50% { opacity: .95; } }
  @keyframes boss-sun-b { 0%, 100% { scale: 1; } 30% { scale: 1.07; } 60% { scale: .95; } 80% { scale: 1.03; } }
  #bosses .red .sun { background: radial-gradient(circle, rgba(255,170,150,.5) 0, rgba(235,40,30,.34) 28%, rgba(200,16,20,.12) 52%, rgba(200,16,20,0) 70%); }
  #bosses .red.at .sun { animation: boss-sun-a 3.6s ease-in-out infinite; }
  #bosses .tilt > .fresh { inset: auto; left: -1.5%; top: 14.5%; width: auto; height: auto; padding: .42em .9em .42em 1.2em; font-size: calc(var(--h) * .027); letter-spacing: .3em; text-transform: uppercase; color: #fff1d8; background: linear-gradient(#ef3a2c, #8c0c12); border: calc(var(--h) * .0026) solid #f3d08a; border-radius: .5em; box-shadow: 0 0 calc(var(--h) * .03) rgba(255,50,30,.75), 0 calc(var(--h) * .006) calc(var(--h) * .014) rgba(6,2,10,.8); text-shadow: 0 .1em .25em rgba(60,0,0,.9); transform: translateZ(2px) rotate(-9deg); animation: boss-fresh 2.4s ease-in-out infinite; }
  @keyframes boss-fresh { 50% { box-shadow: 0 0 calc(var(--h) * .055) rgba(255,70,40,.95), 0 calc(var(--h) * .006) calc(var(--h) * .014) rgba(6,2,10,.8); } }
  #bosses canvas.embers { opacity: 0; transition: opacity .4s; }
  #bosses .at canvas.embers { opacity: 1; }
  #bosses .shine { background: linear-gradient(115deg, rgba(255,255,255,0) 38%, rgba(255,244,214,.34) 48%, rgba(255,255,255,0) 58%); background-size: 260% 260%; background-position: var(--sx, 50%) var(--sy, 50%); mix-blend-mode: screen; opacity: 0; transition: opacity .3s; -webkit-mask: var(--art) center / contain no-repeat; mask: var(--art) center / contain no-repeat; }
  #bosses .at .shine { opacity: 1; }
  #bosses .plate { inset: auto; left: 0; right: 0; width: auto; height: auto; text-align: center; transform: translateZ(1px); }
  #bosses .plate b { display: block; font-weight: 400; font-size: calc(var(--h) * .036); letter-spacing: .12em; text-indent: .12em; color: #f6e3b4; text-shadow: 0 .15vh .5vh rgba(8,4,14,.95), 0 0 1.4vh rgba(8,4,14,.8); white-space: nowrap; }
  #bosses .plate small { display: block; margin-left: 0; margin-top: calc(var(--h) * .008); font-size: calc(var(--h) * .021); font-style: italic; letter-spacing: .2em; text-indent: .2em; color: #d9c08a; opacity: .85; text-transform: uppercase; }
  #bosses .sealed .plate small { font-style: normal; font-size: calc(var(--h) * .02); opacity: .7; }
  #bosses .best { inset: auto; left: 0; right: 0; top: 80.6%; width: auto; height: auto; text-align: center; font-size: calc(var(--h) * .023); letter-spacing: .24em; text-indent: .24em; text-transform: uppercase; color: #ffe9b8; font-variant-numeric: tabular-nums; transform: translateZ(1px); text-shadow: 0 0 calc(var(--h) * .008) #08040e, 0 0 calc(var(--h) * .016) #08040e, 0 0 calc(var(--h) * .03) #08040e; }
  #bosses .q { display: flex; align-items: center; justify-content: center; padding-bottom: 14%; box-sizing: border-box; font-size: calc(var(--h) * .2); color: #e9c987; opacity: .82; text-shadow: 0 0 calc(var(--h) * .03) rgba(255,190,90,.45), 0 .2vh .6vh rgba(6,3,14,.9); }
  #bosses .levels { position: relative; display: flex; gap: 3.6vh; margin-top: 2.8vh; }
  #lobby #bosses button.lv { all: unset; cursor: pointer; padding: .5vh .3vh; font-size: 1.9vh; letter-spacing: .32em; text-indent: .32em; text-transform: uppercase; color: #f1d9a4; opacity: .4; border-bottom: .2vh solid transparent; text-shadow: 0 .2vh 1.2vh rgba(10,7,22,.9); transition: opacity .2s, border-color .2s; }
  #lobby #bosses button.lv::before { display: none; }
  #lobby #bosses button.lv:hover { opacity: .75; }
  #lobby #bosses button.lv.at { opacity: 1; border-bottom-color: #f1d9a4; }
  #lobby #bosses button.back { all: unset; position: absolute; left: 9.7vh; top: 7.4vh; cursor: pointer; padding: .8vh 1vh .8vh 0; font-size: 1.9vh; letter-spacing: .32em; text-transform: uppercase; color: #f1d9a4; opacity: .6; text-shadow: 0 .2vh 1.2vh rgba(10,7,22,.9); transition: opacity .2s; }
  #lobby #bosses button.back::before { display: none; }
  #lobby #bosses button.back:hover { opacity: 1; }
  #lobby #bosses button.back i { display: inline-block; margin-right: 1.5vh; width: .9vh; height: .9vh; border-left: .2vh solid currentColor; border-bottom: .2vh solid currentColor; transform: rotate(45deg); vertical-align: .15vh; }
  #lobby.own .foot { z-index: 3; opacity: .6; }
  #bosses .card.no .tilt { animation: boss-no .34s; }
  @keyframes boss-no { 0%, 100% { translate: 0; } 25% { translate: calc(var(--h) * -.012); } 55% { translate: calc(var(--h) * .012); } 80% { translate: calc(var(--h) * -.005); } }
  #bosses .card.go { transform: scale(1.12); transition: transform .7s cubic-bezier(.3,.1,.2,1); }
  #bosses .flare { position: fixed; inset: 0; pointer-events: none; opacity: 0; background: radial-gradient(circle at 50% 42%, #fff8e0 0, #ffd27a 34%, #ff9a2c 70%, #ffb648 100%); transition: opacity .62s ease-in; z-index: 9; }
  #bosses.red .flare { background: radial-gradient(circle at 50% 42%, #ffe1d6 0, #f0322a 26%, #7a0a10 60%, #120003 100%); }
  #bosses.going .flare { opacity: 1; }
  #bosses.boarded .row { gap: 6vw; align-items: flex-start; }
  #bosses.boarded .best { display: none; }
  #bosses.boarded .levels { margin: 0 0 2.2vh; gap: 3.2vh; }
  #bosses.boarded .side .head { margin: 0 0 2.4vh; text-indent: 0; text-align: left; }
  /* (every boss's card, two by two: four fit, and more scroll; the chosen one lit) */
  #bosses.boarded { --h: 41vh; }
  #bosses.boarded .row { align-items: flex-start; gap: 4vw; }
  #bosses .grid { display: grid; grid-template-columns: repeat(2, auto); gap: 2vh 2.4vh; max-height: calc(var(--h) * 2 + 2vh + 10vh); overflow-y: auto; scrollbar-width: none; padding: 7vh 2.6vh 3vh; box-sizing: border-box; }
  #bosses .grid::-webkit-scrollbar { display: none; }
  #lobby #bosses .grid button.card { transform: scale(.94); filter: brightness(.45) saturate(.7); }
  #lobby #bosses .grid button.card:hover { filter: brightness(.7) saturate(.85); }
  #lobby #bosses .grid button.card.at { transform: scale(1); filter: none; }
  #lobby #bosses .grid button.card.sealed.at { filter: brightness(.9); }
  /* (on the right: his name and epithet, the levels and Fight, over his board) */
  #bosses .side .head { margin: 0 0 2.2vh; text-indent: 0; text-align: left; }
  #bosses .side .name b { display: block; font-weight: 400; font-size: 6vh; line-height: 1.05; color: #fff3d6; }
  #bosses .side .name i { display: block; margin: .5vh 0 0 .2vh; font-size: 2vh; color: #e9c987; min-height: 1.2em; }
  #bosses.sealed-at .side .name b { font-style: italic; color: #e9d3a0; }
  #bosses .side .go-row { display: flex; align-items: center; gap: 4vh; margin: 1.8vh 0 2.2vh; }
  #bosses .side .go-row .levels { margin: 0; gap: 3vh; }
  #lobby #bosses .side button.fight { all: unset; cursor: pointer; position: relative; padding: 1.5vh 5.4vh; border-radius: 99px; font-size: 2.5vh; font-weight: 600; letter-spacing: .32em; text-indent: .32em; text-transform: uppercase; color: #2a1606; background: linear-gradient(180deg, #ffe7a8, #e9b65a 55%, #c98a2e); border: 1px solid #fff0c4; box-shadow: 0 0 2.4vh rgba(255,196,92,.55), 0 .5vh 1.4vh rgba(10,7,22,.6), inset 0 .2vh 0 rgba(255,255,255,.6); text-shadow: 0 1px 0 rgba(255,240,200,.5); transition: transform .15s ease, box-shadow .2s ease, filter .2s ease; animation: bs-fight 2.4s ease-in-out infinite; }
  #lobby #bosses .side button.fight::before { display: none; }
  #lobby #bosses .side button.fight:hover { transform: scale(1.05); filter: brightness(1.08); box-shadow: 0 0 3.6vh rgba(255,200,100,.8), 0 .5vh 1.4vh rgba(10,7,22,.6), inset 0 .2vh 0 rgba(255,255,255,.6); }
  #lobby #bosses .side button.fight:active { transform: scale(.97); }
  #lobby #bosses .side button.fight[disabled] { opacity: .3; cursor: default; animation: none; box-shadow: none; filter: grayscale(.6); }
  @keyframes bs-fight { 50% { box-shadow: 0 0 3.4vh rgba(255,196,92,.8), 0 .5vh 1.4vh rgba(10,7,22,.6), inset 0 .2vh 0 rgba(255,255,255,.6); } }
  #bosses.sealed-at .side .go-row { visibility: hidden; }
  #bosses.boarded .row { height: 94vh; margin-top: -2vh; }
  #bosses.boarded .side { min-height: 80vh; padding-top: 1vh; }
  #bosses .side .ttl:empty { display: none; }`;

// Both actions use the difficulty directly above them. Leave the solo-only
// layout alone when the host cannot create a private room.
const PARTY_CSS = `
  #lobby #bosses.boarded .side .go-row { display:grid; grid-template-columns:2fr 3fr; gap:1.4vh; margin:1vh 0 2vh; }
  #lobby #bosses .side .go-row .levels { grid-column:1/-1; }
  #lobby #bosses .side button.together { all:unset; display:flex; align-items:center; justify-content:center; gap:.6em; cursor:pointer;
    border:1px solid #f0c781; border-radius:3em; color:#ffdfa3; background:linear-gradient(#38253fc9,#171428db);
    box-shadow:inset 0 0 0 .18em #1c1326, inset 0 0 0 calc(.18em + 1px) #e5b77545;
    text-shadow:0 .1em .4em #0b0619; transition:background .2s, box-shadow .2s; }
  #lobby #bosses .side button.together::before { display:none; }
  #lobby #bosses .side button.together:is(:hover,:focus-visible) { color:#fff3c9; background:#50314b;
    box-shadow:0 0 1em #f1c77863, inset 0 0 0 .18em #271d33, inset 0 0 0 calc(.18em + 1px) #e5b77588; }
  #lobby #bosses .side .go-row button:is(.fight,.together) {
    box-sizing:border-box; width:100%; padding:.52em .3em; text-align:center; font-size:min(2.35vh,1.5vw);
    font-weight:600; letter-spacing:.045em; text-transform:none; text-indent:0; white-space:nowrap; }
  #lobby #bosses .side .together .pb { font-size:.78em; }
  #lobby #bosses .side .together .party-stars { width:1.36em; height:1.36em; display:none; }
  #lobby #bosses .side .mine { font-size:1.56vh; }
  #lobby #bosses .side .when { margin:1.3vh 0; }
  #lobby #bosses.boarded .side { max-height:90vh; min-height:0; }
  #lobby #bosses .side .list { overflow-y:auto; scrollbar-width:thin; scrollbar-color:#e2c38555 transparent; }
  html.mobile-device #lobby #bosses.boarded .side { max-height:100%; }
  html.mobile-device #lobby #bosses .side .list { overflow:visible; }
  html.mobile-device #lobby #bosses.boarded .side .go-row { width:100%; gap:7px; margin:3px 0 8px; }
  html.mobile-device #lobby #bosses .side .go-row .levels { justify-content:center; }
  html.mobile-device #lobby #bosses .side .go-row button:is(.fight,.together) { width:100%; padding:0 4px; min-height:44px; font-size:clamp(13px,3.6vmin,17px); letter-spacing:.015em; gap:.35em; }
  html.mobile-device #lobby #bosses .side .mine { font-size:10px; }
  html.mobile-device:not(.mobile-pad) #lobby #bosses .side .together .pb { display:none; }
  html.mobile-device:not(.mobile-pad) #lobby #bosses .side .together .party-stars { display:block; }
  @media (orientation:portrait), (max-width:559px) {
    html.mobile-device #lobby #bosses.boarded .side { max-height:none; }
  }
  @media (max-width:350px), (orientation:landscape) and (max-width:715px) {
    html.mobile-device:not(.mobile-pad) #lobby #bosses .side .together .party-stars { display:none; }
  }`;

/**
 * `root`: the title's menu (the page is laid in it). `bosses`: [{ id, name, kicker, art, win, sun, plate }] and, for
 * those to come, { sealed: true, art, plate }. `art`: the card's picture. `win` [left, top, right, bottom]: the
 * window in its frame, in shares of the picture; `sun` [x, y, r]: his sun in it; `plate`: how far down its name
 * stands. `levels`: [[id, name]], easiest first, and `level` the one chosen at first; a boss's `best` may be a
 * function of the level's id. `fight(boss, level)`: one is chosen. `back()`: it is left. `hear(what)`: 'move', 'choose', 'back', 'no'.
 */
export function createBossSelect({ root, bosses: all, fight, together, padKind, back, hear = () => {}, levels = [], level = null, board: withBoard = false, kept = () => NaN }) {
  const bosses = all;
  const el = document.createElement('div'); el.id = 'bosses'; if (withBoard) el.classList.add('boarded');
  el.innerHTML = `<style>${CSS}${withBoard ? BOARD_CSS : ''}${BACK_CSS}</style>${BACK_BUTTON}<div class="head">Boss fights</div>${withBoard ? '<div class="name"><b></b><i></i></div><div class="go-row"><button class="fight">Fight</button></div>' : ''}<div class="row">${withBoard ? '<div class="grid">' : ''}${bosses.map((b, i) => `
    <button class="card${b.sealed ? ' sealed' : ''}${b.tint ? ` ${b.tint}` : ''}" data-i="${i}" style="--art:url(${b.art})"><span class="tilt">
      <img class="art" src="${b.art}" alt="" draggable="false">
      ${b.sealed ? '<span class="q">?</span>' : '<canvas class="hot"></canvas><span class="sun"></span><canvas class="embers"></canvas>'}
      <span class="shine"></span>${b.sealed ? '' : '<span class="best"></span>'}${b.fresh ? `<span class="fresh">${b.fresh}</span>` : ''}
      <span class="plate" style="top:${(100 * (b.plate ?? 0.87)).toFixed(1)}%"><b>${b.sealed ? '' : b.name}</b>${b.sealed ? '<small>Coming soon</small>' : ''}</span>
    </span></button>`).join('')}${withBoard ? '</div>' : ''}</div><div class="levels">${levels.map(([id, name]) => `<button class="lv" data-l="${id}">${name}</button>`).join('')}</div><div class="flare"></div>`;
  root.appendChild(el);
  const board = withBoard ? createBossBoard({ boss: () => bosses[at], level: () => levels[lv]?.[0], kept, hear }) : null;
  // (the bosses' names to the left of the card, his board to the right; the page's name over the names, the levels under
  // the chosen one's)
  // (on the right, over the board: the page's name, his name, the levels and Fight)
  if (board) { el.querySelector('.row').appendChild(board.el); const goRow = el.querySelector('.go-row'); goRow.prepend(el.querySelector('.levels')); board.el.prepend(el.querySelector('.head'), el.querySelector('.name'), goRow); }
  let shortcut, lastPad;
  if (board && together) {
    el.querySelector('style').append(PARTY_CSS);
    const solo = el.querySelector('.fight');
    solo.textContent = 'Fight solo';
    const party = document.createElement('button');
    party.className = 'together';
    party.setAttribute('aria-keyshortcuts', 'F');
    party.innerHTML = `<svg class="party-stars" viewBox="0 0 36 32" aria-hidden="true" fill="currentColor">
      <path d="M12 4Q13 15 23 18Q13 19 12 30Q10 19 1 18Q10 15 12 4M26 1Q27 8 34 10Q27 11 26 18Q25 11 18 10Q25 8 26 1Z"/>
    </svg><span aria-hidden="true"></span>Fight with friends`;
    shortcut = party.querySelector('span');
    party.addEventListener('click', e => { e.stopPropagation(); choose(at, together); });
    solo.after(party);
  }
  const lvs = [...el.querySelectorAll('.lv')];
  const cards = [...el.querySelectorAll('.card')].map((card, i) => ({ b: bosses[i], card, tilt: card.querySelector('.tilt'), img: card.querySelector('img.art'), hot: card.querySelector('.hot'), sun: card.querySelector('.sun'), embers: card.querySelector('.embers'), shine: card.querySelector('.shine'), best: card.querySelector('.best'), rx: 0, ry: 0, tx: 0, ty: 0, motes: [] }));
  let at = Math.max(0, bosses.findIndex((b) => !b.sealed)), lv = Math.max(0, levels.findIndex(([id]) => id === level)), shown = false, going = false, raf = 0, last = 0, clock = 0;

  // (what is molten in his picture: found once, from the picture itself, inside the frame's window and about his sun)
  for (const c of cards) {
    if (!c.hot) continue;
    const [sx, sy, sr] = c.b.sun ?? [0.5, 0.2, 0.2];
    c.sun.style.left = `${100 * sx}%`; c.sun.style.top = `${100 * sy}%`; c.sun.style.width = `${100 * sr * 4.6}%`;
    const read = () => {
      const W = 384, H = 576, g = Object.assign(c.hot, { width: W, height: H }).getContext('2d', { willReadFrequently: true });
      try {
        g.drawImage(c.img, 0, 0, W, H);
        const d = g.getImageData(0, 0, W, H), px = d.data, [l, t, r, b] = c.b.win ?? [0.1, 0.1, 0.9, 0.8];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const o = (y * W + x) * 4, u = x / W, v = y / H;
          const inWin = u > l && u < r && v > t && v < b, inSun = Math.hypot(u - sx, (v - sy) * 1.5) < sr * 1.25;
          const red = c.b.tint === 'red', R = px[o] / 255, G = px[o + 1] / 255, B = px[o + 2] / 255, heat = red ? clamp((R - 0.8) / 0.2, 0, 1) * clamp((G - 0.45) / 0.3, 0, 1) : clamp((R - B * 1.5 - 0.42) / 0.3, 0, 1) * clamp((G - 0.3) / 0.25, 0, 1);
          const a = inWin || inSun ? heat * heat : 0;
          px[o] = 255; px[o + 1] = Math.round(red ? 50 + 150 * G : 160 + 80 * G); px[o + 2] = Math.round(red ? 40 + 120 * G : 70 * G); px[o + 3] = Math.round(255 * a * (px[o + 3] / 255));
        }
        g.putImageData(d, 0, 0);
      } catch { /* (the picture cannot be read: then nothing beats, and the rest is as it is) */ }
      Object.assign(c.embers, { width: 256, height: 384 });
    };
    if (c.img.complete && c.img.naturalWidth) read(); else c.img.addEventListener('load', read, { once: true });
  }

  // (the best time each was beaten in, kept by the game: read whenever the page is shown)
  const bests = () => { for (const c of cards) { if (!c.best) continue; let t = NaN; try { t = Number(localStorage.getItem(typeof c.b.best === 'function' ? c.b.best(levels[lv]?.[0]) : c.b.best) ?? NaN); } catch { /* nothing kept */ } c.best.textContent = t > 0 ? `Best ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : ''; } };
  const mark = () => { for (const [i, c] of cards.entries()) c.card.classList.toggle('at', i === at); const who = bosses[at] ?? {}, nm = el.querySelector('.name'); if (nm) { nm.querySelector('b').textContent = who.sealed ? 'Coming soon' : who.name ?? ''; nm.querySelector('i').textContent = who.sealed ? '' : who.kicker ?? ''; } const fb = el.querySelector('.fight'); if (fb) fb.disabled = Boolean(who.sealed); el.classList.toggle('sealed-at', Boolean(who.sealed)); if (board) cards[at]?.card.scrollIntoView?.({ block: 'nearest' }); };
  const markLv = () => { for (const [i, b] of lvs.entries()) b.classList.toggle('at', i === lv); };
  const goLv = (to) => { to = clamp(to, 0, lvs.length - 1); if (to === lv || going) return; lv = to; markLv(); bests(); board?.draw(); hear('move'); };
  const go = (to) => { to = clamp(to, 0, cards.length - 1); if (to === at || going) return; at = to; mark(); board?.draw(); hear('move'); };
  const choose = (i = at, launch = fight) => {
    if (going) return;
    const c = cards[i]; if (!c) return;
    if (c.b.sealed) { c.card.classList.remove('no'); void c.card.offsetWidth; c.card.classList.add('no'); hear('no'); return; }
    going = true; hear('choose', c.b); c.card.classList.add('go'); el.classList.toggle('red', c.b.tint === 'red'); el.classList.add('going');
    setTimeout(() => launch(c.b, levels[lv]?.[0]), 720);
  };
  el.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.card'); if (!card || going) return;
    const i = Number(card.dataset.i), c = cards[i]; if (i !== at && !board) go(i);
    const r = card.getBoundingClientRect(); c.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1); c.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  });
  el.addEventListener('pointerleave', () => { for (const c of cards) { c.tx = 0; c.ty = 0; } });
  el.addEventListener('click', (e) => { if (e.target.closest?.('.back-btn')) { e.stopPropagation(); if (!going) { hear('back'); back(); } return; } const b = e.target.closest?.('.lv'); if (b) { e.stopPropagation(); goLv(lvs.indexOf(b)); return; } if (e.target.closest?.('.fight')) { e.stopPropagation(); choose(); return; } const card = e.target.closest?.('.card'); if (card) { e.stopPropagation(); const i = Number(card.dataset.i); if (board && (i !== at || e.pointerType === 'touch' && root.closest('.mobile-device'))) go(i); else choose(i); } });

  // (a frame: the cards lean to where they are drawn, the chosen one sways a little by itself, and its embers rise)
  const frame = (now) => {
    raf = shown ? requestAnimationFrame(frame) : 0;
    if (shortcut) {
      const pad = padKind?.() ?? null;
      if (lastPad !== pad) {
        shortcut.innerHTML = pad ? glyph(pad, 'west') : '<span class="pb pill">F</span>';
        lastPad = pad;
      }
    }
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock += dt;
    for (const [i, c] of cards.entries()) {
      const on = i === at, wx = on ? c.tx + 0.16 * Math.sin(clock * 0.7) : 0, wy = on ? c.ty + 0.1 * Math.sin(clock * 0.9 + 1) : 0, k = 1 - Math.exp(-dt * 7);
      c.rx += (wx - c.rx) * k; c.ry += (wy - c.ry) * k;
      c.tilt.style.transform = `rotateY(${(c.rx * 7).toFixed(2)}deg) rotateX(${(-c.ry * 5).toFixed(2)}deg)`;
      c.shine.style.setProperty('--sx', `${(50 - c.rx * 46).toFixed(1)}%`); c.shine.style.setProperty('--sy', `${(50 - c.ry * 30).toFixed(1)}%`);
      if (!c.embers || !on) continue;
      const g = c.embers.getContext('2d'), W = c.embers.width, H = c.embers.height, [l, t, r, b] = c.b.win ?? [0.1, 0.1, 0.9, 0.8];
      if (c.motes.length < 46 && Math.random() < dt * 22) c.motes.push({ x: l + (r - l) * Math.random(), y: b - 0.02 - 0.3 * (b - t) * Math.random(), vx: 0.03 * (Math.random() - 0.5), vy: -(0.05 + 0.09 * Math.random()), life: 0, max: 2.2 + 2.6 * Math.random(), s: 0.6 + 1.1 * Math.random(), ph: Math.random() * 6.28 });
      g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      for (let j = c.motes.length - 1; j >= 0; j--) {
        const m = c.motes[j]; m.life += dt; m.x += (m.vx + 0.02 * Math.sin(clock * 1.7 + m.ph)) * dt; m.y += m.vy * dt;
        if (m.life > m.max || m.y < t) { c.motes.splice(j, 1); continue; }
        const u = m.life / m.max, a = Math.min(1, u * 6) * (1 - u) * 0.95, rad = m.s * (1.3 - 0.5 * u);
        const red = c.b.tint === 'red'; g.fillStyle = red ? `rgba(255,${Math.round(40 + 90 * (1 - u))},${Math.round(30 + 60 * (1 - u))},${a.toFixed(3)})` : `rgba(255,${Math.round(150 + 80 * (1 - u))},${Math.round(40 + 60 * (1 - u))},${a.toFixed(3)})`;
        g.beginPath(); g.arc(m.x * W, m.y * H, rad, 0, 6.2832); g.fill();
        g.fillStyle = red ? `rgba(255,50,40,${(a * 0.22).toFixed(3)})` : `rgba(255,170,60,${(a * 0.22).toFixed(3)})`; g.beginPath(); g.arc(m.x * W, m.y * H, rad * 3, 0, 6.2832); g.fill();
      }
    }
  };

  return {
    el,
    get shown() { return shown; }, get at() { return at; }, get going() { return going; },
    show() { if (shown) return; shown = true; going = false; el.classList.remove('going'); for (const c of cards) c.card.classList.remove('go', 'no'); bests(); mark(); markLv(); board?.draw(); void el.offsetWidth; el.classList.add('on'); last = performance.now(); if (!raf) raf = requestAnimationFrame(frame); },
    hide() { if (!shown) return; shown = false; el.classList.remove('on'); },
    /** A key (or a pad's, as one): true if it was taken. */
    key(e) {
      if (!shown) return false;
      const c = e.code;
      if (shortcut && c === 'KeyF' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!e.repeat) choose(at, together);
        return true;
      }
      // (with the board: the arrows about the cards, two to a row; Q and E the level; Tab the board's time)
      const L = c === 'ArrowLeft' || c === 'KeyA', R = c === 'ArrowRight' || c === 'KeyD', U = c === 'ArrowUp' || c === 'KeyW', D = c === 'ArrowDown' || c === 'KeyS';
      if (board && (L || R)) { go(at + (R ? 1 : -1)); return true; }
      if (board && (U || D)) { const to = at + (D ? 2 : -2); if (to >= 0 && to < cards.length) go(to); return true; }
      if (board && (c === 'KeyQ' || c === 'KeyE')) { if (!bosses[at]?.sealed) goLv(lv + (c === 'KeyE' ? 1 : -1)); return true; }
      if (board && c === 'Tab') { e.preventDefault?.(); if (!bosses[at]?.sealed) board.step(e.shiftKey ? -1 : 1); return true; }
      if (c === 'ArrowLeft' || c === 'KeyA') go(at - 1);
      else if (c === 'ArrowRight' || c === 'KeyD') go(at + 1);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) choose(); }
      else if (c === 'Escape' || c === 'Backspace') { if (!e.repeat && !going) { hear('back'); back(); } }
      else if (c === 'ArrowUp' || c === 'KeyW') goLv(lv + 1);
      else if (c === 'ArrowDown' || c === 'KeyS') goLv(lv - 1);
      else return false;
      return true;
    },
  };
}
