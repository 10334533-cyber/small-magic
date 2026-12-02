// Reze's body: made here in code, as the Divine General's is (mahoraga-body.js), from nothing fetched.
//
// She is sculpted: her skin is one surface drawn out of a field of distances, slight and young, the masses of her
// (rib cage and breast, the narrow waist and the hips, the long thighs, the calves, the round shoulders, the small
// skull and the narrow jaw of a face drawn as such faces are drawn) melted into one another, read on a fine grid
// and laid where it is zero. Her hands are sculpted apart, finer, every finger in three joints and the thumb; her
// hair too, lock by lock, a fringe swept across her brow and the back of it caught up in a small knot.
//
// She is dressed twice over, and which she wears is a matter of light, not of shape: each point of her has two
// colours and two stuffs, one for the girl and one for the devil, and the card mixes them (uForm).
//
//   The girl: dark hair with violet in it; green eyes; a black choker, and in it at her throat a ring and a pin; a
//   white shirt with no sleeves and a collar, and a thin black ribbon at it; black shorts, high at the waist; black
//   stockings to the thigh; brown loafers.
//   The devil: her head a bomb, long and swept back, a grille over the mouth, cords out of its crown; her throat
//   bound in black; the white collar and the ribbon still; a knitted waistcoat of navy; bare shoulders and black
//   gloves to above the elbow, cords out of them; a black skirt, straight and slit; the stockings; and hung at her
//   left hip, to her ankle, a long ribbed charge.
//
// She is made in metres, standing as figures stand to be skinned (arms down and out, facing +Z, her left toward
// +X), and stood up SCALE times that. What does not bend with her (her hair, the bomb, the choker and its pin, the
// ribbon, the charge, the cords) is carried by a bone whole. She is posed a frame at a time (`pose`), her arms and
// legs reached where they are wanted.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIR } from './air.js';

/** Made in metres (1.66 to her crown); stood SCALE times that. */
export const SCALE = 1.18;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, sstep = THREE.MathUtils.smoothstep;
const SIDES = [['L', 1], ['R', -1]];
/** The most planes a piece of her is cut off by (every piece is drawn with as many: one way of drawing her, not one a piece). */
export const PIECE_PLANES = 6;

// ---- her bones, where each is as she stands to be skinned (m): her arms down and out ----
export const REST = {}, PARENT = {};
const ORDER = [];
function joint(name, parent, p) { REST[name] = p.clone(); PARENT[name] = parent; ORDER.push(name); }
const SHOULDER = v3(0.165, 1.37, -0.022), UPPER = v3(0.669, -0.743, 0.02).normalize(), LOWER = v3(0.64, -0.765, 0.08).normalize();
const ELBOW = SHOULDER.clone().addScaledVector(UPPER, 0.265), WRIST = ELBOW.clone().addScaledVector(LOWER, 0.235), KNUCKLE = WRIST.clone().addScaledVector(LOWER, 0.15);
const mx = (p, k) => v3(p.x * k, p.y, p.z);
joint('Hips', null, v3(0, 0.93, 0));
joint('Spine', 'Hips', v3(0, 1.03, -0.005));
joint('Chest', 'Spine', v3(0, 1.17, -0.01));
joint('Neck', 'Chest', v3(0, 1.385, -0.015));
joint('Head', 'Neck', v3(0, 1.47, -0.005));
joint('HeadEnd', 'Head', v3(0, 1.665, -0.01));
for (const [S, k] of SIDES) {
  joint(`${S}Clav`, 'Chest', v3(0.03 * k, 1.365, -0.012));
  joint(`${S}Arm`, `${S}Clav`, mx(SHOULDER, k));
  joint(`${S}Fore`, `${S}Arm`, mx(ELBOW, k));
  joint(`${S}Hand`, `${S}Fore`, mx(WRIST, k));
  joint(`${S}HandEnd`, `${S}Hand`, mx(KNUCKLE, k));
}
for (const [S, k] of SIDES) {
  joint(`${S}UpLeg`, 'Hips', v3(0.086 * k, 0.89, 0));
  joint(`${S}Leg`, `${S}UpLeg`, v3(0.094 * k, 0.48, 0.012));
  joint(`${S}Foot`, `${S}Leg`, v3(0.1 * k, 0.078, -0.022));
  joint(`${S}Toe`, `${S}Foot`, v3(0.102 * k, 0.022, 0.1));
  joint(`${S}ToeEnd`, `${S}Toe`, v3(0.104 * k, 0.02, 0.165));
}
const INDEX = Object.fromEntries(ORDER.map((b, i) => [b, i]));
const CHILD = {};
for (const b of ORDER) { const c = ORDER.find((x) => PARENT[x] === b); if (c) CHILD[b] = c; }
const SEGS = ORDER.filter((b) => CHILD[b]).map((b) => [b, CHILD[b]]);
/** How long each limb is (m): upper arm, forearm, thigh, shin. */
export const LIMB = { arm: REST.LFore.distanceTo(REST.LArm), fore: REST.LHand.distanceTo(REST.LFore), thigh: REST.LLeg.distanceTo(REST.LUpLeg), shin: REST.LFoot.distanceTo(REST.LLeg) };

