// The Hollow Inn's terrace canopy and hanging tankard.
import * as T from 'three';
import { PI, drum, hoop, cap, iron, trim } from './buildings-kit.js';
import { fittings, bark, umber, honey, brass, sprig } from './buildings-rural-art.js';
export { innWall, innArch, knocker } from './buildings-rural-portal.js';

// Hidden behind the banks until a breach. Seat every trim inside its
// original wall and keep the two rear returns clear of the portal.
export function cellarWall(q, host, side, back) {
  if (q.ctx.headless) return;
  const start = back ? 2.584 : -5.476;
  const end = back ? 7.349 : 5.079;
  const mid = (start + end) / 2;
  let serial = 0;
  function put(u, y, w, h, depth, tint, mat, detail = 1, roll = 0) {
    const x = side * (back ? u : 7.49);
    const z = back ? -5.52 : u;
    const yaw = back ? PI : side * PI / 2;
    const name = 'cellar-' + (back ? 'rear-' : 'flank-') + side + '-' + serial++;
    q.add(x, y, z, w, h, depth, tint, mat, 'trim', trim(host, { name, yaw, roll, detail, trim: true, debris: false }));
  }
  // Stained footing, a projecting lip and the wall plate beneath the beams.
  put(mid, 0.187, end - start, 0.638, 0.148, 0x8e7856, 'wetstone');
  put(mid, 0.538, end - start, 0.123, 0.194, 0xb9996b, 'limestone');
  put(mid, 3.578, end - start, 0.278, 0.179, 0x603921, 'wood');
  const corner = back ? end - 0.227 : start + 0.227;
  put(corner, 2.026, 0.454, 2.858, 0.201, 0xab8152, 'stone');
  for (let j = 0; j < 3; j++)
    put(corner + (back ? -1 : 1) * 0.108, 0.835 + j * 0.93, 0.661, 0.39, 0.238, 0xc59e66, 'limestone', 2);
  // The three tie ends line up with the beams inside the inn. A dark
  // iron dog fastens each end to a shallow oak upright on a stone shoe.
  for (const u of back ? [4.58] : [-3.51, 0, 3.51]) {
    put(u, 2.234, 0.238, 2.782, 0.174, 0x75452b, 'wood');
    put(u, 0.741, 0.427, 0.335, 0.225, 0xc29e70, 'stone');
    put(u, 3.534, 0.417, 0.386, 0.278, 0x955933, 'wood');
    put(u, 3.534, 0.204, 0.204, 0.314, 0x483429, 'metal', 2, PI / 4);
    put(u, 3.534, 0.073, 0.073, 0.346, 0xdb9b52, 'metal', 3);
  }
}

// A tarred edge and wide transverse battens restrain the deck below
// the living roof. All sit within 2 cm of the existing walkable plane.
export function turfBoards(q, host) {
  if (q.ctx.headless) return;
  for (const side of [-1, 1]) {
    q.add(side * 7.72, 4.102, 0, 0.326, 0.073, 11.926, 0x563322, 'wood', 'trim',
      trim(host, { name: 'roof-sill-' + side, trim: true, debris: false }));
  }
  for (const z of [-5.798, -3.51, 0, 3.51, 5.798]) {
    const rim = Math.abs(z) > 5;
    q.add(0, 4.106, z, 15.117, 0.074, rim ? 0.312 : 0.198, rim ? 0x59321d : 0x6f432c, 'wood', 'trim',
      trim(host, { name: 'roof-tie-' + z, trim: true, debris: false }));
  }
}

function surface(vertices, indices) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A folded rim rounds the edge of the turf over the terrace.
export const sod = (() => {
  const xyz = [],
    index = [];
  const corners = [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ];
  const layers = 6;
  for (let side = 0; side < 4; side++) {
    const n = side % 2 ? 10 : 19;
    const [x0, z0] = corners[side],
      [x1, z1] = corners[(side + 1) % 4];
    for (let j = 0; j < n; j++) {
      const t = j / n,
        a = (x0 + (x1 - x0) * t) * 0.5,
        b = (z0 + (z1 - z0) * t) * 0.5;
      const phase = side * 4.37 + t * 6.28;
      const wave = 0.61 * Math.sin(phase * 2.37) + 0.39 * Math.cos(phase * 5.73);
      const edge = Math.min(1, Math.min(j, n - j) * 0.66);
      const rise = (1 - edge) * -0.17 + 0.176 * wave + 0.074 * Math.cos(phase);
      const tip = 0.017 * wave - (1 - edge) * 0.031;
      // Let each end roll far enough down to cover the exposed ceiling edge.
      const sideFall = Math.max(0, 1 - 11 * (0.5 - Math.abs(a)));
      const band = (scale, y, fall) => xyz.push(a * scale, y - sideFall * fall, b * scale);
      band(0.987, -0.5, 0.52);
      band(1.009 + tip * 0.39, -0.58 + rise, 1.201);
      band(1.028 + tip, -0.296 + rise * 1.17, 1.203);
      band(1.027 + tip * 0.481, 0.109 + rise * 0.754, 0.628);
      band(1.012 + tip * 0.27, 0.426 + rise * 0.64, 0.197);
      band(0.881, 0.555 + rise * 0.44, 0.117);
    }
  }
  const centre = xyz.length / 3;
  xyz.push(0, -0.5, 0, 0, 0.5, 0);
  for (let a = 0; a < centre; a += layers) {
    const b = (a + layers) % centre;
    for (let i = 0; i < layers - 1; i++) index.push(a + i, b + i, b + i + 1, a + i, b + i + 1, a + i + 1);
    index.push(centre, b, a, centre + 1, a + layers - 1, b + layers - 1);
  }
  return surface(xyz, index);
})();

