// Working spaces around Cider Hill. Everything here is authored
// against a road or an entrance. Vegetation honours the same small footprints.
import * as T from 'three';
import { drum, iron, gold, hoop, lantern, oak, orb, PI, stone, trim, wood } from './buildings-kit.js';
import { place, fence, walk } from './buildings-place.js';
import { bale, cooper } from './buildings-rural.js';
import { graduated, plantMesh, fittings, sprig } from './buildings-rural-art.js';

// The gate's near flowers have a folded corolla and broad heart-shaped
// leaves. Each stand uses three shared meshes at all quality settings.
const petalRing = graduated((level) =>
  plantMesh((face) => {
    const count = [11, 14, 16][level];
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * PI) / count,
        spread = 1.746 / count;
      const p = (u, v, w) => [Math.cos(a) * u - Math.sin(a) * v, Math.sin(a) * u + Math.cos(a) * v, w];
      const root = p(0.137, 0, -0.052);
      const left = p(0.328, -spread, 0.045),
        right = p(0.339, spread, 0.042);
      const tip = p((i % 2 ? 0.481 : 0.512) - 0.021 * Math.sin(i * 4), 0.016, 0.045 * Math.sin(i * 3.5));
      const tint = i % 2 ? 0.474 : 0.277;
      if (level === 0) {
        face(root, left, tip, 1, tint);
        face(root, tip, right, 1, tint + 0.209);
      } else {
        const ridge = p(0.375, 0.004, 0.026);
        face(root, left, ridge, 1, tint);
        face(root, ridge, right, 1, tint + 0.182);
        if (level === 2) {
          const v = p(0.431, -spread * 0.62, 0.032),
            u = p(0.433, spread * 0.72, 0.032);
          face(left, v, ridge, 1, tint + 0.318);
          face(v, tip, ridge, 1, tint + 0.346);
          face(ridge, u, right, 1, tint + 0.158);
          face(ridge, tip, u, 1, tint + 0.424);
        } else {
          face(left, tip, ridge, 1, tint + 0.371);
          face(ridge, tip, right, 1, tint + 0.498);
        }
      }
    }
  }),
);

const stalk = graduated((level) =>
  plantMesh((face) => {
    const sides = 5,
      leaves = [5, 6, 7][level];
    for (let i = 0; i < sides; i++) {
      const p = (a, y) => [(0.044 - 0.02 * y) * Math.cos(a), y, (0.044 - 0.02 * y) * Math.sin(a)];
      const a = (i * 2 * PI) / sides,
        b = a + (2 * PI) / sides;
      face(p(a, 0), p(a, 1), p(b, 1), 0, 0.198, false);
      face(p(a, 0), p(b, 1), p(b, 0), 0, 0.232, false);
    }
    for (let i = 0; i < leaves; i++) {
      const a = i * 2.395;
      const p = (u, v, w) => [
        Math.cos(a) * u - Math.sin(a) * w,
        0.186 + (0.592 * i) / leaves + v,
        Math.sin(a) * u + Math.cos(a) * w,
      ];
      const root = p(0, 0, 0),
        ridge = p(0.327, 0.119, 0),
        tip = p(0.624, 0.013, 0);
      for (const s of [-1, 1]) {
        const outer = p(0.284, 0.079, 0.239 * s);
        const tint = (i / leaves) * 0.358 + 0.384 + 0.089 * s;
        if (!level) {
          face(root, ridge, outer, 0, tint);
          face(ridge, tip, outer, 0, tint + 0.141);
        } else {
          const ear = p(0.117, 0.053, 0.183 * s),
            fold = p(0.469, 0.063, 0.168 * s);
          face(root, ridge, ear, 0, tint - 0.172);
          face(ear, ridge, outer, 0, tint + 0.051);
          face(outer, ridge, fold, 0, tint + 0.217);
          face(fold, ridge, tip, 0, tint + 0.143);
        }
      }
    }
  }),
);

