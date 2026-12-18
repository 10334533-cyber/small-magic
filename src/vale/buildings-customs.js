// The overhanging customs office sits inside the stone lintel. Keep a clear
// view through every gap in the parapet for anyone defending the wall walk.
import { cap, drum, gold, hoop, iron, PI, trim, wedge } from './buildings-kit.js';
import { ivy } from './buildings-landscape.js';
import { bouquet } from './architecture-ivy.js';

const limestone = 0xd6c5ab,
  chalk = 0xe5d4b2,
  shadow = 0x8e785e;
export function crest(q, id, f) {
  if (q.ctx.headless) return;
  const { add } = q,
    yaw = f > 0 ? 0 : PI;
  const block = (x, y, z, w, h, d, col, material = 'stone', detail = 1, options = {}) =>
    add(x, y, (z - 0.146) * f, w, h, d, col, material, 'trim', trim(id, { yaw, detail, ...options }));
  block(0, 7.017, 4.253, 5.843, 1.345, 0.712, shadow);
  block(0, 7.088, 4.552, 5.622, 1.141, 0.24, 0xb9a88b);
  block(0, 7.671, 4.432, 6.061, 0.227, 0.874, limestone);
  block(0, 6.496, 4.493, 5.501, 0.226, 0.678, limestone);
  for (const s of [-1, 1]) {
    block(s * 2.562, 6.225, 4.264, 0.434, 0.886, 0.722, shadow);
    block(s * 2.562, 6.407, 4.486, 0.586, 0.587, 0.735, limestone);
    block(s * 2.562, 6.268, 4.732, 0.55, 0.53, 0.244, chalk, 'stone', 2, { geometry: wedge, roll: PI });
    block(s * 2.6, 7.102, 4.647, 0.46, 1.03, 0.42, limestone);
    block(s * 1.36, 6.253, 4.434, 0.321, 0.54, 0.478, 0x9d896f, 'stone', 2);
    block(s * 1.36, 6.434, 4.682, 0.375, 0.325, 0.246, limestone, 'stone', 2);
    // Thick jambs and a black rebate read as an arrow loop at distance.
    const x = s * 1.731;
    block(x, 7.066, 4.702, 0.346, 0.886, 0.099, 0x6d604e);
    block(x, 7.081, 4.755, 0.215, 0.793, 0.059, 0x3c3130, 'plain');
    block(x, 7.481, 4.777, 0.725, 0.163, 0.256, chalk, 'stone', 2);
    block(x, 6.692, 4.777, 0.665, 0.161, 0.266, chalk, 'stone', 2);
    block(x, 7.174, 4.797, 0.368, 0.094, 0.035, 0x423633, 'plain', 2);
  }
  block(0, 7.059, 4.68, 1.324, 0.169, 1.324, 0x8e6944, 'metal', 1, { geometry: drum, pitch: PI / 2 });
  block(0, 7.059, 4.797, 1.193, 0.147, 1.193, 0x9e4128, 'anchor', 1, { geometry: drum, roll: PI / 2, yaw: (f * PI) / 2 });
  block(0, 7.059, 4.867, 1.262, 1.262, 0.135, 0xd99a3d, 'metal', 2, { geometry: hoop });
}

export function sideLoop(q, id, side) {
  if (q.ctx.headless) return;
  const { add } = q,
    host = trim(id),
    fine = trim(id, { detail: 2 });
  const x = side * 7.51;
  add(x, 3.182, 2, 0.272, 0.229, 3.93, limestone, 'stone', 'trim', host);
  add(x, 5.865, 2, 0.281, 0.163, 3.97, shadow, 'stone', 'trim', fine);
  for (const z of [0.274, 3.73]) {
    add(x, 4.16, z, 0.348, 6.231, 0.386, 0xb5a28b, 'stone', 'trim', host);
    for (const y of [1.289, 3.138, 5.816, 7.094]) add(x, y, z, 0.446, 0.254, 0.552, limestone, 'stone', 'trim', fine);
  }
  add(side * 7.629, 4.622, 2, 0.304, 1.796, 1.28, 0x887866, 'stone', 'trim', host);
  add(side * 7.801, 4.599, 2, 0.049, 1.596, 0.714, side > 0 ? 0xffc36f : 0x272624, side > 0 ? 'casement' : 'plain', 'trim', host);
  add(side * 7.842, 4.628, 2, 0.051, 1.538, 0.056, iron, 'metal', 'trim', fine);
  for (const y of [3.682, 5.529]) add(side * 7.677, y, 2, 0.474, 0.211, 1.518, limestone, 'stone', 'trim', host);
  ivy(q, id, side * 7.871, 3.216, 2.74, 1.386, 1.078, (side * PI) / 2, 0x798932);
}

