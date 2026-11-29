// A mage, made here: what you are seen as from behind (figure.js) and what the rival is (rival.js), each in their
// own colours. A long robe flaring at its hem, a cape down the back, a mantle on the shoulders, sleeves that widen to
// the hands, a belt with a buckle; a pointed hat with a band, its tip bent back; a staff with a ring at its head and
// a crystal in the ring that takes the colour of the spell in hand. (Its hat stands straight on its head, its tip
// bent from where it is.)
import * as THREE from 'three';

export function makeMage({ robe, dark, trim, hat, skin, beard = null, eyes = null, crystal = [0.6, 1.6, 2.4], wood = '#5a3a22', glow = 0.3 }) {
  const mat = (c, g = glow) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(g), side: THREE.DoubleSide });
  const lathe = (pts, n = 20, a0 = 0, a1 = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n, a0, a1);
  const fig = new THREE.Group(), body = new THREE.Group();
  fig.add(body);
  const parts = [];
  const add = (m, to = body) => { to.add(m); parts.push(m); return m; };

  // the robe, its hem, the cape behind, the mantle on the shoulders
  add(new THREE.Mesh(lathe([[0, 0], [0.5, 0], [0.5, 0.05], [0.45, 0.16], [0.37, 0.62], [0.3, 1.0], [0.26, 1.3], [0, 1.32]], 22), mat(robe)));
  add(new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.03, 6, 26).rotateX(Math.PI / 2).translate(0, 0.07, 0), mat(trim, 0.5)));
  add(new THREE.Mesh(lathe([[0.31, 1.5], [0.36, 1.25], [0.47, 0.5], [0.55, 0.06]], 16, Math.PI - 1.25, 2.5), mat(dark)));
  add(new THREE.Mesh(lathe([[0.12, 1.68], [0.24, 1.63], [0.35, 1.52], [0.39, 1.4], [0.37, 1.36]], 18), mat(dark)));
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.26, 0.42, 14).translate(0, 1.4, 0), mat(robe)));
  // the belt and its buckle
  add(new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 6, 20).rotateX(Math.PI / 2).translate(0, 0.98, 0), mat(trim, 0.5)));
  add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.03).translate(0, 0.98, 0.3), mat('#e8c25a', 0.6)));
  // the head, and a beard or eyes that glow
  add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12).translate(0, 1.76, 0), mat(skin, 0.25)));
  if (beard) add(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 10).rotateX(Math.PI).translate(0, 1.58, 0.1), mat(beard, 0.4)));
  let eyeMat = null;
  if (eyes) { eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...eyes) }); for (const e of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat); m.position.set(e * 0.06, 1.77, 0.135); body.add(m); } }
  // the hat: a brim, a cone standing on it, a band round its foot, and its tip bent back from where the cone ends
  const hatG = new THREE.Group(); hatG.position.set(0, 1.86, 0); hatG.rotation.x = -0.06; body.add(hatG);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.45, 0.03, 24), mat(hat)), hatG);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.56, 18, 1, true).translate(0, 0.28, 0), mat(hat)), hatG);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.25, 0.08, 18, 1, true).translate(0, 0.05, 0), mat(trim, 0.5)), hatG);
  const tip = new THREE.Group(); tip.position.set(0, 0.5, 0); tip.rotation.x = -0.55; hatG.add(tip);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 12).translate(0, 0.18, 0), mat(hat)), tip);
  // the arms: sleeves that widen to the hands; the right holds the staff
  const sleeve = () => new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.6, 10, 1, true).translate(0, -0.3, 0), mat(robe));
  const hand = () => new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8).translate(0, -0.64, 0), mat(skin, 0.25));
  const armL = new THREE.Group(); armL.position.set(0.3, 1.56, 0); armL.rotation.z = 0.25; body.add(armL); add(sleeve(), armL); add(hand(), armL);
  const arm = new THREE.Group(); arm.position.set(-0.3, 1.56, 0); body.add(arm); add(sleeve(), arm); add(hand(), arm);
  const staff = new THREE.Group(); staff.position.set(0, -0.62, 0.06); arm.add(staff);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.036, 1.9, 8).translate(0, 0.35, 0), mat(wood, 0.2)), staff);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 20).translate(0, 1.4, 0), mat(wood, 0.2)), staff);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 8).rotateX(Math.PI).translate(0, 1.27, 0), mat(wood, 0.2)), staff);
  const crystalMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(...crystal) });
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09).scale(0.8, 1.5, 0.8).translate(0, 1.4, 0), crystalMat);
  staff.add(gem);
  for (const m of parts) m.castShadow = true;
  return { fig, body, arm, armL, staff, crystal: gem, crystalMat, eyeMat };
}