function garden(q, owner) {
  const { put } = fittings(q, owner);
  const sunflower = (x, z, h, w, turn, pitch, twist, detail) => {
    const soil = q.floor(x, z),
      sun = soil + h,
      depth = 0.036 * w;
    put(x, soil - 0.104, z, w * 1.062, h + 0.104, w * 1.062, 0x537f22, 'bouquet', { geometry: stalk, yaw: twist, detail });
    put(x, sun, z, w, w, w * 0.818, Math.cos(twist) < 0 ? 0xffcc24 : 0xf5b019, 'bouquet', {
      geometry: petalRing,
      pitch,
      yaw: turn,
      roll: twist,
      detail,
    });
    put(
      x + depth * Math.sin(turn),
      sun - depth * Math.sin(pitch),
      z + depth * Math.cos(turn),
      w * 0.419,
      w * 0.154,
      w * 0.419,
      0x75461c,
      'weave',
      { geometry: orb, pitch: PI / 2 + pitch, yaw: turn, detail },
    );
  };
  // Keep the larger heads on the orchard side of the gate. Each stalk samples
  // its own ground height rather than borrowing the pad under the apiary.
  for (let i = 0; i < 24; i++) {
    const x = -3.544 - (i % 6) * 0.642 - 0.162 * Math.sin(i * 11.23);
    const z = 10.94 + 0.619 * Math.floor(i / 6) + 0.182 * Math.cos(i * 4.41);
    sunflower(
      x,
      z,
      1.253 + 0.317 * Math.sin(i * 3.821),
      0.587 + 0.079 * Math.sin(i * 1.443),
      0.633 + 0.627 * Math.sin(i * 6.827),
      -0.18 + 0.382 * Math.sin(i * 4.19),
      i * 1.838,
      i % 3 === 1 ? 2 : 1,
    );
  }
  for (let i = 0; i < 7; i++) {
    const x = -3.481 - i * 0.519,
      z = i === 0 ? 14.031 : 13.31 + 0.437 * Math.sin(i * 4.592);
    sunflower(
      x,
      z,
      i === 0 ? 1.186 : 1.277 + 0.249 * Math.sin(i * 8.27),
      i === 0 ? 1.062 : 0.827 + 0.103 * Math.cos(4.12 * i),
      0.976 + 0.281 * Math.sin(i * 11.29),
      -0.383 + 0.231 * Math.cos(i * 3.18),
      i * 1.419,
      i === 5 ? 2 : 1,
    );
  }
}

function gate(q, post, x, y) {
  const { rail, put } = fittings(q, post),
    sign = Math.sign(x);
  const u = x + sign * 1.67,
    yy = q.floor(u, 10.24);
  put(x + sign * 0.145, y + 0.867, 10.24, 0.174, 1.559, 0.172, barkWood);
  put(u, yy + 0.716, 10.234, 0.162, 1.381, 0.169, barkWood);
  for (const v of [0, 1]) {
    rail([x, y + 0.284 + v * 0.996, 10.37], [u, yy + 0.284 + v * 0.996, 10.37], 0.149, barkWood);
    rail([x, y + 0.284 + v * 0.996, 10.411], [u, yy + 1.28 - v * 0.996, 10.411], 0.127, 0x8a542f);
    put(x, y + 0.284 + v * 0.996, 10.456, 0.319, 0.153, 0.049, 0x49413d, 'metal');
    put(x, y + 0.284 + v * 0.996, 10.485, 0.072, 0.072, 0.031, 0x958579, 'metal', { geometry: sprig });
  }
}
const barkWood = 0x64412f;

// A short press screw sits entirely over the barrel footprint. Its crossbar
// and discharge spout share the cask's destruction and restoration.
function press(q, x, y, z) {
  const barrel = cooper(q, x, z, y);
  const { put } = fittings(q, barrel);
  const slot = (u, v, n, ...args) => put(x + u, y + v, z + n, ...args);
  slot(0, 1.264, 0, 0.726, 0.107, 0.726, 0x644226, 'wood', { geometry: drum });
  for (const f of [-1, 1]) {
    slot(0.414 * f, 1.403, 0, 0.096, 0.691, 0.119, 0x6a4933);
    slot(0.411 * f, 1.656, 0.119, 0.085, 0.081, 0.073, 0xc2925f, 'metal', { geometry: sprig, detail: 2 });
    slot(0.508 * f, 1.991, 0, 0.149, 0.114, 0.106, 0x95612b, 'wood', { geometry: drum, roll: PI / 2 });
  }
  slot(0, 1.659, 0, 1.084, 0.156, 0.201, 0x7b4a23);
  slot(0, 1.633, 0, 0.149, 0.724, 0.149, iron, 'metal', { geometry: drum });
  for (let j = 0; j < 8; j++)
    slot(0, 1.364 + j * 0.076, 0, 0.186, 0.033, 0.183, 0x342b29, 'metal', { geometry: drum, roll: 0.167, detail: 2 });
  slot(0, 1.988, 0, 0.093, 1.042, 0.106, 0x6d432a, 'wood', { geometry: drum, roll: PI / 2 });
  slot(0, 0.432, 0.536, 0.116, 0.224, 0.117, 0x916235, 'metal', { geometry: drum, pitch: 1.832 });
  slot(0, 0.377, 0.613, 0.119, 0.162, 0.132, 0xb47d3a, 'metal', { geometry: drum });
}

