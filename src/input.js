// Keyboard, mouse and gamepad, read once a frame into one plain state.
//   move: {x, y} (x right, y forward, length 0..1), walk, sprint, strafe (held),
//   jump (pressed this frame), look: {x, y} (radians this frame), zoom (wheel steps this frame)
import { binds as defaultBinds } from './binds.js';
import { padNow } from './pads.js';

export class Input {
  constructor(el, { pads = true, binds = defaultBinds, own = () => true, duel = false } = {}) {
    this.el = el;
    this.binds = binds;
    this.pads = pads; // off in headless checks: this PC's real gamepad shows up in headless browsers too
    this.duelMode = Boolean(duel);
    this.padInvertOf = null;
    this.groundedOf = () => true;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, wheel: 0, right: false, drag: false };
    this.walkToggle = false;
    this.pad = { a: false, b: false, x: false, y: false, lb: false, rb: false, lt: false, rt: false, select: false, start: false, any: false, l3: false, r3: false, dup: false, ddown: false, dleft: false, dright: false, sprint: false, aFor: 0, flyIn: 0, yDiveFor: 0, diveIn: 0, selFor: 0, selDone: false, navX: 0, navY: 0, navXt: 0, navYt: 0 };
    this.padLook = 1;    // how fast the right stick turns the view, as a part of how it was made
    this.hush = false;   // buttons held from before (a menu was up) do nothing until all are let go
    this.sensitivity = 0.0022;
    this.override = null; // scripted input for captures
    this.lockable = true;
    this.touch = null;   // a phone's screen (touch.js), where there is one: what it says is read after the keys
    const typing = () => document.activeElement?.tagName === 'INPUT';
    const down = (e) => {
      if (typing() || !own()) return;
      if (binds.boundKeyboardCodes().has(e.code) || ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'AltRight'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
      if (e.code === 'CapsLock' && !e.repeat && !binds.isBound(e.code)) this.walkToggle = !this.walkToggle;
    };
    const up = (e) => this.keys.delete(e.code);
    addEventListener('keydown', down);
    addEventListener('keyup', up);
    addEventListener('blur', () => this.clear());
    el.addEventListener('mousedown', (e) => {
      if (e.button === 1) e.preventDefault();
      if (!own()) return;
      if (e.button === 2) this.mouse.right = true;
      if (e.button >= 0 && e.button <= 4 && (document.pointerLockElement === el || this.mouse.right)) {
        const code = `Mouse${e.button}`;
        if (!this.keys.has(code)) this.pressed.add(code);
        this.keys.add(code);
        if (e.button > 2) e.preventDefault();
      }
      // a click locks the mouse for looking, except while a panel or the replay wants the mouse
      if (e.button === 0 && this.lockable && document.pointerLockElement !== el && !this.touch?.recent()) el.requestPointerLock?.()?.catch?.(() => {});
    });
    addEventListener('mouseup', (e) => { this.keys.delete(`Mouse${e.button}`); if (e.button === 2) this.mouse.right = false; });
    el.addEventListener('auxclick', (e) => { if (e.button === 1 || e.button > 2) e.preventDefault(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === el || this.mouse.right) { this.mouse.x += e.movementX; this.mouse.y += e.movementY; }
    });
    el.addEventListener('wheel', (e) => { this.mouse.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
  }

  clear() {
    this.keys.clear();
    this.pressed.clear();
    this.mouse.x = this.mouse.y = this.mouse.wheel = 0;
    this.mouse.right = false;
  }

  held(action) { for (const code of this.keys) if (this.binds.matches(action, code)) return true; return false; }
  hit(action) { for (const code of this.pressed) if (this.binds.matches(action, code)) return true; return false; }

  read(dt) {
    if (this.override) return this.override(dt);
    let x = Number(this.held('right')) - Number(this.held('left'));
    let y = Number(this.held('forward')) - Number(this.held('back'));
    let len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    const s = {
      move: { x, y },
      walk: this.walkToggle !== this.held('walk'),
      sprint: this.held('dash'),
      strafe: this.held('altCast'),
      jump: this.hit('jump'), jumpHeld: this.held('jump'),
      dive: this.hit('dive'), diveHeld: this.held('dive'),
      // (the sandbox: Shift pressed is a dash, and held on is a sprint; a duel reads its own keys)
      dash: this.hit('dash'), resetHold: 0,
      // (the mouse turned about, if they have asked for it (Settings): `invertOf` says how, for the view they are in now: 1 up and down, 2 left and right, 3 both)
      look: { x: this.mouse.x * this.sensitivity * ((this.invertOf?.() ?? 0) & 2 ? -1 : 1), y: this.mouse.y * this.sensitivity * ((this.invertOf?.() ?? 0) & 1 ? -1 : 1) },
      zoom: this.mouse.wheel,
      padZoom: 0, padZoomStep: 0, padBook: false, padAlly: false, padBurden: false, padUi: null, padDomain: -1,
      device: 'keyboard',
      // (from a pad only: the cast held, a step to the next spell or the last, pause pressed, any button down;
      // the view changed; and the duel's own buttons, `duel`: fire, ward and frost held, the rest pressed this frame)
      cast: null, spell: 0, pause: false, any: false, view: false, duel: null, lock: this.hit('lock'),
      // (the book of spells: `bookHit`, Tab struck this frame, which opens it or shuts it; `mouse`, how far the mouse
      // itself has gone this frame, whatever the looking is set to: the book's point of light goes by it)
      bookHit: this.hit('book'), bookHeld: this.held('book'), mouse: { x: this.mouse.x, y: this.mouse.y },
    };
    this.mouse.x = this.mouse.y = this.mouse.wheel = 0;
    this.pressed.clear();
    // (a phone: the stick and the buttons on its screen, and the look dragged over it)
    if (this.touch?.on) this.touch.read(s, this.sensitivity / 0.0022 * (this.touchLook ?? 1), this.invertOf?.() ?? 0, dt);

    // gamepad: left stick moves (its tilt sets the speed), right stick looks, pressing the left stick sprints, the
    // bottom button jumps, the right trigger casts, the shoulders change spell, Start pauses
    const pad = this.pads ? padNow() : null;
    if (pad) {
      const dz = (v) => (Math.abs(v) < 0.15 ? 0 : Math.sign(v) * (Math.abs(v) - 0.15) / 0.85);
      let px = dz(pad.axes[0] ?? 0), py = -dz(pad.axes[1] ?? 0);
      const pl = Math.hypot(px, py);
      if (pl > 1) { px /= pl; py /= pl; }
      const btn = (i) => !!pad.buttons[i]?.pressed;
      if (pl > 0.01) { s.move = { x: px, y: py }; s.device = 'pad'; s.walk = false; }
      const rx = dz(pad.axes[2] ?? 0), ry = dz(pad.axes[3] ?? 0);
      const pi = this.padInvertOf?.() ?? 0;
      s.look.x += rx * Math.abs(rx) * 3.2 * dt * this.padLook * (pi & 2 ? -1 : 1);
      s.look.y += ry * Math.abs(ry) * 2.2 * dt * this.padLook * (pi & 1 ? -1 : 1);
      // (buttons that were down when a menu went: nothing is made of them until every one is let go)
      const held = pad.buttons.some((b, i) => i !== 16 && (b.pressed || b.value > 0.4));
      if (this.hush && !held) this.hush = false;
      if (this.hush) {
        this.pad.aFor = this.pad.flyIn = this.pad.yDiveFor = this.pad.diveIn = this.pad.selFor = 0;
        this.pad.selDone = false;
        s.any = true;
        if (rx || ry || pl > 0.01) s.device = 'pad';
        return s;
      }
      const a = btn(0), b = btn(1), x = btn(2), y = btn(3), lb = btn(4), rb = btn(5), sel = btn(8), start = btn(9), l3 = btn(10), r3 = btn(11), dup = btn(12), ddown = btn(13), dleft = btn(14), dright = btn(15);
      const lt = (pad.buttons[6]?.value ?? 0) > 0.4, rt = (pad.buttons[7]?.value ?? 0) > 0.4;
      const hit = (now, key) => now && !this.pad[key];
      const aHit = hit(a, 'a'), bHit = hit(b, 'b'), xHit = hit(x, 'x'), yHit = hit(y, 'y'), lbHit = hit(lb, 'lb'), rbHit = hit(rb, 'rb');
      const selHit = hit(sel, 'select'), startHit = hit(start, 'start'), l3Hit = hit(l3, 'l3'), r3Hit = hit(r3, 'r3');
      const dupHit = hit(dup, 'dup'), ddownHit = hit(ddown, 'ddown'), dleftHit = hit(dleft, 'dleft'), drightHit = hit(dright, 'dright');
      const rtHit = hit(rt, 'rt');
      if (l3Hit) {
        if (this.duelMode && !this.groundedOf()) s.dive = true;
        else this.pad.sprint = !this.pad.sprint;
      }
      if (pl < 0.2) this.pad.sprint = false;
      if (this.pad.sprint) s.sprint = true;
      s.cast = rt;
      if (rbHit) s.spell = 1; else if (lbHit) s.spell = -1;
      if (startHit) s.pause = true;
      s.any = pad.buttons.some((bt, i) => i !== 16 && bt.pressed);
      if (aHit) s.jump = true;
      if (a) s.jumpHeld = true;
      if (!this.duelMode) {
        if (a) { this.pad.aFor += dt; if (this.pad.aFor > 0.24 && (this.pad.flyIn -= dt) <= 0) { this.pad.flyIn = 0.16; s.dash = true; } }
        else { this.pad.aFor = 0; this.pad.flyIn = 0; }
      }
      if (lt) s.strafe = true;
      if (dup) s.padZoom -= 4 * dt;
      if (ddown) s.padZoom += 4 * dt;
      s.padZoomStep = (ddownHit ? 1 : 0) - (dupHit ? 1 : 0);
      s.padAlly = dleftHit;
      s.padBurden = drightHit;
      // A duel: the right trigger is a dash, the left the ward; the right shoulder is fire (let go at once,
      // lightning), the left frost while held; of the four on the right, the left one a wall and the top one an explosion.
      s.duel = { fire: rb, ward: lt, frost: lb, dash: rtHit, wall: xHit, blast: yHit };
      // (the right one of the four: a dash, in the sandbox)
      if (bHit) s.dash = true;
      if (this.duelMode) {
        if (r3Hit || selHit) s.view = true;
      } else {
        if (y) s.diveHeld = true;
        if (yHit && !this.groundedOf()) { s.dive = true; this.pad.yDiveFor = 0; this.pad.diveIn = 0.16; }
        else if (y && !this.groundedOf()) { this.pad.yDiveFor += dt; if (this.pad.yDiveFor > 0.24 && (this.pad.diveIn -= dt) <= 0) { this.pad.diveIn = 0.16; s.dive = true; } }
        else { this.pad.yDiveFor = 0; this.pad.diveIn = 0; }
        if (sel) {
          this.pad.selFor += dt;
          if (this.pad.selFor >= 0.5 && !this.pad.selDone) { s.reset = true; this.pad.selDone = true; }
        } else {
          if (this.pad.select && !this.pad.selDone) s.view = true;
          this.pad.selFor = 0; this.pad.selDone = false;
        }
        s.resetHold = this.pad.selDone ? 0 : Math.min(1, this.pad.selFor / 0.5);
        if (r3Hit) s.lock = true;
        if (xHit) s.padBook = true;
      }
      const nx = dleft || (pad.axes[0] ?? 0) < -0.6 ? -1 : dright || (pad.axes[0] ?? 0) > 0.6 ? 1 : 0;
      const ny = dup || (pad.axes[1] ?? 0) < -0.6 ? -1 : ddown || (pad.axes[1] ?? 0) > 0.6 ? 1 : 0;
      let navX = 0, navY = 0;
      if (nx !== this.pad.navX) { this.pad.navXt = 0; navX = nx; }
      else if (nx) { this.pad.navXt += dt; if (this.pad.navXt > 0.34) { this.pad.navXt -= 0.11; navX = nx; } }
      if (ny !== this.pad.navY) { this.pad.navYt = 0; navY = ny; }
      else if (ny) { this.pad.navYt += dt; if (this.pad.navYt > 0.34) { this.pad.navYt -= 0.11; navY = ny; } }
      this.pad.navX = nx; this.pad.navY = ny;
      s.padUi = { nav: navX || navY ? { x: navX, y: navY } : null, ok: aHit, back: bHit, alt: xHit, leaf: (rbHit ? 1 : 0) - (lbHit ? 1 : 0) };
      s.padDomain = aHit ? 0 : bHit ? 1 : xHit ? 2 : yHit ? 3 : lbHit ? 4 : -1;
      Object.assign(this.pad, { a, b, x, y, lb, rb, lt, rt, select: sel, start, l3, r3, dup, ddown, dleft, dright });
      if (rx || ry || pl > 0.01 || s.any) s.device = 'pad';
    } else {
      this.pad.navX = 0; this.pad.navY = 0; this.pad.navXt = 0; this.pad.navYt = 0; this.pad.aFor = 0; this.pad.flyIn = 0; this.pad.yDiveFor = 0; this.pad.diveIn = 0; this.pad.selFor = 0; this.pad.selDone = false;
      Object.assign(this.pad, { a: false, b: false, x: false, y: false, lb: false, rb: false, lt: false, rt: false, select: false, start: false, l3: false, r3: false, dup: false, ddown: false, dleft: false, dright: false });
    }
    return s;
  }
}