export function upperStone(q, id, x, f) {
  if (q.ctx.headless) return;
  const { add } = q,
    z = 3.73 * f;
  const central = Math.abs(x) < 2;
  const h = central ? 9.738 : 9.584;
  const host = trim(id);
  if (central) {
    add(x, 8.878, 4.19 * f, 1.052, 1.56, 0.356, limestone, 'stone', 'trim', host);
    add(x, 8.36, 4.197 * f, 1.122, 0.416, 0.492, 0xb6a68a, 'stone', 'trim', host);
    add(x, 9.509, 4.182 * f, 1.053, 0.32, 0.499, 0x998770, 'stone', 'trim', host);
  }
  add(
    x,
    h,
    z + (central ? 0.188 : 0) * f,
    1.192,
    central ? 0.176 : 0.098,
    central ? 1.17 : 0.86,
    chalk,
    'stone',
    'trim',
    trim(id, { detail: central ? 1 : 2 }),
  );
}

export function turretCourses(q, id, x, z, side, height) {
  if (q.ctx.headless) return;
  const { add } = q;
  // A short collar of wet masonry and staggered quoins around the lower
  // turret. Only the arcs that face away from the gate need the finer edge.
  const trimDrum = trim(id, { geometry: drum });
  add(x, 1.761, z, 4.499, 0.287, 4.499, 0xb09f86, 'stone', 'trim', trimDrum);
  add(x, 5.198, z, 4.487, 0.174, 4.487, 0xb49a77, 'stone', 'trim', trimDrum);
  add(x, height - 0.252, z, 4.845, 0.211, 4.845, limestone, 'stone', 'trim', trimDrum);
  for (const n of [0, 1, 2, 3, 4]) {
    const angle = (side * (n + 0.5) * PI) / 6;
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const rise = n % 2 ? 3.292 : 2.681;
    for (const h of [rise, rise + 0.819]) {
      add(
        x + 2.078 * s,
        h,
        z + 2.078 * c,
        1.099,
        0.405,
        0.092,
        n % 2 ? 0xb8a78e : 0xd9c6a4,
        'stone',
        'trim',
        trim(id, { yaw: angle, detail: 2 }),
      );
    }
  }
  const a = PI + side * 0.77;
  ivy(q, id, x + Math.sin(a) * 2.459, 5.621, z + Math.cos(a) * 2.459, 1.156, 1.671, a, 0x76832f);
  ivy(q, id, x + Math.sin(a - 0.252) * 2.448, 5.624, z + Math.cos(a - 0.252) * 2.448, 0.764, 1.117, a - 0.252, 0x698238);
}

export function beaconGallery(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const host = trim(id),
    fine = trim(id, { detail: 2 });
  // The iron rail and its worn copper rail cap wrap the existing lamp deck.
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      x = 2.672 * Math.sin(a),
      z = 2.672 * Math.cos(a);
    const b = a + PI / 6;
    for (const y of [13.59, 14.321])
      beam([x, y, z], [2.672 * Math.sin(b), y, 2.672 * Math.cos(b)], 0.079, iron, 'metal', 'trim', y < 14 ? fine : host);
    add(x, 13.934, z, 0.082, 0.84, 0.089, iron, 'metal', 'trim', host);
    beam([x, 13.25, z], [x * 0.848, 12.444, z * 0.848], 0.168, shadow, 'stone', 'trim', fine);
  }
  add(0, 13.179, 0, 6.274, 0.163, 6.274, chalk, 'stone', 'trim', trim(id, { geometry: drum }));
  for (const y of [13.744, 14.953, 15.958])
    add(0, y, 0, 3.81, 0.122, 3.81, 0x735033, 'metal', 'trim', trim(id, { geometry: drum }));
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    add(1.836 * Math.sin(a), 14.882, 1.836 * Math.cos(a), 0.118, 2.473, 0.116, 0x623b21, 'metal', 'trim', fine);
  }
  add(0, 16.039, 0, 4.958, 0.172, 4.958, gold, 'metal', 'trim', trim(id, { geometry: drum }));
}

