// The Divine General's body: made here in code, as the Warden is, from nothing fetched.
//
// He is sculpted, not assembled. His skin is one surface drawn out of a field of distances (a signed distance field):
// the masses of him, rib cage, pectorals, lats, traps, deltoids, biceps and triceps, forearms, the plates of the
// abdomen, the heavy jaw and the thick lips, are each a rounded solid, and they are melted into one another a little,
// the way muscle runs into muscle, with the grooves between them (the line down his belly, the furrow of his spine,
// the gap of his pectorals, the sockets his wings come out of) cut back in. That field is read on a fine grid and the
// surface laid where it is zero (surface nets), each point then drawn onto the true surface and its normal taken from
// the field, so that he is smooth where muscle is smooth and sharp where it is cut. How shut in each point is (the
// field read outward along its normal) is kept with it: the crevices of him go dark of themselves.
//
// What is not skin is made as cloth and steel are made elsewhere in this game, in rings: his hakama, wide and pleated,
// from his waist to his ankles; a dark sash, knotted at his left hip; the four wings that grow out of his eye sockets,
// two to a side, each a fan of long feathers; the tail at the back of his skull; the bracer on his right forearm, and
// out of it the Sword of Extermination, long and straight and past his fist; and over his head, not on him at all, the
// eight-handled wheel.
//
// He is made two units tall, standing as figures stand to be skinned (arms out, facing +Z, his left toward +X), and
// stood up SCALE times that. His bones are his own: hips, three of spine, neck, head; a clavicle, arm, forearm and fist
// each side; thigh, shin, foot and toes. He is posed a frame at a time (`pose`), not played: whoever drives him says
// where his hips are and how his back is turned, where each fist is to go and where each foot is planted, and his arms
// and legs are reached there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { AIR } from './air.js';

/** Made two units tall; stood SCALE times that (5.9 m to his crown). */
export const SCALE = 3.0;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const SIDES = [['L', 1], ['R', -1]];

// ---- his bones, where each is as he stands to be skinned (units) ----
export const REST = {}, PARENT = {};
const ORDER = [];
function joint(name, parent, x, y, z) { REST[name] = v3(x, y, z); PARENT[name] = parent; ORDER.push(name); }
joint('Hips', null, 0, 1.0, 0);
joint('Spine', 'Hips', 0, 1.12, -0.01);
joint('Chest', 'Spine', 0, 1.3, -0.015);
joint('Upper', 'Chest', 0, 1.47, -0.01);
joint('Neck', 'Upper', 0, 1.63, -0.025);
joint('Head', 'Neck', 0, 1.73, -0.01);
joint('HeadEnd', 'Head', 0, 1.97, 0);
for (const [S, k] of SIDES) {
  joint(`${S}Clav`, 'Upper', 0.05 * k, 1.58, -0.02);
  joint(`${S}Arm`, `${S}Clav`, 0.27 * k, 1.585, -0.03);
  joint(`${S}Fore`, `${S}Arm`, 0.6 * k, 1.585, -0.04);
  joint(`${S}Hand`, `${S}Fore`, 0.9 * k, 1.585, -0.035);
  joint(`${S}HandEnd`, `${S}Hand`, 1.03 * k, 1.585, -0.03);
}
for (const [S, k] of SIDES) {
  joint(`${S}UpLeg`, 'Hips', 0.12 * k, 0.96, 0);
  joint(`${S}Leg`, `${S}UpLeg`, 0.13 * k, 0.53, 0.015);
  joint(`${S}Foot`, `${S}Leg`, 0.14 * k, 0.095, -0.02);
  joint(`${S}Toe`, `${S}Foot`, 0.145 * k, 0.025, 0.14);
  joint(`${S}ToeEnd`, `${S}Toe`, 0.15 * k, 0.025, 0.23);
}
const INDEX = Object.fromEntries(ORDER.map((b, i) => [b, i]));
const CHILD = {};
for (const b of ORDER) { const c = ORDER.find((x) => PARENT[x] === b); if (c) CHILD[b] = c; }
// (the bones a point of skin may follow: each from itself to its first child; the ends follow nothing of their own)
const SEGS = ORDER.filter((b) => CHILD[b]).map((b) => [b, CHILD[b]]);
/** How long each limb is, in units: upper arm, forearm, thigh, shin. */
export const LIMB = { arm: REST.LFore.distanceTo(REST.LArm), fore: REST.LHand.distanceTo(REST.LFore), thigh: REST.LLeg.distanceTo(REST.LUpLeg), shin: REST.LFoot.distanceTo(REST.LLeg) };

// ---- the field of his flesh ----
// Each solid says how far a point is from it (less than nothing: inside). They are written for his left side and the
// middle; his right is the same, read across (the field is asked of |x|).
function ellipsoid(cx, cy, cz, rx, ry, rz) {
  return (x, y, z) => {
    const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c);
    const k1 = Math.sqrt((a / rx) * (a / rx) + (b / ry) * (b / ry) + (c / rz) * (c / rz));
    return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}
// a cone rounded at both ends, from a (radius r1) to b (radius r2)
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
// a box with its edges rounded off
function roundBox(cx, cy, cz, hx, hy, hz, r) {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
    const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0);
    return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };

/** Every solid of him, in the order they are melted together: { f, c (where it is), R (how far it reaches), k (how far it melts), sub }. */
function flesh() {
  const P = [];
  const add = (f, c, R, k, sub = false) => P.push({ f, cx: c[0], cy: c[1], cz: c[2], R: R + k, k, sub });
  const E = (c, r, k) => add(ellipsoid(c[0], c[1], c[2], r[0], r[1], r[2]), c, Math.max(...r), k);
  const C = (a, b, r1, r2, k, sub = false) => add(cone(a[0], a[1], a[2], b[0], b[1], b[2], r1, r2), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(r1, r2), k, sub);
  const B = (c, h, r, k) => add(roundBox(c[0], c[1], c[2], h[0], h[1], h[2], r), c, Math.hypot(...h), k);
  const S = (c, r, k) => add(ellipsoid(c[0], c[1], c[2], r[0], r[1], r[2]), c, Math.max(...r), k, true);

  // --- the trunk: a deep rib cage under heavy pectorals, lats flaring out behind, traps climbing his neck ---
  E([0, 1.4, -0.005], [0.235, 0.21, 0.155], 0.05);
  E([0.105, 1.455, 0.088], [0.138, 0.088, 0.076], 0.035);
  E([0.172, 1.37, -0.045], [0.1, 0.18, 0.11], 0.05);
  for (let i = 0; i < 3; i++) E([0.19, 1.345 - 0.036 * i, 0.06 - 0.008 * i], [0.034, 0.016, 0.028], 0.016);
  C([0.0, 1.69, -0.06], [0.2, 1.595, -0.05], 0.088, 0.055, 0.045);
  E([0.098, 1.48, -0.1], [0.11, 0.1, 0.07], 0.04);
  E([0, 1.19, 0.015], [0.165, 0.15, 0.125], 0.05);
  // (the plates of his belly, three pairs and a lower one)
  for (let i = 0; i < 3; i++) E([0.043, 1.285 - 0.075 * i, 0.112], [0.042, 0.033, 0.03], 0.02);
  E([0.04, 1.07, 0.1], [0.04, 0.042, 0.026], 0.02);
  E([0.152, 1.12, 0.02], [0.062, 0.112, 0.102], 0.04);
  E([0, 1.0, 0], [0.19, 0.13, 0.135], 0.05);
  E([0.085, 0.95, -0.075], [0.1, 0.11, 0.085], 0.03);
  // --- the neck: thick, a column of muscle, the cords of it running down to the breastbone ---
  C([0, 1.57, -0.02], [0, 1.765, 0.0], 0.086, 0.07, 0.04);
  C([0.05, 1.752, -0.004], [0.018, 1.6, 0.062], 0.022, 0.019, 0.02);

  // --- the arms, out to the side: a deltoid like a cap of stone, biceps over triceps, the forearm thick at the elbow ---
  E([0.288, 1.588, -0.025], [0.118, 0.114, 0.126], 0.03);
  C([0.27, 1.585, -0.03], [0.585, 1.585, -0.04], 0.088, 0.068, 0.03);
  E([0.43, 1.6, 0.026], [0.124, 0.071, 0.068], 0.02);
  E([0.41, 1.589, -0.092], [0.132, 0.074, 0.062], 0.02);
  E([0.6, 1.585, -0.066], [0.044, 0.05, 0.044], 0.02);
  C([0.6, 1.585, -0.04], [0.885, 1.585, -0.035], 0.078, 0.052, 0.03);
  E([0.67, 1.602, -0.01], [0.104, 0.076, 0.071], 0.03);
  // (a great hand, open and half closed, the fingers hooked: the back of it, four fingers in three joints, the thumb)
  B([0.952, 1.578, -0.032], [0.066, 0.026, 0.056], 0.02, 0.02);
  for (const [f, z, s] of [[0, 0.006, 1], [1, -0.018, 1.06], [2, -0.042, 1.0], [3, -0.064, 0.82]]) {
    void f;
    const k1 = [1.012, 1.578, z], k2 = [1.012 + 0.05 * s, 1.572, z], k3 = [1.012 + 0.075 * s, 1.535, z], k4 = [1.012 + 0.066 * s, 1.5, z];
    C(k1, k2, 0.0165, 0.015, 0.012); C(k2, k3, 0.015, 0.0135, 0.01); C(k3, k4, 0.0135, 0.0115, 0.008);
  }
  C([0.93, 1.572, 0.02], [0.99, 1.55, 0.046], 0.019, 0.016, 0.014); C([0.99, 1.55, 0.046], [1.025, 1.528, 0.04], 0.016, 0.013, 0.01);

  // --- what is seen of the legs under the hakama: the ankle, and a bare foot ---
  C([0.135, 0.42, 0.01], [0.14, 0.1, -0.015], 0.068, 0.05, 0.03);
  E([0.14, 0.1, -0.02], [0.056, 0.05, 0.06], 0.03);
  E([0.143, 0.045, 0.06], [0.064, 0.042, 0.13], 0.03);
  E([0.14, 0.04, -0.05], [0.046, 0.04, 0.05], 0.02);
  for (let i = 0; i < 5; i++) E([0.103 + 0.021 * i, 0.03, 0.188 - 0.013 * i], [i ? 0.012 : 0.017, i ? 0.016 : 0.019, 0.022], 0.008);

  // --- the head: small on that neck, a long skull swept back like a hood, a heavy jaw and a wide grin; a band of bone
  // across where the eyes would be, out of which the wings grow ---
  E([0, 1.878, -0.045], [0.084, 0.098, 0.128], 0.03);
  E([0, 1.86, -0.13], [0.066, 0.08, 0.085], 0.04);
  E([0, 1.792, 0.035], [0.074, 0.084, 0.074], 0.03);
  E([0, 1.756, 0.05], [0.079, 0.046, 0.07], 0.025);
  E([0, 1.736, 0.088], [0.034, 0.026, 0.022], 0.02);
  C([0.0, 1.836, 0.104], [0.082, 1.836, 0.05], 0.024, 0.02, 0.02);
  C([0, 1.83, 0.108], [0, 1.8, 0.116], 0.012, 0.014, 0.012);
  // --- and cut back in: the line down his belly, the furrow of his spine, the gap of his chest, his mouth, the sockets ---
  C([0, 1.335, 0.134], [0, 1.06, 0.134], 0.009, 0.009, 0.012, true);
  C([0, 1.56, -0.168], [0, 1.1, -0.16], 0.013, 0.013, 0.02, true);
  C([0, 1.525, 0.125], [0, 1.385, 0.113], 0.01, 0.01, 0.015, true);
  // (the grin: a wide slot, the lips drawn back off the teeth)
  S([0, 1.769, 0.112], [0.056, 0.0155, 0.032], 0.006);
  return P;
}

