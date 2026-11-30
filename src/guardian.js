// The guardian: a spirit that stands behind its caster while the spell of time is in hand. Our own: a tall knight of
// yellow light in white plate, hooded, a single slit of a visor glowing white, great gauntlets, no legs (below its
// waist it streams away in wisps), and behind its head a broken ring like the face of a clock, its hours marked and
// two of them missing. It floats at the caster's shoulder, swaying, and turns as they look.
//
// The other button, while the spell of time is in hand: tapped, it winds back and throws one great blow before them
// (a great burst, and whoever is there is thrown); held, it steps out and strikes, fist after fist, as fast as it
// can, arms of light striking beside its own (each blow a little burst, and whoever is there is struck).
// When time is stopped, it rears up with its hand to the sky, and the dial that is written across the sky (time.js)
// is written behind it too: its hands whirl, and stand still as the world does; wound back, they run back.
//
// Its own bar, on 8 (8 again: back to the spells): 1 calls it back, 2 a great blow, 3 the rush, 4 time stopped. Sent,
// it stays where the move ended until it is called back (or sent again, from there). Sent as the Cleave is drawn: a
// press takes its mark out, pressed again and held the way is drawn, let go it flies along it and does the move at
// its end; on the foe, it holds to them. Every great blow: impact frames, the world held an instant, a shake; the last blow throws
// whoever it strikes far, the way the drawing ended.
//
//   update(realDt, { show, alt, down, feet, look, camera })   each frame: whether it is out, whether the other button is down,
//                                               whether the left button is down (the stand's bar), where they
//                                               stand, the way they look, and the camera
//   steer(x, y) → true while the way is being drawn (the look is the mouse's)
//   hooks: hit(p, heavy, dir, power, big) → whether it struck someone at p, thrown along dir as hard as power (main.js)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Its height (m) about the caster's feet; where it floats (m: to the right, behind, up); how fast it strikes (blows a second). */
const HOVER = 0.45, SIDE = 1.75, BACK = 0.4, RATE = 16;
/** The stand's own bar (8 goes to it and back): its moves, each sent along a way drawn with the mouse. */
export const STAND = [
  { key: 'standRecall', name: 'Stand: Recall', colour: '#cfe6ff', sides: 3, art: false },
  { key: 'standPunch', name: 'Stand: Punch', colour: '#ffd98a', sides: 4, art: false },
  { key: 'standOra', name: 'Stand: Ora Rush', colour: '#ffb347', sides: 8, art: false },
  { key: 'standWorld', name: 'Stand: Stop Time', colour: '#f6f3ea', sides: 12, art: false },
];
/** Sent: how fast it flies (m/s), how far short of the way's end it stops to strike (m), how fast the world goes while its mark is out. */
const FLY = 46, REACH_END = 1.6, SLOW = 0.08;
/** How near the mark or the way's end must be to the foe to hold to them (m); how far it will follow them from where it was sent (m). */
const HOLD_MARK = 1.15, HOLD_END = 1.6, FOLLOW = 4;
/** How long it rushes when sent to (s); how hard the last blow of the rush and the great blow throw (m/s). */
const RUSH = 1.5, THROW_PUNCH = 24, THROW_RUSH = 34;
/** The great blow sent from the stand's bar (2): how far it throws whoever it strikes (m), through whatever is in the way. */
const PUNCH_FAR = 30;

