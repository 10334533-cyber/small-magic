import { Vector3 } from 'three';
import { medallion } from '../hud.js';
import { mouseGlyph } from '../pads.js';
import { LIFE, DIAL, LAYERS, RECHARGE } from './duo.js';

const layout = `
  <style>
    #friend-hud {
      position: fixed; inset: 0; z-index: 6; pointer-events: none; user-select: none;
      color: #fff3d2; font: clamp(13px, 1.75vh, 24px)/1.2 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
      text-shadow: 0 1px 3px #100b1c, 0 0 8px #100b1c;
    }
    #friend-hud [hidden], body.shot #friend-hud, body.booked #friend-hud,
    body.menued #friend-hud .pin, body.menued #friend-hud .waiting { display: none; }
    #friend-hud .waiting {
      opacity: .88; font-style: italic; letter-spacing: .055em; white-space: nowrap;
    }
    #friend-hud .waiting::before, #friend-hud .guest::before {
      content: ''; display: inline-block; width: .38em; height: .38em; margin: 0 .8em .1em 0;
      transform: rotate(45deg); border: 1px solid #ffe2a0; box-shadow: 0 0 .5em #ffcb6566;
    }
    #friend-hud .pin { position: absolute; top: 0; left: 0; will-change: transform; }
    #friend-hud .legend {
      position: absolute; left: 0; bottom: .78em; transform: translateX(-50%);
      display: flex; align-items: baseline; gap: .55em; white-space: nowrap; padding: .18em 1.6em;
      background: linear-gradient(90deg, transparent, #130e24a6 24%, #130e24a6 76%, transparent);
    }
    #friend-hud .name { text-transform: uppercase; font-size: .83em; letter-spacing: .14em; font-weight: bold; }
    #friend-hud .distance { color: #ffe2a0; font-style: italic; font-variant-numeric: tabular-nums; }
    #friend-hud .pin svg {
      position: absolute; width: 1.44em; height: 1.44em; left: -.72em; top: -.72em;
      filter: drop-shadow(0 1px 2px #100b1c);
    }
    #friend-hud .pause { position: absolute; right: 4.6vh; bottom: 4.4vh; }
    #friend-hud .guest { font-style: italic; letter-spacing: .04em; color: #f6ead0; }
    #friend-hud button {
      pointer-events: auto; display: flex; align-items: center; justify-content: center; gap: .6em;
      font: inherit; letter-spacing: .055em; color: #f6ead0; cursor: pointer;
      border: 1px solid #f1d9a478; border-radius: 2em; min-width: 10.5em; padding: .72em 1.25em;
      background: linear-gradient(#251f39da, #0f0b1ddd); box-shadow: 0 .25em 1em #100b1c55;
      transition: border-color .16s, box-shadow .16s;
    }
    #friend-hud button svg { width: 1.15em; height: 1.15em; color: #ffe2a0; }
    #friend-hud button:hover, #friend-hud button:focus-visible {
      color: #fff6dc; border-color: #ffe2a0; box-shadow: 0 0 1.1em #ffce7438, inset 0 0 .9em #ffe2a022;
    }
    #friend-hud .pause { display: flex; flex-direction: column; gap: .7em; align-items: end; }
    /* The spell bar owns its nine swappable beads. The shield sits last,
       after a small diamond, and scales with the same --s as those beads. */
    #spells.friends-bar, #spells.friends-bar ~ #grade-note, #friend-hud { --s: min(6.2vw, clamp(46px, 7.4vh, 96px)); }
    #spells.friends-bar ~ #grade-note { top: calc(2.8vh + var(--s) * 1.9 + clamp(104px, 14vh, 192px)); }
    #spells .friend-shield {
      position: relative; order: 1; margin-left: calc(var(--s) * .4);
      color: #ffedc5; pointer-events: auto;
    }
    #spells .friend-shield::before {
      content: ''; position: absolute; top: 50%; left: calc(var(--s) * -.26);
      width: calc(var(--s) * .092); height: calc(var(--s) * .092);
      transform: translate(-50%, -50%) rotate(45deg);
      background: #ffe5a6; box-shadow: 0 0 0 1px #382239cc, 0 0 5px #170b2f;
    }
    #spells .friend-shield .caption {
      position: absolute; top: 132%; left: 50%; transform: translateX(-50%); white-space: nowrap;
      font: bold calc(var(--s) * .22)/1.3 'Palatino Linotype', 'Book Antiqua', Georgia, serif;
      text-transform: uppercase; letter-spacing: .14em; font-variant-numeric: tabular-nums;
      text-shadow: 0 1px 2px #0f071e, 0 0 5px #0f071e, 0 0 9px #0f071e;
    }
    #spells .friend-shield .spell i {
      width: calc(var(--s) * .28); height: calc(var(--s) * .40);
      margin-left: calc(var(--s) * -.14); bottom: calc(var(--s) * -.17);
      background: none; box-shadow: none; filter: drop-shadow(0 1px 2px #110c22);
    }
    #spells .friend-shield.dim .spell { opacity: .72; }
    #spells .friend-shield.dim img { filter: grayscale(.86) brightness(.6) drop-shadow(0 2px 4px #130c26cc); }
    #spells .friend-shield .on i { filter: drop-shadow(0 1px 2px #110c22) drop-shadow(0 0 3px #ffd98a); }
    #spells .friend-shield.retort .caption { color: #fff8d5; text-shadow: 0 0 .5em #ff7800, 0 1px 2px #201027; }
    #spells .friend-shield.retort img { filter: brightness(1.42) drop-shadow(0 0 1vh #ffcb68); }
    #spells .friend-shield.recharging .spell::after {
      content: ''; position: absolute; inset: 10%; border-radius: 50%;
      background: conic-gradient(transparent var(--ready), #110b23aa 0);
    }
    @media (hover: hover) {
      #spells .friend-shield:not(.dim):hover .spell { transform: scale(1.14); opacity: 1; }
    }
    #friend-hud .waiting, #friend-hud .spar {
      position: absolute; top: calc(2.8vh + var(--s) * 1.9); left: calc(3vh + var(--s) * .08);
      font-variant-numeric: tabular-nums;
    }
    #friend-hud .mode, #friend-hud .life {
      color: #ffedc5; font-size: .82em; text-transform: uppercase; letter-spacing: .12em;
      text-shadow: 0 1px 2px #100820, 0 0 4px #140927, 0 0 7px #140927;
    }
    #friend-hud .mode, #friend-hud .hint { margin-bottom: .6em; }
    #friend-hud .hint { font-style: italic; color: #fff0c5; }
    #friend-hud kbd { font: bold 1em Georgia, serif; padding: .03em .34em; background: #171329bd;
      border: 1px solid #f7dd9c; border-radius: .32em; margin-right: .35em; }
    #friend-hud .vitals { width: 14.5em; }
    #friend-hud .life { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: .42em; }
    #friend-hud .life b { font-size: 1.18em; letter-spacing: .02em; color: #fff4df; }
    #friend-hud .track {
      position: relative; padding: 1px; background: #21122be6; border: 1px solid #ecc378;
      border-radius: 1em; box-shadow: 0 1px 4px #130e24;
    }
    #friend-hud .track i, #friend-hud .layers i {
      display: block; height: .45em; background: linear-gradient(#ffad91, #db3759 58%, #a21c46);
      border-radius: inherit; transform-origin: left; transition: transform .16s;
    }
    #friend-hud .layers {
      margin-top: .24em; gap: .14em; display: flex; transform: skewX(-18deg);
      filter: drop-shadow(0 1px 2px #130e24);
    }
    #friend-hud .layers span { flex: 1; border: 1px solid #452b26; background: #1a1025df; }
    #friend-hud .layers i { height: .32em; background: linear-gradient(#fff1b8, #e7a346); }
    #friend-hud .vitals.raised .layers i { background: #fff6b9; box-shadow: 0 0 .48em #ffbc50; }
    #friend-hud .notice { position: absolute; top: 59%; left: 50%; transform: translateX(-50%);
      color: #ffedc5; font-size: 1.35em; font-style: italic; padding: .24em 2em;
      background: linear-gradient(90deg, transparent, #130e24ac 27%, #130e24ac 73%, transparent); }
    #friend-hud .rival { color: #ffe2a0; font-weight: bold; }
    @media (max-height: 480px) { #friend-hud .spar { font-size: .87em; } }
    @media (max-aspect-ratio: 1/1) {
      #spells.friends-bar { left: 2vw; }
      #friend-hud .waiting, #friend-hud .spar { left: 2.4vw; }
    }
  </style>
  <div class="spar" hidden>
    <div class="mode"></div>
    <div class="hint" hidden></div>
    <div class="vitals">
      <div class="life">
        <span>Health <b></b></span>
        <span>Shield <b class="ward"></b></span>
      </div>
      <div class="track"><i></i></div>
      <div class="layers" aria-hidden="true">${'<span><i></i></span>'.repeat(LAYERS)}</div>
    </div>
  </div>
  <div class="notice" hidden></div>
  <div class="waiting" hidden></div>
  <div class="pin" hidden>
    <div class="legend"><span class="name">Friend</span><span class="rival" hidden></span><span class="distance" hidden></span></div>
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <path fill="#171327" stroke="#ffe2a0" stroke-width="1.5" d="M0 -10 7 0 0 10 -7 0Z"/>
      <path fill="#fff1bb" d="M0 -5 3 0 0 5 -3 0Z"/>
    </svg>
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <path fill="#ffe2a0" stroke="#24172b" stroke-width="1.5" stroke-linejoin="round" d="M11 0 -8 -8 -4 0 -8 8Z"/>
    </svg>
  </div>
  <div class="pause" hidden>
    <span class="guest">Only the host can reset the world.</span>
    <button type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
        <path d="M10 6 12 4a5.65 5.65 0 0 1 8 8l-2 2M14 18l-2 2a5.65 5.65 0 0 1-8-8l2-2M8 16l8-8"/>
      </svg>
      <span aria-live="polite">Copy invite</span>
    </button>
    <button type="button" class="toggle" hidden></button>
  </div>`;