// ---- the field, read on a grid, and the surface laid where it is zero ----
// (in blocks of 8 points a side, each with the list of solids that can reach into it: most of the box is empty air)
function sculpt() {
  const P = flesh(), h = 0.0118, X0 = -1.1, Y0 = -0.02, Z0 = -0.26;
  const nx = Math.ceil(2.2 / h) + 1, ny = Math.ceil(2.02 / h) + 1, nz = Math.ceil(0.56 / h) + 1, BL = 8;
  const bx = Math.ceil(nx / BL), by = Math.ceil(ny / BL), bz = Math.ceil(nz / BL), lists = new Array(bx * by * bz);
  const reachOf = (x, y, z, half) => P.filter((p) => Math.hypot(Math.abs(x) - p.cx, y - p.cy, z - p.cz) - p.R - half < 0.03);
  for (let K = 0; K < bz; K++) for (let J = 0; J < by; J++) for (let I = 0; I < bx; I++) {
    const cx = X0 + (I + 0.5) * BL * h, cy = Y0 + (J + 0.5) * BL * h, cz = Z0 + (K + 0.5) * BL * h;
    lists[(K * by + J) * bx + I] = reachOf(cx, cy, cz, BL * h * 0.87 + 0.04);
  }
  const listAt = (x, y, z) => {
    const I = clamp(Math.floor((x - X0) / h / BL), 0, bx - 1), J = clamp(Math.floor((y - Y0) / h / BL), 0, by - 1), K = clamp(Math.floor((z - Z0) / h / BL), 0, bz - 1);
    return lists[(K * by + J) * bx + I];
  };
  const read = (L, x, y, z) => {
    if (!L.length) return 0.1;
    const ax = Math.abs(x); let d = 1e9;
    for (const p of L) { const v = p.f(ax, y, z); d = p.sub ? smax(d, -v, p.k) : smin(d, v, p.k); }
    return d;
  };
  const sdf = (x, y, z) => read(listAt(x, y, z), x, y, z);
  const field = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  // (his right is his left read across: the half with x >= 0 is worked out, and the other copied)
  const mid = Math.floor((nx - 1) / 2);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = X0 + i * h;
    if (x < -1e-9) continue;
    field[at(i, j, k)] = read(listAt(x, Y0 + j * h, Z0 + k * h), x, Y0 + j * h, Z0 + k * h);
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = X0 + i * h;
    if (x >= -1e-9) continue;
    const mi = Math.round((-x - X0) / h);
    field[at(i, j, k)] = field[at(Math.min(nx - 1, mi), j, k)];
  }
  void mid;
  // a point in each cell the surface passes through: where it crosses the cell's edges, on average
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
      sx += (a & 1) + (((b & 1) - (a & 1)) * t); sy += ((a >> 1) & 1) + ((((b >> 1) & 1) - ((a >> 1) & 1)) * t); sz += ((a >> 2) & 1) + ((((b >> 2) & 1) - ((a >> 2) & 1)) * t); n++;
    }
    cells[cellAt(i, j, k)] = pos.length / 3;
    pos.push(X0 + (i + sx / n) * h, Y0 + (j + sy / n) * h, Z0 + (k + sz / n) * h);
  }
  // a face across each edge of the grid the surface crosses, joining the four cells round that edge
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s0 = field[at(i, j, k)] < 0; if (s0 === (field[at(i + 1, j, k)] < 0)) continue;
    quad(cells[cellAt(i, j - 1, k - 1)], cells[cellAt(i, j, k - 1)], cells[cellAt(i, j, k)], cells[cellAt(i, j - 1, k)], !s0);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s0 = field[at(i, j, k)] < 0; if (s0 === (field[at(i, j + 1, k)] < 0)) continue;
    quad(cells[cellAt(i - 1, j, k - 1)], cells[cellAt(i - 1, j, k)], cells[cellAt(i, j, k)], cells[cellAt(i, j, k - 1)], !s0);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s0 = field[at(i, j, k)] < 0; if (s0 === (field[at(i, j, k + 1)] < 0)) continue;
    quad(cells[cellAt(i - 1, j - 1, k)], cells[cellAt(i, j - 1, k)], cells[cellAt(i, j, k)], cells[cellAt(i - 1, j, k)], !s0);
  }
  // each point drawn onto the true surface, its normal the way the field rises, and how shut in it is
  const n = pos.length / 3, nrm = new Float32Array(n * 3), ao = new Float32Array(n), e = 0.0025;
  const grad = (x, y, z, out) => {
    const L = listAt(x, y, z);
    out[0] = read(L, x + e, y, z) - read(L, x - e, y, z); out[1] = read(L, x, y + e, z) - read(L, x, y - e, z); out[2] = read(L, x, y, z + e) - read(L, x, y, z - e);
    const l = Math.hypot(out[0], out[1], out[2]) || 1; out[0] /= l; out[1] /= l; out[2] /= l;
  };
  const g = [0, 0, 0];
  for (let v = 0; v < n; v++) {
    let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    for (let it = 0; it < 2; it++) { const d = sdf(x, y, z); grad(x, y, z, g); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    grad(x, y, z, g);
    pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nrm[v * 3] = g[0]; nrm[v * 3 + 1] = g[1]; nrm[v * 3 + 2] = g[2];
    let occ = 0;
    for (let s = 1; s <= 5; s++) { const r = 0.011 * s; occ += (r - sdf(x + g[0] * r, y + g[1] * r, z + g[2] * r)) / r * (1 / s); }
    ao[v] = clamp(1 - occ * 0.55, 0, 1);
  }
  // (each face turned to look the way the field rises there)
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
  return { geo, ao, sdf };
}

// ---- who moves each point of him ----
function distToSeg(p, a, b) {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz), 0, 1);
  return Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t, p.z - a.z - abz * t);
}
/** Skin weights by nearness to the bones named (all, if none are), the inverse `p`th power of the distance, the four most kept. */
function nearest(q, bones = null, p = 5) {
  const out = [];
  for (const [b, c] of SEGS) { if (bones && !bones.includes(b)) continue; out.push([b, 1 / Math.pow(distToSeg(q, REST[b], REST[c]) + 0.012, p)]); }
  return out;
}

// ---- what each point of him is: its colour, what it is made of, how shut in, how high on him ----
// kind: 0 skin, 1 cloth, 2 feather, 3 dark iron and gold, 4 the blade (w: how near its edge), 5 the sash
const KIND = { skin: 0, cloth: 1, feather: 2, metal: 3, blade: 4, sash: 5 };
function finish(g, { kind, colour, ao = null, weights, edge = null, seed = 0 }) {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count, col = new Float32Array(n * 3), info = new Float32Array(n * 4), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), q = v3();
  const c = new THREE.Color(colour);
  for (let i = 0; i < n; i++) {
    q.fromBufferAttribute(g.attributes.position, i);
    const cc = typeof colour === 'function' ? colour(q, i) : c;
    col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    info[i * 4] = typeof kind === 'function' ? kind(q, i) : kind; info[i * 4 + 1] = ao ? ao[i] : 1; info[i * 4 + 2] = q.y / 2; info[i * 4 + 3] = edge ? edge(q, i) : seed;
    const w = weights(q).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0) || 1;
    w.forEach(([b, x], k) => { si[i * 4 + k] = INDEX[b]; sw[i * 4 + k] = x / sum; });
  }
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g.index ? g : g.setIndex([...Array(n).keys()]);
}

