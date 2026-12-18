// Sailcloth for Saltwind's coaster. The large square sail billows
// between fixed yards. The smaller staysail is taut against the bow stay.
import * as T from 'three';
import { PI, TAU, pennant, trim, wedge } from './buildings-kit.js';

const clay = 0xac5438,
  rope = 0x8c603c;
const bow = -12.16,
  head = 1;
const stay = (z) => 2.16 + ((11.65 - 2.16) * (z - bow)) / (head - bow);
const tack = -11.205,
  luff = -0.915,
  low = stay(tack),
  high = stay(luff),
  rise = high - low;

// A seam joins each length of the smaller canvas. Each panel has its own
// edge normals, so the narrow ridges still read when texture grain fades.
const foresail = (() => {
  const panels = 10,
    rows = 4,
    points = [],
    indices = [];
  function cut(i, j) {
    const u = i / panels,
      t = j / rows;
    const belly = Math.sin(PI * u) * Math.sin(PI * t);
    const scallop = Math.sin(PI * (i + 0.19) * 0.5) * 0.008;
    const lower = -0.5 + 0.08 * u - 0.021 * Math.sin(PI * u);
    const p = points.length / 3;
    points.push(u - 0.5, lower * (1 - t) + (u - 0.5) * t, belly * (0.344 + 0.064 * (i % 2) + scallop));
    return p;
  }
  for (let side = 0; side < 2; side++) {
    const face = (a, b, c) => (side ? indices.push(a, c, b) : indices.push(a, b, c));
    for (let i = 0; i < panels; i++) {
      let a = cut(i, 0),
        b = cut(i + 1, 0);
      for (let j = 1; j <= rows; j++) {
        const c = i ? cut(i, j) : a,
          d = cut(i + 1, j);
        face(a, b, d);
        if (i) face(a, d, c);
        a = c;
        b = d;
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
})();

// Every other ring stands proud of the eight stitched seams. Pin both
// edges to the yards, including the narrow folds near the outer ropes.
export const canvas = (() => {
  const g = new T.BoxGeometry(1, 1, 1, 16, 6, 1),
    v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const u = v.getX(i) + 0.5,
      t = v.getY(i) + 0.5;
    const swell = Math.sin(PI * t),
      wave = Math.cos(8 * TAU * u);
    const strain = 0.074 * Math.cos(7.43 * u + 0.61) * Math.sin(t * TAU);
    v.setZ(i, -0.475 + (0.881 - 0.057 * wave + strain) * swell + 0.045 * v.getZ(i));
    v.setX(i, v.getX(i) * (1 - 0.063 * swell));
  }
  g.computeVertexNormals();
  return g;
})();

export function staysail(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    host = trim(id),
    fine = trim(id, { detail: 2 });
  const clew = low + rise * 0.08;
  add(
    0,
    (high + low) / 2,
    (tack + luff) / 2,
    luff - tack,
    rise,
    1,
    0xe4c595,
    'cloth',
    'trim',
    trim(id, { geometry: foresail, yaw: -PI / 2 }),
  );
  beam([0, 11.65, head], [0, 2.16, bow], 0.068, 0x533327, 'wood', 'trim', host);
  beam([0, high, luff], [0, clew, luff], 0.069, rope, 'wood', 'trim', host);
  beam([0, clew, luff], [0, 3, 0.78], 0.064, rope, 'wood', 'trim', host);
  let prev = [0, low, tack];
  for (let i = 1; i <= 4; i++) {
    const u = i / 4;
    const next = [0, low + rise * (0.08 * u - 0.021 * Math.sin(PI * u)), tack + (luff - tack) * u];
    beam(prev, next, 0.079, clay, 'cloth', 'trim', host);
    prev = next;
  }
  // Leather corner patches. Their points meet the tack, head and clew.
  for (const [z, y, angle, len, width] of [
    [tack, low, 1.907, 0.962, 0.366],
    [luff, high, -0.41, 0.972, 0.414],
    [luff, clew, -2.199, 0.766, 0.473],
  ]) {
    add(
      0,
      y - 0.5 * len * Math.cos(angle),
      z + 0.5 * len * Math.sin(angle),
      width,
      len,
      0.043,
      0xae633d,
      'cloth',
      'trim',
      trim(id, { geometry: wedge, roll: angle, yaw: -PI / 2, detail: 2 }),
    );
    add(0, y, z, 0.129, 0.134, 0.129, rope, 'weave', 'trim', fine);
  }
  // Short signal flags run along the after shroud. Their luffs follow
  // the rake of the line and pin to it through the entire wind cycle.
  const stayAxis = new T.Vector3(2.65, 11.22, -7.6).normalize();
  const fly = new T.Vector3(0, 7.6, 11.22).normalize();
  const frame = new T.Matrix4().makeBasis(fly, stayAxis, new T.Vector3().crossVectors(fly, stayAxis));
  const quaternion = new T.Quaternion().setFromRotationMatrix(frame);
  for (let i = 0; i < 3; i++) {
    const t = 0.222 + i * 0.09;
    const z = 1 + 7.6 * t;
    const width = 0.866 + i * 0.099;
    add(
      -2.65 * t,
      12 - 11.22 * t + 0.5 * width * fly.y,
      z + 0.5 * width * fly.z,
      width,
      0.524,
      0.028,
      [0xb24128, 0xf4c15a, 0x376b80][i],
      'flag',
      'trim',
      trim(id, { geometry: pennant, quaternion, detail: 2 }),
    );
  }
}
