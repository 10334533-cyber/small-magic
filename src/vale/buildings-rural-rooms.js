// Interior fittings for the three rural buildings. Only the tables call
// the shared physical kit. Everything else follows an existing support.
import * as T from 'three';
import { drum, cap, hoop, iron, oak, orb, PI, TAU, table } from './buildings-kit.js';
import { honeyJar, honeySample, beeStamp, honeyGlass } from './buildings-apiary.js';
import { pot } from './architecture-ivy.js';
import {
  fittings,
  lantern,
  floret,
  sprig,
  strawEnds,
  pink,
  bark,
  honey,
  umber,
  brass,
  cutBlock,
  graduated,
  raceme,
} from './buildings-rural-art.js';

// q.base emits one collider per foundation tile in destruction-model.js.
// Clip the finishes to those same bounds so a missing tile leaves an open
// hole even though the other nineteen panels of the room are still intact.
function flooring(q, parent, width = q.l.w, depth = q.l.d) {
  const nx = Math.max(1, Math.ceil(width / 3)),
    nz = Math.max(1, Math.ceil(depth / 3));
  const dx = width / nx,
    dz = depth / nz;
  const tiles = [];
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const centre = i === Math.floor(nx / 2) && j === Math.floor(nz / 2);
      const id = centre ? parent : parent + '/tile-' + i + '-' + j;
      const x = i * dx - width / 2,
        z = j * dz - depth / 2;
      tiles.push({ x, z, put: fittings(q, id).put });
    }
  const at = (x, z) => tiles[Math.floor((x + width / 2) / dx) + nx * Math.floor((z + depth / 2) / dz)];
  // Keep the contact material on the descriptor. The renderer samples the
  // room-aligned variant so grain and joints continue across tile boundaries.
  function cover(x, z, w, d, y, h, tint, mat, visualMat) {
    for (const tile of tiles) {
      const x0 = Math.max(tile.x, x - w / 2),
        x1 = Math.min(tile.x + dx, x + w / 2);
      const z0 = Math.max(tile.z, z - d / 2),
        z1 = Math.min(tile.z + dz, z + d / 2);
      if (x1 - x0 < 0.0001 || z1 - z0 < 0.0001) continue;
      tile.put((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0, tint, mat, { visualMat });
    }
  }
  return { at, cover, dz };
}

// The woven pattern is relative to the complete rug. Each piece keeps the
// original origin and scale, while its vertices occupy only its own tile.
const halfMat = new T.BoxGeometry(0.5, 1, 1).translate(0.25, 0, 0);
const quarterMat = new T.CylinderGeometry(0.5, 0.5, 1, 3, 1, false, 0, PI / 2);

export function floorboards(q, floor, ceiling) {
  if (q.ctx.headless) return;
  const { cover, at, dz } = flooring(q, floor);
  cover(0, 0, 14.026, 10.137, 0.003, 0.018, 0xa9754b, 'cobble', 'flagstone');
  for (const f of [-1, 1]) {
    // The inner pair share the central medallion. A short patterned panel
    // finishes each end, leaving the two pickup positions clear.
    at(0, f).put(0, 0.016, 0, 2 * dz, 0.016, 2.41, 0x973d23, 'rug', { geometry: halfMat, yaw: (-f * PI) / 2, trim: true });
    at(0, 3 * f).put(0, 0.016, (dz + 0.551) * f, 2.41, 0.016, 1.102, 0x973d23, 'rug', { visualMat: 'kilim' });
    cover(0, 5.23 * f, 2.988, 0.536, 0.013, 0.021, 0xc8a479, 'plank', 'decking');
    cover(4.56 * f, 0.17, 3.97, 6.934, 0.013, 0.019, 0x925331, 'plank', 'decking');
    for (const sign of [-1, 1]) cover(4.56 * f + sign * 1.929, 0.17, 0.119, 7.011, 0.027, 0.021, 0x69391d, 'wood', 'decking');
  }
  const light = fittings(q, ceiling);
  for (const z of [-2.49, 2.52]) {
    light.put(0, 3.334, z, 0.058, 0.863, 0.059, iron, 'metal');
    light.put(0, 2.872, z, 1.433, 1.433, 0.077, 0x4b3326, 'metal', { geometry: hoop, pitch: PI / 2 });
    for (let i = 0; i < 6; i++) {
      const x = 0.679 * Math.sin((i * PI) / 3),
        u = z + 0.679 * Math.cos((i * PI) / 3);
      light.put(x, 3.012, u, 0.136, 0.329, 0.136, 0xffcf77, 'plain', { geometry: drum });
      light.put(x, 3.22, u, 0.092, 0.194, 0.093, 0xffc05c, 'glow', { geometry: sprig, light: i === 1 });
      if (i % 2 === 0) light.rail([0, 3.481, z], [x, 2.884, u], 0.031, iron);
    }
  }
  for (const x of [-5.36, -2.64, 0.04, 2.64, 5.36]) light.put(x, 3.68, 0, 0.236, 0.211, 10.133, bark);
  for (const s of [-1, 1]) {
    for (const z of [-3.51, 0.006, 3.51]) {
      light.rail([s * 6.693, 2.538, z], [s * 5.379, 3.513, z], 0.221, 0x734025);
      light.rail([s * 6.682, 2.916, z], [s * 5.138, 3.506, z], 0.147, 0x734025);
    }
    const v = s * 4.506;
    light.put(0.092, 3.349, v, 0.043, 0.594, 0.044, iron, 'metal');
    lantern(q, 0.092, 2.851, v, ceiling);
  }
}
// Short splits, a trivet and curling flames are all owned by the chimney.
export function hearth(q, owner) {
  const { put } = fittings(q, owner),
    x = -5.76;
  for (const f of [-1, 1]) {
    put(x + f * 0.618, 0.992, -2.562, 0.184, 1.376, 0.273, 0x643820);
    put(x + f * 0.533, 0.548, -2.23, 0.088, 0.494, 0.09, iron, 'metal');
    put(x, 0.473, -2.441 + 0.083 * f, 0.151, 1.083, 0.147, 0x4c291f, 'log', { geometry: drum, roll: PI / 2 + f * 0.128 });
    put(x + f * 0.617, 1.994, -2.612, 0.213, 0.311, 0.189, 0xf3a94c, 'plain', { geometry: drum, detail: 2 });
    put(x + f * 0.617, 2.191, -2.612, 0.082, 0.177, 0.071, 0xfabe51, 'glow', { geometry: sprig, light: false, detail: 2 });
  }
  put(x, 0.568, -2.245, 1.136, 0.084, 0.081, 0x40271f, 'metal');
  mantelClock(put, x);
  put(x, 0.979, -2.486, 0.058, 1.241, 1.104, 0x422719, 'firebox', { yaw: PI / 2, light: true });
}

// The door frame and the furniture stay where the walkable shell already
// puts them. Each wall hanging has one real owner, including its contents.
const sectors = (() => {
  const xyz = [];
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10,
      point = (angle, r) => [Math.cos(angle) * r, Math.sin(angle) * r, 0];
    xyz.push(0, 0, 0, ...point(a - 0.078, 0.5), ...point(a + 0.236, 0.5));
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  mesh.computeVertexNormals();
  return mesh;
})();

