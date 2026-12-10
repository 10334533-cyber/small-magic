// The boss fights' page of the title: a row of tall painted cards in the middle of the view, one for each boss, and
// sealed ones for those not in the game yet. It is a page of the title's menu that draws itself (menu.js `own`): the
// menu hands it the keys, and a pad's are the same keys.
//
// A boss's card is one painted picture, frame and all (public/ui). The one chosen is brought alive over it:
//   - what is molten in the picture (his seams, his sun) is found from the picture itself, and beats;
//   - his sun flickers, and throws its light over the card;
//   - embers rise through it;
//   - the card leans to the mouse, and a light runs over its gold as it leans.
// Left and right move along the row; Enter (or a click) fights the one chosen; Esc goes back. Under the row is how hard
// the fight is to be (`levels`): up and down, or a click, choose it, and the card's best time is that level's.
//
// With the board (`board`), laid as oddava's Leaderboards in Small Magic: Eclipse: down the left, the bosses by name
// (the one chosen large, with his epithet and the levels under him; those to come as Coming soon), and Fight and Back
// at the foot; in the middle the chosen one's card; on the right his board at that level. Up and down choose the
// boss, left and right the level, Tab the board's time (today, this week, all time); Enter fights.
import { createBossBoard, BOARD_CSS } from './boss-board.js';
import { BACK_BUTTON, BACK_CSS } from './back-button.js';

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
  #bosses canvas.embers { opacity: 0; transition: opacity .4s; }
  #bosses .at canvas.embers { opacity: 1; }
  #bosses .shine { background: linear-gradient(115deg, rgba(255,255,255,0) 38%, rgba(255,244,214,.34) 48%, rgba(255,255,255,0) 58%); background-size: 260% 260%; background-position: var(--sx, 50%) var(--sy, 50%); mix-blend-mode: screen; opacity: 0; transition: opacity .3s; -webkit-mask: var(--art) center / contain no-repeat; mask: var(--art) center / contain no-repeat; }
  #bosses .at .shine { opacity: 1; }
  #bosses .plate { inset: auto; left: 0; right: 0; width: auto; height: auto; text-align: center; transform: translateZ(1px); }
  #bosses .plate b { display: block; font-weight: 400; font-size: calc(var(--h) * .036); letter-spacing: .12em; text-indent: .12em; color: #f6e3b4; text-shadow: 0 .15vh .5vh rgba(8,4,14,.95), 0 0 1.4vh rgba(8,4,14,.8); white-space: nowrap; }
  #bosses .plate small { display: block; margin-top: calc(var(--h) * .008); font-size: calc(var(--h) * .021); font-style: italic; letter-spacing: .2em; text-indent: .2em; color: #d9c08a; opacity: .85; text-transform: uppercase; }
  #bosses .sealed .plate small { font-style: normal; font-size: calc(var(--h) * .02); opacity: .7; }
  #bosses .best { inset: auto; left: 0; right: 0; top: 80.6%; width: auto; height: auto; text-align: center; font-size: calc(var(--h) * .023); letter-spacing: .24em; text-indent: .24em; text-transform: uppercase; color: #ffe9b8; font-variant-numeric: tabular-nums; transform: translateZ(1px); text-shadow: 0 0 calc(var(--h) * .008) #08040e, 0 0 calc(var(--h) * .016) #08040e, 0 0 calc(var(--h) * .03) #08040e; }
  #bosses .q { display: flex; align-items: center; justify-content: center; padding-bottom: 14%; box-sizing: border-box; font-size: calc(var(--h) * .2); color: #e9c987; opacity: .82; text-shadow: 0 0 calc(var(--h) * .03) rgba(255,190,90,.45), 0 .2vh .6vh rgba(6,3,14,.9); }
  #bosses .levels { position: relative; display: flex; gap: 3.6vh; margin-top: 2.8vh; }
  #lobby #bosses button.lv { all: unset; cursor: pointer; padding: .5vh .3vh; font-size: 1.9vh; letter-spacing: .32em; text-indent: .32em; text-transform: uppercase; color: #f1d9a4; opacity: .4; border-bottom: .2vh solid transparent; text-shadow: 0 .2vh 1.2vh rgba(10,7,22,.9); transition: opacity .2s, border-color .2s; }
  #lobby #bosses button.lv::before { display: none; }
  #lobby #bosses button.lv:hover { opacity: .75; }
  #lobby #bosses button.lv.at { opacity: 1; border-bottom-color: #f1d9a4; }
  #bosses .card.no .tilt { animation: boss-no .34s; }
  @keyframes boss-no { 0%, 100% { translate: 0; } 25% { translate: calc(var(--h) * -.012); } 55% { translate: calc(var(--h) * .012); } 80% { translate: calc(var(--h) * -.005); } }
  #bosses .card.go { transform: scale(1.12); transition: transform .7s cubic-bezier(.3,.1,.2,1); }
  #bosses .flare { position: fixed; inset: 0; pointer-events: none; opacity: 0; background: radial-gradient(circle at 50% 42%, #fff8e0 0, #ffd27a 34%, #ff9a2c 70%, #ffb648 100%); transition: opacity .62s ease-in; z-index: 9; }
  #bosses.going .flare { opacity: 1; }
  #bosses.boarded .row { gap: 6vw; align-items: flex-start; }
  #bosses.boarded .best { display: none; }
  #bosses.boarded .levels { margin: 0 0 2.2vh; gap: 3.2vh; }
  #bosses.boarded .side .head { margin: 0 0 2.4vh; text-indent: 0; text-align: left; }
  /* (one card at a time: the others lie under it, and come up in its place) */
  #bosses .deck { position: relative; flex: none; height: var(--h); aspect-ratio: 2 / 3; }
  #lobby #bosses .deck button.card { position: absolute; inset: 0; opacity: 0; pointer-events: none; transform: scale(.94); transition: transform .4s cubic-bezier(.2,.7,.2,1), opacity .3s ease, filter .3s ease; }
  #lobby #bosses .deck button.card.at { opacity: 1; pointer-events: auto; transform: scale(1); }
  /* (the bosses down the left: the chosen one large, his epithet beside, the levels under him; Fight and Back at the
     foot) */
  #bosses.boarded .row { align-items: flex-start; gap: 4.4vw; }
  #bosses.boarded { --h: min(60vh, 30vw); }
  #bosses .pick { position: relative; width: min(24vw, 44vh); min-height: 82vh; display: flex; flex-direction: column; text-align: left; color: #f6ead0; text-shadow: 0 .2vh 1vh rgba(8,4,14,.9); }
  #bosses .pick .head { margin: 0 0 3vh; text-indent: 0; text-align: left; }
  /* (each boss a row led by his portrait: his face, or a seal for one to come; the chosen one's larger, ringed in gold,
     his name large beside it, his epithet and the levels under the name) */
  #bosses .bn { display: grid; grid-template-columns: 8vh 1fr; align-items: center; column-gap: 2.2vh; margin: 0 0 2.6vh; cursor: pointer; opacity: .5; transition: opacity .2s; }
  #bosses .bn:hover { opacity: .8; }
  #bosses .bn.at { opacity: 1; grid-template-columns: 11vh 1fr; align-items: start; margin-bottom: 3.6vh; }
  #bosses .bn .face { justify-self: center; width: 6.6vh; height: 6.6vh; border-radius: 50%; background: #1a1424 var(--art) 50% 14% / 230% no-repeat; box-shadow: 0 0 0 .2vh rgba(241,217,164,.4), 0 .4vh 1.2vh rgba(6,4,16,.75); display: grid; place-items: center; font-size: 3vh; color: #e9c987; transition: width .25s ease, height .25s ease, box-shadow .25s ease; }
  #bosses .bn.at .face { width: 11vh; height: 11vh; font-size: 4.6vh; box-shadow: 0 0 0 .3vh #f1d9a4, 0 0 2.6vh rgba(243,213,140,.5), 0 .4vh 1.4vh rgba(6,4,16,.8); }
  #bosses .bn.sealed .face { background: radial-gradient(circle at 50% 38%, #2c2338, #110c19); }
  #bosses .bn .tx { min-width: 0; }
  #bosses .bn b { display: block; font-weight: 400; font-size: 3vh; letter-spacing: .02em; line-height: 1.1; color: #f6e3b4; white-space: nowrap; }
  #bosses .bn.at b { font-size: 5.6vh; color: #fff3d6; margin-top: .6vh; }
  #bosses .bn.sealed b { font-style: italic; color: #d9c08a; }
  #bosses .bn i { display: none; font-size: 1.9vh; color: #e9c987; margin: .5vh 0 0 .2vh; white-space: nowrap; }
  #bosses .bn.at i { display: block; }
  #bosses .pick .levels { margin: 1.8vh 0 0; gap: 2.6vh; }
  #lobby #bosses .pick button.lv { font-size: 1.7vh; }
  #bosses.sealed-at .pick .levels { display: none; }
  #bosses .pick .acts { margin-top: auto; display: flex; gap: 4vh; }
  #lobby #bosses .pick .acts button { all: unset; cursor: pointer; font-size: 2.8vh; letter-spacing: .06em; color: #f6e3b4; opacity: .8; transition: opacity .2s; }
  #lobby #bosses .pick .acts button::before { display: none; }
  #lobby #bosses .pick .acts button:hover { opacity: 1; }
  #lobby #bosses .pick .acts button[disabled] { opacity: .3; cursor: default; }
  #bosses.boarded .side { min-height: 82vh; }
  #bosses .side .ttl { font-size: 2.4vh; letter-spacing: .04em; color: #f6e3b4; margin: 0 0 1.4vh; min-height: 1.3em; }`;

