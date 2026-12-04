// Your own figure, seen from behind (V): a wandering sorcerer, made in Blender (tools/mage-model.py →
// public/models/mage.bin, and his staff beside it), stood up as Sister Lize is (lize-body.js) and moved here.
//
// He has no recorded moves: he is posed a frame at a time from where you are and what you are doing. His feet step
// under him as far as you go, the way you go; he leans into a run; his left arm swings; his right holds his staff
// upright before him, brings it up and forward as a spell gathers, and throws it out as the spell goes; in the air
// his feet hang and his arms come out. What swings of itself (his robe below the belt, his cloak, the end of his
// wrap, the point of his hood) is thrown about by all that, falls, and comes back to how it hangs.
//
// He has what main.js asks of the figure it stands behind (figure.js): body, held.heart, held.hand, drive, update.
import * as THREE from 'three';
import { loadBody } from './lize-body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, TAU = Math.PI * 2;
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PALE = new THREE.Color(0.56, 0.82, 1.0);
/** Held by something: how far over his feet the middle of him is, that he is turned about (m). */
const HELD_AT = 1.0;

export async function createMageFigure({ scene, air, dye = null, light = null }) {
  // (his cloak and robe hang looser than her veil, and his legs keep both out of them)
  const body = await loadBody({ air, dye, url: './models/mage.bin', face: null, held: './models/mage-staff.bin', scale: 1, legs: 'skirt cape',
    tune: { cape: { stiffness: 0.42, gravity: 0.95, drag: 0.5 }, skirt: { stiffness: 0.5, gravity: 0.85 }, hair: { stiffness: 0.4, gravity: 0.9, drag: 0.4 } } });
  if (!body.bident) throw new Error('his staff is not here');
  const fig = new THREE.Group(), staff = body.bident.mesh, TIP = body.bident.tip;
  body.root.visible = true; staff.visible = true; fig.add(body.root, staff); fig.visible = false; scene.add(fig);
  const ANKLE = body.ankle, UP = V(0, 1, 0);

  // ---- where you are and what you are doing (drive); and how he is, eased toward what that asks ----
  const s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, grounded: true, circle: 0, kick: 0, dash: 0 };
  const at = V(), fwd = V(), left = V(), dirW = V(), palm = V(), heart = V(0, 1.9, 0), footL = V(), footR = V(), tmp = V(), qYaw = new THREE.Quaternion(), colour = new THREE.Color();
  let dashK = 0;
  let gait = 0, raise = 0, kick = 0, air_ = 0, run = 0, moving = 0, breath = 0, landed = 0, wasGrounded = true, shown = false, reachT = null, vy = 0, lastY = 0;
  // (what is asked of him each frame, and what he is drawn as: each number eased to its want)
  const P = { hipsY: 0, hipsZ: 0, chest: 0, chestYaw: 0, head: 0, rx: -0.26, ry: 1.2, rz: 0.22, lx: 0.25, ly: 0.9, lz: 0.02, sx: 0.06, sy: 1, sz: 0.12 }, W = { ...P };

  const api = {
    /** What is shown or not (only from behind). */
    body: fig,
    /** Where a spell leaves him: his staff's crystal, in the world; and his free hand. */
    held: { heart(out) { return out.copy(heart); }, hand(out) { return body.palmAt('L', out); } },
    /**
     * Where you are and what you are doing: { x, y, z, yaw, vx, vz, grounded, circle, kick, colour, power }.
     * `carried`: { lean } when something has hold of you and you lie as it has you: all of you turned so (a
     * quaternion, in the world) about your middle; your free arm up to what has you, your legs trailing.
     */
    drive(o) {
      Object.assign(s, o);
      if (o.colour) colour.set(o.colour).multiplyScalar(0.55 + 0.5 * Math.min(2, o.power ?? 1)); else colour.copy(light ?? PALE);
      body.own.uLight.value.copy(colour);
    },
    /** His hand on space it has grabbed (sky.js): his free arm out to it, the next time he is posed. */
    reach(target, u) { reachT = { target, u }; },
    sheathe() {},
    update(dt = 1 / 60) {
      dt = clamp(dt, 1 / 240, 1 / 15);
      if (!shown) { shown = true; body.settle(); lastY = s.y; }
      at.set(s.x, s.y, s.z); fwd.set(Math.sin(s.yaw), 0, Math.cos(s.yaw)); left.set(fwd.z, 0, -fwd.x);
      const speed = Math.hypot(s.vx, s.vz), lz = s.vx * fwd.x + s.vz * fwd.z, lx = s.vx * left.x + s.vz * left.z;
      vy = (s.y - lastY) / dt; lastY = s.y; breath += dt;
      run += (Math.min(1, speed / 7.5) - run) * Math.min(1, dt * 8); moving += (smooth(speed, 0.25, 1.4) - moving) * Math.min(1, dt * 10);
      dashK += ((s.dash ? 1 : 0) - dashK) * Math.min(1, dt * (s.dash ? 22 : 9));
      air_ += ((s.grounded && !s.dash ? 0 : 1) - air_) * Math.min(1, dt * (s.grounded && !s.dash ? 14 : s.dash ? 20 : 8));
      raise += (Math.min(1, (s.circle ?? 0) * 1.2 + (s.kick ?? 0) * 0.6) - raise) * Math.min(1, dt * 12); kick += ((s.kick ?? 0) - kick) * Math.min(1, dt * 18);
      if (s.grounded && !wasGrounded) landed = 1; wasGrounded = s.grounded; landed = Math.max(0, landed - dt * 4);
      // (his step: as long as he goes fast, the way he goes; one foot down while the other comes through)
      const cyc = lerp(1.35, 2.7, run), half = cyc * 0.2 * moving;
      gait = (gait + (speed * dt) / cyc) % 1;
      const dx = speed > 0.2 ? lx / speed : 0, dz = speed > 0.2 ? lz / speed : 1;
      const foot = (k, out) => {
        const ph = (gait + k * 0.5) % 1, sx = k ? -1 : 1;
        let along, lift, pitch = 0;
        if (ph < 0.5) { along = lerp(half, -half, ph / 0.5); lift = 0; pitch = -8 * moving * (ph / 0.5); }
        else { const u = (ph - 0.5) / 0.5; along = lerp(-half, half, u * u * (3 - 2 * u)); lift = Math.sin(Math.PI * u) * (0.06 + 0.13 * run) * moving; pitch = 22 * moving * Math.cos(Math.PI * u); }
        // (in the air his feet hang, one before the other; going up they are drawn under him)
        const hangA = k ? -0.14 : 0.1, hangL = (k ? 0.1 : 0.22) + 0.12 * smooth(vy, 0, 6);
        along = lerp(along, hangA, air_); lift = lerp(lift, hangL, air_); pitch = lerp(pitch, 28, air_);
        out.copy(at).addScaledVector(left, sx * 0.085 + dx * along).addScaledVector(fwd, dz * along + 0.015).setY(at.y + ANKLE + lift);
        return pitch;
      };
      let pitchL = foot(0, footL), pitchR = foot(1, footR);
      const lean = s.carried?.lean ?? null;
      if (lean) {
        // (held: his feet are under him as he is turned, not under where he is; his legs all but straight, one a little before the other)
        for (const [k, out] of [[0, footL], [1, footR]]) out.set(0, 0, 0).addScaledVector(left, (k ? -1 : 1) * 0.1).addScaledVector(fwd, k ? -0.14 : 0.1).setY(ANKLE + (k ? 0.04 : 0.14) - HELD_AT).applyQuaternion(lean).add(at).setY(out.y + HELD_AT);
        pitchL = pitchR = 30;
      }
      const step = Math.sin(gait * TAU * 2), swing = Math.sin(gait * TAU);
      // ---- how he stands: lower and forward as he runs, sunk as he lands, back in the air ----
      W.hipsY = -0.02 - 0.035 * moving * Math.abs(step) * (0.5 + 0.5 * run) - 0.1 * landed - 0.03 * raise + 0.004 * Math.sin(breath * 1.7);
      W.hipsZ = 0.02 * run + 0.06 * dashK; W.hipsY -= 0.07 * dashK;
      W.chest = 4 + 13 * run + 5 * raise - 9 * air_ * smooth(vy, -2, 6) + 12 * landed + 0.8 * Math.sin(breath * 1.7);
      W.chest += 24 * dashK;
      W.chestYaw = -7 * moving * swing * (1 - dashK) - 10 * raise - 16 * kick;
      W.head = 5 - 6 * raise - 8 * run + 10 * air_ * smooth(-vy, 0, 8);
      // (his right hand on his staff, before him: brought up and forward as a spell gathers, thrown out as it goes)
      W.rx = -0.26 + 0.05 * raise; W.ry = 1.2 + 0.2 * raise + 0.05 * kick + 0.015 * moving * step + 0.06 * air_; W.rz = 0.22 + 0.2 * raise + 0.2 * kick + 0.05 * run;
      W.sx = 0.06 - 0.06 * raise; W.sy = 1; W.sz = 0.1 + 0.16 * run + 0.5 * raise + 0.55 * kick - 0.2 * air_ * smooth(vy, 0, 6);
      // (his left arm: it hangs and swings as he goes; out a little in the air; forward, open, as a spell gathers)
      W.lx = 0.25 + 0.12 * air_ - 0.03 * raise; W.ly = 0.9 + 0.2 * air_ + 0.36 * raise; W.lz = 0.02 + 0.2 * moving * swing * (0.5 + 0.5 * run) + 0.34 * raise;
      W.lz -= 0.3 * dashK; W.ly -= 0.1 * dashK * air_; W.lx += 0.06 * dashK; W.rz += 0.06 * dashK; W.sz += 0.3 * dashK; W.head -= 14 * dashK;
      // (held: his back arched, his free arm up over his head to what has him, his staff trailed)
      if (lean) { W.chest = -16; W.chestYaw = 0; W.head = -18; W.lx = 0.13; W.ly = 1.78; W.lz = 0.08; W.rx = -0.34; W.ry = 1.02; W.rz = -0.06; W.sx = -0.2; W.sy = 0.55; W.sz = -0.8; W.hipsY = 0; }
      const k = Math.min(1, dt * (13 + 12 * dashK)); for (const key in P) P[key] += (W[key] - P[key]) * k;
      const armL = { at: [P.lx, P.ly, P.lz], bend: [1, -0.3, -1] };
      if (reachT) {
        // (his free hand out to what he has hold of)
        tmp.copy(reachT.target).sub(at); const rx2 = tmp.dot(left), rz2 = tmp.dot(fwd), l = Math.hypot(rx2, tmp.y - 1.4, rz2) || 1, far = 0.52;
        armL.at = [0.17 + (rx2 / l) * far, 1.4 + ((tmp.y - 1.4) / l) * far, (rz2 / l) * far]; reachT = null;
      }
      body.pose({ dt, at, yaw: s.yaw, lean, pivot: HELD_AT, hips: [0, P.hipsY, P.hipsZ], hipTurn: [P.chest * 0.25, P.chestYaw * 0.3, 0], spine: [P.chest * 0.3, P.chestYaw * 0.3, 0], chest: [P.chest * 0.45, P.chestYaw * 0.4, 0],
        neck: [P.head * 0.4 - P.chest * 0.3, -P.chestYaw * 0.4, 0], head: [P.head * 0.6 - P.chest * 0.3, -P.chestYaw * 0.4, 0],
        armR: { at: [P.rx, P.ry, P.rz], bend: [-1, -0.5, -0.7] }, armL,
        legL: { at: footL, bend: [0.1, 0, 1], pitch: pitchL }, legR: { at: footR, bend: [-0.1, 0, 1], pitch: pitchR } });
      // ---- his staff: in his right hand, his hand closed round the way it stands; its crystal where a spell leaves ----
      dirW.set(0, 0, 0).addScaledVector(left, P.sx).addScaledVector(UP, P.sy).addScaledVector(fwd, P.sz).normalize(); if (lean) dirW.applyQuaternion(lean);
      body.hand('R', 'grip', dirW, palm);
      staff.position.copy(palm); staff.quaternion.setFromUnitVectors(UP, dirW).multiply(qYaw.setFromAxisAngle(UP, s.yaw));
      heart.copy(palm).addScaledVector(dirW, TIP);
    },
  };
  return api;
}
