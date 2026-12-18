// Art for the beekeeper's counters and courtyard. Profiles are shared
// across the whole house, with the same support IDs on every tier.
import * as T from 'three';
import { drum, PI, TAU } from './buildings-kit.js';
import { graduated, sprig } from './buildings-rural-art.js';

// On the district's baked material, U scales the instance colour, V adds
// pale gold. Vary both along the blown glass instead of stacking bands
// of luminous cylinders. The jar and small sample bottles use one mesh.
export const honeyGlass = graduated((level) => {
  const steps = [10, 12, 16][level];
  // Radius, height, exposure, reflection of the warm room.
  const shape = [
    [0.005, -0.499, 0.195, 0],
    [0.373, -0.499, 0.228, 0],
    [0.428, -0.461, 0.51, 0.112],
    [0.457, -0.416, 1.144, 0.226],
    [0.479, -0.365, 0.77, 0.019],
    [0.497, -0.164, 2.38, 0.027],
    [0.49, 0.17, 1.451, 0],
    [0.449, 0.281, 1.14, 0.032],
    [0.326, 0.39, 0.45, 0.011],
    [0.355, 0.449, 1.182, 0.374],
    [0.353, 0.48, 1.42, 0.297],
    [0.291, 0.5, 0.56, 0.112],
    [0.284, 0.416, 0.457, 0.009],
  ];
  const omit = level === 1 ? [0, 3, 10] : [0, 3, 7, 10];
  const rings = level === 2 ? shape : shape.filter((_, i) => !omit.includes(i));
  const mesh = new T.LatheGeometry(
    rings.map(([r, y]) => new T.Vector2(r, y)),
    steps,
  );
  const { position, uv } = mesh.attributes;
  for (let i = 0; i < position.count; i++) {
    const ring = i % rings.length,
      angle = (TAU * Math.floor(i / rings.length)) / steps;
    const [r, y, value, gold] = rings[ring];
    const facet = 0.976 + 0.024 * Math.cos(angle * 6);
    const reflection = Math.pow(Math.abs(Math.sin(2 * angle)), 18);
    const flare = Math.max(0, 1 - Math.abs(y - 0.014) * 2.79) * reflection;
    const glint = Math.pow(Math.max(0, Math.cos(angle + 0.785)), 48) * Math.max(0, 1 - Math.abs(y - 0.206) * 4.5);
    const band = y > -0.36 && y < 0.293;
    if (band) position.setXYZ(i, r * facet * Math.sin(angle), y, r * facet * Math.cos(angle));
    uv.setXY(i, value * (0.944 + 0.151 * Math.cos(angle * 3)) + 1.61 * flare + glint, gold + 0.452 * flare + 0.395 * glint);
  }
  mesh.computeVertexNormals();
  return mesh;
});

// A wax seal is stamped with a winged, striped bee. Medium and high
// share the same relief. Low keeps a simple gold diamond on the seal.
export const beeStamp = (() => {
  const xyz = [],
    uv = [];
  const oval = (x, y, z, w, h, roll, exposure, warm, n = 9) => {
    const p = (a) => [
      x + w * Math.cos(a) * Math.cos(roll) - h * Math.sin(a) * Math.sin(roll),
      y + w * Math.cos(a) * Math.sin(roll) + h * Math.sin(a) * Math.cos(roll),
      z,
    ];
    for (let j = 0; j < n; j++) {
      xyz.push(x, y, z + 0.036, ...p((j * TAU) / n), ...p(((j + 1) * TAU) / n));
      uv.push(exposure * 1.17, warm, exposure, warm, exposure, warm);
    }
  };
  oval(0, 0, -0.23, 0.497, 0.497, 0, 1.36, 0.42, 12);
  oval(0, 0, -0.184, 0.421, 0.421, 0, 0.159, 0.003, 12);
  for (const s of [-1, 1]) {
    oval(s * 0.211, 0.083, -0.12, 0.158, 0.086, s * 0.553, 1.74, 0.77);
    oval(s * 0.181, -0.052, -0.122, 0.104, 0.053, -s * 0.374, 1.44, 0.61);
    oval(s * 0.089, 0.263, -0.111, 0.026, 0.096, -s * 0.5, 1.29, 0.427, 5);
  }
  oval(0, -0.087, -0.073, 0.126, 0.216, 0, 1.581, 0.232);
  oval(0, 0.15, -0.035, 0.105, 0.096, 0, 1.252, 0.479);
  oval(0, -0.038, 0.014, 0.132, 0.031, 0, 0.103, 0.007, 8);
  oval(0, -0.162, 0.014, 0.121, 0.031, 0, 0.094, 0.004, 8);
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.computeVertexNormals();
  return mesh;
})();

