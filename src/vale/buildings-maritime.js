// Saltwind's fittings. The load-bearing part owns its ropework and paint,
// so a dropped yard or a split hull never leaves empty rigging in midair.
import * as T from 'three';
import { crate, drum, gold, hoop, iron, lantern, oak, PI, TAU, trim, wood, wedge } from './buildings-kit.js';

const tar = 0x473329,
  rope = 0xd6a264,
  brass = 0xc68c43,
  copper = 0x887459;

// Two turns of hemp. The inside edges bury into the post, leaving a narrow
// shadow between the two rounded ridges. Low gets one soft wrap at the
// same cost as the old capped cylinder. All posts share this one profile.
function turns(n, rows, twin = true) {
  const positions = [],
    normals = [],
    indices = [];
  for (const turn of twin ? [-1, 1] : [0]) {
    const base = positions.length / 3;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n;
      const rise = 0.029 * Math.sin(a + turn);
      for (let j = 0; j < rows; j++) {
        const t = (j / (rows - 1) - 0.5) * 3.948;
        const r = 0.38 + 0.127 * Math.cos(t);
        const y = turn * 0.233 + rise + (twin ? 0.192 : 0.389) * Math.sin(t);
        const fibre = t + 0.123 * Math.sin(a * 4 + t);
        positions.push(Math.sin(a) * r, y, Math.cos(a) * r);
        normals.push(Math.sin(a) * Math.cos(fibre), Math.sin(fibre) * 0.378, Math.cos(a) * Math.cos(fibre));
        const u = base + i * rows + j,
          v = base + ((i + 1) % n) * rows + j;
        if (j) indices.push(u - 1, v - 1, u, v - 1, v, u);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setIndex(indices);
  return g;
}
const lashing = turns(10, 4);
lashing.qualityVariants = { low: turns(8, 3, false), medium: turns(9, 3) };

// Reuse one gently bowed length between successive points on the line.
// The ends overlap by a few millimetres or bury into the posts, so the
// tubes need no caps.
function cord(n, slices) {
  const g = new T.CylinderGeometry(0.5, 0.5, 1, n, slices, true).rotateZ(-PI / 2);
  const { position, normal } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    position.setX(i, x * 1.008);
    position.setY(i, position.getY(i) + 1.16 * (x * x - 0.25));
    normal.setX(i, -2.32 * x * normal.getY(i));
  }
  return g;
}
const cable = cord(5, 3);
cable.qualityVariants = { low: cord(3, 2), medium: cord(5, 2) };

export function piling(q, id, x, z, y = 0.76, w = 0.44) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const ring = trim(id, { geometry: drum });
  const wear = Math.sin(x * 3.13 + z * 1.93);
  const diameter = w + 0.123 + 0.014 * wear;
  const flax = wear > 0.5 ? 0xbc844a : wear < -0.54 ? 0xa67743 : 0xce9557;
  add(
    x,
    y - 0.253 + 0.046 * wear,
    z,
    diameter,
    0.207 + wear * 0.018,
    diameter,
    flax,
    'plain',
    'trim',
    trim(id, { geometry: lashing, pitch: 0.068 * wear, roll: 0.044 * wear }),
  );
  // Dark, weed-stained ends follow each dock's actual distance to the sea.
  const tide = -0.14 - q.l.y;
  add(x, tide + 0.044, z, w + 0.028, 0.696 + 0.147 * wear, w + 0.028, wear > 0 ? 0x434034 : 0x484132, 'log', 'trim', {
    ...ring,
    detail: 2,
  });
  // Only the heavy apron posts and the end pairs carry an iron ferrule.
  if (w > 0.45 || Math.abs(z) > 16)
    add(x, y - 0.055, z, w + 0.04, 0.061, w + 0.04, 0x474044, 'metal', 'trim', { ...ring, detail: 2 });
  if (w > 0.45) return;
  // Knee timbers bolt into the pile and stay below the planks. Keep the
  // seaward end of the slip and both sides of the wet steps clear.
  const slip = q.l.id === 'saltwind/slip';
  const side = Math.sign(x);
  for (const sign of [-1, 1]) {
    if (slip && z > 8 && sign > 0) continue;
    if (!slip && (z < -15 || sign !== (z > 0 ? -side : side))) continue;
    beam(
      [x, -1.294, z + sign * 0.083],
      [x, slip ? -0.284 : -0.378, z + sign * 1.19],
      0.182,
      wear > 0 ? 0x755036 : 0x66412d,
      'wood',
      'trim',
      trim(id, { name: 'knee-' + id + '-' + sign, detail: 2 }),
    );
  }
  add(x + side * w * 0.49, -1.19, z, 0.066, 0.119, 0.119, 0x43363a, 'metal', 'trim', trim(id, { name: 'bolt-' + id, detail: 3 }));
}

