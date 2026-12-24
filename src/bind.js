// The sandbox's Chains: they take the wizard who rehearses. Seals open round him, across your look, and a chain from
// each takes a wrist, an ankle, his chest, his waist; he is hauled up and hangs spread, facing you, and wrenches at
// them. Over the end of it they give one by one: the one under him, his legs, the one over him, and his arms last.
// Then he drops.
//
// chains.js draws them and keeps each chain's own short life. This file says who is held, for how long, and when each
// gives, as night-boss.js does against Erebus (whose numbers these are, at a man's size).
import * as THREE from 'three';
import { createChains } from './chains.js';

/** He is taken if he is within `from` metres and within `aim` of the middle of your look (a cosine). They bite `bites` seconds after the cast and haul him `lifts` metres up in `hauls`; he hangs `holds` seconds in all, and over the last `gives` of them they give one by one. They are hauled on every `jerks`. */
const B = { from: 80, aim: 0.8, lifts: 1.5, bites: 0.5, hauls: 0.45, holds: 5, gives: 2.2, jerks: 0.7 };
/** What each chain winds round: from this bone toward that one, so far along, so many metres from the middle of it. */
const HOLDS = [['LeftHand', 'LeftForeArm', 0.7, 0.07], ['RightHand', 'RightForeArm', 0.7, 0.07], ['LeftFoot', 'LeftLeg', 0.6, 0.08], ['RightFoot', 'RightLeg', 0.6, 0.08], ['Neck', 'Spine2', 0.9, 0.16], ['Hips', 'Spine1', 0.5, 0.18]];
const ORDER = [5, 3, 2, 4, 1, 0], K = 1 / 1.5;
const V = () => new THREE.Vector3();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function createBind({ scene, fx, camera, world, wizard, heard }) {
  const chains = createChains({ scene, fx, size: 0.6 });
  const fet = { on: false, t: 0, k: 0, yaw: 0, hang: 0, lift: 0, vy: 0, jerk: 0, gone: 0, w: [0, 0, 0, 0, 0, 0], big: [1, 1, 1, 1, 1, 1],
    ports: Array.from({ length: 6 }, V), faces: Array.from({ length: 6 }, V), at: Array.from({ length: 6 }, () => ({ a: V(), b: V(), r: 0.1 })) };
  const tmp = V(), tmp2 = V(), tmp3 = V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = V(), vb = V(), eul = new THREE.Euler();
  const chest = (out) => out.copy(wizard.body.position).setY(wizard.body.position.y + 1.15);
  const cue = (kind, o = {}) => heard?.('night', { what: 'chain', p: chest(tmp3), kind, ...o });
  chains.bite = (i) => { if (i % 2 === 0) cue('bite', { n: i / 2 }); };

  /** Where each chain holds him, from his bones as they are. */
  function bones() {
    const b = wizard.bones; if (!b) return;
    HOLDS.forEach(([n1, n2, part, r], i) => { const o1 = b[n1], o2 = b[n2] ?? b.Spine2 ?? b.Spine, A = fet.at[i]; if (!o1 || !o2) { chest(A.a); A.b.copy(A.a).y += 0.4; A.r = 0.3; return; }
      o1.getWorldPosition(A.a); o2.getWorldPosition(A.b); A.b.lerpVectors(A.a, A.b, part); A.r = r; });
  }
  function off(all) { if (!fet.on) return; fet.on = false; if (all) { for (let i = 0; i < 6; i++) chains.snap(i); cue('free'); } }

  return {
    chains,
    /** Whether they have him now. */
    get on() { return fet.on; },
    /** Whether he is theirs to place: held, or still coming down from them. */
    get holding() { return fet.on || fet.lift > 0; },
    /** How far over the ground he is, and the way he is turned. */
    get lift() { return fet.lift; }, get yaw() { return fet.yaw; },
    /** Your Chains are cast: whether they took him. `look`: the way you look. */
    take(look, source = camera.position, confirmed = false) {
      if (fet.on || fet.lift > 0 || (!confirmed && !wizard.body.visible)) return false;
      chest(tmp); tmp2.subVectors(tmp, source); const far = tmp2.length() || 1; if (!confirmed && (far > B.from || tmp2.dot(look) / far < B.aim)) return false;
      const me = wizard.body.position, yaw = Math.atan2(source.x - me.x, source.z - me.z), lx = Math.cos(yaw), lz = -Math.sin(yaw), fwx = Math.sin(yaw), fwz = Math.cos(yaw), g = world.ground(me.x, me.z);
      Object.assign(fet, { on: true, t: 0, yaw, hang: B.lifts, lift: 0, vy: 0, jerk: B.bites + B.hauls, gone: 0 });
      const cy = g + fet.hang + 1.15, put = (i, l, y, fw, big) => { fet.ports[i].set(me.x + lx * l * K + fwx * fw * K, y, me.z + lz * l * K + fwz * fw * K); fet.big[i] = big * K; fet.faces[i].set(me.x - fet.ports[i].x, cy - y, me.z - fet.ports[i].z).normalize(); };
      put(0, 5.2, cy + 3.1 * K, 0.9, 1.25); put(1, -5.2, cy + 3.1 * K, 0.9, 1.25); put(2, 4.1, g + 1.1 * K, -0.7, 1.15); put(3, -4.1, g + 1.1 * K, -0.7, 1.15); put(4, 0.7, cy + 5.4 * K, -2.6, 1.35);
      fet.ports[5].set(me.x, g + 0.45, me.z); fet.faces[5].set(0, 1, 0); fet.big[5] = 2.6 * K;
      bones(); chains.cast(fet.ports, fet.faces, fet.big); cue('throw');
      return true;
    },
    /** They let go of him at once (he is taken some other way). */
    clear() { off(true); fet.lift = 0; fet.vy = 0; },
    /** Each frame, before he is placed: how long they have had him, which give, and how high he hangs. */
    update(dt, realDt) {
      if (fet.on) {
        fet.t += dt;
        // (hauled up once they have him)
        const u = clamp((fet.t - B.bites) / B.hauls, 0, 1); fet.lift = fet.hang * (1 - (1 - u) ** 3);
        fet.jerk -= dt; if (fet.jerk <= 0) { fet.jerk = B.jerks; chains.jerk(1); cue('haul'); }
        // (they give one by one: each reddens, then parts)
        const first = B.holds - B.gives, each = B.gives / 5;
        for (let j = fet.gone; j < 6; j++) chains.strain(ORDER[j], clamp((fet.t - (first + j * each - 0.6)) / 0.6, 0, 1));
        while (fet.gone < 6 && fet.t >= first + fet.gone * each) { chains.snap(ORDER[fet.gone++]); cue(fet.gone === 6 ? 'free' : 'snap'); }
        if (fet.gone >= 6) { off(false); fet.vy = 0; }
      } else if (fet.lift > 0) { fet.vy -= 14 * dt; fet.lift = Math.max(0, fet.lift + fet.vy * dt); }
      if (chains.busy) bones();
      let held = 0; for (let i = 0; i < 6; i++) { const on = fet.on && chains.has(i) ? 1 : 0; held += on; fet.w[i] += (on - fet.w[i]) * (1 - Math.exp(-realDt * 12)); }
      fet.k += ((fet.on ? Math.min(1, held / 3) : 0) - fet.k) * (1 - Math.exp(-realDt * 8));
      chains.update(dt, fet.at, camera);
    },
    /** Each frame, after his own moves are set: each limb that is held is drawn out toward its seal, and he arches and wrenches at them. */
    pose() {
      const b = wizard.bones; if (!b || fet.k < 0.002) return;
      const limb = (n, child, to, w, bend) => { const o = b[n], c = b[child]; if (!o || !c || w < 0.002) return;
        o.parent.getWorldQuaternion(qa).invert(); o.getWorldPosition(va); va.subVectors(to, va).normalize().applyQuaternion(qa);
        o.quaternion.slerp(qb.setFromUnitVectors(vb.copy(c.position).normalize(), va), w); c.quaternion.slerp(qb.setFromEuler(eul.set(bend, 0, 0)), w); };
      const t = fet.t, wr = 0.5 + 0.5 * Math.sin(t * 9), jit = (i, to) => tmp3.copy(to).add(vb.set(Math.sin(t * 11 + i * 2.1), Math.sin(t * 13 + i), Math.sin(t * 9.5 + i * 4)).multiplyScalar(0.35));
      limb('LeftArm', 'LeftForeArm', jit(0, fet.ports[0]), fet.w[0], 0.25 * wr); limb('RightArm', 'RightForeArm', jit(1, fet.ports[1]), fet.w[1], 0.25 * (1 - wr));
      // (his legs: half toward their seals, half hanging)
      for (const [i, n, c] of [[2, 'LeftUpLeg', 'LeftLeg'], [3, 'RightUpLeg', 'RightLeg']]) { const o = b[n]; if (!o) continue; o.getWorldPosition(tmp); tmp.y -= 3; tmp.lerp(jit(i, fet.ports[i]), 0.5); tmp2.copy(tmp); limb(n, c, tmp2, fet.w[i] * 0.85, 0.3 + 0.25 * Math.sin(t * 8 + i)); }
      // (his back arches, his head goes back, and he wrenches from side to side)
      const k = fet.k; b.Spine1?.rotateX(-0.22 * k); b.Spine2?.rotateX(-0.2 * k); b.Spine?.rotateY(0.22 * k * Math.sin(t * 7.3)); b.Head?.rotateX(-0.45 * k + 0.12 * k * Math.sin(t * 15)); b.Head?.rotateY(0.3 * k * Math.sin(t * 6.1));
    },
  };
}