export function createGuardian({ scene, fx, ruin, heard, time = null, impact = null, bar = null, onToggle = null, ground = null, dig = null, chip = null, url = './models/guardian.glb' }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  let body = new THREE.Group(); root.add(body);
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
  let head = new THREE.Group(); head.position.set(0, 2.25, 0.02); body.add(head);
  add(head, new THREE.ConeGeometry(0.27, 0.78, 7), plate, 0, 0.22, -0.03, -0.18, 0, 0);
  add(head, new THREE.SphereGeometry(0.2, 10, 8), violet, 0, 0.02, 0.03);
  add(head, new THREE.BoxGeometry(0.3, 0.035, 0.05), glow, 0, 0.03, 0.21);
  add(head, new THREE.TorusGeometry(0.235, 0.025, 5, 14), bronze, 0, 0.1, 0, Math.PI / 2 - 0.12, 0, 0);
  // behind the head, the broken ring of a clock's face: its hours marked, two of them gone
  let halo = new THREE.Group(); halo.position.set(0, 2.32, -0.42); body.add(halo);
  add(halo, new THREE.TorusGeometry(0.62, 0.018, 6, 48, Math.PI * 2 * (10 / 12)), glow, 0, 0, 0, 0, 0, Math.PI / 3);
  for (let h = 0; h < 12; h++) { if (h === 4 || h === 5) continue; const a = (h / 12) * Math.PI * 2; add(halo, new THREE.BoxGeometry(0.03, 0.12, 0.02), bronze, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0, 0, 0, a + Math.PI / 2); }
  let hand = add(halo, new THREE.BoxGeometry(0.02, 0.42, 0.02), glow, 0, 0.18, 0.01);
  // the shoulders: great rounded pauldrons of ivory, each with a short bronze horn
  let arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(0.52 * sx, 1.95, 0); body.add(sh);
    add(sh, new THREE.SphereGeometry(0.27, 10, 8, 0, Math.PI * 2, 0, Math.PI / 1.7), plate, 0, 0.04, 0);
    add(sh, new THREE.ConeGeometry(0.06, 0.26, 5), bronze, 0.12 * sx, 0.22, 0, 0, 0, -0.5 * sx);
    // the arm: violet, the forearm in a great ivory gauntlet, the fist bronze-knuckled
    const upper = new THREE.Group(); sh.add(upper);
    add(upper, new THREE.CylinderGeometry(0.11, 0.09, 0.5, 8), violet, 0, -0.3, 0);
    const fore = new THREE.Group(); fore.name = `fore_${sx < 0 ? 'L' : 'R'}`; fore.position.set(0, -0.56, 0); upper.add(fore);
    add(fore, new THREE.CylinderGeometry(0.17, 0.12, 0.48, 6), plate, 0, -0.24, 0);
    add(fore, new THREE.TorusGeometry(0.15, 0.025, 5, 10), bronze, 0, -0.06, 0, Math.PI / 2, 0, 0);
    const fist = add(fore, new THREE.BoxGeometry(0.22, 0.2, 0.22), plate, 0, -0.55, 0); fist.name = `fist_${sx < 0 ? 'L' : 'R'}`;
    add(fist, new THREE.BoxGeometry(0.24, 0.05, 0.08), bronze, 0, -0.04, 0.1);
    add(sh, new THREE.SphereGeometry(0.31, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2.4), plate, 0, -0.06, 0);
    add(sh, new THREE.TorusGeometry(0.3, 0.018, 5, 16), bronze, 0, -0.04, 0, Math.PI / 2, 0, 0);
    add(sh, new THREE.BoxGeometry(0.05, 0.14, 0.24), glow, 0.27 * sx, -0.02, 0);
    add(upper, new THREE.SphereGeometry(0.12, 8, 6), plate, 0, -0.56, 0);
    add(upper, new THREE.ConeGeometry(0.05, 0.14, 4), bronze, 0, -0.56, -0.12, -Math.PI / 2, 0, 0);
    for (let r = 0; r < 3; r++) add(fore, new THREE.TorusGeometry(0.155 - r * 0.012, 0.014, 4, 10), bronze, 0, -0.14 - r * 0.11, 0, Math.PI / 2, 0, 0);
    add(fore, new THREE.BoxGeometry(0.03, 0.4, 0.02), glow, 0.13 * sx, -0.26, 0.06);
    add(fore, new THREE.BoxGeometry(0.2, 0.22, 0.04), plate, 0, -0.3, 0.14);
    for (let q = 0; q < 4; q++) add(fist, new THREE.BoxGeometry(0.045, 0.1, 0.06), plate, -0.075 + q * 0.05, -0.12, 0.08);
    add(fist, new THREE.BoxGeometry(0.06, 0.12, 0.08), plate, 0.13 * sx, -0.02, 0.06, 0, 0, 0.3 * sx);
    add(fist, new THREE.BoxGeometry(0.26, 0.06, 0.1), glow, 0, 0.06, 0.08);
    arms.push({ sh, upper, fore, fist, sx, t: 0 });
  }

  // (the breast: three bands of plate one over the next, seams of light between)
  for (let b = 0; b < 3; b++) { add(body, new THREE.CylinderGeometry(0.47 - b * 0.04, 0.44 - b * 0.04, 0.12, 8, 1, false, -Math.PI / 2, Math.PI), plate, 0, 1.96 - b * 0.16, 0.03); add(body, new THREE.CylinderGeometry(0.45 - b * 0.04, 0.45 - b * 0.04, 0.012, 8, 1, false, -Math.PI / 2, Math.PI), glow, 0, 1.89 - b * 0.16, 0.035); }
  // (a collar of six small plates about the neck)
  for (let c = 0; c < 6; c++) { const a = (c / 6) * Math.PI * 2; add(body, new THREE.BoxGeometry(0.14, 0.12, 0.04), plate, Math.sin(a) * 0.26, 2.07, Math.cos(a) * 0.26, -0.3, a, 0); }
  // (the core's ring of teeth, turning)
  let coreRing = new THREE.Group(); coreRing.position.set(0, 1.66, 0.4); body.add(coreRing);
  add(coreRing, new THREE.TorusGeometry(0.16, 0.02, 5, 18), bronze, 0, 0, 0);
  for (let q = 0; q < 10; q++) { const a = (q / 10) * Math.PI * 2; add(coreRing, new THREE.BoxGeometry(0.04, 0.05, 0.03), bronze, Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0, 0, 0, a); }
  // (the belly: ribbed, in narrowing rings)
  for (let r = 0; r < 4; r++) add(body, new THREE.CylinderGeometry(0.3 - r * 0.02, 0.29 - r * 0.02, 0.07, 8), r % 2 ? violet : plate, 0, 1.4 - r * 0.08, 0);
  // (a belt, a buckle of light, and plates hanging from it, that sway)
  add(body, new THREE.CylinderGeometry(0.33, 0.33, 0.09, 10), bronze, 0, 1.1, 0);
  add(body, new THREE.BoxGeometry(0.16, 0.13, 0.05), glow, 0, 1.1, 0.33);
  let tassets = [];
  for (let q = 0; q < 6; q++) { const a = (q / 6) * Math.PI * 2 + Math.PI / 6, g = new THREE.Group(); g.position.set(Math.sin(a) * 0.32, 1.05, Math.cos(a) * 0.32); g.rotation.y = a; body.add(g); add(g, new THREE.BoxGeometry(0.17, 0.42, 0.03), plate, 0, -0.21, 0.02); add(g, new THREE.BoxGeometry(0.17, 0.02, 0.035), bronze, 0, -0.4, 0.02); g.userData.base = g.quaternion.clone(); tassets.push(g); }
  // (on its back, two blades like folded wings, edged in light)
  for (const sx of [-1, 1]) { const f = new THREE.Group(); f.position.set(0.18 * sx, 1.9, -0.3); f.rotation.set(0.35, 0.45 * sx, 0.55 * sx); body.add(f); add(f, new THREE.BoxGeometry(0.08, 1.1, 0.03), plate, 0, 0.45, 0); add(f, new THREE.ConeGeometry(0.06, 0.35, 4), plate, 0, 1.15, 0); add(f, new THREE.BoxGeometry(0.015, 1.15, 0.035), glow, 0.05, 0.48, 0); }
  // (about it, gears of brass turning in the air, each its own way)
  let gears = [];
  for (let q = 0; q < 3; q++) {
    const gq = new THREE.Group(), r = 0.14 + q * 0.06; gq.userData = { a: (q / 3) * Math.PI * 2, r: 1.0 + q * 0.15, y: 1.5 + q * 0.35, spin: (q % 2 ? -1 : 1) * (1.5 + q) };
    add(gq, new THREE.TorusGeometry(r, 0.022, 5, 16), bronze, 0, 0, 0);
    for (let t = 0; t < 8; t++) { const a = (t / 8) * Math.PI * 2; add(gq, new THREE.BoxGeometry(0.04, 0.05, 0.03), bronze, Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), 0, 0, 0, a); }
    add(gq, new THREE.CylinderGeometry(0.03, 0.03, 0.04, 6), glow, 0, 0, 0, Math.PI / 2, 0, 0);
    body.add(gq); gears.push(gq);
  }
  // (the head: a crest along the hood, guards at the cheeks, a plate below the visor)
  add(head, new THREE.BoxGeometry(0.03, 0.5, 0.18), bronze, 0, 0.32, -0.06, -0.25, 0, 0);
  for (const sx of [-1, 1]) add(head, new THREE.BoxGeometry(0.04, 0.2, 0.16), plate, 0.19 * sx, -0.06, 0.08, 0, 0.35 * sx, 0);
  add(head, new THREE.BoxGeometry(0.22, 0.08, 0.06), plate, 0, -0.08, 0.18, 0.2, 0, 0);
  for (let q = 0; q < 3; q++) add(head, new THREE.BoxGeometry(0.012, 0.05, 0.065), bronze, -0.05 + q * 0.05, -0.08, 0.2);
  // (the ring behind it: an inner ring, and a second hand)
  add(halo, new THREE.TorusGeometry(0.4, 0.01, 4, 40), bronze, 0, 0, 0);
  let hand2 = add(halo, new THREE.BoxGeometry(0.015, 0.3, 0.02), plate, 0, 0.13, 0.015);
  // (below, the wisps wound about with ribbons of light)
  let ribbons = [];
  for (let q = 0; q < 2; q++) { const rb = add(body, new THREE.TorusGeometry(0.22 - q * 0.05, 0.012, 4, 24, Math.PI * 1.4), glow, 0, 0.75 - q * 0.4, 0, Math.PI / 2, 0, 0); rb.userData.axis = 'z'; ribbons.push(rb); }
  // The figure modelled in Blender (tools/guardian.py → public/models/guardian.glb): when it is here, it takes the place
  // of the one above, its parts found by name and its stuff by the names of its materials; without it, the one above.
  const smooth = (m) => { const c = m.clone(); c.flatShading = false; mats.push(c); return c; };
  const stuff = { violet, plate: smooth(plate), glow, bronze: smooth(bronze), wisp };
  wisp.side = THREE.DoubleSide;
  new GLTFLoader().loadAsync(url).then((gltf) => {
    const find = (n) => { const o = gltf.scene.getObjectByName(n); if (!o) throw new Error(`no ${n} in it`); return o; };
    // (every part found first: if one is missing, the one drawn as shapes stays as it was)
    const b = find('body'), h = find('head'), hl = find('halo'), h1 = find('hand'), h2 = find('hand2'), cr = find('coreRing');
    const ar = ['L', 'R'].map((s, i) => ({ sh: find(`sh_${s}`), upper: find(`upper_${s}`), fore: find(`fore_${s}`), fist: find(`fist_${s}`), sx: i ? 1 : -1, t: 0 }));
    const ts = [0, 1, 2, 3, 4, 5].map((q) => { const t = find(`tasset_${q}`); t.userData.base = t.quaternion.clone(); return t; });
    const gs = [0, 1, 2].map((q) => { const g = find(`gear_${q}`); g.userData = { a: (q / 3) * Math.PI * 2, r: 1.0 + q * 0.15, y: 1.5 + q * 0.35, spin: (q % 2 ? -1 : 1) * (1.5 + q) }; return g; });
    const rs = [0, 1].map((q) => { const r = find(`ribbon_${q}`); r.userData.axis = 'y'; return r; });
    gltf.scene.traverse((o) => { if (o.isMesh) { const k = o.material?.name?.replace(/\.\d+$/, ''); o.material = stuff[k] ?? stuff.plate; o.frustumCulled = false; } });
    root.remove(body); b.removeFromParent(); b.position.set(0, 0, 0); root.add(b);
    body = b; head = h; halo = hl; hand = h1; hand2 = h2; coreRing = cr; arms = ar; tassets = ts; gears = gs; ribbons = rs;
    for (const g of ghosts) g.removeFromParent(); ghosts = [];
    for (const g of spirits) g.removeFromParent(); spirits = [];
    for (const g of trail) g.removeFromParent(); trail = [];
  }).catch((e) => console.info('Guardian: public/models/guardian.glb not here (tools/guardian.py makes it); it is drawn as shapes.', e?.message ?? ''));
  // The rush: arms of light that strike beside its own, more than it has, each blow a blur (made at the first rush,
  // from its own arms, and again if the figure is changed)
  let ghosts = [];
  const ghostLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.0, 0.45), transparent: true, opacity: 0, depthWrite: false });
  const SPOTS = [[-0.34, 0.16, 0.12], [0.34, 0.16, 0.12], [-0.22, -0.22, 0.2], [0.22, -0.22, 0.2], [-0.5, 0.36, -0.05], [0.5, 0.36, -0.05]];
  // As it flies: copies of it left behind along the way, in gold light, fading (made at its first flight, and again
  // if the figure is changed)
  let trail = [], trailNext = 0, trailEvery = 0;
  const TRAIL = 9;
  const leave = () => {
    if (!trail.length) {
      for (let i = 0; i < TRAIL; i++) {
        const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.05, 0.5), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
        const g = body.clone(true);
        g.traverse((o) => { if (o.isMesh) { o.material = m; o.frustumCulled = false; } });
        const holder = new THREE.Group(); holder.add(g); holder.visible = false; holder.userData.m = m; scene.add(holder);
        trail.push(holder);
      }
    }
    const h = trail[trailNext]; trailNext = (trailNext + 1) % TRAIL;
    h.position.copy(root.position); h.quaternion.copy(root.quaternion); h.scale.copy(root.scale);
    h.userData.m.opacity = 0.26; h.visible = true;
  };
  // (and behind it, a spray of fists of spirit, greater than its own, thrown out past it and gone, over and over: the
  // weight behind the rush)
  let spirits = [];
  const SPIRITS = 16;
  const rush = () => {
    if (!spirits.length) {
      for (let i = 0; i < SPIRITS; i++) {
        const a = arms[i % 2], m = ghostLight.clone(), f = a.fist.clone(true), g = new THREE.Group();
        f.traverse((o) => { if (o.isMesh) o.material = m; });
        f.position.set(0, 0, 0); f.rotation.set(-Math.PI / 2, 0, 0); g.add(f); body.add(g);
        g.userData = { m, t: Math.random(), rate: 0.7 + Math.random() * 0.7, base: V() };
        const u = g.userData; u.base.set((Math.random() - 0.5) * 2.6, 1.1 + Math.random() * 1.7, -0.5 - Math.random() * 1.1); g.scale.setScalar(1.3 + Math.random() * 0.8);
        spirits.push(g);
      }
    }
    if (ghosts.length) return;
    SPOTS.forEach(([x, y, z], i) => {
      const a = arms[i % 2], g = new THREE.Group(), u = a.upper.clone(true);
      u.traverse((o) => { if (o.isMesh) o.material = ghostLight; });
      g.position.copy(a.sh.position).add(V(x, y, z)); g.add(u); body.add(g);
      const fore = u.getObjectByName(a.fore.name), fist = u.getObjectByName(a.fist.name);
      g.userData = { upper: u, fore, fist, sx: a.sx, t: (i * 0.37) % 1, rate: 0.8 + 0.35 * ((i * 7) % 5) / 5, spread: 0 };
      ghosts.push(g);
    });
  };
  // The spell of time, as it is cast: the dial written across the sky is written behind it too, small; its hands
  // whirl and then stand still, at the moment the world does. It stays there while time is stopped, its hands still,
  // and runs back as time is wound back.
  const dial = time?.dial?.() ?? null;
  if (dial) { dial.rotation.x = Math.PI / 2; dial.position.set(0, 2.15, -0.75); dial.visible = false; root.add(dial); }
  const D = dial?.material.uniforms;
  let dialOn = 0, dialSize = 0, dialHands = 0.9, dialSpin = 0, dialWritten = 0, dialGold = 0, wasPhase = 'idle';

  const hooks = { hit: null };
  // ---- the stand's bar (8): 1 calls it back behind them; a move chosen on 2 to 4. Sent as the Cleave is drawn
  // (cleave.js): a press takes its mark out (the world all but stops, the view is held, and the mouse carries the
  // mark over the view); pressed again and held, the way is drawn from the mark; let go, it flies along it and does
  // the move at its end. A press and let go without drawing sends it straight to the mark. The mark on the foe, or a
  // way ending near them, holds to them: it flies to them however they move, and keeps before them as it strikes.
  // The last blow throws whoever it strikes the way the drawing ended: drawn up at the end, they go up; across, across.
  // The right button puts the mark away. ----
  let standOn = false, chosen = 0, mode = 'idle', downWas = false, cancelWas = false;
  const brush = { x: 0, y: 0 };            // the mark: turns from the middle of the held view (right, down)
  const strokes = [];                       // the mark's places while the way was drawn
  const way = [];                           // the way in the world, from where it floats
  const heldQ = new THREE.Quaternion(), eyeAt = V(), eyeR = V(), eyeU = V(), eyeF = V();
  let lockOn = false;
  // (`parked`: where it was left after a move, there until it is called back or sent again)
  let trip = null, perform = null, parked = null, final = false, pendingStop = 0;
  const kdir = V(0, 0.3, 1);              // the way a blow throws
  let hitStop = 0, shakeNow = 0, oraHits = 0, blows = 0;
  // (thrown by a great blow: how long they are watched for, how far into it, where they were, how fast they went)
  let lastCrash = -9, flying = 0, flyFor = 0, haveLast = false, crashes = 0, lastSpeed = 0, lastVy = 0;
  // (thrown far by the stand's great blow: `plough`, how long it goes on breaking through what is in its way; and the
  // foe's afterimages left along the way, pale copies of their figure, fading)
  let plough = 0, ploughEvery = 0, ghostEvery = 0, foeGhosts = [], foeGhostNext = 0;
  const FOE_GHOSTS = 10;
  const foeGhost = () => {
    const fig = hooks.foeFigure?.(); if (!fig) return;
    if (!foeGhosts.length) {
      for (let i = 0; i < FOE_GHOSTS; i++) {
        const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.1, 0.85), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
        const g = fig.clone(true);
        g.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.material = m; o.frustumCulled = false; } });
        g.visible = false; g.userData.m = m; scene.add(g); foeGhosts.push(g);
      }
    }
    const g = foeGhosts[foeGhostNext]; foeGhostNext = (foeGhostNext + 1) % FOE_GHOSTS;
    fig.updateMatrixWorld(true);
    g.position.setFromMatrixPosition(fig.matrixWorld); g.quaternion.setFromRotationMatrix(fig.matrixWorld); g.scale.setFromMatrixScale(fig.matrixWorld);
    g.traverse((o) => { if (o !== g && o.visible === false) o.visible = false; });
    g.userData.m.opacity = 0.45; g.visible = true;
  };
  const lastFoe = V(), flyV = V();
  // (a crash: the air bent in a ring going out from it, `shockR` m out, so strong; the picture in its negative for `NEG` s)
  const shockAt = V(); let shockR = -1, shockP = 0, negT = 9;
  const NEG = 0.11;
  const lastBlow = V();
  // (over the view: the mark, a ring of gold; the way, a dashed line of gold; a red ring on the foe when it holds to them)
  const svgNS = 'http://www.w3.org/2000/svg';
  const overlay = document.createElementNS(svgNS, 'svg');
  overlay.setAttribute('style', 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:18;display:none;overflow:visible');
  const line = document.createElementNS(svgNS, 'polyline');
  line.setAttribute('style', 'fill:none;stroke:#ffd98a;stroke-width:3;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px #ffb347);stroke-dasharray:10 6');
  const mark = document.createElementNS(svgNS, 'circle');
  mark.setAttribute('r', '9'); mark.setAttribute('style', 'fill:#fff6dc55;stroke:#fff3c4;stroke-width:2.5;filter:drop-shadow(0 0 6px #ffb347)');
  const lockRing = document.createElementNS(svgNS, 'circle');
  lockRing.setAttribute('r', '34'); lockRing.setAttribute('style', 'fill:none;stroke:#ff5a3c;stroke-width:3;stroke-dasharray:14 8;filter:drop-shadow(0 0 8px #ff3b2f)');
  overlay.append(line, lockRing, mark);
  document.body.appendChild(overlay);
  let cam = null;
  const proj = V(), dirTmp = V(), hitTmp = V(), foeTmp = V();
  const onScreen = (q) => { proj.copy(q).project(cam); return proj.z > 1 ? null : [((proj.x + 1) / 2 * innerWidth), ((1 - proj.y) / 2 * innerHeight)]; };
  // the way from the held eye through the mark (as the Cleave's brush points)
  const dirOf = (bx, by, out) => out.set(Math.tan(bx), -Math.tan(by), -1).normalize().applyQuaternion(heldQ);
  // where a way from the eye comes to: the foe, if it passes near them; else the ground, or so far out
  const foeChest = () => { const f = hooks.foe?.(); return f ? foeTmp.copy(f) : null; };
  const hitAlong = (d, out) => {
    const f = foeChest();
    if (f) { const t = hitTmp.subVectors(f, eyeAt).dot(d); if (t > 0 && hitTmp.copy(eyeAt).addScaledVector(d, t).distanceTo(f) < HOLD_MARK) { out.copy(f); return true; } }
    for (let t = 1.5; t < 40; t += 0.5) {
      out.copy(eyeAt).addScaledVector(d, t);
      const g = ground?.(out.x, out.z) ?? -1e9;
      if (out.y < g + 0.3) { out.y = g + 1.3; return false; }
    }
    out.copy(eyeAt).addScaledVector(d, 18); return false;
  };
  const drawOverlay = () => {
    if (!cam || mode === 'idle') { overlay.style.display = 'none'; return; }
    const pts = [];
    for (const q of way) { const s = onScreen(q); if (s) pts.push(`${s[0].toFixed(1)},${s[1].toFixed(1)}`); }
    line.setAttribute('points', pts.join(' '));
    dirOf(brush.x, brush.y, dirTmp); const onFoe = hitAlong(dirTmp, hitTmp);
    const m = onScreen(hitTmp) ?? [innerWidth / 2, innerHeight / 2];
    mark.setAttribute('cx', m[0]); mark.setAttribute('cy', m[1]);
    const f = foeChest(), fs = f && (onFoe || lockOn) ? onScreen(f) : null;
    lockRing.style.display = fs ? '' : 'none';
    if (fs) { lockRing.setAttribute('cx', fs[0]); lockRing.setAttribute('cy', fs[1]); }
    overlay.style.display = '';
  };
  // the drawing made into a way in the world: from where it floats, through the places the mark was carried over
  const build = () => {
    way.length = 0; way.push(pos.clone().setY(pos.y + 1.4));
    lockOn = false;
    const list = strokes.length ? strokes : [brush];
    for (const s of list) { dirOf(s.x, s.y, dirTmp); const q = V(); if (hitAlong(dirTmp, q)) lockOn = true; else lockOn = false; way.push(q); }
    // (a way that ends near the foe ends on them)
    const f = foeChest(), end = way[way.length - 1];
    if (f && end.distanceTo(f) < HOLD_END) { end.copy(f); lockOn = true; }
  };
  addEventListener('keydown', (e) => {
    if (e.code === 'Digit8' && !e.repeat) { api.toggle(); return; }
    if (!standOn) return;
    // 1: called back behind them, from wherever it was left; 2 to 4, the moves
    if (e.code === 'Digit1') { api.recall(); return; }
    const n = ['Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
    if (n >= 0) { chosen = n; bar?.select(n + 1); }
  });
  let lunge = 0, faint = 1, on = 0, clock = 0, out = 0, beat = 0, side = 0, lean = 0, twist = 0, ora = 0;
  // (the button: a tap is one great blow; held, the rush. `held` how long it has been down; `punch` how far through
  // the great blow it is, -1 when there is none; `stop` how far through the casting of time, -1 when there is none)
  let wasAlt = false, held = 0, rushing = false, punch = -1, struck = false, stop = -1;
  const TAP = 0.2, PUNCH = 0.6, STOP = 1.7;
  const sway = new THREE.Quaternion(), xAxis = V(1, 0, 0);
  const pos = V(), want = V(), fwd = V(), right = V(), tmp = V(), punchAt = V();
  const ease = (x) => x * x * (3 - 2 * x), clamp01 = (x) => Math.max(0, Math.min(1, x));
  const span = (t, a, b) => clamp01((t - a) / (b - a));
  // a blow lands: a burst of the ground or whatever is there, and whoever is there is struck
  const land = (at, heavy) => {
    // (the last blow of the rush is the greatest)
    lastBlow.copy(at); blows++;
    const big = heavy && final, throwBy = big ? THROW_RUSH : heavy ? THROW_PUNCH : 0.6;
    ruin?.blast(at, big ? 3.4 : heavy ? 2.4 : 1.3, big ? 7 : heavy ? 4.5 : 1.5);
    const far = heavy && !big && perform?.move === 0 ? PUNCH_FAR : 0;
    const hitOk = hooks.hit?.(at.clone(), heavy, kdir.clone(), throwBy, big, far);
    // the ground under a blow is torn: a great blow digs a crater; the rush, a hole now and then
    const g = ground?.(at.x, at.z) ?? -1e9;
    if (heavy && at.y - g < 3) { dig?.(at.x, at.z, big ? 2.3 : 1.5, big ? 0.95 : 0.55); ruin?.heave?.(at.x, at.z, big ? 3 : 2, { sods: big ? 4 : 2, clods: big ? 12 : 6, power: 0.7, up: 3 }); }
    else if (!heavy && at.y - g < 2.6 && oraHits % 3 === 0) chip?.(at.x, at.z, 0.8, 0.22);
    // struck: the blow goes on through them, in rings of air out of their back
    if (hitOk) {
      const f = foeChest() ?? at;
      for (let r = 0; r < (heavy ? 3 : 1); r++) { const q = f.clone().addScaledVector(kdir, 0.9 + r * 0.9); fx.spawn({ kind: 6, x: q.x, y: q.y, z: q.z, life: heavy ? 0.12 + r * 0.04 : 0.06, size: heavy ? [0.9 + r * 0.5, 2.2 + r * 0.8] : [0.45, 1.0], colour: [1.6, 1.4, 0.8], alpha: heavy ? 0.7 - r * 0.15 : 0.4 }); }
      // (thrown: watched as they fly, for what they strike)
      if (far) { plough = 1.9; ploughEvery = 0; ghostEvery = 0; }
      if (heavy) { flying = 3.5; flyFor = 0; lastCrash = -9; haveLast = false; crashes = 0; }
    }
    // impact frames: long and hard for a great blow; for the rush, every fourth blow, a flicker
    if (heavy) { impact?.hit(at, big ? 0.22 : 0.14, 0.5); hitStop = big ? 0.14 : 0.09; shakeNow = Math.max(shakeNow, big ? 1.5 : 1.0); }
    else if (++oraHits % 4 === 0) { impact?.hit(at, 0.035, 0.5); shakeNow = Math.max(shakeNow, 0.25); }
    const n = heavy ? 26 : 6, v = heavy ? 14 : 8;
    for (let k = 0; k < n; k++) fx.spawn({ kind: 1, x: at.x, y: at.y, z: at.z, vx: fwd.x * v + (Math.random() - 0.5) * v * 0.8, vy: (Math.random() - 0.5) * v * 0.8, vz: fwd.z * v + (Math.random() - 0.5) * v * 0.8, life: heavy ? 0.35 : 0.2, size: [heavy ? 0.08 : 0.05, 0.012], colour: [1.8, 1.6, 0.7], drag: 2 });
    fx.spawn({ kind: 6, x: at.x, y: at.y, z: at.z, life: heavy ? 0.16 : 0.07, size: heavy ? [1.4, 3.6] : [0.5, 1.4], colour: [1.6, 1.4, 0.8], alpha: heavy ? 0.85 : 0.6 });
    if (heavy || Math.random() < 0.35) heard?.('golem', { what: 'step', x: at.x, z: at.z });
  };
  const aimAt = (at, reach, spreadX, spreadY, look) => { at.copy(pos).addScaledVector(fwd, reach).addScaledVector(right, spreadX); at.y += 1.5 + spreadY; if (look.y) at.y += look.y * reach * 0.9; return at; };

  const api = {
    set hit(fn) { hooks.hit = fn; },
    /** The stand's bar (8): in hand or not. */
    get standOn() { return standOn; },
    /** Its mark out or its way being drawn: the view is held, they stand where they are, the world all but stops. */
    get locked() { return mode !== 'idle'; },
    /** The foe's chest, or nothing (main.js): what its mark and its way hold to. */
    set foe(fn) { hooks.foe = fn; },
    /** The foe's figure (main.js): copied, pale, for its afterimages as it is thrown. */
    set foeFigure(fn) { hooks.foeFigure = fn; },
    toggle(v = !standOn) {
      if (v === standOn) return;
      standOn = v; mode = 'idle'; strokes.length = 0; way.length = 0; overlay.style.display = 'none';
      if (!standOn) api.recall();
      bar?.select(chosen + 1); onToggle?.(standOn);
      heard?.('zoltraak', { what: 'begin' });
    },
    /** Called back: it leaves where it was and flies back to its place behind them. */
    recall() {
      if (!parked && !perform && !trip) return;
      parked = null; perform = null; trip = null; rushing = false; punch = -1; final = false; mode = 'idle'; way.length = 0; overlay.style.display = 'none';
      heard?.('golem', { what: 'step', x: pos.x, z: pos.z });
    },
    /** Whether it has been left somewhere, out of its place (for checks). */
    get away() { return Boolean(parked || perform || trip); },
    /** Its mark out or its way being drawn: the mouse carries the mark, and the eye holds still (true then). */
    steer(x, y) {
      if (mode === 'idle' || !cam) return false;
      const half = (cam.fov * Math.PI) / 360, wide = Math.atan(Math.tan(half) * cam.aspect);
      brush.x = THREE.MathUtils.clamp(brush.x + x, -wide * 0.92, wide * 0.92);
      brush.y = THREE.MathUtils.clamp(brush.y + y, -half * 0.88, half * 0.88);
      const last = strokes[strokes.length - 1];
      if (mode === 'draw' && (!last || Math.hypot(brush.x - last.x, brush.y - last.y) > 0.01)) strokes.push({ x: brush.x, y: brush.y });
      return true;
    },
    /** The world held still for an instant as a great blow lands; all but stopped while its mark is out. */
    get pace() { return hitStop > 0 ? 0.05 : mode !== 'idle' ? SLOW : 1; },
    get shake() { return shakeNow; },
    /** A crash's bent air (page.js shock): where, how far out, how strong; and its instant of negative (0 to 1). */
    get shockAt() { return shockAt; }, get shockR() { return Math.max(0, shockR); }, get shockP() { return shockR >= 0 ? shockP : 0; },
    get neg() { return negT < NEG ? (negT < NEG * 0.5 ? 1 : 0.6) : 0; },
    /** Where its last blow landed, and how many it has thrown (for checks). */
    get lastBlow() { return lastBlow; }, get blows() { return blows; },
    /** How many times what they were thrown into has broken, since the last great blow (for checks). */
    get crashes() { return crashes; },
    get shown() { return on > 0.02; },
    /** Where it floats (its feet, as it were). */
    get at() { return root.position; },
    /** What it is doing, for stills and checks: 'rest', 'punch', 'rush' or 'stop'. */
    get doing() { return stop >= 0 ? 'stop' : punch >= 0 ? 'punch' : rushing ? 'rush' : 'rest'; },
    update(realDt, { show = false, alt = false, down = false, cancel = false, feet = null, look = null, camera = null } = {}) {
      clock += realDt;
      hitStop = Math.max(0, hitStop - realDt); shakeNow = Math.max(0, shakeNow - realDt * 3);
      if (camera) cam = camera;
      if (shockR >= 0) { shockR += realDt * 70; shockP = Math.max(0, 1 - shockR / 30) * 0.45; if (shockR > 30) shockR = -1; }
      if (negT < 9) negT += realDt;
      for (const g of foeGhosts) { if (!g.visible) continue; g.userData.m.opacity -= realDt * 1.4; if (g.userData.m.opacity <= 0) g.visible = false; }
      if (plough > 0) {
        plough -= realDt;
        const f = foeChest(), still = hitStop > 0 || mode !== 'idle' || (time && time.phase !== 'idle');
        if (f && !still) {
          // it goes through what is in its way: the trees about it thrown down, what is built torn and thrown, the
          // ground gouged where it passes low; rings of air go out from it as it goes, and it leaves pale copies of itself
          ploughEvery -= realDt; ghostEvery -= realDt;
          if (ploughEvery <= 0) {
            ploughEvery = 0.05;
            ruin?.flatten?.(f, 4);
            ruin?.blast(f, 3, 7);
            const gy = ground?.(f.x, f.z) ?? -1e9;
            if (f.y - gy < 2.6) { chip?.(f.x, f.z, 1.5, 0.55); for (let k = 0; k < 6; k++) fx.spawn({ kind: 1, x: f.x, y: gy + 0.3, z: f.z, vx: (Math.random() - 0.5) * 10, vy: 3 + Math.random() * 7, vz: (Math.random() - 0.5) * 10, life: 0.5, size: [0.08, 0.02], colour: [0.55, 0.45, 0.32], drag: 1.5 }); }
            fx.spawn({ kind: 6, x: f.x, y: f.y, z: f.z, life: 0.22, size: [1.2, 4.2], colour: [1.5, 1.35, 1.0], alpha: 0.55 });
            fx.spawn({ kind: 6, x: f.x, y: f.y, z: f.z, life: 0.1, size: [0.6, 2.2], colour: [1.8, 1.7, 1.4], alpha: 0.7 });
            shakeNow = Math.max(shakeNow, 0.35);
          }
          if (ghostEvery <= 0) { ghostEvery = 0.035; foeGhost(); }
        }
      }
      // thrown: if they are stopped short going fast (a trunk, a stone, a wall) or come down hard, what they struck breaks
      if (flying > 0) {
        flying -= realDt; flyFor += realDt;
        const f = foeChest(), still = hitStop > 0 || mode !== 'idle' || (time && time.phase !== 'idle');
        if (!f || still || realDt <= 0) haveLast = false;
        else {
          if (haveLast) {
            flyV.subVectors(f, lastFoe).divideScalar(realDt);
            const sp = Math.hypot(flyV.x, flyV.z);
            const wall = flyFor > 0.12 && lastSpeed > 6 && sp < lastSpeed * 0.35, floor = flyFor > 0.2 && lastVy < -7 && flyV.y > -1;
            if ((wall || floor) && crashes < 3 && flyFor - lastCrash > 0.35) {
              crashes++; lastCrash = flyFor;
              const at = f.clone(), gy = ground?.(at.x, at.z) ?? at.y - 1.1;
              // (a great burst, a wide crater, clods thrown; rings of air going out one after another, as many as
              // in its flight; the air about it bent, a ring going out; and the picture turned to its negative an instant)
              ruin?.blast(at, 5, 10);
              ruin?.flatten?.(at, 7);
              dig?.(at.x, at.z, floor ? 3.6 : 2.8, floor ? 1.5 : 1.0);
              ruin?.heave?.(at.x, at.z, floor ? 4.5 : 3.4, { sods: 8, clods: 24, power: 1.2, up: 6 });
              impact?.hit(at, 0.08, 0.5); shakeNow = Math.max(shakeNow, 1.8); hitStop = Math.max(hitStop, 0.08);
              for (let r = 0; r < 7; r++) fx.spawn({ kind: 6, x: at.x, y: at.y + 0.2 * r, z: at.z, life: 0.16 + r * 0.06, size: [1.5 + r * 1.3, 4 + r * 2.6], colour: [1.5, 1.35, 1.0], alpha: 0.75 - r * 0.08 });
              for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, sp = 8 + Math.random() * 16; fx.spawn({ kind: 2, x: at.x, y: gy + 0.5, z: at.z, vx: Math.cos(a) * sp, vy: 0.5 + Math.random() * 2, vz: Math.sin(a) * sp, life: 1.2 + Math.random(), size: [1, 4], colour: [0.6, 0.5, 0.38], alpha: 0.4, drag: 0.8 }); }
              shockAt.copy(at); shockR = 0; shockP = 1; negT = 0;
              for (let k = 0; k < 30; k++) fx.spawn({ kind: 1, x: at.x, y: gy + 0.3, z: at.z, vx: (Math.random() - 0.5) * 14, vy: 3 + Math.random() * 9, vz: (Math.random() - 0.5) * 14, life: 0.6, size: [0.09, 0.02], colour: [0.55, 0.45, 0.32], drag: 1.5 });
              fx.spawn({ kind: 6, x: at.x, y: at.y, z: at.z, life: 0.18, size: [1.8, 4.2], colour: [1.4, 1.2, 0.9], alpha: 0.7 });
              heard?.('golem', { what: 'step', x: at.x, z: at.z });
            }
            lastSpeed = sp; lastVy = flyV.y;
          }
          lastFoe.copy(f); haveLast = true;
        }
      }
      // the stand's bar, as the Cleave: a press takes the mark out; pressed again and held, the way is drawn; let go, it goes
      if (standOn && feet && look && cam) {
        const pressed = down && !downWas;
        if ((cancel && !cancelWas) && mode !== 'idle') { mode = 'idle'; way.length = 0; strokes.length = 0; heard?.('cleave', { what: 'cancel' }); }
        else if (pressed && mode === 'idle' && !trip && !perform) {
          mode = 'aim'; brush.x = 0; brush.y = 0; strokes.length = 0; way.length = 0;
          heldQ.copy(cam.quaternion); cam.getWorldPosition(eyeAt); eyeF.set(0, 0, -1).applyQuaternion(heldQ); eyeR.set(1, 0, 0).applyQuaternion(heldQ); eyeU.set(0, 1, 0).applyQuaternion(heldQ);
          heard?.('cleave', { what: 'aim' });
        } else if (pressed && mode === 'aim') { mode = 'draw'; strokes.length = 0; strokes.push({ x: brush.x, y: brush.y }); heard?.('cleave', { what: 'draw' }); }
        if (mode === 'draw') {
          if (strokes.length > 1) build(); else way.length = 0;
          if (!down) {
            // a way drawn, or (a press and let go where the mark is) straight to the mark
            const drew = strokes.length > 2;
            if (!drew) strokes.length = 0;
            build();
            // (the way the last blow throws: the way the mark was going as the drawing ended, a little onward too;
            // sent straight, straight on and a little up)
            const n = strokes.length, lx = n > 1 ? strokes[n - 1].x - strokes[Math.max(0, n - 5)].x : 0, ly = n > 1 ? strokes[n - 1].y - strokes[Math.max(0, n - 5)].y : 0;
            const end = way[way.length - 1], onward = V().subVectors(end, way[0]).setY(0).normalize();
            const throwWay = Math.hypot(lx, ly) > 0.02 ? eyeR.clone().multiplyScalar(lx).addScaledVector(eyeU, -ly).normalize().add(onward.clone().multiplyScalar(0.45)).normalize() : onward.clone().setY(0.35).normalize();
            let len = 0; for (let i = 1; i < way.length; i++) len += way[i].distanceTo(way[i - 1]);
            if (len > 0.4) { parked = null; trip = { pts: way.map((q) => q.clone()), t: 0, len, stopAt: Math.max(0.2, len - REACH_END), move: chosen, throwWay, lock: lockOn }; heard?.('cleave', { what: 'release', span: 0.5 }); }
            mode = 'idle'; way.length = 0; strokes.length = 0;
          }
        }
        drawOverlay();
      } else if (mode !== 'idle') { mode = 'idle'; way.length = 0; overlay.style.display = 'none'; }
      cancelWas = cancel;
      downWas = down;
      // the button: down and let go soon, the great blow; held on, the rush, until it is let go
      if (alt && !wasAlt) held = 0;
      if (alt) { held += realDt; if (held > TAP && punch < 0) rushing = true; }
      if (!alt && wasAlt) { if (!rushing && punch < 0) { punch = 0; struck = false; } rushing = false; }
      wasAlt = alt;
      // time cast: it raises its hand, and the dial is written behind it
      const phase = time?.phase ?? 'idle';
      if (phase !== 'idle' && wasPhase === 'idle') { stop = 0; dialWritten = 0; dialSize = 0; }
      wasPhase = phase;
      const busy = rushing || punch >= 0 || stop >= 0 || standOn || trip || perform || parked;
      on += ((show || busy ? 1 : 0) - on) * Math.min(1, realDt * 8);
      root.visible = on > 0.02;
      // (at rest in its place it is faint, so as not to stand in the way of the view; fainter still while the way is drawn)
      faint += ((mode !== 'idle' ? 0.3 : (rushing || punch >= 0 || stop >= 0 || trip || perform || parked) ? 1 : 0.55) - faint) * Math.min(1, realDt * 8);
      for (const m of mats) m.opacity = Math.min(m === glow ? 1 : 0.95, on * 0.95 * faint);
      wisp.opacity = 0.35 * on * faint;
      if (!root.visible || !feet || !look) { if (dial) dial.visible = false; punch = -1; stop = -1; rushing = false; return; }
      fwd.set(look.x, 0, look.z).normalize(); right.set(-fwd.z, 0, fwd.x);
      // sent: it flies along the way, facing as it goes; at its end, it does what it was sent to do, there
      let face = null;
      if (trip) {
        // (holding to the foe: its way's end goes where they go)
        let f = trip.lock ? foeChest() : null;
        trip.sentTo ??= trip.pts[trip.pts.length - 1].clone();
        if (f && f.distanceTo(trip.sentTo) > FOLLOW) { f = null; trip.lock = false; }
        if (f) { trip.pts[trip.pts.length - 1].copy(f); let len = 0; for (let i = 1; i < trip.pts.length; i++) len += trip.pts[i].distanceTo(trip.pts[i - 1]); trip.len = len; trip.stopAt = Math.max(0.2, len - REACH_END); }
        trip.t = Math.min(trip.stopAt, trip.t + realDt * FLY);
        let d = trip.t, i = 1;
        while (i < trip.pts.length - 1 && d > trip.pts[i].distanceTo(trip.pts[i - 1])) { d -= trip.pts[i].distanceTo(trip.pts[i - 1]); i++; }
        const a = trip.pts[i - 1], b = trip.pts[i], seg = Math.max(1e-4, a.distanceTo(b));
        tmp.copy(a).lerp(b, Math.min(1, d / seg));
        trip.at = (trip.at ?? V()).copy(tmp).setY(tmp.y - 1.4);
        face = trip.face = (trip.face ?? V()).subVectors(b, a).normalize();
        if (trip.t >= trip.stopAt) {
          // (the way the drawing ended is the way the last blow throws: mostly that, a little straight on)
          const n = trip.pts.length, endDir = V().subVectors(trip.pts[n - 1], trip.pts[Math.max(0, n - 4)]).normalize();
          kdir.copy(trip.throwWay);
          perform = { move: trip.move, t: 0, lock: trip.lock, at: trip.at.clone(), face: V(face.x, Math.max(-0.4, Math.min(0.4, endDir.y)), face.z).normalize() };
          trip = null; final = false;
          if (perform.move === 0) { punch = 0; struck = false; }
          else if (perform.move === 1) rushing = true;
          else pendingStop = 1;
        }
      }
      if (perform) {
        perform.t += realDt;
        // (held to the foe: it keeps before them, facing them, as they are struck and moved; not after the last blow
        // has thrown them)
        perform.from ??= perform.at.clone();
        let f = perform.lock && !(struck && (final || perform.move === 0)) ? foeChest() : null;
        if (f && f.distanceTo(perform.from.clone().setY(perform.from.y + 1.5)) > FOLLOW) { f = null; perform.lock = false; }
        if (f) { tmp.subVectors(f, perform.at.clone().setY(perform.at.y + 1.5)).setY(0); if (tmp.lengthSq() > 1e-4) { tmp.normalize(); perform.at.copy(f).addScaledVector(tmp, -REACH_END).setY(f.y - 1.5); perform.face.subVectors(f, perform.at.clone().setY(perform.at.y + 1.5)).normalize(); } }
        face = perform.face;
        if (perform.move === 1 && rushing && perform.t > RUSH) { rushing = false; final = true; punch = 0; struck = false; }
        const done = perform.move === 2 ? perform.t > 1.3 : (perform.t > 0.1 && punch < 0 && !rushing);
        if (done) { parked = { at: perform.at.clone(), face: V(perform.face.x, 0, perform.face.z).normalize() }; perform = null; final = false; kdir.set(0, 0.3, 0); }
      }
      // (time, stopped by the stand: the button of time pressed once, as by a tap)
      if (pendingStop === 1) { time?.hold(true, realDt, feet, pos.clone().setY(pos.y + 1.6)); pendingStop = 2; }
      else if (pendingStop === 2) { time?.hold(false, realDt, feet, pos); pendingStop = 0; }
      if (!face && parked) face = parked.face;
      if (face) { fwd.set(face.x, 0, face.z); if (fwd.lengthSq() < 1e-4) fwd.set(look.x, 0, look.z); fwd.normalize(); right.set(-fwd.z, 0, fwd.x); look = face; }
      else if (!perform && !trip) kdir.copy(fwd).setY(0.3).normalize();
      if (punch >= 0) punch += realDt;
      if (stop >= 0) stop += realDt;
      const p = punch >= 0 ? punch / PUNCH : -1, s = stop >= 0 ? stop / STOP : -1;

      // where it floats: at their shoulder, behind; striking, it steps out before them; casting time, a little up and out
      const outWant = rushing ? 1 : p >= 0 ? (p < 0.25 ? 0.7 : p < 0.7 ? 1.15 : 0.6) : s >= 0 ? 0.45 : 0;
      out += (outWant - out) * Math.min(1, realDt * (p >= 0 ? 18 : 12));
      ora += ((rushing ? 1 : 0) - ora) * Math.min(1, realDt * 10);
      want.copy(feet).addScaledVector(right, SIDE * (1 - Math.min(1, out))).addScaledVector(fwd, -BACK * (1 - Math.min(1, out)) + 1.6 * out);
      want.y += HOVER * (1 - Math.min(1, out)) + 0.2 * out + Math.sin(clock * 1.8) * 0.08 + (s >= 0 ? 0.35 * Math.sin(Math.PI * clamp01(s * 1.2)) : 0);
      if (pos.lengthSq() === 0) pos.copy(want);
      pos.lerp(want, Math.min(1, realDt * (p >= 0 ? 14 : 7)));
      if (trip) pos.copy(trip.at); else if (perform) pos.lerp(perform.at, Math.min(1, realDt * 20)); else if (parked) pos.lerp(parked.at.clone().setY(parked.at.y + Math.sin(clock * 1.8) * 0.08), Math.min(1, realDt * 10));
      if (rushing) pos.addScaledVector(right, (Math.random() - 0.5) * 0.03);
      // (the weight of it: drawn back as it winds up, thrown forward through the blow and past it, then settling; in the
      // rush, leaning in, jolted forward with every blow)
      const lungeWant = p >= 0 ? (p < 0.28 ? -0.45 * ease(p / 0.28) : p < 0.5 ? -0.45 + 1.55 * ease(span(p, 0.28, 0.34)) : 1.1 * (1 - ease(span(p, 0.5, 1)))) : rushing ? 0.3 + 0.18 * Math.max(arms[0]?.t ?? 0, arms[1]?.t ?? 0) : 0;
      lunge += (lungeWant - lunge) * Math.min(1, realDt * (p >= 0.28 && p < 0.36 ? 60 : 18));
      root.position.copy(pos).addScaledVector(fwd, lunge); root.scale.setScalar(0.6 + 0.4 * on);
      // (its afterimages: one left every few hundredths of a second while it flies; each fades)
      if (trip) { trailEvery -= realDt; if (trailEvery <= 0) { trailEvery = 0.025; leave(); } }
      for (const h of trail) { if (!h.visible) continue; h.userData.m.opacity -= realDt * 1.8; if (h.userData.m.opacity <= 0) h.visible = false; }
      root.rotation.set(0, Math.atan2(fwd.x, fwd.z), 0);

      // the body: in the great blow it winds back (turned away, leaning back), then throws itself into it; in the rush
      // it leans in and shakes; casting time, it rears up
      let twistWant = rushing ? (side ? -0.28 : 0.28) * Math.max(arms[side]?.t ?? 0, 0.3) : 0, leanWant = rushing ? 0.36 : 0;
      if (p >= 0) {
        if (p < 0.28) { twistWant = 0.95 * ease(p / 0.28); leanWant = -0.32 * ease(p / 0.28); }
        else if (p < 0.6) { twistWant = -0.8; leanWant = 0.5; }
        else { twistWant = -0.8 * (1 - ease(span(p, 0.6, 1))); leanWant = 0.5 * (1 - ease(span(p, 0.6, 1))); }
      }
      if (s >= 0) leanWant = -0.22 * Math.sin(Math.PI * clamp01(s * 1.4));
      twist += (twistWant - twist) * Math.min(1, realDt * (p >= 0 && p > 0.28 ? 60 : rushing ? 30 : 14));
      lean += (leanWant - lean) * Math.min(1, realDt * 14);
      body.rotation.set(lean, twist, Math.sin(clock * 1.3) * 0.03 + (rushing ? (Math.random() - 0.5) * 0.04 : 0));

      // its own clock: in the casting of time, its hands whirl and then stand
      const whirl = s >= 0 ? 30 * (1 - ease(span(s, 0.15, 0.62))) : 0;
      halo.rotation.z = clock * 0.15; hand.rotation.z -= realDt * (1.2 + whirl); hand2.rotation.z -= realDt * (7 + whirl * 4);
      coreRing.rotation.z = clock * 2 + (rushing ? clock * 10 : 0);
      for (const g of gears) { const u = g.userData; g.position.set(Math.cos(u.a + clock * 0.4) * u.r, u.y + Math.sin(clock * 1.1 + u.a) * 0.1, Math.sin(u.a + clock * 0.4) * u.r - 0.2); g.rotation.set(0.4, u.a + clock * 0.4, clock * u.spin * (1 + whirl * 0.2)); }
      tassets.forEach((t, q) => { sway.setFromAxisAngle(xAxis, Math.sin(clock * (rushing ? 9 : 2.2) + q) * (rushing ? 0.2 : 0.12) - (rushing || p >= 0 ? 0.25 : 0)); t.quaternion.copy(t.userData.base).multiply(sway); });
      ribbons.forEach((r, q) => { r.rotation[r.userData.axis] = clock * (q ? -2 : 2.5) * (rushing ? 3 : 1); });

      // the rush: one fist and then the other, out and back, fast, each a little elsewhere; and the arms of light
      if (rushing) {
        rush();
        beat += realDt * RATE;
        while (beat >= 1) {
          beat -= 1; side = 1 - side; const a = arms[side]; a.t = 1; a.spread = (Math.random() - 0.5) * 0.5; a.rise = (Math.random() - 0.5) * 0.5;
          land(aimAt(punchAt, perform ? REACH_END : 2.4, (Math.random() - 0.5) * (perform ? 0.8 : 1.2), (Math.random() - 0.5) * (perform ? 0.7 : 1.0), look), false);
        }
      } else beat = 0;
      ghostLight.opacity = 0.55 * ora * on;
      for (const g of ghosts) {
        const u = g.userData; g.visible = ora > 0.03;
        if (!g.visible) continue;
        u.t += realDt * RATE * 0.5 * u.rate;
        if (u.t >= 1) { u.t -= 1; u.spread = (Math.random() - 0.5) * 0.6; u.rise = (Math.random() - 0.5) * 0.6; }
        const k = Math.sin(Math.PI * u.t);
        u.upper.rotation.set(-0.5 - 1.15 * k + (u.rise ?? 0) * k, 0, u.sx * 0.12 + (u.spread ?? 0) * k);
        if (u.fore) u.fore.rotation.set(-0.9 * (1 - k), 0, 0);
        u.upper.position.z = 0.25 * k;
      }

      for (const g of spirits) {
        const u = g.userData; g.visible = ora > 0.03;
        if (!g.visible) continue;
        u.t += realDt * RATE * 0.3 * u.rate;
        if (u.t >= 1) { u.t -= 1; u.base.set((Math.random() - 0.5) * 2.6, 1.1 + Math.random() * 1.7, -0.5 - Math.random() * 1.1); }
        // (each thrown from behind, out past its shoulders, and gone)
        g.position.copy(u.base).add(tmp.set(-u.base.x * 0.35 * u.t, 0, 2.2 * u.t));
        u.m.opacity = 0.5 * ora * on * Math.sin(Math.PI * u.t);
      }
      // the arms
      for (let i = 0; i < arms.length; i++) {
        const a = arms[i];
        a.t = Math.max(0, a.t - realDt * RATE * 0.9);
        const k = Math.sin(Math.PI * Math.min(1, a.t));
        // rest: down and a little forward. The rush: straight out, each blow a little elsewhere.
        let ux = -0.35 - (rushing ? 1.45 : 1.25) * k - (rushing ? 0.2 : 0), uz = a.sx * (0.18 - 0.16 * k) + (a.spread ?? 0) * k, fx_ = -0.5 * (1 - k) - (rushing ? 1.1 * (1 - k) : 0);
        if (rushing) ux += (a.rise ?? 0) * k;
        // the great blow: the right arm draws back to the shoulder, then is thrown out straight and held; the left guards
        if (p >= 0) {
          if (a.sx > 0) {
            if (p < 0.28) { const w = ease(p / 0.28); ux = -0.35 + (0.75 + 0.35) * w; uz = a.sx * (0.18 + 0.5 * w); fx_ = -0.5 - 1.85 * w; }
            else if (p < 0.6) { const w = ease(span(p, 0.28, 0.34)); ux = 0.75 + (-1.72 - 0.75) * w; uz = a.sx * (0.68 - 0.76 * w); fx_ = -2.35 * (1 - w); }
            else { const w = ease(span(p, 0.6, 1)); ux = -1.72 + (-0.35 + 1.72) * w; uz = a.sx * (-0.08 + 0.26 * w); fx_ = -0.5 * w; }
          } else {
            // (the other arm: up to guard in the wind-up, then thrown back to the hip as the blow goes out)
            const g = ease(span(p, 0, 0.28)), back = ease(span(p, 0.28, 0.34)) * (1 - ease(span(p, 0.6, 1)));
            ux = -0.35 - 0.9 * g * (1 - back) + 0.75 * back; uz = a.sx * (0.18 - 0.4 * g * (1 - back) + 0.2 * back); fx_ = -0.5 - 1.6 * g * (1 - back) - 1.3 * back;
          }
        }
        // the casting of time: the right hand goes up, open to the sky, and comes down pointing before it as the dial stands
        if (s >= 0 && p < 0 && !rushing) {
          if (a.sx > 0) {
            const up = ease(span(s, 0, 0.22)), down = ease(span(s, 0.55, 0.7)), back = ease(span(s, 0.85, 1));
            // (rest → up to the sky → out before it → rest)
            ux = -0.35 + (-2.9 + 0.35) * up + (-1.45 + 2.9) * down + (-0.35 + 1.45) * back;
            uz = a.sx * (0.18 + 0.15 * up - 0.3 * down + 0.15 * back);
            fx_ = -0.5 + 0.3 * up + 0.1 * down - 0.4 * back;
          } else { const w = Math.sin(Math.PI * clamp01(s * 1.1)); ux = -0.35 - 0.9 * w; uz = a.sx * (0.18 - 0.5 * w); fx_ = -0.5 - 1.3 * w; }
        }
        a.upper.rotation.set(ux, 0, uz);
        a.fore.rotation.set(fx_, 0, 0);
        // (after-images of the fists as they go: a smear of light)
        if (k > 0.6 || (p > 0.28 && p < 0.42 && a.sx > 0)) { a.fist.getWorldPosition(tmp); fx.spawn({ kind: 6, x: tmp.x, y: tmp.y, z: tmp.z, life: 0.08, size: [0.35, 0.35], colour: [1.6, 1.4, 0.6], alpha: 0.5 }); }
      }
      // the great blow lands as the arm is out
      if (p >= 0.34 && !struck) { struck = true; land(aimAt(punchAt, perform ? REACH_END : 2.6, 0, 0, look), true); }
      if (p >= 1) punch = -1;
      if (s >= 1) stop = -1;
      head.rotation.x = (look.y ? -Math.asin(Math.max(-1, Math.min(1, look.y))) * 0.6 : 0) - (s >= 0 ? 0.35 * Math.sin(Math.PI * clamp01(s * 1.4)) : 0);

      // the dial behind it: written as it is cast, its hands whirling and then still; there while time stands still,
      // running back with it; gone when time goes on
      if (dial) {
        const held_ = phase !== 'idle';
        dialOn += ((held_ ? (s >= 0 ? 1 : 0.75) : 0) - dialOn) * Math.min(1, realDt * (held_ ? 6 : 3));
        dialSize += ((held_ ? 1 : 0.6) - dialSize) * Math.min(1, realDt * (s >= 0 && s < 0.3 ? 9 : 4));
        if (held_) dialWritten = Math.min(1, dialWritten + realDt * 2.2);
        const back = time?.back ?? 0;
        dialHands -= realDt * (s >= 0 ? 40 * (1 - ease(span(s, 0.1, 0.62))) : 0) - realDt * back * 1.5;
        dialSpin += realDt * (s >= 0 ? 2.5 * (1 - ease(span(s, 0.1, 0.62))) : 0) - realDt * back * 0.12;
        dialGold += ((phase === 'back' ? 1 : 0) - dialGold) * Math.min(1, realDt * 5);
        dial.visible = dialOn > 0.01;
        dial.scale.setScalar(2.3 * (0.2 + 0.8 * ease(clamp01(dialSize))));
        D.uOn.value = dialOn * on; D.uWritten.value = dialWritten; D.uHands.value = dialHands; D.uSpin.value = dialSpin; D.uGold.value = dialGold; D.uReal.value = clock;
        if (phase === 'back') D.uRipple.value += realDt * 0.75;
      }
    },
  };
  return api;
}