// Pinking shears and the gathers below the cord break the circular edge.
const linen = graduated((level) => {
  const count = level === 2 ? 24 : 16;
  const profile = [
    [0.491, -0.467],
    [0.451, -0.171],
    [0.369, 0.018],
    [0.38, 0.346],
    [0.336, 0.455],
    [0.001, 0.473],
  ];
  const mesh = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    count,
  );
  const { position: p, uv } = mesh.attributes;
  for (let i = 0; i < p.count; i++) {
    const row = i % profile.length,
      j = Math.floor(i / profile.length),
      a = (TAU * j) / count;
    const gather = j % 2 ? -0.045 : 0.009;
    const radius = profile[row][0] + (row === 0 ? gather : row === 1 ? 0.45 * gather : 0);
    const height = profile[row][1] + (row === 0 ? 0.103 * Math.sin(a * 4) + gather * 1.96 : 0);
    p.setXYZ(i, radius * Math.sin(a), height, radius * Math.cos(a));
    uv.setXY(i, row === 0 ? 0.992 + 3.94 * gather : row === 3 ? 1.137 : 0.84, row === 4 ? 0.153 : 0.029);
  }
  mesh.computeVertexNormals();
  return mesh;
});

function dipper(at) {
  const pitch = 0.571;
  const turn = (t, w, h, tint, mat, detail = 1) => {
    at(-0.014, 0.458 + t * Math.cos(pitch), -0.028 + t * Math.sin(pitch), w, h, w, tint, mat, { pitch, detail });
  };
  turn(0.206, 0.036, 0.427, 0xa5682e, 'wood');
  turn(0.429, 0.081, 0.238, 0x733316, 'wood');
  for (let i = 0; i < 5; i++) {
    const t = 0.343 + i * 0.046,
      radius = 0.123 + 0.036 * Math.sin((i * PI) / 4);
    turn(t, radius, 0.031, i % 2 ? 0xd99a4b : 0xf0b75d, 'wood');
    turn(t + 0.014, radius * 0.975, 0.009, 0xf9ce79, 'metal', 2);
  }
  turn(0.547, 0.067, 0.042, 0xecba62, 'wood');
  // A drop hangs from the lowest groove, directly over the open jar.
  at(-0.063, 0.685, 0.104, 0.018, 0.097, 0.018, 0xda7d1d, 'glass', { detail: 2 });
  at(-0.063, 0.634, 0.104, 0.041, 0.077, 0.039, 0xe98c23, 'glass', { geometry: sprig, detail: 2 });
}