// ---- solids: each says how far a point is from it (less than nothing: inside) ----
function ellipsoid(cx, cy, cz, rx, ry, rz) {
  return (x, y, z) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c);
    const k1 = Math.sqrt((a / rx) * (a / rx) + (b / ry) * (b / ry) + (c / rz) * (c / rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}
function cone(ax, ay, az, bx, by, bz, r1, r2 = r1) {
  const bax = bx - ax, bay = by - ay, baz = bz - az, l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  return (x, y, z) => {
    const pax = x - ax, pay = y - ay, paz = z - az, yy = pax * bax + pay * bay + paz * baz, zz = yy - l2;
    const qx = pax * l2 - bax * yy, qy = pay * l2 - bay * yy, qz = paz * l2 - baz * yy, x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
}
function roundBox(cx, cy, cz, hx, hy, hz, r) {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const arr = (p) => (p.isVector3 ? [p.x, p.y, p.z] : p);
/** A set of solids to be melted together: E (ellipsoid), C (rounded cone), B (rounded box); `sub` cuts it away. */
function solids() {
  const P = [];
  const add = (f, c, R, k, sub = false) => P.push({ f, cx: c[0], cy: c[1], cz: c[2], R: R + k, k, sub });
  return {
    P,
    E: (c, r, k, sub = false) => { c = arr(c); add(ellipsoid(c[0], c[1], c[2], r[0], r[1], r[2]), c, Math.max(...r), k, sub); },
    C: (a, b, r1, r2, k, sub = false) => { a = arr(a); b = arr(b); add(cone(a[0], a[1], a[2], b[0], b[1], b[2], r1, r2), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(r1, r2), k, sub); },
    B: (c, h, r, k, sub = false) => { c = arr(c); add(roundBox(c[0], c[1], c[2], h[0], h[1], h[2], r), c, Math.hypot(...h), k, sub); },
  };
}
const along = (a, b, t) => a.clone().lerp(b, t);

/** Her flesh, her left side and her middle (her right is the same, read across); her hands are made apart. */
function flesh() {
  const { P, E, C } = solids();
  // --- the trunk: the rib cage, the breast, the collarbones and the blades; a narrow waist; the hips wider ---
  E([0, 1.252, -0.008], [0.11, 0.132, 0.08], 0.05);
  E([0.052, 1.238, 0.048], [0.054, 0.05, 0.048], 0.025);
  E([0.048, 1.31, 0.028], [0.066, 0.038, 0.038], 0.03);
  C([0.012, 1.352, 0.03], [0.128, 1.372, 0.002], 0.011, 0.009, 0.016);
  C([0.025, 1.392, -0.032], [0.15, 1.374, -0.03], 0.034, 0.028, 0.034);
  E([0.068, 1.285, -0.066], [0.058, 0.068, 0.03], 0.03);
  E([0, 1.088, -0.006], [0.086, 0.094, 0.064], 0.06);
  E([0, 1.022, 0.022], [0.078, 0.058, 0.05], 0.04);
  E([0, 0.952, 0], [0.122, 0.092, 0.086], 0.05);
  E([0.088, 0.925, 0.002], [0.054, 0.076, 0.07], 0.04);
  E([0.058, 0.895, -0.05], [0.07, 0.08, 0.064], 0.03);
  // (and cut back in: the line of her spine, and the hollow at the base of her throat)
  C([0, 1.36, -0.088], [0, 1.08, -0.07], 0.007, 0.007, 0.012, true);
  E([0, 1.357, 0.045], [0.014, 0.01, 0.01], 0.01, true);
  // --- the neck, long and thin ---
  C([0, 1.33, -0.012], [0, 1.49, -0.004], 0.037, 0.031, 0.03);
  // --- the head: a round skull; the face narrowing to a small chin; a small nose; the ears ---
  E([0, 1.574, -0.014], [0.082, 0.095, 0.093], 0.02);
  E([0, 1.527, 0.02], [0.066, 0.06, 0.064], 0.03);
  C([0.048, 1.52, 0.018], [0.008, 1.468, 0.048], 0.021, 0.011, 0.022);
  E([0, 1.472, 0.046], [0.02, 0.017, 0.02], 0.016);
  E([0, 1.524, 0.082], [0.0055, 0.011, 0.009], 0.006);
  E([0.075, 1.533, -0.01], [0.009, 0.02, 0.012], 0.008);
  // --- the arms, down and out: the round shoulder, the upper arm slim, the elbow, the forearm tapering to the wrist ---
  E(along(SHOULDER, ELBOW, 0.04), [0.046, 0.05, 0.046], 0.03);
  C(SHOULDER, ELBOW, 0.042, 0.03, 0.02);
  E(along(SHOULDER, ELBOW, 0.45).add(v3(0, 0, 0.01)), [0.034, 0.045, 0.034], 0.02);
  E(ELBOW, [0.03, 0.03, 0.03], 0.015);
  C(ELBOW, WRIST.clone().addScaledVector(LOWER, 0.012), 0.033, 0.021, 0.02);
  E(along(ELBOW, WRIST, 0.28), [0.035, 0.038, 0.033], 0.02);
  // --- the legs: long; the thigh full, the knee small, the calf, the ankle ---
  C([0.085, 0.89, 0.004], [0.094, 0.48, 0.012], 0.074, 0.045, 0.03);
  E([0.052, 0.8, 0.01], [0.044, 0.08, 0.05], 0.03);
  E([0.094, 0.486, 0.024], [0.037, 0.041, 0.037], 0.02);
  C([0.094, 0.48, 0.012], [0.1, 0.1, -0.018], 0.041, 0.025, 0.02);
  E([0.098, 0.37, -0.024], [0.037, 0.075, 0.037], 0.02);
  E([0.1, 0.092, -0.018], [0.025, 0.026, 0.027], 0.014);
  // (a loafer: its sole a little wider, a heel, the toe rounded, the vamp over the instep)
  E([0.101, 0.046, 0.042], [0.043, 0.038, 0.116], 0.014);
  roundSole(P);
  return P;
}
function roundSole(P) {
  const { P: Q, B } = solids();
  B([0.101, 0.011, 0.038], [0.046, 0.011, 0.124], 0.008, 0.01);
  B([0.1, 0.024, -0.052], [0.034, 0.024, 0.03], 0.01, 0.01);
  P.push(...Q);
}
/** Her left hand, apart: the palm in four bones and the pad of the thumb, each finger in three joints, a little curled. */
function hand() {
  const { P, C, E } = solids();
  const u = LOWER.clone(), w = v3(0, 0, 1).addScaledVector(u, -u.z).normalize(), n = v3().crossVectors(u, w).normalize();
  const L = (lx, lw, ln) => WRIST.clone().addScaledVector(u, lx).addScaledVector(w, lw).addScaledVector(n, ln);
  // (the wrist, the palm, its pad)
  C(L(-0.02, 0, 0), L(0.012, 0, 0), 0.02, 0.019, 0.01);
  const knuckles = [0.025, 0.009, -0.008, -0.023];
  for (const kw of knuckles) C(L(0.008, kw * 0.45, 0), L(0.084, kw, 0), 0.0125, 0.0105, 0.012);
  C(L(0.016, 0.02, 0.006), L(0.046, 0.028, 0.008), 0.014, 0.011, 0.012);
  E(L(0.06, -0.02, 0.008), [0.014, 0.014, 0.014], 0.01);
  // (the fingers: index, middle, ring, little; fanned a little, and curled toward the palm)
  [[1.0, 0.1], [1.08, 0.03], [1.0, -0.04], [0.8, -0.11]].forEach(([s, fan], i) => {
    let p = L(0.084, knuckles[i], 0), d = u.clone().applyAxisAngle(n, fan).normalize();
    const lens = [0.041 * s, 0.025 * s, 0.019 * s], bends = [12, 24, 16], radii = [0.0088, 0.0074, 0.0064, 0.0056];
    lens.forEach((len, j) => {
      const a = bends[j] * D2R, perp = n.clone().addScaledVector(d, -d.dot(n)).normalize();
      d = d.clone().multiplyScalar(Math.cos(a)).addScaledVector(perp, Math.sin(a)).normalize();
      const q = p.clone().addScaledVector(d, len);
      C(p, q, radii[j], radii[j + 1], 0.004);
      p = q;
    });
  });
  // (the thumb: out from the heel of the hand, toward the fingers)
  let p = L(0.018, 0.027, 0.006), d = u.clone().multiplyScalar(0.55).addScaledVector(w, 0.72).addScaledVector(n, 0.4).normalize();
  [[0.034, 0.012, 0.0098], [0.028, 0.0098, 0.0082], [0.022, 0.0082, 0.0066]].forEach(([len, r1, r2], j) => {
    if (j) { const perp = n.clone().addScaledVector(d, -d.dot(n)).normalize(); d = d.multiplyScalar(Math.cos(0.3)).addScaledVector(perp, Math.sin(0.3)).addScaledVector(w, -0.25).normalize(); }
    const q = p.clone().addScaledVector(d, len); C(p, q, r1, r2, 0.005); p = q;
  });
  const c = WRIST.clone().addScaledVector(u, 0.06);
  return { P, box: [c.x - 0.11, c.y - 0.11, c.z - 0.1, c.x + 0.11, c.y + 0.11, c.z + 0.1] };
}
/** Her hair, lock by lock: a cap over her skull; locks down to her jaw; a fringe swept across her brow toward her right; the back caught up in a small knot. */
function hair() {
  const { P, E, C } = solids();
  const H = v3(0, 1.574, -0.014), at = (x, y, z) => H.clone().add(v3(x, y, z));
  E(at(0, 0.02, -0.008), [0.088, 0.104, 0.098], 0.02);
  const bun = v3(0, 1.505, -0.118);
  E(bun, [0.034, 0.031, 0.03], 0.012); E(bun.clone().add(v3(0, 0.016, 0.014)), [0.03, 0.03, 0.026], 0.015);
  const lock = (root, mid, tip, r0, r1, r2) => { C(root, mid, r0, r1, 0.006); C(mid, tip, r1, r2, 0.006); };
  // (round the sides and the back: down from the crown, out over the skull, in at the end; at the back, up into the knot)
  for (const deg of [52, 68, 84, 100, 118, 136, 156, 180, 204, 224, 242, 260, 276, 292, 308]) {
    const a = deg * D2R, s = Math.sin(a), c = Math.cos(a), back = deg > 140 && deg < 220;
    const root = at(s * 0.03, 0.098, c * 0.03 - 0.01), mid = at(s * 0.092, 0.012, c * 0.09);
    const tip = back ? bun.clone().add(v3(s * 0.025, 0.005, 0.01)) : at(s * 0.083 - c * 0.004, -0.104 + (Math.abs(s) < 0.8 ? 0.01 : 0), c * 0.08 - 0.004);
    lock(root, mid, tip, 0.024, 0.024, back ? 0.015 : 0.007);
  }
  // (the fringe: from the front of the crown down to her brow, swept toward her right; one lock longer, between her eyes)
  for (const deg of [-44, -30, -16, -3, 11, 25, 39]) {
    const a = deg * D2R, s = Math.sin(a), c = Math.cos(a), long = deg === -16;
    lock(at(s * 0.03 + 0.01, 0.09, 0.035), at(s * 0.07, 0.045, c * 0.092), at(s * 0.078 - 0.02, long ? -0.045 : -0.026, c * 0.096 + 0.004), 0.022, 0.02, long ? 0.005 : 0.007);
  }
  // (the face, and all below the jaw, cut out of it: cut deep, so that what is cut is inside her head)
  E([0, 1.482, 0.115], [0.068, 0.053, 0.1], 0.012, true);
  E([0, 1.37, 0.0], [0.2, 0.07, 0.2], 0.02, true);
  return P;
}
/** The bomb that is her head: long, and swept back and up; a ridge down it; a jaw with a grille over the mouth. */
function bomb() {
  const { P, E, C, B } = solids();
  E([0, 1.58, -0.02], [0.086, 0.094, 0.098], 0.03);
  C([0, 1.55, 0.035], [0, 1.715, -0.165], 0.084, 0.042, 0.04);
  C([0, 1.62, 0.06], [0, 1.74, -0.16], 0.012, 0.008, 0.012);
  C([0.056, 1.565, 0.052], [0, 1.578, 0.084], 0.013, 0.012, 0.012);
  C([0, 1.515, 0.0], [0, 1.5, 0.068], 0.054, 0.04, 0.03);
  E([0, 1.468, 0.042], [0.03, 0.02, 0.03], 0.02);
  for (const x of [0, 0.012, 0.024, 0.035]) B([x, 1.5, 0.09], [0.0026, 0.02, 0.026], 0.002, 0.003, true);
  return P;
}

// ---- the field, read on a grid, and the surface laid where it is zero (surface nets) ----
// (a figure the same either side is read for x >= 0 and copied across; `sym` false reads all of it, as given)
function sculpt(P, box, h, sym = true) {
  const [bx0, Y0, Z0, X1, Y1, Z1] = box;
  const M = sym ? Math.ceil(X1 / h) : 0, X0 = sym ? -M * h : bx0;
  const nx = sym ? 2 * M + 1 : Math.ceil((X1 - X0) / h) + 1, ny = Math.ceil((Y1 - Y0) / h) + 1, nz = Math.ceil((Z1 - Z0) / h) + 1, BL = 8;
  const bx = Math.ceil(nx / BL), by = Math.ceil(ny / BL), bz = Math.ceil(nz / BL), lists = new Array(bx * by * bz);
  const fx = (x) => (sym ? Math.abs(x) : x);
  const near = (x, y, z, half) => P.filter((p) => Math.hypot(fx(x) - p.cx, y - p.cy, z - p.cz) - p.R - half < 0.02);
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) lists[(K * by + J) * bx + I] = near(X0 + (I + 0.5) * BL * h, Y0 + (J + 0.5) * BL * h, Z0 + (K + 0.5) * BL * h, BL * h * 0.87 + 0.02);
  const listAt = (x, y, z) => lists[(clamp(Math.floor((z - Z0) / h / BL), 0, bz - 1) * by + clamp(Math.floor((y - Y0) / h / BL), 0, by - 1)) * bx + clamp(Math.floor((x - X0) / h / BL), 0, bx - 1)];
  const read = (L, x, y, z) => { if (!L.length) return 0.1; const ax = fx(x); let d = 1e9; for (const p of L) { const v = p.f(ax, y, z); d = p.sub ? smax(d, -v, p.k) : smin(d, v, p.k); } return d; };
  const sdf = (x, y, z) => read(listAt(x, y, z), x, y, z);
  const field = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = M; i < nx; i++) { const x = X0 + i * h, y = Y0 + j * h, z = Z0 + k * h; field[at(i, j, k)] = read(listAt(x, y, z), x, y, z); if (sym) field[at(2 * M - i, j, k)] = field[at(i, j, k)]; }
  const cells = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1), cellAt = (i, j, k) => (k * (ny - 1) + j) * (nx - 1) + i, pos = [];
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) { cv[c] = field[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; if (cv[c] < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of EDGES) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t; n++;
    }
    cells[cellAt(i, j, k)] = pos.length / 3;
    pos.push(X0 + (i + sx / n) * h, Y0 + (j + sy / n) * h, Z0 + (k + sz / n) * h);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const s0 = field[at(i, j, k)] < 0; if (s0 === (field[at(i + 1, j, k)] < 0)) continue; quad(cells[cellAt(i, j - 1, k - 1)], cells[cellAt(i, j, k - 1)], cells[cellAt(i, j, k)], cells[cellAt(i, j - 1, k)], !s0); }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s0 = field[at(i, j, k)] < 0; if (s0 === (field[at(i, j + 1, k)] < 0)) continue; quad(cells[cellAt(i - 1, j, k - 1)], cells[cellAt(i - 1, j, k)], cells[cellAt(i, j, k)], cells[cellAt(i, j, k - 1)], !s0); }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s0 = field[at(i, j, k)] < 0; if (s0 === (field[at(i, j, k + 1)] < 0)) continue; quad(cells[cellAt(i - 1, j - 1, k)], cells[cellAt(i, j - 1, k)], cells[cellAt(i, j, k)], cells[cellAt(i - 1, j, k)], !s0); }
  const n = pos.length / 3, nrm = new Float32Array(n * 3), ao = new Float32Array(n), e = h * 0.25, g = [0, 0, 0];
  const grad = (x, y, z, out) => { const L = listAt(x, y, z); out[0] = read(L, x + e, y, z) - read(L, x - e, y, z); out[1] = read(L, x, y + e, z) - read(L, x, y - e, z); out[2] = read(L, x, y, z + e) - read(L, x, y, z - e); const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l; };
  for (let v = 0; v < n; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    for (let it = 0; it < 2; it++) { const d = sdf(x, y, z); grad(x, y, z, g); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    grad(x, y, z, g);
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nrm[v * 3] = g[0]; nrm[v * 3 + 1] = g[1]; nrm[v * 3 + 2] = g[2];
    let occ = 0;
    for (let s = 1; s <= 4; s++) { const r = Math.max(0.004, h) * s; occ += ((r - sdf(x + g[0] * r, y + g[1] * r, z + g[2] * r)) / r) * (1 / s); }
    ao[v] = clamp(1 - occ * 0.5, 0, 1);
  }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2], wx = pos[c * 3] - pos[a * 3], wy = pos[c * 3 + 1] - pos[a * 3 + 1], wz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    if (cx * (nrm[a * 3] + nrm[b * 3] + nrm[c * 3]) + cy * (nrm[a * 3 + 1] + nrm[b * 3 + 1] + nrm[c * 3 + 1]) + cz * (nrm[a * 3 + 2] + nrm[b * 3 + 2] + nrm[c * 3 + 2]) < 0) { idx[t + 1] = c; idx[t + 2] = b; }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setIndex(idx);
  return { geo, ao };
}
/** A geometry read across (x to -x), its faces turned to face out again. */
function mirrored(g) {
  const o = g.clone(), p = o.attributes.position, nn = o.attributes.normal;
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); if (nn) nn.setX(i, -nn.getX(i)); }
  const ix = o.index.array; for (let t = 0; t < ix.length; t += 3) { const a = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = a; }
  return o;
}

