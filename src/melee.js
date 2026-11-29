// Melee: the staff as a weapon, and the fists. Tab goes from spells to this and back; its own bar takes the place of
// the spells'. Made after the fighters of Jujutsu Kaisen (Yuji's fists, Maki's and Toji's weapons) and fought as
// Devil May Cry is: strings of blows, a launcher and blows in the air, specials, a style that climbs as the blows
// vary and falls when they stop or you are struck.
//
//   Left button   the string: two slashes, a thrust, a smash that throws (in the air: two slashes and a blow down).
//                 Pressed again as a blow lands, the next follows; wait, and it starts again.
//   Right button  the launcher: the staff brought up under them, both of you into the air.
//   1  Divergent Fist   a punch, and a moment later a second impact through the same place.
//   2  Black Flash      gathered; press the left button as the ring closes and it is a Black Flash: two and a half
//                       times the blow, black and red, the world stopped. Miss the moment and it is a plain heavy punch.
//   3  Stinger          a thrust that carries you to them, fast and far.
//   4  Playful Cloud    the staff spun about you, striking all round, then a last blow.
//   5  Chain            a chain thrown that drags them to you.
//
// Every blow that lands: hit-stop (the world held for a few hundredths of a second), impact frames, a shake, sparks,
// a trail where the staff went. Each special waits after it is used (its time shown on its slot).
import * as THREE from 'three';

const REACH = 3.9, LOCK = 16, GAP = 0.55;
/** The string on the ground, and in the air. Each: its pose, how long, when it lands (s), what it takes, how hard it throws (m/s) and how high, how far it carries you toward them (m/s). */
const GROUND = [
  { pose: 'swing', dur: 0.3, at: 0.13, dmg: 5, push: 1.2, lunge: 14 },
  { pose: 'swing2', dur: 0.3, at: 0.13, dmg: 5, push: 1.2, lunge: 14 },
  { pose: 'thrust', dur: 0.34, at: 0.15, dmg: 6, push: 1.8, lunge: 16 },
  { pose: 'smash', dur: 0.5, at: 0.24, dmg: 11, push: 17, up: 6, lunge: 12, frames: 0.09, big: true },
];
const AIR = [
  { pose: 'swing', dur: 0.28, at: 0.12, dmg: 5, push: 0.8, hold: true, lunge: 12 },
  { pose: 'swing2', dur: 0.28, at: 0.12, dmg: 5, push: 0.8, hold: true, lunge: 12 },
  { pose: 'smash', dur: 0.45, at: 0.2, dmg: 10, push: 6, up: -18, lunge: 4, frames: 0.09, big: true },
];
const LAUNCH = { pose: 'up', dur: 0.45, at: 0.17, dmg: 7, push: 2, up: 13, jump: 11.5, lunge: 6, frames: 0.06, name: 'launcher' };
/** The specials, on 1 to 5: what each is called, how long it waits after (s), its colour. */
export const MOVES = [
  { key: 'divergent', name: 'Divergent Fist', wait: 4, colour: '#7fd4ff' },
  { key: 'flash', name: 'Black Flash', wait: 6, colour: '#ff2a2a' },
  { key: 'stinger', name: 'Stinger', wait: 3, colour: '#ffd27a' },
  { key: 'cloud', name: 'Playful Cloud', wait: 8, colour: '#b9f0c8' },
  { key: 'chain', name: 'Chain', wait: 6, colour: '#c9c2b8' },
];
const RANKS = [[0, 'D', 'Dope'], [12, 'C', 'Crazy'], [28, 'B', 'Badass'], [48, 'A', 'Apocalyptic'], [72, 'S', 'Savage'], [100, 'SS', 'Sick Skills'], [135, 'SSS', 'Smokin\' Sexy Style']];