function cart(q) {
  const { add } = q;
  const cart = add(0, 0.93, 0, 1.67, 0.87, 2.81, 0x9c5b2d, 'plank', 'prop');
  const { put } = fittings(q, cart);
  for (const x of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      put(x * 0.85, 0.915, i * 1.238, 0.095, 0.931, 0.103, barkWood);
      put(x * 0.891, 1.21, i * 1.238, 0.049, 0.093, 0.091, iron, 'metal', { geometry: sprig });
      put(x * 0.609, 0.916, 1.414 * i, 0.115, 0.929, 0.102, barkWood);
    }
    put(0, 1.344, x * 1.399, 1.783, 0.15, 0.129, barkWood);
    add(x * 0.82, 1.36, 0, 0.16, 0.13, 2.86, oak, 'wood', 'trim', trim(cart));
    add(x * 0.69, 0.74, 2.47, 0.13, 0.17, 2.63, wood, 'wood', 'trim', trim(cart, { pitch: 0.16 }));
    for (const u of [-0.97, 0.97]) {
      const rim = trim(cart, { geometry: hoop, yaw: PI / 2 });
      add(x * 0.94, 0.6, u, 1.24, 1.24, 0.15, 0x3e302a, 'metal', 'trim', rim);
      add(x * 0.95, 0.6, u, 0.32, 0.27, 0.32, wood, 'wood', 'trim', trim(cart, { geometry: drum, roll: PI / 2 }));
      put(x * 1.097, 0.6, u, 0.237, 0.061, 0.244, 0x5b4135, 'metal', { geometry: drum, roll: PI / 2, detail: 2 });
      put(x * 1.137, 0.6, u, 0.102, 0.091, 0.103, 0xd2934e, 'metal', { geometry: sprig, detail: 2 });
      for (let j = 0; j < 5; j++) {
        add(x * 0.94, 0.6, u, 0.098, 1.13, 0.07, 0xa16538, 'wood', 'trim', trim(cart, { pitch: (j * PI) / 5 }));
      }
    }
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 7; j++) {
      if (j % 2 === 0) {
        const x = (i - 1.5) * 0.35 + 0.037 * Math.sin(i * 2.67 + j * 8.18),
          y = 1.574 + 0.071 * Math.sin(3.2 * i + j),
          z = 0.37 * (j - 3);
        put(x, y, z, 0.031, 0.119, 0.027, 0x563519, 'wood', { roll: 0.29, detail: 2 });
        put(x + 0.054, y + 0.014, z, 0.149, 0.056, 0.074, 0x628c35, 'plain', { geometry: sprig, roll: 0.36, detail: 2 });
      }
      const tint = [0x9a2c20, 0xc64118, 0xb52520, 0xd08c24, 0x969833][(j * 7 + i) % 5];
      add(
        (i - 1.5) * 0.35 + 0.037 * Math.sin(i * 2.67 + j * 8.18),
        1.41 + 0.071 * Math.sin(3.2 * i + j),
        0.37 * (j - 3),
        0.361 + 0.039 * Math.sin(i * 4.7 + j * 5.7),
        0.337 + 0.031 * Math.cos(i * 2.61 + j * 3.73),
        0.355 + 0.03 * Math.sin(i * 5.111 + j * 3.777),
        tint,
        'plain',
        'trim',
        trim(cart, { geometry: orb }),
      );
    }
  q.reserve(0, 1.02, 2.43, 5.71);
}