// ---- who moves each point of her ----
function distToSeg(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz), 0, 1);
  return Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t, p.z - a.z - abz * t);
}
function nearest(q, bones = null, p = 5) {
  const out = [];
  for (const [b, c] of SEGS) { if (bones && !bones.includes(b)) continue; out.push([b, 1 / Math.pow(distToSeg(q, REST[b], REST[c]) + 0.008, p)]); }
  const sum = out.reduce((s, x) => s + x[1], 0) || 1;
  return out.map(([b, w]) => [b, w / sum]);
}
/** How much a point of her is arm (0 to 1), and how far down it (0 the shoulder, 1 the knuckles). */
function limb(q) {
  const k = q.x >= 0 ? 1 : -1, A = mx(SHOULDER, k), E = mx(ELBOW, k), W = mx(WRIST, k), K2 = mx(KNUCKLE, k);
  const dU = distToSeg(q, A, E), dF = distToSeg(q, E, W), dH = distToSeg(q, W, K2);
  const proj = (a, b) => clamp(q.clone().sub(a).dot(b.clone().sub(a)) / b.distanceToSquared(a), 0, 1);
  const d = Math.min(dU, dF, dH), arm = (1 - sstep(d, 0.046, 0.066)) * (Math.abs(q.x) > 0.13 ? 1 : 0);
  const t = dU <= dF && dU <= dH ? proj(A, E) * 0.41 : dF <= dH ? 0.41 + proj(E, W) * 0.36 : 0.77 + proj(W, K2) * 0.23;
  return { arm, t, side: k > 0 ? 'L' : 'R' };
}

// ---- what each point of her is, as the girl and as the devil: a colour, and a stuff ----
// stuff: 0 skin, 1 cloth, 2 hair, 3 gloss (leather, stockings, the bomb's iron), 4 a shoe
const K = { skin: 0, cloth: 1, hair: 2, gloss: 3, shoe: 4 };
const Cc = (h) => new THREE.Color(h);
const COL = { skin: Cc('#f6dfd0'), shirt: Cc('#f3f2ed'), shorts: Cc('#1d1d23'), skirt: Cc('#141419'), shoe: Cc('#4a2b1d'), vest: Cc('#1f2639'), glove: Cc('#111217'), stocking: Cc('#17171d'), hair: Cc('#322c5c'), iron: Cc('#1b2133'), black: Cc('#0d0d11'), metal: Cc('#b9bcc4'), charge: Cc('#4b4e57'), band: Cc('#25272d') };
/** As the girl: what a point of her skin is. */
function girl(q, L) {
  const y = q.y;
  if (L.arm > 0.5) return [COL.skin, K.skin];
  if (y < 0.088) return [COL.shoe, K.shoe];
  if (y < 0.6) return [COL.stocking, K.gloss];
  if (y < 0.735) return [COL.skin, K.skin];
  if (y < 1.07) return [COL.shorts, K.cloth];
  if (y < 1.39) return [COL.shirt, K.cloth];
  return [COL.skin, K.skin];
}
/** As the devil. */
function devil(q, L) {
  const y = q.y;
  if (L.arm > 0.5) return L.t < 0.13 ? [COL.skin, K.skin] : [COL.glove, K.gloss];
  if (y < 0.088) return [COL.shoe, K.shoe];
  if (y < 0.6) return [COL.stocking, K.gloss];
  if (y < 0.735) return [COL.skin, K.skin];
  if (y < 1.0) return [COL.skirt, K.cloth];
  if (y < 1.255) return [COL.vest, K.cloth];
  if (y < 1.37) return Math.abs(q.x) > 0.125 && y > 1.32 ? [COL.skin, K.skin] : [COL.shirt, K.cloth];
  return Math.abs(q.x) < 0.06 ? [COL.glove, K.gloss] : [COL.skin, K.skin];
}
function finish(g, { girlOf, devilOf, ao = null, weights, part = 0 }) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, c1 = new Float32Array(n * 3), c2 = new Float32Array(n * 3), info = new Float32Array(n * 4), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), q = v3();
  for (let i = 0; i < n; i++) {
    q.fromBufferAttribute(g.attributes.position, i);
    const L = limb(q), [a, ka] = girlOf(q, L), [b, kb] = devilOf(q, L);
    c1[i * 3] = a.r; c1[i * 3 + 1] = a.g; c1[i * 3 + 2] = a.b; c2[i * 3] = b.r; c2[i * 3 + 1] = b.g; c2[i * 3 + 2] = b.b;
    info[i * 4] = ka; info[i * 4 + 1] = ao ? ao[i] : 1; info[i * 4 + 2] = kb; info[i * 4 + 3] = part;
    const w = weights(q, L).filter((x) => x[1] > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0) || 1;
    w.forEach(([bn, x], k) => { si[i * 4 + k] = INDEX[bn]; sw[i * 4 + k] = x / sum; });
  }
  g.setAttribute('aCol', new THREE.BufferAttribute(c1, 3));
  g.setAttribute('aCol2', new THREE.BufferAttribute(c2, 3));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g.index ? g : g.setIndex([...Array(n).keys()]);
}
const same = (col, k) => () => [col, k];
/** Her skin's weights: her head and neck by them; her legs by theirs; her hips; and her arms, melting into her trunk at the shoulder. */
function bodyWeights(q, L) {
  if (q.y > 1.44 && Math.abs(q.x) < 0.11) return nearest(q, ['Neck', 'Head']);
  if (q.y < 0.86) return nearest(q, q.x >= 0 ? ['LUpLeg', 'LLeg', 'LFoot', 'LToe'] : ['RUpLeg', 'RLeg', 'RFoot', 'RToe']);
  if (q.y < 1.0 && L.arm < 0.5) return nearest(q, ['Hips', 'Spine', 'LUpLeg', 'RUpLeg'], 4);
  const s = L.side, trunk = nearest(q, ['Hips', 'Spine', 'Chest', 'Neck', s + 'Clav']), arm = nearest(q, [s + 'Clav', s + 'Arm', s + 'Fore', s + 'Hand']);
  const a = L.arm * (L.t < 0.06 ? sstep(L.t, 0.0, 0.06) * 0.6 + 0.4 : 1);
  return [...trunk.map(([b, w]) => [b, w * (1 - a)]), ...arm.map(([b, w]) => [b, w * a])].reduce((m, [b, w]) => { const e = m.find((x) => x[0] === b); if (e) e[1] += w; else m.push([b, w]); return m; }, []);
}