export function createMelee({ world, fx, camera, walker, heard, sigils, impact, onToggle }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  // ---- the bar, the style, the ring of the Black Flash ----
  const css = `
    #melee { position: fixed; left: 24px; top: 22px; display: none; gap: 10px; z-index: 19; font: 600 11px Georgia, serif; color: #f4ecd8; letter-spacing: .1em; }
    #melee.on { display: flex; }
    #melee .mv { position: relative; width: 62px; height: 62px; border-radius: 50%; background: radial-gradient(#1a1410, #0b0806); box-shadow: 0 0 0 2px var(--c), 0 2px 10px #000a; display: grid; place-items: center; text-align: center; font-size: 8.5px; line-height: 1.15; text-transform: uppercase; overflow: hidden; }
    #melee .mv i { position: absolute; bottom: -2px; left: 50%; transform: translateX(-50%); font-style: normal; background: #0b0806; border-radius: 9px; padding: 1px 6px; box-shadow: 0 0 0 1px var(--c); font-size: 10px; }
    #melee .mv b { position: absolute; inset: 0; border-radius: 50%; font-size: 15px; display: grid; place-items: center; color: #fff; text-shadow: 0 1px 3px #000; }
    #meleeName { position: fixed; left: 26px; top: 96px; display: none; z-index: 19; font: 600 15px Georgia, serif; letter-spacing: .3em; color: #f4ecd8; text-transform: uppercase; text-shadow: 0 1px 4px #000a; }
    #meleeName.on { display: block; }
    #style { position: fixed; right: 34px; top: 42%; z-index: 19; text-align: right; font: 700 italic 64px Georgia, serif; color: #fff; text-shadow: 0 0 18px #c0101a, 0 3px 6px #000; opacity: 0; transition: opacity .25s; pointer-events: none; }
    #style small { display: block; font: 600 italic 15px Georgia, serif; letter-spacing: .12em; }
    #style .hits { font: 700 20px Georgia, serif; font-style: normal; color: #ffd27a; }
    #style .bar { height: 4px; background: #fff3; margin-top: 6px; } #style .bar div { height: 100%; background: #ff3b3b; }
    #flashRing { position: fixed; left: 50%; top: 50%; width: 200px; height: 200px; margin: -100px 0 0 -100px; border-radius: 50%; border: 3px solid #ff2a2a; box-shadow: 0 0 18px #ff2a2a; opacity: 0; pointer-events: none; z-index: 19; }
    #flashCore { position: fixed; left: 50%; top: 50%; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; border: 2px solid #fff; opacity: 0; pointer-events: none; z-index: 19; }
    #bigText { position: fixed; left: 0; right: 0; top: 30%; text-align: center; font: 900 italic 54px Georgia, serif; color: #000; -webkit-text-stroke: 2px #ff2a2a; text-shadow: 0 0 30px #ff2a2a; opacity: 0; transition: opacity .3s; pointer-events: none; z-index: 21; letter-spacing: .08em; }
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const bar = document.createElement('div'); bar.id = 'melee';
  const slots = MOVES.map((m, i) => { const d = document.createElement('div'); d.className = 'mv'; d.style.setProperty('--c', m.colour); d.innerHTML = `<span>${m.name}</span><b></b><i>${i + 1}</i>`; bar.appendChild(d); return d.querySelector('b'); });
  const nameEl = document.createElement('div'); nameEl.id = 'meleeName'; nameEl.textContent = 'Melee · Tab';
  const styleEl = document.createElement('div'); styleEl.id = 'style'; styleEl.innerHTML = '<span class="r">D</span><small class="w"></small><span class="hits"></span><div class="bar"><div></div></div>';
  const ring = document.createElement('div'); ring.id = 'flashRing'; const core = document.createElement('div'); core.id = 'flashCore';
  const big = document.createElement('div'); big.id = 'bigText';
  for (const e of [bar, nameEl, styleEl, ring, core, big]) document.body.appendChild(e);
  const rEl = styleEl.querySelector('.r'), wEl = styleEl.querySelector('.w'), hEl = styleEl.querySelector('.hits'), sBar = styleEl.querySelector('.bar div');

  const hooks = { rival: null };
  const wait = MOVES.map(() => 0);
  let on = false, act = null, queued = false, combo = 0, airCombo = 0, since = 9, stopT = 0, shake = 0, stylePts = 0, hits = 0, hitT = 9, lastKinds = [], bigT = 0;
  let downWas = false, altWas = false;
  const keys = new Set();
  const tmp = V(), tmp2 = V();

  addEventListener('keydown', (e) => {
    if (e.code === 'Tab') { e.preventDefault(); api.toggle(); return; }
    if (!on) return;
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
    if (n >= 0) keys.add(n);
  });

  /** Who it is aimed at: the rival, if near enough and before them. */
  function target() {
    const r = hooks.rival; if (!r?.present) return null;
    tmp.set(r.feet.x - walker.feet.x, 0, r.feet.z - walker.feet.z);
    const d = tmp.length(); if (d > LOCK) return null;
    camera.getWorldDirection(tmp2); tmp2.y = 0; tmp2.normalize();
    return d < 4 || tmp.normalize().dot(tmp2) > 0.2 ? r : null;
  }
  const chest = (r, out) => out.set(r.feet.x, r.feet.y + 1.1, r.feet.z);
  const me = (out) => out.set(walker.feet.x, walker.feet.y + 1.1, walker.feet.z);
  /** Which way they face: toward the one locked on, else the way they look. */
  function facing(out) {
    const r = target();
    if (r) return out.set(r.feet.x - walker.feet.x, 0, r.feet.z - walker.feet.z).normalize();
    camera.getWorldDirection(out); out.y = 0; return out.normalize();
  }

  function start(m, extra = {}) {
    act = { ...m, ...extra, t: 0, landed: false, dir: facing(V()) };
    heard?.('cleave', { what: 'draw' });
  }
  /** The style: so many points for a blow, fewer for the same blow again and again. */
  function score(kind, pts) {
    const same = lastKinds.filter((k) => k === kind).length;
    stylePts += pts * (same >= 2 ? 0.4 : same === 1 ? 0.75 : 1.15);
    lastKinds.push(kind); if (lastKinds.length > 3) lastKinds.shift();
    hits++; hitT = 0;
  }
  /** A blow lands on them (or does not, if they are not there). */
  function land(m, power = 1) {
    const r = target(); if (!r) return false;
    chest(r, tmp); const d = tmp.distanceTo(me(tmp2));
    if (d > (m.reach ?? REACH) + 0.6) return false;
    const n = Math.round(m.dmg * power), dir = act?.dir ?? facing(V());
    r.warded?.(n, null, 0);
    const v = V().copy(dir).multiplyScalar(m.push * power); v.y = m.up ?? (m.hold ? 3.5 : 1.5);
    r.knock?.(v);
    if (m.hold) walker.vel.y = Math.max(walker.vel.y, 2.2);
    // hit-stop, impact frames, a shake, sparks
    stopT = Math.max(stopT, m.big || power > 1 ? 0.12 : 0.055);
    impact?.hit(tmp.clone(), m.frames ?? 0.035);
    shake = Math.max(shake, m.big ? 0.9 : 0.35);
    for (let k = 0; k < (m.big ? 40 : 18); k++) fx.spawn({ kind: 1, x: tmp.x, y: tmp.y, z: tmp.z, vx: dir.x * 8 + rnd(7), vy: rnd(6), vz: dir.z * 8 + rnd(7), life: 0.2 + 0.3 * Math.random(), size: [0.07, 0.02], colour: Math.random() < 0.5 ? [1, 0.95, 0.8] : [1, 0.6, 0.3], drag: 3 });
    fx.spawn({ kind: 6, x: tmp.x, y: tmp.y, z: tmp.z, life: 0.1, size: [0.4, m.big ? 3 : 1.6], colour: [1, 0.9, 0.7], alpha: 0.8 });
    heard?.('hitSoft');
    if (m.big) heard?.('golem', { what: 'slam', x: tmp.x, z: tmp.z });
    score(m.pose, m.dmg * power);
    return true;
  }
  /** Where the staff's head is, as a blow is struck: an arc before them, for its trail. */
  function trail(m, u) {
    const dir = act.dir, side = V(-dir.z, 0, dir.x), c = me(V());
    let a = 0, h = 0;
    if (m.pose === 'swing') a = THREE.MathUtils.lerp(1.4, -1.4, u); else if (m.pose === 'swing2') a = THREE.MathUtils.lerp(-1.4, 1.4, u);
    else if (m.pose === 'up') h = THREE.MathUtils.lerp(-1, 1.6, u); else if (m.pose === 'smash') h = THREE.MathUtils.lerp(1.8, -0.9, u); else if (m.pose === 'spin') a = u * Math.PI * 6;
    else return;
    const r = 1.7;
    const p = c.addScaledVector(dir, Math.cos(a) * r * (m.pose === 'spin' ? 1 : 0.9)).addScaledVector(side, Math.sin(a) * r).add(V(0, h, 0));
    for (let k = 0; k < 3; k++) fx.spawn({ kind: 3, x: p.x + rnd(0.08), y: p.y + rnd(0.08), z: p.z + rnd(0.08), life: 0.16, size: [0.12, 0.04], colour: act.colour ?? [0.85, 0.95, 1] });
  }

  const api = {
    get on() { return on; },
    /** The world held still for an instant as a blow lands. */
    get pace() { return stopT > 0 ? 0.06 : 1; },
    get shake() { return shake; },
    /** What their figure is doing: { pose, u } or nothing. */
    get anim() { return act ? { pose: act.pose, u: Math.min(1, act.t / act.dur) } : null; },
    set rival(r) { hooks.rival = r; },
    toggle() {
      on = !on; act = null; keys.clear();
      bar.classList.toggle('on', on); nameEl.classList.toggle('on', on);
      onToggle?.(on);
      heard?.('zoltraak', { what: 'begin' });
    },
    /** They were struck: their style falls. */
    struck() { stylePts *= 0.4; hits = 0; },
    clear() { act = null; stylePts = 0; hits = 0; combo = 0; for (let i = 0; i < wait.length; i++) wait[i] = 0; },
    /** Each frame: the buttons as they are (down, alt), with the world's step and the wall clock's. */
    update(dt, realDt, down, alt) {
      stopT = Math.max(0, stopT - realDt); shake = Math.max(0, shake - realDt * 3);
      for (let i = 0; i < wait.length; i++) { wait[i] = Math.max(0, wait[i] - realDt); slots[i].textContent = wait[i] > 0 ? Math.ceil(wait[i]) : ''; slots[i].style.background = wait[i] > 0 ? `conic-gradient(#000b ${(wait[i] / MOVES[i].wait) * 360}deg, #0000 0)` : ''; }
      // the style: falls when the blows stop
      hitT += realDt; since += realDt;
      if (hitT > 2.2) { stylePts = Math.max(0, stylePts - realDt * 9); if (hitT > 3) hits = 0; }
      let rank = RANKS[0]; for (const R of RANKS) if (stylePts >= R[0]) rank = R;
      const nextAt = RANKS[RANKS.indexOf(rank) + 1]?.[0] ?? rank[0] + 40;
      styleEl.style.opacity = on && (stylePts > 2 || hits > 1) ? 1 : 0;
      rEl.textContent = rank[1]; wEl.textContent = rank[2]; hEl.textContent = hits > 1 ? `${hits} hits` : ''; sBar.style.width = `${Math.min(100, ((stylePts - rank[0]) / (nextAt - rank[0])) * 100)}%`;
      bigT = Math.max(0, bigT - realDt); big.style.opacity = bigT > 0 ? 1 : 0;
      if (!on) { downWas = down; altWas = alt; ring.style.opacity = 0; core.style.opacity = 0; return; }
      const pressed = down && !downWas, launch = alt && !altWas;
      downWas = down; altWas = alt;
      const air = !walker.grounded;

      // ---- a blow being struck ----
      if (act) {
        act.t += dt;
        const u = Math.min(1, act.t / act.dur);
        // carried toward them as it is struck
        const r = target();
        if (act.lunge && act.t < act.at && r) { tmp.set(r.feet.x - walker.feet.x, 0, r.feet.z - walker.feet.z); const d = tmp.length(); if (d > 1.9) { tmp.normalize(); act.dir.copy(tmp); walker.shove(tmp.x * act.lunge * dt, tmp.z * act.lunge * dt); } }
        if (act.jump && act.t < 0.05) { walker.vel.y = act.jump; walker.grounded = false; }
        if (act.hold && dt > 0) walker.vel.y = Math.max(walker.vel.y, -1);
        trail(act, u);
        // the Black Flash: gathered while the ring closes; the left button in the last moment of it is the flash
        if (act.special === 'flash') {
          const k = Math.min(1, act.t / act.at);
          ring.style.opacity = 1 - k * 0.2; ring.style.transform = `scale(${1 - 0.8 * k})`; core.style.opacity = 0.8;
          if (pressed && act.at - act.t < 0.16 && act.t < act.at) act.perfect = true;
        }
        // the Stinger: carried fast and far toward them until it reaches
        if (act.special === 'stinger' && !act.landed) {
          const tr = target();
          if (tr) { tmp.set(tr.feet.x - walker.feet.x, 0, tr.feet.z - walker.feet.z); const d = tmp.length(); act.dir.copy(tmp.normalize()); if (d > 2.2) walker.shove(tmp.x * 42 * dt, tmp.z * 42 * dt); else act.t = Math.max(act.t, act.at); }
          else walker.shove(act.dir.x * 30 * dt, act.dir.z * 30 * dt);
          for (let q = 0; q < 4; q++) fx.spawn({ kind: 5, x: walker.feet.x + rnd(0.4), y: walker.feet.y + 1 + rnd(0.4), z: walker.feet.z + rnd(0.4), vx: -act.dir.x * 20, vy: 0, vz: -act.dir.z * 20, life: 0.15, size: [0.02, 0.02], colour: [1, 0.85, 0.5], rot: 20 });
        }
        // Playful Cloud: striking all round, many times
        if (act.special === 'cloud') {
          act.tick = (act.tick ?? 0) - dt;
          if (act.tick <= 0 && act.t < act.dur - 0.25) { act.tick = 0.11; const tr = target(); if (tr && chest(tr, tmp).distanceTo(me(tmp2)) < 3.8) land({ pose: 'spin', dmg: 3, push: 1.5, up: 2, hold: false }); }
        }
        if (!act.landed && act.t >= act.at) {
          act.landed = true;
          if (act.special === 'flash') {
            ring.style.opacity = 0; core.style.opacity = 0;
            const hit = land({ ...act, dmg: act.perfect ? 25 : 10, push: act.perfect ? 20 : 9, up: act.perfect ? 7 : 3, frames: act.perfect ? 0.18 : 0.06, big: true }, 1);
            if (hit && act.perfect) {
              // black lightning, red, and the world stopped a moment longer
              stopT = 0.22; shake = 1.6; bigT = 1.1; big.textContent = 'BLACK FLASH';
              chest(target() ?? { feet: walker.feet }, tmp);
              for (let q = 0; q < 70; q++) { const a = Math.random() * 6.283, b = Math.random() * 3.14; fx.spawn({ kind: 5, x: tmp.x, y: tmp.y, z: tmp.z, vx: Math.cos(a) * Math.sin(b) * 26, vy: Math.cos(b) * 26, vz: Math.sin(a) * Math.sin(b) * 26, life: 0.25, size: [0.03, 0.03], colour: q % 3 ? [2.2, 0.08, 0.06] : [0.05, 0.02, 0.02], rot: 30 }); }
              sigils?.add(tmp.clone(), act.dir, 2.4, [3, 0.2, 0.15], { life: 0.5, spin: 8 });
              heard?.('golem', { what: 'slam', x: tmp.x, z: tmp.z }); heard?.('cleave', { what: 'release', span: 1 });
              score('flash', 40);
            }
          } else if (act.special === 'divergent') {
            if (land(act)) act.echo = 0.22;
          } else if (act.special === 'chain') {
            const tr = target();
            if (tr) {
              chest(tr, tmp); me(tmp2);
              // the chain: a line of links from them to the staff, and they are dragged to you
              for (let q = 0; q <= 30; q++) { const p = tmp2.clone().lerp(tmp, q / 30); fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, life: 0.35, size: [0.1, 0.03], colour: [0.85, 0.8, 0.75] }); }
              const v = tmp2.clone().sub(tmp); const d = v.length(); v.normalize().multiplyScalar(Math.min(26, d * 2.2)); v.y = 4;
              tr.knock?.(v); tr.warded?.(5, null, 0); impact?.hit(tmp.clone(), 0.04); stopT = 0.06; score('chain', 6); heard?.('hitSoft');
            }
          } else if (act.special !== 'cloud') land(act);
          else land({ pose: 'smash', dmg: 8, push: 14, up: 5, big: true, frames: 0.08 });
        }
        // Divergent Fist: the second impact, a moment after the first, through the same place
        if (act.echo !== undefined && act.echo > 0) { act.echo -= dt; if (act.echo <= 0) { const save = act.t; land({ pose: 'echo', dmg: 9, push: 10, up: 3, frames: 0.07, big: true }); act.t = save; const tr = target(); if (tr) { chest(tr, tmp); for (let q = 0; q < 30; q++) fx.spawn({ kind: 1, x: tmp.x, y: tmp.y, z: tmp.z, vx: rnd(10), vy: rnd(10), vz: rnd(10), life: 0.3, size: [0.08, 0.02], colour: [0.5, 0.85, 1], drag: 3 }); sigils?.add(tmp.clone(), act.dir, 1.1, [0.6, 1.6, 2.8], { life: 0.35, spin: 6 }); } } }
        // pressed again as it lands: the next of the string is waiting
        if (pressed && !act.special && act.t > act.at * 0.6) queued = true;
        if (act.t >= act.dur && (act.echo === undefined || act.echo <= 0)) {
          const was = act; act = null; since = 0;
          if (queued && !was.special) {
            queued = false;
            if (air && airCombo < AIR.length) { start(AIR[airCombo]); airCombo++; }
            else if (!air && combo < GROUND.length) { start(GROUND[combo]); combo++; }
          }
        }
        return;
      }
      ring.style.opacity = 0; core.style.opacity = 0;
      if (since > GAP) { combo = 0; airCombo = 0; queued = false; }
      if (walker.grounded) airCombo = Math.min(airCombo, 0);

      // ---- what starts a blow ----
      for (const n of keys) {
        keys.delete(n);
        if (wait[n] > 0) continue;
        wait[n] = MOVES[n].wait;
        const key = MOVES[n].key, c = new THREE.Color(MOVES[n].colour);
        sigils?.add(me(V()).addScaledVector(facing(V()), 0.8), facing(V()), 0.6, [c.r * 2.5, c.g * 2.5, c.b * 2.5], { life: 0.4, spin: 5 });
        if (key === 'divergent') return start({ pose: 'punch', dur: 0.5, at: 0.16, dmg: 7, push: 0.6, lunge: 14, special: key, colour: [0.6, 0.9, 1.2] });
        if (key === 'flash') return start({ pose: 'punch', dur: 0.75, at: 0.55, lunge: 9, special: key, colour: [1.6, 0.2, 0.15] });
        if (key === 'stinger') return start({ pose: 'thrust', dur: 0.6, at: 0.45, dmg: 12, push: 18, up: 3, special: key, frames: 0.08, big: true, reach: 3.6 });
        if (key === 'cloud') return start({ pose: 'spin', dur: 1.3, at: 1.1, special: key, colour: [0.8, 1.4, 1] });
        if (key === 'chain') return start({ pose: 'throw', dur: 0.45, at: 0.18, special: key, reach: 20 });
      }
      if (launch && walker.grounded) { start(LAUNCH); combo = GROUND.length; airCombo = 0; return; }
      if (pressed) {
        if (air) { if (airCombo < AIR.length) { start(AIR[airCombo]); airCombo++; } }
        else { if (combo >= GROUND.length) combo = 0; start(GROUND[combo]); combo++; }
      }
    },
  };
  return api;
}
