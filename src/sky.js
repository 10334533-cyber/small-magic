// Sky Manipulation (Takako Uro's, in Jujutsu Kaisen): the space before you taken as a surface, as cloth, to be grabbed,
// drawn out, and let go.
//
// Held, the left button grabs the space where the look falls (or a way out along it), and turning the look then
// draws it out: what is seen through it is dragged along the way it is pulled, rippling, smeared (page.js). The
// rival caught in it is drawn along with it; what flies through it (Zoltraak's shots, fire) is turned the way it is
// pulled. The longer and the further it is pulled, the tighter it is: let go, it snaps back, and throws whoever is in
// it. Pulled too far, it does not snap: it breaks, as glass breaks, and the world with it: cracks every colour at
// once across the view, a blow that tears all round it apart and throws the rival far.
//
// The other button: Thin Ice Breaker. The surface of the sky struck with the fist where the look falls, as thin ice is:
// it cracks there, and the blow goes through whatever stands in it.
import * as THREE from 'three';

/** The grab: how wide the space taken is (m), how far it is taken (m at most), how tight before it breaks. */
const R = 7, REACH = 35, BREAK = 1.25;
/** The break: how wide the cracks are (m), how long they stay (s). Thin Ice Breaker: how wide, how long. */
const CRACK_R = 10, CRACK_T = 1.3, ICE_R = 5.5, ICE_T = 0.8;

