// The game played on a phone, with nothing but the glass: asked for, « on fera ça avec joystick, un lock de camera par
// défaut », « joystick virtuel je veux dire » (2026-12-07).
//
// A stick under the left thumb, which comes to where the thumb is set down anywhere on the left of the screen, moves
// them (its tilt sets the speed; pushed well past its rim, they sprint). The right of the screen, dragged, is the look;
// and on it, by the right thumb, the buttons: the cast (held for more, as the left button of a mouse is), the second
// casting (the right button's), the jump, the dash, the eye held on a foe or let go, and the spell before and the
// spell after (of those carried; a medallion of the bar touched is that spell too: main.js). A button dragged from is the look too, so that a spell steered by the mouse (a cut drawn, a ward
// turned) is steered by the thumb that holds it. Top right, the pause.
//
// It is nothing until a finger is set on the screen: no part of it is made visible, and nothing of it is read, for
// whoever plays with a mouse or a pad. What it says goes into the one state input.js reads each frame (`read`), as a
// pad's does; main.js is told of the first touch and of the pause (`onTouch`, `onPause`), and says when it is to show.
//
//   ?touch=b   the buttons laid as a pad's four are, and not on an arc about the cast

/** The look: radians to a point of the screen dragged over, before Settings' own speed. */
const LOOK = 0.0052;
/** The stick: how far in it does nothing yet (of its radius); and how far out (of its radius) they sprint. */
const DEAD = 0.14, SPRINT = 1.42;
/** A button held: how far the thumb must go before it is the look (points of the screen). */
const SLOP = 9;

const SVG = (d, more = '') => `<svg viewBox="0 0 24 24" aria-hidden="true">${more}<path d="${d}"/></svg>`;
const GLYPH = {
  cast: SVG('M12 2.6 L13.9 10.1 L21.4 12 L13.9 13.9 L12 21.4 L10.1 13.9 L2.6 12 L10.1 10.1 Z'),
  alt: SVG('M12 6.6 L13.2 10.8 L17.4 12 L13.2 13.2 L12 17.4 L10.8 13.2 L6.6 12 L10.8 10.8 Z', '<circle cx="12" cy="12" r="9.2"/>'),
  jump: SVG('M5.5 13.5 L12 7 L18.5 13.5 M5.5 19 L12 12.5 L18.5 19'),
  dash: SVG('M5 5.5 L11.5 12 L5 18.5 M11.5 5.5 L18 12 L11.5 18.5'),
  lock: SVG('M12 1.8 V6 M12 18 V22.2 M1.8 12 H6 M18 12 H22.2', '<circle cx="12" cy="12" r="5.6"/><circle class="dot" cx="12" cy="12" r="1.3"/>'),
  prev: SVG('M14.5 5.5 L8 12 L14.5 18.5'),
  next: SVG('M9.5 5.5 L16 12 L9.5 18.5'),
  pause: SVG('M8.5 5.5 V18.5 M15.5 5.5 V18.5'),
};

/**
 * Where each button's middle is, from the bottom right corner of what is safe of the screen (points: [to the left, up]),
 * and how wide it is. `h`: the screen's height; `B`: the cast's width; `b`: the others'.
 */
