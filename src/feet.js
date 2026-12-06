// Feet that stand where they are put, for any figure of this game posed by code: nothing here knows of one of them
// (Carmilla takes them first; the Penitent, whose `feetFrame` is the same shape as hers, Lize and the King may take
// them as they are, later).
//
// Asked of Carmilla's going about ("inspire toi du dernier boss du parent pour la fluidité des attaques", 2026-12-05):
// her feet were a sine about a point that went with her, so that no foot of hers was ever held on the ground; it
// crept forward at her full speed at the ends of its step and back in the middle of it (4.6 to 5.3 m slid for each
// second a foot was down, Lize 1.96); at 34 m/s her feet were still walking. Here a foot that is down is held where it
// came down, in the world, until its time to lift; a foot that is up goes on an arc from where it left to where it
// will come down, which is chosen ahead (where the hip will be then, and a little on); how often she steps and how
// far she goes between two agree with how fast she goes, so that a held foot has gone from before her hip to behind
// it in the time it is down, and lifts there; a leg is never asked to reach where it cannot. Over a speed (`dash`) the
// feet leave the walk: the front one under her, the back one trailing, both clear of the ground and drawn after her.
// Standing, a foot out of its place, or out of reach, steps there, one at a time. In the air they hang. One step may be
// asked for (`meant`): a foot set down at a place in so long, the other drawn after it.
//   createFeet({ S, ankle, side, lift, leg, hip, stepMost, heldMost, dash })   (S: the figure's scale; ankle, side: as it is
//            made (m); lift: how high a foot is lifted at most (m); leg: thigh and shin together, hip: the hip's joint
//            over its root, both as drawn (m); stepMost: the longest from one footfall to the next (m); heldMost: the furthest before or
//            behind its hip a foot is held down (m: a long skirt's); dash: m/s)
//   feet.step(dt, go)     go = { pos, vel, yaw, grounded, drop, rest, ground, turn, dart } made once by the figure and kept:
//            where it is and how it goes, its heading as drawn, how far its hips are let down (m), where its feet stand
//            when it stands ([[x, z], [x, z]] as it faces, as it is made), the ground (x, z) => y, `turn`: how fast it
//            turns (rad/s: over 2, both feet carried round with it, just off the ground, set down after), and `dart`:
//            false when its speed is not its own doing (thrown), so that its legs are not a dart's
//   feet.feet             [{ at }, { at }]: the left foot's ankle and the right's, in the world, written each step
//   feet.settle(go)       both feet down at once where it stands (after it is put somewhere at a stroke)
//   feet.adopt(go)        both feet taken as down where they are (after the figure laid them itself for a while)
//   feet.meant(i, at, secs, go)  foot i (0 left, 1 right) set down at `at` in `secs`, the other stepping after it
//   feet.dip, feet.beat   how far into a footfall the hips are (0 to 1); which foot swings (+1 the left, -1 the right)
// Nothing is made as it steps. A step of no time does nothing.
import * as THREE from 'three';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const s01 = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const ease = (x, to, k) => x + (to - x) * k;

