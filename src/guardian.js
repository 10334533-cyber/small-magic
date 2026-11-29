// The guardian: a spirit that stands behind its caster while the spell of time is in hand. Our own: a tall knight of
// yellow light in white plate, hooded, a single slit of a visor glowing white, great gauntlets, no legs (below its
// waist it streams away in wisps), and behind its head a broken ring like the face of a clock, its hours marked and
// two of them missing. It floats at the caster's shoulder, swaying, and turns as they look.
//
// The other button, while the spell of time is in hand: it steps out before them and strikes, fist after fist, as
// fast as it can, at what is before them (each blow a little blast, and whoever is there is struck).
//
//   update(realDt, { show, barrage, feet, look })   each frame: whether it is out, whether it strikes, where they
//                                                   stand, and the way they look
//   hooks: hit(p) → whether it struck someone at p (main.js)
import * as THREE from 'three';

/** Its height (m) about the caster's feet; where it floats (m: to the right, behind, up); how fast it strikes (blows a second). */
const HOVER = 0.7, SIDE = 1.5, BACK = 0.15, RATE = 16;

export function createGuardian({ scene, fx, ruin, heard }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const body = new THREE.Group(); root.add(body);
  // its stuff: violet light for the body, ivory plate, a sea-green glow, dark bronze for the trims
  const violet = new THREE.MeshStandardMaterial({ color: '#e8c33a', emissive: '#b8901a', emissiveIntensity: 0.45, roughness: 0.4, transparent: true, opacity: 0.92 });
  const plate = new THREE.MeshStandardMaterial({ color: '#f6f3ea', emissive: '#7a776e', emissiveIntensity: 0.3, roughness: 0.35, metalness: 0.15, flatShading: true, transparent: true, opacity: 0.95 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 1.6), transparent: true });
  const bronze = new THREE.MeshStandardMaterial({ color: '#c9a227', roughness: 0.35, metalness: 0.8, flatShading: true, transparent: true, opacity: 0.95 });
  const wisp = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.2, 0.5), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  const mats = [violet, plate, glow, bronze];
  const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m; };

  // the trunk: a tapering chest of violet under an ivory breastplate, a six-sided core of the green light in it
  add(body, new THREE.CylinderGeometry(0.42, 0.26, 1.0, 8), violet, 0, 1.55, 0);
  add(body, new THREE.CylinderGeometry(0.46, 0.34, 0.62, 6, 1, false, -Math.PI / 2, Math.PI), plate, 0, 1.72, 0.02, 0, 0, 0);
  add(body, new THREE.CylinderGeometry(0.11, 0.11, 0.05, 6), glow, 0, 1.66, 0.38, Math.PI / 2, 0, 0);
  add(body, new THREE.TorusGeometry(0.3, 0.035, 6, 12), bronze, 0, 1.08, 0, Math.PI / 2, 0, 0);
  // below the waist: no legs; it streams away in cones of fainter and fainter light
  for (let i = 0; i < 4; i++) add(body, new THREE.ConeGeometry(0.3 - i * 0.05, 0.6, 8, 1, true), wisp, Math.sin(i * 1.7) * 0.05, 0.85 - i * 0.38, -0.05 * i, Math.PI, 0, 0);
  // the head: a tall hood drawn to a point, a visor's single slit of light across it, a bronze band about the brow
  const head = new THREE.Group(); head.position.set(0, 2.25, 0.02); body.add(head);
  add(head, new THREE.ConeGeometry(0.27, 0.78, 7), plate, 0, 0.22, -0.03, -0.18, 0, 0);
  add(head, new THREE.SphereGeometry(0.2, 10, 8), violet, 0, 0.02, 0.03);
  add(head, new THREE.BoxGeometry(0.3, 0.035, 0.05), glow, 0, 0.03, 0.21);
  add(head, new THREE.TorusGeometry(0.235, 0.025, 5, 14), bronze, 0, 0.1, 0, Math.PI / 2 - 0.12, 0, 0);
  // behind the head, the broken ring of a clock's face: its hours marked, two of them gone
  const halo = new THREE.Group(); halo.position.set(0, 2.32, -0.42); body.add(halo);
  add(halo, new THREE.TorusGeometry(0.62, 0.018, 6, 48, Math.PI * 2 * (10 / 12)), glow, 0, 0, 0, 0, 0, Math.PI / 3);
  for (let h = 0; h < 12; h++) { if (h === 4 || h === 5) continue; const a = (h / 12) * Math.PI * 2; add(halo, new THREE.BoxGeometry(0.03, 0.12, 0.02), bronze, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0, 0, 0, a + Math.PI / 2); }
  const hand = add(halo, new THREE.BoxGeometry(0.02, 0.42, 0.02), glow, 0, 0.18, 0.01);
  // the shoulders: great rounded pauldrons of ivory, each with a short bronze horn
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.52 * sx, 1.95, 0); body.add(sh);
    add(sh, new THREE.SphereGeometry(0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.7), plate, 0, 0.04, 0);
    add(sh, new THREE.ConeGeometry(0.06, 0.26, 5), bronze, 0.12 * sx, 0.22, 0, 0, 0, -0.5 * sx);
    // the arm: violet, the forearm in a great ivory gauntlet, the fist bronze-knuckled
    const upper = new THREE.Group(); sh.add(upper);
    add(upper, new THREE.CylinderGeometry(0.11, 0.09, 0.5, 8), violet, 0, -0.3, 0);
    const fore = new THREE.Group(); fore.position.set(0, -0.56, 0); upper.add(fore);
    add(fore, new THREE.CylinderGeometry(0.17, 0.12, 0.48, 6), plate, 0, -0.24, 0);
    add(fore, new THREE.TorusGeometry(0.15, 0.025, 5, 10), bronze, 0, -0.06, 0, Math.PI / 2, 0, 0);
    const fist = add(fore, new THREE.BoxGeometry(0.22, 0.2, 0.22), plate, 0, -0.55, 0);
    add(fist, new THREE.BoxGeometry(0.24, 0.05, 0.08), bronze, 0, -0.04, 0.1);
    arms.push({ sh, upper, fore, fist, sx, t: 0 });
  }

  const hooks = { hit: null };
  let on = 0, clock = 0, out = 0, beat = 0, side = 0;
  const pos = V(), want = V(), fwd = V(), right = V(), tmp = V(), punchAt = V();
  return {
    set hit(fn) { hooks.hit = fn; },
    get shown() { return on > 0.02; },
    update(realDt, { show = false, barrage = false, feet = null, look = null } = {}) {
      clock += realDt;
      on += ((show || barrage ? 1 : 0) - on) * Math.min(1, realDt * 8);
      root.visible = on > 0.02;
      for (const m of mats) m.opacity = Math.min(m === glow ? 1 : 0.95, on * 0.95);
      wisp.opacity = 0.35 * on;
      if (!root.visible || !feet || !look) return;
      fwd.set(look.x, 0, look.z).normalize(); right.set(-fwd.z, 0, fwd.x);
      // where it floats: at their shoulder, behind; striking, it steps out before them
      out += ((barrage ? 1 : 0) - out) * Math.min(1, realDt * 12);
      want.copy(feet).addScaledVector(right, SIDE * (1 - out)).addScaledVector(fwd, -BACK * (1 - out) + 1.6 * out); want.y += HOVER * (1 - out) + 0.2 * out + Math.sin(clock * 1.8) * 0.08;
      if (pos.lengthSq() === 0) pos.copy(want);
      pos.lerp(want, Math.min(1, realDt * 7));
      root.position.copy(pos); root.scale.setScalar(0.6 + 0.4 * on);
      root.rotation.set(0, Math.atan2(fwd.x, fwd.z), 0);
      body.rotation.z = Math.sin(clock * 1.3) * 0.03;
      halo.rotation.z = clock * 0.15; hand.rotation.z = -clock * 1.2;
      // the arms: at rest, crossed loosely before it; striking, one fist and then the other, out and back, fast
      if (barrage) {
        beat += realDt * RATE;
        while (beat >= 1) {
          beat -= 1; side = 1 - side; const a = arms[side]; a.t = 1;
          // each blow lands a little before them, scattered about where they look
          punchAt.copy(pos).addScaledVector(fwd, 2.4).addScaledVector(right, (Math.random() - 0.5) * 1.2); punchAt.y += 1.4 + (Math.random() - 0.5) * 1.0;
          if (look.y) punchAt.y += look.y * 2;
          ruin?.blast(punchAt, 1.3, 1.5);
          hooks.hit?.(punchAt.clone());
          for (let k = 0; k < 6; k++) fx.spawn({ kind: 1, x: punchAt.x, y: punchAt.y, z: punchAt.z, vx: fwd.x * 8 + (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, vz: fwd.z * 8 + (Math.random() - 0.5) * 6, life: 0.2, size: [0.05, 0.012], colour: [1.8, 1.6, 0.7], drag: 2 });
          fx.spawn({ kind: 6, x: punchAt.x, y: punchAt.y, z: punchAt.z, life: 0.07, size: [0.5, 1.4], colour: [1.6, 1.4, 0.8], alpha: 0.6 });
          if (Math.random() < 0.35) heard?.('golem', { what: 'step', x: punchAt.x, z: punchAt.z });
        }
      } else beat = 0;
      for (const a of arms) {
        a.t = Math.max(0, a.t - realDt * RATE * 0.9);
        const k = Math.sin(Math.PI * Math.min(1, a.t));
        // (rest: arms down and a little forward; the blow: straight out before it)
        a.upper.rotation.set(-0.35 - 1.25 * k - (barrage ? 0.2 : 0), 0, a.sx * (0.18 - 0.12 * k));
        a.fore.rotation.set(-0.5 * (1 - k) - (barrage ? 0.3 * (1 - k) : 0), 0, 0);
        // (after-images of the fists as they go: a smear of violet light)
        if (k > 0.6) { a.fist.getWorldPosition(tmp); fx.spawn({ kind: 6, x: tmp.x, y: tmp.y, z: tmp.z, life: 0.08, size: [0.35, 0.35], colour: [1.6, 1.4, 0.6], alpha: 0.5 }); }
      }
      head.rotation.x = look.y ? -Math.asin(Math.max(-1, Math.min(1, look.y))) * 0.6 : 0;
    },
  };
}