// A shield cut from one plank with a rounded edge and a recessed
// centre. The sign and the entire hanging ironwork leave with the lintel.
const plaque = (() => {
  const shape = new T.Shape();
  shape.moveTo(-0.453, 0.426);
  shape.lineTo(-0.453, -0.197);
  shape.bezierCurveTo(-0.453, -0.284, -0.221, -0.416, 0, -0.461);
  shape.bezierCurveTo(0.221, -0.416, 0.453, -0.284, 0.453, -0.197);
  shape.lineTo(0.453, 0.426);
  shape.lineTo(0.416, 0.462);
  shape.lineTo(-0.416, 0.462);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, {
    depth: 0.83,
    bevelEnabled: true,
    bevelSize: 0.032,
    bevelThickness: 0.085,
    bevelSegments: 1,
    curveSegments: 3,
  }).translate(0, 0, -0.415);
})();

export function tavernSign(q, host) {
  if (q.ctx.headless) return;
  const mount = fittings(q, host);
  const x = 0.198,
    y = 3.838,
    z = 7.168;
  const forged = 0x4b382c;
  // Socket the projecting bracket into the lintel under the scalloped turf.
  // The sign hangs to the left of the open leaf, clear of the crown stone.
  mount.put(x, 4.74, 6.572, 0.269, 0.243, 1.973, 0x80502e);
  mount.put(x, 4.173, 6.061, 0.316, 1.101, 0.418, umber);
  mount.rail([x, 3.817, 6.142], [x, 4.717, 7.12], 0.172, umber);
  mount.put(x, 4.744, z + 0.224, 0.293, 0.273, 0.094, forged, 'metal');
  mount.put(x, 4.735, z + 0.401, 0.119, 0.121, 0.099, 0xab8769, 'metal', { geometry: sprig, detail: 2 });
  const put = (u, v, w, ...args) => mount.put(x + u, y + v, z + w, ...args);
  put(0, 0.894, 0, 1.955, 0.192, 0.223, bark, 'moulding');
  for (const s of [-1, 1]) {
    const a = 0.532 * s;
    put(a, 0.887, 0, 0.125, 0.224, 0.252, iron, 'metal');
    put(a, 0.757, 0, 0.073, 0.302, 0.078, forged, 'metal');
    put(a, 0.743, 0.059, 0.198, 0.244, 0.091, 0x624636, 'metal', { geometry: hoop, detail: 2 });
    put(a, 0.558, 0.135, 0.134, 0.297, 0.099, forged, 'metal');
    for (const v of [0.48, 0.891])
      put(a, v, v < 0.5 ? 0.188 : 0.125, 0.089, 0.092, 0.065, 0xbfa483, 'metal', { geometry: sprig, detail: 2 });
  }

  // Raised oak edging, a hairline of old gold and a darker recessed field.
  put(0, 0, 0, 1.509, 1.344, 0.215, 0x90552f, 'wood', { geometry: plaque });
  put(0, 0.008, 0.104, 1.364, 1.208, 0.051, 0xca8c41, 'metal', { geometry: plaque, detail: 2 });
  put(0, 0.008, 0.127, 1.28, 1.144, 0.075, 0x4f2c19, 'plank', { geometry: plaque });

  // One raised brass tankard. The rounded foot, dark lid and burnished
  // handles keep separate silhouettes even when the board is seen edge-on.
  put(0, -0.051, 0.202, 0.536, 0.54, 0.197, 0xbd7623, 'metal', { geometry: drum });
  for (const s of [-1, 1]) {
    put(s * 0.293, 0.008, 0.208, 0.43, 0.461, 0.114, 0xd69032, 'metal', { geometry: hoop, roll: s * 0.123 });
    put(s * 0.145, -0.053, 0.283, 0.023, 0.516, 0.029, 0xfbca6a, 'metal', { detail: 2 });
    put(s * 0.251, 0.133, 0.233, 0.107, 0.096, 0.104, brass, 'metal', { geometry: sprig, detail: 3 });
  }
  for (const v of [-0.332, 0.214]) {
    put(0, v, 0.207, 0.602, 0.085, 0.243, 0xdf9a31, 'metal', { geometry: drum });
    put(0, v + 0.026, 0.211, 0.612, 0.022, 0.254, honey, 'metal', { geometry: drum, detail: 2 });
  }
  put(0, 0.303, 0.198, 0.55, 0.126, 0.209, 0xb27223, 'metal', { geometry: cap });
  put(0, 0.385, 0.199, 0.092, 0.101, 0.097, honey, 'metal', { geometry: drum, detail: 2 });
  put(0, -0.054, 0.303, 0.095, 0.095, 0.029, 0xf8c462, 'metal', { roll: PI / 4, detail: 3 });
}
