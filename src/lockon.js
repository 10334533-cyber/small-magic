// The eye held on a foe (the middle button of the mouse, pressed; pressed again, it is let go).
//
// It takes what is nearest the middle of the view, of what is against you; failing that, what is nearest you. Then the
// way you look is not the mouse's but toward it: turned there smoothly, as a head is, never thrown; and when it is
// gone a moment (a step through ash) the eye stays where it was looking and comes round to it when it is back.
//
// From behind your own figure the eye also moves over to one shoulder or the other, by where the foe is and how it
// goes: when it is first taken, to the side that keeps it clear of you; after, to the side it is going toward (and
// away from the side you are going toward), slowly, so that you are never standing in front of what you are fighting.
// It draws back a little, comes in a little narrower, and a small ring is put on the foe.
//
// Where there are several: the look thrown to one side while the eye is held (the mouse flicked, or the stick) takes
// the eye over to the foe next on that side, with nothing pressed, and it comes round to that one as it came to the
// first. And when the one held is gone for good, the eye goes to another if there is one.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, TAU = Math.PI * 2;
const wrap = (a) => a - Math.round(a / TAU) * TAU;
/** How fast the eye comes round (the frequency of the spring that brings it); and how high your own eye is (player.js). */
const QUICK = 10.5, EYE = 1.66;
/** The most the eye turns in a second, round and up or down (radians): it comes round, it is not thrown. */
const TURN = 4.0, TILT = 2.8;
/** How far the look must be thrown to one side, in a moment, to go over to the next foe (radians of looking); and how long before it can be thrown again (s). */
const FLICK = 0.1, AGAIN = 0.4;
/**
 * Thrown up off their feet by a blow (main.js says so each frame, `thrown`, with `k`, how high it has them): held on no
 * one, the way they look is turned toward whoever threw them as it would be if it were held on them, but slower
 * (`ASSIST` of the turn, and that by `k`), so that what they press, the eye and their figure stay one way. Moving the look
 * themselves (the mouse or the stick), or a spell that has the mouse (main.js `inp.steered`: the Cleave's brush, Zoltraak,
 * the stand, the ward, Sky), stops it for the rest of that throw; keys alone do not. Held on someone or not, the look is drawn
 * this far from the foe toward them (`FRAME`, by `k`), so that from up there the view is of both, not of the grass.
 */
const ASSIST = 0.7, FRAME = 0.5;
/** (thrown: how far above the middle of the view their shoulders may be, radians; the view is 31 degrees from its middle to its top, world.fov 62) */
const KEEP = 0.3;