// (rings of points joined each to the next, as warden.js makes cloth)
function loft(rings, { round = false, flip = false } = {}) {
  const pos = [], idx = [], n = rings[0].length, m = round ? n : n - 1;
  for (const r of rings) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * n + j, b = i * n + ((j + 1) % n), c = (i + 1) * n + j, d = (i + 1) * n + ((j + 1) % n);
    if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A tube along points, each ring square to the way it runs; shut to a point at its end. */
function tube(points, radii, n = 10, ref = v3(0, 1, 0), tip = 0) {
  const P = points.map((p) => (p.isVector3 ? p : v3(...p))), rings = [];
  const dirAt = (i) => P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize();
  for (let i = 0; i < P.length; i++) {
    const d = dirAt(i), u = v3().crossVectors(ref, d); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize();
    const w = v3().crossVectors(d, u), r = Array.isArray(radii[i]) ? radii[i] : [radii[i], radii[i]], ring = [];
    for (let k = 0; k < n; k++) { const a = (TAU * k) / n; ring.push(P[i].clone().addScaledVector(u, Math.cos(a) * r[0]).addScaledVector(w, Math.sin(a) * r[1])); }
    rings.push(ring);
  }
  if (tip) { const e = P[P.length - 1].clone().addScaledVector(dirAt(P.length - 1), tip); rings.push(rings[0].map(() => e.clone())); }
  const g = loft(rings, { round: true });
  // (turned outward)
  const p = g.attributes.position, ix = g.index.array, a = v3().fromBufferAttribute(p, ix[0]), b = v3().fromBufferAttribute(p, ix[1]), c = v3().fromBufferAttribute(p, ix[2]);
  const nrm = v3().crossVectors(b.clone().sub(a), c.clone().sub(a)), mid = a.clone().add(b).add(c).divideScalar(3);
  const near = P.reduce((m, x) => (x.distanceTo(mid) < m.distanceTo(mid) ? x : m));
  if (nrm.dot(mid.clone().sub(near)) < 0) { for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
  return g;
}

// ---- his trousers: dark green-grey, wide and slack to the knee and below it, gathered into a cuff at mid-shin ----
function trousers(L) {
  // (each leg its own: rings about the line of the leg as he stands, slack and folded, the slack hanging over the cuff)
  const ROWS = [[1.07, 0.092, 0.165, 0.152], [0.98, 0.104, 0.172, 0.168], [0.86, 0.116, 0.178, 0.182], [0.72, 0.126, 0.186, 0.19], [0.58, 0.134, 0.19, 0.194], [0.46, 0.138, 0.186, 0.19], [0.385, 0.14, 0.168, 0.172], [0.34, 0.141, 0.138, 0.142], [0.315, 0.141, 0.094, 0.096], [0.3, 0.141, 0.078, 0.079], [0.278, 0.141, 0.075, 0.076]];
  const N = 56;
  for (const [S, k] of SIDES) {
    const rows = (inset) => ROWS.map(([y, cx, rx, rz], ri) => {
      const r = [], slack = ri > 0 && ri < ROWS.length - 3 ? 1 : 0.2;
      // (a full seat behind, over his hips and buttocks, out from under the sash and in again at the top of the thigh: the flesh there
      // reaches ~0.17 behind, and the cloth must stay outside it, folds and stride and all)
      const seat = 0.06 * THREE.MathUtils.smoothstep(y, 0.7, 0.92) * (1 - THREE.MathUtils.smoothstep(y, 1.0, 1.1));
      for (let j = 0; j < N; j++) {
        const a = (TAU * j) / N;
        // (folds that run round and down the slack of it, and a sag over the cuff)
        const fold = 1 + slack * (0.045 * Math.sin(a * 6 + y * 22 + (k > 0 ? 0 : 1.3)) + 0.025 * Math.sin(a * 11 - y * 37));
        const back = Math.max(0, -Math.cos(a)) ** 1.5 * seat;
        r.push(v3(cx * k + Math.sin(a) * (rx - inset) * fold, y + slack * 0.012 * Math.sin(a * 5 + y * 30), 0.006 + Math.cos(a) * (rz + back - inset) * fold));
      }
      return r;
    });
    const weights = (q) => {
      const hip = THREE.MathUtils.smoothstep(q.y, 0.84, 1.06), knee = THREE.MathUtils.smoothstep(q.y, 0.42, 0.66);
      return [['Hips', hip + 1e-4], [`${S}UpLeg`, (1 - hip) * knee + 1e-4], [`${S}Leg`, (1 - hip) * (1 - knee) + 1e-4]];
    };
    const out = rows(0), inn = rows(0.01);
    L.push(finish(loft(out, { round: true }), { kind: KIND.cloth, colour: '#3b4945', weights }));
    L.push(finish(loft(inn, { round: true, flip: true }), { kind: KIND.cloth, colour: '#1f2826', weights }));
    // (the cuff, bound tight)
    const cuff = [0.3, 0.29, 0.28, 0.272].map((y, i) => ring(0.141 * k, y, 0.006, 0.08 + (i === 0 || i === 3 ? 0 : 0.004), 0.081 + (i === 0 || i === 3 ? 0 : 0.004), 32));
    L.push(finish(loft(cuff, { round: true }), { kind: KIND.cloth, colour: '#2c3633', weights }));
  }

  // (and the body of them, about his hips and shut between his legs: without it there is a gap at the seam, where the
  // two legs of it round away from each other, and the small of him shows through)
  const yoke = [[1.09, 0.17, 0.15], [1.04, 0.19, 0.178], [0.98, 0.205, 0.192], [0.92, 0.208, 0.196], [0.86, 0.19, 0.188], [0.8, 0.15, 0.15], [0.76, 0.09, 0.09], [0.745, 0.001, 0.001]].map(([y, rx, rz]) => ring(0, y, -0.034, rx, rz, 48));
  L.push(finish(loft(yoke, { round: true }), { kind: KIND.cloth, colour: '#3b4945', weights: (q) => {
    const low = 0.45 * (1 - THREE.MathUtils.smoothstep(q.y, 0.8, 1.02)), left = THREE.MathUtils.smoothstep(q.x, -0.12, 0.12);
    return [['Hips', 1 - low], ['LUpLeg', low * left + 1e-4], ['RUpLeg', low * (1 - left) + 1e-4]];
  } }));

  // ---- the sash: pale grey, wound thick about his waist, one end hanging long before his right thigh; a dark case at it ----
  const sashW = () => [['Hips', 1], ['Spine', 0.2]];
  const rowsOf = (list) => list.map(([y, g]) => { const r = []; for (let j = 0; j < 72; j++) { const a = (TAU * j) / 72, wob = 1 + 0.018 * Math.sin(a * 5 + y * 60) + 0.01 * Math.sin(a * 13); r.push(v3(Math.sin(a) * (0.198 + g) * wob, y + 0.008 * Math.sin(a * 3 + 1), 0.004 + Math.cos(a) * (0.152 + g) * wob)); } return r; });
  L.push(finish(loft(rowsOf([[1.15, 0.0], [1.142, 0.016], [1.1, 0.026], [1.06, 0.03], [1.02, 0.024], [0.995, 0.012], [0.985, 0.0]]), { round: true }), { kind: KIND.sash, colour: '#bdb9b1', weights: sashW }));
  L.push(finish(loft(rowsOf([[1.09, 0.03], [1.082, 0.038], [1.058, 0.04], [1.05, 0.031]]), { round: true }), { kind: KIND.sash, colour: '#aaa59c', weights: sashW }));
  // (the hanging end: a broad strip of it, falling from the knot to below his knee)
  {
    const A = [], B2 = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12, y = 1.06 - 0.56 * u, z = 0.17 + 0.03 * u + 0.012 * Math.sin(u * 7), x0 = -0.11 - 0.015 * u, w = 0.085 + 0.012 * u;
      A.push(v3(x0 + w / 2, y, z + 0.004 * Math.sin(u * 9))); B2.push(v3(x0 - w / 2, y, z - 0.004 * Math.sin(u * 9)));
    }
    const hang = (q) => { const d = THREE.MathUtils.smoothstep(1.02 - q.y, 0, 0.45); return [['Hips', 1 - d * 0.7 + 1e-4], ['RUpLeg', d * 0.7 + 1e-4]]; };
    L.push(finish(loft([A, B2]), { kind: KIND.sash, colour: '#b4afa6', weights: hang }));
    L.push(finish(loft([A, B2], { flip: true }), { kind: KIND.sash, colour: '#8e8a82', weights: hang }));
  }
  // (the case: black, square, held in the front of the sash)
  const box = new THREE.BoxGeometry(0.075, 0.06, 0.028, 2, 2, 1); box.translate(-0.06, 1.125, 0.182);
  L.push(finish(box, { kind: KIND.metal, colour: '#18181b', weights: sashW }));
}

// (a level ring about (x, y, z))
function ring(x, y, z, rx, rz, n) { const out = []; for (let k = 0; k < n; k++) { const a = (TAU * k) / n; out.push(v3(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz)); } return out; }

// ---- the wings: two to a side, out of the band of bone over his eyes ----
// The lower pair go straight out from the sides of his face, broad, flat and swept a little back; the upper pair rise
// from above them out and up like horns. Each is a long flat blade of feather, its trailing edge torn into a fringe.
function wings(L) {
  const head = () => [['Head', 1]];
  const WINGS = [
    { from: [0.055, 1.836, 0.08], way: [0.95, 0.06, -0.3], face: [0, 0.62, 0.78], long: 0.36, wide: 0.1, lead: 0.3, teeth: 12 },
    { from: [0.045, 1.866, 0.068], way: [0.6, 0.74, -0.3], face: [-0.2, 0.2, 0.96], long: 0.31, wide: 0.075, lead: 0.3, teeth: 10 },
  ];
  let seed = 1;
  for (const [, k] of SIDES) for (const w of WINGS) {
    const root = v3(w.from[0] * k, w.from[1], w.from[2]), way = v3(w.way[0] * k, w.way[1], w.way[2]).normalize();
    const face = v3(w.face[0] * k, w.face[1], w.face[2]); face.addScaledVector(way, -face.dot(way)).normalize();
    const across = v3().crossVectors(face, way).normalize();
    // (so that "leading" is toward his front, or up)
    if (Math.abs(across.z) > 0.2 ? across.z < 0 : across.y < 0) across.negate();
    const rows = [], S = 40;
    for (let s = 0; s <= S; s++) {
      const t = s / S;
      // (broad at the root, narrowing to a point; the trailing edge cut into a fringe, the cuts longer toward the tip)
      const body = (1 - THREE.MathUtils.smoothstep(t, 0.45, 1.0)) * (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.4 + 0.4))) + 0.04 * (1 - t);
      const saw = (t * w.teeth) % 1, fringe = 1 + (0.25 + 0.5 * t) * (saw < 0.65 ? saw / 0.65 : (1 - saw) / 0.35) - 0.25;
      const lead = w.wide * w.lead * body, trail = w.wide * body * fringe, thick = 0.007 * (1 - t) + 0.0012;
      const c = root.clone().addScaledVector(way, w.long * t).addScaledVector(face, 0.03 * t * t).addScaledVector(across, -0.018 * t);
      rows.push([c.clone().addScaledVector(across, lead), c.clone().addScaledVector(face, thick), c.clone().addScaledVector(across, -trail), c.clone().addScaledVector(face, -thick)]);
    }
    const tipC = new THREE.Color('#aaa7a2'), baseC = new THREE.Color('#e9e7e2');
    L.push(finish(loft(rows, { round: true }), { kind: KIND.feather, colour: (q) => baseC.clone().lerp(tipC, clamp(q.distanceTo(root) / w.long, 0, 1) ** 1.4), weights: head, seed: seed++ }));
  }
  // the tail: out of the back of his skull, curving up and back and over, ridged
  const pts = [], rad = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18;
    pts.push([0, 1.9 - 0.3 * u + 0.12 * u * u * u, -0.14 - 0.17 * Math.sin(u * 2.2) - 0.03 * u]);
    rad.push([(0.04 * (1 - u) ** 0.9 + 0.004) * (1 + 0.12 * Math.sin(u * 60)), 0.03 * (1 - u) ** 0.9 + 0.003]);
  }
  L.push(finish(tube(pts, rad, 10, v3(1, 0, 0), 0.012), { kind: KIND.skin, colour: '#d4d2cd', weights: head }));
}

// ---- the trappings: his grin's teeth, the rope of rings across his chest, black bands at his wrists and ankles ----
function trappings(L, sdf) {
  const head = () => [['Head', 1]];
  // (teeth: a row above and a row below, square and white, round the curve of the jaw)
  for (const [y, h, z0] of [[1.7755, 0.0115, 0.111], [1.762, 0.011, 0.108]]) {
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.118, r = 0.07, g = new THREE.BoxGeometry(0.0072, h * 1.15, 0.011);
      g.rotateY(a); g.translate(Math.sin(a) * r, y, z0 - r + Math.cos(a) * r);
      L.push(finish(g, { kind: KIND.feather, colour: '#efece4', weights: head }));
    }
  }
  // (the rope of rings: across the top of his chest, lying on his skin; a larger ring at its middle, tassels hanging)
  const onSkin = (x, y) => { let z = 0.32; for (let i = 0; i < 80; i++) { const d = sdf(x, y, z); if (d < 0.0015) break; z -= Math.max(d, 0.001); } return z; };
  const chestW = () => [['Upper', 1], ['Chest', 0.3]];
  for (let i = 0; i <= 22; i++) {
    const u = i / 22, x = (u - 0.5) * 0.34;
    if (Math.abs(x) < 0.03) continue;
    const y = 1.522 + 0.05 * Math.abs(u - 0.5) ** 1.5, z = onSkin(x, y) + 0.006;
    const t = new THREE.TorusGeometry(0.0105, 0.0034, 6, 12);
    if (i % 2) t.rotateY(Math.PI / 2);
    t.translate(x, y, z);
    L.push(finish(t, { kind: KIND.metal, colour: '#1b1a1e', weights: chestW }));
  }
  { const z = onSkin(0, 1.51) + 0.008, t = new THREE.TorusGeometry(0.026, 0.0058, 8, 22); t.translate(0, 1.51, z); L.push(finish(t, { kind: KIND.metal, colour: '#1b1a1e', weights: chestW })); }
  for (const x of [-0.13, -0.075, 0.075, 0.13, 0]) {
    const y = (x === 0 ? 1.48 : 1.53 + 0.05 * (Math.abs(x) / 0.34) ** 1.5) - 0.022, z = onSkin(x, y) + 0.006, g = new THREE.CylinderGeometry(0.0035, 0.009, 0.036, 8);
    g.translate(x, y - 0.012, z);
    L.push(finish(g, { kind: KIND.metal, colour: '#17161a', weights: chestW }));
  }
  // (black bands: one at each wrist, one at each ankle)
  for (const [S, k] of SIDES) {
    const w = new THREE.TorusGeometry(0.07, 0.009, 8, 32); w.rotateY(Math.PI / 2); w.translate(0.845 * k, 1.586, -0.036);
    L.push(finish(w, { kind: KIND.metal, colour: '#141416', weights: () => [[`${S}Fore`, 1]] }));
    const an = new THREE.TorusGeometry(0.066, 0.009, 8, 32); an.rotateX(Math.PI / 2); an.translate(0.139 * k, 0.2, -0.008);
    L.push(finish(an, { kind: KIND.metal, colour: '#141416', weights: () => [[`${S}Leg`, 1]] }));
  }
}

// ---- the Sword of Extermination: his right forearm bound in grey cloth to the hand, and from the wrist the blade ----
/** Where the blade is on him, in units as he stands to be skinned: from its root at the wrist to its point. */
export const BLADE = { root: v3(-0.84, 1.615, -0.035), tip: v3(-1.62, 1.6, -0.035) };
function sword(L) {
  const fore = () => [['RFore', 1]];
  // (the binding: wound from below the elbow over the wrist, the turns of it seen)
  const rows = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14, x = lerp(-0.66, -0.9, u), r = lerp(0.09, 0.056, u) + 0.004, ring2 = [];
    for (let j = 0; j < 24; j++) { const a = (TAU * j) / 24; ring2.push(v3(x, 1.585 + Math.cos(a) * r, -0.038 + Math.sin(a) * r * 0.96)); }
    rows.push(ring2);
  }
  const wrapA = new THREE.Color('#8f8d8a'), wrapB = new THREE.Color('#6a6865');
  L.push(finish(loft(rows, { round: true }), { kind: KIND.cloth, colour: (q) => (Math.sin(q.x * 160 + Math.atan2(q.y - 1.585, q.z + 0.038)) > 0.2 ? wrapA : wrapB), weights: (q) => [['RFore', 1 - THREE.MathUtils.smoothstep(-q.x, 0.86, 0.9) + 1e-4], ['RHand', THREE.MathUtils.smoothstep(-q.x, 0.86, 0.9) + 1e-4]] }));
  // (the blade: long, straight, two-edged, a ridge down its middle, narrowing evenly to its point)
  const X0 = BLADE.root.x, X1 = BLADE.tip.x, W = 0.05, T = 0.012, S = 24, br = [], cy = 1.615, cz = -0.035;
  for (let s = 0; s <= S; s++) {
    const u = s / S, x = lerp(X0, X1, u), w = W * (u < 0.05 ? 0.6 + 0.4 * u / 0.05 : Math.pow(1 - (u - 0.05) / 0.95, 0.85)) + 1e-4, t = T * (1 - 0.7 * u) + 1e-4;
    br.push([v3(x, cy + w, cz), v3(x, cy, cz + t), v3(x, cy - w, cz), v3(x, cy, cz - t)]);
  }
  L.push(finish(loft(br.reverse(), { round: true }), { kind: KIND.blade, colour: '#cfd3d8', weights: fore, edge: (q) => clamp(Math.abs(q.y - cy) / (W * 0.9), 0, 1) }));
  const collar = new THREE.CylinderGeometry(0.03, 0.036, 0.04, 16); collar.rotateZ(Math.PI / 2); collar.translate(X0 - 0.005, cy, cz);
  L.push(finish(collar, { kind: KIND.metal, colour: '#2a292d', weights: fore }));
}

