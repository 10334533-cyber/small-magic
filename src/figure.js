// Your own figure, made here, for a copy that has no wizard in it (MISSING_ASSETS.md): a mage (mage.js) in a blue
// robe and a white beard, a staff in the right hand whose crystal is lit with the spell in hand. It stands in for the
// wizard when the view is from behind (V): it goes where they go, leans as they run, and raises the staff as they
// cast; and a spell leaves its crystal. It has what main.js asks of the wizard: body, held.heart, drive, update.
//
// With the melee in hand (melee.js) the staff is slung across the back and it fights with its fists: a guard, and
// each blow drawn back, thrown, and recovered from, the body turning into it; every pose eased into from the last.
import * as THREE from 'three';
import { makeMage } from './mage.js';

export function createFigure({ scene }) {
  const { fig, body, arm, armL, staff, crystalMat } = makeMage({ robe: '#1f3f7a', dark: '#13284f', trim: '#e8e2c8', hat: '#13284f', skin: '#e0b48c', beard: '#eeeae0' });
  fig.visible = false;
  scene.add(fig);

  const at = new THREE.Vector3(0, 1.4, 0), colour = new THREE.Color();
  const L = THREE.MathUtils.lerp, DOWN = new THREE.Vector3(0, -1, 0);
  /** Ease in and out; and a blow's three parts: drawn back (to 0.3), thrown (to 0.5), recovered from (to 1). */
  const smooth = (u) => u * u * (3 - 2 * u);
  const phases = (u, a = 0.3, b = 0.5) => (u < a ? { k: 0, f: smooth(u / a) } : u < b ? { k: 1, f: smooth((u - a) / (b - a)) } : { k: 2, f: smooth((u - b) / (1 - b)) });
  /** Through three poses: rest → drawn back → struck → back toward rest. */
  const through = (u, rest, back, hit, a, b) => { const p = phases(u, a, b); return p.k === 0 ? L(rest, back, p.f) : p.k === 1 ? L(back, hit, p.f) : L(hit, rest, p.f * 0.85); };

  // the pose as it is drawn, and as it is wanted: eased from one to the other each frame
  const KEYS = ['ax', 'az', 'lx', 'lz', 'bx', 'by', 'bz', 'dy'];
  const now = Object.fromEntries(KEYS.map((k) => [k, 0])), want = { ...now };
  let stride = 0, raise = 0, lean = 0, kick = 0, sheathed = false, bob = 0;

  /** The guard: fists up before the face, a little crouched, swaying. */
  function guard() {
    Object.assign(want, { ax: -1.25, az: 0.35, lx: -1.15, lz: -0.3, bx: 0.14 + 0.03 * Math.sin(bob * 2), by: 0.15, bz: 0, dy: -0.06 + 0.02 * Math.sin(bob * 4) });
  }
  /** A blow's pose at u (0 to 1). */
  function blow(pose, u) {
    const s = Math.sin(Math.PI * u);
    if (pose === 'swing') { want.ax = through(u, -1.25, -0.7, -1.6, 0.28, 0.48); want.az = through(u, 0.35, -0.9, 0.55, 0.28, 0.48); want.by = through(u, 0.15, 0.7, -0.75, 0.28, 0.48); want.bx = 0.2; }
    else if (pose === 'swing2') { want.lx = through(u, -1.15, -0.7, -1.6, 0.28, 0.48); want.lz = through(u, -0.3, 0.9, -0.55, 0.28, 0.48); want.by = through(u, 0.15, -0.7, 0.75, 0.28, 0.48); want.bx = 0.2; }
    else if (pose === 'thrust') { want.ax = through(u, -1.25, -0.6, -1.65, 0.3, 0.45); want.az = 0.05; want.by = through(u, 0.15, 0.5, -0.45, 0.3, 0.45); want.bx = through(u, 0.14, 0.05, 0.32, 0.3, 0.45); }
    else if (pose === 'smash') { want.ax = through(u, -1.25, -3.0, -0.7, 0.35, 0.55); want.lx = through(u, -1.15, -2.9, -0.8, 0.35, 0.55); want.az = 0.25; want.lz = -0.25; want.bx = through(u, 0.14, -0.25, 0.45, 0.35, 0.55); want.dy = through(u, -0.06, 0.05, -0.18, 0.35, 0.55); }
    else if (pose === 'up') { want.ax = through(u, -1.25, -0.2, -2.9, 0.3, 0.5); want.az = 0.2; want.bx = through(u, 0.14, 0.4, -0.3, 0.3, 0.5); want.dy = through(u, -0.06, -0.25, 0.1, 0.3, 0.5); want.by = through(u, 0.15, 0.4, -0.2, 0.3, 0.5); }
    else if (pose === 'punch') { want.lx = through(u, -1.15, -0.5, -1.65, 0.32, 0.46); want.lz = 0; want.by = through(u, 0.15, -0.6, 0.6, 0.32, 0.46); want.bx = through(u, 0.14, 0.02, 0.3, 0.32, 0.46); want.dy = -0.08; }
    else if (pose === 'spin') { want.by = u * Math.PI * 6; want.az = 1.35; want.lz = -1.35; want.ax = -0.2; want.lx = -0.2; want.bx = 0.08; want.dy = -0.1 * s; }
    else if (pose === 'throw') { want.ax = through(u, -1.25, -2.7, -1.3, 0.3, 0.5); want.az = 0.1; want.by = through(u, 0.15, 0.5, -0.5, 0.3, 0.5); }
  }

  const api = {
    /** What is shown or not (only from behind). */
    body: fig,
    /** Where a spell leaves it: the staff's crystal, in the world. */
    held: { heart(out) { fig.updateMatrixWorld(true); return staff.localToWorld(out.copy(at)); }, hand(out) { fig.updateMatrixWorld(true); return arm.localToWorld(out.set(0, -0.66, 0)); } },
    /** Where they are and what they are doing: { x, y, z, yaw, vx, vz, grounded, circle, kick, colour, power }. */
    drive(o) {
      fig.position.set(o.x, o.y, o.z); fig.rotation.y = o.yaw;
      const speed = Math.hypot(o.vx, o.vz);
      lean += (0.1 * Math.min(1, speed / 5) + (o.grounded ? 0 : 0.12) - lean) * 0.2;
      stride += speed * 0.05;
      raise += (Math.min(1, (o.circle ?? 0) * 1.2 + (o.kick ?? 0) * 0.6) - raise) * 0.25;
      kick = o.kick ?? 0;
      if (o.colour) colour.set(o.colour).multiplyScalar(0.8 + 0.8 * Math.min(2, o.power ?? 1)); else colour.setRGB(0.6, 1.6, 2.4);
      crystalMat.color.copy(colour);
    },
    /** The staff slung across the back (the melee in hand), or in the hand again. */
    sheathe(v) {
      if (v === sheathed) return;
      sheathed = v;
      if (v) { body.add(staff); staff.position.set(0.12, 0.62, -0.36); staff.rotation.set(-0.12, 0, 0.42); }
      else { arm.add(staff); staff.position.set(0, -0.62, 0.06); staff.rotation.set(0, 0, 0); }
    },
    update(dt = 1 / 60) {
      bob += dt;
      if (sheathed) return;
      body.rotation.set(lean, 0, 0);
      body.position.y = 0.03 * Math.abs(Math.sin(stride * 3.4));
      arm.rotation.x = -0.4 - 1.4 * raise - 0.3 * kick; arm.rotation.z = -0.1;
      // (the staff kept upright in the hand as the arm comes up, leaning a little forward: its crystal ahead and high)
      staff.rotation.x = -arm.rotation.x - 0.15 + 0.5 * raise;
      armL.rotation.x = 0.2 * Math.sin(stride * 3.4); armL.rotation.z = 0.25;
    },
    /** Its hand on space it has grabbed (sky.js): the arm out to it, the other out for balance, leaning back the tighter it is (u, 0 to 1). */
    reach(target, u) {
      guard();
      Object.assign(want, { lx: -0.5, lz: -0.75, bx: -0.12 * u + 0.05, by: 0.3 + 0.25 * u, dy: -0.04 - 0.06 * u });
      for (const key of KEYS) now[key] += (want[key] - now[key]) * 0.3;
      armL.rotation.set(now.lx, 0, -now.lz);
      body.rotation.set(lean * 0.5 + now.bx, now.by, 0); body.position.y = now.dy;
      fig.updateMatrixWorld(true);
      const d = body.worldToLocal(target.clone()).sub(arm.position);
      if (d.lengthSq() > 1e-6) arm.quaternion.setFromUnitVectors(DOWN, d.normalize());
    },
    /** With the melee in hand, each frame: a blow being struck (melee.js: { pose, u }), or the guard; eased into. */
    swing(a) {
      guard();
      if (a) blow(a.pose, a.u);
      const k = a?.pose === 'spin' ? 1 : 0.38;
      for (const key of KEYS) now[key] += (want[key] - now[key]) * k;
      arm.rotation.set(now.ax, 0, -now.az); armL.rotation.set(now.lx, 0, -now.lz);
      body.rotation.set(lean * 0.5 + now.bx, now.by, now.bz);
      body.position.y = now.dy + 0.02 * Math.abs(Math.sin(stride * 3.4));
    },
  };
  return api;
}