export function createLockOn({ camera, walker, entities, player, others = () => [] }) {
  let flick = 0, again = 0;
  // (`auto`: the eye takes a foe by itself whenever it holds none, as on a phone, where there is no hand free to
  // turn it (touch.js); `letGo`: they let it go themselves, and it is theirs until they ask for it again)
  let auto = false, letGo = false, autoIn = 0;
  let target = null, k = 0, side = 1, sideS = 0.65, sideFor = 0, yawV = 0, pitchV = 0, lost = 0, seenFor = 0;
  const aim = V(), last = V(), tv = V(), E = V(), d = V(), r = V(), f = V(), p = V();
  // (thrown: what main.js said this frame; how long the look has been turned to whoever threw them, and whether they
  // took the look themselves; the way to look that lookTo found; the foe's middle)
  let tw = null, aFor = 0, ownLook = false, wY = 0, wP = 0;
  const A = V();
  const css = document.createElement('style');
  css.textContent = `
    #lockon { position: fixed; left: 0; top: 0; width: 0; height: 0; pointer-events: none; opacity: 0; transition: opacity 0.25s ease; z-index: 4; }
    #lockon.on { opacity: 1; }
    #lockon i { position: absolute; left: -1.7vh; top: -1.7vh; width: 3.4vh; height: 3.4vh; box-sizing: border-box; border: 0.16vh solid rgba(255, 238, 218, 0.92); border-radius: 50%;
      box-shadow: 0 0 1.2vh rgba(255, 150, 70, 0.55), inset 0 0 0.7vh rgba(255, 150, 70, 0.35); transform: scale(2.6) rotate(60deg); transition: transform 0.38s cubic-bezier(0.2, 0.9, 0.2, 1); }
    #lockon.on i { transform: scale(1) rotate(0deg); }
    #lockon i::before { content: ''; position: absolute; left: 50%; top: 50%; width: 0.5vh; height: 0.5vh; margin: -0.25vh; border-radius: 50%; background: #fff3e2; box-shadow: 0 0 0.6vh rgba(255, 170, 90, 0.9); }
    #lockon i::after { content: ''; position: absolute; inset: -0.9vh; border: 0.12vh dashed rgba(255, 205, 160, 0.5); border-radius: 50%; animation: lockon-turn 7s linear infinite; }
    @keyframes lockon-turn { to { transform: rotate(360deg); } }
    body.shot #lockon, body.menued #lockon, body.titled #lockon, body.booked #lockon { display: none; }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'lockon'; el.innerHTML = '<i></i>'; document.body.appendChild(el);

  const midOf = (o, out) => out.copy(o.pos).setY(o.pos.y + (o.height ?? 1.7) * 0.62);
  // (who can be held: whatever is against you of what is in the meadow; and what main.js says beside (`others`: the rival, which is not one of those))
  const against = (o) => o && o !== player && o.alive && o.pos && (o.foe === true || entities.hostile(player, o));
  const here = (o) => o.foe === true || entities.list.includes(o);
  const all = () => { const more = others(); return more.length ? [...entities.list, ...more] : entities.list; };
  /** The foe next over from the one held, on that side of the view (1: to its right), or null. */
  function beside(way) {
    camera.getWorldDirection(f); f.y = 0; f.normalize(); r.set(-f.z, 0, f.x);
    midOf(target, p).sub(camera.position); const a0 = Math.atan2(p.dot(r), p.dot(f));
    let best = null, bs = Infinity;
    for (const o of all()) {
      if (o === target || !against(o)) continue;
      midOf(o, p).sub(camera.position); const far = Math.hypot(p.x, p.z);
      if (far < 0.5 || far > 95) continue;
      const a = wrap(Math.atan2(p.dot(r), p.dot(f)) - a0) * way;
      if (a <= 0.015) continue;
      const s = a + far / 220;
      if (s < bs) { bs = s; best = o; }
    }
    return best;
  }
  /** What the eye would take: nearest the middle of the view; failing that, nearest you. */
  function pick() {
    camera.getWorldDirection(f);
    let best = null, bs = Infinity;
    for (const o of all()) {
      if (!against(o)) continue;
      midOf(o, p).sub(camera.position); const far = p.length();
      if (far < 0.5 || far > 95) continue;
      const ang = Math.acos(clamp(p.dot(f) / far, -1, 1));
      if (ang >= 1.05 && far > 45) continue;
      const s = ang < 1.05 ? ang + far / 150 : 2 + far / 40;
      if (s < bs) { bs = s; best = o; }
    }
    return best;
  }
  function take(o) {
    target = o; midOf(o, aim); last.copy(aim); tv.set(0, 0, 0); lost = 0; seenFor = 0.25; yawV = pitchV = 0;
    // (the shoulder that keeps it clear of you: it is on the right of the view, you are put on the left)
    camera.getWorldDirection(f); r.set(-f.z, 0, f.x).normalize();
    side = p.copy(aim).sub(camera.position).dot(r) >= 0 ? 1 : -1; sideFor = 0;
  }
  /** Brought toward a want as a damped spring brings it: no jolt as it starts, none as it arrives. */
  function ease(delta, v, dt) {
    const e = Math.exp(-QUICK * dt), t = (v + QUICK * delta) * dt;
    return [(delta + t) * e, (v - QUICK * t) * e];
  }
  /**
   * The way to look at `at` from where the eye is (`wY`, `wP`): behind them it stands off to one side, and is turned in by
   * as much. Thrown (`t`, of FRAME), the look up or down is to a place drawn from `at` toward their chest, and the eye is
   * held `drop` m below their eyes (main.js holds it there).
   */
  function lookTo(at, t, third, drop) {
    E.copy(walker.feet); E.y += EYE - drop; d.copy(at).sub(E);
    const D = Math.max(0.8, Math.hypot(d.x, d.z)), lat = third ? api.lat : 0, back = third ? api.back : 0;
    wY = Math.atan2(d.x, d.z) + Math.asin(clamp(lat / D, -0.7, 0.7));
    const eyeY = E.y + (third ? api.up : 0) + back * Math.sin(walker.pitch);
    const y = at.y + (walker.feet.y + 1.1 - at.y) * t, h = D * (1 - t);
    wP = clamp(-Math.atan2(y - eyeY, h + back * Math.cos(walker.pitch)), -1.2, 1.2);
    // (thrown high over a foe far below, never looking down so far that they go out over the top of the view: their
    // shoulders kept within KEEP of its middle, by as much as they are thrown)
    if (t > 0 && third) wP = Math.min(wP, lerp(1.2, -Math.atan2(walker.feet.y + 1.5 - eyeY, Math.max(0.8, back * Math.cos(walker.pitch))) + KEEP, t / FRAME));
  }
  /** Held on no one: thrown, the way they look turned toward whoever threw them, as when it is held on them but slower. */
  function assist(dt, inp, third, held, drop, t, th) {
    if (!th?.on || held) { aFor = 0; ownLook = false; return; }
    if (inp.look.x || inp.look.y || inp.steered) ownLook = true;
    const by = tw && !ownLook && tw.by && against(tw.by) && here(tw.by) && tw.by.solid !== false ? tw.by : null;
    if (!by) { yawV = pitchV = 0; aFor = 0; return; }
    midOf(by, A); lookTo(A, t, third, drop);
    aFor += dt;
    const soft = (0.22 + 0.78 * clamp((aFor - 0.08) / 0.55, 0, 1)) * tw.k, turn = TURN * ASSIST * soft, tilt = TILT * ASSIST * soft;
    const near = Math.hypot(A.x - walker.feet.x, A.z - walker.feet.z) < 1.3, pitch0 = walker.pitch;
    let x; [x, yawV] = ease(near ? 0 : wrap(walker.yaw - wY), near ? yawV * 0.8 : yawV, dt);
    walker.yaw += clamp(wrap((near ? walker.yaw : wY + x) - walker.yaw), -turn * dt, turn * dt); yawV = clamp(yawV, -turn, turn);
    [x, pitchV] = ease(walker.pitch - wP, pitchV, dt);
    walker.pitch = pitch0 + clamp(wP + x - pitch0, -tilt * dt, tilt * dt); pitchV = clamp(pitchV, -tilt, tilt);
  }

  const api = {
    get on() { return Boolean(target); },
    get target() { return target; },
    /** How far it has hold (0 to 1, eased); and what that asks of the eye behind your figure: how far to the side (m, to the right), back, up; and how much narrower the view (degrees, to be added). */
    get k() { return k; },
    get lat() { return lerp(0.62, 0.98 * sideS, k); },
    get back() { return 3.3 + 0.5 * k + (tw ? tw.back * tw.k : 0); },
    get up() { return 0.22 + 0.1 * k; },
    get fov() { return -4.5 * k; },
    release() { target = null; },
    /** Taken by itself whenever none is held (a phone), until they let it go themselves. */
    get auto() { return auto; }, set auto(v) { auto = Boolean(v); if (!auto) letGo = false; },
    /**
     * Each frame, before they are moved: `inp.lock` takes or lets go; while it has hold, the way they look is turned
     * toward the foe (and the mouse's looking is not theirs). `third`: the eye is behind their figure. `thrown`: whether
     * a blow has them in the air, `{ on, by, k, drop, back }` (main.js), or null.
     */
    frame(dt, inp, third, held = false, thrown = null) {
      tw = thrown && thrown.k > 0.002 ? thrown : null;
      const drop = third && tw ? tw.drop : 0, t = tw ? tw.k * FRAME : 0;
      if (inp.lock) { if (target) { target = null; letGo = true; } else { letGo = false; const o = pick(); if (o) take(o); } }
      else if (auto && !letGo && !target && third && !held && (autoIn -= dt) <= 0) { autoIn = 0.25; const o = pick(); if (o) take(o); }
      if (target && !(against(target) && here(target))) { lost += dt; if (lost > 0.9) { target = null; const o = pick(); if (o) take(o); } } else lost = 0;
      k += ((target ? 1 : 0) - k) * (1 - Math.exp(-dt * 5));
      if (!target) { if (!tw?.on) yawV = pitchV = 0; assist(dt, inp, third, held, drop, t, thrown); return; }
      aFor = 0;
      // (something has them, and the eye is its own the while: this one waits)
      if (held) { yawV = pitchV = 0; seenFor = 0; flick = 0; inp.look.x = 0; inp.look.y = 0; return; }
      // (the look thrown to one side: over to the foe next on that side)
      again = Math.max(0, again - dt); flick = flick * Math.exp(-dt * 7) + (inp.look.x || 0);
      if (again <= 0 && Math.abs(flick) > FLICK) { const o = beside(Math.sign(flick)); flick = 0; if (o) { take(o); again = AGAIN; } }
      // (where it is: followed while it is there to be seen; gone to ash, the eye stays where it was looking)
      const seen = lost === 0 && target.solid !== false;
      if (seen) {
        midOf(target, p);
        // (elsewhere of a sudden: the eye does not whip round after it. It begins to turn slowly, as when it is first taken, and then comes round)
        if (p.distanceTo(last) < 5 && seenFor > 0.1) tv.lerp(d.copy(p).sub(last).divideScalar(Math.max(dt, 1e-3)), 0.15); else { tv.set(0, 0, 0); if (seenFor > 0.1) seenFor = 0; }
        last.copy(p); aim.lerp(p, 1 - Math.exp(-dt * 20)); seenFor += dt;
      } else { seenFor = 0; tv.multiplyScalar(Math.exp(-dt * 6)); }
      // (which shoulder: the side it is going toward, as you see it; held a while before it is changed)
      f.set(Math.sin(walker.yaw), 0, Math.cos(walker.yaw)); r.set(-f.z, 0, f.x);
      const rel = tv.dot(r) - (walker.vel.x * r.x + walker.vel.z * r.z), want = rel > 1.6 ? 1 : rel < -1.6 ? -1 : side;
      if (want !== side) { sideFor += dt; if (sideFor > 0.45) { side = want; sideFor = 0; } } else sideFor = 0;
      sideS += (side - sideS) * (1 - Math.exp(-dt * 2.2));
      // (the way to it from where the eye is: behind them it stands off to one side, and is turned in by as much)
      lookTo(aim, t, third, drop); const wantYaw = wY, wantPitch = wP;
      // (right on top of them, or under them, there is no way round to turn to: the eye keeps the way it has)
      const near = Math.hypot(d.x, d.z) < 1.3;
      let x; [x, yawV] = ease(near ? 0 : wrap(walker.yaw - wantYaw), near ? yawV * 0.8 : yawV, dt);
      const yaw1 = near ? walker.yaw : wantYaw + x, pitch0 = walker.pitch;
      const soft = 0.22 + 0.78 * clamp((seenFor - 0.08) / 0.55, 0, 1), turn = TURN * soft, tilt = TILT * soft;
      walker.yaw += clamp(wrap(yaw1 - walker.yaw), -turn * dt, turn * dt); yawV = clamp(yawV, -turn, turn);
      [x, pitchV] = ease(walker.pitch - wantPitch, pitchV, dt);
      walker.pitch = pitch0 + clamp(wantPitch + x - pitch0, -tilt * dt, tilt * dt); pitchV = clamp(pitchV, -tilt, tilt);
      inp.look.x = 0; inp.look.y = 0;
    },
    /** After the eye is where it is to be this frame: the ring put on the foe (`show`: or not at all). */
    mark(show = true) {
      if (!target || !show) { el.classList.remove('on'); return; }
      p.copy(aim).project(camera);
      if (p.z > 1 || Math.abs(p.x) > 1.2 || Math.abs(p.y) > 1.2) { el.classList.remove('on'); return; }
      el.style.transform = `translate(${((p.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px, ${((-p.y * 0.5 + 0.5) * innerHeight).toFixed(1)}px)`;
      el.classList.add('on');
    },
  };
  return api;
}