// ---- the wheel: a hub, eight spokes out from it, a ring through them, and a ball at the end of each spoke ----
// Made in metres, not units: it is not on him. It lies flat, its axle upright, and turns about it.
export const WHEEL_R = 1.12;
/** As many planes as a piece of him can be cut off by (the rest of them cut nothing): so that every piece is drawn by the one program. */
export const PIECE_PLANES = 12;
function wheelGeometry() {
  const parts = [];
  const add = (g, colour, ao = 1) => {
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (g.index) g = g.toNonIndexed();
    g.computeVertexNormals();
    const n = g.attributes.position.count, c = new THREE.Color(colour), col = new Float32Array(n * 3), info = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { col.set([c.r, c.g, c.b], i * 3); const r = Math.hypot(g.attributes.position.getX(i), g.attributes.position.getZ(i)); info.set([3, ao, r / WHEEL_R, 0], i * 4); }
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 4));
    parts.push(g);
  };
  const gold = '#f0cd6e', deep = '#c79d45';
  add(new THREE.SphereGeometry(0.15, 24, 16), gold);
  const ringG = new THREE.TorusGeometry(0.6, 0.026, 10, 96); ringG.rotateX(Math.PI / 2); add(ringG, gold);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const spoke = new THREE.CylinderGeometry(0.024, 0.03, 0.85, 10); spoke.rotateZ(-Math.PI / 2); spoke.translate(0.545, 0, 0); spoke.rotateY(a);
    add(spoke, deep);
    const ball = new THREE.SphereGeometry(0.155, 22, 14); ball.translate(0.97, 0, 0); ball.rotateY(a);
    add(ball, gold);
    // (a collar where each spoke meets its ball)
    const col = new THREE.CylinderGeometry(0.04, 0.034, 0.05, 12); col.rotateZ(-Math.PI / 2); col.translate(0.8, 0, 0); col.rotateY(a);
    add(col, deep);
  }
  return mergeGeometries(parts);
}