function dartboard(at, u) {
  const y = 2.245;
  const disc = (r, w, h, tint, mat) => at(u, y, r, w, h, w, tint, mat, { geometry: drum, pitch: PI / 2 });
  disc(0.114, 1.662, 0.212, 0x683d2b, 'wood');
  disc(0.227, 1.377, 0.047, 0x5d2e24, 'wood');
  at(u, y, 0.256, 1.353, 1.353, 0.007, 0xf5d187, 'plain', { geometry: sectors });
  at(u, y, 0.224, 1.517, 1.517, 0.087, 0xd19962, 'weave', { geometry: hoop });
  for (const size of [1.339, 0.779]) at(u, y, 0.267, size, size, 0.022, 0x4c6a44, 'plain', { geometry: hoop });
  disc(0.265, 0.24, 0.034, 0x538053, 'plain');
  disc(0.294, 0.113, 0.033, 0xc23b2a, 'plain');
  for (const [dx, dy] of [
    [0.271, 0.274],
    [-0.077, 0.129],
    [-0.381, -0.112],
  ]) {
    at(u + dx, y + dy, 0.322, 0.021, 0.021, 0.18, 0xe5ac64, 'wood', { pitch: -0.187, detail: 2 });
    at(u + dx, y + dy + 0.021, 0.432, 0.086, 0.091, 0.178, 0xd43d2e, 'cloth', { geometry: sprig, detail: 2 });
  }
  for (const f of [-1, 1]) {
    at(u + f * 1.057, 2.173, 0.077, 0.33, 0.661, 0.116, 0x613b26);
    at(u + f * 1.057, 2.167, 0.144, 0.248, 0.543, 0.024, 0xf3c68b, 'vellum');
    at(u + f * 1.057, 2.447, 0.169, 0.074, 0.067, 0.041, brass, 'metal', { geometry: sprig });
  }
}

// Copper and spice by the hearth, stoneware at the cider end of the room.
function dresser(at, u, cook) {
  const y = cook ? 2.379 : 1.748;
  at(u, y, 0.156, 2.531, 0.137, 0.341, 0x895033);
  for (const sign of [-1, 1]) {
    at(u + sign * 1.047, y - 0.186, 0.149, 0.102, 0.281, 0.191, 0x683b22);
    at(u + sign * 1.047, y - 0.191, 0.22, 0.132, 0.334, 0.118, 0x7d492a, 'wood', { pitch: 0.57 });
    at(u + sign * 1.02, y, 0.338, 0.069, 0.068, 0.042, brass, 'metal', { geometry: sprig, detail: 2 });
  }
  if (cook) {
    for (let i = -1; i <= 1; i++) {
      const x = u + i * 0.662,
        size = i === 0 ? 0.606 : i === 1 ? 0.453 : 0.513;
      at(x, y - 0.091, 0.197, 0.117, 0.197, 0.091, 0x583a2b, 'metal', { geometry: hoop });
      at(x, y - 0.344, 0.176, 0.081, 0.462, 0.079, iron, 'metal', { roll: i * 0.183 });
      at(x + i * 0.039, y - 0.648, 0.136, size, 0.144, size, 0xc27245, 'copper', { geometry: drum, pitch: PI / 2 });
      at(x + i * 0.039, y - 0.648, 0.189, size * 0.791, 0.049, size * 0.788, 0x945134, 'copper', {
        geometry: drum,
        pitch: PI / 2,
      });
      at(x + i * 0.039, y - 0.648, 0.217, size * 0.93, size * 0.927, 0.046, 0xe0994d, 'metal', { geometry: hoop, detail: 2 });
    }
    at(u - 0.555, y + 0.293, 0.17, 0.995, 0.462, 0.316, 0x864525, 'tomes');
    for (let i = 0; i < 3; i++) {
      const x = u + 0.193 + 0.348 * i,
        h = 0.353 - 0.054 * i;
      at(x, y + 0.069 + h / 2, 0.151, 0.277, h, 0.268, i === 0 ? 0x8da357 : 0xaa6645, 'clay', { geometry: pot });
      at(x, y + 0.078 + h, 0.151, 0.183, 0.081, 0.18, 0xaf7646, 'wood', { geometry: drum });
    }
  } else {
    // Glazed plates in a grooved rack and cups on hooks beneath.
    at(u, y + 0.586, 0.051, 2.329, 0.149, 0.083, 0x784632);
    at(u, y + 0.184, 0.268, 2.289, 0.081, 0.071, 0x6b3d27);
    for (let i = -1; i <= 1; i++) {
      const x = u + 0.741 * i;
      at(x, y + 0.389, 0.117, 0.692, 0.095, 0.685, i === 0 ? 0xc87443 : 0xf2cc94, 'clay', {
        geometry: drum,
        pitch: PI / 2 + 0.131,
      });
      at(x, y + 0.389, 0.172, 0.601, 0.591, 0.054, 0x55806c, 'plain', { geometry: hoop, detail: 2 });
      at(x, y + 0.389, 0.197, 0.28, 0.064, 0.28, 0x8b4e2b, 'emblem', { geometry: drum, roll: PI / 2, yaw: -PI / 2 });
      at(x, y + 0.988, 0.111, 0.145, 0.446, 0.103, 0x77462c);
    }
    at(u, y + 1.067, 0.119, 2.297, 0.141, 0.238, 0x75452c);
    for (let i = 0; i < 4; i++) {
      const x = u + (i - 1.5) * 0.48;
      at(x, y + 1.286, 0.143, 0.242, 0.294, 0.263, i === 0 ? 0xac6746 : 0xce9d5f, 'clay', { geometry: drum });
      at(x + 0.117, y + 1.289, 0.152, 0.213, 0.161, 0.059, 0xce9d5f, 'clay', { geometry: hoop, detail: 2 });
    }
  }
}

export function innCabinet(q, side, f) {
  const { put } = fittings(q, side);
  // u runs across the back of the display, r measures out from the wall.
  const at = (u, y, r, w, h, d, tint, mat = 'wood', opts = {}) => {
    const { yaw = 0, ...rest } = opts;
    return put(f * (7.05 - r), y, f * u, w, h, d, tint, mat, { ...rest, yaw: (-f * PI) / 2 + yaw });
  };
  at(0, 0.117, 0.177, 10.173, 0.169, 0.104, 0x683a28);
  for (const u of [-3.6, 0, 3.6]) {
    at(u, 1.25, 0.152, 0.419, 0.105, 0.417, 0x59341e);
    at(u, 3.027, 0.195, 0.474, 0.161, 0.415, 0x6e4124);
    at(u, 1.351, 0.341, 0.092, 0.088, 0.062, brass, 'metal', { geometry: sprig, detail: 2 });
  }
  if (f > 0) {
    dartboard(at, -1.771);
    dresser(at, 1.792, false);
  } else {
    dresser(at, -1.754, true);
    // Brass and cloth on a short rail above the fireplace tools.
    at(1.474, 2.459, 0.103, 1.638, 0.128, 0.157, 0x76462b);
    for (let i = 0; i < 3; i++) {
      const x = 0.911 + i * 0.533;
      at(x, 2.474, 0.179, 0.066, 0.073, 0.313, brass, 'metal');
      at(x, 2.336, 0.182, 0.17, 0.239, 0.085, 0xb27642, 'weave', { geometry: hoop });
      at(x, 1.892, 0.168, 0.425, 0.766 - 0.096 * i, 0.097, [0xc68141, 0x816239, 0xa6532c][i], 'cloth');
      at(x, 1.593 + i * 0.054, 0.221, 0.431, 0.062, 0.047, 0xf7d395, 'cloth', { detail: 2 });
    }
  }
}