export function createSky({ world, ruin, fx, camera, heard, sigils, impact }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  const hooks = { rival: null, bolts: null };
  const P = V(), crackAt = V(), drag = new THREE.Vector2(), worldDrag = V(), tmp = V(), tmp2 = V(), proj = V();
  let grabbing = false, t = 0, tension = 0, clock = 0, power = 0, crackAmt = 0, crackR = CRACK_R, crackLife = CRACK_T, shake = 0, wasDown = false;

  const rainbow = (k) => { const c = new THREE.Color().setHSL(k % 1, 0.9, 0.65); return [c.r * 2.4, c.g * 2.4, c.b * 2.4]; };
  /** Shards of broken space flung out from p: every colour. */
  function shards(p, n, speed) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), s = speed * (0.4 + Math.random()); fx.spawn({ kind: i % 2 ? 3 : 1, x: p.x, y: p.y, z: p.z, vx: Math.sin(b) * Math.cos(a) * s, vy: Math.cos(b) * s, vz: Math.sin(b) * Math.sin(a) * s, life: 0.5 + 0.6 * Math.random(), size: [0.14, 0.04], colour: rainbow(Math.random()), drag: 1.5 }); }
  }
  /** Whoever is within r of p is thrown from it (or along `way`), and hurt. */
  function throwFrom(p, r, speed, up, dmg, way = null) {
    const rv = hooks.rival; if (!rv?.present) return false;
    tmp.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z); const d = tmp.distanceTo(p);
    if (d > r) return false;
    const k = 1 - d / r, v = way ? way.clone().normalize() : tmp.clone().sub(p).setY(0).normalize();
    v.multiplyScalar(speed * (0.5 + 0.5 * k)); v.y = up * (0.6 + 0.4 * k);
    rv.knock(v); rv.warded?.(Math.round(dmg * (0.5 + 0.5 * k)), null, 0);
    return true;
  }
  /** The blow of broken space at p: how wide. */
  function burst(p, r, power, crater) {
    ruin?.blast(p, r, power);
    const g = world.ground(p.x, p.z);
    if (crater && world.digs && p.y - g < r * 0.6 && g > world.water) { world.dig(p.x, p.z, r * 0.55, Math.min(2.5, r * 0.3)); ruin?.heave?.(p.x, p.z, r * 0.55, { sods: 8, clods: 18, power: 1 }); }
  }
  /** It breaks: the cracks, the blow, the rival thrown far. */
  function shatter() {
    grabbing = false; power = 0;
    crackAt.copy(P); crackAmt = 1; crackR = CRACK_R; crackLife = CRACK_T;
    burst(P, 9, 3.2, true);
    throwFrom(P, 13, 32, 10, 30);
    impact?.hit(P.clone(), 0.14);
    shake = 1.8;
    shards(P, 160, 22);
    sigils?.add(P.clone(), camera.position.clone().sub(P).normalize(), 6, rainbow(clock * 0.3), { life: 0.8, spin: 4 });
    heard?.('purple', { what: 'cut', p: P.clone() }); heard?.('golem', { what: 'slam', x: P.x, z: P.z });
    return 'broken';
  }

  const api = {
    get grabbing() { return grabbing; },
    /** How tight it is drawn (0 to BREAK). */
    get tension() { return tension; },
    get shake() { return shake; },
    /** What the eye sees of it (page.js sky, skyCrack). */
    get place() { return P; }, get radius() { return R * 1.5; }, get power() { return power; }, get drag() { return drag; }, get t() { return clock; },
    get crackAt() { return crackAt; }, get crackR() { return crackR; }, get crackAmt() { return crackAmt; },
    /** Whom it drags and throws: { present, feet, knock(v), pull(v, dt), warded(n) }. */
    set rival(r) { hooks.rival = r; },
    /** What flies, to be turned as it passes through: fn() gives lists of { p, v }. */
    set bolts(fn) { hooks.bolts = fn; },
    /** For Zoltraak's shots (zoltraak.js sink): a shot in the grabbed space is turned to go the way it is pulled. */
    sink(p) { if (!grabbing || p.distanceTo(P) > R) return null; return { at: tmp2.copy(P).addScaledVector(worldDrag.lengthSq() > 1e-6 ? worldDrag : tmp.set(0, 1, 0), 40), r: 0 }; },
    /**
     * Each frame it is in hand: the left button, and where the look falls. Says 'released' as it is let go, 'broken'
     * as it breaks, else nothing.
     */
    hold(down, at, realDt) {
      const pressed = down && !wasDown; wasDown = down;
      if (pressed && !grabbing) {
        grabbing = true; t = 0; tension = 0; P.copy(at);
        heard?.('zoltraak', { what: 'gather' });
        sigils?.add(P.clone(), camera.position.clone().sub(P).normalize(), R * 0.8, [2.2, 2.0, 1.5], { life: 0.5, spin: 2 });
      }
      if (!grabbing) return null;
      t += realDt;
      // drawn: where the grabbed place is on the screen now, from the middle of the view (where it was taken), is how far it is pulled
      proj.copy(P).project(camera);
      if (proj.z > 1) { grabbing = false; power = 0; return 'released'; }
      const asp = camera.aspect;
      drag.set(-proj.x * asp * 0.5, -proj.y * 0.5);
      const far = drag.length();
      tension = Math.min(BREAK + 0.01, far * 2.4 + t * 0.22);
      // (the way it is pulled, in the world: across the view as the screen's x, up it as its y)
      tmp.set(1, 0, 0).applyQuaternion(camera.quaternion); tmp2.set(0, 1, 0).applyQuaternion(camera.quaternion);
      worldDrag.copy(tmp).multiplyScalar(drag.x).addScaledVector(tmp2, drag.y);
      // what the eye sees: smeared along the pull (a slant, when it has hardly been pulled yet)
      const dir = far > 0.02 ? drag.clone().normalize() : new THREE.Vector2(0.8, -0.35).normalize();
      drag.copy(dir).multiplyScalar(0.11);
      power = Math.min(1.4, 0.25 + tension);
      // the rival in it drawn along; what flies through it turned
      const rv = hooks.rival;
      if (rv?.present && worldDrag.lengthSq() > 1e-6) { tmp.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z); if (tmp.distanceTo(P) < R) rv.pull(worldDrag.clone().normalize().multiplyScalar(6 + 10 * tension), realDt); }
      for (const list of hooks.bolts?.() ?? []) for (const b of list) if (b.p.distanceTo(P) < R) b.v.lerp(worldDrag.clone().normalize().multiplyScalar(b.v.length()), Math.min(1, realDt * 6));
      // a shimmer where it is held
      if (Math.random() < 30 * realDt) { const a = Math.random() * 6.283; fx.spawn({ kind: 3, x: P.x + Math.cos(a) * R * 0.7, y: P.y + rnd(R * 0.5), z: P.z + Math.sin(a) * R * 0.7, vx: worldDrag.x * 8, vy: worldDrag.y * 8, vz: worldDrag.z * 8, life: 0.4, size: [0.08, 0.02], colour: rainbow(Math.random()) }); }
      shake = Math.max(shake, 0.08 + 0.25 * tension);
      if (tension >= BREAK) return shatter();
      if (!down) {
        // let go: it snaps back, and throws whoever was in it the way it was pulled
        grabbing = false; power = 0;
        throwFrom(P, R + 1, 10 + 16 * tension, 4 + 4 * tension, 6 + 12 * tension, worldDrag.lengthSq() > 1e-6 ? worldDrag : null);
        burst(P, 2.5 + 3 * tension, 1 + 1.4 * tension, false);
        impact?.hit(P.clone(), 0.04 + 0.04 * tension);
        shake = Math.max(shake, 0.4 + 0.6 * tension);
        heard?.('zoltraak', { what: 'fire' });
        return 'released';
      }
      return null;
    },
    /** Thin Ice Breaker, at `at`: the sky struck as thin ice. Says whether it went. */
    breaker(at) {
      crackAt.copy(at); crackAmt = 1; crackR = ICE_R; crackLife = ICE_T;
      burst(at, 5, 2.4, true);
      throwFrom(at, 7, 22, 7, 18);
      impact?.hit(at.clone(), 0.08);
      shake = Math.max(shake, 1);
      shards(at, 70, 14);
      sigils?.add(at.clone(), camera.position.clone().sub(at).normalize(), 3, rainbow(clock * 0.3 + 0.5), { life: 0.45, spin: 6 });
      heard?.('blocked'); heard?.('golem', { what: 'slam', x: at.x, z: at.z });
      return true;
    },
    cancel() { if (grabbing) { grabbing = false; power = 0; } },
    clear() { grabbing = false; power = 0; crackAmt = 0; tension = 0; },
    update(realDt) {
      clock += realDt;
      shake = Math.max(0, shake - realDt * 2.5);
      if (crackAmt > 0) crackAmt = Math.max(0, crackAmt - realDt / crackLife);
    },
  };
  return api;
}
