import * as T from 'three';
import {
  barrel,
  beamRoof,
  cap,
  door,
  dome,
  drum,
  gold,
  hoop,
  iron,
  oak,
  orb,
  PI,
  spot,
  stairs,
  stone,
  TAU,
  trim,
  porthole,
  wedge,
  wood,
} from './buildings-kit.js';
import { place, vault, walk } from './buildings-place.js';

import { hiveDetails } from './buildings-apiary.js';
import { bouquet } from './architecture-ivy.js';
import { innWall, innArch, knocker, sod, tavernSign, cellarWall, turfBoards } from './buildings-rural-hollow.js';
import { addHollowBanks } from './hollow-supports.js';
import { createHollowHill } from './hollow-hill.js';
import {
  plantMesh,
  graduated,
  fieldstone,
  archStone,
  roundDoor,
  runner,
  raceme,
  shakeCourse,
  fittings,
  lantern,
  floret,
  sprig,
  strawEnds,
  chaff,
  pink,
  bark,
  honey,
  umber,
  brass,
  cutBlock,
} from './buildings-rural-art.js';
import {
  floorboards,
  hearth,
  bartop,
  placeSetting,
  threshingFloor,
  tackRack,
  barnStep,
  wheelwright,
  hayHoist,
  loftWall,
  loft,
  honeyCounter,
  honeyHall,
  honeyWall,
  innCabinet,
  innSill,
} from './buildings-rural-rooms.js';

const purple = [0xe1d7ff, 0xa67dea, 0x7e6fcd, 0xe7c1ff];
function flowerBox(q, parent, x, y, z, palette, yaw = 0, w = 2.3) {
  const { put, ivy } = fittings(q, parent),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const unit = (u, v, n, ...args) => put(x + u * c + n * s, y + v, z - u * s + n * c, ...args);
  for (const h of [-0.12, 0.09]) unit(0, h, 0.215, w + 0.05, 0.075, 0.055, umber, 'wood', { yaw });
  for (const sign of [-1, 1]) {
    unit(sign * w * 0.36, -0.2, 0.06, 0.115, 0.4, 0.34, bark, 'wood', { yaw });
    unit(sign * w * 0.36, -0.06, 0.24, 0.11, 0.235, 0.045, iron, 'metal', { yaw });
  }
  ivy(x + s * 0.24, y + 0.226, z + c * 0.24, w * 0.861, 0.677, yaw, 0x709b35);
  for (let j = -2; j <= 2; j++) {
    unit(j * 0.431, 0.253 + 0.063 * Math.cos(j * 2.3), 0.101, 0.751, 0.636, 0.668, palette[(j + 2) % palette.length], 'bouquet', {
      geometry: bouquet,
      yaw: yaw + j * 0.272,
      roll: 0.093 * j,
      detail: j % 2 ? 2 : 1,
    });
  }
}

function porchVines(q, parent, x, y, z) {
  const { put, ivy } = fittings(q, parent);
  for (const [u, width, drop] of [
    [-2.29, 1.145, 0.673],
    [-1.64, 0.767, 0.492],
    [0.38, 1.128, 0.414],
    [1.61, 1.433, 0.629],
    [2.354, 0.943, 0.911],
  ]) {
    const xx = x + u;
    ivy(xx, y - 0.124, z - 0.046, width, drop, 0, u < 0 ? 0x659534 : 0x4b772d);
    put(xx, y - 0.097, z - 0.145, width * 0.976, drop * 0.613, 0.649, 0x568837, 'bouquet', {
      geometry: runner,
      yaw: 0.154 * Math.sin(u * 1.16),
    });
  }
  for (const [u, h] of [
    [-2.264, 0.734],
    [-1.989, 0.453],
    [1.355, 0.717],
    [1.696, 0.942],
    [1.956, 0.516],
  ]) {
    put(x + u, y - 0.127 - 0.419 * h, z + 0.021, 0.388, h, 0.398, u > 0 ? 0xbd82ec : 0x9662d9, 'bouquet', {
      geometry: raceme,
      roll: 0.127 * Math.sin(u * 12.25),
      detail: h < 0.65 ? 2 : 1,
    });
  }
}

const limestone = [0xd0975d, 0xe3b475, 0xc89663, 0xeaba7a, 0xcca675, 0xb3865c];
function roundLight(q, parent, x, sign) {
  const { put, ivy } = fittings(q, parent);
  const y = 1.94,
    z = 5.658 * sign;
  for (let j = 0; j < 13; j++) {
    const a = (TAU * j) / 13 + 0.12;
    put(
      x + Math.cos(a) * 1.063,
      y + Math.sin(a) * 1.063,
      z,
      0.644,
      0.412 + 0.038 * Math.cos(4.66 * j),
      0.482 + 0.069 * Math.sin(j * 5.14),
      limestone[(j + 6 + sign) % 6],
      'plaster',
      { geometry: archStone, yaw: sign > 0 ? 0 : PI, roll: sign * (a - PI / 2 + 0.025 * Math.sin(j)) },
    );
  }
  put(x, y, sign * 5.647, 1.83, 0.13, 1.83, 0xb36b35, 'casement', { geometry: drum, pitch: PI / 2 });
  put(x, y, sign * 5.726, 1.911, 1.911, 0.307, 0x4c2c1c, 'wood', { geometry: hoop });
  put(x, y, sign * 5.746, 0.094, 1.78, 0.105, umber);
  put(x, y, sign * 5.746, 1.78, 0.094, 0.105, umber);
  put(x, y - 0.5, sign * 5.743, 1.497, 0.089, 0.069, umber);
  for (const n of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const u = n * (0.252 + j * 0.269),
        h = 0.221 + 0.139 * Math.sin(x + n + j * 1.941) ** 2;
      put(x + u, y + 0.045 + h / 2, sign * 5.731, 0.188, h, 0.074, n > 0 ? 0x4a4822 : 0x723b21, 'plain', {
        geometry: drum,
        detail: j ? 3 : 2,
      });
      put(x + u, y + 0.045 + h + 0.057, sign * 5.731, 0.079, 0.114, 0.059, 0x433323, 'plain', {
        geometry: drum,
        detail: j ? 3 : 2,
      });
    }
    put(x + n * 0.456, y - 0.335, sign * 5.736, 0.151, 0.27, 0.068, 0xffca67, 'glow', { geometry: drum, light: n === -1 });
    put(x + n * 0.456, y - 0.147, sign * 5.753, 0.071, 0.131, 0.073, 0xffb449, 'glow', { geometry: sprig, light: false });
  }
  flowerBox(q, parent, x, 0.91, sign * 5.83, x > 0 ? pink : purple, sign < 0 ? PI : 0);
  const side = x > 0 ? -1 : 1;
  const t = x + side * 1.048;
  // A fold of green at the lintel, with the deeper tendrils trailing
  // against the jambs and window boxes on both faces of the pub.
  put(t, 3.652, 5.906 * sign, 1.361, 0.927, 0.756, 0x639923, 'bouquet', {
    geometry: runner,
    yaw: sign > 0 ? 0 : PI,
    roll: side * 0.145,
  });
  put(t + 0.247 * side, 3.182, 5.972 * sign, 0.367, 0.886, 0.358, side < 0 ? 0xe697ba : 0xac77d8, 'bouquet', {
    geometry: raceme,
    roll: -side * 0.169,
    detail: 2,
  });
  if (sign > 0) {
    ivy(x + 1.101 * side, 3.943, 5.61, 1.131, 1.687, 0.019 * side, 0x60952b);
    ivy(x + 2.033 * side, 3.957, 5.661, 1.346, 1.092, -0.044 * side, 0x50882e, 2);
    ivy(x + 1.031 * side, 3.123, 5.851, 0.699, 0.959, 0, 0x689336, 2);
  }
}

