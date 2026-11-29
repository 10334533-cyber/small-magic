// The golem: twenty-three metres of dressed stone (structures.js) that walks, and strikes.
//
// It stands where it was built until whoever walks the meadow comes within WAKE of it, or it is hurt; then its eyes
// are on them. It turns to face them and comes on, slowly, a great stride at a time, and the ground shakes under each
// foot (each leaves its print). Close enough, it raises its right fist over its head, leans, and brings it down on the
// ground before it: a crater, a blast that throws what is near, and whoever is near it thrown back.
//
// It is moved by its bones (GOLEM_BONES): each frame they are posed (the walk, the blow), and every piece it still
// carries is put where its bone takes it (ruin.golem.drive). What a spell breaks off it falls; what is no longer joined
// to its pelvis falls with it; and when too much of a leg or of its pelvis is gone it falls, whole, and the physics
// has it, to come apart by what holds.
//
// Measures: the meadow's for where it is (x, z) and whoever it is after; the physics' (x, -z, y) for its bones.
import * as THREE from 'three';
import { GOLEM_BONES } from './structures.js';

/** How near they must come for it to wake (m); how fast it walks (m/s) and turns (rad/s); how near it strikes from (m). */
const WAKE = 38, SPEED = 2.4, TURN = 0.55, REACH = 13;
/** The walk: how far each leg swings (rad), how far the knee bends, how far the arms swing; metres walked per radian of the stride. */
const SWING = 0.35, KNEE = 0.55, ARMS = 0.22, PER = (2 * 2 * 9 * Math.sin(0.35)) / (2 * Math.PI);
/** The blow: how long it raises its fist, brings it down, and takes to stand again (s). */
const RAISE = 1.3, DOWN = 0.32, AFTER = 1.1, REST = 1.6;
/** It falls when it has less than this of either leg, or of its pelvis. */
const LEGS = 0.45, HIPS = 0.5;