export function createFeet({ S = 1, ankle = 0.105, side = 0.1, lift = 0.08, leg = 0.85, hip = 0.99, stepMost = 1.85, heldMost = 9, dash = 12 } = {}) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const ON = 0.8, OFF = 0.5, DASH_OFF = 0.75, TOL = 0.07 * S, ANK = ankle * S;
  // (`want`: kept for a figure's own laying of its feet in a thing of its own (Carmilla's attacks from the air))
  const foot = (k) => ({ k, at: V(), want: V(), down: true, from: V(), to: V(), u: 1, rate: 0, timed: false, up: 0, pL: 0, p: 0, q: 0, rel: V() });
  const feet = [foot(1), foot(-1)];
  let mode = 'stand', then = '', g = 0, front = 0, meantI = -1, meantFor = 0, f = 0, D = 0.5, s = 0.2;
  const fwd = V(), lft = V(), dir = V(), dirWas = V(0, 0, 1), tmp = V();
  const api = { feet, dip: 0, beat: 0, get mode() { return mode; } };

  const standY = (go, x, z) => { const g0 = go.ground(x, z); return (go.pos.y < g0 - 0.05 ? go.pos.y : g0) + ANK; };
  const walkY = (go, x, z) => go.ground(x, z) + ANK;
  // (how far before or behind its hip a foot may be held on the ground, the hips let down so far)
  const reach = (drop) => { const h = hip - Math.max(0, drop) - ANK, l = 0.985 * leg; return Math.sqrt(Math.max(0, l * l - h * h)); };
  // (from its hip, the figure at (x, y, z), to a foot's place (or `at`), m)
  const hipTo = (go, x, y, z, ft, drop, at = ft.at) => { const hx = x + lft.x * ft.k * side * S - at.x, hz = z + lft.z * ft.k * side * S - at.z, hy = y + hip - Math.max(0, drop) - at.y; return Math.sqrt(hx * hx + hy * hy + hz * hz); };
  // (as far as the leg reaches, `k` of it; never less than straight down to where it stands, which it may not quite reach)
  const reachTo = (drop, k) => Math.max(k * leg, hip - Math.max(0, drop) - ANK + 0.03);
  const restAt = (go, i, out) => { const r = go.rest[i]; out.copy(go.pos).addScaledVector(lft, r[0] * S).addScaledVector(fwd, r[1] * S); out.y = standY(go, out.x, out.z); return out; };
  // (a foot taken up and carried to `to` in `secs`, lifted at most `up`, from wherever it is now, so that nothing jumps)
  const swing = (ft, to, secs, up) => { ft.from.copy(ft.at); ft.to.copy(to); ft.u = 0; ft.rate = 1 / Math.max(secs, 1e-3); ft.timed = true; ft.up = up; ft.down = false; };
  // (taken up off the ground first, then carried, then set down: it never skims along it)
  const place = (ft) => { const u = clamp(ft.u, 0, 1), e = ft.timed ? s01((u - 0.12) / 0.72) : s01((u - 0.04) / 0.8); ft.at.lerpVectors(ft.from, ft.to, e); ft.at.y += ft.up * s01(u / 0.12) * s01((1 - u) / 0.18); };
  const land = (ft) => { ft.down = true; ft.timed = false; ft.u = 1; ft.q = 0; };

  /** Both feet down at once where it stands, as it faces. */
  api.settle = (go) => {
    fwd.set(Math.sin(go.yaw), 0, Math.cos(go.yaw)); lft.set(Math.cos(go.yaw), 0, -Math.sin(go.yaw));
    for (let i = 0; i < 2; i++) { restAt(go, i, feet[i].at); land(feet[i]); }
    mode = 'stand'; then = ''; meantI = -1; meantFor = 0; g = 0; api.dip = 0; api.beat = 0;
  };
  /** Both feet taken as down where they are now (after a thing that laid them itself), to step from there. */
  api.adopt = (go) => { for (const ft of feet) { land(ft); ft.at.y = standY(go, ft.at.x, ft.at.z); } mode = 'stand'; then = ''; meantI = -1; meantFor = 0; };
  /** One step: foot i set down at `at` (on the ground there) in `secs`; the other held, or drawn after it. */
  api.meant = (i, at, secs, go) => {
    if (mode === 'air') return;
    tmp.copy(at); tmp.y = walkY(go, at.x, at.z);
    swing(feet[i], tmp, secs, Math.min(lift, 0.14 * S)); meantI = i; meantFor = secs; mode = 'meant'; then = '';
  };

  // the walk: begun with the foot most before it just down and the other taking off
  function startWalk(go) {
    const a = feet[0].at, b = feet[1].at;
    front = (a.x - go.pos.x) * dir.x + (a.z - go.pos.z) * dir.z >= (b.x - go.pos.x) * dir.x + (b.z - go.pos.z) * dir.z ? 0 : 1;
    g = front === 0 ? 0 : 0.5;
    // (the front one down where it is; the other, if it is off the ground already, carried on from where it is)
    for (let i = 0; i < 2; i++) {
      const ft = feet[i]; ft.p = (g + (i ? 0.5 : 0)) % 1;
      if (ft.down) continue;
      if (i === front) { land(ft); ft.at.y = walkY(go, ft.at.x, ft.at.z); } else { ft.timed = false; ft.from.copy(ft.at); ft.pL = Math.min(ft.p, 0.9); ft.up = Math.min(lift, 0.12 * S); }
    }
    mode = 'walk';
  }
  // (out of the air or a dart: each foot put down where it goes, quickly, keeping up with it; then whatever its speed asks)
  function touchDown(go, next) {
    for (const ft of feet) if (!ft.down || ft.timed) { tmp.copy(ft.at).addScaledVector(go.vel, 0.07); tmp.y = walkY(go, tmp.x, tmp.z); swing(ft, tmp, 0.07, 0); }
    mode = 'stand'; then = next;
  }

  api.step = (dt, go) => {
    if (!(dt > 0)) return;
    fwd.set(Math.sin(go.yaw), 0, Math.cos(go.yaw)); lft.set(Math.cos(go.yaw), 0, -Math.sin(go.yaw));
    const v = Math.hypot(go.vel.x, go.vel.z);
    if (v > 0.05) dir.set(go.vel.x / v, 0, go.vel.z / v); else dir.copy(fwd);
    // (her way turned back on itself between two frames: the steps begun the old way are set down where she stands
    // before the walk is taken up the new way, so that no foot is swung back through her)
    const turned = mode === 'walk' && dir.x * dirWas.x + dir.z * dirWas.z < -0.2; dirWas.copy(dir);
    meantFor -= dt;
    // ---- what the moment asks of them
    let want;
    if (!go.grounded) want = 'air';
    else if ((go.turn ?? 0) > 2 || (mode === 'spin' && (go.turn ?? 0) > 1)) want = 'spin';
    else if (mode === 'meant' && (meantFor > 0 || !feet[meantI].down)) want = 'meant';
    else if (go.dart !== false && (v > dash || (mode === 'dash' && v > dash * DASH_OFF))) want = 'dash';
    else if (turned) want = 'stand';
    else if (mode === 'walk' || then === 'walk') want = v > OFF ? 'walk' : 'stand';
    else want = v > ON ? 'walk' : 'stand';
    if (want !== mode && !(mode === 'stand' && then && want !== 'air' && want !== 'dash' && want !== 'spin')) {
      if (want === 'air' || want === 'dash' || want === 'spin') {
        if (want === 'dash') { const a = feet[0].at, b = feet[1].at; front = (a.x - b.x) * dir.x + (a.z - b.z) * dir.z >= 0 ? 0 : 1; }
        // (taken from where she was as the frame began, so that the first frame of a dart does not leave them behind)
        for (const ft of feet) { ft.rel.copy(ft.at).sub(go.pos).addScaledVector(go.vel, dt); ft.down = false; ft.timed = false; }
        mode = want; then = '';
      } else if (mode === 'air' || mode === 'dash' || mode === 'spin') touchDown(go, want);
      else if (want === 'walk') { if (!feet[0].timed && !feet[1].timed) startWalk(go); else then = 'walk'; }
      else if (want === 'stand') {
        // (stopping: a foot on its way is taken to its place where it stands, in what is left of its step)
        for (let i = 0; i < 2; i++) { const ft = feet[i]; if (!ft.down) swing(ft, restAt(go, i, tmp), clamp((1 - ft.p) / Math.max(f, 0.5), 0.12, 0.24), Math.min(lift, 0.08 * S)); }
        mode = 'stand'; then = '';
      } else { mode = 'stand'; then = ''; }
    }
    api.dip = Math.max(0, api.dip - dt * 4); api.beat *= Math.max(0, 1 - dt * 6);
    const drop = go.drop;
    // ---- and what each does
    if (mode === 'walk') {
      // (half the ground a foot is down for, before its hip and behind it, as far as the leg reaches; from one footfall
      // to the next; how often each foot comes down; and the share of that it is down for, so that the two agree)
      s = Math.min(0.1 + 0.07 * v, heldMost, Math.max(0.06, 0.78 * reach(drop)));
      const stepL = clamp(0.5 + 0.2 * v, 0.4, stepMost);
      // (slow, still a step about a second at the longest, so that no foot is left hanging in the air)
      f = Math.max(0.9, v / (2 * stepL)); D = 2 * s * f / v;
      if (D < 0.24 || D > 0.62) { D = clamp(D, 0.24, 0.62); f = D * v / (2 * s); }
      g = (g + f * dt) % 1;
      for (let i = 0; i < 2; i++) {
        const ft = feet[i], p = (g + (i ? 0.5 : 0)) % 1;
        if (ft.down) {
          // (behind the hip, its heel let up a little as the hip goes on over it: the leg reaches it still)
          const back = -((ft.at.x - go.pos.x) * dir.x + (ft.at.z - go.pos.z) * dir.z);
          ft.q += dt; ft.at.y = walkY(go, ft.at.x, ft.at.z) + 0.035 * S * s01((back - 0.4 * s) / (0.6 * s));
          // (taken up at its time, or before it if the hip has gone on past where the leg reaches)
          if ((p >= D && p < ft.p + 0.5) || hipTo(go, go.pos.x, go.pos.y, go.pos.z, ft, drop) > reachTo(drop, 0.97)) { ft.down = false; ft.timed = false; ft.from.copy(ft.at); ft.pL = p; ft.up = Math.min(lift, Math.max(0.09, 0.11 - 0.004 * v) * S); }
          else api.dip = Math.max(api.dip, Math.sin(Math.PI * clamp(ft.q * f / D, 0, 1)));
        }
        if (!ft.down && ft.timed) { ft.u += dt * ft.rate; place(ft); if (ft.u >= 1) { land(ft); ft.at.copy(ft.to); } }
        else if (!ft.down) {
          if (p + 0.5 < ft.p) { // (round again: it comes down where it was going)
            ft.at.copy(ft.to); ft.at.y = walkY(go, ft.at.x, ft.at.z); land(ft); api.dip = Math.max(api.dip, 0.05);
          } else {
            const left = (1 - p) / f;
            // (where the hip will be as it comes down, and a little on; on a slope down, nearer, so that the leg reaches it)
            const px = go.pos.x + go.vel.x * left, pz = go.pos.z + go.vel.z * left, py = go.ground(px, pz);
            let a = s;
            // (chosen afresh as it goes, till it is coming down: then where it comes down is kept)
            if (ft.u < 0.7) for (let n = 0; n < 4; n++) { ft.to.set(px + dir.x * a, 0, pz + dir.z * a).addScaledVector(lft, ft.k * side * S); ft.to.y = walkY(go, ft.to.x, ft.to.z); if (hipTo(go, px, py, pz, ft, drop, ft.to) <= reachTo(drop, 0.95)) break; a *= 0.7; }
            ft.from.y = ease(ft.from.y, walkY(go, ft.from.x, ft.from.z), 0.3);
            ft.u = clamp((p - ft.pL) / Math.max(1 - ft.pL, 1e-3), 0, 1); place(ft);
          }
        }
        ft.p = p;
      }
      // (which foot swings: +1 the left in the middle of its swing, -1 the right)
      api.beat = Math.cos(2 * Math.PI * (g - (1 + D) / 2));
    } else if (mode === 'stand') {
      let moving = false;
      for (let i = 0; i < 2; i++) {
        const ft = feet[i];
        if (ft.timed) { ft.u += dt * ft.rate; place(ft); if (ft.u >= 1) { ft.at.copy(ft.to); land(ft); ft.at.y = standY(go, ft.at.x, ft.at.z); } else moving = true; }
        else if (ft.down) ft.at.y = standY(go, ft.at.x, ft.at.z);
      }
      if (!moving && then) { const n = then; then = ''; if (n === 'walk' && v > OFF) startWalk(go); }
      else if (!moving && !((go.turn ?? 0) > 2)) {
        // (a foot out of its place, or out of reach of its hip, steps there: the one furthest out first)
        let worst = -1, most = TOL;
        for (let i = 0; i < 2; i++) { restAt(go, i, tmp); const e = Math.hypot(tmp.x - feet[i].at.x, tmp.z - feet[i].at.z); const r = hipTo(go, go.pos.x, go.pos.y, go.pos.z, feet[i], drop) > reachTo(drop, 0.98) + 0.1 ? e + 1 : e; if (r > most) { most = r; worst = i; } }
        if (worst >= 0) { const e = Math.min(most, 0.8); swing(feet[worst], restAt(go, worst, tmp), 0.15 + 0.15 * clamp(e / 0.5, 0, 1), Math.min(lift, (0.05 + 0.05 * clamp(e / 0.4, 0, 1)) * S)); }
      }
    } else if (mode === 'meant') {
      const ft = feet[meantI], other = feet[1 - meantI];
      if (ft.timed) { ft.u += dt * ft.rate; place(ft); if (ft.u >= 1) { ft.at.copy(ft.to); land(ft); } } else if (ft.down) ft.at.y = walkY(go, ft.at.x, ft.at.z);
      if (other.timed) { other.u += dt * other.rate; place(other); if (other.u >= 1) { other.at.copy(other.to); land(other); } }
      else {
        // (the other held where it is while the leg reaches it; past that (or off the ground already), it steps after
        // her: to under where she will be a moment on, a little behind her as she faces, never swung back through her)
        const hx = go.pos.x + lft.x * other.k * side * S - other.at.x, hz = go.pos.z + lft.z * other.k * side * S - other.at.z;
        if (!other.down || Math.hypot(hx, hz) > reach(drop) + 0.04) {
          tmp.copy(go.pos).addScaledVector(go.vel, 0.16).addScaledVector(fwd, -0.12 * S).addScaledVector(lft, other.k * side * S); tmp.y = walkY(go, tmp.x, tmp.z);
          swing(other, tmp, 0.16, Math.min(lift, 0.12 * S));
        } else other.at.y = walkY(go, other.at.x, other.at.z);
      }
    } else {
      // (a dart: the front foot under her and the back trailing, both off the ground; in the air: hanging, knees bent)
      for (let i = 0; i < 2; i++) {
        const ft = feet[i];
        if (mode === 'spin') {
          // (turned round on them fast, all the way (a spin of her claws): both feet carried round with her where they
          // stand, just off the ground, on the balls of them; set down where they are when she stops turning)
          const r = go.rest[i]; tmp.copy(lft).multiplyScalar(r[0] * S).addScaledVector(fwd, r[1] * S); tmp.y = ANK + 0.08 * S;
          ft.rel.lerp(tmp, Math.min(1, dt * 30));
        } else if (mode === 'dash') {
          const fr = i === front;
          tmp.copy(dir).multiplyScalar((fr ? 0.14 : -0.5) * S).addScaledVector(lft, ft.k * (fr ? 0.08 : 0.1) * S);
          tmp.y = ANK + (fr ? 0.1 : 0.16) * S;
          ft.rel.lerp(tmp, Math.min(1, dt * 22));
        } else {
          tmp.copy(lft).multiplyScalar(ft.k * 0.1 * S).addScaledVector(fwd, ft.k > 0 ? 0.1 : -0.16); tmp.y = 0.14 * S + (ft.k > 0 ? 0.14 : 0);
          ft.rel.lerp(tmp, Math.min(1, dt * 24));
        }
        ft.at.copy(go.pos).add(ft.rel);
        // (never under the ground where it is: a dart or a fall down a slope)
        const gy = walkY(go, ft.at.x, ft.at.z); if (ft.at.y < gy) { ft.at.y = gy; ft.rel.y = gy - go.pos.y; }
      }
    }
  };
  return api;
}