// Grass blades, stems and a pair of flowers are one instance. Stems pass
// through the turf, including where the roof bends away under a clump.
const wildflowers = graduated((level) =>
  plantMesh((face) => {
    for (let i = 0; i < [5, 8, 11][level]; i++) {
      const x = 0.387 * Math.sin(i * 17.72),
        z = 0.361 * Math.cos(i * 9.82);
      const r = 0.038 * Math.cos(i * 4.161),
        s = 0.047 * Math.sin(i * 4.161);
      face(
        [x - r, -0.318, z - s],
        [x + r, -0.318, z + s],
        [x + 0.071 * Math.cos(i * 7.22), 0.119 + 0.134 * Math.sin(i * 3.712) ** 2, z + 0.114 * Math.cos(i * 16)],
        0,
        0.389 + 0.419 * Math.sin(i * 4.125) ** 2,
      );
    }
    for (const f of level === 0 ? [1] : [-1, 1]) {
      const x = 0.183 * f,
        y = 0.279 + 0.051 * f,
        z = 0.103 * f;
      const stem = (t, k) => [x * (0.71 + 0.29 * t) + k * 0.009, -0.238 + t * (y + 0.238), z + k * 0.006 * f];
      face(stem(0, -1), stem(0, 1), stem(1, 1), 0, 0.222);
      face(stem(0, -1), stem(1, 1), stem(1, -1), 0, 0.358);
      const radius = 0.086 + 0.014 * f;
      const tilt = 0.958 + 0.286 * f;
      const point = (a, r, v = 0) => {
        const u = radius * r * Math.cos(a),
          w = radius * r * Math.sin(a);
        return [x + u, y + w * Math.cos(tilt) + v * Math.sin(tilt), z - w * Math.sin(tilt) + v * Math.cos(tilt)];
      };
      const centre = point(0, 0),
        pollen = (i) => point((i * TAU) / 3, 0.388, 0.026);
      face(pollen(0), pollen(1), pollen(2), 2, 0, false);
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5;
        const tip = point(a, 1, 0.011);
        face(centre, point(a - 0.59, 0.636, 0.024), tip, 1, 0.212 + 0.071 * i);
        face(centre, tip, point(a + 0.59, 0.636, 0.024), 1, 0.445 + 0.047 * i);
      }
    }
  }),
);
const bloomColors = [0xefad27, 0xf4dfcd, 0xd62c2a, 0xaf6ebe, 0xe86984, 0xf5d345, 0xb9a8ea];
function plantRoof(put, x, y, z, i, detail, pose = {}, color = bloomColors[(i * 11) % bloomColors.length]) {
  const k = 0.739 + 0.279 * Math.sin(i * 7.183) ** 2;
  put(x, y, z, 1.026, k, 0.926, color, 'bouquet', { geometry: wildflowers, detail, yaw: i * 2.386, ...pose });
}
function porchGarden(q, cover) {
  const { put, ivy } = fittings(q, cover);
  for (const f of [-1, 1]) {
    put(-5.14 + f * 2.734, 3.298, 7.47, 0.239, 0.278, 4.59, 0x714928, 'wood', { pitch: 0.14 });
    ivy(-5.14 + f * 2.954, 3.483, 8.447, 1.717, 0.739, (PI / 2) * f, 0x6b9728);
  }
  for (let i = 0; i < 19; i++) {
    const x = -5.14 + 2.456 * Math.sin(i * 4.36),
      z = 7.842 + 1.217 * Math.cos(i * 8.67);
    plantRoof(put, x, 3.762 - (z - 7.4) * 0.14, z, i, i % 3 === 0 ? 1 : 2, { pitch: 0.14, yaw: 0.468 * Math.sin(i) });
  }
}

const red = 0x9e392c,
  white = 0xb4764a,
  yellow = 0xeeae42;
