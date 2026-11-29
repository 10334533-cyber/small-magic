// Your own figure, made here, for a copy that has no wizard in it (MISSING_ASSETS.md): a mage in a blue robe and a
// pointed hat, a staff in the right hand whose crystal is lit with the spell in hand. It stands in for the wizard
// when the view is from behind (V): it goes where they go, leans as they run, and raises the staff as they cast; and a
// spell leaves its crystal. It has what main.js asks of the wizard: body, held.heart, drive, update.
import * as THREE from 'three';

export function createFigure({ scene }) {
  const mat = (c, glow = 0.3) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(glow) });
  const fig = new THREE.Group(), body = new THREE.Group();
  fig.add(body);
  const robe = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.46, 0.12], [0.35, 0.7], [0.27, 1.12], [0.24, 1.3], [0, 1.32]].map(([x, y]) => new THREE.Vector2(x, y)), 18), mat('#1f3f7a'));
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.03, 6, 24).rotateX(Math.PI / 2).translate(0, 0.05, 0), mat('#e8e2c8', 0.5));
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 6, 20).rotateX(Math.PI / 2).translate(0, 0.98, 0), mat('#e8e2c8', 0.5));
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.42, 12).translate(0, 1.42, 0), mat('#183466'));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10).translate(0, 1.72, 0), mat('#e0b48c', 0.25));
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 14).translate(0, 2.12, 0).rotateZ(0.08), mat('#13284f'));
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 20).translate(0, 1.8, 0), mat('#13284f'));
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8).translate(0, -0.3, 0), mat('#183466'));
  armL.position.set(0.27, 1.58, 0); armL.rotation.z = 0.25;
  const arm = new THREE.Group(); arm.position.set(-0.27, 1.58, 0);
  arm.add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8).translate(0, -0.3, 0), mat('#183466')));
  // the staff in the right hand, and its crystal, lit with the spell in hand
  const staff = new THREE.Group(); staff.position.set(0, -0.56, 0.06); arm.add(staff);
  staff.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.9, 7).translate(0, 0.35, 0), mat('#5a3a22', 0.2)));
  const crystalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.6, 2.4) });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.1).scale(0.8, 1.5, 0.8).translate(0, 1.38, 0), crystalMat);
  staff.add(crystal);
  body.add(robe, trim, belt, chest, head, hat, brim, armL, arm);
  for (const m of [robe, trim, belt, chest, head, hat, brim, armL]) m.castShadow = true;
  fig.visible = false;
  scene.add(fig);

  const at = new THREE.Vector3(0, 1.38, 0), colour = new THREE.Color();
  let stride = 0, raise = 0, lean = 0, kick = 0;
  const api = {
    /** What is shown or not (only from behind). */
    body: fig,
    /** Where a spell leaves it: the staff's crystal, in the world. */
    held: { heart(out) { fig.updateMatrixWorld(true); return crystal.localToWorld(out.copy(at)); } },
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
      body.rotation.x = lean;
      body.position.y = 0.03 * Math.abs(Math.sin(stride * 3.4));
      arm.rotation.x = -0.4 - 1.4 * raise - 0.3 * kick; arm.rotation.z = -0.1;
      // (the staff kept upright in the hand as the arm comes up, leaning a little forward: its crystal ahead and high)
      staff.rotation.x = -arm.rotation.x - 0.15 + 0.5 * raise;
      armL.rotation.x = 0.2 * Math.sin(stride * 3.4);
    },
  };
  return api;
}