const LAYS = {
  // (on an arc about the cast, as a thumb sweeps: the dash at its left, the jump over that, the second casting above;
  // and outside them the spell before and the spell after, and the eye's hold at the top)
  a(h, B, b) {
    const g = h * 0.022, cx = h * 0.07 + B / 2, cy = h * 0.085 + B / 2, r1 = B / 2 + b / 2 + g, r2 = r1 + b * 0.92 + g;
    const at = (r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
    return { cast: [cx, cy, B], dash: [...at(r1, 4), b], jump: [...at(r1, 49), b], alt: [...at(r1, 94), b], prev: [...at(r2, 24), b * 0.8], next: [...at(r2, 60), b * 0.8], lock: [...at(r2, 96), b * 0.8] };
  },
  // (as a pad's four: the cast at the right, the jump below, the dash at the left, the second casting above; over
  // them the spell before and the spell after; the eye's hold beside)
  b(h, B, b) {
    const s = b * 1.16, g = h * 0.02, d = s * 0.5 + s * 0.52 + g * 0.5, cx = h * 0.07 + s / 2 + d, cy = h * 0.075 + s / 2 + d;
    return { cast: [cx - d, cy, s * 1.12], jump: [cx, cy - d, s], dash: [cx + d, cy, s], alt: [cx, cy + d, s], prev: [cx + d * 0.62, cy + d * 2 + g, b * 0.8], next: [cx - d * 0.62, cy + d * 2 + g, b * 0.8], lock: [cx + d * 2 + g * 2, cy + d * 0.9, b * 0.8] };
  },
};

export function createTouch({ lay = 'a' } = {}) {
  const css = document.createElement('style');
  css.textContent = `
    #touch { position: fixed; inset: 0; z-index: 3; display: none; pointer-events: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; color: #f6ead0; }
    body.touch #touch.live { display: block; }
    body.menued #touch, body.titled #touch, body.booked #touch, body.shot #touch, body.launching #touch, body.filmed #touch { display: none !important; }
    #touch .zone { position: absolute; top: 0; bottom: 0; pointer-events: auto; touch-action: none; }
    #touch .zone.l { left: 0; width: 44%; }
    #touch .zone.r { left: 44%; right: 0; }
    #touch .base { position: absolute; left: 0; top: 0; width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1); border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid rgba(241, 217, 164, 0.42); background: radial-gradient(circle, rgba(17, 12, 34, 0.1) 40%, rgba(17, 12, 34, 0.42)); opacity: 0.55; transition: opacity 0.2s ease; pointer-events: none; }
    #touch .base.held { opacity: 1; }
    #touch .knob { position: absolute; left: 50%; top: 50%; width: 46%; height: 46%; margin: -23%; border-radius: 50%; box-sizing: border-box; background: radial-gradient(circle at 40% 35%, rgba(246, 234, 208, 0.5), rgba(241, 217, 164, 0.2) 70%);
      border: 1.5px solid rgba(241, 217, 164, 0.75); box-shadow: 0 0.4vh 1.4vh rgba(6, 4, 16, 0.5); }
    #touch .base.fast .knob { background: radial-gradient(circle at 40% 35%, #fff3c2, rgba(255, 195, 61, 0.55) 70%); border-color: #ffe2a0; box-shadow: 0 0 2vh rgba(255, 195, 61, 0.6); }
    #touch .b { position: absolute; display: grid; place-items: center; border-radius: 50%; box-sizing: border-box; pointer-events: auto; touch-action: none;
      background: rgba(17, 12, 34, 0.46); border: 1.5px solid rgba(241, 217, 164, 0.5); box-shadow: 0 0.3vh 1.2vh rgba(6, 4, 16, 0.4); transition: transform 0.08s ease, background 0.12s ease, border-color 0.12s ease; }
    #touch .b svg { width: 54%; height: 54%; fill: none; stroke: #f1d9a4; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; opacity: 0.9; pointer-events: none; }
    #touch .b svg .dot { fill: #f1d9a4; stroke: none; opacity: 0; }
    #touch .b.cast { background: rgba(17, 12, 34, 0.56); border-color: rgba(241, 217, 164, 0.72); }
    #touch .b.cast svg { width: 48%; height: 48%; }
    #touch .b.held { transform: scale(0.93); background: rgba(241, 217, 164, 0.3); border-color: #ffe2a0; }
    #touch .b.lit { border-color: #ffe2a0; background: rgba(255, 150, 70, 0.26); }
    #touch .b.lit svg .dot { opacity: 1; }
    #touch .b.pause { right: calc(2.4vh + env(safe-area-inset-right, 0px)); top: calc(2.4vh + env(safe-area-inset-top, 0px)); width: var(--p); height: var(--p); background: rgba(17, 12, 34, 0.3); border-color: rgba(241, 217, 164, 0.34); box-shadow: none; }
    body.touch #hint, body.touch #reset-tip, body.touch #grab, body.touch #book-tip { display: none !important; }
    body.touch #spells { z-index: 4; }
    body.touch #spells .spell { pointer-events: auto; touch-action: none; }
    /* (what is written of the spell in hand: at the top left, clear of the thumbs, and not beside the row where the buttons are) */
    body.touch #spells .side { left: calc(50% - 50vw + 3vh + env(safe-area-inset-left, 0px)); bottom: auto; top: calc(100% - 100vh + 6.4vh); width: min(74vh, 40vw); }
    body.touch { overscroll-behavior: none; touch-action: none; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
    #turn { position: fixed; inset: 0; z-index: 9; display: none; place-items: center; text-align: center; background: #150f29; color: #f1d9a4; font: 2.2vh/1.5 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.22em; text-transform: uppercase; }
    #turn svg { display: block; width: 16vw; height: 16vw; margin: 0 auto 3vh; fill: none; stroke: #f1d9a4; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; opacity: 0.85; }
    @media (orientation: portrait) { body.touch #turn { display: grid; } }`;
  document.head.appendChild(css);

  const root = document.createElement('div'); root.id = 'touch';
  const mk = (cls, html = '', k = null) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (k) e.dataset.k = k; root.appendChild(e); return e; };
  const zoneL = mk('zone l', '', 'stick'), zoneR = mk('zone r', '', 'look');
  const base = mk('base', '<div class="knob"></div>'), knob = base.firstChild;
  const B = {}; for (const k of ['alt', 'jump', 'dash', 'lock', 'prev', 'next', 'cast', 'pause']) B[k] = mk(`b ${k}`, GLYPH[k], k);
  const turn = document.createElement('div'); turn.id = 'turn';
  turn.innerHTML = '<div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="3" width="9" height="18" rx="1.8" opacity="0.4"/><rect x="3" y="7.5" width="18" height="9" rx="1.8"/><path d="M19.5 3.2 a4.2 4.2 0 0 1 2.3 3 M21.9 6.3 l-1.9 -0.5 M21.9 6.3 l0.5 -1.9"/></svg><span>Turn your phone sideways</span></div>';
  const mount = () => { document.body.appendChild(root); document.body.appendChild(turn); };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);

  // (laid out in points of the screen, and again whenever the screen changes)
  let R = 60, home = [0, 0];
  const safe = { r: 0, b: 0, l: 0 };
  const place = () => {
    const w = innerWidth, h = Math.min(innerHeight, w), clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
    const big = clampTo(h * 0.235, 70, 132), small = clampTo(h * 0.15, 46, 88);
    R = clampTo(h * 0.15, 46, 86);
    // (what a notch or a rounded corner takes: env() read through a probe, once a layout)
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(probe); const cs = getComputedStyle(probe); safe.r = parseFloat(cs.paddingRight) || 0; safe.b = parseFloat(cs.paddingBottom) || 0; safe.l = parseFloat(cs.paddingLeft) || 0; probe.remove();
    const L = (LAYS[lay] ?? LAYS.a)(h, big, small);
    for (const [k, [x, y, s]] of Object.entries(L)) { const e = B[k]; e.style.width = e.style.height = `${s.toFixed(1)}px`; e.style.right = `${(x - s / 2 + safe.r).toFixed(1)}px`; e.style.bottom = `${(y - s / 2 + safe.b).toFixed(1)}px`; }
    root.style.setProperty('--r', `${R.toFixed(1)}px`); root.style.setProperty('--p', `${clampTo(h * 0.105, 36, 60).toFixed(1)}px`);
    home = [safe.l + h * 0.1 + R * 1.25, innerHeight - safe.b - h * 0.1 - R * 1.25];
    if (!stick) rest();
  };

  const st = { on: false, last: -1e9, mx: 0, my: 0, far: 0, lx: 0, ly: 0 };
  const held = new Set(), hits = new Set(), ptrs = new Map();
  let stick = null, fitted = false;
  const rest = () => { base.style.transform = `translate(${home[0].toFixed(1)}px, ${home[1].toFixed(1)}px)`; knob.style.transform = ''; base.classList.remove('held', 'fast'); st.mx = st.my = st.far = 0; };
  const tilt = (p, x, y) => {
    let dx = (x - p.x0) / R, dy = (y - p.y0) / R; const far = Math.hypot(dx, dy);
    // (dragged far past its rim, the stick comes after the thumb, so that turning back answers at once)
    if (far > 1.7) { const over = (far - 1.7) * R / far; p.x0 += dx * over; p.y0 += dy * over; dx = (x - p.x0) / R; dy = (y - p.y0) / R; base.style.transform = `translate(${p.x0.toFixed(1)}px, ${p.y0.toFixed(1)}px)`; }
    const len = Math.hypot(dx, dy), k = len > 1 ? 1 / len : 1, live = len < DEAD ? 0 : Math.min(1, (len - DEAD) / (1 - DEAD)) / (len || 1);
    st.mx = dx * live; st.my = dy * live; st.far = len;
    knob.style.transform = `translate(${(dx * k * R * 0.62).toFixed(1)}px, ${(dy * k * R * 0.62).toFixed(1)}px)`;
    base.classList.toggle('fast', len > SPRINT);
  };
  const api = {
    /** Told of every finger set down, wherever (main.js: it is what is in hand now); of the pause's button; and of the spell before (-1) or after (1). */
    onTouch: null, onPause: null, onStep: null,
    /** Whether a finger has been on the screen and it is what is in hand. */
    get on() { return st.on; },
    /** Whether a finger was on the screen a moment ago: what a browser then makes of it as a mouse is not a mouse. */
    recent() { return performance.now() - st.last < 900; },
    /** It is what is in hand, or it is not (a key or a pad was). */
    use(v) {
      v = Boolean(v); if (v === st.on) return; st.on = v; document.body.classList.toggle('touch', v);
      // (the page is the screen's own size and stays so, to the edges of a screen with a notch: said once a finger has been on it)
      if (v && !fitted) { fitted = true; document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'); }
      if (v) place(); else api.clear();
    },
    /** Shown over the game, or not yet (before it is begun). */
    show(v) { root.classList.toggle('live', Boolean(v)); if (v) place(); },
    /** The eye is held on a foe, or not: its button says so. */
    lit(v) { B.lock.classList.toggle('lit', Boolean(v)); },
    /** Everything let go. */
    clear() { held.clear(); hits.clear(); ptrs.clear(); stick = null; st.lx = st.ly = 0; rest(); for (const e of Object.values(B)) e.classList.remove('held'); },
    /** The whole screen, and on its side, where the browser will. Only ever from a finger set down. */
    full() {
      try {
        const el = document.documentElement, go = el.requestFullscreen ?? el.webkitRequestFullscreen;
        if (go && !document.fullscreenElement) Promise.resolve(go.call(el, { navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
      } catch { /* not allowed here: it is played as it stands */ }
    },
    /**
     * Into the frame's state (input.js), after the keys and the mouse: `speed`, Settings' speed of looking; `invert`,
     * 1 up and down, 2 left and right. The cast is always said (held or not) while this is what is in hand.
     */
    read(s, speed = 1, invert = 0) {
      if (!st.on) return;
      if (Math.abs(st.mx) + Math.abs(st.my) > 0.001) { s.move = { x: st.mx, y: -st.my }; s.walk = false; s.device = 'pad'; if (st.far > SPRINT) s.sprint = true; }
      s.look.x += st.lx * LOOK * speed * (invert & 2 ? -1 : 1); s.look.y += st.ly * LOOK * speed * (invert & 1 ? -1 : 1); st.lx = st.ly = 0;
      s.cast = held.has('cast');
      if (held.has('alt')) s.strafe = true;
      if (hits.has('jump')) s.jump = true;
      if (held.has('jump')) s.jumpHeld = true;
      if (hits.has('dash')) s.dash = true;
      if (hits.has('lock')) s.lock = true;
      if (hits.size || held.size || stick) s.any = true;
      hits.clear();
    },
  };

  const down = (e) => {
    if (e.pointerType !== 'touch') return;
    const el = e.target.closest?.('[data-k]'); if (!el || !root.contains(el)) return;
    e.preventDefault();
    const k = el.dataset.k;
    if (k === 'pause') { api.clear(); api.onPause?.(); return; }
    if (k === 'prev' || k === 'next') api.onStep?.(k === 'next' ? 1 : -1);
    if (k === 'stick') { if (stick !== null) return; stick = e.pointerId; }
    try { el.setPointerCapture(e.pointerId); } catch { /* gone already */ }
    const p = { k, el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, look: k === 'look' };
    ptrs.set(e.pointerId, p);
    if (k === 'stick') { base.style.transform = `translate(${p.x0.toFixed(1)}px, ${p.y0.toFixed(1)}px)`; base.classList.add('held'); tilt(p, p.x, p.y); }
    else if (k !== 'look') { held.add(k); hits.add(k); el.classList.add('held'); }
  };
  const move = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    e.preventDefault();
    if (p.k === 'stick') { tilt(p, e.clientX, e.clientY); return; }
    // (a button's thumb is the look once it has gone a little way: from there on, every point of it)
    if (!p.look && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > SLOP) { p.look = true; p.x = e.clientX; p.y = e.clientY; }
    if (p.look) { st.lx += e.clientX - p.x; st.ly += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; }
  };
  const up = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    ptrs.delete(e.pointerId);
    if (p.k === 'stick') { stick = null; rest(); }
    else if (p.k !== 'look') { held.delete(p.k); p.el.classList.remove('held'); }
  };
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(ev, up);
  // (a finger on the game is the game's: no page scrolled, pinched or held for a menu, and no mouse made of it)
  for (const ev of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  // (when a finger was last down is known before anyone else hears of it; what is made of it, only if no one above
  // kept it to themselves, as the choice of tongue does)
  for (const ev of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (e.pointerType === 'touch') st.last = performance.now(); }, true);
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') api.onTouch?.(e); });
  for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, () => { st.last = performance.now(); }, { capture: true, passive: true });
  addEventListener('resize', () => { if (st.on) place(); });
  addEventListener('orientationchange', () => { if (st.on) setTimeout(place, 250); });
  return api;
}
