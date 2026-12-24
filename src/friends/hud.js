import { Vector3 } from 'three';
import { LIFE, WARD } from './duo.js';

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
      position: absolute; left: 50%; top: 4vh; transform: translateX(-50%);
      opacity: .83; font-style: italic; letter-spacing: .055em; white-space: nowrap;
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
    #friend-hud .spar { position: absolute; top: 18.4vh; left: 2.45vh; min-width: 13.5em; }
    #friend-hud .mode, #friend-hud .ward {
      color: #ffedc5; font-size: .82em; text-transform: uppercase; letter-spacing: .12em;
      text-shadow: 1px 1px 3px #1c0b16, 0 0 4px #140927;
    }
    #friend-hud .mode { margin-bottom: .55em; }
    #friend-hud kbd { font: bold 1em Georgia, serif; padding: .03em .34em; background: #171329bd;
      border: 1px solid #f7dd9c; border-radius: .32em; margin-right: .35em; }
    #friend-hud .life { font-size: 1.02em; margin: .3em 0; font-variant-numeric: tabular-nums; }
    #friend-hud .life b { color: #ffedc5; margin-left: .55em; }
    #friend-hud .track { width: 12.8em; height: .45em; background: #190f22db; border: 1px solid #ebc07e;
      box-shadow: 0 1px 4px #130e24; border-radius: 1em; overflow: hidden; }
    #friend-hud .track i { display: block; height: 100%; background: linear-gradient(#ff8d78, #cc3552);
      transform-origin: left; transition: transform .14s; }
    #friend-hud .track.mana { margin: .28em 0 .5em; height: .28em; }
    #friend-hud .mana i { background: #8ae9fc; }
    #friend-hud .notice { position: absolute; top: 59%; left: 50%; transform: translateX(-50%);
      color: #ffedc5; font-size: 1.35em; font-style: italic; padding: .24em 2em;
      background: linear-gradient(90deg, transparent, #130e24ac 27%, #130e24ac 73%, transparent); }
    #friend-hud .rival { color: #ffe2a0; font-weight: bold; }
    @media (max-height: 480px) { #friend-hud .spar { top: 22vh; font-size: .87em; } }
  </style>
  <div class="spar" hidden>
    <div class="mode"></div>
    <div class="hint" hidden>Chains need friendly fire</div>
    <div class="vitals">
      <div class="life">Health <b></b></div>
      <div class="track"><i></i></div>
      <div class="track mana"><i></i></div>
      <div class="ward"></div>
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
  const life = find('.life b'), hp = find('.track i'), shield = find('.mana i'), ward = find('.ward');
  const rival = find('.rival'), notice = find('.notice'), hint = find('.hint');
  const write = (el, str) => { if (el.textContent !== str) el.textContent = str; };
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
    toggle.hidden = !host || !together;
    panel.hidden = !tracking;
    write(toggle, spar.on ? 'Disable friendly fire' : 'Enable friendly fire');
    write(status, spar.on ? 'On' : 'Off');
    hint.hidden = spar.on || state.hand !== 'chains';
    rival.hidden = vitals.hidden = !spar.on;
    notice.hidden = !tracking || !spar.on;
    if (spar.on && tracking) {
      const me = spar.health[spar.mine], other = spar.health[1-spar.mine];
      write(life, me.hp + ' / ' + LIFE);
      write(rival, other.hp ? other.hp + ' HP' : 'Fallen');
      hp.style.transform = 'scaleX(' + me.hp / LIFE + ')';
      shield.style.transform = 'scaleX(' + me.ward / WARD + ')';
      write(ward, me.ward ? 'Hold F · Shield ' + me.ward : 'Shield recharging');
      const message = !me.hp ? 'Returning in ' + Math.ceil(me.down) : spar.notice ||
        (me.bound ? 'Chained' : me.safe ? 'Protected' : '');
      notice.hidden = !message;
      write(notice, message);
    }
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
    // Leave space for the spell row and keyboard hints in the top corners.
    const corner = Math.max(0, Math.min(1, (Math.abs(x) - w + h * .78) / (h * .31)));
    const top = -limitY + corner * h * .25;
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
    const opacity = meters >= 3.2 ? '1' : ((meters - 1.8) / 1.4).toFixed(2);
    if (pin.style.opacity !== opacity) pin.style.opacity = opacity;
    pin.style.transform = `translate3d(${Math.round(w + x)}px,${Math.round(h + y)}px,0)`;
  }

  function dispose() {
    disposed = true;
    clearTimeout(timer);
    root.remove();
  }
  return { update, tick, dispose };
}