export function honeyJar(put, x, z, k, hue, { open = false, cover = 0xf2d398 } = {}) {
  const dir = -Math.sign(x),
    yaw = (dir * PI) / 2 + 0.112 * Math.sin(z * 4.381);
  const at = (u, y, v, w, h, d, tint, mat, options = {}) =>
    put(x + u * k, 1.089 + y * k, z + v * k, w * k, h * k, d * k, tint, mat, { geometry: drum, ...options });
  at(0, 0.247, 0, 0.452, 0.494, 0.452, hue, 'baked', { geometry: honeyGlass, yaw });
  at(0, 0.446, 0, 0.325, 0.021, 0.325, 0x946230, 'weave', { detail: 2 });
  // A fine cord runs down to the seal. It faces the central aisle.
  const face = (r, y, w, h, d, tint, mat, opts = {}) =>
    at(Math.sin(yaw) * r, y, Math.cos(yaw) * r, w, h, d, tint, mat, { yaw, ...opts });
  face(0.216, 0.375, 0.017, 0.162, 0.012, 0xffde9a, 'weave', { pitch: -0.4, detail: 2 });
  face(0.217, 0.22, 0.215, 0.034, 0.215, 0x864224, 'wood', { pitch: PI / 2, detail: 2 });
  face(0.229, 0.22, 0.192, 0.038, 0.192, 0xdaa037, 'metal', { pitch: PI / 2 });
  face(0.251, 0.22, 0.169, 0.013, 0.169, 0x893523, 'plain', { pitch: PI / 2 });
  face(0.257, 0.22, 0.065, 0.088, 0.007, 0xe2a849, 'metal', { geometry: sprig });
  face(0.275, 0.22, 0.184, 0.184, 0.057, 0xe59a23, 'baked', { geometry: beeStamp, detail: 2 });
  for (const [r, y, w, h] of [
    [0.222, 0.314, 0.026, 0.103],
    [0.197, 0.389, 0.018, 0.037],
  ]) {
    const a = yaw - 0.784;
    at(r * Math.sin(a), y, r * Math.cos(a), w, h, 0.022, 0xffedde, 'glass', {
      geometry: sprig,
      yaw: a,
      pitch: -0.191,
      detail: 2,
    });
  }
  if (open) {
    at(0, 0.473, 0, 0.271, 0.014, 0.271, 0xd87d15, 'glass');
    at(0, 0.48, 0, 0.241, 0.008, 0.241, 0xf2a52d, 'glass', { detail: 2 });
    dipper(at);
  } else {
    at(0, 0.503, 0, 0.342, 0.085, 0.342, 0x916137, 'wood');
    at(0, 0.479, 0, 0.436, 0.166, 0.436, cover, 'baked', { geometry: linen, yaw, detail: 2 });
    at(0, 0.483, 0, 0.351, 0.029, 0.351, 0x704326, 'weave');
    at(0, 0.491, 0, 0.358, 0.014, 0.358, 0xe4ac60, 'weave', { detail: 2 });
    at(0, 0.554, 0, 0.229, 0.022, 0.229, 0xc88a3e, 'metal', { detail: 2 });
    at(0, 0.571, 0, 0.142, 0.044, 0.142, 0x71431e, 'wood', { detail: 2 });
  }
}

export function honeySample(put, x, z, w, h, tint) {
  put(x, 1.089 + h * 0.377, z, w, h * 0.754, w, tint, 'baked', { geometry: honeyGlass });
  put(x, 1.089 + h * 0.824, z, w * 0.51, h * 0.27, w * 0.51, tint, 'glass', { geometry: drum });
  put(x, 1.089 + h * 0.915, z, w * 0.628, h * 0.05, w * 0.628, 0x977047, 'metal', { geometry: drum });
  put(x, 1.089 + h * 0.969, z, w * 0.422, h * 0.117, w * 0.422, 0xb77c43, 'wood', { geometry: drum });
  put(x, 1.089 + h * 0.294, z, w * 1.014, h * 0.123, w * 1.014, 0xd5ab67, 'cloth', { geometry: drum, detail: 2 });
}