// Keep the defensive action out of the selectable list so it stays put
// through every spellbook reassignment and cannot take a numbered slot.
function createShieldSlot() {
  const bar = document.querySelector('#spells');
  const row = bar?.querySelector('.row');
  if (!row) return null;
  const slot = document.createElement('div');
  slot.className = 'friend-shield';
  const icon = medallion({ key: 'shield', art: 'shield', colour: '#ffd375', sides: LAYERS }, -1, 'ui/', '');
  const key = icon.querySelector('i');
  key.setAttribute('role', 'img');
  key.setAttribute('aria-label', 'Right click');
  key.innerHTML = mouseGlyph(true);
  const caption = document.createElement('span');
  caption.className = 'caption';
  slot.append(icon, caption);
  row.append(slot);
  bar.classList.add('friends-bar');
  let previous = '', progress = -1;
  function sync(enabled, me) {
    const active = enabled && me.guard;
    const returnable = active && me.stored > 0;
    const depleted = enabled && !me.ward;
    const unavailable = !enabled || !me.hp || me.bound || me.recovery > 0 || depleted;
    const phase = !enabled ? 'off' : !me.hp || me.bound ? 'blocked' : depleted ? 'spent' :
      me.recovery > 0 ? 'recover' : returnable ? 'return' : active ? 'up' : 'ready';
    if (previous !== phase) {
      previous = phase;
      slot.classList.toggle('dim', !!unavailable);
      slot.classList.toggle('retort', returnable);
      slot.classList.toggle('recharging', phase === 'spent');
      icon.classList.toggle('on', active);
      slot.title = !enabled ? 'Great Shield · Needs friendly fire' :
        returnable ? 'Release the right mouse button to send the energy back' : 'Great Shield · Hold the right mouse button';
    }
    if (phase === 'spent') {
      const fill = 100 - Math.ceil(100 * me.charge / RECHARGE);
      if (fill !== progress) {
        slot.style.setProperty('--ready', fill + '%');
        progress = fill;
      }
    }
    write(caption, phase === 'spent' ? Math.max(1, Math.ceil(me.charge)) + ' s' :
      returnable ? 'Release' : active ? 'Guarding' : 'Shield');
  }
  function remove() {
    slot.remove();
    bar.classList.remove('friends-bar');
  }
  return { sync, remove };
}

