// Your own figure, made here, for a copy that has no wizard in it (MISSING_ASSETS.md): a mage (mage.js) in a blue
// robe and a white beard, a staff in the right hand whose crystal is lit with the spell in hand. It stands in for the
// wizard when the view is from behind (V): it goes where they go, leans as they run, and raises the staff as they
// cast; and a spell leaves its crystal. It has what main.js asks of the wizard: body, held.heart, drive, update.
import * as THREE from 'three';
import { makeMage } from './mage.js';

export function createFigure({ scene }) {
  const { fig, body, arm, armL, staff, crystalMat } = makeMage({ robe: '#1f3f7a', dark: '#13284f', trim: '#e8e2c8', hat: '#13284f', skin: '#e0b48c', beard: '#eeeae0' });
  fig.visible = false;
  scene.add(fig);

  const at = new THREE.Vector3(0, 1.4, 0), colour = new THREE.Color();
  const L = THREE.MathUtils.lerp, ease = (u) => 1 - (1 - u) ** 3;
  /** The poses of the blows: the arm, the staff in the hand, the body turned and bent. */
  function strike(pose, u) {
    const e = ease(u), s = Math.sin(Math.PI * u);
    if (pose === 'swing' || pose === 'swing2') { const d = pose === 'swing' ? 1 : -1; arm.rotation.x = -1.45; arm.rotation.z = -0.2; staff.rotation.x = 1.0; staff.rotation.z = d * L(0.9, -0.9, e); body.rotation.y = d * L(0.9, -0.9, e); }
    else if (pose === 'thrust') { arm.rotation.x = -1.57; staff.rotation.x = 1.5; body.rotation.x = 0.25 * s; body.rotation.y = 0.3 * s; }
    else if (pose === 'smash') { arm.rotation.x = L(-2.9, -0.5, e); staff.rotation.x = 0.4; body.rotation.x = 0.35 * e; }
    else if (pose === 'up') { arm.rotation.x = L(-0.2, -2.9, e); staff.rotation.x = 0.2; body.rotation.x = -0.2 * s; }
    else if (pose === 'punch') { armL.rotation.x = -1.6 * s; armL.rotation.z = 0; body.rotation.y = 0.5 * s; body.rotation.x = 0.15 * s; }
    else if (pose === 'spin') { body.rotation.y = u * Math.PI * 6; arm.rotation.z = -1.3; arm.rotation.x = -0.3; staff.rotation.x = 1.5; }
    else if (pose === 'throw') { arm.rotation.x = L(-2.6, -1.3, e); staff.rotation.x = 0.8; body.rotation.y = -0.4 * s; }
  }
  let stride = 0, raise = 0, lean = 0, kick = 0;
  const api = {
    /** What is shown or not (only from behind). */
    body: fig,
    /** Where a spell leaves it: the staff's crystal, in the world. */
    held: { heart(out) { fig.updateMatrixWorld(true); return staff.localToWorld(out.copy(at)); } },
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
    update() {
      body.rotation.x = lean; body.rotation.y = 0; staff.rotation.z = 0; armL.rotation.z = 0.25;
      body.position.y = 0.03 * Math.abs(Math.sin(stride * 3.4));
      arm.rotation.x = -0.4 - 1.4 * raise - 0.3 * kick; arm.rotation.z = -0.1;
      // (the staff kept upright in the hand as the arm comes up, leaning a little forward: its crystal ahead and high)
      staff.rotation.x = -arm.rotation.x - 0.15 + 0.5 * raise;
      armL.rotation.x = 0.2 * Math.sin(stride * 3.4);
    },
    /** A blow being struck (melee.js): its pose, and how far through it (0 to 1). Laid over what update did. */
    swing(a) { if (a) strike(a.pose, a.u); },
  };
  return api;
}