// Stitch the straw in courses. The profile is also used for the bindings
// so each strip follows every dip, including the last turn under the lid.
function basket(level, binding) {
  const count = [12, 14, 20][level],
    rows = 9;
  const samples =
    level === 2
      ? [
          [0, 0.914],
          [0.171, 0.987],
          [0.594, 1],
          [0.851, 0.97],
        ]
      : [
          [0, 0.924],
          [0.29, 1],
          [0.786, 0.991],
        ];
  const height = rows * samples.length;
  const xyz = [],
    uv = [],
    index = [];
  const place = (j, i, edge = 0) => {
    const [y, scale] = samples[i % samples.length];
    const t = (Math.floor(i / samples.length) + y) / rows;
    const a = (TAU * j) / count;
    const bend = Math.sin(5 * a + t * 4.08) * 0.007 + 0.006 * Math.cos(3 * a - t * 7.82);
    const radius = 0.5 * Math.sqrt(1 - 0.933 * t * t) * scale * (j % 2 === 0 ? 0.97 : 1) + bend * (1 - t);
    const h = t - 0.5 + Math.min(1, 24 * t) * (0.011 * Math.sin(a * 2 + t * 9) + 0.007 * Math.sin(a * 5 + t));
    const angle = a + 0.025 * Math.sin(t * 18 + a * 6) + 0.023 * edge;
    const r = edge ? radius + 0.008 : radius;
    xyz.push(r * Math.sin(angle), h, r * Math.cos(angle));
    if (edge) uv.push(0.44 + 0.16 * edge + 0.136 * y, 0.017 + y * 0.086);
  };
  const link = (i, j, d) => index.push(i, j, i + d, j, j + d, i + d);
  if (binding) {
    for (let j = 0; j < count; j += 2) {
      for (let i = 0; i <= height; i++) {
        const p = xyz.length / 3;
        place(j, i, -1);
        place(j, i, 1);
        if (i < height) link(p, p + 1, 2);
      }
    }
  } else {
    for (let i = 0; i <= height; i++) {
      for (let j = 0; j < count; j++) {
        place(j, i);
        if (i < height) link(i * count + j, i * count + ((j + 1) % count), count);
      }
    }
    const top = xyz.length / 3;
    xyz.push(0, 0.515, 0);
    for (let j = 0; j < count; j++) index.push(height * count + j, height * count + ((j + 1) % count), top);
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  if (binding) mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.setIndex(index);
  mesh.computeVertexNormals();
  return mesh;
}

const skep = graduated((level) => basket(level, false));
const ties = graduated((level) => basket(level, true));

export function hiveDetails(put, x, y, z, a) {
  const body = [x, y + 1.307, z, 1.549, 1.033, 1.549];
  put(...body, 0xd8a253, 'weave', { geometry: skep, yaw: a });
  put(...body, 0xba792c, 'baked', { geometry: ties, yaw: a, detail: 2 });
  put(x, y + 1.839, z, 0.386, 0.062, 0.386, 0x9a582c, 'weave', { geometry: drum });
  put(x, y + 1.878, z, 0.345, 0.048, 0.345, 0xcd8d38, 'weave', { geometry: drum });
  for (let j = 0; j < 5; j++) {
    const angle = ((j + 0.5) * PI) / 5;
    put(
      x + 0.082 * Math.cos(angle) * Math.cos(a),
      y + 1.884 + 0.071 * Math.sin(angle),
      z - 0.082 * Math.cos(angle) * Math.sin(a),
      0.063,
      0.029,
      0.04,
      0x784521,
      'weave',
      { yaw: a, roll: angle - PI / 2, detail: 2 },
    );
  }
  hiveMouth(put, x, y, z, a);
}

// The entrance is a deep, arched slot. A narrow board gives returning
// foragers a landing place below the lip.
function hiveMouth(put, x, y, z, a) {
  const s = Math.sin(a),
    c = Math.cos(a);
  const at = (u, h, r, w, height, d, tint, mat, opts = {}) =>
    put(x + c * u + s * r, y + h, z - s * u + c * r, w, height, d, tint, mat, { yaw: a, ...opts });
  at(0, 0.911, 0.739, 0.317, 0.194, 0.102, 0xb1722e, 'weave');
  at(0, 0.992, 0.754, 0.316, 0.068, 0.243, 0xb1722e, 'weave', { geometry: drum, pitch: PI / 2 });
  at(0, 0.912, 0.786, 0.265, 0.176, 0.042, 0x200f09, 'plain');
  at(0, 0.987, 0.789, 0.27, 0.045, 0.205, 0x231208, 'plain', { geometry: drum, pitch: PI / 2 });
  at(0, 0.813, 0.817, 0.469, 0.059, 0.292, 0xbe7335, 'wood');
  for (const f of [-1, 1]) {
    at(0.149 * f, 0.912, 0.794, 0.039, 0.173, 0.057, 0xc18233, 'weave', { detail: 2 });
    at(0.179 * f, 0.848, 0.901, 0.027, 0.018, 0.028, 0x573828, 'metal', { geometry: sprig, detail: 2 });
  }
  for (let j = 0; j < 7; j++) {
    const b = ((j + 0.5) * PI) / 7;
    at(0.15 * Math.cos(b), 0.993 + 0.117 * Math.sin(b), 0.789, 0.081, 0.039, 0.067, 0xd89839, 'weave', {
      roll: b - PI / 2,
      detail: 2,
    });
  }
}