// Trellis shades the picnic table, with room to circle beneath the beams.
function trellis(q) {
  const { add, floor } = q;
  for (const x of [-2.31, 2.31])
    for (const z of [-1.62, 1.62]) {
      const h = floor(x, z) - 0.24;
      const p = add(x, (h + 3.6) / 2, z, 0.28, 3.6 - h, 0.28, oak, 'wood', 'pillar');
      add(x, h + 0.41, z, 0.53, 0.79, 0.53, stone, 'stone', 'trim', trim(p));
      const { ivy, rail } = fittings(q, p);
      ivy(x, 3.371, z + Math.sign(z) * 0.168, 0.451, 1.843, z > 0 ? 0 : PI);
      rail([x, 2.475, z], [x - Math.sign(x) * 0.746, 3.351, z], 0.177, barkWood);
      rail([x, 2.475, z], [x, 3.358, z - Math.sign(z) * 0.752], 0.177, barkWood);
      lantern(q, x - Math.sign(x) * 0.225, 2.374, z, p);
    }
  for (const z of [-1.62, 1.62]) {
    const beam = add(0, 3.33, z, 5.39, 0.23, 0.3, oak, 'wood', 'roof');

    const { put } = fittings(q, beam);
    for (const f of [-1, 1]) {
      put(f * 2.307, 3.766, z, 0.164, 0.593, 0.171, barkWood);
      put(f * 2.307, 4.059, z, 0.246, 0.092, 0.254, iron, 'metal', { detail: 2 });
    }
    // Five lengths of canvas loosely hung over the orchard table.
    for (let j = -2; j <= 2; j++) {
      put(0.978 * j, 3.721 + Math.abs(j) * 0.091, z * 0.63, 1.034, 0.065, 2.254, j % 2 ? 0xefe1ad : 0xecc77b, 'cloth', {
        roll: 0.092 * j,
      });
      put(0.978 * j, 3.744 + Math.abs(j) * 0.09, z * 1.312, 1.024, 0.18, 0.082, 0xecce89, 'cloth', { roll: 0.092 * j });
    }
  }
  for (let i = -3; i <= 3; i++) add(i * 0.78, 3.56, 0, 0.22, 0.24, 4.18, wood, 'wood', 'roof');
  const seat = add(0, 0.53, 0, 2.54, 1.09, 1.19, wood, 'plank', 'prop');
  add(0, 1.12, 0, 2.82, 0.14, 1.33, oak, 'wood', 'trim', trim(seat));
  for (const z of [-1.11, 1.11]) add(0, 0.3, z, 2.6, 0.6, 0.41, wood, 'wood', 'prop');
  const { put } = fittings(q, seat);
  put(0, 1.196, 0, 2.377, 0.027, 0.704, 0xdb9e36, 'cloth');
  for (const x of [-0.77, 0, 0.77]) {
    put(x, 1.401, 0, 0.368, 0.437, 0.368, gold, 'glass', { geometry: drum });
    put(x, 1.411, 0, 0.383, 0.162, 0.383, 0xffedb3, 'cloth', { geometry: drum });
    put(x, 1.607, 0, 0.391, 0.113, 0.391, 0x7d532d, 'wood', { geometry: drum });
  }
  q.reserve(0, 0, 5.79, 4.23);
  q.pave(0, 0, 5.31, 4.02);
}

export function orchards(ctx, footprints, lots) {
  const barn = lots.find((l) => l.style === 'barn'),
    apiary = lots.find((l) => l.style === 'apiary');
  const q = place(ctx, footprints, 'cider/stacks', barn.x, barn.z, barn.yaw, barn.y);
  const p = q.point(5.81, 0, 13.02);
  cart(place(ctx, footprints, 'cider/wagon', p.x, p.z, barn.yaw + 0.44));
  q.pave(0, 11.71, 13.93, 5.64, 0.08, 1.26);
  q.pave(0, 14.51, 3.68, 12.64, 0, 1.6);
  q.pave(0, -12.84, 3.64, 8.55, 0, 1.52);
  for (const [x, z] of [
    [-4.86, 11.02],
    [-6.79, 11.02],
    [-6.32, 12.29],
    [-4.39, 12.29],
  ]) {
    const h = q.floor(x, z);
    bale(q, x, h, z);
  }
  bale(q, -5.62, q.floor(-5.62, 11.86) + 1.06, 11.86);
  press(q, -3.22, q.floor(-3.22, 12.67), 12.67);
  q.reserve(-5.1, 11.69, 5.96, 3.2);
  fence(q, -9.86, 14.26, 10.63, 0.11);
  fence(q, 8.72, 12.61, 7.5, 0.74);
  fence(q, -14.87, 9.49, 10.35, -PI * 0.5);
  const h = place(ctx, footprints, 'cider/honeyfield', apiary.x, apiary.z, apiary.yaw, apiary.y);
  h.pave(0, 8.71, 3.61, 10.45, 0, 1.38);
  h.pave(0, 6.24, 15.26, 2.62, 0.06, 1.28);
  h.pave(0.08, -7.79, 3.28, 7.46, -0.33);
  h.reserve(7.18, 8.12, 7.84, 2.4);
  fence(h, 8.41, 10.24, 11.01);
  fence(h, -7.54, 10.24, 9.52);
  for (const x of [-2.68, 2.68]) {
    const y = h.floor(x, 10.24);
    const post = h.add(x, y + 0.79, 10.24, 0.25, 1.78, 0.25, oak, 'wood', 'pillar');
    gate(h, post, x, y);
    if (x < 0) garden(h, post);
    h.add(x, y + 1.75, 10.24, 0.34, 0.39, 0.34, wood, 'wood', 'trim', trim(post, { geometry: orb }));
  }
  const tee = h.point(-8.51, 0, 3.91);
  trellis(place(ctx, footprints, 'cider/shade', tee.x, tee.z, apiary.yaw - 0.24));
  for (const [name, a, b] of [
    ['press-track', [-195, 53.8], [-208, 50.2]],
    ['house-track', [-211, 71.2], [-206, 57.8]],
    ['barn-track', [-209.23, 50.07], [-220.25, 40.11]],
    ['honey-track', [-183.51, 79.23], [-188.83, 85.47]],
  ])
    walk(ctx, footprints, 'cider/' + name, a, b, 2.85);
}