// ---- how he is painted ----
// The meadow's own light on him (the sun, the sky, the air between, its lamps), as on every figure here; with what is
// his: pale skin that is lit through at its edges, the crevices of him dark and cool, steel that shines and a blade
// that burns along its edge. And what is done to him: risen out of shadow (`uEmerge`: nothing of him below that height
// in the world, and ink running off him just above it); struck (`uHit`); charred (`uBurn`), rimed (`uRime`), cut
// (`uWound`, and `uHeal`, a light in the cuts as they close); the wave of light that runs down him as he adapts
// (`uAdapt`); and going (`uGone`: eaten away into dark).
// And how broken he is (`uDam`: how much of him is gone, below the front of a repair and above it; `uFront`: how high on
// him that front is): cracks, then bruising, then embers in the cracks; the places pieces are out of him (`uSites`: where,
// as he stands to be skinned, and how far across), driven in before he is skinned, so nothing is seen through; and the
// stump of his left forearm (`uArm`, what is left of it being drawn in by its bone: see `fore`).
// What part of him a piece is drawn with, by his bones (`uPartOff`: bones whose skin is not drawn on it; `uPartOnly`:
// if not nothing, the only bones whose skin is): a part torn off him whole (an arm with its shoulder, a leg, his head)
// is drawn by the one, and what is left of him by the other. Each point of his skin goes with the bone that has most
// of it; across a tear the line falls half way between, made ragged where it is drawn.
const PART_PARS = 'varying float vPartOut; uniform int uPartOff; uniform int uPartOnly;\n';
const PART_BITS = /* glsl */ `
  vPartOut = 0.0;
  #ifdef USE_SKINNING
  if (uPartOff != 0 || uPartOnly != 0) {
    float pW = skinWeight.x, pI = skinIndex.x;
    if (skinWeight.y > pW) { pW = skinWeight.y; pI = skinIndex.y; }
    if (skinWeight.z > pW) { pW = skinWeight.z; pI = skinIndex.z; }
    if (skinWeight.w > pW) { pW = skinWeight.w; pI = skinIndex.w; }
    int pBit = 1 << int(pI + 0.5);
    vPartOut = ((uPartOff & pBit) != 0 || (uPartOnly != 0 && (uPartOnly & pBit) == 0)) ? 1.0 : 0.0;
  }
  #endif
`;
/** His shadow, cast as he is drawn: what is torn off a piece of him, or erased, casts none from it. */
function depthMaterial(own) {
  const m = new THREE.MeshDepthMaterial();
  m.onBeforeCompile = (s) => {
    for (const k of ['uPartOff', 'uPartOnly', 'uErase']) s.uniforms[k] = own[k];
    s.vertexShader = PART_PARS + 'varying vec3 vEW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vEW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n' + PART_BITS);
    s.fragmentShader = 'varying float vPartOut; varying vec3 vEW; uniform vec4 uErase;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (vPartOut > 0.5) discard;\n  if (uErase.w > 0.0 && length(vEW - uErase.xyz) < uErase.w) discard;');
  };
  return m;
}
function material(air, own) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    air.share(s);
    Object.assign(s.uniforms, own);
    s.vertexShader = 'attribute vec3 aCol; attribute vec4 aInfo; varying vec3 vCol; varying vec4 vInfo; varying vec3 vWorld; varying vec3 vNw; varying vec3 vRest; varying float vDent; varying float vUp; varying float vPulled; uniform vec4 uSites[6]; uniform vec4 uPull; uniform vec4 uPullB; uniform vec4 uSquash; uniform vec4 uWring; uniform float uNow;\n' + PART_PARS + s.vertexShader
      .replace('#include <beginnormal_vertex>', /* glsl */ `#include <beginnormal_vertex>
  vec3 dentBy = vec3(0.0); vDent = 0.0;
  if (aInfo.x < 0.5) for (int i = 0; i < 6; i++) {
    float r = uSites[i].w; if (r < 0.002) continue;
    vec3 d = position - uSites[i].xyz; float l = length(d) / r * (1.0 + 0.16 * sin(position.x * 97.0 + position.y * 61.0) + 0.14 * sin(position.y * 113.0 - position.z * 83.0));
    if (l >= 1.0) continue;
    float l2 = l * l, k = 1.0 - l2 * l2;
    dentBy -= normal * r * 0.6 * k; vDent = max(vDent, k);
    objectNormal = normalize(objectNormal - d / r * 2.2 * l2);
  }`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += dentBy;')
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vNw = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz); vCol = aCol; vInfo = aInfo; vRest = position;')
      // What is done to the whole of him by a spell, in the world and not in his bones.
      //
      // Wrung by a whirlwind (`uWring`: a place on his axis, and how hard): turned about his own axis, more and more
      // the higher, and his axis itself swept round like a reed in it.
      //
      // Pressed flat by what comes down on him (`uSquash`: the place under him, and how flat): spread on the ground
      // as a thing is that is thrown down wet, not round; and, as he comes back up out of it, drawn up thin a moment
      // (the number goes below nothing then).
      //
      // Drawn out by a singularity (`uPull`: where it is, and how far gone he is; `uPullB`: how far from it what it
      // has taken goes round it, how far round, and where he stands about it). Not straight to it: nothing falls
      // straight into one. What of him is nearest goes up toward it, bends over into the plane it turns in, and is
      // wound round it, thinner the further gone: his own axis is laid along that way, and what is about his axis is
      // carried with it, turned as the way turns.
      .replace('#include <project_vertex>', PART_BITS + /* glsl */ `
  vec4 wPos = modelMatrix * vec4(transformed, 1.0);
  vUp = (wPos.y - uWring.y) / 5.8; vPulled = 0.0;
  if (uWring.w != 0.0) {
    float hh = max(wPos.y - uWring.y, 0.0), wa = uWring.w * hh * (0.55 + 0.1 * hh), wc = cos(wa), ws = sin(wa);
    vec2 wq = wPos.xz - uWring.xz, sway = vec2(cos(uNow * 5.3 + hh * 0.5), sin(uNow * 5.3 + hh * 0.5)) * abs(uWring.w) * 0.05 * hh * hh;
    wPos.xz = uWring.xz + vec2(wq.x * wc - wq.y * ws, wq.x * ws + wq.y * wc) * (1.0 - 0.04 * min(abs(wa), 6.0)) + sway;
  }
  if (uSquash.w != 0.0) {
    float sq = uSquash.w; vec2 sd = wPos.xz - uSquash.xz; float sa = atan(sd.y, sd.x);
    float splat = 1.0 + max(sq, 0.0) * (0.8 + 0.42 * sin(sa * 3.0 + 1.3) + 0.24 * sin(sa * 7.0 + 4.1));
    wPos.y = uSquash.y + (wPos.y - uSquash.y) * (1.0 - sq);
    wPos.xz = uSquash.xz + sd * (sq > 0.0 ? splat : 1.0 + 0.6 * sq);
  }
  if (uPull.w > 0.001) {
    // (where on his axis this is, and how far gone that place is: all that is about it goes with it)
    vec3 ax = vec3(uWring.x, wPos.y, uWring.z), off = wPos.xyz - ax;
    float far0 = length(uPull.xyz - uWring.xyz), pq = clamp((far0 - length(ax - uPull.xyz)) / 6.0, 0.0, 1.0);
    float ps = min(0.95, uPull.w * (0.04 + 0.98 * pq * pq));
    float turn = uPullB.y * ps * ps * (1.0 + 0.8 * ps), phi = uPullB.z + turn, rho = mix(uPullB.w, uPullB.x, ps * (2.0 - ps));
    vec3 to = uPull.xyz + vec3(cos(phi) * rho, (ax.y - uPull.y) * pow(1.0 - ps, 1.35), sin(phi) * rho);
    float tc = cos(turn), ts = sin(turn), thin = 1.0 - 0.72 * ps;
    wPos.xyz = to + vec3(off.x * tc - off.z * ts, 0.0, off.x * ts + off.z * tc) * thin;
    vPulled = ps;
  }
  vec4 mvPosition = viewMatrix * wPos;
  gl_Position = projectionMatrix * mvPosition;
  vWorld = wPos.xyz;`);
    s.fragmentShader = AIR + /* glsl */ `
      uniform vec3 uEmerge; uniform float uHit; uniform float uBurn; uniform float uRime; uniform float uMoss; uniform float uPale; uniform vec4 uTears[8]; uniform vec4 uTearW[8]; uniform vec3 uPullCol; varying float vUp; varying float vPulled; uniform float uWound; uniform float uHeal; uniform vec2 uAdapt; uniform float uGone; uniform float uGlow; uniform vec3 uGlowCol; uniform float uInk; uniform float uLoyal; uniform vec2 uDam; uniform float uFront; uniform float uPulse; uniform float uArm;
      varying float vPartOut; uniform vec4 uErase; uniform float uEraseK;
      uniform float uCap; uniform vec4 uSeamP; uniform float uSeamK; uniform vec4 uHoleA; uniform vec4 uHoleW; uniform vec4 uCutP[8]; uniform vec4 uCutC[8]; uniform vec2 uCutK[8]; uniform vec4 uStainC[10]; uniform vec4 uStainK[10];
      // (what he is made of under his skin: shadow, black, stirring, a little violet deep in it)
      vec3 shadowIn(vec3 p) { float a = aNoise3(p * 9.0 + vec3(0.0, uNow * 0.35, 0.0)), b = aNoise3(p * 23.0 - vec3(uNow * 0.5, 0.0, 0.0)); return vec3(0.006, 0.005, 0.01) + vec3(0.05, 0.035, 0.09) * pow(a * b, 2.2) * 3.0; }
      varying float vDent; varying vec3 vCol; varying vec4 vInfo; varying vec3 vWorld; varying vec3 vNw; varying vec3 vRest;
      ` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = directionalLights[0].direction;')
      .replace('#include <opaque_fragment>', /* glsl */ `
  float kind = vInfo.x, ao = vInfo.y, hgt = vInfo.z, extra = vInfo.w;
  // (a hole through him, where a Hollow Purple went: along uHoleW from uHoleA, uHoleA.w across, as he stood)
  float holeD = 9.0;
  if (uHoleA.w > 0.001) {
    holeD = length(cross(vRest - uHoleA.xyz, uHoleW.xyz)) + (aNoise3(vRest * 31.0) - 0.5) * 0.02;
    if (holeD < uHoleA.w) discard;
  }
  // (a part of him torn off whole, by its bones (vPartOut: 1 where what is here is not drawn on this piece of him): the
  // edge of the tear ragged, and raw just inside it)
  float partEdge = 0.0;
  if (vPartOut > 0.001) {
    float pth = 0.5 + (aNoise3(vRest * 21.0) - 0.5) * 0.7;
    if (vPartOut > pth) discard;
    partEdge = smoothstep(pth - 0.3, pth, vPartOut);
  }
  // (erased: what of him is inside the ball the two made one were (uErase, the world) is not there at all; its edge
  // ragged, and lit violet as he comes back out of it)
  float eraseEdge = 0.0;
  if (uErase.w > 0.0) {
    float ed = length(vWorld - uErase.xyz) - uErase.w + (aNoise3(vWorld * 2.3) - 0.5) * 0.35;
    if (ed < 0.0) discard;
    eraseEdge = 1.0 - smoothstep(0.0, 0.14, ed);
  }
  // (torn: rents and holes right through him, where the Shrine's cuts land as he walks through it. Each is laid on him
  // as he stood (uTears: where, and how wide it is now; uTearW: which way it runs, and how much longer than wide), its
  // edge ragged; it is there in an instant and closed again in half a second. What is seen through one is the inside of
  // him, dark; its lip is raw.)
  float tearLip = 0.0;
  for (int i = 0; i < 8; i++) {
    float tr = uTears[i].w; if (tr < 0.002) continue;
    vec3 td = vRest - uTears[i].xyz; float ta = dot(td, uTearW[i].xyz);
    float tl = length(vec2(ta / uTearW[i].w, length(td - uTearW[i].xyz * ta))) / tr + (aNoise3(vRest * 64.0 + float(i) * 3.1) - 0.5) * 0.55;
    if (tl < 1.0) discard;
    tearLip = max(tearLip, 1.0 - smoothstep(1.0, 1.0 + 0.012 / tr, tl));
  }
  // (risen out of shadow: nothing of him under the shadow's face, and what has just come up through it still dripping)
  if (vWorld.y < uEmerge.x) discard;
  float n1 = aNoise3(vRest * 26.0), n2 = aNoise3(vRest * 61.0 + 7.0), n3 = aNoise3(vRest * 9.0 - 3.0);
  // (going: eaten away from the feet and the edges, into dark)
  float gone = uGone * 1.25 - (n3 * 0.55 + n1 * 0.25 + (1.0 - hgt) * 0.35);
  if (gone > 0.0) discard;
  vec3 N = normalize(vNw); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld), L = uSun, H = normalize(L + V);
  float shade = outgoingLight.g, nl = dot(N, L), fres = pow(1.0 - abs(dot(N, V)), 3.0), sky = N.y * 0.5 + 0.5;
  vec3 a = vCol, c;
  // (the open sky's light, as on everything here, but not so blue on a thing this pale; and the meadow's, warm, from under him)
  vec3 amb = mix(uSkyCol, vec3(dot(uSkyCol, vec3(0.3333))) * 1.05, 0.55) * (0.5 + 0.5 * sky) + vec3(0.34, 0.31, 0.22) * (1.0 - sky) * 0.55;
  #define LIT(al, sn) ((al) * (uSunCol * (sn) + amb))
  if (kind < 0.5 || (kind > 1.5 && kind < 2.5)) {
    // skin and feather: pale, the light wrapping round its edges as through something thick and alive
    float wrap = smoothstep(-0.32, 0.75, nl) * shade, through = smoothstep(-0.2, 0.25, nl) * (1.0 - smoothstep(0.25, 0.75, nl));
    a *= 0.93 + 0.09 * n2;
    c = LIT(a, wrap);
    c += a * vec3(0.55, 0.22, 0.16) * through * 0.35 * shade;
    // (a thin, waxy shine where the sun catches him)
    c += uSunCol * pow(max(dot(N, H), 0.0), 26.0) * 0.12 * shade;
    if (kind > 1.5) c += a * uSunCol * max(-nl, 0.0) * 0.28;
  } else if (kind < 1.5 || kind > 4.5) {
    // cloth: dull, and darker in its folds
    float wrap = smoothstep(-0.2, 0.8, nl) * shade;
    c = LIT(a * (0.9 + 0.12 * n1), wrap);
  } else {
    // iron and gold, and the blade: steel that shines, the sky in it, and the blade's edge alight
    float spec = pow(max(dot(N, H), 0.0), kind > 3.5 ? 70.0 : 34.0);
    c = LIT(a * 0.6, smoothstep(0.0, 0.8, nl) * shade);
    c += a * uSunCol * spec * (kind > 3.5 ? 1.4 : 0.9) * shade;
    c += mix(amb * 1.2, vec3(0.32, 0.4, 0.22), 1.0 - sky) * (0.25 + fres) * (kind > 3.5 ? 0.9 : 0.7) * a;
    if (kind > 3.5) {
      float run = 0.6 + 0.4 * sin(vRest.x * 18.0 + uNow * 5.0);
      c += uGlowCol * (pow(extra, 6.0) * 1.6 + 0.04) * run * uGlow;
    }
  }
  // (the crevices of him: dark, and cool)
  c *= mix(vec3(0.34, 0.36, 0.46), vec3(1.0), ao);
  // (a light along his edges, as a painter turns a round thing)
  c += a * uSunCol * fres * 0.32 * shade + vec3(0.5, 0.53, 0.58) * fres * 0.18;
  c += a * lamps(vWorld) * (0.35 + 0.65 * max(dot(N, normalize(uLamp[1].xyz - vWorld)), 0.0));
  // what has been done to him
  float skin = step(kind, 0.5) + step(1.5, kind) * step(kind, 2.5);
  // charred: black, cracked, a glow in the cracks while it is fresh
  float burn = smoothstep(uBurn * 1.25 - 0.2, uBurn * 1.25, n3 * 0.7 + n1 * 0.3) * step(0.01, uBurn);
  burn = (1.0 - burn) * step(0.01, uBurn);
  c = mix(c, vec3(0.045, 0.035, 0.03) + vec3(1.4, 0.45, 0.08) * pow(max(n2 - 0.55, 0.0) * 2.2, 2.0) * min(uBurn * 1.6, 1.0), burn * 0.92);
  // rimed: a crust of white frost, glinting
  float rime = (1.0 - smoothstep(uRime * 1.2 - 0.25, uRime * 1.2, n1 * 0.6 + n2 * 0.4 + (1.0 - sky) * 0.3)) * step(0.01, uRime);
  c = mix(c, vec3(0.82, 0.92, 1.0) * (0.75 + 0.5 * sky) + vec3(1.0) * pow(n2, 18.0) * 3.0, rime * 0.85);
  // overgrown: it comes up him from his feet, a ragged front of it; behind the front moss in two greens, small bright
  // leaves, and flowers in it here and there; the front itself the dark of wet earth
  if (uMoss > 0.01) {
    float front = uMoss * 1.45 - 0.2, at = vUp + (n2 - 0.5) * 0.42 + (n3 - 0.5) * 0.3 - sky * 0.1;
    float moss = 1.0 - smoothstep(front - 0.08, front, at), lip = moss * smoothstep(front - 0.2, front - 0.04, at);
    float fine = aNoise3(vRest * 150.0 + 7.0), bloom = aNoise3(vRest * 58.0 - 13.0);
    vec3 green = mix(vec3(0.05, 0.16, 0.04), vec3(0.2, 0.46, 0.09), smoothstep(0.3, 0.75, n1 * 0.6 + fine * 0.4));
    green += vec3(0.22, 0.42, 0.06) * smoothstep(0.66, 0.82, fine) * (0.5 + 0.5 * sky);
    vec3 petal = bloom > 0.5 ? vec3(1.0, 0.86, 0.35) : (n1 > 0.5 ? vec3(1.0, 0.55, 0.75) : vec3(0.95, 0.95, 1.0));
    green = mix(green, petal, smoothstep(0.83, 0.87, aNoise3(vRest * 24.0 + 3.0)) * smoothstep(0.35, 0.6, fine));
    green = mix(green, vec3(0.1, 0.07, 0.04), lip * 0.8);
    c = mix(c, green, moss * 0.93);
  }
  // drawn out toward a singularity: what of him is far gone is dark, as what falls into one is, and lit along its
  // edges and in threads along it with the light that is round the hole
  if (vPulled > 0.002) {
    float gone = smoothstep(0.05, 0.75, vPulled), edge = pow(1.0 - abs(dot(normalize(vNw), normalize(cameraPosition - vWorld))), 2.2);
    float thread = smoothstep(0.55, 0.9, aNoise3(vec3(vRest.x * 26.0, vRest.y * 2.2, vRest.z * 26.0)));
    c = mix(c, c * (1.0 - 0.8 * gone) + uPullCol * (edge * 1.5 + thread * 0.9 * gone) * gone, gone);
    c += uPullCol * pow(vPulled, 3.0) * 1.6;
  }
  // cut: dark seams across him, and as the front of a repair closes them, light in them
  float seam = abs(aNoise3(vRest * vec3(4.0, 13.0, 4.0) + 11.0) + (n1 - 0.5) * 0.28 - 0.5);
  float cut = (1.0 - smoothstep(0.0, 0.03, seam)) * smoothstep(0.35, 0.6, n3) * min(uWound * 1.5, 1.0) * skin;
  c = mix(c, vec3(0.12, 0.02, 0.03), cut * 0.9);
  c += vec3(2.4, 2.0, 1.2) * cut * uHeal * exp(-pow((hgt - uFront) / 0.09, 2.0));
  // cuts across him, each along a plane of him as he stood and only so far from where it went in (uCutC.w): open, the
  // flesh dark red in them; closing, a thread of gold light, and then nothing (mahoraga.js, \`wounds\`)
  for (int i = 0; i < 8; i++) {
    float r = uCutC[i].w; if (r < 0.001) continue;
    float near = 1.0 - smoothstep(r * 0.6, r, length(vRest - uCutC[i].xyz));
    if (near <= 0.0) continue;
    float op = uCutK[i].x, lit = uCutK[i].y;
    float d = abs(dot(vRest, uCutP[i].xyz) + uCutP[i].w + (n2 - 0.5) * 0.006);
    float w = 0.0025 + 0.012 * op;
    float line = (1.0 - smoothstep(w * 0.5, w, d)) * near, rim = (1.0 - smoothstep(w, w * 3.0 + 0.004, d)) * near;
    c = mix(c, c * vec3(0.35, 0.34, 0.4), rim * op * 0.7);
    c = mix(c, shadowIn(vRest), line * min(1.0, op * 2.0));
    c += vec3(2.2, 1.6, 0.8) * max(line, rim * 0.5) * lit;
  }
  // And what each thing that has struck him left where it struck (mahoraga.js, \`stains\`): each its own, so that he
  // is read as what has been done to him. Where (as he stood) and how wide (uStainC); which, how much of it is left, a
  // number of its own, and how fresh (uStainK). A blow: a bruise, livid, darker at its middle, the skin split about
  // it. A blast, Red: a burn burst outward, black, embers in its cracks and a ring of them at its edge. Hollow
  // Purple: a pit of nothing, its lip alight violet. Zoltraak: holes bored close together, white-hot at their rims.
  // Blue: crushed, the bruise drawn round in a spiral, blue-black. The sky broken on him: cracks as in glass, every
  // colour in them. Wind: scoured pale in streaks. Fire: charred there. Frost: a crust of it there. The black
  // cuts: thin black lines, a fringe of colour along them.
  if (kind < 2.5) for (int i = 0; i < 10; i++) {
    float r = uStainC[i].w; if (r < 0.001) continue;
    vec3 q = vRest - uStainC[i].xyz; float dq = length(q) / r;
    if (dq > 1.35) continue;
    float st = uStainK[i].x, k = uStainK[i].y, sd = uStainK[i].z, fresh = uStainK[i].w;
    float ng = aNoise3(vRest * 9.0 + sd * 17.0), nf = aNoise3(vRest * 34.0 + sd * 5.0), edge = dq + (ng - 0.5) * 0.5;
    float in1 = (1.0 - smoothstep(0.55, 1.0, edge)) * k, core = (1.0 - smoothstep(0.1, 0.5, edge)) * k;
    float crack = (1.0 - smoothstep(0.0, 0.035, abs(aNoise3(vRest * 15.0 + sd * 3.0) - 0.5))) * (1.0 - smoothstep(0.7, 1.25, edge)) * k;
    if (st > 10.5) {
      c = mix(c, c * vec3(0.5, 0.36, 0.42), in1 * 0.7); c = mix(c, vec3(0.5, 0.46, 0.4) * (0.7 + 0.5 * nf), in1 * smoothstep(0.35, 0.7, ng) * 0.8);
      c = mix(c, vec3(0.1, 0.06, 0.05), smoothstep(0.82, 0.95, aNoise3(vRest * vec3(8.0, 55.0, 8.0) + sd * 6.0)) * in1 * 0.8);
    } else if (st < 1.5) {
      c = mix(c, c * vec3(0.44, 0.25, 0.42), in1 * 0.85); c = mix(c, c * vec3(0.3, 0.14, 0.26), core * 0.7); c = mix(c, vec3(0.06, 0.015, 0.03), crack * 0.6);
    } else if (st < 2.5) {
      c = mix(c, vec3(0.05, 0.035, 0.03), in1 * 0.92);
      c += vec3(2.2, 0.7, 0.12) * crack * (0.22 + fresh) + vec3(1.8, 0.5, 0.1) * (1.0 - smoothstep(0.0, 0.12, abs(edge - 0.8))) * fresh * k;
    } else if (st < 3.5) {
      c = mix(c, vec3(0.012, 0.006, 0.02), (1.0 - smoothstep(0.7, 0.85, edge)) * k);
      c += vec3(1.5, 0.45, 2.6) * (1.0 - smoothstep(0.0, 0.14, abs(edge - 0.86))) * k * (0.45 + 0.8 * fresh) * (0.7 + 0.3 * sin(uNow * 6.0 + sd * 20.0));
    } else if (st < 4.5) {
      float nd = aNoise3(vRest * 46.0 + sd * 11.0), dots = smoothstep(0.62, 0.7, nd) * in1;
      c = mix(c, vec3(0.03, 0.02, 0.05), dots); c += vec3(1.9, 1.3, 2.6) * max(smoothstep(0.5, 0.62, nd) * in1 - dots, 0.0) * (0.3 + fresh);
    } else if (st < 5.5) {
      float sp = 0.5 + 0.5 * sin(atan(q.y, q.x) * 3.0 + dq * 9.0 + sd * 6.0);
      c = mix(c, c * vec3(0.16, 0.24, 0.6) + vec3(0.0, 0.01, 0.05), in1 * (0.55 + 0.45 * sp)); c = mix(c, vec3(0.02, 0.03, 0.1), in1 * smoothstep(0.75, 0.95, sp) * 0.8); c += vec3(0.2, 0.5, 1.6) * crack * (0.15 + fresh) * 0.7;
    } else if (st < 6.5) {
      float ln = max(1.0 - smoothstep(0.0, 0.032, abs(aNoise3(vRest * 9.0 + sd * 7.0) - 0.5)), (1.0 - smoothstep(0.0, 0.02, abs(aNoise3(vRest * 19.0 + sd * 2.0) - 0.5))) * 0.8) * (1.0 - smoothstep(0.8, 1.25, edge)) * k;
      vec3 pr = 0.6 + 0.4 * cos(6.2832 * (ng * 2.0 + vec3(0.0, 0.33, 0.67)));
      c = mix(c, c * vec3(0.8, 0.84, 0.95), in1 * 0.5); c = mix(c, pr * 1.5, ln * 0.92); c += pr * ln * (0.25 + fresh) * 0.8;
    } else if (st < 7.5) {
      float ln = smoothstep(0.55, 0.9, aNoise3(vRest * vec3(60.0, 5.0, 5.0) + sd * 9.0)) * in1;
      c = mix(c, c * vec3(0.92, 0.6, 0.58), in1 * 0.6); c = mix(c, c * 1.5 + vec3(0.2, 0.17, 0.15), ln * 0.85); c = mix(c, vec3(0.3, 0.07, 0.07), smoothstep(0.8, 0.95, aNoise3(vRest * vec3(70.0, 6.0, 6.0) + sd * 4.0)) * in1 * 0.7);
    } else if (st < 8.5) {
      c = mix(c, vec3(0.045, 0.035, 0.03), in1 * 0.9); c += vec3(1.6, 0.5, 0.08) * pow(max(nf - 0.5, 0.0) * 2.4, 2.0) * in1 * (0.35 + fresh);
    } else if (st < 9.5) {
      c = mix(c, vec3(0.82, 0.92, 1.0) * (0.8 + 0.4 * ng) + vec3(1.0) * pow(nf, 14.0) * 2.5, in1 * 0.88);
    } else {
      float nb = abs(aNoise3(vRest * vec3(5.0, 26.0, 5.0) + sd * 13.0) - 0.5), ln = (1.0 - smoothstep(0.0, 0.012, nb)) * in1;
      c = mix(c, vec3(0.0), ln); c += (0.5 + 0.5 * cos(6.2832 * (ng * 3.0 + vec3(0.0, 0.33, 0.67)))) * max((1.0 - smoothstep(0.012, 0.05, nb)) * in1 - ln, 0.0) * (0.25 + fresh);
    }
  }
  // broken: cracks, wider the more of him is gone, and bruised about them; then embers in the deepest. Behind the front
  // of a repair he is as he will be when it is done
  float dm = mix(uDam.x, uDam.y, smoothstep(uFront - 0.03, uFront + 0.03, hgt + (n1 - 0.5) * 0.04));
  if (dm > 0.01 || vDent > 0.01 || uArm > 0.01) {
    float lv = smoothstep(0.12, 0.9, dm);
    // (read askew, or the lines run square to him; and thinned along their length, so that they run out and do not close)
    vec3 ask = vec3(0.8 * vRest.x + 0.6 * vRest.y, 0.64 * vRest.y - 0.48 * vRest.x + 0.6 * vRest.z, 0.8 * vRest.z + 0.36 * vRest.x - 0.48 * vRest.y);
    float an = aNoise3(ask * vec3(9.0, 6.0, 9.0)), thin = smoothstep(0.2, 0.6, n1 * 0.5 + n3 * 0.5) + 0.05;
    float wander = abs(an + (n1 - 0.5) * 0.3 + (n2 - 0.5) * 0.12 - 0.5) / thin, fine = abs(n1 + (n2 - 0.5) * 0.35 - 0.5) / thin;
    float where = smoothstep(0.62 - 0.7 * lv, 0.8 - 0.7 * lv, aNoise3(vRest * 3.1 + 5.0));
    float crack = (1.0 - smoothstep(0.25, 1.0, wander / (0.02 + 0.06 * lv))) * where;
    crack = max(crack, (1.0 - smoothstep(0.25, 1.0, fine / (0.015 + 0.045 * lv))) * where * smoothstep(0.35, 0.8, dm) * 0.8);
    crack *= smoothstep(0.1, 0.2, dm) * skin;
    float bruise = smoothstep(0.3, 0.85, dm) * smoothstep(0.35, 0.7, n3 * 0.6 + n1 * 0.4) * (kind > 2.5 && kind < 4.5 ? 0.0 : 1.0);
    c = mix(c, c * vec3(0.36, 0.33, 0.37), bruise * 0.8);
    // (what is under his skin, where a piece is out of him or his arm is off)
    float stump = uArm * smoothstep(0.5, 0.57, vRest.x + (n1 - 0.5) * 0.05) * step(kind, 0.5);
    float raw = max(smoothstep(0.1, 0.4, vDent + (n2 - 0.5) * 0.25), stump);
    vec3 under = shadowIn(vRest);
    c = mix(c, under, raw * 0.96);
    c = mix(c, vec3(0.05, 0.012, 0.018), crack * 0.93 * (1.0 - raw));
    float ember = smoothstep(0.75, 0.95, dm) * crack * (1.0 - smoothstep(0.0, 0.45, wander / (0.02 + 0.06 * lv))) * smoothstep(0.45, 0.8, n3) * 0.5;
    c += vec3(1.5, 0.34, 0.1) * ember + vec3(1.9, 1.5, 0.8) * (crack + raw * 0.35) * uPulse;
    // (the light a closing thing closes in)
    float by = exp(-pow((hgt - uFront) / 0.06, 2.0)) * max(crack, raw);
    c += vec3(2.6, 2.1, 1.2) * by;
  }
  // the wave of adaptation: a band of pale gold running down him, his edges lit as it passes
  float band = exp(-pow((hgt - uAdapt.x) / 0.035, 2.0)) * uAdapt.y;
  c += vec3(2.2, 1.9, 1.3) * band * (0.45 + 0.9 * fres) + vec3(0.9, 0.85, 0.7) * fres * uAdapt.y * 0.25;
  // a ward of shadow on him as he comes up: ink, glossy, draining downward off him
  float drip = smoothstep(uEmerge.x + uEmerge.y * (0.6 + 0.6 * n3), uEmerge.x, vWorld.y);
  float ink = max(max(drip, uInk * smoothstep(1.0 - uInk * 1.2, 1.0 - uInk * 1.2 + 0.15, 1.0 - hgt + n1 * 0.12)), 0.0);
  c = mix(c, vec3(0.012, 0.012, 0.018) + uSkyCol * pow(fres, 1.5) * 0.35 + vec3(0.6) * pow(max(dot(N, H), 0.0), 40.0) * 0.4, clamp(ink, 0.0, 1.0));
  // going: the edge of what is left smoulders with dark violet
  c += vec3(0.5, 0.25, 0.9) * smoothstep(-0.08, 0.0, gone) * step(0.001, uGone) * 2.0;
  // tamed: thin gold in the seams of his muscle
  c += vec3(1.6, 1.15, 0.45) * uLoyal * (1.0 - ao) * 0.6 * skin;
  // struck
  c = mix(c, vec3(1.0, 0.97, 0.9), uHit * 0.7);
  // the hole: its edge raw and dark red, lit gold as it closes; and the inside of him, through it, red and wet
  if (uHoleA.w > 0.001) {
    float edge = 1.0 - smoothstep(uHoleA.w, uHoleA.w + 0.035, holeD);
    vec3 raw2 = shadowIn(vRest);
    if (!gl_FrontFacing && kind < 0.5) c = raw2 * (0.5 + 0.5 * shade);
    c = mix(c, raw2, edge * 0.9);
    c += vec3(2.4, 1.6, 0.7) * edge * uHoleW.w;
  }
  if (partEdge > 0.0) c = mix(c, shadowIn(vRest), partEdge * 0.92);
  if (uErase.w > 0.0) {
    if (!gl_FrontFacing && kind < 0.5) c = shadowIn(vRest) * (0.5 + 0.5 * shade);
    c = mix(c, vec3(0.02, 0.006, 0.035), eraseEdge * 0.7);
    c += vec3(0.95, 0.42, 1.7) * eraseEdge * uEraseK * (gl_FrontFacing ? 1.0 : 0.25);
  }
  // a half of him, cut through: what is seen through the cut is the inside of him, red and wet; and as the halves are
  // put back, light in the seam
  if (uCap > 0.5) {
    if (!gl_FrontFacing && kind < 0.5) {
      c = shadowIn(vRest);
    }
    float sd = abs(dot(vWorld, uSeamP.xyz) + uSeamP.w);
    c += vec3(2.6, 1.9, 1.0) * (1.0 - smoothstep(0.0, 0.05 + 0.25 * uSeamK, sd)) * uSeamK * 1.6;
  }
  vec3 lit = air(c, vWorld);
  // Walking through the Shrine he is drawn, not lit: bone white in three flat tones (by a light of his own, from over
  // whoever looks: what light is left in that place would leave him a shape and no more), and inked. The ink: his
  // outline, where he turns away from the eye; every crease of him, where his surface turns sharply (his brow, his
  // jaw and teeth, the wings of his head, his ribs, his fingers); what is painted dark on him; and his cuts, in red.
  if (uPale > 0.0) {
    vec3 pn = normalize(vNw); vec3 pv = normalize(cameraPosition - vWorld); if (dot(pn, pv) < 0.0) pn = -pn;
    float nl = dot(pn, normalize(pv * 0.5 + vec3(0.28, 0.8, 0.12)));
    float tone = 0.36 + 0.36 * smoothstep(0.02, 0.1, nl) + 0.3 * smoothstep(0.5, 0.6, nl);
    float outline = smoothstep(0.7, 0.84, 1.0 - dot(pn, pv));
    float crease = smoothstep(0.3, 0.75, length(fwidth(pn)) * 5.0);
    float painted = smoothstep(0.3, 0.12, dot(vCol, vec3(0.3, 0.59, 0.11)));
    float ink = clamp(max(max(outline, crease * 0.92), painted * 0.9), 0.0, 1.0);
    // (the Shrine's own cold is laid over all that stands in it: he is drawn the warmer for it, so that he comes out bone and not blue)
    vec3 bone = mix(vec3(1.0, 0.7, 0.68), vec3(1.5, 1.0, 0.88), smoothstep(0.4, 0.75, tone)) * tone * 1.3;   // (no brighter: past this the Shrine's page turns what is light to its cold blue)
    vec3 pale = mix(bone, vec3(0.03, 0.0, 0.01), ink);
    pale = mix(pale, vec3(1.5, 0.05, 0.04), cut * 0.9);
    lit = mix(lit, pale, uPale);
  }
  lit = mix(lit, vec3(1.25, 0.03, 0.03), tearLip);
  if (!gl_FrontFacing && uPale > 0.0) lit = mix(lit, vec3(0.2, 0.0, 0.012), uPale * 0.92);
  // (0.75: a figure's mark in the picture's alpha, as Lize's body has: page.js inkWho)
  gl_FragColor = vec4(lit, 0.75);`);
  };
  m.customProgramCacheKey = () => 'mahoraga';
  return m;
}