export function createGolem({ ruin, world, fx, walker, camera, heard }) {
  const rig = ruin?.golem;
  if (!rig) return null;
  const B = Object.fromEntries(GOLEM_BONES.map((b, i) => [b.name, i]));
  const n = GOLEM_BONES.length, M = Array.from({ length: n }, () => new THREE.Matrix4()), Q = Array.from({ length: n }, () => new THREE.Quaternion());
  const T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4(), R = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'ZYX'), v = new THREE.Vector3(), fist = new THREE.Vector3();
  const rnd = fx.rnd;
  // where it was built (the physics'), and where it is now (the meadow's), which way it faces (about the up, from its front as built)
  const O = rig.O, home = { x: O[0], z: -O[1], yaw: 0 };
  // its state, all of it plain numbers (the spell of time writes it down and puts it back: memory, recall)
  let st = { phase: 'sleep', x: home.x, z: home.z, yaw: 0, stride: 0, t: 0, rest: 0, lean: 0, armR: 0, foreR: 0, look: 0, struck: 0, fell: 0, vx: 0, vz: 0 };
  const start = { ...st };
  const angles = new Float32Array(n * 3);
  let total = 0, shake = 0, lastStep = 0, hurt = 0;
  const near = (x, z) => Math.max(0, 1 - Math.hypot(x - camera.position.x, z - camera.position.z) / 120);

  /** Its bones posed: each a turn (x roll, y pitch, z yaw) about its pivot, in its own measures. */
  function pose() {
    angles.fill(0);
    const s = Math.sin(st.stride), c = Math.cos(st.stride), walking = st.phase === 'walk' ? 1 : 0;
    const set = (b, x, y, z) => { angles[b * 3] = x; angles[b * 3 + 1] = y; angles[b * 3 + 2] = z; };
    // the legs: forward is a turn down the front (negative); the knee of the leg coming through bends
    set(B.thighL, 0, -SWING * s * walking, 0); set(B.thighR, 0, SWING * s * walking, 0);
    set(B.shinL, 0, KNEE * Math.max(0, c) * walking, 0); set(B.shinR, 0, KNEE * Math.max(0, -c) * walking, 0);
    // the body: a roll from foot to foot as it walks, the lean of the blow, the head looking
    set(B.root, 0.04 * s * walking, 0, 0);
    set(B.torso, 0, st.lean + 0.05 * walking, 0.08 * s * walking);
    set(B.head, 0, -0.1 * st.lean, st.look);
    // the arms: swung against the legs; the right raised and brought down in the blow
    set(B.upperL, 0.08, ARMS * s * walking, 0); set(B.foreL, 0, -0.15 - 0.1 * walking * Math.max(0, -s), 0);
    set(B.upperR, -0.08, -ARMS * s * walking + st.armR, 0); set(B.foreR, 0, -0.15 + st.foreR, 0);
  }

  /** Each bone's place and turn in the physics' measures, from its parent's. */
  function bones() {
    // (the foot of the leg it stands on stays on the ground: as the legs swing the body comes down a little)
    const swing = SWING * Math.abs(Math.sin(st.stride)) * (st.phase === 'walk' ? 1 : 0), drop = 9 * (1 - Math.cos(swing));
    const px = st.x, py = -st.z, pz = world.ground(st.x, st.z) + 0.15 - drop - 0.25 * st.lean;
    for (let b = 0; b < n; b++) {
      const bone = GOLEM_BONES[b], P = bone.pivot;
      e.set(angles[b * 3], angles[b * 3 + 1], angles[b * 3 + 2], 'ZYX');
      q.setFromEuler(e);
      R.makeRotationFromQuaternion(q);
      // T(pivot) R T(-pivot)
      T1.makeTranslation(P[0], P[1], P[2]); T2.makeTranslation(-P[0], -P[1], -P[2]);
      const local = T1.multiply(R).multiply(T2);
      if (bone.parent < 0) {
        Q[b].setFromAxisAngle(v.set(0, 0, 1), st.yaw).multiply(q);
        M[b].makeRotationZ(st.yaw).setPosition(px, py, pz).multiply(local);
      } else {
        Q[b].copy(Q[bone.parent]).multiply(q);
        M[b].copy(M[bone.parent]).multiply(local);
      }
    }
  }

  /** The ground is struck at p (the meadow's): a crater, a blast, the turf thrown, dust, and whoever is near thrown back. */
  function slam(p) {
    heard?.('golem', { what: 'slam', p: p.clone() });
    ruin.blast(p, 6.5, 2.4, { spare: true });
    if (world.digs && world.ground(p.x, p.z) > world.water) { world.dig(p.x, p.z, 4.6, 1.5); ruin.heave?.(p.x, p.z, 4.6, { sods: 14, clods: 30, power: 0.9 }); }
    for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, sp = 8 + 16 * Math.random(); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * 2, y: world.ground(p.x, p.z) + 0.6, z: p.z + Math.sin(a) * 2, vx: Math.cos(a) * sp, vy: 1 + 3 * Math.random(), vz: Math.sin(a) * sp, life: 1.4 + Math.random(), size: [1.4, 5], colour: [0.62, 0.55, 0.47], alpha: 0.4, drag: 1.4 }); }
    for (let i = 0; i < 40; i++) fx.spawn({ kind: 1, x: p.x, y: p.y + 0.5, z: p.z, vx: rnd(14), vy: 4 + 10 * Math.random(), vz: rnd(14), life: 0.8 + Math.random(), size: [0.12, 0.04], colour: [1, 0.7, 0.4], grav: -9, drag: 0.6 });
    shake = Math.max(shake, 1.6 * near(p.x, p.z) + 0.3);
    // whoever is near: thrown back and up, harder the nearer
    const f = walker.feet, dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz);
    if (d < 12) { const k = 1 - d / 12, l = d || 1; walker.vel.y = Math.max(walker.vel.y, 5 + 6 * k); walker.grounded = false; st.vx = (dx / l) * 18 * k; st.vz = (dz / l) * 18 * k; heard?.('hitSoft'); }
  }

  /** A foot comes down: the ground shakes, dust, its print. */
  function step(bone) {
    if (!rig.where(bone, v)) return;
    const x = v.x, z = -v.y;
    heard?.('golem', { what: 'step', x, z });
    shake = Math.max(shake, 0.5 * near(x, z));
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, sp = 3 + 5 * Math.random(); fx.spawn({ kind: 2, x: x + Math.cos(a) * 1.5, y: world.ground(x, z) + 0.3, z: z + Math.sin(a) * 1.5, vx: Math.cos(a) * sp, vy: 0.5 + Math.random(), vz: Math.sin(a) * sp, life: 1.2 + Math.random(), size: [0.8, 3], colour: [0.6, 0.54, 0.46], alpha: 0.3, drag: 1.3 }); }
    if (world.digs && world.ground(x, z) > world.water) world.dig(x, z, 1.9, 0.25, { lip: 0.08, rays: 0 });
  }

  const api = {
    get phase() { return st.phase; },
    /**
     * A Cleave's sheet (cleave.js onCut), or a flying slash's: if it passes through the golem, it does not stand it:
     * it falls, cut, and what is either side of the cut is thrown apart, broken.
     */
    cutBy({ eye, n, e1, e2, theta, reach }) {
      if (!rig.live || st.phase === 'dead') return false;
      const g = world.ground(st.x, st.z), p = new THREE.Vector3(), hits = [];
      for (let h = 1; h <= 22; h += 1.5) {
        p.set(st.x, g + h, st.z).sub(eye);
        if (Math.abs(p.dot(n)) > 3.2 || p.length() > reach + 4) continue;
        const a = Math.atan2(p.dot(e2), p.dot(e1)); if (a < Math.min(0, theta) - 0.2 || a > Math.max(0, theta) + 0.2) continue;
        hits.push(g + h);
      }
      if (!hits.length) return false;
      st.phase = 'dead'; heard?.('golem', { what: 'fall', x: st.x, z: st.z });
      const away = new THREE.Vector3(st.x, 0, st.z).sub(new THREE.Vector3(eye.x, 0, eye.z)).normalize();
      rig.fall([away.x * 6, -away.z * 6, 2]);
      // (broken where it was cut, and thrown apart either side)
      for (const y of hits) { const c = new THREE.Vector3(st.x, y, st.z); ruin.blast(c.clone().addScaledVector(n, 1.2), 5, 3.2); ruin.blast(c.clone().addScaledVector(n, -1.2), 5, 3.2); }
      shake = Math.max(shake, 1.4 * near(st.x, st.z));
      return true;
    },
    /** How hard the eye is shaken. */
    get shake() { return shake; },
    update(dt, realDt) {
      shake = Math.max(0, shake - realDt * 2.2);
      // whoever it threw is carried back over the ground, slowing
      if (Math.abs(st.vx) + Math.abs(st.vz) > 0.05 && dt > 0) { walker.shove(st.vx * dt, st.vz * dt); const k = Math.exp(-dt * 3.5); st.vx *= k; st.vz *= k; }
      if (!rig.live) { if (st.phase !== 'dead') st.phase = 'dead'; return; }
      if (st.phase === 'dead') return;
      // has too much of it gone? then it falls, whole
      const { n: has, of } = rig.counts(), frac = (b) => (has[b] ?? 0) / (of[b] || 1);
      const left = (frac(B.thighL) + frac(B.shinL)) / 2, right = (frac(B.thighR) + frac(B.shinR)) / 2, hips = frac(B.root), all = has.reduce((a, b) => a + (b ?? 0), 0);
      if (total && all < total) hurt = 1;
      total = all;
      if (left < LEGS || right < LEGS || hips < HIPS) {
        st.phase = 'dead'; heard?.('golem', { what: 'fall', x: st.x, z: st.z });
        const yaw = st.yaw, fwd = st.phase === 'walk' ? SPEED : 0;
        rig.fall([Math.cos(yaw) * fwd, Math.sin(yaw) * fwd, 0]);
        shake = Math.max(shake, 0.8 * near(st.x, st.z));
        return;
      }
      // (asleep it stands as it was built, and its stones are left at rest: nothing is moved, and the physics can sleep)
      if (st.phase === 'sleep' && dt > 0) { const f = walker.feet; if (Math.hypot(f.x - st.x, f.z - st.z) < WAKE || hurt) { st.phase = 'walk'; heard?.('golem', { what: 'wake', x: st.x, z: st.z }); shake = Math.max(shake, 0.3); } return; }
      if (dt <= 0) { pose(); bones(); rig.drive(M, Q, [0, 0, 0]); return; }
      const f = walker.feet, dx = f.x - st.x, dz = f.z - st.z, d = Math.hypot(dx, dz);
      // which way to them, as a turn about the up (its front as built is the physics' +x, the meadow's +x)
      const want = Math.atan2(-dz, dx), off = Math.atan2(Math.sin(want - st.yaw), Math.cos(want - st.yaw));
      st.look += (THREE.MathUtils.clamp(off, -0.5, 0.5) - st.look) * Math.min(1, dt * 2);
      st.rest = Math.max(0, st.rest - dt);
      const was = st.stride;
      if (st.phase === 'sleep') {
        if (d < WAKE || hurt) { st.phase = 'walk'; heard?.('golem', { what: 'wake', x: st.x, z: st.z }); shake = Math.max(shake, 0.3); }
      } else if (st.phase === 'walk') {
        st.yaw += THREE.MathUtils.clamp(off, -TURN * dt, TURN * dt);
        if (d < REACH && Math.abs(off) < 0.35 && st.rest <= 0) { st.phase = 'raise'; st.t = 0; heard?.('golem', { what: 'raise' }); }
        else if (d > REACH * 0.7) {
          // (it walks on the meadow, and no further out than the meadow goes)
          const go = Math.abs(off) < 1.2 ? SPEED * dt * (1 - Math.abs(off) / 1.6) : 0, nx = st.x + Math.cos(st.yaw) * go, nz = st.z - Math.sin(st.yaw) * go;
          if (Math.hypot(nx, nz + 4) < 82) { st.x = nx; st.z = nz; }
          st.stride += go / PER + (go ? 0 : dt * 0.9);
        } else st.stride += dt * 0.9;
        // (a foot comes down each time the stride passes a half-turn)
        const fell = Math.floor((st.stride + Math.PI / 2) / Math.PI), fellWas = Math.floor((was + Math.PI / 2) / Math.PI);
        if (fell !== fellWas) step(fell % 2 ? B.shinL : B.shinR);
      } else if (st.phase === 'raise') {
        st.t += dt; const u = Math.min(1, st.t / RAISE), k = u * u * (3 - 2 * u);
        st.armR = -2.75 * k; st.foreR = 0.65 * k; st.lean = -0.12 * k;
        // (and settles its feet)
        st.stride += (Math.round(st.stride / Math.PI) * Math.PI - st.stride) * Math.min(1, dt * 4);
        if (u >= 1) { st.phase = 'down'; st.t = 0; heard?.('golem', { what: 'swing' }); }
      } else if (st.phase === 'down') {
        st.t += dt; const u = Math.min(1, st.t / DOWN), k = u * u;
        st.armR = -2.75 + (2.75 - 0.78) * k; st.foreR = 0.65 * (1 - k); st.lean = -0.12 + 0.74 * k;
        if (u >= 1) {
          // the fist: where its knuckles are, out from the forearm's end
          pose(); bones(); fist.set(1.2, -5.9, 2.2).applyMatrix4(M[B.foreR]);
          slam(new THREE.Vector3(fist.x, world.ground(fist.x, -fist.y), -fist.y));
          st.phase = 'after'; st.t = 0; st.struck++;
        }
      } else if (st.phase === 'after') {
        st.t += dt; const u = Math.min(1, st.t / AFTER), k = u < 0.35 ? 0 : ((u - 0.35) / 0.65) ** 2;
        st.armR = -0.78 * (1 - k); st.lean = 0.62 * (1 - k); st.foreR = 0;
        if (u >= 1) { st.phase = 'walk'; st.rest = REST; st.armR = 0; st.lean = 0; }
      }
      pose(); bones();
      const going = st.phase === 'walk' ? SPEED : 0;
      rig.drive(M, Q, [Math.cos(st.yaw) * going * 0.3, Math.sin(st.yaw) * going * 0.3, 0]);
    },
    /** It stands again where it was built, asleep. */
    reset() { st = { ...start }; total = 0; hurt = 0; shake = 0; pose(); bones(); },
    /** For the spell of time. */
    memory() { return { ...st }; },
    recall(o) { st = { ...st, ...o }; },
  };
  pose(); bones();
  return api;
}