// The two sides of the tunnel do different jobs. The lit customs wicket
// faces incoming crews and the tariff board faces traders leaving town.
// Each is a shallow fitting on a solid wall, not a new firing aperture.
export function passage(q, id, side, end) {
  if (q.ctx.headless) return;
  const { add } = q;
  const yaw = (-side * PI) / 2;
  const detail = (u, y, p, w, h, d, color, mat, level = 1, opt = {}) =>
    add(side * (3.1 - p), y, end * 2 + side * u, w, h, d, color, mat, 'trim', trim(id, { yaw, detail: level, ...opt }));
  const oak = 0x67402b,
    cedar = 0xa66638,
    brass = 0xc08a45,
    wrought = 0x442c25;
  detail(0, 0.308, 0.027, 3.987, 0.633, 0.191, 0x8d806b, 'wetstone');
  detail(0, 0.663, 0.063, 3.989, 0.105, 0.179, limestone, 'stone', 2);
  detail(0, 3.935, 0.109, 3.996, 0.157, 0.187, shadow, 'stone', 2);
  if (side !== end) {
    // Rusted guide irons for the raised portcullis stand on the jamb.
    const edge = side * end * 1.407;
    detail(edge, 2.38, 0.095, 0.124, 3.333, 0.112, wrought, 'metal');
    for (const y of [0.822, 1.971, 3.674]) {
      detail(edge, y, 0.123, 0.31, 0.149, 0.126, 0x745543, 'copper', 2);
      detail(edge, y, 0.195, 0.066, 0.07, 0.052, brass, 'metal', 3);
    }
    if (side > 0) {
      // The two strands of the lifting tackle run up the jamb to the
      // sheave. Their dark strokes make the raised portcullis readable.
      for (const u of [-0.738, -0.238]) detail(u, 2.826, 0.166, 0.052, 2.377, 0.046, wrought, 'metal');
      detail(-0.488, 3.723, 0.153, 0.616, 0.179, 0.173, oak, 'wood');
      detail(-0.488, 3.723, 0.254, 0.211, 0.075, 0.211, brass, 'metal', 2, { geometry: drum, pitch: PI / 2 });
      detail(-0.488, 1.642, 0.068, 0.812, 0.863, 0.159, oak, 'panel');
      detail(-0.488, 1.642, 0.147, 0.497, 0.094, 0.497, cedar, 'wood', 1, { geometry: drum, pitch: PI / 2 });
      detail(-0.488, 1.642, 0.22, 0.581, 0.592, 0.073, wrought, 'metal', 2, { geometry: hoop });
      for (let i = 0; i < 3; i++) detail(-0.488, 1.642, 0.218, 0.657, 0.047, 0.063, brass, 'metal', 1, { roll: (i * PI) / 3 });
      detail(-0.488, 1.642, 0.246, 0.155, 0.103, 0.155, wrought, 'metal', 1, { geometry: drum, pitch: PI / 2 });
      detail(-0.488, 1.642, 0.297, 0.057, 0.059, 0.039, brass, 'metal', 2);
      for (const u of [-0.811, -0.165])
        for (const y of [1.301, 1.983]) detail(u, y, 0.158, 0.069, 0.069, 0.051, brass, 'metal', 3);
    } else {
      // The watch keep their signal bell on the harbour side, out of the
      // driving rain. A knotted pull hangs beside the cast bronze skirt.
      detail(0.099, 1.951, 0.054, 1.034, 1.994, 0.164, oak, 'panel');
      detail(0.099, 1.951, 0.133, 0.842, 1.807, 0.084, 0x305e54, 'plank');
      for (const f of [-1, 1]) detail(0.099, 1.951 + f * 0.962, 0.103, 1.191, 0.101, 0.171, cedar, 'wood', 2);
      detail(0.027, 2.702, 0.148, 0.112, 0.102, 0.329, wrought, 'metal');
      detail(0.027, 2.57, 0.257, 0.074, 0.211, 0.073, brass, 'metal');
      detail(0.027, 2.209, 0.257, 0.411, 0.433, 0.276, brass, 'metal', 1, { geometry: cap });
      detail(0.027, 2.339, 0.257, 0.228, 0.287, 0.205, 0xcd893b, 'metal', 1, { geometry: drum });
      detail(0.027, 2.422, 0.257, 0.253, 0.052, 0.227, 0x946338, 'metal', 2, { geometry: drum });
      detail(0.027, 2.069, 0.257, 0.401, 0.043, 0.282, 0x8e502d, 'metal', 2, { geometry: drum });
      detail(0.027, 1.984, 0.257, 0.459, 0.081, 0.303, 0xd49b47, 'metal', 1, { geometry: drum });
      detail(0.027, 1.889, 0.257, 0.092, 0.132, 0.077, wrought, 'metal');
      detail(0.027, 1.573, 0.257, 0.038, 0.612, 0.041, 0xc2985d, 'wood');
      detail(0.027, 1.311, 0.257, 0.113, 0.224, 0.094, 0xae4530, 'cloth');
    }
    // Stone corbels carry the last ribs of the vaulted ceiling.
    detail(1.639, 2.378, 0.047, 0.202, 3.319, 0.183, 0x99866f, 'stone');
    detail(1.639, 2.421, 0.129, 0.317, 0.241, 0.178, limestone, 'stone', 2);
    detail(1.639, 3.807, 0.161, 0.509, 0.417, 0.199, limestone, 'stone', 2);
    return;
  }
  // Keep the surround tight to the existing wall and under its stone band.
  const y = 1.638;
  detail(0, y, 0.04, 2.29, 1.43, 0.169, side > 0 ? 0x482b23 : 0x275059, 'plank');
  for (const f of [-1, 1]) {
    detail(f * 1.109, y, 0.118, 0.132, 1.594, 0.124, oak, 'wood');
    detail(f * 1.109, 0.947, 0.176, 0.139, 0.116, 0.039, brass, 'metal', 2);
    detail(f * 1.109, 2.266, 0.174, 0.124, 0.124, 0.039, brass, 'metal', 2);
  }
  detail(0, 2.332, 0.116, 2.512, 0.13, 0.186, cedar, 'wood');
  detail(0, 0.905, 0.111, 2.442, 0.142, 0.301, oak, 'wood');
  detail(0, 0.974, 0.131, 2.496, 0.057, 0.311, cedar, 'wood', 2);
  for (const f of [-1, 1]) detail(f * 0.843, 0.772, 0.129, 0.111, 0.247, 0.159, oak, 'wood', 2);
  if (side > 0) {
    // Warm glazing behind the grating, with turned-back plank shutters.
    detail(0, 1.632, 0.119, 1.411, 1.227, 0.061, 0xffc367, 'leaded', 1, { light: true });
    for (const f of [-1, 1]) {
      detail(f * 0.868, 1.622, 0.145, 0.337, 1.233, 0.083, 0x377575, 'panel');
      for (const h of [1.146, 2.122]) detail(f * 0.864, h, 0.198, 0.346, 0.085, 0.053, brass, 'metal', 2);
      detail(f * 0.69, 1.631, 0.167, 0.076, 1.258, 0.098, oak, 'wood');
    }
    for (let i = -1; i <= 1; i++) detail(i * 0.334, 1.622, 0.149, 0.052, 1.228, 0.066, wrought, 'metal', 2);
    detail(0, 1.18, 0.19, 1.37, 0.064, 0.064, wrought, 'metal', 2);
    detail(0.395, 1.136, 0.215, 0.428, 0.286, 0.128, 0xc09f65, 'tomes');
    detail(-0.28, 1.006, 0.197, 0.361, 0.027, 0.157, 0xe6cb8d, 'vellum', 2, { yaw: yaw - 0.064 });
    for (let i = 0; i < 3; i++)
      detail(-0.489, 1.008 + 0.032 * i, 0.186, 0.138, 0.036, 0.138, brass, 'metal', 3, { geometry: drum });
  } else {
    const notices = [
      [-0.713, 1.644, 0.517, 0.851, -0.074, 0xeac990],
      [-0.091, 1.681, 0.593, 0.97, 0.035, 0xffe4af],
      [0.623, 1.462, 0.599, 0.728, -0.05, 0xc5b284],
    ];
    for (const [u, v, w, h, roll, color] of notices) {
      detail(u, v, 0.142, w, h, 0.035, color, 'vellum', 1, { roll });
      detail(u, v + h * 0.399, 0.165, 0.062, 0.053, 0.053, brass, 'metal', 2);
      detail(u + w * 0.249, v - h * 0.316, 0.162, 0.086, 0.052, 0.082, 0xbe4524, 'plain', 2, { geometry: drum, pitch: PI / 2 });
    }
    detail(0.661, 2.055, 0.15, 0.568, 0.147, 0.084, 0xc5893f, 'metal', 2);
    for (const f of [-1, 1]) detail(0.66 + f * 0.19, 2.061, 0.201, 0.057, 0.058, 0.029, 0x645645, 'metal', 3);
  }
  // A small oil lamp above each fitting lights both the stonework and its
  // pages. The caps sit safely above head height.
  detail(0, 3.361, 0.151, 0.078, 0.103, 0.406, wrought, 'metal');
  detail(0, 3.242, 0.316, 0.055, 0.257, 0.054, wrought, 'metal');
  detail(0, 2.886, 0.315, 0.314, 0.434, 0.286, 0xffc46a, 'lantern', 1, { light: true });
  for (const f of [-1, 1]) detail(0, 2.886 + f * 0.236, 0.315, 0.384, 0.076, 0.351, brass, 'metal');
  for (const f of [-1, 1]) detail(f * 0.127, 2.886, 0.456, 0.027, 0.429, 0.024, wrought, 'metal', 2);
}

