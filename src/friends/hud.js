import { Vector3 } from 'three';
import { medallion } from '../hud.js';
import { mouseGlyph } from '../pads.js';
import { FRIEND_COLOURS, friendName } from './colours.js';
import { LIFE, DIAL, LAYERS, RECHARGE } from './duo.js';

const layout = `
  <style>
    #friend-hud {
      position: fixed; inset: 0; z-index: 6; pointer-events: none; user-select: none;
      color: #fff3d2; font: clamp(13px, 1.75vh, 24px)/1.2 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif;
      text-shadow: 0 1px 3px #100b1c, 0 0 8px #100b1c;
    }
    #friend-hud [hidden], body.shot #friend-hud, body.booked #friend-hud:not(.lost),
    body.menued #friend-hud .pin, body.menued #friend-hud .waiting { display: none; }
    #friend-hud .waiting {
      opacity: .88; font-style: italic; letter-spacing: .055em; max-width: min(90vw, 40em);
    }
    #friend-hud .waiting::before, #friend-hud .guest::before, #friend-hud .member::before {
      content: ''; display: inline-block; width: .38em; height: .38em; margin: 0 .8em .1em 0;
      transform: rotate(45deg); border: 1px solid #ffe2a0; box-shadow: 0 0 .5em #ffcb6566;
    }
    #friend-hud .pin { position: absolute; top: 0; left: 0; will-change: transform; }
    #friend-hud .legend {
      position: absolute; left: 0; bottom: .78em; transform: translateX(-50%);
      display: flex; align-items: baseline; gap: .55em; white-space: nowrap; padding: .18em 1.3em;
      box-sizing: border-box; width: max-content; max-width: min(20em, 46vw);
      background: linear-gradient(90deg, transparent, #130e24a6 24%, #130e24a6 76%, transparent);
    }
    #friend-hud .name, #friend-hud .member bdi {
      overflow: hidden; white-space: nowrap; text-overflow: ellipsis; color: var(--seat);
    }
    #friend-hud .name { max-width: 10.5em; font-size: .94em; letter-spacing: .05em; font-weight: bold; }
    #friend-hud .pin .distance, #friend-hud .pin .rival { font-size: .92em; flex: none; }
    #friend-hud .distance { color: #ffe2a0; font-style: italic; font-variant-numeric: tabular-nums; }
    #friend-hud .pin svg {
      position: absolute; width: 1.44em; height: 1.44em; left: -.72em; top: -.72em; color: var(--seat);
      filter: drop-shadow(0 1px 2px #100b1c);
    }
    #friend-hud .pause {
      position: absolute; right: 4.6vh; bottom: 6.4vh; width: min(31vw, 17.5em);
      display: flex; flex-direction: column; gap: .72em; align-items: stretch;
    }
    #friend-hud .count {
      display: flex; align-items: center; gap: .8em; color: #ffde9a;
      font-size: .85em; letter-spacing: .18em; text-transform: uppercase;
    }
    #friend-hud .count::after {
      content: ''; flex: 1; height: 1px; background: linear-gradient(90deg,#face81ab, transparent);
    }
    #friend-hud .member { display: flex; align-items: center; letter-spacing: .04em; min-width: 0; }
    #friend-hud .member + .member { margin-top: .55em; }
    #friend-hud .member::before { flex: none; background: var(--seat); border-color: var(--seat); margin-left: .12em; }
    #friend-hud .member small { margin-left: auto; padding-left: .65em; font-style: italic; white-space: nowrap; }
    #friend-hud .member small:empty { display: none; }
    #friend-hud .invite-url {
      pointer-events: auto; background: #171327; border: 1px solid #f1d9a478; border-radius: .42em;
      color: #ffde9a; font: inherit; padding: .46em; user-select: all;
    }
    #friend-hud .ended {
      position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; pointer-events: auto;
      gap: 1.4em; background: radial-gradient(ellipse, #140d23ee, #0d091baa);
      text-align: center; padding: 0 12%;
    }
    #friend-hud .ended strong {
      color: #ffde9a; font-size: .9em; letter-spacing: .2em; text-transform: uppercase;
    }
    #friend-hud .ended p { font-size: 1.7em; font-style: italic; margin: 0; max-width: 20em; }
    #friend-hud .ended button { background: linear-gradient(#ffeeb9, #e6b161); color: #332339; }
    #friend-hud .ended button:hover { color: #332339; filter: brightness(1.08); }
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
    @media (max-height: 470px), (max-aspect-ratio: 1/1) {
      #friend-hud .pause { font-size: .87em; width: min(40vw, 15.5em); }
      #friend-hud .pause button { min-width: auto; padding: .65em; }
    }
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
  <div class="waiting" role="status" hidden></div>
  <div class="pin" hidden>
    <div class="legend"><bdi class="name"></bdi><span class="rival" hidden></span><span class="distance" hidden></span></div>
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <path fill="#171327" stroke="currentColor" stroke-width="1.5" d="M0 -10 7 0 0 10 -7 0Z"/>
      <path fill="currentColor" d="M0 -5 3 0 0 5 -3 0Z"/>
    </svg>
    <svg viewBox="-12 -12 24 24" aria-hidden="true">
      <path fill="currentColor" stroke="#24172b" stroke-width="1.5" stroke-linejoin="round" d="M11 0 -8 -8 -4 0 -8 8Z"/>
    </svg>
  </div>
  <div class="pause" hidden>
    <div class="count"></div>
    <div class="roster"></div>
    <span class="guest">Only the host can reset the world.</span>
    <button type="button">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
        <path d="M10 6 12 4a5.65 5.65 0 0 1 8 8l-2 2M14 18l-2 2a5.65 5.65 0 0 1-8-8l2-2M8 16l8-8"/>
      </svg>
      <span aria-live="polite">Copy invite</span>
    </button>
    <input class="invite-url" aria-label="Invite link" readonly hidden>
    <button type="button" class="toggle" hidden></button>
  </div>
  <div class="ended" hidden>
    <strong>Bellwater Vale</strong>
    <p role="alert"></p>
    <button type="button">Return to solo</button>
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

// Keep labels within the viewport without asking the browser to measure
// three moving nodes on every frame. The width bound matches .legend.
function project(marker, view, camera, w, h, em, halfWidth, bottom, fighting) {
  const { body, meters } = marker;
  view.copy(body.position);
  view.y += 2.23;
  view.applyMatrix4(camera.matrixWorldInverse);
  const projection = camera.projectionMatrix.elements;
  const depth = -view.z;
  // In third person a wizard alongside your own can still be well in
  // front of the camera, even at arm's length.
  const range = Math.max(meters, depth);
  if (range <= 1.8) return false;
  let x = view.x * w * projection[0], y = -view.y * h * projection[5];
  const limitX = Math.max(1, w - em);
  // Behind the camera, point to the nearer turn without flipping at the seam.
  if (Math.abs(view.x) > .04 * Math.abs(depth)) marker.side = Math.sign(view.x);
  if (depth <= 0) {
    x = marker.side * Math.max(Math.abs(x), -depth * w, 1);
    y *= Math.max(0, 1 + depth / Math.max(.01, Math.abs(view.x)));
  }
  const edge = Math.max(Math.abs(x) / limitX, Math.abs(y) / bottom);
  let outside = depth < edge;
  const scale = Math.max(depth, edge);
  x /= scale;
  y /= scale;
  if (!Number.isFinite(x + y)) return false;
  // Leave space for the nine spells, shield, vitals, and map controls.
  const size = Math.min(.124 * w, Math.max(46, Math.min(96, .148 * h)));
  // Let the caption slide in at the edges without turning a visible
  // friend's diamond into an off-screen arrow.
  const room = w - halfWidth - 3;
  marker.textAt = Math.max(-room, Math.min(room, x));
  const inset = Math.round(marker.textAt - x);
  if (marker.inset !== inset) {
    marker.inset = inset;
    marker.legend.style.left = inset + 'px';
  }
  const left = marker.textAt + w - halfWidth;
  const bar = left < 11.75 * size + .06 * h;
  const vitals = left < 15 * em + .06 * h;
  const keys = w - marker.textAt - halfWidth < 15 * em;
  const headroom = .056 * h + size * 1.9 + (vitals ? em * (fighting ? 7.6 : 3) : 0);
  const top = Math.max(bar ? headroom : 0, keys ? h * .32 : 0);
  marker.top = Math.min(bottom - 13.1 * em, -h + top + em * 2.8);
  if (y < marker.top) { y = marker.top; outside = true; }
  const { diamond, arrow, distance } = marker;
  if (marker.atEdge !== outside) {
    marker.atEdge = outside;
    diamond.style.display = outside ? 'none' : '';
    arrow.style.display = outside ? '' : 'none';
  }
  if (outside) arrow.style.transform = 'rotate(' + Math.atan2(y, x) + 'rad)';
  const caption = outside || meters >= 20 ? Math.round(meters) + ' m' : '';
  write(distance, caption);
  hide(distance, !caption);

  // Fade near the reticle, where even a small diamond can hide the impact.
  const centre = outside ? 0 : Math.max(0, 1 - Math.hypot(x / (h * .4), y / (h * .32)));
  marker.x = x;
  marker.y = Math.max(marker.top, y - h * .12 * centre);
  const opacity = (Math.min(1, (range - 1.8) / 1.4) * (1 - .82 * centre)).toFixed(2);
  if (marker.pin.style.opacity !== opacity) marker.pin.style.opacity = opacity;
  return true;
}

export function createFriendHud({ host, models, camera, onCopy, onToggle, onLeave }) {
  const root = document.createElement('div');
  root.id = 'friend-hud';
  root.innerHTML = layout;
  const find = name => root.querySelector(name);
  const waiting = find('.waiting'), pause = find('.pause'), roster = find('.roster'), count = find('.count');
  const button = pause.querySelector('button'), label = button.querySelector('span'), url = find('.invite-url');
  const ended = find('.ended'), reason = ended.querySelector('p');
  const toggle = find('.toggle'), panel = find('.spar'), mode = find('.mode'), vitals = find('.vitals');
  const life = find('.life b'), hp = find('.track i'), ward = find('.ward');
  const layers = root.querySelectorAll('.layers i'), shield = createShieldSlot();
  const notice = find('.notice'), hint = find('.hint');
  let health = -1, strength = -1;
  mode.innerHTML = (host ? '<kbd>G</kbd>' : '') + 'Friendly fire <b></b>';
  const status = mode.querySelector('b');
  toggle.addEventListener('click', e => { e.stopPropagation(); onToggle(); });
  pause.querySelector('.guest').hidden = host;
  ended.querySelector('button').addEventListener('click', e => { e.stopPropagation(); onLeave(); });

  const template = find('.pin');
  template.remove();
  const markers = FRIEND_COLOURS.map((colour, seat) => {
    const pin = template.cloneNode(true);
    const [diamond, arrow] = pin.querySelectorAll('svg');
    const row = document.createElement('div');
    row.className = 'member';
    row.innerHTML = '<bdi></bdi><small></small>';
    for (const el of [pin, row]) {
      el.dataset.seat = seat;
      el.style.setProperty('--seat', colour);
      el.hidden = true;
    }
    root.append(pin);
    roster.append(row);
    return {
      seat, pin, diamond, arrow, row, side: 1, listed: false,
      legend: pin.querySelector('.legend'), name: pin.querySelector('.name'), rival: pin.querySelector('.rival'), distance: pin.querySelector('.distance'),
      member: row.querySelector('bdi'), role: row.querySelector('small'),
    };
  });
  document.body.appendChild(root);

  let copying = false, disposed = false, timer, offerLink = false;
  for (const el of [pause, ended]) for (const type of ['pointerdown', 'mousedown', 'mouseup', 'pointerup']) {
    el.addEventListener(type, event => event.stopPropagation());
  }
  url.addEventListener('click', () => url.select());
  const state = {};
  button.addEventListener('click', async event => {
    event.stopPropagation();
    if (!host || pause.hidden || button.hidden || copying) return;
    copying = true;
    clearTimeout(timer);
    let copied = false;
    try { copied = await onCopy(); } catch { /* Clipboard permission denied. */ }
    copying = false;
    if (disposed || button.hidden || pause.hidden) return;
    label.textContent = copied ? 'Invite copied' : 'Try again';
    if (copied) url.hidden = true;
    offerLink = !copied;
    timer = setTimeout(() => { label.textContent = 'Copy invite'; }, 2200);
  });

  const view = new Vector3(), placed = [];
  let tracking = false;
  function update(next) {
    Object.assign(state, next);
    const { connected, paired, ready, visible, menu, invite, players, statusText, spar } = state;
    const stopped = !!state.ended;
    const playing = !!visible && !menu && !stopped;
    const together = connected && paired && ready && !stopped && !statusText;
    tracking = playing && together;

    if (ended.hidden === stopped) root.classList.toggle('lost', stopped);
    hide(ended, !stopped);
    if (stopped) write(reason, statusText || 'This session has ended.');
    hide(pause, !menu || stopped);
    hide(toggle, !host || !together);
    hide(button, !host || !connected || !invite || players.length >= 4);
    // Until the first invite request completes, Patch gives us a room
    // code. Offer the resulting URL on the next frame if copying failed.
    if (!url.hidden && (pause.hidden || button.hidden || url.value !== invite)) {
      url.hidden = true;
      url.value = '';
    }
    if (offerLink) {
      offerLink = false;
      if (!pause.hidden && !button.hidden && /^https?:\/\//i.test(invite)) {
        label.textContent = 'Select link below';
        url.hidden = false;
        url.value = invite;
        url.focus();
        url.select();
      }
    }
    if (menu) write(count, 'Friends · ' + players.length + ' / 4');
    hide(panel, !tracking);
    write(toggle, spar.on ? 'Disable friendly fire' : 'Enable friendly fire');
    write(status, spar.on ? 'On' : 'Off');
    const tip = state.hand === 'constellation' ? 'E · Great Constellation' :
      state.hand === 'growth' && spar.on ? 'Aim at a friend to heal' :
      state.hand === 'chains' && !spar.on ? 'Chains need friendly fire' : '';
    hide(hint, !tip);
    if (tip) write(hint, tip);
    hide(vitals, !spar.on);
    const me = spar.health[spar.mine];
    shield?.sync(!!me && together && spar.on, me);
    let message = '';
    if (me && spar.on && tracking) {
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

    for (const marker of markers) marker.listed = false;
    for (const player of players) {
      const { seat } = player;
      const marker = markers[seat];
      if (!marker) continue;
      marker.listed = true;
      const name = friendName(player), mine = seat === spar.mine;
      if (menu) {
        write(marker.member, name);
        write(marker.role, !seat ? mine ? 'Host · You' : 'Host' : mine ? 'You' : '');
      }
      marker.body = !mine && models[seat]?.body;
      marker.meters = state.metersBySeat[seat];
      if (mine || !tracking) continue;
      write(marker.name, name);
      const other = spar.health[seat];
      hide(marker.rival, !spar.on || !other);
      if (spar.on && other) write(marker.rival, other.hp ? other.hp + ' HP' : 'Fallen');
    }
    for (const marker of markers) {
      if (!tracking) hide(marker.pin, true);
      if (menu) hide(marker.row, !marker.listed);
    }
    const wait = playing && !together;
    hide(waiting, !wait);
    if (wait) write(waiting, statusText || (!connected ? 'Connecting…' : paired ? 'Joining worlds…' :
      host ? 'Waiting for friends · Press P to invite' : 'Waiting for the host'));
  }

  function tick() {
    if (!tracking) return;
    const w = window.innerWidth * .5, h = window.innerHeight * .5;
    const em = Math.max(13, Math.min(24, .035 * h));
    const halfWidth = Math.min(10 * em, .46 * w), gap = em * 3.25;
    const bottom = Math.max(1, h - Math.max(3.6 * em, h * .19));
    placed.length = 0;
    for (const marker of markers) {
      const { body, meters, pin } = marker;
      if (!marker.listed || !body?.position || body.visible === false || !Number.isFinite(meters) ||
          !project(marker, view, camera, w, h, em, halfWidth, bottom, state.spar.on)) {
        hide(pin, true);
        continue;
      }
      hide(pin, false);
      // Stable seat order avoids swapping labels when friends stand in a
      // line. Only displace overlapping labels, preferring space overhead.
      const at = marker.y;
      let offset = Infinity;
      for (let step = 0; step <= placed.length * 2; step++) {
        const y = step === 0 ? at : placed[(step - 1) >> 1].y + (step % 2 ? -gap : gap);
        const change = Math.abs(y - at);
        if (y < marker.top || y > bottom || change >= offset) continue;
        let free = true;
        for (const other of placed) {
          if (Math.abs(marker.textAt - other.textAt) < halfWidth * 2 && Math.abs(y - other.y) < gap - .01) { free = false; break; }
        }
        if (free) { marker.y = y; offset = change; if (!change) break; }
      }
      placed.push(marker);
      pin.style.transform = 'translate3d(' + Math.round(w + marker.x) + 'px,' + Math.round(h + marker.y) + 'px,0)';
    }
  }
  function dispose() {
    disposed = true;
    clearTimeout(timer);
    shield?.remove();
    root.remove();
  }
  return { update, tick, dispose };
}