export function innSill(q, w, x, f) {
  const { put } = fittings(q, w),
    z = 4.889 * f;
  put(x, 1.033, z, 1.941, 0.141, 0.392, 0x8e5533);
  for (const sign of [-1, 1]) {
    put(x + 0.691 * sign, 0.883, z, 0.147, 0.237, 0.291, 0x5b3523);
    put(x + 0.544 * sign, 1.21, z, 0.243, 0.225, 0.234, 0xcd813e, 'clay', { geometry: pot });
    put(x + 0.544 * sign, 1.342, z, 0.269, 0.303, 0.277, 0x699748, 'grass', { geometry: sprig });
    put(x + 0.544 * sign, 1.487, z - 0.089 * f, 0.197, 0.188, 0.097, sign === 1 ? 0xfdd89b : 0xca5285, 'plain', {
      geometry: floret,
      yaw: f > 0 ? PI : 0,
      pitch: -0.287,
      detail: 2,
    });
  }
  if (x < 0) return;
  // Framed notices point travellers toward the innkeeper and the game table.
  const u = 3.398;
  put(u, 2.131, f * 5.063, 1.392, 1.262, 0.136, 0x613b28, 'plank');
  for (const sign of [-1, 1]) {
    put(u + 0.666 * sign, 2.131, f * 4.978, 0.11, 1.352, 0.158, 0x78462b);
    put(u, 2.131 + 0.596 * sign, f * 4.981, 1.481, 0.11, 0.142, 0x995636);
  }
  for (const [dx, dy, h, angle] of [
    [-0.304, 0.176, 0.61, 0.075],
    [0.21, -0.031, 0.836, -0.117],
    [-0.212, -0.266, 0.311, -0.226],
  ]) {
    const v = dy < -0.2 ? 4.958 : dy < 0 ? 4.972 : 4.991;
    put(u + dx, 2.115 + dy, f * v, 0.547, h, 0.019, dy < 0 ? 0xeec582 : 0xffe0a4, 'vellum', { roll: angle });
    put(u + dx, 2.115 + dy + h * 0.417, f * (v - 0.021), 0.066, 0.065, 0.03, dy < 0 ? 0x912d1b : brass, 'metal', {
      geometry: sprig,
    });
  }
}

// A brass clock above the oak mantel. No lights or actors are added.
function mantelClock(put, x) {
  const y = 2.701,
    z = -2.596;
  const dial = (w, v, tint, mat) => put(x, y, z + v, w, 0.118, w, tint, mat, { geometry: drum, pitch: PI / 2 });
  dial(1.083, 0, 0x724125, 'wood');
  dial(0.953, 0.072, 0xf3c585, 'plain');
  put(x, y, z + 0.147, 0.982, 0.977, 0.081, 0xc7904e, 'metal', { geometry: hoop });
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12;
    put(x + 0.376 * Math.sin(a), y + 0.376 * Math.cos(a), z + 0.149, 0.042, i % 3 ? 0.061 : 0.11, 0.031, 0x734524, 'wood', {
      roll: -a,
      detail: i % 3 ? 2 : 1,
    });
  }
  for (const angle of [-0.618, 1.574]) {
    const t = angle > 0 ? 0.131 : 0.167;
    put(x + t * Math.sin(angle), y + t * Math.cos(angle), z + 0.177, 0.043, 2 * t, 0.04, 0x62301c, 'wood', { roll: -angle });
  }
  put(x, y, z + 0.203, 0.082, 0.075, 0.069, brass, 'metal', { geometry: sprig });
}

export function bartop(q, counter) {
  const { put } = fittings(q, counter),
    x = -3.49,
    z = -3.303;
  put(x, 2.249, -5.001, 2.91, 2.758, 0.122, 0x533221, 'wood');
  put(x, 3.191, -4.78, 3.072, 0.183, 0.58, 0x815134);
  for (const u of [-4.833, -2.147]) {
    put(u, 2.221, -4.833, 0.157, 1.966, 0.371, umber);
    put(u, 1.16, -3.28, 0.148, 0.296, 0.146, brass, 'metal', { geometry: drum });
  }
  // The top row is for spirits. Steins and pitchers are within reach.
  for (const y of [1.38, 2.23]) put(x, y, -4.83, 2.65, 0.12, 0.52, 0xa1623d, 'wood');
  const colors = [0x6f7741, 0x713b25, 0x31544b, 0xb86b27, 0x884128, 0x2f644b, 0x985025];
  for (let j = 0; j < 7; j++) {
    const u = x + (j - 3) * 0.349,
      h = 0.489 + 0.192 * Math.cos(j * 1.928) ** 2;
    bottle(put, u, 2.29, -4.767, 0.217 + 0.047 * Math.sin(j * 2.97), h, colors[j], j !== 2);
  }
  for (let i = -1; i < 2; i++) {
    const u = x + i * 0.387 - 0.73;
    put(u, 1.682, -4.785, 0.299, 0.475, 0.273, i === -1 ? 0x945b32 : 0xd09751, 'clay', { geometry: pot });
    put(u + 0.129, 1.722, -4.764, 0.221, 0.298, 0.079, 0xb6743a, 'clay', { geometry: hoop, detail: 2 });
  }
  for (let i = 0; i < 4; i++) {
    const u = x + 0.093 + i * 0.317;
    put(u, 1.608, -4.78, 0.24, 0.33, 0.24, i % 2 ? 0xbe985d : 0x954b2a, 'clay', { geometry: drum });
    put(u + 0.116, 1.627, -4.741, 0.183, 0.157, 0.069, 0xb77144, 'metal', { geometry: hoop, detail: 2 });
  }
  for (const v of [-1, 1]) put(x + v * 0.999, 0.559, -2.632, 0.15, 1.131, 0.087, 0x794127);
  put(x, 0.14, -2.613, 2.81, 0.19, 0.113, umber);
  put(x, 0.612, -2.635, 1.667, 0.671, 0.137, 0x663a24, 'panel');
  put(x, 0.612, -2.542, 0.601, 0.082, 0.608, 0x853723, 'mug', { geometry: drum, roll: PI / 2, yaw: PI / 2 });
  // A bound ledger, inkwell, feather, and a bell for service.
  put(x + 0.31, 1.26, z, 0.961, 0.061, 0.616, 0x734533, 'wood');
  for (const f of [-1, 1]) {
    put(x + 0.31 + f * 0.215, 1.307, z, 0.44, 0.041, 0.567, 0xffdda1, 'vellum', { roll: f * 0.078 });
    put(x + 0.31 + f * 0.284, 1.334, z + 0.084, 0.088, 0.021, 0.084, 0xa33b26, 'plain', { geometry: drum, detail: 2 });
  }
  put(x + 0.991, 1.349, z - 0.151, 0.217, 0.243, 0.211, 0x305057, 'clay', { geometry: pot });
  put(x + 1.018, 1.528, z - 0.151, 0.027, 0.377, 0.019, 0x956332, 'wood', { roll: -0.23 });
  put(x + 1.067, 1.712, z - 0.151, 0.108, 0.32, 0.044, 0xffdd9c, 'plain', { geometry: sprig, roll: -0.34 });
  put(x - 0.455, 1.282, z + 0.229, 0.367, 0.101, 0.376, 0x5d3721, 'wood', { geometry: drum });
  put(x - 0.455, 1.356, z + 0.229, 0.307, 0.249, 0.306, brass, 'metal', { geometry: orb });
  put(x - 0.455, 1.517, z + 0.229, 0.058, 0.108, 0.059, 0xf6cf86, 'metal', { geometry: drum });
  lantern(q, -4.507, 1.501, -3.518, counter);
}