// (rings of points joined each to the next)
function loft(rings, round = true) {
  const pos = [], idx = [], n = rings[0].length, m = round ? n : n - 1;
  for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * n + j, b = i * n + ((j + 1) % n), c = (i + 1) * n + j, d = (i + 1) * n + ((j + 1) % n); idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** A tube along points, shut to a point at its end (`tip` beyond the last). */
function tube(points, radii, n = 8, tip = 0) {
  const P = points.map((p) => (p.isVector3 ? p : v3(...p))), rings = [], ref = v3(0, 1, 0);
  const dirAt = (i) => P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
  for (let i = 0; i < P.length; i++) {
    const d = dirAt(i), u = v3().crossVectors(Math.abs(d.y) > 0.9 ? v3(1, 0, 0) : ref, d).normalize(), w = v3().crossVectors(d, u), ring = [];
    const r = Array.isArray(radii[i]) ? radii[i] : [radii[i], radii[i]];
    for (let k = 0; k < n; k++) { const a = (TAU * k) / n; ring.push(P[i].clone().addScaledVector(u, Math.cos(a) * r[0]).addScaledVector(w, Math.sin(a) * r[1])); }
    rings.push(ring);
  }
  if (tip) { const e = P[P.length - 1].clone().addScaledVector(dirAt(P.length - 1), tip); rings.push(rings[0].map(() => e.clone())); }
  return loft(rings);
}

// ---- what she wears over her skin, that moves with her ----
// (the devil's skirt: straight, from her waist to the middle of her thighs, slit up her right; drawn only for the devil)
function skirt() {
  const ROWS = [[1.02, 0.1, 0.075], [0.97, 0.143, 0.1], [0.9, 0.158, 0.106], [0.82, 0.162, 0.11], [0.74, 0.164, 0.112]];
  const N = 40, g = loft(ROWS.map(([y, rx, rz]) => Array.from({ length: N }, (_, k) => { const a = (TAU * k) / N; return v3(Math.sin(a) * rx, y, Math.cos(a) * rz + 0.004); })));
  return finish(g, { girlOf: same(COL.skirt, K.cloth), devilOf: same(COL.skirt, K.cloth), part: 1,
    weights: (q) => { const low = sstep(q.y, 0.99, 0.74); return [['Hips', 1 - low * 0.8], [q.x >= 0 ? 'LUpLeg' : 'RUpLeg', low * (0.4 + 0.6 * Math.min(1, Math.abs(q.x) / 0.12))], [q.x >= 0 ? 'RUpLeg' : 'LUpLeg', low * 0.2]]; } });
}
// (the girl's shorts: their legs, a little wide of her thighs, a slit at the outer side of each)
function shortsLegs() {
  const out = [];
  for (const [S, k] of SIDES) {
    const ROWS = [[0.84, 0.077, 0.074], [0.78, 0.073, 0.07], [0.735, 0.071, 0.068]], N = 30;
    const g = loft(ROWS.map(([y, rx, rz]) => Array.from({ length: N + 1 }, (_, j) => { const a = 0.18 + ((TAU - 0.36) * j) / N + (k > 0 ? Math.PI / 2 : -Math.PI / 2) * 0 + Math.PI * 0.5 * k; const cx = (0.088 + (0.89 - y) * 0.022) * k; return v3(cx + Math.sin(a) * rx, y, 0.006 + Math.cos(a) * rz); })), false);
    out.push(finish(g, { girlOf: same(COL.shorts, K.cloth), devilOf: same(COL.shorts, K.cloth), part: 5, weights: (q) => [[S + 'UpLeg', 0.8], ['Hips', 0.2 * sstep(q.y, 0.78, 0.84)]] }));
  }
  return out;
}
// (the shirt's collar: a band round her neck, and its two points turned down at the front)
function collar() {
  const ROWS = [[1.345, 0.056, 0.054], [1.37, 0.048, 0.049], [1.4, 0.046, 0.046], [1.412, 0.048, 0.048]];
  const N = 28, band = loft(ROWS.map(([y, rx, rz]) => Array.from({ length: N }, (_, k) => { const a = (TAU * k) / N; return v3(Math.sin(a) * rx, y - (Math.cos(a) > 0.6 ? (Math.cos(a) - 0.6) * 0.03 : 0), Math.cos(a) * rz - 0.014); })));
  const flaps = [1, -1].map((k) => { const g = new THREE.BufferGeometry(); const p = [0.004 * k, 1.392, 0.04, 0.05 * k, 1.385, 0.028, 0.03 * k, 1.335, 0.062]; g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...p.map((x, i) => (i % 3 === 2 ? x + 0.003 : x))], 3)); g.setIndex(k > 0 ? [0, 1, 2, 3, 5, 4] : [0, 2, 1, 3, 4, 5]); g.computeVertexNormals(); return g.toNonIndexed(); });
  const g = mergeGeometries([band.toNonIndexed(), ...flaps]);
  return finish(g, { girlOf: same(COL.shirt, K.cloth), devilOf: same(COL.shirt, K.cloth), part: 2, weights: () => [['Neck', 0.7], ['Chest', 0.3]] });
}