const coneSkirt = new T.CylinderGeometry(0.23, 0.5, 1, 12);
const bank = (() => {
  const shape = new T.Shape();
  shape.moveTo(-0.5, -0.5);
  shape.lineTo(0.5, -0.5);
  shape.lineTo(-0.5, 0.5);
  shape.closePath();
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();

// The cask keeps its collidable drum. A new outer skin carries raised
// metal bands, a recessed wooden lid and a bung.
const staves = new T.LatheGeometry(
  [
    new T.Vector2(0.445, -0.5),
    new T.Vector2(0.478, -0.39),
    new T.Vector2(0.509, -0.14),
    new T.Vector2(0.509, 0.14),
    new T.Vector2(0.478, 0.39),
    new T.Vector2(0.445, 0.5),
  ],
  14,
);
export function cooper(q, x, z, y = 0, k = 1) {
  const parent = barrel(q, x, z, y, k);
  const { put } = fittings(q, parent);
  put(x, y + 0.6 * k, z, k, 1.192 * k, k, 0xae6f42, 'panel', { geometry: staves, detail: 2 });
  for (const height of [0.13, 0.6, 1.07]) {
    const w = (height === 0.6 ? 1.069 : 1.016) * k;
    put(x, y + k * height, z, w, 0.085 * k, w, 0x514c49, 'metal', { geometry: drum, detail: 2 });
    for (const a of [-0.93, 0, 0.93])
      put(
        x + 0.495 * w * Math.sin(a),
        y + k * height,
        z + 0.495 * w * Math.cos(a),
        0.052 * k,
        0.053 * k,
        0.044 * k,
        0xaba097,
        'metal',
        { geometry: sprig, detail: 2 },
      );
  }
  put(x, y + 1.202 * k, z, 0.899 * k, 0.047 * k, 0.899 * k, umber, 'wood', { geometry: drum });
  put(x, y + 1.234 * k, z, 0.808 * k, 0.021 * k, 0.808 * k, bark, 'plank', { geometry: drum });
  put(x - 0.194 * k, y + 1.257 * k, z, 0.112 * k, 0.062 * k, 0.112 * k, 0x9c805a, 'wood', { geometry: drum, detail: 2 });
  return parent;
}

function slider(q, owner, f, s) {
  const { put } = fittings(q, owner);
  const face = 9.392 * f;
  // Scuffed individual boards sit just under the diagonal brace.
  for (let j = 0; j < 10; j++) {
    const x = 4.24 * s + (j - 4.5) * 0.341;
    put(x, 1.942, face, 0.329, 3.669, 0.043, [0xb04939, 0x9d372d, 0xb6503b, 0xbc543d, 0x993126][j % 5], 'panel');
  }
  for (const x of [2.71, 5.81]) {
    put(x * s, 3.969, 9.596 * f, 0.22, 0.529, 0.104, 0x857970, 'metal');
    for (const y of [3.774, 4.098]) put(x * s, y, 9.654 * f, 0.092, 0.081, 0.054, 0xcab5a1, 'metal', { geometry: sprig });
  }
  for (const y of [0.227, 3.654]) {
    put(4.24 * s, y, 9.459 * f, 3.741, 0.192, 0.096, 0xb95b43);
    for (const x of [2.621, 5.859])
      put(x * s, y, 9.519 * f, 0.078, 0.078, 0.043, 0x54545c, 'metal', { geometry: drum, pitch: PI / 2, detail: 2 });
  }
  const latch = 2.719 * s;
  put(latch, 1.62, 9.501 * f, 0.26, 0.678, 0.063, 0x87786b, 'metal');
  put(latch, 1.62, 9.572 * f, 0.065, 0.434, 0.108, 0x181922, 'metal');
  for (const d of [-1, 1]) {
    put(latch, 1.62 + d * 0.206, 9.541 * f, 0.087, 0.085, 0.167, 0x443d3b, 'metal');
    put(latch, 1.62 + d * 0.271, 9.542 * f, 0.058, 0.063, 0.03, 0xc29e72, 'metal', { geometry: sprig });
  }
}

function barnTruss(q, side, slope, f) {
  const wall = fittings(q, side),
    rafter = fittings(q, slope);
  wall.put(f * 6.55, 0.33, 0, 0.162, 0.678, 17.94, 0xae8e72, 'stone');
  // A hand-set plinth with staggered courses on the side exposed to rain.
  for (let row = 0; row < 2; row++) {
    const n = row ? 18 : 19,
      step = 17.87 / n;
    for (let i = 0; i < n; i++) {
      const z = (i + 0.5 - n * 0.5) * step;
      const sand = [0xd0b799, 0xba9b7b, 0xb79d89, 0xc8ae8c, 0xb9a28b][(i * 13 + row) % 5];
      wall.put(6.475 * f, 0.157 + 0.324 * row, z, step + 0.02, 0.343, 0.413, sand, 'plaster', {
        geometry: fieldstone,
        yaw: (PI * f) / 2,
        detail: 2,
      });
    }
  }
  wall.put(f * 6.534, 3.658, 0, 0.287, 0.286, 18.18, 0x783f2a);
  wall.put(f * 6.497, 0.678, 0, 0.258, 0.095, 17.93, 0x714128);
  wall.put(f * 6.106, 0.397, 0, 0.149, 0.791, 17.527, 0x85522b, 'plank');
  wall.put(f * 6.097, 3.771, 0, 0.299, 0.304, 17.972, 0x7e492a);
  for (const z of [-6.38, -2.12, 2.07, 6.211]) {
    const upper = 2.751;
    wall.rail([f * 6.138, upper - 0.992, z - 1.963], [f * 6.138, upper + 0.859, z + 1.938], 0.176, 0x69381f);
    wall.rail([f * 6.138, upper + 0.859, z - 1.963], [f * 6.138, upper - 0.992, z + 1.938], 0.176, 0x744426);
  }
  rafter.put(f * 6.957, 3.521, 0, 0.199, 0.317, 19.36, 0x88502e);
  const slopeX = Math.cos(0.906),
    slopeY = Math.sin(0.906);
  for (let j = 0; j < 7; j++) {
    const u = (j - 3) * 0.624;
    const tint = [0x725041, 0x73574a, 0x684839, 0x705042][j % 4];
    rafter.put(
      f * (5.59 + slopeX * u + slopeY * 0.139),
      5.22 - slopeY * u + slopeX * 0.139,
      ((j % 2) - 0.5) * 0.082,
      0.67,
      0.119,
      19.17,
      tint,
      'wood',
      { geometry: shakeCourse, roll: -0.906, yaw: f === 1 ? 0 : PI, detail: 2, trim: true },
    );
  }
  for (const z of [-8.5, -4.33, -0.03, 4.24, 8.5]) {
    wall.put(f * 6.106, 1.897, z, 0.297, 3.803, 0.289, 0x825030);
    if (Math.abs(z) < 0.1 || (z > 4 && z < 5)) {
      wall.put(f * 5.875, 2.985, z, 0.568, 0.129, 0.139, bark);
      lantern(q, f * 5.723, 2.574, z, side);
    }
    rafter.rail([f * 6.238, 3.651, z], [f * 4.126, 6.706, z], 0.232);
    rafter.rail([f * 4.126, 6.706, z], [0, 8.562, z], 0.232);
    rafter.put(f * 2.069, 6.631, z, 4.239, 0.249, 0.249, 0x795034);
    rafter.rail([f * 3.791, 6.646, z], [f * 1.774, 7.739, z], 0.17);
    rafter.rail([f * 5.409, 4.979, z], [f * 3.91, 6.636, z], 0.19);
    if (f > 0) rafter.put(0, 7.648, z, 0.281, 2.027, 0.271, 0x774831);
  }
  for (const z of [-6.221, -1.893, 2.006, 6.154]) {
    const x = f * 6.584;
    wall.put(x, 2.367, z, 0.104, 1.739, 2.294, 0x612b21);
    for (let j = -2; j <= 2; j++)
      wall.put(x + f * 0.074, 2.396 + 0.211 * j, z, 0.153, 0.141, 1.953, 0x803b26, 'wood', { roll: f * 0.392 });
    for (const n of [-1, 1]) {
      wall.put(x + f * 0.122, 2.376 + 0.74 * n, z, 0.212, 0.184, 2.41, bark);
      wall.put(x + f * 0.095, 2.366, z + 1.012 * n, 0.182, 1.458, 0.184, bark);
    }
  }
}

export function bale(q, x, y, z, k = 1) {
  const a = q.add(x, y + 0.53 * k, z, 1.81 * k, 1.06 * k, 1.23 * k, 0xdeae4d, 'thatch', 'prop', { visualGeometry: cutBlock });
  const { put } = fittings(q, a);
  for (const f of [-1, 1]) {
    put(x, y + 1.027 * k, z + f * 0.468 * k, 1.731 * k, 0.224 * k, 0.331 * k, 0xf3be56, 'plain', {
      geometry: strawEnds,
      detail: 2,
    });
    put(x, y + 0.529 * k, z + f * 0.627 * k, 1.604 * k, 0.891 * k, 0.025 * k, f > 0 ? 0xe3ab4e : 0xc88e2f, 'bouquet', {
      geometry: chaff,
      yaw: f > 0 ? 0 : PI,
      detail: f > 0 ? 2 : 3,
    });
    put(x + f * 0.918 * k, y + 0.522 * k, z, 1.121 * k, 0.883 * k, 0.028 * k, 0xd29a3d, 'bouquet', {
      geometry: chaff,
      yaw: (f * PI) / 2,
      detail: 2,
    });
  }
  for (const dx of [-0.54, 0.54]) {
    put(x + dx * k, y + 0.708 * k, z + 0.661 * k, 0.124 * k, 0.083 * k, 0.065 * k, 0xc4893d, 'weave', {
      geometry: sprig,
      detail: 2,
    });
    put(x + (dx + 0.054) * k, y + 0.643 * k, z + 0.649 * k, 0.031 * k, 0.192 * k, 0.039 * k, 0x92612e, 'wood', {
      roll: 0.626,
      detail: 2,
    });
    q.add(
      x + dx * k,
      y + 0.53 * k,
      z,
      0.069 * k,
      1.098 * k,
      1.302 * k,
      0x885122,
      'wood',
      'trim',
      trim(a, { geometry: cutBlock }),
    );
  }
}
export function barn(q) {
  const { add, beam } = q;
  q.room(6.48, 9.01, 6.69, 4.05);
  const floor = q.base();
  threshingFloor(q, floor);
  // Four main roof slopes, with short return hips on the gambrel faces.
  for (const f of [-1, 1]) {
    const side = add(6.34 * f, 1.97, 0, 0.32, 3.94, 17.82, red, 'panel');
    for (let i = -2; i <= 2; i++) add(6.41 * f, 1.93, i * 4.12, 0.29, 3.86, 0.28, 0x6e3828, 'wood', 'trim', trim(side));
    const gambrel = add(5.59 * f, 5.22, 0, 4.36, 0.26, 19.24, 0x70453a, 'slate', 'roof', { roll: -f * 0.906 });
    barnTruss(q, side, gambrel, f);
    if (f > 0) hayHoist(q, gambrel);
    const z = f * 8.86;
    for (const s of [-1, 1]) {
      const panel = add(4.36 * s, 1.97, z, 4.23, 3.94, 0.34, red, 'panel');
      const face = 9.23 * f;
      slider(q, panel, f, s);
      if (f < 0) {
        if (s < 0) tackRack(q, panel, s);
        else wheelwright(q, panel);
      }
      add(s * 6.211, 0.357, z + f * 0.232, 0.693, 0.721, 0.328, 0xdbc7a5, 'stone', 'trim', trim(panel));
      add(4.24 * s, 1.97, face, 3.68, 3.95, 0.29, 0xb54532, 'panel', 'trim', trim(panel));
      for (const k of [-1, 1]) {
        add(4.24 * s + 1.82 * k, 1.97, face + 0.16 * f, 0.19, 3.94, 0.11, 0x753427, 'wood', 'trim', trim(panel));
        add(4.24 * s, 1.97 + 1.87 * k, face + 0.16 * f, 3.8, 0.2, 0.11, 0x753427, 'wood', 'trim', trim(panel));
      }
      beam([2.47 * s, 0.15, face + 0.217 * f], [6.01 * s, 3.79, face + 0.217 * f], 0.14, 0xd5734d, 'wood', 'trim', trim(panel));
      const panel2 = add(s * 2.76, 5.41, z, 3.12, 2.94, 0.31, red, 'panel');
      const gable = fittings(q, panel2);
      gable.put(s * 1.283, 5.688, f * 8.637, 0.225, 2.023, 0.19, 0xb47949);
      gable.put(s * 2.841, 6.568, f * 8.658, 3.21, 0.191, 0.174, 0x83472c);
      if (f < 0) loftWall(q, panel2, s);
      beam([s * 4.34, 6.94, z + 0.78 * f], [s * 6.9, 3.55, z + 0.78 * f], 0.19, white, 'wood', 'trim', trim(panel2));
      add(s * 5.38, 5.39, z, 2.18, 2.94, 0.32, red, 'panel', 'trim', trim(panel2, { geometry: bank, yaw: s > 0 ? 0 : PI }));
      add(s * 2.08, 5.67, z + f * 0.31, 1.25, 1.74, 0.15, 0x86442d, 'panel', 'trim', trim(panel2));
      add(s * 1.19, 5.71, z + 0.41 * f, 0.17, 2.19, 0.14, white, 'wood', 'trim', trim(panel2));
      for (const k of [-1, 1]) {
        add(s * 2.08, 5.67 + k * 0.772, z + f * 0.422, 1.31, 0.157, 0.128, 0xb67848, 'wood', 'trim', trim(panel2));
        add(s * 2.08, 5.67 + k * 0.631, z + f * 0.511, 0.59, 0.084, 0.06, 0x503f34, 'metal', 'trim', trim(panel2));
      }
      add(s * 1.92, 5.7, z + 0.47 * f, 1.17, 0.15, 0.14, oak, 'wood', 'trim', trim(panel2, { roll: s * 0.87 }));
    }
    const lintel = add(0, 4.34, z, 2.5, 0.8, 0.32, red, 'panel');
    add(0, 4.11, z + 0.54 * f, 12.5, 0.2, 0.25, 0x8a8179, 'metal', 'trim', trim(lintel));
    add(0, 4.71, z + 0.27 * f, 3.12, 0.13, 0.49, white, 'wood', 'trim', trim(lintel));
    add(0, 4.691, z - f * 0.211, 2.811, 0.108, 0.326, 0xad7142, 'wood', 'trim', trim(lintel));
    add(0, 6.71, z + 0.33 * f, 3.04, 0.14, 0.31, white, 'wood', 'trim', trim(lintel));
    for (const s of [-1, 1]) {
      add(2.17 * s, 3.873, 9.51 * f, 0.106, 0.152, 1.132, umber, 'wood', 'trim', trim(lintel));
      lantern(q, s * 2.17, 3.512, z + 1.073 * f, lintel);
      for (let j = 0; j < 4; j++)
        add(
          (0.677 + j * 1.412) * s,
          4.102,
          z + f * 0.685,
          0.102,
          0.112,
          0.058,
          0xb8aba0,
          'metal',
          'trim',
          trim(lintel, { geometry: sprig, detail: 2 }),
        );
    }
    const top = add(0, 7.84, z, 9.09, 1.86, 0.35, red, 'panel', 'wall', { geometry: wedge });
    add(0, 6.82, z, 2.56, 0.55, 0.31, red, 'panel');
    for (const s of [-1, 1])
      beam([0, 8.74, z + 0.64 * f], [s * 4.65, 6.81, z + 0.64 * f], 0.15, white, 'wood', 'trim', trim(top));
    door(q, 0, 9 * f, 0, f > 0 ? 0 : PI);
  }
  beamRoof(q, 0, 0, 9, 19.24, 6.81, 1.99, 0x795043);
  add(0, 8.84, 0, 0.28, 0.21, 19.34, iron, 'metal', 'roof');
  add(0, 4.02, 7.41, 6.96, 0.27, 3.03, 0x865432, 'plank', 'floor');
  bale(q, -0.45, 4.16, 7.94, 1.06);
  bale(q, 1.47, 4.16, 7.76);
  bale(q, 0.28, 5.28, 7.87, 0.79);
  const winch = add(0, 7.52, 9.71, 0.3, 0.38, 2.61, oak, 'wood', 'pillar');
  beam([0, 6.98, 9.12], [0, 7.49, 10.91], 0.21, oak, 'wood', 'trim', trim(winch));
  add(0, 7.12, 10.85, 0.52, 0.21, 0.52, iron, 'metal', 'trim', trim(winch, { geometry: drum, roll: PI / 2 }));
  add(0, 6.25, 10.89, 0.076, 1.77, 0.09, 0xd3ae66, 'wood', 'trim', trim(winch));
  add(0, 5.28, 10.89, 0.37, 0.37, 0.13, iron, 'metal', 'trim', trim(winch, { geometry: hoop }));
  const deck = add(0, 3.91, -5.89, 12.68, 0.28, 6.11, wood, 'plank', 'floor');
  loft(q, deck);
  for (const x of [-4.6, 4.6]) {
    const post = add(x, 1.88, -3.11, 0.36, 3.76, 0.36, oak, 'wood', 'pillar');
    const { put, rail } = fittings(q, post);
    put(x, 0.326, -3.11, 0.509, 0.642, 0.531, 0xc5a280, 'stone');
    for (const s of [-1, 1]) rail([x, 2.701, -3.11], [x + 1.018 * s, 3.722, -3.11], 0.18);
    lantern(q, x, 2.67, -2.704, post);
  }
  stairs(q, { x: -3.77, z: 3.47, dz: -1, n: 18, run: 6.3, height: 4.05, width: 2, dress: barnStep });
  for (const y of [0, 1.06]) for (const z of [1.66, 3.05, 4.44]) bale(q, 4.34, y, z);
  bale(q, 3.14, 4.05, -6.66);
  bale(q, 1.27, 4.05, -6.66);
  cooper(q, -4.12, 6.58, 0, 1.18);
  spot(q, 2.27, -4.69, 4.05);
  spot(q, 0, 2.88);
}

// The apiary cupola has recessed glazing above a second band of shingles.
// The eight rafters follow the facets of the lower yellow walls.
function honeyRoof(q, roof, turret, top) {
  const eave = fittings(q, roof),
    gallery = fittings(q, turret),
    tip = fittings(q, top);
  gallery.put(0, 5.963, 0, 7.92, 0.917, 7.92, 0x765145, 'slate', { geometry: coneSkirt });
  gallery.put(0, 5.527, 0, 7.968, 0.164, 7.968, 0x633920, 'wood', { geometry: drum });
  gallery.put(0, 6.253, 0, 4.536, 0.317, 4.536, 0xe7ad53, 'wood', { geometry: drum });
  gallery.put(0, 7.575, 0, 4.57, 0.185, 4.57, bark, 'wood', { geometry: drum });
  tip.put(0, 7.656, 0, 5.31, 0.179, 5.31, umber, 'wood', { geometry: drum });
  tip.put(0, 9.519, 0, 0.865, 0.28, 0.865, honey, 'metal', { geometry: drum });
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      s = Math.sin(a),
      c = Math.cos(a),
      b = a + PI / 8;
    gallery.put(2.022 * s, 6.84, 2.022 * c, 1.601, 1.222, 0.107, 0x494041, 'glass', { yaw: a });
    gallery.put(2.113 * s, 6.862, 2.113 * c, 0.091, 1.322, 0.115, 0xa56b33, 'wood', { yaw: a });
    gallery.put(2.113 * s, 7.163, 2.113 * c, 1.625, 0.087, 0.114, 0x734424, 'wood', { yaw: a });
    gallery.put(2.194 * Math.sin(b), 6.851, 2.194 * Math.cos(b), 0.317, 1.442, 0.317, 0xf3ad3d, 'wood', { yaw: b });
    gallery.put(2.186 * Math.sin(b), 7.434, 2.186 * Math.cos(b), 0.427, 0.187, 0.411, 0xb8722d, 'wood', { yaw: b });
    gallery.put(3.619 * s, 5.406, 3.619 * c, 0.329, 0.349, 0.49, 0x905823, 'wood', { yaw: a });
    for (const r of [2.91, 6.13]) {
      const u = r > 4 ? eave : gallery;
      u.put(r * s, r > 4 ? 3.493 : 5.627, r * c, 0.234, 0.251, 0.498, bark, 'wood', { yaw: a });
    }
  }
  for (let j = 0; j < 5; j++) {
    const y = 3.537 + 0.388 * j,
      w = 12.45 - (y - 3.455) * 2.91 + 0.281;
    eave.put(0, y, 0, w, 0.083, w, j === 0 ? 0x59311c : 0x513327, 'wood', { geometry: drum });
  }
  for (let j = 0; j < 3; j++) {
    const w = 5.185 - 1.118 * j;
    tip.put(0, 7.695 + 0.458 * j, 0, w, 0.079, w, 0x60371d, 'wood', { geometry: drum });
  }
}
function honeyPorch(q, parent, side) {
  const { put, rail } = fittings(q, parent);
  const f = side;
  for (const s of [-1, 1]) {
    const rim = s * 2.37;
    put(1.178 * s, 3.714, 5.95 * f, 2.611, 0.189, 2.21, 0x764132, 'slate', { roll: -s * 0.349 });
    rail([0, 4.18, 7.066 * f], [rim, 3.291, 7.066 * f], 0.204);
    rail([rim, 3.307, 6.89 * f], [rim, 2.35, 5.18 * f], 0.181);
    put(rim, 3.299, 6.056 * f, 0.214, 0.196, 2.11, umber);
    put(s * 1.66, 3.199, 6.783 * f, 0.044, 0.55, 0.044, iron, 'metal');
    for (let j = 0; j < 6; j++) {
      const d = 0.482 - 0.0122 * j * j;
      put(s * 1.66, 2.72 + j * 0.083, 6.783 * f, d, 0.102, d, j % 2 ? honey : 0xe7a543, 'weave', { geometry: drum });
    }
    put(s * 1.66, 2.779, 7.003 * f, 0.098, 0.081, 0.075, umber);
  }
  put(0, 4.221, 6 * f, 0.238, 0.191, 2.43, bark);
}

function hive(q, x, z) {
  const y = q.floor(x, z);
  const b = q.add(x, y + 0.39, z, 1.53, 0.78, 1.54, oak, 'plank', 'prop');
  const { put } = fittings(q, b);
  put(x, y + 0.716, z, 1.739, 0.182, 1.741, 0x9d6030);
  for (const f of [-1, 1]) {
    for (const s of [-1, 1]) {
      put(x + 0.722 * f, y + 0.343, z + 0.725 * s, 0.204, 0.736, 0.201, bark);
      put(x + 0.709 * f, y + 0.718, z + 0.873 * s, 0.081, 0.072, 0.042, iron, 'metal', { geometry: sprig, detail: 2 });
    }
    put(x, y + 0.33, z + 0.776 * f, 1.255, 0.59, 0.049, 0x432d23, 'panel');
    put(x + 0.773 * f, y + 0.33, z, 0.049, 0.591, 1.286, 0x432d23, 'panel');
    put(x, y + 0.538, z + 0.787 * f, 1.373, 0.119, 0.073, umber);
  }
  hiveDetails(put, x, y, z, -0.457 + 0.202 * Math.sin(x));
}

function honeyWindow(q, panel, a, i) {
  const s = Math.sin(a),
    c = Math.cos(a),
    { put, ivy } = fittings(q, panel);
  const at = (u, y, r, w, h, d, tint, material = 'wood', opts = {}) =>
    put(s * r + c * u, y, c * r - s * u, w, h, d, tint, material, { yaw: a, ...opts });
  at(0, 0.33, 5.102, 4.2, 0.633, 0.22, 0xd5b690, 'stone');
  at(0, 2.06, 5.067, 1.369, 1.539, 0.122, 0xf4a742, 'glass');
  for (const f of [-1, 1]) {
    at(f * 0.583, 2.07, 5.131, 0.149, 1.519, 0.196, umber);
    at(0, 2.07 + f * 0.726, 5.147, 1.541, 0.151, 0.236, bark);
    at(0, 2.055, 5.157, 0.052, 1.714, 0.069, umber, 'wood', { roll: f * 0.642 });
    for (const n of [-1, 1]) {
      at(0.254 * n, 2.058 + n * f * 0.319, 5.157, 0.04, 0.826, 0.047, umber, 'wood', { roll: f * 0.642, detail: 2 });
    }
  }
  honeyWall(at, i);
  // A second sill and panes make these visible from inside too.
  at(0, 2.06, 4.732, 1.404, 1.557, 0.089, 0xcd843d, 'casement');
  for (const f of [-1, 1]) {
    at(f * 0.661, 2.06, 4.678, 0.113, 1.589, 0.151, bark);
    at(0, 2.06 + f * 0.738, 4.678, 1.503, 0.114, 0.148, umber);
  }
  if (i === 1 || i === 7) {
    const sign = i === 1 ? -1 : 1;
    ivy(s * 5.16 + sign * 0.951 * c, 3.46, c * 5.16 - sign * 0.951 * s, 0.694, 1.981, a);
    ivy(s * 5.16 - sign * 0.733 * c, 1.44, c * 5.16 + sign * 0.733 * s, 0.829, 0.96, a, 0x5f8131);
    at(sign * 0.758, 0.661, 5.286, 1.253, 0.987, 0.744, 0xffe597, 'bouquet', { geometry: bouquet, roll: sign * 0.23 });
    at(sign * 1.322, 1.464, 5.21, 0.681, 0.907, 0.784, 0xfcd889, 'bouquet', {
      geometry: bouquet,
      roll: -sign * 0.571,
      detail: 2,
    });
    for (let j = 0; j < 9; j++) {
      const u = sign * (0.932 + 0.142 * Math.sin(j * 3.64));
      at(u, 0.89 + j * 0.256, 5.196, 0.417, 0.366, 0.284, j % 2 ? 0x698d27 : 0x4c7932, 'grass', { geometry: sprig, roll: j });
      at(u + 0.036, 1 + j * 0.251, 5.351, 0.23, 0.221, 0.134, j % 3 ? 0xfff4d7 : 0xf4cf88, 'plain', {
        geometry: floret,
        roll: j,
      });
    }
  }
}
export function apiary(q) {
  const { add } = q;
  q.room(4.98, 4.98, 3.45);
  const floor = q.base(10, 10, 0xad7742, 'plank');
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      s = Math.sin(a),
      c = Math.cos(a);
    if (i !== 0 && i !== 4) {
      const panel = add(s * 4.89, 1.81, c * 4.89, 4.14, 3.62, 0.26, 0xedb14a, 'panel', 'wall', { yaw: a });
      honeyWindow(q, panel, a, i);
    } else {
      const b = add(s * 4.89, 3.36, c * 4.89, 4.1, 0.52, 0.31, oak, 'wood', 'wall', { yaw: a });
      for (const x of [-1.7, 1.7]) {
        add(x, 3.201, c * 5.083, 0.147, 0.126, 0.589, bark, 'wood', 'trim', trim(b));
        add(x, 2.972, c * 5.232, 0.046, 0.472, 0.049, iron, 'metal', 'trim', trim(b));
        lantern(q, x, 2.39, c * 5.23, b);
      }
      door(q, 0, c * 5, 0, a);
      if (i === 0) honeyPorch(q, b, 1);
    }
    const p = a + PI / 8;
    const post = add(Math.sin(p) * 5.21, 1.79, Math.cos(p) * 5.21, 0.31, 3.58, 0.31, oak, 'wood', 'pillar', { yaw: p });
    add(Math.sin(p) * 5.21, 0.24, Math.cos(p) * 5.21, 0.55, 0.48, 0.55, stone, 'stone', 'trim', trim(post, { yaw: p }));
  }
  const roof = add(0, 4.61, 0, 12.45, 2.31, 12.45, 0x624340, 'slate', 'roof', { geometry: coneSkirt });
  add(0, 3.5, 0, 12.63, 0.2, 12.63, 0x7b4a34, 'wood', 'trim', trim(roof, { geometry: drum }));
  const turret = add(0, 6.48, 0, 4, 2.43, 4, yellow, 'panel', 'pillar', { geometry: drum });
  const roofCap = add(0, 8.65, 0, 5.21, 2.13, 5.21, 0x734637, 'tile', 'roof', { geometry: cap });
  honeyRoof(q, roof, turret, roofCap);
  honeyHall(q, floor, roof);
  add(0, 9.87, 0, 0.44, 0.59, 0.44, gold, 'metal', 'trim', trim(turret, { geometry: orb }));
  for (const f of [-1, 1]) {
    const counter = add(f * 3.14, 0.51, 0, 1.19, 1.02, 4.06, 0x834635, 'plank', 'prop');
    honeyCounter(q, counter, f);
  }
  for (const x of [4.8, 7.2, 9.6]) hive(q, x, 8.1);
  spot(q, 0, 0);
}