export function mooring(q, id, a, b, drop = 0.43, width = 0.046) {
  if (q.ctx.headless) return;
  const strain = Math.sin(a[2] * 1.947 + a[0] * 1.531);
  const sag = Math.min(drop, 0.464) * (0.88 + 0.245 * strain);
  const yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]);
  const at = (t) => a.map((v, i) => v + t * (b[i] - v) - (i === 1 ? 4 * sag * t * (1 - t) : 0));
  let p = a;
  for (let j = 1; j <= 4; j++) {
    const next = at(j / 4);
    const run = Math.hypot(next[0] - p[0], next[2] - p[2]);
    const rise = next[1] - p[1];
    const roll = Math.atan2(rise, run);
    q.add(
      (p[0] + next[0]) / 2,
      (p[1] + next[1]) / 2,
      (p[2] + next[2]) / 2,
      Math.hypot(run, rise),
      width,
      width,
      strain > 0 ? 0xbd884f : 0xd19955,
      'plain',
      'trim',
      trim(id, { geometry: cable, roll, yaw }),
    );
    p = next;
  }
}

// Interwoven ribbons on an ellipsoidal cargo net. It is reused for the small
// fish basket and the larger crane sling instead of creating hundreds of ties.
function netting(n, step = 1) {
  const p = [],
    indices = [];
  const profile = [0.069, 0.264, 0.381, 0.45, 0.482, 0.489, 0.467, 0.424, 0.37, 0.304, 0.205, 0.106, 0.053];
  for (let i = 0; i < n; i++) {
    for (const winding of [-1, 1]) {
      for (let j = 0; j < profile.length; j += step) {
        const a = (TAU * (i + (n * j * winding) / 24)) / n,
          y = j / (profile.length - 1) - 0.5;
        const r = profile[j] + 0.004 * winding;
        const delta = 0.011 / r;
        const k = p.length / 3;
        for (const u of [a - delta, a + delta]) p.push(r * Math.sin(u), y, r * Math.cos(u));
        if (j) indices.push(k - 2, k - 1, k + 1, k - 2, k + 1, k);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
const net = netting(10);
net.qualityVariants = { low: netting(8, 2), medium: netting(10, 2) };

export function sling(q, id, x, y, z, size = 1) {
  if (q.ctx.headless) return;
  const { add } = q;
  const ropeDrum = trim(id, { geometry: drum });
  add(x, y, z, 1.77 * size, 2.06 * size, 1.77 * size, 0xd5a463, 'plain', 'trim', trim(id, { geometry: net, trim: true }));
  // The crate's bound bundles and the iron ends on the rope share the
  // piling batch. The cargo narrows at the top and bottom of the net.
  for (const [dy, d, h, tint] of [
    [-0.678, 0.814, 0.341, 0x855433],
    [-0.223, 1.324, 0.584, 0x895435],
    [0.196, 1.036, 0.307, 0x835c40],
  ]) {
    add(x, y + dy * size, z, d * size, h * size, d * size, tint, 'panel', 'trim', ropeDrum);
  }
  add(x, y + 1.052 * size, z, 0.267 * size, 0.241 * size, 0.267 * size, tar, 'weave', 'trim', ropeDrum);
  add(x, y - 0.977 * size, z, 0.24 * size, 0.131 * size, 0.24 * size, oak, 'wood', 'trim', ropeDrum);
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6;
    add(
      x + 0.289 * size * Math.sin(a),
      y + (0.319 + 0.042 * Math.cos(a)) * size,
      z + 0.289 * size * Math.cos(a),
      0.337 * size,
      0.324 * size,
      0.337 * size,
      [0x497277, 0xc69d62, 0x98432c][i % 3],
      'cloth',
      'trim',
      trim(id, { geometry: drum, detail: 2 }),
    );
  }
  if (q.l.id !== 'saltwind/slip') {
    for (const h of [-0.419, -0.034]) {
      add(
        x,
        y + h * size,
        z,
        1.353 * size,
        0.073 * size,
        1.353 * size,
        0x473937,
        'metal',
        'trim',
        trim(id, { name: 'cargo-band-' + h, geometry: drum, detail: 2 }),
      );
    }
    return;
  }
  // The fish basket's small derrick is over water. Bolt the stay to the
  // same post as the spar and line, so the entire rig goes with it.
  q.beam([1.43, 2.64, 3.84], [2.245, 3.7, 5.45], 0.118, 0x6d472e, 'wood', 'trim', trim(id, { name: 'derrick-stay' }));
  for (const v of [2.66, 3.41]) {
    add(1.43, v, 3.84, 0.324, 0.136, 0.324, 0x434047, 'metal', 'trim', trim(id, { name: 'collar-' + v, detail: 2 }));
  }
  add(
    2.627,
    3.782,
    6.294,
    0.392,
    0.305,
    0.392,
    0x47312a,
    'wood',
    'trim',
    trim(id, { name: 'derrick-block', geometry: drum, roll: PI / 2 }),
  );
  add(
    2.627,
    3.782,
    6.294,
    0.136,
    0.382,
    0.136,
    brass,
    'metal',
    'trim',
    trim(id, { name: 'derrick-spindle', geometry: drum, roll: PI / 2, detail: 2 }),
  );
  q.beam(
    [1.426, 3.985, 3.84],
    [2.64, 3.964, 6.294],
    0.039,
    0xb88445,
    'wood',
    'trim',
    trim(id, { name: 'derrick-line', detail: 2 }),
  );
}

export function craneGear(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    x = -9,
    z = -18,
    frame = trim(id),
    fine = trim(id, { detail: 2 });
  // The slats stand proud of the wheel rim and the wrought pins sit
  // at the joins, so the treads also read from the side of the house.
  for (const side of [-1, 1]) {
    const u = x + side * 0.87;
    const fitting = (name, extra) => trim(id, { name: name + '-' + side, detail: 2, ...extra });
    add(u, 1.52, z, 2.06, 0.34, 2.06, 0x362923, 'plank', 'trim', trim(id, { geometry: drum, roll: PI / 2, trim: true }));
    add(
      u + side * 0.212,
      1.52,
      z,
      2.11,
      2.11,
      0.176,
      0x844a2b,
      'wood',
      'trim',
      trim(id, { geometry: hoop, yaw: PI / 2, trim: true }),
    );
    add(u + side * 0.29, 1.52, z, 0.426, 0.178, 0.426, 0x60402b, 'wood', 'trim', trim(id, { geometry: drum, roll: PI / 2 }));
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 6;
      add(
        u + side * 0.192,
        1.52,
        z,
        0.134,
        1.964,
        k % 3 ? 0.092 : 0.139,
        k % 3 ? 0x905933 : 0xa67043,
        'wood',
        'trim',
        trim(id, { pitch: a }),
      );
      for (const f of [-1, 1]) {
        const dy = f * Math.cos(a),
          dz = f * Math.sin(a);
        add(
          u,
          1.52 + dy * 1.04,
          z + dz * 1.04,
          0.477,
          0.142,
          0.396,
          [0x996540, 0x744633, 0x875536][k % 3],
          'wood',
          'trim',
          trim(id, { pitch: a, detail: 2 }),
        );
        add(
          u + side * 0.294,
          1.52 + dy * 0.992,
          z + dz * 0.992,
          0.052,
          0.072,
          0.072,
          0x42302a,
          'metal',
          'trim',
          fitting('spoke-' + k + '-' + f, { pitch: a, detail: 3 }),
        );
      }
    }
    beam([x + side * 0.617, 0.28, z], [x, 2.53, z], 0.17, wood, 'wood', 'trim', frame);
    add(x + side * 0.356, 7.337, z, 0.129, 0.728, 0.76, 0x614429, 'wood', 'trim', frame);
    add(x + side * 0.242, 7.41, -11, 0.992, 0.153, 0.992, tar, 'wood', 'trim', trim(id, { geometry: drum, roll: PI / 2 }));
    add(
      x + side * 0.327,
      7.41,
      -11,
      0.763,
      0.061,
      0.763,
      0x97633b,
      'wood',
      'trim',
      fitting('sheave', { geometry: drum, roll: PI / 2 }),
    );
    beam([x + side * 0.339, 7.41, -11], [x + side * 0.268, 7.551, -11.772], 0.142, 0x493e37, 'metal', 'trim', fitting('cheek'));
    add(
      x + side * 0.381,
      7.41,
      -11,
      0.19,
      0.156,
      0.19,
      brass,
      'metal',
      'trim',
      trim(id, { geometry: drum, roll: PI / 2, detail: 2 }),
    );
    beam([x + side * 0.218, 7.74, -17.82], [x + side * 0.17, 7.86, -11], 0.059, tar, 'wood', 'trim', frame);
    beam([x + side * 0.371, 1.74, z - 1.12], [x + side * 0.149, 7.52, z + 0.134], 0.051, 0xbd8949, 'wood', 'trim', fine);
  }
  for (const y of [2.45, 6.82, 7.771]) add(x, y, z, 0.79, 0.141, 0.81, iron, 'metal', 'trim', frame);
  for (const v of [-14.271, -11.74]) {
    const y = 6.8 + (v + 18) * 0.12;
    add(x, y, v, 0.61, 0.621, 0.154, iron, 'metal', 'trim', trim(id, { pitch: -0.119 }));
  }
  // Loaded tackle turns over the sheave's outer edge and returns from
  // the lower block, directly over the iron eye of the cargo sling.
  beam([x, 7.41, -10.56], [x, 5.384, -10.873], 0.055, 0x69472f, 'wood', 'trim', frame);
  beam([x, 7.41, -11.44], [x, 5.384, -11.127], 0.055, 0x8b5934, 'wood', 'trim', trim(id, { name: 'return' }));
  add(x, 5.364, -11, 0.322, 0.211, 0.322, tar, 'wood', 'trim', trim(id, { name: 'block', geometry: drum, roll: PI / 2 }));
  add(
    x,
    5.364,
    -11,
    0.132,
    0.26,
    0.132,
    brass,
    'metal',
    'trim',
    trim(id, { name: 'axle', geometry: drum, roll: PI / 2, detail: 2 }),
  );
  add(x, 5.07, -11, 0.344, 0.429, 0.108, iron, 'metal', 'trim', trim(id, { geometry: hoop, yaw: PI / 2 }));
  sling(q, id, x, 3.823, -11);
}

export function hullBand(q, keel, z) {
  if (q.ctx.headless) return;
  const { add } = q,
    host = trim(keel);
  for (const f of [-1, 1]) {
    const side = { ...host, yaw: (f * PI) / 2 };
    add(2.555 * f, -1.664, z, 0.14, 0.486, 5.947, 0x40372f, 'wood', 'trim', host);
    add(2.579 * f, -0.508, z, 0.29, 0.121, 5.963, 0x99542d, 'wood', 'trim', host);
    add(2.592 * f, -1.204, z, 0.184, 0.078, 5.974, 0xad723c, 'wood', 'trim', host);
    for (let i = -1; i <= 1; i++) {
      const d = z + 1.95 * i;
      add(2.585 * f, -0.842, d, 0.453, 0.414, 0.124, 0x44322b, 'wood', 'trim', { ...side, detail: 2 });
      add(2.653 * f, -0.842, d, 0.323, 0.287, 0.053, 0x23252d, 'plain', 'trim', { ...side, detail: 2 });
      add(2.654 * f, -0.651, d, 0.534, 0.073, 0.162, 0x92653c, 'wood', 'trim', { ...side, detail: 2 });
    }
  }
}

export function gunwale(q, id, f, z) {
  if (q.ctx.headless) return;
  const { add } = q,
    host = trim(id);
  add(f * 2.76, 0.908, z, 0.403, 0.135, 5.989, 0xb97b43, 'wood', 'trim', host);
  // Faded green paint is confined to this section of the ship, behind
  // its projecting ribs. The brass pinstripe ends at the boarding gate.
  add(f * 2.909, 0.604, z, 0.068, 0.447, 5.965, 0x386257, 'wood', 'trim', { ...host, trim: true });
  add(f * 2.933, 0.348, z, 0.068, 0.074, 5.96, 0xd29443, 'wood', 'trim', trim(id, { name: 'rail-' + id, detail: 2 }));
  for (const i of [-2.72, -1.34, 0, 1.34, 2.72]) {
    const d = z + i;
    add(f * 2.805, 0.396, d, 0.386, 1.274, 0.159, 0x613c26, 'wood', 'trim', host);
    add(f * 2.807, 0.958, d, 0.41, 0.146, 0.184, 0x442d1c, 'metal', 'trim', trim(id, { detail: 2 }));
    add(f * 3.023, 0.58, d, 0.05, 0.067, 0.066, brass, 'metal', 'trim', trim(id, { detail: 3 }));
  }
  if (f < 0 && z === -6) landingNet(q, id, -3.1, 0.823, z, true);
  if ((f > 0 && z === 0) || (f < 0 && z === -6)) oars(q, id, f, z);
  // One end is fixed to a surviving pier. Destroying the ship's rail cuts it.
  if (f < 0 && z !== 0) mooring(q, id, [-2.84, 0.761, z * 1.262], [-5.32, 0.53, z * 1.25], 0.62, 0.063);
}

export function shrouds(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    host = trim(id);
  for (const h of [0.11, 0.69, 2.97, 11.22, 13.944]) {
    add(0, h, 1, h < 0.5 ? 0.797 : 0.574, 0.163, h < 0.5 ? 0.797 : 0.574, iron, 'metal', 'trim', trim(id, { geometry: drum }));
  }
  for (const f of [-1, 1]) {
    // Triangular shrouds taper as they rise to the masthead.
    const pin = (i, t) => [f * (2.593 - 2.456 * t), 0.927 + 10.9 * t, 1 + (1 - t) * (3.5 + i * 1.64)];
    for (let i = 0; i < 3; i++) beam(pin(i, 0), pin(i, 1), 0.066, tar, 'wood', 'trim', host);
    for (let j = 1; j < 16; j++) {
      const t = j / 16;
      beam(pin(0, t), pin(2, t), 0.043, 0x94613a, 'wood', 'trim', trim(id, { detail: 2 }));
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8;
    add(
      Math.sin(a) * 0.67,
      12.04,
      1 + Math.cos(a) * 0.67,
      0.111,
      0.873,
      0.135,
      tar,
      'wood',
      'trim',
      trim(id, { yaw: a, detail: 2 }),
    );
  }
  add(0, 14.116, 1, 0.217, 0.328, 0.217, gold, 'metal', 'trim', trim(id, { geometry: drum }));
}

export function sternLamps(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    host = trim(id);
  add(0, 1.17, 9, 5.87, 0.192, 0.393, 0xc28849, 'wood', 'trim', host);
  add(0, 0.204, 9.184, 5.763, 0.152, 0.14, tar, 'wood', 'trim', host);
  add(0, 0.684, 9.197, 0.812, 0.114, 0.812, 0x8b4231, 'anchor', 'trim', trim(id, { geometry: drum, roll: PI / 2, yaw: PI / 2 }));
  for (const sign of [-1, 1]) {
    const x = sign * 2.568;
    add(x, 0.678, 9, 0.242, 1.55, 0.463, oak, 'wood', 'trim', host);
    add(x, 1.464, 9, 0.46, 0.167, 0.484, copper, 'metal', 'trim', host);
    lantern(q, x, 1.805, 9, id);
    for (let i = 1; i <= 2; i++) add(sign * 0.818 * i, 0.753, 9.15, 0.149, 1.158, 0.139, 0x5c3c24, 'wood', 'trim', host);
    beam([x, 0.84, 9.141], [x * 0.68, 0.29, 9.141], 0.123, oak, 'wood', 'trim', trim(id, { detail: 2 }));
  }
}

// The anchor is lashed flat against the port cheek, on the same raked
// plane as the stem. Every fitting leaves with the single prow section.
function bower(q, id) {
  const { add, beam } = q;
  const rake = Math.atan2(2.735, 3.7);
  const c = Math.cos(rake),
    s = Math.sin(rake);
  const point = (t, y, out = 0.181) => [-1.3675 - s * t - c * out, y, -10.84 + c * t - s * out];
  const metal = 0x383437;
  const fix = (name, extra) => trim(id, { name: 'anchor-' + name, detail: 2, ...extra });
  const eye = { geometry: drum, roll: PI / 2, yaw: -rake };
  add(...point(0, 0.567, 0.06), 0.473, 0.161, 0.473, 0x926036, 'metal', 'trim', fix('rim', eye));
  add(...point(0, 0.567, 0.138), 0.34, 0.049, 0.34, 0x291f20, 'plain', 'trim', fix('hawse', eye));
  add(...point(0, 0.466, 0.22), 0.287, 0.322, 0.071, metal, 'metal', 'trim', fix('eye', { geometry: hoop, yaw: PI / 2 - rake }));
  beam(point(0, 0.566, 0.125), point(0, 0.566, 0.261), 0.106, rope, 'wood', 'trim', fix('line'));
  beam(point(0, 0.343), point(0.182, -1.093), 0.111, metal, 'metal', 'trim', fix('shank'));
  beam(point(-0.461, 0.096), point(0.505, 0.217), 0.117, 0x564034, 'wood', 'trim', fix('stock'));
  for (const sign of [-1, 1]) {
    const t = 0.183 + sign * 0.469;
    beam(point(0.184, -1.049), point(t, -0.764), 0.119, metal, 'metal', 'trim', fix('arm-' + sign));
    add(
      ...point(t, -0.678),
      0.27,
      0.287,
      0.104,
      metal,
      'metal',
      'trim',
      fix('fluke-' + sign, { geometry: wedge, yaw: -PI / 2 - rake, roll: sign * 0.334 }),
    );
    beam(
      point(0.022 + 0.36 * sign, 0.157 + 0.045 * sign, 0.016),
      point(0.022 + 0.36 * sign, 0.157 + 0.045 * sign, 0.265),
      0.091,
      rope,
      'wood',
      'trim',
      fix('binding-' + sign, { detail: 3 }),
    );
  }
}

export function bowPaint(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    host = trim(id);
  bower(q, id);
  add(0, 0.98, -9, 5.863, 0.217, 0.382, 0xb97538, 'wood', 'trim', host);
  add(0, 0.233, -12.556, 0.249, 2.81, 0.39, oak, 'wood', 'trim', host);
  for (const sign of [-1, 1]) {
    for (const h of [0.8, 0.12, -0.248, -1.223])
      beam(
        [sign * 2.82, h, -9],
        [0, h + 0.22, -12.76],
        h === 0.12 ? 0.088 : 0.172,
        h === 0.12 ? gold : 0x693b20,
        'wood',
        'trim',
        host,
      );
    beam([sign * 2.763, 0.984, -9], [sign * 1.868, 1.118, -10.189], 0.173, brass, 'metal', 'trim', trim(id, { detail: 2 }));
  }
}

export function shipment(q, x, z, y = 0) {
  const id = crate(q, x, z, y);
  if (q.ctx.headless) return id;
  for (const sign of [-1, 1]) {
    // Each corner batten folds around both faces of the crate.
    for (const u of [-0.466, 0.466]) {
      q.add(x + u, y + 0.488, z + sign * 0.466, 0.143, 0.812, 0.143, oak, 'wood', 'trim', trim(id, { detail: 2 }));
    }
    q.beam(
      [x - 0.377, y + 0.103, z + sign * 0.51],
      [x + 0.377, y + 0.852, z + sign * 0.511],
      0.095,
      wood,
      'wood',
      'trim',
      trim(id),
    );
    q.beam(
      [x + sign * 0.51, y + 0.105, z - 0.37],
      [x + sign * 0.51, y + 0.856, z + 0.37],
      0.091,
      wood,
      'wood',
      'trim',
      trim(id, { detail: 2 }),
    );
  }
  q.add(x, y + 0.972, z, 0.41, 0.023, 0.428, 0x885a33, 'anchor', 'trim', trim(id, { detail: 2 }));
  return id;
}

// A small purse net pulled up to dry on the outside of a rail. The narrow
// profile leaves the water lane and the full walking deck unobstructed.
export function landingNet(q, id, x, y, z, wide) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const h = wide ? 1.72 : 1.396,
    w = wide ? 1.943 : 1.621;
  const close = trim(id, { detail: 2 });
  add(x + 0.099, y + 0.059, z, 0.334, 0.103, 0.174, tar, 'wood', 'trim', close);
  add(x, y - h / 2, z, 0.303, h, w, 0xe6b574, 'plain', 'trim', trim(id, { geometry: net, detail: 2 }));
  for (const s of [-1, 1]) {
    add(x, y - h * 0.5 + s * h * 0.499, z, 0.126, 0.168, 0.182, tar, 'weave', 'trim', trim(id, { geometry: drum, detail: 2 }));
    beam(
      [x + 0.175, y + 0.055, z + s * 0.478 * w],
      [x - 0.008, y - 0.43 * h, z + s * 0.391 * w],
      0.048,
      rope,
      'wood',
      'trim',
      close,
    );
    beam([x - 0.008, y - 0.43 * h, z + s * 0.391 * w], [x, y - h, z], 0.042, rope, 'wood', 'trim', close);
    for (let i = 0; i < 3; i++) {
      const t = 0.223 + i * 0.244;
      const point = [x + 0.175 - 0.183 * t, y + 0.055 - (0.055 + 0.43 * h) * t, z + s * w * (0.478 - 0.087 * t)];
      add(
        ...point,
        0.137,
        0.176,
        0.141,
        i === 1 ? 0xab4128 : 0xdeb766,
        'wood',
        'trim',
        trim(id, { detail: 3, pitch: s * 0.194 }),
      );
    }
  }
}

// Helmsman's station fitted to the inside of the stern. The grip tips
// stop below the existing rail cap, leaving its firing line open.
export function helm(q, id) {
  if (q.ctx.headless) return;
  const { add } = q,
    host = trim(id),
    fine = trim(id, { detail: 2 });
  add(0, 0.629, 8.822, 1.436, 0.856, 0.161, 0x482e24, 'plank', 'trim', host);
  add(0, 0.642, 8.771, 0.146, 0.809, 0.11, tar, 'wood', 'trim', fine);
  add(0, 0.654, 8.677, 0.799, 0.799, 0.112, 0xd69c54, 'wood', 'trim', trim(id, { geometry: hoop }));
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 4;
    add(0, 0.654, 8.676, 0.972, 0.048, 0.066, 0xe2ae63, 'wood', 'trim', trim(id, { roll: a }));
    for (const sign of [-1, 1])
      add(
        0.454 * sign * Math.cos(a),
        0.654 + 0.454 * sign * Math.sin(a),
        8.679,
        0.103,
        0.067,
        0.079,
        0xb06735,
        'wood',
        'trim',
        trim(id, { roll: a, detail: 2 }),
      );
  }
  add(0, 0.654, 8.645, 0.184, 0.22, 0.184, 0xeaac41, 'metal', 'trim', trim(id, { geometry: drum, pitch: PI / 2 }));
  add(0, 0.654, 8.533, 0.069, 0.071, 0.029, tar, 'metal', 'trim', fine);
  for (const f of [-1, 1]) {
    add(f * 1.729, 0.58, 8.823, 1.416, 0.629, 0.124, 0x37645c, 'plank', 'trim', fine);
    for (const y of [0.23, 0.937]) add(f * 1.729, y, 8.792, 1.556, 0.083, 0.087, 0xc18340, 'wood', 'trim', fine);
    add(
      f * 1.736,
      0.57,
      8.766,
      0.543,
      0.079,
      0.543,
      0x33535c,
      'anchor',
      'trim',
      trim(id, { geometry: drum, roll: PI / 2, yaw: -PI / 2, detail: 2 }),
    );
  }
}

export function logBook(q, id, x, z) {
  if (q.ctx.headless) return;
  const { add } = q,
    host = trim(id),
    fine = trim(id, { detail: 2 });
  // Parcel labels, wax seal and the brass binnacle sit flush on the actual
  // cargo chest, so it still doubles as a usable step onto the gunwale.
  add(x, 0.974, z, 0.831, 0.055, 0.692, 0x793e24, 'wood', 'trim', host);
  add(x - 0.148, 1.011, z, 0.426, 0.024, 0.577, 0xe6d598, 'vellum', 'trim', trim(id, { yaw: 0.111 }));
  add(x - 0.017, 1.04, z + 0.112, 0.077, 0.039, 0.077, 0x9b3920, 'plain', 'trim', trim(id, { geometry: drum, detail: 2 }));
  add(x + 0.239, 1.018, z - 0.128, 0.339, 0.07, 0.339, brass, 'metal', 'trim', trim(id, { geometry: drum }));
  add(x + 0.239, 1.049, z - 0.128, 0.288, 0.027, 0.288, 0x30505b, 'plain', 'trim', trim(id, { geometry: drum }));
  add(x + 0.239, 1.065, z - 0.128, 0.223, 0.014, 0.017, 0xe9cab0, 'metal', 'trim', fine);
  add(x + 0.239, 1.065, z - 0.128, 0.018, 0.014, 0.231, 0xe9cab0, 'metal', 'trim', fine);
  for (const sign of [-1, 1]) {
    const yaw = 0.671;
    add(
      x + 0.239 + Math.sin(yaw) * 0.061 * sign,
      1.079,
      z - 0.128 + Math.cos(yaw) * 0.061 * sign,
      0.062,
      0.118,
      0.014,
      sign < 0 ? 0xb72820 : 0xc28f53,
      'metal',
      'trim',
      trim(id, { yaw, pitch: (sign * PI) / 2, geometry: wedge, detail: 2 }),
    );
  }
  add(x + 0.185, 1.009, z + 0.252, 0.409, 0.071, 0.069, 0xd19959, 'wood', 'trim', trim(id, { yaw: -0.159, detail: 2 }));
}

// Ship's stores line the inside of the existing rail. The oars follow the
// length of a single hull section so the rack parts with its owner.
function oars(q, id, side, z) {
  const { add } = q;
  const close = trim(id, { detail: 2 });
  for (const i of [-1, 1]) {
    const x = side * 2.581,
      y = 0.464 + i * 0.175;
    add(x, y, z, 0.091, 0.09, 4.936, 0xbe8245, 'wood', 'trim', close);
    add(x, y, z + 2.042, 0.103, 0.209, 1.148, i < 0 ? 0x307371 : 0xa8422d, 'wood', 'trim', close);
    add(x, y, z + 1.661, 0.112, 0.218, 0.081, 0xe6b151, 'wood', 'trim', close);
    add(x, y, z - 2.427, 0.134, 0.113, 0.184, oak, 'wood', 'trim', close);
    add(side * 2.546, 0.467, z + i * 1.184, 0.117, 0.653, 0.124, tar, 'wood', 'trim', close);
    add(side * 2.557, 0.171, z + i * 1.184, 0.243, 0.076, 0.131, brass, 'metal', 'trim', close);
  }
}

// Caulked lids sit less than a hand above the planks. The hold can read
// as usable storage without pretending there is a second walkable deck.
export function hatch(q, id, z) {
  if (q.ctx.headless) return;
  const { add } = q;
  const x = z < 0 ? -0.46 : 0.14,
    centre = z < 0 ? -4.893 : 5.096;
  const coaming = trim(id),
    fine = trim(id, { detail: 2 });
  const fore = z < 0;
  add(x, 0.02, centre, 1.733, 0.036, 2.056, tar, 'wood', 'trim', coaming);
  add(x, 0.037, centre, 1.492, 0.025, 1.802, fore ? 0x4a342b : 0x946342, fore ? 'panel' : 'plank', 'trim', coaming);
  for (const sign of [-1, 1]) {
    add(x + sign * 0.805, 0.043, centre, 0.117, 0.054, 2.003, oak, 'wood', 'trim', fine);
    add(x, 0.043, centre + sign * 0.954, 1.531, 0.054, 0.111, oak, 'wood', 'trim', fine);
    add(x, 0.064, centre + sign * 0.741, 1.627, 0.035, 0.088, iron, 'metal', 'trim', coaming);
    for (const k of [-1, 1]) add(x + k * 0.663, 0.087, centre + sign * 0.741, 0.076, 0.025, 0.065, brass, 'metal', 'trim', fine);
  }
  if (fore) {
    for (let j = -3; j <= 3; j++)
      add(x + j * 0.213, 0.061, centre, 0.081, 0.023, 1.819, 0x9d693e, 'wood', 'trim', j % 2 ? fine : coaming);
    for (const j of [-0.381, 0, 0.381])
      add(x, 0.068, centre + j, 1.464, 0.033, 0.059, 0x94633b, 'wood', 'trim', j ? fine : coaming);
  } else {
    add(x, 0.055, centre, 0.048, 0.028, 1.82, tar, 'metal', 'trim', fine);
    for (const j of [-1, 1]) add(x + 0.114 * j, 0.066, centre, 0.107, 0.066, 0.278, brass, 'metal', 'trim', fine);
  }
}

export function mastFittings(q, id) {
  if (q.ctx.headless) return;
  const { add } = q;
  const frame = trim(id, { detail: 2 });
  for (const y of [0.411, 2.582]) {
    add(0, y, 1, 0.486, 0.201, 0.486, rope, 'weave', 'trim', trim(id, { geometry: drum }));
  }
  // Crossbar and belaying pins for the running rigging.
  add(0, 0.905, 0.792, 0.966, 0.078, 0.166, tar, 'wood', 'trim', frame);
  for (const sign of [-1, 1]) {
    add(sign * 0.31, 0.82, 0.882, 0.098, 0.207, 0.326, oak, 'wood', 'trim', frame);
    add(sign * 0.371, 0.965, 0.795, 0.071, 0.378, 0.069, brass, 'metal', 'trim', frame);
    add(sign * 0.37, 1.159, 0.796, 0.102, 0.079, 0.101, oak, 'wood', 'trim', frame);
    q.beam([sign * 0.363, 1.073, 0.764], [sign * 0.149, 2.819, 0.858], 0.038, rope, 'wood', 'trim', frame);
  }
  add(-0.341, 0.771, 0.721, 0.194, 0.679, 0.055, rope, 'wood', 'trim', trim(id, { geometry: hoop, detail: 2 }));
}

// The stem runs diagonally through the bow rail. A chock bolted around the
// lower end and bindings on the same spar disappear with that timber.
export function bowsprit(q, id) {
  if (q.ctx.headless) return;
  const { add } = q;
  const pitch = Math.atan2(2.47, 6),
    frame = trim(id);
  add(0, 0.098, -7.243, 0.597, 0.181, 0.812, tar, 'wood', 'trim', frame);
  for (const sign of [-1, 1])
    add(sign * 0.16, 0.195, -7.466, 0.134, 0.261, 0.651, oak, 'wood', 'trim', trim(id, { detail: 2, pitch }));
  for (const z of [-7.512, -8.91, -11.935, -12.604]) {
    const u = -(z + 7) / 6,
      y = 2.47 * u;
    add(
      0,
      y,
      z,
      0.299,
      0.296,
      0.203,
      u < 0.255 ? iron : rope,
      u < 0.255 ? 'metal' : 'weave',
      'trim',
      trim(id, { detail: 2, pitch }),
    );
  }
}