// A game already in progress at the east table. The light squares all
// share one mesh and the inked board stays flush with its walnut base.
const chequers = (() => {
  const xyz = [];
  for (let i = 0; i < 8; i++) {
    for (let j = i % 2; j < 8; j += 2) {
      const x = (i - 4) * 0.125,
        z = (j - 4) * 0.125,
        h = 0.125;
      xyz.push(x, 0, z, x, 0, z + h, x + h, 0, z + h, x, 0, z, x + h, 0, z + h, x + h, 0, z);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.computeVertexNormals();
  return g;
})();

function stein(put, x, z, tint, side) {
  put(x, 1.274, z, 0.239, 0.286, 0.234, tint, 'clay', { geometry: drum });
  put(x, 1.418, z, 0.228, 0.027, 0.217, 0xf0b754, 'plain', { geometry: drum });
  put(x + 0.132 * side, 1.276, z, 0.167, 0.173, 0.061, brass, 'metal', { geometry: hoop, detail: 2 });
  put(x, 1.364, z, 0.248, 0.038, 0.247, 0xdcab68, 'metal', { geometry: drum, detail: 2 });
}

function gamesTable(q, parent, x, z, put) {
  put(x, 1.166, z, 1.104, 0.07, 1.116, 0xb37944);
  put(x, 1.201, z, 1.006, 0.028, 1.009, 0x552d1e);
  put(x, 1.217, z, 1, 0.01, 1, 0xffd18f, 'plain', { geometry: chequers });
  for (const f of [-1, 1]) {
    for (const [i, j] of [
      [0, 1],
      [1, 0],
      [2, 3],
      [4, 1],
      [6, 1],
      [5, 2],
    ]) {
      const u = x + 0.125 * f * (i - 3.5),
        v = z + 0.125 * f * (j - 3.5);
      put(u, 1.238, v, 0.107, 0.041, 0.106, f > 0 ? 0x316659 : 0xc24630, 'plain', { geometry: drum });
      if (j === 3) put(u, 1.281, v, 0.107, 0.041, 0.106, f > 0 ? 0x326f66 : 0xdd5037, 'plain', { geometry: drum, detail: 2 });
    }
    stein(put, x - 0.943 * f, z + 0.432 * f, f > 0 ? 0x855139 : 0x54725f, -f);
  }
  // One loose stack of captured pieces on the counter beside the board.
  for (let i = 0; i < 3; i++)
    put(x - 0.776, 1.16 + i * 0.049, z - 0.252, 0.113, 0.053, 0.111, i === 2 ? 0x345d51 : 0xb7352b, 'wood', {
      geometry: drum,
      detail: 2,
    });
  lantern(q, x + 1.019, 1.407, z, parent);
}

function supperTable(q, parent, x, z, put) {
  put(x, 1.137, z, 1.203, 0.014, 1.566, 0x98432e, 'rug');
  put(x, 1.185, z, 0.547, 0.091, 0.518, 0x6d3925, 'wood', { geometry: drum });
  put(x, 1.308, z, 0.646, 0.312, 0.611, 0xad6c42, 'copper', { geometry: pot });
  put(x, 1.459, z, 0.597, 0.064, 0.594, 0x5f3422, 'metal', { geometry: drum });
  put(x, 1.494, z, 0.536, 0.039, 0.532, 0xd97d2e, 'plain', { geometry: drum });
  for (const f of [-1, 1]) {
    put(x + 0.324 * f, 1.397, z, 0.267, 0.209, 0.081, 0x963820, 'copper', { geometry: hoop, detail: 2 });
    put(x + 0.119 * f, 1.525, z + 0.082 * f, 0.123, 0.051, 0.082, 0x7a903b, 'plain', { geometry: sprig, detail: 2 });
    const u = x + 0.817 * f,
      v = z + 0.334 * f;
    put(u, 1.154, v, 0.529, 0.058, 0.524, 0xedd2a3, 'clay', { geometry: drum });
    put(u, 1.219, v, 0.37, 0.114, 0.241, 0xdd9637, 'crust', { geometry: orb, yaw: f * 0.44 });
    put(u + 0.318 * f, 1.157, v, 0.043, 0.041, 0.34, 0xa3673b, 'wood', { yaw: -0.22 * f, detail: 2 });
    stein(put, x + 0.981 * f, z - 0.169 * f, 0xb07847, f);
  }
  bottle(put, x + 0.871, 1.132, z - 0.514, 0.216, 0.534, 0x546c47);
  put(x - 0.981, 1.246, z + 0.444, 0.244, 0.221, 0.232, 0xf6c474, 'wood', { geometry: drum });
  put(x - 0.981, 1.438, z + 0.444, 0.101, 0.251, 0.098, 0xffaf3b, 'glow', { geometry: sprig, light: true });
}

export function placeSetting(q, x, z, patio = false) {
  const benches = [],
    parent = table(q, x, z, { benches, dress: patio }),
    { put } = fittings(q, parent);
  if (!patio) put(x, 1.07, z, 2.88, 0.12, 1.55, oak);
  // The sheltered outdoor table stands beyond the slightly higher inn slab.
  // Carry the plinth into grade so neither its feet nor the benches float.
  const drop = patio ? Math.max(0, -q.floor(x, z) + 0.093) : 0;
  for (const f of [-1, 1]) {
    // Dark inset panels preserve the original cover beneath the tabletop.
    put(x, 0.466 - drop * 0.5, z + f * 0.714, 2.376, 0.91 + drop, 0.039, 0x442a20, 'panel');
    put(x + f * 1.317, 0.466 - drop * 0.5, z, 0.043, 0.91 + drop, 1.23, 0x452b23, 'panel');
    put(x, 0.881, z + f * 0.721, 2.618, 0.171, 0.081, bark);
    for (const n of [-1, 1]) {
      put(x + n * 1.111, 0.489 - drop * 0.5, z + f * 0.672, 0.198, 0.997 + drop, 0.237, 0x965e37);
      put(x + n * 1.111, 0.901, z + f * 0.797, 0.074, 0.074, 0.041, iron, 'metal', { geometry: sprig, detail: 2 });
    }
    const bench = fittings(q, benches[f === -1 ? 0 : 1]);
    const u = z + f * 1.29;
    bench.put(x, 0.632, u, 2.698, 0.118, 0.579, 0x753f29);
    if (!patio)
      for (const s of [-1, 1]) {
        bench.put(x + s * 0.583, 0.691, u, 1.082, 0.058, 0.484, x > 0 ? 0x477260 : 0xab5432, 'rug', { geometry: cutBlock });
      }
    for (const n of [-1, 1]) {
      bench.put(x, 0.265 - drop * 0.5, u + n * 0.239, 2.383, 0.522 + drop, 0.032, 0x563122, 'panel');
      for (const k of [-1, 1]) bench.put(x + k * 1.031, 0.287 - drop * 0.5, u + n * 0.229, 0.209, 0.59 + drop, 0.126, 0x8c5434);
    }
  }
  if (!patio) {
    if (x > 0) gamesTable(q, parent, x, z, put);
    else supperTable(q, parent, x, z, put);
    return parent;
  }
  put(x, 1.132, z, 0.764, 0.018, 1.564, 0xa73424, 'cloth');

  for (const f of [-1, 1]) {
    put(x + f * 0.84, 1.144, z + 0.325, 0.433, 0.053, 0.397, 0xfcddac, 'clay', { geometry: drum });
    put(x + f * 0.84, 1.203, z + 0.325, 0.26, 0.118, 0.148, 0xe0a043, 'crust', { geometry: orb, detail: 2 });
    put(x + f * 0.989, 1.315, z, 0.137, 0.156, 0.056, brass, 'metal', { geometry: hoop, detail: 2 });
    put(x + f * 0.445, 1.219, z - 0.429, 0.168, 0.184, 0.16, 0xffd077, 'candle', { geometry: drum, detail: 2 });
    put(x + f * 0.445, 1.351, z - 0.429, 0.085, 0.142, 0.084, 0xffb244, 'glow', { geometry: cap, light: false, detail: 2 });
  }
  put(x - 0.374, 1.33, z + 0.15, 0.272, 0.409, 0.264, 0x9c5035, 'clay', { geometry: pot });
  for (const i of [-1, 0, 1]) {
    put(x - 0.374 + i * 0.098, 1.56 + 0.06 * (i === 0), z + 0.15, 0.17, 0.22, 0.179, 0x59913b, 'grass', { geometry: sprig });
    put(x - 0.374 + i * 0.118, 1.65 + 0.065 * (i === 0), z + 0.211, 0.161, 0.16, 0.082, pink[i + 1], 'plain', {
      geometry: floret,
      pitch: -0.41,
      yaw: i * 0.53,
    });
  }
  return parent;
}

export function threshingFloor(q, floor) {
  if (q.ctx.headless) return;
  const { cover, at, dz } = flooring(q, floor);
  cover(0, 0, 4.556, 17.934, 0.01, 0.021, 0xbd946b, 'cobble', 'flagstone');
  for (const f of [-1, 1]) {
    cover(4.246 * f, 0, 3.936, 17.452, 0.01, 0.021, 0x98613d, 'plank', 'decking');
    cover(2.311 * f, 0, 0.193, 17.278, 0.029, 0.021, 0x76482c, 'wood', 'decking');
    cover(0, 8.819 * f, 4.541, 0.36, 0.029, 0.021, 0xc9915c, 'wood', 'decking');
    // Keep every rotated handful of straw inside one slab. No clipped
    // slivers across the gap if a spell takes out the neighbouring one.
    for (let i = -4; i <= 4; i++) {
      const x = f * (2.734 + 0.447 * Math.cos(i * 4.33));
      const z = 1.659 * i + 0.274 * Math.sin(i * 6);
      const tile = at(x, z);
      const v = Math.max(tile.z + 0.691, Math.min(tile.z + dz - 0.691, z));
      tile.put(x, 0.038, v, 0.983, 0.49, 0.022, i % 2 ? 0xeebd60 : 0xdb9a44, 'plain', {
        geometry: strawEnds,
        pitch: PI / 2,
        yaw: i * 2.77,
        detail: 2,
      });
    }
  }
}

export function tackRack(q, parent, f) {
  const { put, rail } = fittings(q, parent),
    x = 4.43 * f;
  put(x, 2.261, -8.567, 2.918, 0.217, 0.276, 0x6c3c22);
  for (const u of [-0.96, -0.31, 0.41, 0.971]) {
    put(x + u, 2.281, -8.401, 0.088, 0.11, 0.308, iron, 'metal');
  }
  // Hanks of rope hang on the pegs alongside two long-handled hay forks.
  for (const v of [-1, 1]) {
    put(x + v * 0.321, 1.748, -8.365, 0.411, 1.088, 0.147, 0xb87e48, 'weave', { geometry: hoop });
    put(x + v * 0.321, 1.754, -8.287, 0.376, 1.069, 0.102, 0xd9a464, 'weave', { geometry: hoop, roll: 0.076 * v, detail: 2 });
    put(x + v * 0.321, 1.914, -8.319, 0.481, 0.169, 0.273, 0x9b5e2c, 'weave', { geometry: drum, detail: 2 });
    const u = x + 0.964 * v;
    put(u, 1.273, -8.391, 0.069, 2.193, 0.069, 0xb17645, 'wood', { geometry: drum });
    put(u, 2.261, -8.369, 0.528, 0.056, 0.068, iron, 'metal');
    for (const i of [-1, 0, 1]) rail([u + i * 0.206, 2.267, -8.372], [u + i * 0.251, 2.726, -8.311], 0.053, iron);
  }
}
// A set of steps is independently destructible. Every worn nose, nail and
// stringer block attaches to the tread it touches, never across a gap.
export function barnStep(q, tread, x, y, z, i, step, dy) {
  const { put } = fittings(q, tread);
  put(x, y - 0.037, z + 0.165, 2.024, 0.081, 0.087, i % 2 ? 0xb27747 : 0xad6f44);
  for (const s of [-1, 1]) {
    put(x + s * 0.971, y - 0.242, z, 0.092, 0.122, Math.hypot(step, dy) + 0.017, 0x704023, 'wood', {
      pitch: Math.atan2(dy, step),
    });
    put(x + s * 0.875, y - 0.036, z + 0.211, 0.038, 0.04, 0.009, 0x624638, 'metal', { detail: 2 });
  }
}

// A spare wagon wheel and a pair of leather traces on the back wall.
// The workshop lives on the wall itself, outside the path to the orchard.
export function wheelwright(q, panel) {
  const { put, rail } = fittings(q, panel);
  put(4.414, 2.591, -8.575, 3.117, 0.198, 0.244, 0x875032);
  put(3.921, 1.575, -8.466, 1.817, 1.817, 0.186, 0x453a34, 'metal', { geometry: hoop });
  put(3.921, 1.575, -8.414, 1.667, 1.667, 0.119, 0xa86832, 'wood', { geometry: hoop });
  put(3.921, 1.575, -8.477, 0.307, 0.455, 0.307, 0x865329, 'wood', { geometry: drum, pitch: PI / 2 });
  put(3.921, 1.575, -8.26, 0.149, 0.095, 0.153, 0x453935, 'metal', { geometry: drum, pitch: PI / 2 });
  for (let j = 0; j < 6; j++) {
    put(3.921, 1.575, -8.44, 0.077, 1.628, 0.093, 0xba7335, 'wood', { roll: (PI * j) / 6 });
  }
  for (const s of [-1, 1]) {
    const x = 5.414 + 0.203 * s;
    put(x, 2.621, -8.384, 0.078, 0.075, 0.373, 0xac7954, 'wood');
    put(x, 1.79, -8.427, 0.307, 1.718, 0.101, 0x64321c, 'wood', { geometry: hoop, roll: 0.11 * s });
    put(x + s * 0.058, 1.474, -8.394, 0.193, 0.206, 0.129, 0xc38b46, 'metal');
    put(x + s * 0.058, 1.474, -8.327, 0.115, 0.113, 0.031, 0x492916, 'plain', { detail: 2 });
    rail([x - 0.091 * s, 2.561, -8.42], [x + 0.124 * s, 1.15, -8.422], 0.072, 0x774029);
  }
  put(4.107, 2.591, -8.431, 0.735, 0.034, 0.741, 0x87361c, 'apple', { geometry: drum, roll: PI / 2, yaw: PI / 2, detail: 2 });
}

// A pair of travelling blocks hangs off the beam over the stacks.
// The drop remains entirely overhead, well above the playable stairs.
export function hayHoist(q, roof) {
  const { put, rail } = fittings(q, roof);
  put(3.187, 6.439, 0, 0.248, 0.246, 17.33, 0x865128);
  put(3.187, 6.316, 0, 0.286, 0.067, 17.28, 0x4f3930, 'metal', { detail: 2 });
  for (const z of [-6.631, 2.758]) {
    const back = z < 0,
      x = 3.187;
    put(x, 6.447, z, 0.353, 0.411, 0.712, 0x604236, 'metal');
    put(x, 6.117, z, 0.549, 0.197, 0.549, 0x9b6a3d, 'wood', { geometry: drum, roll: PI / 2 });
    put(x, 6.117, z, 0.394, 0.29, 0.393, 0x423630, 'metal', { geometry: drum, roll: PI / 2 });
    put(x, 6.117, z, 0.136, 0.375, 0.134, 0xe1ad63, 'metal', { geometry: drum, roll: PI / 2 });
    const y = back ? 5.776 : 4.427;
    for (const s of [-1, 1]) {
      put(x + 0.141 * s, 6.276, z, 0.07, 0.517, 0.165, 0x644432, 'metal');
      rail([x, 6.167, z + s * 0.193], [x, y, z + s * 0.079], 0.043, 0xe1b775);
    }
    put(x, y, z, 0.263, 0.148, 0.256, 0xc48844, 'wood', { geometry: drum, roll: PI / 2 });
    put(x, y, z, 0.084, 0.207, 0.087, 0x5a493c, 'metal', { geometry: drum, roll: PI / 2 });
    put(x, y - 0.271, z, 0.373, 0.392, 0.101, 0x524134, 'metal', { geometry: hoop, yaw: 1.242 });
  }
}

// The dark end of the loft is used for curing little sheaves. Leave the
// gable opening unframed above the sill so every original sightline holds.
export function loftWall(q, parent, s) {
  const { put } = fittings(q, parent);
  const x = 2.757 * s;
  put(x, 5.922, -8.548, 2.462, 0.154, 0.28, 0x965932);
  if (s > 0) {
    put(1.721, 5.936, -8.399, 0.093, 0.083, 0.46, iron, 'metal');
    lantern(q, 1.721, 5.504, -8.256, parent);
    for (let i = 0; i < 3; i++) {
      const u = 2.43 + i * 0.576;
      put(u, 5.881, -8.385, 0.088, 0.082, 0.391, 0xa26532);
      put(u, 5.571, -8.357, 0.47, 0.737, 0.21, 0xa16535, 'weave', { geometry: hoop, roll: i === 0 ? 0.115 : -0.091 });
      put(u, 5.681, -8.359, 0.473, 0.134, 0.245, 0xd69955, 'weave', { geometry: drum });
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const u = x + 0.466 * (j - 2),
        h = 0.809 + 0.116 * Math.sin(j * 3.832);
      put(u, 5.949, -8.404, 0.082, 0.116, 0.381, 0xa56a47);
      put(u, 5.486, -8.369, 0.437, h, 0.378, j % 2 ? 0xdeac54 : 0xffcf69, 'thatch', {
        geometry: cap,
        roll: 0.128 * Math.sin(j * 2.2),
      });
      put(u, 5.869, -8.363, 0.094, 0.281, 0.089, 0xe4ae59, 'thatch');
      put(u, 5.725, -8.365, 0.216, 0.087, 0.216, 0x77482e, 'wood', { geometry: drum });
      put(u, 5.219, -8.226, 0.363, 0.307, 0.14, 0xffcd67, 'plain', { geometry: strawEnds, pitch: PI, detail: 2 });
    }
  }
}
export function loft(q, parent) {
  const { put } = fittings(q, parent);
  put(0, 3.708, -2.981, 12.178, 0.254, 0.328, 0x784629);
  // Straw carried up by the stair. Keep the loot landing free.
  for (let j = 0; j < 14; j++) {
    const x = j < 9 ? 1.901 + 1.77 * Math.cos(j * 1.271) : -2.376 + 0.771 * Math.cos(j * 3);
    const z = -6.717 + 1.41 * Math.sin(j * 3.682);
    put(x, 4.069, z, 1.574, 0.819, 0.012, j % 2 ? 0xf3c159 : 0xb97532, 'plain', {
      geometry: strawEnds,
      pitch: PI / 2,
      yaw: j * 1.73,
      detail: 2,
    });
  }
  for (let j = -3; j <= 3; j++) put(j * 1.756, 3.679, -5.914, 0.194, 0.214, 5.627, 0x754529);
  for (const x of [-4.59, 4.59]) {
    for (const y of [3.548, 3.814]) {
      put(x, y, -2.778, 0.654, 0.195, 0.083, iron, 'metal');
      for (const s of [-1, 1])
        put(x + s * 0.205, y, -2.71, 0.099, 0.097, 0.073, 0xafa899, 'metal', { geometry: sprig, detail: 2 });
    }
  }
}
// A weighing beam over the honey stall. The balance is confined to the
// counter, using the existing metal, timber and lantern primitives.
function honeyScale(put, x) {
  put(x, 1.151, 0, 0.435, 0.137, 0.432, umber, 'wood', { geometry: drum });
  put(x, 1.563, 0, 0.083, 0.828, 0.083, 0x58402a, 'metal', { geometry: drum });
  put(x, 1.933, 0, 0.091, 0.066, 1.321, 0xc48a39, 'metal');
  put(x, 1.938, 0, 0.152, 0.196, 0.148, honey, 'metal', { geometry: sprig });
  for (const f of [-1, 1]) {
    const z = f * 0.571;
    for (const n of [-1, 1]) {
      put(x + n * 0.098, 1.713, z, 0.024, 0.499, 0.025, 0x6f4c28, 'metal', { roll: n * 0.399 });
    }
    put(x, 1.418, z, 0.424, 0.131, 0.424, brass, 'metal', { geometry: cap, pitch: PI });
    put(x, 1.477, z, 0.439, 0.042, 0.437, 0xe5ad55, 'metal', { geometry: drum });
  }
  put(x, 1.563, -0.571, 0.183, 0.136, 0.176, 0x493729, 'metal', { geometry: drum, detail: 2 });
  put(x, 1.637, -0.571, 0.119, 0.067, 0.121, 0xe2a044, 'metal', { geometry: drum, detail: 2 });
}
// Golden cell walls are one instanced lattice, backed with dark honey.
// The same frame is used on the wall and on the beekeeper's worktop.
const waxCells = graduated((level) => {
  const xyz = [],
    uv = [];
  const n = [3, 4, 5][level];
  const radius = 1 / ((n + 0.5) * Math.sqrt(3));
  const rows = Math.floor((1 / radius - 2) / 1.5) + 1;
  for (let j = 0; j < rows; j++) {
    const y = (j - (rows - 1) * 0.5) * radius * 1.5;
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) * 0.5 + (j % 2 ? 0.25 : -0.25)) * radius * Math.sqrt(3);
      const cell = (p, r, z) => [
        x + r * radius * Math.cos((TAU * p) / 6 + PI / 6),
        y + r * radius * Math.sin((TAU * p) / 6 + PI / 6),
        z,
      ];
      const depth = 0.25 + 0.141 * Math.cos(i * 4.62 - j * 1.883);
      // A few cells of ripe honey are sealed over in pale beeswax.
      const full = level && Math.sin(i * 3.946 - j * 1.78) + Math.cos(i - j * 1.372) > 0.815;
      const throat = full ? -0.04 : 0.306;
      const rim = 0.843 + depth;
      for (let k = 0; k < 6; k++) {
        const a = cell(k, 1, -depth),
          b = cell(k + 1, 1, -depth),
          c = cell(k + 1, 0.777, throat),
          d = cell(k, 0.777, throat);
        xyz.push(...a, ...d, ...c, ...a, ...c, ...b);
        uv.push(rim, 0.17, 0.61, 0.02, 0.61, 0.02, rim, 0.17, 0.61, 0.02, rim, 0.17);
        if (full) {
          xyz.push(...c, ...d, x, y, -0.19);
          uv.push(1.4, 0.36, 1.4, 0.36, 1.67, 0.62);
        }
      }
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.computeVertexNormals();
  return mesh;
});
function combFrame(at, u, y, r, sign) {
  const w = 0.795,
    h = 0.974;
  at(u, y, r, 0.814, 1.01, 0.109, 0x995218, 'plain');
  at(u, y, r - 0.077, w, h, 0.112, 0xffbf44, 'baked', { geometry: waxCells });
  for (const n of [-1, 1]) {
    at(u + n * 0.418, y, r - 0.044, 0.072, h + 0.111, 0.179, 0x804123);
    at(u, y + n * 0.51, r - 0.047, 0.965, 0.083, 0.177, 0xa86a34);
    at(u + n * 0.411, y + n * 0.51, r - 0.145, 0.042, 0.045, 0.02, brass, 'metal', { detail: 2 });
  }
  at(u + 0.15 * sign, y + 0.598, r - 0.04, 0.039, 0.121, 0.058, iron, 'metal');
  at(u + 0.15 * sign, y + 0.656, r, 0.072, 0.052, 0.297, brass, 'metal');
}

// The low ring of ribs follows the octagonal shell and leaves the original
// route from gate to fields clear. Every lamp leaves with the roof.
export function honeyHall(q, floor, roof) {
  if (q.ctx.headless) return;
  const { put } = fittings(q, roof),
    mat = flooring(q, floor, 10, 10);
  for (let j = 0; j < 8; j++) {
    const a = (PI * j) / 4,
      b = a + PI / 8;
    const s = Math.sin(a),
      c = Math.cos(a);
    put(Math.sin(b) * 2.938, 3.347, Math.cos(b) * 2.938, 0.194, 0.197, 4.329, 0x90532d, 'wood', { yaw: b });
    put(1.459 * s, 3.239, 1.459 * c, 1.258, 0.262, 0.171, 0x694126, 'wood', { yaw: a });
    put(4.672 * s, 3.312, 4.672 * c, 3.953, 0.238, 0.163, 0x784129, 'wood', { yaw: a });
    put(1.459 * s, 3.134, 1.459 * c, 1.219, 0.053, 0.191, 0xd69849, 'metal', { yaw: a, detail: 2 });
    if (j % 2 === 1) {
      put(1.421 * s, 3.024, 1.421 * c, 0.097, 0.273, 0.096, 0x553120, 'wood');
      put(1.421 * s, 2.873, 1.421 * c, 0.147, 0.142, 0.149, 0xdda440, 'metal', { geometry: sprig });
    }
  }
  put(0, 3.378, 0, 2.887, 0.128, 2.887, 0xb5753a, 'plank', { geometry: drum });
  put(0, 3.316, 0, 2.268, 0.092, 2.268, 0x63311c, 'wood', { geometry: drum });
  put(0, 3.003, 0, 0.842, 0.644, 0.858, 0xeb9743, 'paperlamp', { geometry: orb, light: true });
  put(0, 2.684, 0, 0.391, 0.097, 0.386, 0xac7436, 'metal', { geometry: drum });
  for (const f of [-1, 1]) {
    put(f * 2.784, 3.288, 0, 0.184, 0.197, 5.649, 0x834625);
    put(f * 2.784, 2.986, f * 1.147, 0.054, 0.684, 0.054, iron, 'metal');
    lantern(q, f * 2.784, 2.492, f * 1.147, roof);
    mat.cover(0, 4.732 * f, 3.642, 0.527, 0.01, 0.021, 0xb67942, 'plank', 'decking');
    for (const n of [-1, 1]) {
      mat
        .at(n, 3.599 * f)
        .put(0, 0.015, f * 3.599, 2.557, 0.026, 1.399, 0x8f4a24, 'rug', { geometry: halfMat, yaw: n > 0 ? 0 : PI, trim: true });
    }
  }
  // The apiary foundation divides directly below the round mat's centre.
  for (let i = 0; i < 4; i++) {
    const yaw = (i * PI) / 2,
      a = yaw + PI / 4;
    const { put } = mat.at(Math.sin(a), Math.cos(a));
    const shape = { geometry: quarterMat, yaw, trim: true };
    put(0, 0.012, 0, 4.124, 0.024, 4.124, 0x74422b, 'weave', shape);
    put(0, 0.024, 0, 3.925, 0.019, 3.925, 0xd19842, 'weave', shape);
    put(0, 0.034, 0, 3.807, 0.018, 3.807, 0x99532b, 'rug', shape);
  }
}

export function honeyWall(at, i) {
  const side = [1, 2, 5].includes(i) ? 1 : -1;
  at(0, 0.527, 4.732, 3.781, 1.083, 0.084, 0x995933, 'panel');
  at(0, 0.071, 4.651, 3.763, 0.126, 0.129, 0x704124);
  at(0, 1.031, 4.648, 3.761, 0.126, 0.163, 0x6b3a24);
  at(0, 1.288, 4.621, 1.684, 0.13, 0.376, 0x984e28);
  at(0, 2.895, 4.651, 1.781, 0.152, 0.209, 0x814527);
  for (const sign of [-1, 1]) {
    at(sign * 0.584, 1.145, 4.606, 0.103, 0.247, 0.178, 0x8b502b);
    at(sign * 1.47, 2.997, 4.622, 0.946, 0.153, 0.184, 0x7c4023, 'wood', { roll: 0.859 * sign });
  }
  if (i === 2 || i === 6) {
    combFrame(at, side * 1.304, 2.157, 4.637, side);
    // Wrapped tapers and spare jars on the sill behind the two benches.
    for (const sign of [-1, 1]) {
      const u = sign * side * 0.391;
      const h = sign < 0 ? 0.283 : 0.381;
      at(u, 1.353 + h * 0.5, 4.61, 0.23, h, 0.23, sign < 0 ? 0xf3ab35 : 0xac4620, 'baked', {
        geometry: honeyGlass,
        detail: 2,
      });
      at(u, 1.364 + h, 4.61, 0.166, 0.037, 0.166, 0x8b5029, 'wood', { geometry: drum, detail: 2 });
    }
    for (let j = -1; j <= 1; j++) {
      const u = j * side * 0.111;
      const h = 0.424 + 0.063 * j - 0.021 * Math.abs(j);
      at(u, 1.353 + h * 0.5, 4.61, 0.112, h, 0.112, 0xffda86, 'clay', { geometry: drum, detail: 2 });
      at(u, 1.368 + h, 4.61, 0.013, 0.04, 0.013, 0x683a1e, 'plain', { detail: 2 });
    }
    at(0, 1.518, 4.61, 0.359, 0.085, 0.168, 0xb25329, 'cloth', { geometry: drum, detail: 2 });
    at(0, 1.533, 4.61, 0.362, 0.014, 0.178, 0xf1af54, 'weave', { geometry: drum, detail: 2 });
    // A linen apron hangs from the peg next to the comb frame.
    const u = side * -1.293;
    at(u, 2.62, 4.616, 0.821, 0.137, 0.13, 0x78452b);
    at(u, 1.947, 4.574, 0.558, 0.803, 0.079, 0xe6c783, 'cloth');
    at(u, 1.416, 4.558, 0.714, 0.469, 0.095, 0xf1d298, 'cloth');
    at(u, 1.677, 4.499, 0.75, 0.071, 0.082, 0x835031, 'cloth');
    at(u, 1.468, 4.496, 0.387, 0.166, 0.039, 0xd89f57, 'cloth', { detail: 2 });
    at(u, 2.052, 4.511, 0.266, 0.266, 0.062, 0xb8611d, 'baked', {
      geometry: beeStamp,
      pitch: PI,
      roll: PI,
      detail: 2,
    });
    at(u, 1.253, 4.504, 0.713, 0.035, 0.016, 0xb04e28, 'cloth', { detail: 2 });
    for (const sign of [-1, 1]) {
      at(u + sign * 0.179, 2.647, 4.473, 0.058, 0.054, 0.307, 0xa97d49, 'metal');
      at(u + sign * 0.16, 2.458, 4.563, 0.041, 0.391, 0.049, 0x824529, 'cloth', { roll: sign * -0.217 });
    }
  } else if (i === 3 || i === 7) {
    // Herb cuttings drying above the worktop.
    const u = 1.335 * side;
    at(u, 2.742, 4.617, 0.979, 0.135, 0.185, 0x84502c);
    for (let j = -1; j <= 1; j++) {
      const v = u + j * 0.278,
        h = 0.526 + 0.113 * Math.cos(j * 4.831);
      at(v, 2.722, 4.487, 0.061, 0.075, 0.302, 0xbe8c58, 'wood');
      at(v, 2.605, 4.493, 0.052, 0.278, 0.053, 0xa16a31, 'weave');
      at(v, 2.446, 4.487, 0.311, 0.574, 0.244, j === 0 ? 0x90a749 : 0x729540, 'grass', { geometry: sprig, roll: j * 0.194 });
      at(v, 2.468 - h * 0.5, 4.401, 0.23, h, 0.242, j === 0 ? 0xb173c8 : 0xf3c895, 'bouquet', { geometry: raceme, detail: 2 });
    }
  } else {
    const u = side * 1.278;
    at(u, 2.024, 4.629, 0.84, 1.164, 0.105, 0x86432a);
    at(u, 2.084, 4.554, 0.654, 0.844, 0.047, 0xf6d5a0, 'vellum');
    at(u - 0.12, 1.726, 4.527, 0.391, 0.326, 0.019, 0xdfb066, 'vellum', { roll: -0.171, detail: 2 });
    at(u, 2.522, 4.502, 0.085, 0.086, 0.074, brass, 'metal', { geometry: sprig });
  }
}
// Small-batch cider and honey share glass, corks and a lathed shoulder.
// Separate sleeves let us vary fill and labels without new materials.
const decanter = graduated(
  (level) =>
    new T.LatheGeometry(
      [
        new T.Vector2(0.024, -0.49),
        new T.Vector2(0.431, -0.493),
        new T.Vector2(0.496, -0.432),
        new T.Vector2(0.491, 0.164),
        new T.Vector2(0.404, 0.242),
        new T.Vector2(0.197, 0.301),
        new T.Vector2(0.191, 0.472),
        new T.Vector2(0.232, 0.484),
        new T.Vector2(0.189, 0.497),
      ],
      [6, 8, 12][level],
    ),
);
function bottle(put, x, y, z, w, h, color, label = true) {
  put(x, y + 0.5 * h, z, w, h, w, color, 'glass', { geometry: decanter });
  put(x, y + 1.037 * h, z, w * 0.356, h * 0.105, w * 0.356, 0xaa7243, 'wood', { geometry: drum, detail: 2 });
  if (label) put(x, y + 0.271 * h, z, w * 1.035, h * 0.222, w * 1.036, 0xf3d597, 'cloth', { geometry: drum, detail: 2 });
}

// Framed copper smoker, close-fitting bellows and a sloping nozzle.
function smoker(put, x, z) {
  const metal = 0x966342;
  put(x, 1.307, z, 0.444, 0.446, 0.444, metal, 'copper', { geometry: drum });
  for (const h of [1.121, 1.479]) put(x, h, z, 0.468, 0.059, 0.464, 0x60473a, 'metal', { geometry: drum });
  put(x, 1.621, z, 0.448, 0.307, 0.441, 0xc2824a, 'copper', { geometry: cap });
  put(x, 1.742, z - 0.13, 0.131, 0.342, 0.131, 0x7b5235, 'copper', { geometry: drum, pitch: -0.977 });
  put(x, 1.318, z + 0.271, 0.328, 0.424, 0.142, 0x814035, 'cloth');
  for (const s of [-1, 1]) put(x, 1.318, z + 0.268 + s * 0.081, 0.361, 0.462, 0.036, 0xaf774c, 'wood', { pitch: s * 0.126 });
}

export function honeyCounter(q, owner, f) {
  const { put } = fittings(q, owner),
    x = f * 3.14;
  put(x, 1.019, 0, 1.321, 0.139, 4.281, 0xba7547);
  put(x, 0.135, 0, 1.239, 0.242, 4.193, 0x482719);
  for (let j = -2; j <= 2; j++) put(f * 2.543, 0.539, j, 0.121, 0.871, 0.117, 0x60321c);
  for (let j = -2; j < 2; j++) {
    const z = j + 0.5;
    put(2.54 * f, 0.58, z, 0.083, 0.568, 0.763, 0x9c592f, 'panel');
    for (const h of [0.32, 0.841]) put(2.47 * f, h, z, 0.077, 0.071, 0.84, 0x804427);
    put(2.448 * f, 0.721, z, 0.086, 0.107, 0.093, 0xd49747, 'metal', { geometry: sprig });
  }
  if (f < 0) {
    // West counter is the till. The beam, spare weights and a book of
    // orders occupy the centre. Keep both ends open to see the aisle.
    honeyScale(put, x);
    honeyJar(put, x - 0.041, -1.067, 0.823, 0xe78722);
    honeyJar(put, x + 0.114, -1.643, 0.989, 0xbc601a, { cover: 0xb74732 });
    put(x, 1.126, 1.415, 0.806, 0.081, 0.771, 0x633b2a, 'wood', { yaw: -0.181 });
    put(x, 1.181, 1.415, 0.727, 0.051, 0.712, 0xffdda1, 'vellum', { yaw: -0.181 });
    for (let i = 0; i < 4; i++) {
      const z = 0.551 - 0.282 * i,
        s = 0.116 + 0.037 * i;
      put(x + 0.346, 1.089 + s / 2, z, s, 0.958 * s, s, 0x75442b, 'metal', { geometry: drum, detail: 2 });
      put(x + 0.346, 1.104 + s, z, 0.607 * s, 0.047, 0.607 * s, brass, 'metal', { geometry: drum, detail: 2 });
    }
  } else {
    // The sunny counter holds the tasting jar, bottled samples and a smoker.
    smoker(put, x, -1.526);
    honeyJar(put, x - 0.166, 0.307, 1.016, 0xf39c22, { open: true });
    honeyJar(put, x + 0.195, -0.942, 0.731, 0xec9a24);
    honeyJar(put, x - 0.122, -0.486, 0.931, 0xbc601a, { cover: 0xb74732 });
    honeySample(put, x + 0.148, 0.615, 0.254, 0.633, 0x87431a);
    honeySample(put, x + 0.139, 0.944, 0.226, 0.47, 0x687a34);
    put(x - 0.473, 1.127, 0.625, 0.334, 0.071, 0.334, 0x86552e, 'wood', { geometry: drum });
    put(x - 0.473, 1.169, 0.625, 0.32, 0.024, 0.32, 0xe1aa4f, 'metal', { geometry: drum, detail: 2 });
    put(x - 0.473, 1.195, 0.625, 0.259, 0.259, 0.05, 0xf0b537, 'baked', { geometry: beeStamp, pitch: -PI / 2, detail: 2 });
    // A fresh piece cut from the same frames as those drying in the window.
    const u = x - 0.079;
    put(u, 1.151, 1.517, 0.859, 0.134, 0.625, 0x935629, 'weave');
    put(u, 1.235, 1.517, 0.773, 0.048, 0.54, 0xb66914, 'plain');
    put(u, 1.267, 1.517, 0.76, 0.514, 0.067, 0xffc33d, 'baked', { geometry: waxCells, pitch: PI / 2 });
    for (const side of [-1, 1]) {
      put(u + side * 0.4, 1.227, 1.517, 0.059, 0.064, 0.626, 0xb77c3d, 'wood', { detail: 2 });
      put(u, 1.227, 1.517 + side * 0.291, 0.749, 0.065, 0.049, 0xd09248, 'wood', { detail: 2 });
    }
  }
}