export function inn(q, trees) {
  const { add, beam } = q;
  q.room(7.32, 5.51, 3.74);
  const wings = [], banks = [];
  const floor = q.base();
  for (const f of [-1, 1]) {
    const side = add(f * 7.27, 1.94, 0, 0.44, 3.88, 10.98, 0xd3a872, 'stone', 'wall', {
      visualMat: f < 0 ? 'cellarWest' : 'cellarEast',
    });
    cellarWall(q, side, f, false);
    const supports = addHollowBanks(q, f);
    wings.push(supports.wing);
    banks.push(supports.bank);
    innCabinet(q, side, f);
    add(6.969 * f, 0.594, 0, 0.131, 1.18, 10.83, 0x8a5332, 'panel', 'trim', trim(side));
    add(6.936 * f, 1.227, 0, 0.22, 0.087, 10.84, umber, 'wood', 'trim', trim(side));
    for (const z of [-3.6, 0, 3.6]) {
      add(6.91 * f, 1.89, z, 0.34, 3.78, 0.38, oak, 'wood', 'trim', trim(side));
      add(6.45 * f, 3.23, z, 0.22, 1.61, 0.25, oak, 'wood', 'trim', trim(side, { roll: f * 0.72 }));
      lantern(q, 6.63 * f, 2.17, z, side);
    }
    for (const n of [-1, 1]) {
      const z = f * 5.31;
      const w = add(n * 4.49, 1.94, z, 5.73, 3.88, 0.42, 0xc18e54, 'stone', 'wall', {
        visualMat: f < 0 ? 'cellarBack' : 'cobble',
      });
      if (f < 0) cellarWall(q, w, n, true);
      const windowX = n > 0 ? 5.56 : -4.38;
      if (f > 0) roundLight(q, w, windowX, f);
      if (n > 0 || f > 0) {
        porthole(q, windowX, 1.94, f * 5.01, f < 0 ? 0 : PI, 0.87, w, 0xdf9440);
        innSill(q, w, windowX, f);
      }
      innWall(q, w, n, f);
      if (f > 0) add(windowX, 0.91, f * 5.83, 2.31, 0.29, 0.43, wood, 'wood', 'trim', trim(w));
    }
    const a = add(0, 3.79, f * 5.31, 3.63, 0.6, 0.5, 0xd2b485, 'stone');
    vault(q, 0, 2.18, f * 5.32, 3.26, 1.47, 0.42, 0xccaa78, a);
    innArch(q, a, f);
    door(q, 0, 5.57 * f, 0, f > 0 ? 0 : PI);
  }
  // The board courses are exposed to daylight when the living roof breaks away.
  const ceiling = add(0, 3.92, 0, 15.8, 0.41, 11.93, 0x81502c, 'wood', 'roof', { visualMat: 'innDeck' });
  turfBoards(q, ceiling);
  const turf = add(0, 4.32, 0, 16.18, 0.52, 12.34, 0x719937, 'grass', 'roof', { render: false });
  const mound = add(0, 5.06, 0, 15.66, 1.84, 11.94, 0x759e39, 'grass', 'roof', { geometry: dome, render: false });
  // All six solids keep their damage IDs. One continuous surface covers
  // the roof and the curved banks, including the return at the back.
  if (q.ctx.destruction.parts) q.ctx.hollowHill = createHollowHill(q, { wings, banks, turf, mound });
  floorboards(q, floor, ceiling);
  tavernSign(q, ceiling);
  const oakRoot = q.point(-2.61, 0, -1.41);
  trees.push({ kind: 'oak', moundId: mound, x: oakRoot.x, z: oakRoot.z, baseY: oakRoot.y, height: 17.99, spread: 7.17 });
  const a = add(-5.76, 3.42, -3.4, 1.42, 6.84, 1.41, 0x897364, 'stone', 'pillar');
  add(-5.76, 6.73, -3.4, 1.67, 0.31, 1.67, 0xa18b73, 'stone', 'trim', trim(a));
  add(-5.76, 6.91, -3.4, 1.12, 0.13, 1.12, 0x47382f, 'plain', 'trim', trim(a));
  add(-5.76, 0.86, -2.64, 1.14, 1.51, 0.18, 0x38251d, 'plain', 'trim', trim(a));
  add(-5.76, 1.73, -2.61, 1.84, 0.26, 0.54, oak, 'wood', 'trim', trim(a));
  add(-5.76, 0.18, -2.47, 1.74, 0.36, 0.67, 0xa49b8b, 'stone', 'trim', trim(a));
  hearth(q, a);
  for (const z of [-3.51, 0, 3.51]) add(0, 3.59, z, 14.15, 0.32, 0.34, oak, 'wood', 'trim', trim(ceiling));
  // A sturdy circular oak door, swung out to frame the entrance.
  const swing = 1.17,
    s = Math.sin(swing),
    c = Math.cos(swing);
  const doorPanel = add(2.37, 1.79, 7.14, 3.18, 0.22, 3.18, 0x1f5944, 'panel', 'prop', {
    geometry: drum,
    visualGeometry: roundDoor,
    visualMat: 'wood',
    pitch: PI / 2,
    yaw: -swing,
  });
  add(
    2.37 - 0.11 * s,
    1.79,
    7.14 + 0.11 * c,
    3.29,
    3.29,
    0.18,
    0x2c4e31,
    'wood',
    'trim',
    trim(doorPanel, { geometry: hoop, yaw: -swing }),
  );
  knocker(q, doorPanel, c, s);
  for (const y of [1.03, 2.48]) {
    add(2.37 - 0.16 * s - 0.135 * c, y, 7.14 + 0.16 * c - 0.135 * s, 2.57, 0.204, 0.08, 0x483729, 'metal', 'trim', trim(doorPanel, { yaw: -swing }));
    for (const u of [-1.1, 0.88])
      add(
        2.37 - 0.24 * s + c * u,
        y,
        7.14 + 0.24 * c + s * u,
        0.1,
        0.1,
        0.1,
        gold,
        'metal',
        'trim',
        trim(doorPanel, { geometry: orb }),
      );
  }
  // Split-bar seating keeps a central sightline through the whole room.
  placeSetting(q, 4.52, -1.72);
  placeSetting(q, -4.43, 1.15);
  const counter = add(-3.49, 0.58, -3.3, 2.73, 1.16, 1.24, oak, 'wood', 'prop');
  add(-3.49, 1.17, -3.3, 2.85, 0.12, 1.44, wood, 'plank', 'trim', trim(counter));
  bartop(q, counter);
  cooper(q, 5.92, 3.51);
  cooper(q, 4.88, 3.48);
  // Covered roadside table.
  const picnic = placeSetting(q, -5.37, 7.38, true);
  // Flush paving follows the ground; the road remains a clear, continuous route.
  const terrace = fittings(q, picnic);
  for (let i = -3; i <= 3; i++) {
    for (let j = -2; j <= 2; j++) {
      const x = -5.214 + i * 0.817,
        z = 7.667 + j * 0.813;
      const h = q.floor(x, z);
      terrace.put(x, h - 0.088, z, 0.824, 0.222, 0.827, [0xc99a69, 0xc69c75, 0xc09a72][(i + j + 6) % 3], 'plain', {
        geometry: cutBlock,
      });
    }
  }
  const cover = add(-5.14, 3.46, 7.4, 5.99, 0.31, 4.18, 0x844d2c, 'plank', 'roof', { pitch: 0.14 });
  q.ctx.hollowPorch = cover;
  add(-5.14, 3.65, 7.4, 6.03, 0.23, 4.28, 0x719838, 'grass', 'trim', trim(cover, { geometry: sod, pitch: 0.14 }));
  add(-5.14, 3.28, 9.42, 6.02, 0.32, 0.42, oak, 'wood', 'trim', trim(cover));
  porchGarden(q, cover);
  for (const n of [-2, -1, 0, 1, 2]) {
    add(-5.14 + n * 1.066, 3.312, 7.516, 0.196, 0.21, 4.744, bark, 'wood', 'trim', trim(cover, { pitch: 0.14 }));
  }
  porchVines(q, cover, -5.14, 3.532, 9.666);
  for (const x of [-6.91, -3.51]) {
    add(x, 2.868, 9.09, 0.047, 0.926, 0.049, iron, 'metal', 'trim', trim(cover));
    lantern(q, x, 2.43, 9.09, cover);
  }
  for (const x of [-7.82, -2.48]) {
    const p = add(x, 1.67, 9.24, 0.28, 3.34, 0.28, oak, 'wood', 'pillar');
    beam([x, 2.22, 9.24], [x, 3.36, 7.98], 0.18, oak, 'wood', 'trim', trim(p));
    // Sink a weathered pad below the terrace and collar each post in iron.
    add(x, 0.038, 9.24, 0.562, 0.481, 0.567, 0xa88a62, 'plaster', 'trim', trim(p, { geometry: fieldstone }));
    add(x, 0.324, 9.24, 0.471, 0.171, 0.474, 0xc49b69, 'plaster', 'trim', trim(p, { geometry: fieldstone }));
    add(x, 0.512, 9.24, 0.358, 0.248, 0.358, 0x493f34, 'metal', 'trim', trim(p));
    const { put, ivy } = fittings(q, p);
    for (const y of [0.516, 3.076]) put(x, y, 9.425, 0.094, 0.093, 0.078, 0xb3a88e, 'metal', { geometry: sprig, detail: 2 });
    ivy(x, 3.218, 9.414, 0.397, 1.074, 0, 0x648735, 2);
    beam([x, 2.27, 9.27], [x + (x < -4 ? 1 : -1) * 0.87, 3.3, 9.27], 0.172, bark, 'wood', 'trim', trim(p));
  }
  spot(q, 0, 1.77);
  spot(q, 3.82, 1.31);
}

export function ruralWalks(ctx, footprints, lots) {
  const inn = lots.find((l) => l.style === 'inn');
  const q = place(ctx, footprints, 'inn/terrace', inn.x, inn.z, inn.yaw, inn.y);
  q.reserve(0, 0, 25.34, 11.62);
  q.reserve(0, -7.71, 16.44, 5.57);
  q.reserve(-5.14, 7.4, 6.33, 4.44);
  q.pave(0, 9.31, 3.19, 8.58, 0.14, 1.37);
  q.pave(-4.36, 8.13, 7.42, 4.86, 0, 1.21);
  q.pave(0, -8.3, 3.36, 6.11);
  walk(ctx, footprints, 'inn/approach', [-8.32, 86.44], [-15.77, 86.94], 2.91);
}