// (his nails are black: the tips of his fingers, and of his toes)
const SKIN = new THREE.Color('#dfddd8'), SKIN2 = new THREE.Color('#bdbcb8'), NAIL = new THREE.Color('#161517');
const TIPS = [];
for (const [s2, z] of [[1, 0.006], [1.06, -0.018], [1, -0.042], [0.82, -0.064]]) TIPS.push([1.012 + 0.07 * s2, 1.5, z]);
TIPS.push([1.03, 1.526, 0.04]);
const TOES = Array.from({ length: 5 }, (_, i) => [0.103 + 0.021 * i, 0.034, 0.188 - 0.013 * i + 0.02]);
function nail(q) {
  const x = Math.abs(q.x);
  for (const t of TIPS) if (Math.hypot(x - t[0], q.y - t[1], q.z - t[2]) < 0.016 && x > t[0] - 0.012) return true;
  for (const t of TOES) if (Math.hypot(x - t[0], q.y - t[1], q.z - t[2]) < 0.014 && q.y > 0.028) return true;
  return false;
}

/**
 * His shape, worked out: every point of him and what it is, as plain arrays, so that it can be done away from the page
 * (mahoraga-worker.js) while the meadow is played in; it takes a second or two.
 */
export function buildGeometry() {
  const t0 = performance.now();
  const { geo: skinGeo, ao, sdf } = sculpt();
  const sculpted = performance.now() - t0;
  const parts = [];
  // (his skin follows his bones by nearness; his head and neck are kept from his arms, his shins from his hips)
  parts.push(finish(skinGeo, {
    kind: KIND.skin, ao,
    colour: (q) => (nail(q) ? NAIL : SKIN.clone().lerp(SKIN2, THREE.MathUtils.smoothstep(Math.abs(q.x), 0.7, 1.0) * 0.4)),
    weights: (q) => {
      if (q.y > 1.68 && Math.abs(q.x) < 0.14) return nearest(q, ['Neck', 'Head']);
      if (q.y < 0.5) return nearest(q, q.x >= 0 ? ['LLeg', 'LFoot', 'LToe'] : ['RLeg', 'RFoot', 'RToe']);
      return nearest(q, ['Hips', 'Spine', 'Chest', 'Upper', 'Neck', 'Head', 'LClav', 'RClav', 'LArm', 'RArm', 'LFore', 'RFore', 'LHand', 'RHand']);
    },
  }));
  trousers(parts); wings(parts); trappings(parts, sdf); sword(parts);
  const geo = mergeGeometries(parts), wg = wheelGeometry();
  const pick = (g, names) => Object.fromEntries(names.map((n) => [n, g.attributes[n].array]));
  return {
    skin: { ...pick(geo, ['position', 'normal', 'aCol', 'aInfo', 'skinIndex', 'skinWeight']), index: geo.index.array },
    wheel: pick(wg, ['position', 'normal', 'aCol', 'aInfo']),
    sculpted, ms: performance.now() - t0,
  };
}
/** Every array in what buildGeometry made, to be handed over and not copied. */
export const handed = (d) => [...Object.values(d.skin), ...Object.values(d.wheel)].map((a) => a.buffer);