// ---- what is carried whole by a bone (made where it is as she stands; moved into the bone's measure when it is hung) ----
function pieceGeo(g, colour, kind, glow = 0) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (g.index) g = g.toNonIndexed();
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, col = new Float32Array(n * 3), info = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { col[i * 3] = colour.r; col[i * 3 + 1] = colour.g; col[i * 3 + 2] = colour.b; info[i * 4] = kind; info[i * 4 + 1] = 1; info[i * 4 + 2] = kind; info[i * 4 + 3] = 3 + glow; }
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aCol2', new THREE.BufferAttribute(col.slice(), 3)); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  return g;
}
/** A sculpted piece, its shut-in kept for its creases. */
function sculptedPiece(P, box, h, colour, kind, sym = true) {
  const { geo, ao } = sculpt(P, box, h, sym);
  const g = pieceGeo(geo, colour, kind), info = g.attributes.aInfo, ix = geo.index.array;
  for (let i = 0; i < ix.length; i++) info.array[i * 4 + 1] = ao[ix[i]];
  return g;
}
/** The cords out of the bomb's crown, and those out of her gloves: dark, thin, curling, their ends sharp. */
function cords() {
  const crown = [], arms = [];
  // (along the ridge of the bomb, standing up and swept back, curling at the end)
  [[0, 1.73, -0.1, 0, 1, -0.5, 0.09], [0.018, 1.72, -0.06, 0.4, 1, -0.2, 0.07], [-0.018, 1.72, -0.06, -0.4, 1, -0.2, 0.07], [0.022, 1.74, -0.13, 0.5, 0.8, -0.7, 0.1], [-0.022, 1.74, -0.13, -0.5, 0.8, -0.7, 0.1], [0, 1.705, -0.02, 0, 1, 0.3, 0.06], [0.03, 1.69, -0.16, 0.8, 0.2, -1, 0.08], [-0.03, 1.69, -0.16, -0.8, 0.2, -1, 0.08]].forEach(([x, y, z, dx, dy, dz, L]) => {
    const d = v3(dx, dy, dz).normalize(), pts = [], rad = [];
    for (let s = 0; s <= 6; s++) { const t = s / 6, curl = v3(dx * 0.4, -0.5, -0.6).normalize(); pts.push(v3(x, y, z).addScaledVector(d, L * t).addScaledVector(curl, L * 0.45 * t * t)); rad.push(0.008 * (1 - 0.55 * t)); }
    crown.push(tube(pts, rad, 6, 0.018));
  });
  // (out of the gloves: short, standing off the arm, curling back toward the shoulder)
  for (const [S, k] of SIDES) {
    const A = mx(SHOULDER, k), E = mx(ELBOW, k), W = mx(WRIST, k);
    [[A, E, 0.62, 0.4], [A, E, 0.85, 2.5], [E, W, 0.2, -0.8], [E, W, 0.42, 1.6], [E, W, 0.64, 3.6], [E, W, 0.86, 0.6]].forEach(([a, b, t, ang], i) => {
      const axis = b.clone().sub(a).normalize(), side = v3().crossVectors(axis, v3(0, 0, 1)).normalize(), up = v3().crossVectors(side, axis).normalize();
      const out = side.clone().multiplyScalar(Math.cos(ang)).addScaledVector(up, Math.sin(ang)), at = along(a, b, t).addScaledVector(out, 0.03), back = axis.clone().negate();
      const L = 0.035 + 0.02 * (i % 3);
      const pts = [at, at.clone().addScaledVector(out, L * 0.5).addScaledVector(back, L * 0.15), at.clone().addScaledVector(out, L * 0.8).addScaledVector(back, L * 0.55), at.clone().addScaledVector(out, L * 0.7).addScaledVector(back, L)];
      arms.push({ bone: S + (a === A ? 'Arm' : 'Fore'), g: tube(pts, [0.0055, 0.0045, 0.0035, 0.0025], 5, 0.012) });
    });
  }
  return { crown: mergeGeometries(crown.map((g) => g.toNonIndexed())), arms };
}
/** The charge at her left hip: a long flat column, ridged up and down, in bands, from her waist to her ankle. */
function charge() {
  const ribs = [], bands = [], N = 11, top = 1.0, bot = 0.1;
  for (let i = 0; i < N; i++) {
    const y0 = bot + ((top - bot) * i) / N, y1 = bot + ((top - bot) * (i + 1)) / N, h = (y1 - y0) * 0.84;
    const g = new THREE.CylinderGeometry(1, 1, h, 48, 2), p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r < 1e-3) continue; const rib = 1 + 0.07 * Math.max(0, Math.sin(a * 22)) ** 0.5 + 0.015 * Math.sin(i * 3.1 + a * 5); p.setX(j, x * 0.074 * rib); p.setZ(j, z * 0.05 * rib); }
    g.translate(0, (y0 + y1) / 2 + (y1 - y0) * 0.04, 0); g.deleteAttribute('uv'); g.computeVertexNormals(); ribs.push(g.toNonIndexed());
    const b = new THREE.CylinderGeometry(0.071, 0.071, (y1 - y0) * 0.2, 32).scale(1, 1, 0.68).translate(0, y0 + (y1 - y0) * 0.05, 0); b.deleteAttribute('uv'); bands.push(b.toNonIndexed());
  }
  return mergeGeometries([pieceGeo(mergeGeometries(ribs), COL.charge, K.gloss), pieceGeo(mergeGeometries(bands), COL.band, K.gloss)]);
}
/** The thin black ribbon at her collar: a small bow, and its two ends down her front. */
function ribbon() {
  const parts = [];
  for (const k of [1, -1]) {
    parts.push(new THREE.TorusGeometry(0.011, 0.003, 5, 12).scale(1.3, 0.8, 0.4).translate(0.012 * k, 1.352, 0.062).toNonIndexed());
    parts.push(tube([[0.002 * k, 1.348, 0.062], [0.01 * k, 1.3, 0.072], [0.014 * k, 1.25, 0.092], [0.016 * k, 1.205, 0.098]], [[0.0045, 0.0012], [0.0045, 0.0012], [0.0045, 0.0012], [0.0045, 0.0012]], 4).toNonIndexed());
  }
  parts.push(new THREE.SphereGeometry(0.0055, 8, 6).translate(0, 1.351, 0.064).toNonIndexed());
  return mergeGeometries(parts.map((g) => { for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); return g; }));
}

const pick = (g) => Object.fromEntries(['position', 'normal', 'aCol', 'aCol2', 'aInfo', 'skinIndex', 'skinWeight'].filter((n) => g.attributes[n]).map((n) => [n, g.attributes[n].array]).concat(g.index ? [['index', g.index.array]] : []));
/**
 * Her shape, worked out: every point of her and what it is, as plain arrays, so that it can be done away from the page
 * (reze-worker.js) while the meadow is played in.
 */
export function buildGeometry({ detail = 1 } = {}) {
  const t0 = performance.now();
  const { geo: skinGeo, ao } = sculpt(flesh(), [-0.6, -0.01, -0.17, 0.6, 1.7, 0.2], 0.0062 / detail);
  // (her hands, finer: the left made, the right its reflection)
  const hd = hand(), { geo: handL } = sculpt(hd.P, hd.box, 0.0028 / Math.min(detail, 1.5), false), handR = mirrored(handL);
  const handOf = (S) => ({ girlOf: same(COL.skin, K.skin), devilOf: same(COL.glove, K.gloss), part: 6, weights: (q) => nearest(q, [S + 'Fore', S + 'Hand'], 6) });
  const body = mergeGeometries([
    finish(skinGeo, { ao, girlOf: girl, devilOf: devil, weights: bodyWeights }),
    finish(handL, handOf('L')), finish(handR, handOf('R')),
    skirt(), ...shortsLegs(), collar(),
  ]);
  const hairGeo = sculptedPiece(hair(), [-0.14, 1.38, -0.17, 0.14, 1.78, 0.16], 0.0042 / detail, COL.hair, K.hair, false);
  const bombGeo = sculptedPiece(bomb(), [-0.13, 1.4, -0.24, 0.13, 1.83, 0.15], 0.0048 / detail, COL.iron, K.gloss);
  const cc = cords();
  const crownGeo = pieceGeo(cc.crown, COL.iron, K.gloss, 1);
  const armCords = Object.fromEntries(['LArm', 'LFore', 'RArm', 'RFore'].map((bn) => [bn, pick(pieceGeo(mergeGeometries(cc.arms.filter((a) => a.bone === bn).map((a) => a.g.toNonIndexed())), COL.glove, K.gloss))]));
  const chokerGeo = pieceGeo(new THREE.TorusGeometry(0.037, 0.0065, 6, 32).rotateX(Math.PI / 2).scale(1, 1.7, 1).translate(0, 1.43, -0.006), COL.black, K.cloth);
  const pinGeo = pieceGeo(mergeGeometries([new THREE.TorusGeometry(0.0095, 0.0019, 6, 18), new THREE.CylinderGeometry(0.0014, 0.0014, 0.026, 5).rotateZ(Math.PI / 2).translate(0.011, -0.0055, 0)].map((g) => { g.deleteAttribute('uv'); return g.toNonIndexed(); })), COL.metal, K.gloss, 0);
  const ribbonGeo = pieceGeo(ribbon(), COL.black, K.cloth);
  return {
    body: pick(body), hair: pick(hairGeo), bomb: pick(bombGeo), crown: pick(crownGeo), ...armCords, choker: pick(chokerGeo), pin: pick(pinGeo), ribbon: pick(ribbonGeo), charge: pick(charge()),
    ms: performance.now() - t0,
  };
}
/** Every array in what buildGeometry made, to be handed over and not copied. */
export const handed = (d) => Object.values(d).filter((o) => o && typeof o === 'object').flatMap((o) => Object.values(o).map((a) => a.buffer));
// (made from the arrays again)
function geometry(d) {
  const g = new THREE.BufferGeometry();
  for (const [n, s] of [['position', 3], ['normal', 3], ['aCol', 3], ['aCol2', 3], ['aInfo', 4], ['skinIndex', 4], ['skinWeight', 4]]) if (d[n]) g.setAttribute(n, new THREE.BufferAttribute(d[n], s));
  if (d.index) g.setIndex(new THREE.BufferAttribute(d.index, 1));
  g.computeBoundingSphere();
  return g;
}