// Wind-blown flowers take root in the masonry lip at the foot of the
// standards. No separate planters protrude into the bridge landing.
export function gateGreenery(q, id, side, end) {
  if (q.ctx.headless) return;
  const { add } = q;
  const yaw = end < 0 ? PI : 0,
    x = side * 6.536;
  const color = side < 0 ? 0x616fbb : 0xb1a3ef;
  if (end > 0 && side < 0) return;
  const face = end * 4.243;
  ivy(q, id, x, 1.202, face, 1.543, 0.764, yaw, 0x6d8c30);
  if (side > 0 && end < 0) ivy(q, id, x - side * 0.314, 1.248, face + 0.043 * end, 0.972, 0.951, yaw, 0x8eac3e);
  add(x, 1.098, 4.118 * end, 1.289, 0.165, 0.247, 0x6d7d3a, 'grass', 'trim', trim(id, { detail: 2 }));
  for (const s of [-1, 1])
    add(
      x + side * s * 0.323,
      1.293,
      4.184 * end,
      0.854,
      0.66,
      0.363,
      s === 1 ? color : 0xfbd05c,
      'bouquet',
      'trim',
      trim(id, { geometry: bouquet, yaw, detail: s === 1 ? 2 : 3 }),
    );
  const edge = side * 7.245;
  ivy(q, id, edge, 4.124, 4.273 * end, 0.654, side < 0 ? 1.749 : 1.426, yaw, 0x748d39);
  if (end < 0) add(side * 4.076, 0.672, -4.108, 0.541, 0.377, 0.092, 0xa88d65, 'stone', 'trim', trim(id, { detail: 2 }));
}

export const treadEdge = (lower) => (q, id, x, y, z, i, step) => {
  const inset = step * 0.5 - 0.019;
  q.add(
    x + (lower ? inset : 0),
    y - 0.056,
    z + (lower ? 0 : inset),
    2.16,
    0.078,
    0.061,
    0xbb8546,
    'wood',
    'trim',
    trim(id, { detail: 2, yaw: lower ? -PI / 2 : PI }),
  );
};