/** Where pieces can be broken out of him, as he stands to be skinned (units): clear of the rope on his chest, of his face and of his sash. */
const SITES = [
  { at: [0.24, 1.29, 0.05], r: 0.105, bone: 'Spine' }, { at: [-0.2, 1.37, 0.1], r: 0.1, bone: 'Chest' }, { at: [0.31, 1.69, 0.02], r: 0.1, bone: 'LArm' },
  { at: [-0.45, 1.64, 0.07], r: 0.085, bone: 'RArm' }, { at: [-0.1, 1.48, -0.18], r: 0.11, bone: 'Upper' }, { at: [0.07, 1.23, 0.15], r: 0.075, bone: 'Spine' },
];

/** He is stood up from his shape (buildGeometry's, made here if it is not given). */
export function createBody({ air, data = buildGeometry() }) {
  const sculpted = data.ms;
  void sculpted;
  const geo = new THREE.BufferGeometry();
  for (const [n, size] of [['position', 3], ['normal', 3], ['aCol', 3], ['aInfo', 4], ['skinIndex', 4], ['skinWeight', 4]]) geo.setAttribute(n, new THREE.BufferAttribute(data.skin[n], size));
  geo.setIndex(new THREE.BufferAttribute(data.skin.index, 1));
  geo.computeBoundingSphere();
  const wgeo = new THREE.BufferGeometry();
  for (const [n, size] of [['position', 3], ['normal', 3], ['aCol', 3], ['aInfo', 4]]) wgeo.setAttribute(n, new THREE.BufferAttribute(data.wheel[n], size));

  const own = {
    uPull: { value: new THREE.Vector4(0, 0, 0, 0) }, uPullB: { value: new THREE.Vector4(2, 5, 0, 4) }, uPullCol: { value: new THREE.Vector3(0.7, 0.4, 1.5) }, uSquash: { value: new THREE.Vector4(0, 0, 0, 0) }, uWring: { value: new THREE.Vector4(0, 0, 0, 0) }, uMoss: { value: 0 }, uPale: { value: 0 }, uTears: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uTearW: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 1, 0, 2)) },
    uEmerge: { value: new THREE.Vector3(-1e4, 0.6, 0) }, uHit: { value: 0 }, uBurn: { value: 0 }, uRime: { value: 0 }, uWound: { value: 0 }, uHeal: { value: 0 },
    uAdapt: { value: new THREE.Vector2(0, 0) }, uGone: { value: 0 }, uGlow: { value: 0.3 }, uGlowCol: { value: new THREE.Color(1.0, 0.86, 0.55) }, uInk: { value: 0 }, uLoyal: { value: 0 },
    uDam: { value: new THREE.Vector2() }, uFront: { value: 2 }, uPulse: { value: 0 }, uArm: { value: 0 }, uSites: { value: SITES.map(() => new THREE.Vector4()) },
    uHoleA: { value: new THREE.Vector4(0, 0, 0, 0) }, uHoleW: { value: new THREE.Vector4(0, 0, 1, 0) },
    // (what part of him is drawn (the whole of him, here: a piece has its own); and the ball he is erased within)
    uPartOff: { value: 0 }, uPartOnly: { value: 0 }, uErase: { value: new THREE.Vector4(0, 0, 0, 0) }, uEraseK: { value: 0 },
    uStainC: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uStainK: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) },
    uCutP: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uCutC: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uCutK: { value: Array.from({ length: 8 }, () => new THREE.Vector2()) },
  };
  // (each place a piece can be broken out of him, laid on his skin: the nearest point of it)
  const sites = SITES.map((s, n) => {
    const at = v3(...s.at), p = data.skin.position, info = data.skin.aInfo, best = v3();
    let bd = Infinity;
    for (let i = 0; i < info.length / 4; i++) { if (info[i * 4] > 0.5) continue; const d = (p[i * 3] - at.x) ** 2 + (p[i * 3 + 1] - at.y) ** 2 + (p[i * 3 + 2] - at.z) ** 2; if (d < bd) { bd = d; best.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); } }
    own.uSites.value[n].set(best.x, best.y, best.z, 0);
    return { at: best, r: s.r, bone: s.bone, high: best.y / 2 };
  });
  const mat = material(air, own);

  // ---- the skeleton ----
  const bones = ORDER.map((name) => { const b = new THREE.Bone(); b.name = name; return b; });
  ORDER.forEach((name, i) => { const p = PARENT[name]; if (p) { bones[INDEX[p]].add(bones[i]); bones[i].position.copy(REST[name]).sub(REST[p]); } else bones[i].position.copy(REST[name]); });
  const B = Object.fromEntries(ORDER.map((n, i) => [n, bones[i]]));
  const rig = new THREE.Group(); rig.add(bones[0]);
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.customDepthMaterial = depthMaterial(own);
  rig.add(mesh);
  rig.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  const root = new THREE.Group();
  root.add(rig); rig.scale.setScalar(SCALE);
  root.visible = false;

  // ---- the wheel ----
  const wheelOwn = { ...own, uEmerge: { value: new THREE.Vector3(-1e4, 0.6, 0) }, uHit: { value: 0 }, uBurn: { value: 0 }, uRime: { value: 0 }, uWound: { value: 0 }, uHeal: { value: 0 }, uAdapt: { value: new THREE.Vector2(0, 0) }, uGone: { value: 0 }, uInk: { value: 0 }, uGlow: { value: 0 }, uLoyal: { value: 0 },
    // (it is never broken, whatever is done to him)
    uDam: { value: new THREE.Vector2() }, uFront: { value: 2 }, uPulse: { value: 0 }, uArm: { value: 0 }, uSites: { value: SITES.map(() => new THREE.Vector4()) },
    // (nor cut, nor holed)
    uCutC: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uHoleA: { value: new THREE.Vector4(0, 0, 0, 0) },
    uStainC: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uStainK: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) } };
  const wheelMat = material(air, wheelOwn);
  wheelMat.customProgramCacheKey = () => 'mahoraga-wheel';
  const wheel = new THREE.Mesh(wgeo, wheelMat);
  wheel.castShadow = true; wheel.frustumCulled = false; wheel.visible = false;
  wheel.customDepthMaterial = depthMaterial(wheelOwn);
  const wheelPivot = new THREE.Group(); wheelPivot.add(wheel);
  /**
   * Another wheel like his, for whoever carries his for him to wear (burden.js): the same shape, drawn by the same
   * program (nothing new for the card to build), its own to turn, to light, to show and to put where it will.
   */
  const wheelAgain = () => {
    const copy = (v) => (Array.isArray(v) ? v.map(copy) : v?.clone ? v.clone() : v);
    const own2 = Object.fromEntries(Object.entries(wheelOwn).map(([k, u]) => [k, { value: copy(u.value) }]));
    const mat2 = material(air, own2);
    mat2.customProgramCacheKey = () => 'mahoraga-wheel';
    const again = new THREE.Mesh(wgeo, mat2);
    again.castShadow = true; again.frustumCulled = false; again.visible = false;
    again.customDepthMaterial = depthMaterial(own2);
    const pivot = new THREE.Group(); pivot.add(again);
    return { wheel: again, pivot, own: own2 };
  };

  // ---- posing ----
  const rest = bones.map((b) => b.quaternion.clone());
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const a = v3(), b = v3(), c = v3(), T = v3(), S = v3(), E = v3(), dir = v3(), pole = v3(), tgt = v3(), bendW = v3();
  const turnLocal = (bone, deg) => { if (!deg) return; e.set((deg[0] ?? 0) * D2R, (deg[1] ?? 0) * D2R, (deg[2] ?? 0) * D2R, 'YXZ'); bone.quaternion.multiply(q.setFromEuler(e)); };
  // (a bone turned so that its child goes toward a point in the world)
  const aim = (bone, child, target) => {
    bone.getWorldPosition(a); child.getWorldPosition(b);
    const from = b.sub(a).normalize(), to = c.copy(target).sub(a);
    if (to.lengthSq() < 1e-10) return;
    to.normalize();
    q.setFromUnitVectors(from, to);
    bone.parent.getWorldQuaternion(pq); bone.getWorldQuaternion(q2);
    bone.quaternion.copy(pq.invert().multiply(q.multiply(q2)));
    bone.updateMatrixWorld(true);
  };
  /** An arm or a leg reached to a point in the world, its middle joint toward `bend` (a way in the world). */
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
  // (body space, in units, made into the world: as he stands and faces)
  const toWorld = (p, out) => out.set(p[0], p[1], p[2]).applyMatrix4(rig.matrixWorld);
  const wayWorld = (p, out) => out.set(p[0], p[1], p[2]).transformDirection(rig.matrixWorld);
  const footQ = new THREE.Quaternion();

  const api = {
    root, rig, mesh, bones: B, own, wheel, wheelPivot, wheelOwn, wheelAgain, sites, sculpted, triangles: geo.index.count / 3,
    /** How much of his left forearm there is (1 all of it; next to nothing: torn off at the elbow). */
    fore: 1,
    /** How much bigger than he was made he stands (he grows as he adapts: mahoraga.js). */
    size: 1,
    /** The height of his crown above his feet (m). */
    get tall() { return 1.97 * SCALE * api.size; },
    /**
     * Stands him. `at` {x, y, z} is the ground under him and `yaw` the way he faces; `hips` [x, y, z] how his hips are
     * moved from where they stand (units) and `hipTurn` [pitch, yaw, roll] (degrees); `spine`, `chest`, `upper`, `neck`,
     * `head` how each is turned; `armL`, `armR` { at: [x, y, z] in units as he faces, bend: [x, y, z] the way the elbow
     * goes, clav: [pitch, yaw, roll], hand: [pitch, yaw, roll] }; `legL`, `legR` { at: a point in the world for the
     * ankle, bend (as he faces), pitch }.
     */
    pose(p) {
      root.position.set(p.at.x, p.at.y, p.at.z); root.rotation.set(0, p.yaw, 0); rig.scale.setScalar(SCALE * api.size);
      // (turned over, head over heels, about a point so high up him: `flip` radians about the line through his hips from side to side)
      if (p.flip) { const h = p.flipAt ?? 2.9, sp = Math.sin(p.flip), cp = Math.cos(p.flip); root.rotation.set(p.flip, p.yaw, 0, 'YXZ'); root.position.set(p.at.x - h * sp * Math.sin(p.yaw), p.at.y + h * (1 - cp), p.at.z - h * sp * Math.cos(p.yaw)); }
      for (let i = 0; i < bones.length; i++) bones[i].quaternion.copy(rest[i]);
      B.LFore.scale.setScalar(1);
      B.Hips.position.set(REST.Hips.x + (p.hips?.[0] ?? 0), REST.Hips.y + (p.hips?.[1] ?? 0), REST.Hips.z + (p.hips?.[2] ?? 0));
      turnLocal(B.Hips, p.hipTurn); turnLocal(B.Spine, p.spine); turnLocal(B.Chest, p.chest); turnLocal(B.Upper, p.upper); turnLocal(B.Neck, p.neck); turnLocal(B.Head, p.head);
      turnLocal(B.LClav, p.armL?.clav); turnLocal(B.RClav, p.armR?.clav);
      root.updateMatrixWorld(true);
      for (const [S2, arm] of [['L', p.armL], ['R', p.armR]]) {
        if (!arm) continue;
        reach(B[S2 + 'Arm'], B[S2 + 'Fore'], B[S2 + 'Hand'], toWorld(arm.at, tgt), wayWorld(arm.bend ?? [0, -0.2, -1], bendW), LIMB.arm * SCALE * api.size, LIMB.fore * SCALE * api.size);
        if (arm.hand) { turnLocal(B[S2 + 'Hand'], arm.hand); B[S2 + 'Hand'].updateMatrixWorld(true); }
      }
      for (const [S2, leg] of [['L', p.legL], ['R', p.legR]]) {
        if (!leg) continue;
        reach(B[S2 + 'UpLeg'], B[S2 + 'Leg'], B[S2 + 'Foot'], leg.at, wayWorld(leg.bend ?? [0, 0, 1], bendW), LIMB.thigh * SCALE * api.size, LIMB.shin * SCALE * api.size);
        // (the foot laid as he faces, pitched toes-down by so much)
        const foot = B[S2 + 'Foot'];
        foot.parent.getWorldQuaternion(pq);
        footQ.setFromEuler(e.set((leg.pitch ?? 0) * D2R, (p.yaw ?? 0) + (leg.yaw ?? 0), 0, 'YXZ'));
        foot.quaternion.copy(pq.invert().multiply(footQ));
        foot.updateMatrixWorld(true);
      }
      // (drawn in to the elbow once it is reached: his shadow goes with it)
      if (api.fore !== 1) { B.LFore.scale.setScalar(Math.max(0.02, api.fore)); B.LFore.updateMatrixWorld(true); }
    },
    /** Where a bone is in the world. */
    at(name, out = v3()) { return B[name].getWorldPosition(out); },
    /** A point of him as he stood (units), carried by one bone, in the world now. */
    on(name, p, out = v3()) { return out.copy(p).applyMatrix4(api.bindInv[name]).applyMatrix4(B[name].matrixWorld); },
    /** The blade, in the world: its root and its point. */
    blade(root0, tip0) { api.on('RFore', BLADE.root, root0); api.on('RFore', BLADE.tip, tip0); },
    bindInv: {},
    /**
     * A half of him as he stands now, held so: drawn with his own skin and bones, but bones that do not move again, cut
     * off along `plane` (a THREE.Plane in the world: what is on its far side is kept). `seam` is the plane the seam's
     * light is along (it moves with the half). Moved as a whole by its `matrixWorld`.
     */
    half(plane, seam) { return api.piece([plane], seam); },
    /** A piece of him as he stands now, held so: what is on the far side of every one of `planes` (THREE.Plane, the world). */
    /**
     * His bones as they are now, held so: what every piece of him cut now is drawn by. Worked out once and sent to the
     * card once (it never moves again), not once a piece and every frame. Let go of with `dispose` once no piece is.
     */
    /** (his bones as they go: what a piece of him that is still his own is drawn by) */
    get skeleton() { return mesh.skeleton; },
    freeze() {
      rig.updateMatrixWorld(true);
      const frozen = bones.map((b) => { const o = new THREE.Bone(); o.matrixWorld.copy(b.matrixWorld); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; });
      const skel = new THREE.Skeleton(frozen, mesh.skeleton.boneInverses.map((m) => m.clone()));
      skel.update(); skel.update = () => {};
      skel.joints = frozen.map((o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld));
      return skel;
    },
    // (`part`: { off, only }, the bones it is drawn without, or with only (see PART_BITS); read and changed after by `userData.part`)
    piece(planes, seam, shadow = true, held = null, part = null) {
      const skel = held ?? api.freeze(), own2 = !held;
      const pieceOwn = { ...own, uCap: { value: 1 }, uSeamP: { value: seam.v }, uSeamK: seam.k, uPartOff: { value: part?.off ?? 0 }, uPartOnly: { value: part?.only ?? 0 } };
      const m = material(air, pieceOwn), dm = depthMaterial(pieceOwn);
      m.side = THREE.DoubleSide; m.clipShadows = true;
      m.clippingPlanes = planes.slice(0, PIECE_PLANES).map((q) => q.clone());
      while (m.clippingPlanes.length < PIECE_PLANES) m.clippingPlanes.push(new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e9));
      const piece = new THREE.SkinnedMesh(geo, m);
      piece.bindMode = 'detached';
      piece.bind(skel, mesh.bindMatrix);
      piece.bindMatrixInverse.identity();
      piece.matrixAutoUpdate = false; piece.matrixWorldAutoUpdate = false; piece.matrixWorld.identity();
      piece.castShadow = shadow; piece.receiveShadow = true; piece.frustumCulled = false; piece.customDepthMaterial = dm;
      // (a ray is never asked of it: three would pose every point of it to answer)
      piece.raycast = () => {}; piece.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
      // (where each of his joints was, in the world: what the half is held by, and lies on)
      piece.userData.joints = skel.joints;
      piece.userData.part = pieceOwn;
      piece.userData.dispose = () => { m.dispose(); dm.dispose(); if (own2) skel.dispose(); };
      return piece;
    },
    /**
     * A shadow of him, all one dark colour, as he stands at the moment it is taken (`userData.take()`): left where he
     * was when he goes fast, and let fade (its material's opacity). Its bones are its own and do not move again until
     * it is taken anew.
     */
    ghost() {
      const frozen = bones.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; });
      const skel = new THREE.Skeleton(frozen, mesh.skeleton.boneInverses.map((m) => m.clone()));
      const m = new THREE.MeshBasicMaterial({ color: 0x030304, transparent: true, opacity: 0, depthWrite: false, fog: false });
      const g = new THREE.SkinnedMesh(geo, m);
      g.bindMode = 'detached'; g.bind(skel, mesh.bindMatrix); g.bindMatrixInverse.identity();
      g.matrixAutoUpdate = false; g.matrixWorldAutoUpdate = false; g.matrixWorld.identity();
      g.frustumCulled = false; g.raycast = () => {}; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); g.visible = false; g.renderOrder = 3;
      g.userData.take = () => { rig.updateMatrixWorld(true); for (let i = 0; i < bones.length; i++) frozen[i].matrixWorld.copy(bones[i].matrixWorld); };
      /** The shadow as taken, set so far off from where it was taken. */
      g.userData.shift = (x, y, z) => { for (const o of frozen) { const e = o.matrixWorld.elements; e[12] += x; e[13] += y; e[14] += z; } };
      g.userData.dispose = () => { m.dispose(); skel.dispose(); };
      return g;
    },
    /** A bone's binding, as it is now: from him as he stood (units) into the world. */
    bound(name, out = new THREE.Matrix4()) { return out.multiplyMatrices(B[name].matrixWorld, mesh.skeleton.boneInverses[INDEX[name]]); },
    /** The names of his joints, in the order `half`'s joints are in. */
    joints: ORDER,
    /** (which joint each joint hangs from, by its place in `joints`: -1, none) */
    parents: ORDER.map((n) => (PARENT[n] ? INDEX[PARENT[n]] : -1)),
  };
  // (a point of him as he stood, in each bone's own measures: less where the bone stood, for none of them was turned)
  for (const name of ORDER) api.bindInv[name] = new THREE.Matrix4().makeTranslation(-REST[name].x, -REST[name].y, -REST[name].z);
  return api;
}

/** A rock of the meadow, torn up: a lump with flat faces, for what he throws and what hangs in the air before him. */
export function rockGeometry(seed = 1, detail = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = v3();
  const h = (x) => { const s = Math.sin(x * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 0.72 + 0.4 * h(Math.round(v.x * 7) * 3.1 + Math.round(v.y * 7) * 1.7 + Math.round(v.z * 7) * 5.3);
    p.setXYZ(i, v.x * k, v.y * k * 0.78, v.z * k);
  }
  const out = g.index ? g.toNonIndexed() : g; out.computeVertexNormals();
  return out;
}