// ---- how she is lit ----
function material(air, own, key = 'reze') {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    air.share(s);
    Object.assign(s.uniforms, own);
    s.vertexShader = 'attribute vec3 aCol; attribute vec3 aCol2; attribute vec4 aInfo; varying vec3 vCol; varying vec3 vCol2; varying vec4 vInfo; varying vec3 vWorld; varying vec3 vNw; varying vec3 vRest;\n' + s.vertexShader
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vNw = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz); vCol = aCol; vCol2 = aCol2; vInfo = aInfo; vRest = position;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = AIR + /* glsl */ `
      uniform float uForm; uniform float uHead; uniform float uHit; uniform float uBurn; uniform float uCap; uniform float uGone; uniform float uFuse; uniform vec4 uSeamP; uniform float uSeamK; uniform float uAnger; uniform float uFissure; uniform float uTorp;
      varying vec3 vCol; varying vec3 vCol2; varying vec4 vInfo; varying vec3 vWorld; varying vec3 vNw; varying vec3 vRest;
      // (what she is inside: dark, with the glow of powder burning through it)
      vec3 powder(vec3 p) { float a = aNoise3(p * 40.0 + vec3(0.0, uNow * 1.4, 0.0)), b = aNoise3(p * 95.0 - vec3(uNow * 2.0, 0.0, 0.0)); return vec3(0.03, 0.012, 0.01) + vec3(2.4, 0.7, 0.12) * pow(a * b, 2.0) * 2.4; }
      float line(float d, float w) { return 1.0 - smoothstep(w * 0.5, w, abs(d)); }
      ` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = directionalLights[0].direction;')
      .replace('#include <opaque_fragment>', /* glsl */ `
  float part = vInfo.w;
  bool devil = uForm > 0.5;
  // (her head, the girl's: gone as it goes up; and it is not there at all while she is the devil)
  if (part < 0.5 && uHead < 0.5 && vRest.y > 1.448 && abs(vRest.x) < 0.11) discard;
  // (the devil's skirt only for the devil, slit up her right; the girl's shorts only for the girl)
  if (part > 0.5 && part < 1.5 && (!devil || (vRest.x < -0.06 && vRest.z > -0.03 && vRest.y < 0.88))) discard;
  if (part > 4.5 && part < 5.5 && devil) discard;
  // (her right forearm and hand, while they are a torpedo: inside it)
  if (uTorp > 0.6 && (part < 0.5 || (part > 5.5 && part < 6.5)) && vRest.x < -0.33 && vRest.y < 1.2) discard;
  float n1 = aNoise3(vRest * 31.0), n2 = aNoise3(vRest * 77.0 + 5.0), n3 = aNoise3(vRest * 11.0 - 3.0);
  if (uGone > 0.0 && uGone * 1.2 - (n3 * 0.6 + n1 * 0.4) > 0.0) discard;
  float kind = devil ? vInfo.z : vInfo.x, ao = vInfo.y;
  vec3 a = devil ? vCol2 : vCol;
  vec3 N = normalize(vNw); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld), L = uSun, H = normalize(L + V);
  float shade = outgoingLight.g, nl = dot(N, L), fres = pow(1.0 - abs(dot(N, V)), 3.0), sky = N.y * 0.5 + 0.5;
  vec3 amb = mix(uSkyCol, vec3(dot(uSkyCol, vec3(0.3333))), 0.5) * (0.55 + 0.45 * sky) + vec3(0.33, 0.3, 0.24) * (1.0 - sky) * 0.5;
  // (lit as a drawing is: a soft step from light into shade, not a long falling-off)
  float lit = smoothstep(0.0, 0.2, nl) * shade, painted = 0.0;
  bool body = part < 0.5;
  // ---- what is drawn on her: her face; the shirt's buttons; the shorts' waist, pockets and seams; the waistcoat's knit; the stockings' tops ----
  if (body && !devil && kind < 0.5 && vRest.z > 0.035 && vRest.y > 1.47 && vRest.y < 1.575) {
    vec2 f = vec2(abs(vRest.x) - 0.031, vRest.y - 1.534);
    float eye = length(f / vec2(0.0178, 0.0128)), inEye = 1.0 - smoothstep(0.9, 1.0, eye);
    vec2 ir = (f - vec2(-0.0015 * sign(vRest.x), -0.0015)) / 0.0102;
    float iris = 1.0 - smoothstep(0.86, 1.0, length(ir)), pupil = 1.0 - smoothstep(0.28, 0.42, length(ir)), glint = 1.0 - smoothstep(0.15, 0.24, length(ir - vec2(0.38, 0.42))), glint2 = 1.0 - smoothstep(0.08, 0.14, length(ir - vec2(-0.35, -0.45)));
    vec3 e = mix(vec3(0.97, 0.96, 0.96), mix(vec3(0.1, 0.36, 0.24), vec3(0.48, 0.86, 0.56), smoothstep(0.8, -0.8, ir.y)), iris);
    e = mix(mix(e, vec3(0.03, 0.07, 0.05), pupil * 0.85 + iris * smoothstep(0.7, 1.0, length(ir)) * 0.5), vec3(1.0), max(glint, glint2 * 0.8));
    a = mix(a, e, inEye);
    // (the lashes heavy along the top, out past the corner; a thin line under; the brows thin, high, mostly under the fringe)
    float lash = smoothstep(1.34, 1.08, eye) * smoothstep(0.8, 1.0, eye) * smoothstep(-0.005, 0.003, f.y);
    lash = max(lash, line(f.y - 0.0095 + (f.x - 0.013) * 0.55, 0.0028) * step(0.013, f.x) * step(f.x, 0.025));
    float under = smoothstep(1.14, 1.0, eye) * smoothstep(0.92, 1.0, eye) * step(f.y, -0.005) * 0.4;
    float brow = line(f.y - 0.024 + f.x * f.x * 14.0, 0.0024) * step(abs(f.x), 0.018);
    a = mix(a, vec3(0.08, 0.05, 0.1), max(max(lash, under), brow * 0.8));
    float mouth = line(vRest.y - 1.4935 - vRest.x * vRest.x * 5.0, 0.0018) * step(abs(vRest.x), 0.009);
    a = mix(a, vec3(0.66, 0.34, 0.36), mouth * 0.85);
    a = mix(a, vec3(0.98, 0.7, 0.7), (1.0 - smoothstep(0.0, 0.016, length(vec2(abs(vRest.x) - 0.044, vRest.y - 1.514)))) * 0.4);
    painted = inEye;
  }
  if (body && kind > 0.5 && kind < 1.5) {
    float x = vRest.x, y = vRest.y;
    if (!devil && y > 1.07 && y < 1.39 && vRest.z > 0.0) {
      // (the shirt: its placket down the middle, its buttons; and folds under the breast and at the waist)
      a *= 1.0 - 0.18 * line(x - 0.009, 0.0016) - 0.18 * line(x + 0.009, 0.0016);
      a *= 1.0 - 0.5 * (1.0 - smoothstep(0.0028, 0.0042, length(vec2(x, fract((y - 1.1) / 0.052) * 0.052 - 0.026))));
      a *= 1.0 - 0.12 * smoothstep(0.6, 1.0, sin(x * 90.0 + n1 * 3.0) * smoothstep(1.13, 1.07, y));
    }
    if (!devil && y > 0.735 && y < 1.075) {
      // (the shorts: a band at the waist and its belt loops; the button; the pockets; the seams)
      a *= 1.0 + 0.5 * line(y - 1.045, 0.003) + 0.35 * line(y - 1.07, 0.003);
      a *= 1.0 + 0.8 * line(y - 1.058, 0.012) * step(0.97, fract(atan(vRest.z, x) * 1.27 + 0.5));
      a = mix(a, vec3(0.5, 0.48, 0.44), 1.0 - smoothstep(0.004, 0.006, length(vec2(x, y - 1.058))));
      a *= 1.0 + 0.45 * line(abs(x) - 0.06 - (1.04 - y) * 0.5, 0.003) * step(0.95, y) * step(0.0, vRest.z);
      a *= 1.0 + 0.3 * line(x, 0.003) * step(y, 1.03) * step(0.9, y) * step(0.0, vRest.z);
    }
    if (devil && y > 1.0 && y < 1.255) {
      // (the waistcoat: knitted, in ribs, fitted close; a seam under the breast)
      a *= 0.82 + 0.3 * pow(abs(sin(atan(vRest.z, x) * 46.0 + n1 * 0.6)), 3.0) * (0.8 + 0.4 * n2);
      a *= 1.0 + 0.6 * line(y - 1.235, 0.004);
    }
  }
  if (body && kind > 2.5 && kind < 3.5 && vRest.y < 0.62 && vRest.y > 0.54) a *= 1.0 + 0.9 * line(vRest.y - 0.588, 0.016);
  vec3 c;
  if (kind < 0.5) {
    // skin: pale, warm in its shade, a little rose where it is thin
    c = a * (uSunCol * lit + amb);
    c = mix(c, c * vec3(0.94, 0.76, 0.76) + a * vec3(0.06, 0.0, 0.01), (1.0 - lit) * 0.45 * (1.0 - painted));
    c += uSunCol * pow(max(dot(N, H), 0.0), 30.0) * 0.06 * shade * (1.0 - painted);
  } else if (kind < 1.5) {
    // cloth: dull, darker in its folds
    c = a * (0.92 + 0.12 * n1) * (uSunCol * lit + amb);
  } else if (kind < 2.5) {
    // hair: dark violet; the strands in it; a ring of light round it where the sun catches it, broken into points
    float strand = 0.85 + 0.15 * sin(atan(vRest.z + 0.014, vRest.x) * 70.0 + n1 * 4.0);
    float ring = smoothstep(0.022, 0.0, abs(vRest.y - 1.628 - 0.012 * sin(atan(vRest.z, vRest.x) * 18.0))) * smoothstep(-0.2, 0.4, dot(N, V));
    c = a * strand * (uSunCol * lit + amb) + vec3(0.58, 0.5, 0.86) * ring * 0.45 * (0.4 + 0.6 * shade) + vec3(0.4, 0.3, 0.7) * pow(max(dot(N, H), 0.0), 16.0) * 0.25 * shade;
  } else {
    // gloss: the gloves, the stockings, the bomb's iron: dark, a hard light in them, the sky along their edges
    float spec = pow(max(dot(N, H), 0.0), 50.0);
    c = a * (uSunCol * lit + amb) + uSunCol * spec * (kind > 3.5 ? 0.25 : 0.5) * shade + amb * fres * 0.5;
    // (the bomb's cords: a fuse, sparks running along them while she burns down)
    if (part > 3.5) c += vec3(2.4, 1.0, 0.25) * uFuse * pow(max(sin(dot(vRest, vec3(9.0, 60.0, 30.0)) - uNow * 14.0), 0.0), 24.0);
  }
  c *= mix(vec3(0.42, 0.4, 0.5), vec3(1.0), ao);
  c += a * uSunCol * fres * 0.25 * shade + vec3(0.5, 0.53, 0.58) * fres * 0.1;
  c += a * lamps(vWorld) * (0.35 + 0.65 * max(dot(N, normalize(uLamp[1].xyz - vWorld)), 0.0));
  // the devil's fissures: lines of fire under her skin and through her gloves, brighter as she goes off
  if (devil && uFissure > 0.01 && (part < 0.5 || (part > 5.5 && part < 6.5)) && kind != 4.0 && vRest.y > 0.6) {
    float cr = abs(aNoise3(vRest * vec3(15.0, 10.0, 15.0)) - 0.5) + (n2 - 0.5) * 0.04;
    float crack = (1.0 - smoothstep(0.0, 0.03 + 0.02 * uFissure, cr)) * smoothstep(0.3, 0.65, n3);
    c = mix(c, vec3(2.2, 1.05, 0.28), crack * uFissure * (0.75 + 0.25 * sin(uNow * 9.0 + n1 * 7.0)));
  }
  // scorched: soot, and embers in it a while
  float burn = (1.0 - smoothstep(uBurn * 1.2 - 0.2, uBurn * 1.2, n3 * 0.7 + n1 * 0.3)) * step(0.01, uBurn);
  c = mix(c, vec3(0.05, 0.04, 0.035) + vec3(1.6, 0.5, 0.1) * pow(max(n2 - 0.6, 0.0) * 2.5, 2.0) * min(uBurn, 1.0), burn * 0.85);
  // in a rage (her life low): the edges of her lit orange, as if she were about to go off
  c += vec3(1.6, 0.6, 0.15) * fres * uAnger * (0.6 + 0.4 * sin(uNow * 9.0));
  // a piece of her cut off: the inside of her, seen through the cut, dark and burning; the seam alight as she is put back
  if (uCap > 0.5) {
    if (!gl_FrontFacing) c = powder(vRest);
    float sd = abs(dot(vWorld, uSeamP.xyz) + uSeamP.w);
    c += vec3(2.6, 1.3, 0.4) * (1.0 - smoothstep(0.0, 0.04 + 0.2 * uSeamK, sd)) * (0.35 + uSeamK * 1.6);
  }
  c += vec3(1.8, 0.8, 0.3) * smoothstep(-0.08, 0.0, uGone * 1.2 - (n3 * 0.6 + n1 * 0.4)) * step(0.001, uGone) * 2.0;
  c = mix(c, vec3(1.0, 0.95, 0.86), uHit * 0.7);
  gl_FragColor = vec4(air(c, vWorld), 1.0);`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/** She is stood up from her shape (buildGeometry's, made here if it is not given). */
export function createBody({ air, data = buildGeometry() }) {
  const own = {
    uForm: { value: 0 }, uHead: { value: 1 }, uHit: { value: 0 }, uBurn: { value: 0 }, uCap: { value: 0 }, uGone: { value: 0 }, uFuse: { value: 0 },
    uSeamP: { value: new THREE.Vector4(0, 1, 0, 1e4) }, uSeamK: { value: 0 }, uAnger: { value: 0 }, uFissure: { value: 0 }, uTorp: { value: 0 },
  };
  const mat = material(air, own);
  // (what is carried whole is drawn with the same light, but its own head is always there)
  const wholeOwn = { ...own, uHead: { value: 1 } };
  const wholeMat = material(air, wholeOwn, 'reze-whole');

  // ---- the skeleton ----
  const bones = ORDER.map((name) => { const b = new THREE.Bone(); b.name = name; return b; });
  ORDER.forEach((name, i) => { const p = PARENT[name]; if (p) { bones[INDEX[p]].add(bones[i]); bones[i].position.copy(REST[name]).sub(REST[p]); } else bones[i].position.copy(REST[name]); });
  const B = Object.fromEntries(ORDER.map((n, i) => [n, bones[i]]));
  const rig = new THREE.Group(); rig.add(bones[0]);
  const geo = geometry(data.body);
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  rig.add(mesh);
  rig.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  const root = new THREE.Group();
  root.add(rig); rig.scale.setScalar(SCALE);
  root.visible = false;

  // ---- what each bone carries whole ----
  const hung = [];
  const hang = (name, d, bone, { shadow = true } = {}) => {
    const g = geometry(d); g.translate(-REST[bone].x, -REST[bone].y, -REST[bone].z);
    const m = new THREE.Mesh(g, wholeMat); m.castShadow = shadow; m.frustumCulled = false; m.name = name;
    B[bone].add(m); hung.push({ m, bone });
    return m;
  };
  const hairM = hang('hair', data.hair, 'Head'), bombM = hang('bomb', data.bomb, 'Head'), crownM = hang('crown', data.crown, 'Head');
  const chokerM = hang('choker', data.choker, 'Neck');
  hang('ribbon', data.ribbon, 'Chest', { shadow: false });
  const armCords = ['LArm', 'LFore', 'RArm', 'RFore'].map((bn) => hang('cords' + bn, data[bn], bn, { shadow: false }));
  const chargeM = hang('charge', data.charge, 'Hips');
  // (her right forearm made a torpedo: grown out of her elbow, nose past her fingers, fins at the elbow)
  const torpedo = (() => {
    const prof = [[0, 0], [0.05, 0.012], [0.064, 0.06], [0.067, 0.42], [0.057, 0.52], [0.032, 0.585], [0, 0.62]];
    const parts = [new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 22), new THREE.CylinderGeometry(0.069, 0.069, 0.03, 22).translate(0, 0.3, 0), new THREE.CylinderGeometry(0.069, 0.069, 0.02, 22).translate(0, 0.46, 0)];
    for (let k = 0; k < 4; k++) parts.push(new THREE.BoxGeometry(0.005, 0.11, 0.06).translate(0, 0.07, 0.085).rotateY((k * Math.PI) / 2 + Math.PI / 4));
    const g = pieceGeo(mergeGeometries(parts.map((x) => { x.deleteAttribute('uv'); return x.toNonIndexed(); })), COL.iron, K.gloss);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), mx(LOWER, -1))).translate(0, 0, 0.004);
    const m = new THREE.Mesh(g, wholeMat); m.castShadow = true; m.frustumCulled = false; m.visible = false; m.scale.setScalar(0.001);
    B.RFore.add(m); hung.push({ m, bone: 'RFore' });
    return m;
  })();
  const chargeAt = v3(0.112, 0, 0.086); chargeM.position.add(chargeAt); chargeAt.copy(chargeM.position);
  // (the pin: in the ring at the front of her choker, a little to her right, until her hand takes it)
  const pin = new THREE.Mesh(geometry(data.pin), wholeMat); pin.frustumCulled = false;
  const pinHome = v3(-0.02, 1.428 - REST.Neck.y, 0.05 - REST.Neck.z);
  pin.position.copy(pinHome); pin.rotation.set(0, -0.35, 0); B.Neck.add(pin);

  // ---- posing (as the Divine General is posed: mahoraga-body.js) ----
  const rest = bones.map((b) => b.quaternion.clone());
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const a = v3(), b = v3(), c = v3(), T = v3(), S = v3(), E = v3(), dir = v3(), pole = v3(), tgt = v3(), bendW = v3();
  const turnLocal = (bone, deg) => { if (!deg) return; e.set((deg[0] ?? 0) * D2R, (deg[1] ?? 0) * D2R, (deg[2] ?? 0) * D2R, 'YXZ'); bone.quaternion.multiply(q.setFromEuler(e)); };
  const aim = (bone, child, target) => {
    bone.getWorldPosition(a); child.getWorldPosition(b);
    const from = b.sub(a).normalize(), to = c.copy(target).sub(a);
    if (to.lengthSq() < 1e-10) return;
    to.normalize(); q.setFromUnitVectors(from, to);
    bone.parent.getWorldQuaternion(pq); bone.getWorldQuaternion(q2);
    bone.quaternion.copy(pq.invert().multiply(q.multiply(q2)));
    bone.updateMatrixWorld(true);
  };
  const reach = (upper, lower, end, target, bend, L1, L2) => {
    upper.getWorldPosition(S);
    dir.copy(target).sub(S);
    const d = clamp(dir.length(), Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.999);
    dir.normalize();
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    pole.copy(bend).addScaledVector(dir, -bend.dot(dir));
    if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(dir, -dir.z);
    pole.normalize();
    E.copy(S).addScaledVector(dir, L1 * cosA).addScaledVector(pole, L1 * Math.sqrt(1 - cosA * cosA));
    aim(upper, lower, E);
    aim(lower, end, T.copy(S).addScaledVector(dir, d));
  };
  const toWorld = (p, out) => out.set(p[0], p[1], p[2]).applyMatrix4(rig.matrixWorld);
  const wayWorld = (p, out) => out.set(p[0], p[1], p[2]).transformDirection(rig.matrixWorld);
  const footQ = new THREE.Quaternion();
  let form = 0, swing = 0;

  const api = {
    root, rig, mesh, bones: B, own, wholeOwn, pin, hung, triangles: geo.attributes.position.count / 3,
    size: 1,
    /** The height of her crown above her feet (m). */
    get tall() { return 1.665 * SCALE * api.size; },
    /** Which she is: 0 the girl, 1 the devil (her head, her hair, the bomb, the cords, the charge, her clothes). */
    get form() { return form; },
    set form(v) {
      form = v; own.uForm.value = wholeOwn.uForm.value = v;
      hairM.visible = v < 0.5 && own.uHead.value > 0.5; chokerM.visible = v < 0.5; bombM.visible = crownM.visible = chargeM.visible = v >= 0.5;
      for (const m of armCords) m.visible = v >= 0.5 && !(m.name === 'cordsRFore' && torpedo.visible);
      if (v >= 0.5 && pin.parent === B.Neck) pin.visible = false;
    },
    /** Her right forearm, how far a torpedo (0 her arm, 1 all torpedo). */
    set torpedo(k) {
      torpedo.visible = k > 0.02; torpedo.scale.set(Math.min(1, k * 1.15), k, Math.min(1, k * 1.15)); own.uTorp.value = wholeOwn.uTorp.value = k;
      const c = armCords.find((m) => m.name === 'cordsRFore'); if (c) c.visible = form >= 0.5 && k < 0.6;
    },
    /** How much the fire under her skin shows (0 to 1). */
    set fissure(k) { own.uFissure.value = wholeOwn.uFissure.value = k; },
    /** Her head there or not (the girl's, as it goes up). */
    set head(v) { own.uHead.value = v ? 1 : 0; hairM.visible = v && form < 0.5; },
    /** The pin, taken by her right hand (true), put back in the ring (false), or let fall (null). */
    pinTo(where) {
      if (where === true) { B.RHand.add(pin); pin.position.copy(mx(LOWER, -1).multiplyScalar(0.075)).add(v3(0, 0, 0.022)); pin.rotation.set(0, 0, 0.4); pin.visible = true; }
      else if (where === false) { B.Neck.add(pin); pin.position.copy(pinHome); pin.rotation.set(0, -0.35, 0); pin.visible = true; }
      else pin.visible = false;
    },
    /**
     * Stands her. `at` the ground under her and `yaw` the way she faces; `hips` [x, y, z] how her hips are moved (m)
     * and `hipTurn` [pitch, yaw, roll] (degrees); `spine`, `chest`, `neck`, `head` how each is turned; `armL`, `armR`
     * { at: [x, y, z] as she faces (m), bend, clav, hand }; `legL`, `legR` { at: a point in the world for the ankle,
     * bend (as she faces), pitch, yaw }.
     */
    pose(p) {
      root.position.set(p.at.x, p.at.y, p.at.z); root.rotation.set(0, p.yaw, 0); rig.scale.setScalar(SCALE * api.size);
      for (let i = 0; i < bones.length; i++) bones[i].quaternion.copy(rest[i]);
      B.Hips.position.set(REST.Hips.x + (p.hips?.[0] ?? 0), REST.Hips.y + (p.hips?.[1] ?? 0), REST.Hips.z + (p.hips?.[2] ?? 0));
      turnLocal(B.Hips, p.hipTurn); turnLocal(B.Spine, p.spine); turnLocal(B.Chest, p.chest); turnLocal(B.Neck, p.neck); turnLocal(B.Head, p.head);
      turnLocal(B.LClav, p.armL?.clav); turnLocal(B.RClav, p.armR?.clav);
      root.updateMatrixWorld(true);
      const sc = SCALE * api.size;
      for (const [S2, arm] of [['L', p.armL], ['R', p.armR]]) {
        if (!arm) continue;
        reach(B[S2 + 'Arm'], B[S2 + 'Fore'], B[S2 + 'Hand'], toWorld(arm.at, tgt), wayWorld(arm.bend ?? [0, -0.3, -1], bendW), LIMB.arm * sc, LIMB.fore * sc);
        if (arm.hand) { turnLocal(B[S2 + 'Hand'], arm.hand); B[S2 + 'Hand'].updateMatrixWorld(true); }
      }
      for (const [S2, leg] of [['L', p.legL], ['R', p.legR]]) {
        if (!leg) continue;
        reach(B[S2 + 'UpLeg'], B[S2 + 'Leg'], B[S2 + 'Foot'], leg.at, wayWorld(leg.bend ?? [0, 0, 1], bendW), LIMB.thigh * sc, LIMB.shin * sc);
        const foot = B[S2 + 'Foot'];
        foot.parent.getWorldQuaternion(pq);
        footQ.setFromEuler(e.set((leg.pitch ?? 0) * D2R, (p.yaw ?? 0) + (leg.yaw ?? 0) * D2R, 0, 'YXZ'));
        foot.quaternion.copy(pq.invert().multiply(footQ));
        foot.updateMatrixWorld(true);
      }
      // (the charge swings a little from her hip as she goes)
      swing += ((p.swing ?? 0) - swing) * 0.15;
      chargeM.position.copy(chargeAt); chargeM.rotation.set(swing * 0.5, 0, 0.05 + swing * 0.2);
      chargeM.updateMatrixWorld(true);
    },
    /** Where a bone is in the world. */
    at(name, out = v3()) { return B[name].getWorldPosition(out); },
    /** A point of her as she stood (m), carried by one bone, in the world now. */
    on(name, p, out = v3()) { return out.copy(p).sub(REST[name]).applyMatrix4(B[name].matrixWorld); },
    /** The names of her joints. */
    joints: ORDER,
    /**
     * A piece of her as she stands now, held so: what is on the far side of every one of `planes` (THREE.Plane, the
     * world; shared, so that moving them moves the cut). Drawn with her skin and with what her bones carry, none of
     * it moving again but as the piece is moved: `place(matrix)` sets where it is (from where it was cut).
     */
    piece(planes, seam) {
      rig.updateMatrixWorld(true);
      const frozen = bones.map((bn) => { const o = new THREE.Bone(); o.matrixWorld.copy(bn.matrixWorld); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; });
      const skel = new THREE.Skeleton(frozen, mesh.skeleton.boneInverses.map((m) => m.clone()));
      skel.update(); skel.update = () => {};
      const clip = planes.slice(0, PIECE_PLANES);
      while (clip.length < PIECE_PLANES) clip.push(new THREE.Plane(v3(0, 1, 0), 1e9));
      const pOwn = { ...own, uCap: { value: 1 }, uSeamP: { value: seam.v }, uSeamK: seam.k };
      const m1 = material(air, pOwn, 'reze-piece'); m1.clippingPlanes = clip; m1.clipShadows = true;
      const m2 = material(air, { ...wholeOwn, uCap: { value: 1 }, uSeamP: { value: seam.v }, uSeamK: seam.k }, 'reze-piece-whole'); m2.clippingPlanes = clip; m2.clipShadows = true;
      const skin = new THREE.SkinnedMesh(geo, m1);
      skin.bindMode = 'detached'; skin.bind(skel, mesh.bindMatrix); skin.bindMatrixInverse.identity();
      skin.matrixAutoUpdate = false; skin.matrixWorldAutoUpdate = false; skin.matrixWorld.identity();
      skin.castShadow = true; skin.frustumCulled = false; skin.raycast = () => {};
      const parts = [{ o: skin, base: new THREE.Matrix4() }];
      for (const h of [...hung.map((x) => x.m), pin]) {
        if (!h.visible || !h.parent) continue;
        h.updateMatrixWorld(true);
        const o = new THREE.Mesh(h.geometry, m2); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; o.castShadow = h.castShadow; o.frustumCulled = false; o.raycast = () => {};
        parts.push({ o, base: h.matrixWorld.clone() });
      }
      const group = new THREE.Group(); group.matrixAutoUpdate = false; group.matrixWorldAutoUpdate = false;
      for (const p of parts) { group.add(p.o); p.o.matrixWorld.copy(p.base); }
      return {
        group, planes: clip,
        /** Where it is now: `M` from where it was cut. */
        place(M) { for (const p of parts) p.o.matrixWorld.multiplyMatrices(M, p.base); },
        dispose() { m1.dispose(); m2.dispose(); skel.dispose(); group.removeFromParent(); },
      };
    },
  };
  api.form = 0;
  return api;
}