const write = (el, str) => { if (el.textContent !== str) el.textContent = str; };
const hide = (el, hidden) => { if (el.hidden !== hidden) el.hidden = hidden; };

export function createFriendHud({ host, model, camera, onCopy, onToggle }) {
  const root = document.createElement('div');
  root.id = 'friend-hud';
  root.innerHTML = layout;
  const waiting = root.querySelector('.waiting');
  const pin = root.querySelector('.pin');
  const [diamond, arrow] = pin.querySelectorAll('svg');
  const distance = pin.querySelector('.distance');
  const pause = root.querySelector('.pause');
  const button = pause.querySelector('button');
  const label = button.querySelector('span');
  const find = name => root.querySelector(name);
  const toggle = find('.toggle'), panel = find('.spar'), mode = find('.mode'), vitals = find('.vitals');
  const life = find('.life b'), hp = find('.track i'), ward = find('.ward');
  const layers = root.querySelectorAll('.layers i'), shield = createShieldSlot();
  let health = -1, strength = -1;
  const rival = find('.rival'), notice = find('.notice'), hint = find('.hint');
  mode.innerHTML = (host ? '<kbd>G</kbd>' : '') + 'Friendly fire <b></b>';
  const status = mode.querySelector('b');
  toggle.addEventListener('click', e => { e.stopPropagation(); onToggle(); });
  button.hidden = !host;
  pause.querySelector('.guest').hidden = host;
  document.body.appendChild(root);

  let copying = false, disposed = false, timer;
  for (const type of ['pointerdown', 'mousedown', 'mouseup', 'pointerup']) {
    pause.addEventListener(type, event => event.stopPropagation());
  }
  button.addEventListener('click', async event => {
    event.stopPropagation();
    if (!host || pause.hidden || copying) return;
    copying = true;
    clearTimeout(timer);
    let copied = false;
    try { copied = await onCopy(); } catch { /* Clipboard permission denied. */ }
    copying = false;
    if (disposed) return;
    label.textContent = copied ? 'Invite copied' : 'Try again';
    timer = setTimeout(() => { label.textContent = 'Copy invite'; }, 2000);
  });

  const state = {};
  const view = new Vector3();
  let tracking = false, side = 1, atEdge;
  function update(next) {
    Object.assign(state, next);
    const { connected, paired, ready, visible, menu, invite } = state;
    const playing = !!visible && !menu;
    const together = connected && paired && ready;
    tracking = playing && together;
    const { spar } = state;
    hide(toggle, !host || !together);
    hide(panel, !tracking);
    write(toggle, spar.on ? 'Disable friendly fire' : 'Enable friendly fire');
    write(status, spar.on ? 'On' : 'Off');
    const tip = state.hand === 'constellation' ? 'E · Great Constellation' :
      state.hand === 'growth' && spar.on ? 'Aim at your friend to heal' :
      state.hand === 'chains' && !spar.on ? 'Chains need friendly fire' : '';
    hide(hint, !tip);
    if (tip) write(hint, tip);
    hide(rival, !spar.on);
    hide(vitals, !spar.on);
    const me = spar.health[spar.mine];
    shield?.sync(together && spar.on, me);
    let message = '';
    if (spar.on && tracking) {
      const other = spar.health[1 - spar.mine];
      write(rival, other.hp ? other.hp + ' HP' : 'Fallen');
      if (health !== me.hp) {
        health = me.hp;
        write(life, health + ' / ' + LIFE);
        hp.style.transform = 'scaleX(' + health / LIFE + ')';
      }
      if (strength !== me.ward) {
        strength = me.ward;
        write(ward, Math.ceil(strength / DIAL) + ' / ' + LAYERS);
        layers.forEach((pip, i) => {
          const fraction = Math.min(1, Math.max(0, strength / DIAL - i));
          pip.style.transform = 'scaleX(' + fraction + ')';
        });
      }
      vitals.classList.toggle('raised', me.guard);
      message = !me.hp ? 'Returning in ' + Math.ceil(me.down) : spar.notice ||
        (me.bound ? 'Chained' : me.safe ? 'Protected' : '');
    }
    hide(notice, !message);
    if (message) write(notice, message);
    if (!tracking && !pin.hidden) pin.hidden = true;
    const wait = playing && !together;
    if (waiting.hidden === wait) waiting.hidden = !wait;
    if (wait) {
      const text = !connected ? 'Connecting…' : paired ? 'Joining worlds…'
        : host ? 'Waiting for a friend' : 'Waiting for the host';
      if (waiting.textContent !== text) waiting.textContent = text;
    }
    const details = !!menu && (!host || !!invite);
    if (pause.hidden === details) pause.hidden = !details;
  }

  function tick() {
    if (!tracking) return;
    const meters = state.meters;
    const body = model?.body;
    if (!body?.position || body.visible === false || !Number.isFinite(meters) || meters <= 1.8) {
      if (!pin.hidden) pin.hidden = true;
      return;
    }
    // Anchor to the feet with fixed headroom, independent of the animated skeleton.
    view.copy(body.position);
    view.y += 2.23;
    view.applyMatrix4(camera.matrixWorldInverse);
    const w = window.innerWidth * .5, h = window.innerHeight * .5;
    const projection = camera.projectionMatrix.elements;
    const depth = -view.z;
    let x = view.x * w * projection[0], y = -view.y * h * projection[5];
    const limitX = Math.max(1, w - Math.max(84, h * .24));
    const limitY = Math.max(1, h - Math.max(56, h * .21));
    // Behind the camera, point to the nearer turn without flipping at the rear seam.
    if (Math.abs(view.x) > .04 * Math.abs(depth)) side = Math.sign(view.x);
    if (depth <= 0) {
      x = side * Math.max(Math.abs(x), -depth * w, 1);
      y *= Math.max(0, 1 + depth / Math.max(.01, Math.abs(view.x)));
    }
    const edge = Math.max(Math.abs(x) / limitX, Math.abs(y) / limitY);
    let outside = depth < edge;
    const scale = Math.max(depth, edge);
    x /= scale;
    y /= scale;
    if (!Number.isFinite(x + y)) { pin.hidden = true; return; }
    // The spell row now reaches the middle on laptops. Taper the marker's
    // reserved space down toward the gap between the shield and key hints.
    const corner = Math.max(0, Math.min(1, (Math.abs(x) - w + h * .78) / (h * .31)));
    const row = Math.max(0, Math.min(1, (.5 - x / w) * 5));
    const top = -limitY + h * Math.max(corner * .25, row * .16);
    if (y < top) { y = top; outside = true; }
    if (pin.hidden) pin.hidden = false;
    if (atEdge !== outside) {
      atEdge = outside;
      diamond.style.display = outside ? 'none' : '';
      arrow.style.display = outside ? '' : 'none';
    }
    if (outside) arrow.style.transform = `rotate(${Math.atan2(y, x)}rad)`;
    const caption = outside || meters >= 20 ? `${Math.round(meters)} m` : '';
    if (caption !== distance.textContent) {
      distance.textContent = caption;
      distance.hidden = !caption;
    }
    // Keep the centre of an aimed cast clear. At long range even the
    // diamond alone can cover the other wizard or two colliding spells.
    const centre = outside ? 0 : Math.max(0, 1 - Math.hypot(x / (h * .4), y / (h * .32)));
    if (centre) y -= h * .12 * centre;
    const fade = 1 - .82 * centre;
    const opacity = (Math.min(1, (meters - 1.8) / 1.4) * fade).toFixed(2);
    if (pin.style.opacity !== opacity) pin.style.opacity = opacity;
    pin.style.transform = `translate3d(${Math.round(w + x)}px,${Math.round(h + y)}px,0)`;
  }

  function dispose() {
    disposed = true;
    clearTimeout(timer);
    shield?.remove();
    root.remove();
  }
  return { update, tick, dispose };
}