/**
 * `root`: the title's menu (the page is laid in it). `bosses`: [{ id, name, kicker, art, win, sun, plate }] and, for
 * those to come, { sealed: true, art, plate }. `art`: the card's picture. `win` [left, top, right, bottom]: the
 * window in its frame, in shares of the picture; `sun` [x, y, r]: his sun in it; `plate`: how far down its name
 * stands. `levels`: [[id, name]], easiest first, and `level` the one chosen at first; a boss's `best` may be a
 * function of the level's id. `fight(boss, level)`: one is chosen. `back()`: it is left. `hear(what)`: 'move', 'choose', 'back', 'no'.
 */
export function createBossSelect({ root, bosses: all, fight, back, hear = () => {}, levels = [], level = null, board: withBoard = false, kept = () => NaN }) {
  const bosses = all;
  const el = document.createElement('div'); el.id = 'bosses'; if (withBoard) el.classList.add('boarded');
  el.innerHTML = `<style>${CSS}${withBoard ? BOARD_CSS : ''}${BACK_CSS}</style>${withBoard ? '' : BACK_BUTTON}<div class="head">Boss fights</div>${withBoard ? `<div class="pick">${bosses.map((b, i) => `<div class="bn${b.sealed ? ' sealed' : ''}" data-i="${i}" role="button" style="--art:url(${b.art})"><span class="face">${b.sealed ? '?' : ''}</span><div class="tx"><b>${b.sealed ? 'Coming soon' : b.name}</b>${b.kicker ? `<i>${b.kicker}</i>` : ''}</div></div>`).join('')}<div class="acts"><button class="fight">Fight</button><button class="back-btn">Back</button></div></div>` : ''}<div class="row">${withBoard ? '<div class="deck">' : ''}${bosses.map((b, i) => `
    <button class="card${b.sealed ? ' sealed' : ''}" data-i="${i}" style="--art:url(${b.art})"><span class="tilt">
      <img class="art" src="${b.art}" alt="" draggable="false">
      ${b.sealed ? '<span class="q">?</span>' : '<canvas class="hot"></canvas><span class="sun"></span><canvas class="embers"></canvas>'}
      <span class="shine"></span>${b.sealed ? '' : '<span class="best"></span>'}
      <span class="plate" style="top:${(100 * (b.plate ?? 0.87)).toFixed(1)}%"><b>${b.sealed ? '' : b.name}</b>${b.sealed ? '<small>Coming soon</small>' : ''}</span>
    </span></button>`).join('')}${withBoard ? '</div>' : ''}</div><div class="levels">${levels.map(([id, name]) => `<button class="lv" data-l="${id}">${name}</button>`).join('')}</div><div class="flare"></div>`;
  root.appendChild(el);
  const board = withBoard ? createBossBoard({ boss: () => bosses[at], level: () => levels[lv]?.[0], title: () => `${bosses[at]?.name ?? ''} · ${levels[lv]?.[1] ?? ''}`, kept, hear }) : null;
  // (the bosses' names to the left of the card, his board to the right; the page's name over the names, the levels under
  // the chosen one's)
  const pick = el.querySelector('.pick');
  if (board) { const row = el.querySelector('.row'); row.prepend(pick); row.appendChild(board.el); pick.prepend(el.querySelector('.head')); }
  const bns = [...el.querySelectorAll('.bn')];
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
          const R = px[o] / 255, G = px[o + 1] / 255, B = px[o + 2] / 255, heat = clamp((R - B * 1.5 - 0.42) / 0.3, 0, 1) * clamp((G - 0.3) / 0.25, 0, 1);
          const a = inWin || inSun ? heat * heat : 0;
          px[o] = 255; px[o + 1] = Math.round(160 + 80 * G); px[o + 2] = Math.round(70 * G); px[o + 3] = Math.round(255 * a * (px[o + 3] / 255));
        }
        g.putImageData(d, 0, 0);
      } catch { /* (the picture cannot be read: then nothing beats, and the rest is as it is) */ }
      Object.assign(c.embers, { width: 256, height: 384 });
    };
    if (c.img.complete && c.img.naturalWidth) read(); else c.img.addEventListener('load', read, { once: true });
  }

  // (the best time each was beaten in, kept by the game: read whenever the page is shown)
  const bests = () => { for (const c of cards) { if (!c.best) continue; let t = NaN; try { t = Number(localStorage.getItem(typeof c.b.best === 'function' ? c.b.best(levels[lv]?.[0]) : c.b.best) ?? NaN); } catch { /* nothing kept */ } c.best.textContent = t > 0 ? `Best ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : ''; } };
  const mark = () => { for (const [i, c] of cards.entries()) c.card.classList.toggle('at', i === at); for (const [i, b] of bns.entries()) b.classList.toggle('at', i === at); if (bns[at]) bns[at].querySelector('.tx').appendChild(el.querySelector('.levels')); const fb = el.querySelector('.fight'); if (fb) fb.disabled = Boolean(bosses[at]?.sealed); el.classList.toggle('sealed-at', Boolean(bosses[at]?.sealed)); };
  const markLv = () => { for (const [i, b] of lvs.entries()) b.classList.toggle('at', i === lv); };
  const goLv = (to) => { to = clamp(to, 0, lvs.length - 1); if (to === lv || going) return; lv = to; markLv(); bests(); board?.draw(); hear('move'); };
  const go = (to) => { to = clamp(to, 0, cards.length - 1); if (to === at || going) return; at = to; mark(); board?.draw(); hear('move'); };
  const choose = (i = at) => {
    if (going) return;
    const c = cards[i]; if (!c) return;
    if (c.b.sealed) { c.card.classList.remove('no'); void c.card.offsetWidth; c.card.classList.add('no'); hear('no'); return; }
    going = true; hear('choose', c.b); c.card.classList.add('go'); el.classList.add('going');
    setTimeout(() => fight(c.b, levels[lv]?.[0]), 720);
  };
  el.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.card'); if (!card || going) return;
    const i = Number(card.dataset.i), c = cards[i]; if (i !== at) go(i);
    const r = card.getBoundingClientRect(); c.tx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1); c.ty = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1);
  });
  el.addEventListener('pointerleave', () => { for (const c of cards) { c.tx = 0; c.ty = 0; } });
  el.addEventListener('click', (e) => { if (e.target.closest?.('.back-btn')) { e.stopPropagation(); if (!going) { hear('back'); back(); } return; } const b = e.target.closest?.('.lv'); if (b) { e.stopPropagation(); goLv(lvs.indexOf(b)); return; } const bn = e.target.closest?.('.bn'); if (bn) { e.stopPropagation(); go(bns.indexOf(bn)); return; } if (e.target.closest?.('.fight')) { e.stopPropagation(); choose(); return; } const card = e.target.closest?.('.card'); if (card) { e.stopPropagation(); choose(Number(card.dataset.i)); } });

  // (a frame: the cards lean to where they are drawn, the chosen one sways a little by itself, and its embers rise)
  const frame = (now) => {
    raf = shown ? requestAnimationFrame(frame) : 0;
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
        g.fillStyle = `rgba(255,${Math.round(150 + 80 * (1 - u))},${Math.round(40 + 60 * (1 - u))},${a.toFixed(3)})`;
        g.beginPath(); g.arc(m.x * W, m.y * H, rad, 0, 6.2832); g.fill();
        g.fillStyle = `rgba(255,170,60,${(a * 0.22).toFixed(3)})`; g.beginPath(); g.arc(m.x * W, m.y * H, rad * 3, 0, 6.2832); g.fill();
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
      // (with the board: up and down the bosses, left and right the levels, Tab the board's time)
      const L = c === 'ArrowLeft' || c === 'KeyA', R = c === 'ArrowRight' || c === 'KeyD', U = c === 'ArrowUp' || c === 'KeyW', D = c === 'ArrowDown' || c === 'KeyS';
      if (board && (U || D)) { go(at + (D ? 1 : -1)); return true; }
      if (board && (L || R)) { if (!bosses[at]?.sealed) goLv(lv + (R ? 1 : -1)); return true; }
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
