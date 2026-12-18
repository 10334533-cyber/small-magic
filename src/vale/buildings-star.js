import { BufferGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { bouquet, trailIvy } from './architecture-ivy.js';
import {
  arch,
  door,
  dome,
  drum,
  gold,
  hoop,
  iron,
  lantern,
  oak,
  orb,
  PI,
  spot,
  stone,
  table,
  trim,
  wood,
} from './buildings-kit.js';
import { place, vault } from './buildings-place.js';
import { meridian, studyWall, stacks, readingBench, windingCase, ceilingDial } from './buildings-study.js';

const brass = 0xca8538,
  bronze = 0x764029,
  copper = 0x7b8b82;

// A chased compass rose repeats on the orrery and the arch keystone.
// Its rays are tiny, flat inlays in the existing box batch.
function compass(put, size) {
  for (let j = 0; j < 8; j++) {
    const theta = (j * PI) / 4;
    const ray = size * (j % 2 ? 0.31 : 0.494),
      end = ray * 0.5;
    put(Math.sin(theta) * end, Math.cos(theta) * end, size * 0.068, ray, -theta, j % 2 ? brass : gold);
  }
}

// Only the projection table is close enough to show the facets of a standard
// orb. One seamless surface shares the regular trim material and LOD rules.
let sunSphere;
function projectionSun() {
  if (!sunSphere) {
    sunSphere = new SphereGeometry(.5, 32, 18);
    sunSphere.qualityVariants = { low: orb, medium: new SphereGeometry(.5, 20, 12) };
  }
  return sunSphere;
}

function armillary(q, x, z, y, garden = false) {
  const { add } = q;
  const block = add(x, y + 0.81, z, 1.51, 1.62, 1.51, stone, 'stone', 'prop');
  if (q.ctx.headless) return;
  add(x, y + 1.59, z, 1.74, 0.31, 1.74, 0xd7c9a9, 'stone', 'trim', trim(block));
  add(x, y + 0.15, z, 1.66, 0.32, 1.66, 0x918169, 'stone', 'trim', trim(block));
  const metal = (yOffset, w, h, color, geometry = drum) =>
    add(x, y + yOffset, z, w, h, w, color, 'metal', 'trim', trim(block, { geometry }));
  metal(1.81, 0.87, 0.18, brass);
  metal(1.94, 0.51, 0.12, gold);
  metal(2.09, 0.28, 0.39, brass);
  metal(2.25, 0.4, 0.13, gold);
  if (!garden) {
    // At the heart of the reading room a table orrery models a sunrise.
    const navy = 0x14234a, gilt = 0xffcb6a;
    metal(2.34, 1.67, .15, bronze);
    metal(2.427, 1.72, .066, gold);
    // The tower clockmaker's engraved dial in a brass-edged enamel case.
    add(x, y + 2.49, z, 1.636, .09, 1.636, navy, 'plain', 'trim', trim(block, { geometry: drum, visualMat: 'dial' }));
    metal(2.692, .137, .361, navy);
    const boss = (u, rise, v, diameter, h, tone, level = 2) =>
      add(x + u, y + rise, z + v, diameter, h, diameter, tone, 'metal', 'trim',
        trim(block, { geometry: drum, detail: level }));
    boss(0, 2.554, 0, .414, .056, brass, 1);
    boss(0, 2.58, 0, .313, .041, navy);
    boss(0, 2.627, 0, .217, .124, brass, 1);
    boss(0, 2.702, 0, .257, .044, gilt, 1);
    boss(0, 2.728, 0, .306, .022, bronze);
    // Instrument case and dial are relief on the existing solid plinth.
    windingCase(q, block, x, y, z);
    const detail = trim(block, { detail: 2 });
    add(x, y + 0.862, z + 0.766, 0.981, 0.981, 0.092, bronze, 'wood', 'trim', detail);
    add(x, y + 0.862, z + 0.813, 0.832, 0.832, 0.041, 0x204456, 'plain', 'trim', detail);
    add(x, y + 0.862, z + 0.841, 0.752, 0.752, 0.027, brass, 'metal', 'trim', { ...detail, geometry: hoop });
    compass(
      (u, v, w, h, roll, col) => add(x + u, y + 0.862 + v, z + 0.846, w, h, 0.04, col, 'metal', 'trim', { ...detail, roll }),
      0.687,
    );
    add(x, y + 0.862, z + 0.865, 0.109, 0.052, 0.109, gold, 'metal', 'trim', { ...detail, geometry: drum, pitch: PI / 2 });
    for (let j = 0; j < 12; j++) {
      const a = (j + .5) * PI / 6;
      add(x + .806 * Math.sin(a), y + 2.348, z + .806 * Math.cos(a), .185, .094, .062,
        navy, 'plain', 'trim', trim(block, { yaw: a, detail: 2 }));
      add(x + .842 * Math.sin(a), y + 2.348, z + .842 * Math.cos(a), .054, .054, .018,
        gilt, 'metal', 'trim', trim(block, { yaw: a, roll: PI / 4, detail: 3 }));
    }
    // Keep the lamp and its original radius and centre.
    add(x, y + 3.05, z, .64, .64, .64, 0xffb149, 'glow', 'trim',
      trim(block, { geometry: orb, visualGeometry: projectionSun(), visualMat: 'miniatureSun', light: true }));
    for (const [radius, angle, height, size, color, arm] of [
      [.69, 1.84, .26, .23, 0xb44029, 2.601],
      [.97, 4.49, .59, .33, 0x259297, 2.65],
      [1.22, .78, .33, .19, 0xffcb73, 2.692],
    ]) {
      const u = radius * Math.sin(angle), v = radius * Math.cos(angle), apex = 2.61 + height;
      // Three independent levers with dark inlaid channels, a gilded journal
      // at each elbow, and a flared socket clasping the base of each planet.
      const strip = (rise, w, h, d, tone, level) =>
        add(x + u * .5, y + rise, z + v * .5, w, h, d, tone, 'metal', 'trim', trim(block, { yaw: angle, detail: level }));
      strip(arm, .077, .041, radius, gold, 1);
      strip(arm + .022, .034, .009, radius - .134, navy, 2);
      boss(u, arm, v, .118, .078, brass, 1);
      boss(u, arm - .041, v, .086, .028, bronze);
      boss(u, arm + .041, v, .086, .033, gilt);
      boss(u, (arm + apex) * .5, v, .044, apex - arm, gold, 1);
      const cradle = apex - .456 * size;
      boss(u, cradle - .013, v, .102, .046, bronze);
      boss(u, cradle + .012, v, .151, .027, gold);
      add(x + u, y + apex, z + v, size, size, size, color, 'metal', 'trim', trim(block, { geometry: orb }));
      if (size >= .23) {
        const span = size > .3 ? .499 : .245;
        if (size > .3) {
          const axle = side => [x + u + side * .235 * Math.cos(angle + .39), y + apex, z + v - side * .235 * Math.sin(angle + .39)];
          q.beam(axle(-1), axle(1), .016, brass, 'metal', 'trim', detail);
        }
        add(x + u, y + apex, z + v, span, span, .017, gilt, 'metal', 'trim',
          trim(block, { geometry: hoop, pitch: size > .3 ? 1.1 : 1.82, yaw: angle + .39, detail: 2 }));
      }
    }
    return;
  }
  const center = y + 3.44;
  for (const [diameter, yaw, pitch, color] of [
    [2.55, 0.18, 0, brass],
    [2.99, 0, PI / 2, gold],
    [1.97, 1.32, 0.29, gold],
    [1.89, 0.12, 1.02, brass],
  ]) {
    add(x, center, z, diameter, diameter, 0.16, color, 'metal', 'trim', trim(block, { geometry: hoop, yaw, pitch }));
  }
  const direction = [0.48, 0.8, -0.36];
  const axle = (t) => [x + t * direction[0], center + t * direction[1], z + t * direction[2]];
  q.beam(axle(-1.64), axle(1.69), 0.075, gold, 'metal', 'trim', trim(block));
  for (const t of [-1.62, 1.69])
    add(...axle(t), 0.16, 0.16, 0.16, gold, 'metal', 'trim', trim(block, { geometry: orb, detail: 2 }));
  metal(4.72, 0.085, 0.32, gold);
  metal(4.88, 0.26, 0.26, gold, orb);
  add(x, center, z, 0.55, 0.55, 0.55, 0xf4b957, 'metal', 'trim', trim(block, { geometry: orb, light: true }));
}

// Two shells slide aside along X. The original solid dome remains visible in
// the central strip as dark glazing, so a spell always hits a closed surface.
let shutterGeometry;
function shutters() {
  if (shutterGeometry) return shutterGeometry;
  const positions = [],
    indices = [],
    n = 17;
  // Profile across each shutter, including its rolled lip and standing seams.
  const profile = [
    [0.317, 0.974],
    [0.317, 1.027],
    [0.354, 1.027],
    [0.354, 1],
  ];
  for (const a of [0.56, 0.79, 1.02, 1.25]) {
    profile.push([a - 0.018, 1], [a - 0.01, 1.02], [a + 0.01, 1.02], [a + 0.018, 1]);
  }
  profile.push([1.41, 1], [PI / 2, 1]);
  for (const side of [-1, 1]) {
    for (let i = 0; i < profile.length; i++) {
      const [a, r] = profile[i];
      const lift = i === 0 ? 1 : 1 + 0.22 * Math.max(0, 0.87 - a) ** 2;
      for (let j = 0; j <= n; j++) {
        const u = (j * PI) / n,
          radial = r * Math.cos(a);
        positions.push(0.5 * side * r * Math.sin(a), lift * radial * Math.sin(u) - 0.5, 0.5 * radial * Math.cos(u));
        if (i && j) {
          const p = positions.length / 3 - 1,
            q = p - n - 1;
          // At the pole both ends of a rim segment are the same point.
          if (i < profile.length - 1) {
            if (side > 0) indices.push(q - 1, p - 1, p);
            else indices.push(q - 1, p, p - 1);
          }
          if (side > 0) indices.push(q - 1, p, q);
          else indices.push(q - 1, q, p);
        }
      }
    }
  }
  shutterGeometry = new BufferGeometry();
  shutterGeometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shutterGeometry.setIndex(indices);
  shutterGeometry.computeVertexNormals();
  return shutterGeometry;
}

function telescope(q, owner) {
  const { add } = q;
  add(0, 9.28, 0, 14.57, 5.57, 14.57, copper, 'copper', 'trim', trim(owner, { geometry: shutters() }));
  add(0, 6.72, 0, 15.28, 0.52, 15.28, 0x947459, 'copper', 'trim', trim(owner, { geometry: drum }));
  add(0, 6.97, 0, 15.34, 0.07, 15.34, 0xb37b45, 'metal', 'trim', trim(owner, { geometry: drum }));
  const yaw = 0.949,
    pitch = 1.042,
    scale = 0.875;
  const base = [-0.67, 7.66, 6.99];
  const [x, y, z] = base;
  const axis = [Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), Math.sin(pitch) * Math.cos(yaw)];
  const along = (t) => [x + scale * t * axis[0], y + scale * t * axis[1], z + scale * t * axis[2]];
  const tube = trim(owner, { geometry: drum, yaw, pitch });
  for (const [t, width, len, color] of [
    [-0.25, 0.85, 2.95, brass],
    [-0.66, 1.29, 0.2, gold],
    [0.39, 1.31, 0.29, bronze],
    [0.52, 1.39, 0.1, gold],
    [1.62, 1.08, 2.52, brass],
    [1.91, 1.21, 0.09, gold],
    [3.69, 1.28, 2.45, 0xba7841],
    [2.53, 1.39, 0.1, gold],
    [3.29, 1.37, 0.07, gold],
    [4.71, 1.47, 0.33, bronze],
    [4.59, 1.51, 0.07, brass],
    [4.99, 1.67, 0.38, brass],
    [5.19, 1.76, 0.15, 0xf7c46a],
    [5.28, 1.31, 0.07, 0x3c2925],
    [5.33, 1.12, 0.051, 0x413660],
  ])
    add(...along(t), width * scale, len * scale, width * scale, color, 'metal', 'trim', tube);
  add(...along(5.35), 0.85, 0.143, 0.85, 0x8c86c4, 'glass', 'trim', trim(owner, { geometry: orb, yaw, pitch }));
  add(x, 6.99, z, 1.77, 0.22, 1.77, bronze, 'metal', 'trim', trim(owner, { geometry: drum }));
  for (const side of [-1, 1]) {
    const px = x + side * 0.63 * Math.cos(yaw),
      pz = z - side * 0.63 * Math.sin(yaw);
    add(px, 7.34, pz, 0.22, 0.92, 0.38, brass, 'metal', 'trim', trim(owner, { yaw }));
    add(px, y, pz, 0.41, 0.44, 0.41, gold, 'metal', 'trim', trim(owner, { geometry: drum, yaw, roll: PI / 2 }));
    if (side === -1) {
      const wheel = [px - 0.24 * Math.cos(yaw), y, pz + 0.24 * Math.sin(yaw)];
      const settings = trim(owner, { yaw: yaw + PI / 2, detail: 2 });
      add(...wheel, 0.88, 0.88, 0.075, brass, 'metal', 'trim', { ...settings, geometry: hoop });
      for (let i = 0; i < 3; i++)
        add(...wheel, 0.81, 0.045, 0.07, bronze, 'metal', 'trim', { ...settings, roll: (i * PI) / 3 });
      add(
        ...wheel,
        0.13,
        0.155,
        0.13,
        brass,
        'metal',
        'trim',
        trim(owner, { geometry: drum, yaw, roll: PI / 2, detail: 2 }),
      );
    }
  }
}

// One ring shared by all ten windows. The faces are bevelled individually
// so the sun catches the mitres, without submitting each keystone separately.
let windowMasonry;
function surround() {
  if (windowMasonry) return windowMasonry;
  const pos = [];
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const count = 14,
    step = (2 * PI) / count;
  for (let j = 0; j < count; j++) {
    const angle = j * step,
      outer = j === 0 ? 0.5 : 0.477;
    const outline = (z, bevel) => {
      const corner = (s, r) => [r * Math.sin(angle + s), r * Math.cos(angle + s), z];
      const a = step * 0.495 - bevel;
      const inside = 0.368 + bevel * 0.4,
        outside = outer - bevel * 0.4;
      return [corner(-a, outside), corner(-a, inside), corner(a, inside), corner(a, outside)];
    };
    const height = j === 0 ? 0.5 : 0.36 - 0.05 * (j % 3);
    const foot = outline(-0.5, 0),
      lip = outline(height - 0.09, 0),
      face = outline(height, 0.023);
    quad(...face);
    for (let k = 0; k < 4; k++) {
      const next = (k + 1) % 4;
      quad(foot[k], foot[next], lip[next], lip[k]);
      quad(lip[k], lip[next], face[next], face[k]);
    }
  }
  windowMasonry = new BufferGeometry();
  windowMasonry.setAttribute('position', new Float32BufferAttribute(pos, 3));
  windowMasonry.computeVertexNormals();
  return windowMasonry;
}

// A small local frame keeps the outer render, windows and vines joined at
// the mitres of the twelve structural wall faces.
function facade(q, parent, a, i) {
  const s = Math.sin(a),
    c = Math.cos(a);
  const panel = (x, y, r, w, h, d, col, mat, opts = {}) =>
    q.add(s * r + c * x, y, c * r - s * x, w, h, d, col, mat, 'trim', trim(parent, { yaw: a, ...opts }));
  const entry = i % 6 === 0;
  studyWall(panel, i);
  panel(0, 5.99, 6.88, 3.76, 0.22, 0.62, 0x70412b, 'wood');
  for (const k of [-1, 1]) panel(k * 1.65, 5.83, 7.03, 0.25, 0.46, 0.69, oak, 'wood', { pitch: -0.37 });
  if (entry) {
    if (i === 6) starChart(q, parent);
    // Recessed wood at the spring line, stone voussoirs farther forward.
    vault(q, 0, 2.46, c * 6.66, 3.79, 1.59, 0.54, 0xe4cfad, parent);
    arch(q, 0, 2.47, c * 6.93, 1.63, 1.45, 0.22, 0.57, 0x6d4328, parent);
    for (const k of [-1, 1]) {
      panel(1.84 * k, 1.21, 7, 0.46, 2.49, 0.47, 0xb6a084, 'stone');
      panel(1.84 * k, 2.43, 7.02, 0.55, 0.18, 0.55, 0xd9c59f, 'stone');
      panel(1.84 * k, 0.21, 7.01, 0.58, 0.42, 0.56, 0xa8937a, 'stone');
    }
    for (let j = -5; j <= 5; j++) {
      const theta = (j * PI) / 11;
      panel(
        1.78 * Math.sin(theta),
        2.49 + 1.63 * Math.cos(theta),
        7.04,
        0.51,
        j ? 0.41 : 0.58,
        j ? 0.44 : 0.54,
        [0xcab69b, 0xb9a080, 0xd9c8a3][Math.abs(j) % 3],
        'stone',
        { roll: -theta },
      );
    }
    return;
  }
  panel(0, 0.53, 6.77, 3.77, 1.09, 0.54, 0xb4a28d, 'wetstone');
  panel(0, 1.07, 6.78, 3.79, 0.13, 0.59, 0xc5b699, 'stone', { detail: 2 });
  if ([3, 5, 7, 9].includes(i)) {
    library(q, parent, a);
    stacks(panel, i);
  } else {
    panel(0, 0.862, 6.314, 3.35, 1.71, 0.153, 0x985e41, 'panel', { trim: true });
    panel(0, 1.718, 6.307, 3.351, 0.118, 0.261, 0x63402e, 'wood', { trim: true });
  }
  const y = 3.56;
  panel(0, y, 6.295, 1.87, 0.13, 1.87, 0xffc882, 'glass', { pitch: PI / 2, geometry: drum });
  panel(0, y, 6.19, 2.07, 2.07, 0.28, oak, 'wood', { geometry: hoop });
  panel(0, y, 6.215, 1.92, 0.122, 0.087, oak, 'wood');
  panel(0, y, 6.211, 0.127, 1.92, 0.098, oak, 'wood');
  panel(0, y, 7, 2.011, 0.18, 2.011, 0xffac49, 'glow', { light: false, pitch: PI / 2, geometry: drum });
  panel(0, y, 7.075, 2.16, 2.16, 0.3, 0x604129, 'wood', { geometry: hoop });
  panel(0, y, 7.12, 1.98, 0.124, 0.13, oak, 'wood');
  panel(0, y, 7.119, 0.132, 1.98, 0.14, oak, 'wood');
  panel(0, y, 7.069, 2.803, 2.803, 0.382, 0xd5c2a0, 'plain', { geometry: surround(), detail: 2 });
  // A low bank at the mortar line ties the climbing roses into the orchard.
  // Keep it on the wall side of the spiral and clear of both door reveals.
  if (i === 11 || i === 10 || i === 1) {
    const bank =
      i === 11
        ? [
            [-1.37, 0.861],
            [-0.93, 0.65],
            [0.02, 1.045],
            [0.59, 0.835],
            [1.178, 0.64],
          ]
        : i === 10
          ? [
              [0.74, 0.73],
              [1.384, 0.905],
            ]
          : [
              [-0.967, 0.61],
              [-0.54, 0.55],
            ];
    for (const [x, k] of bank) {
      panel(x, 0.139 * k, 7.088, 0.97 * k, 0.461 * k, 0.632 * k, x < 0 ? 0x517033 : 0x4c6227, 'grass', {
        geometry: orb,
        detail: 2,
      });
      const roll = 0.29 * Math.sin(x * 4 + i);
      panel(
        x,
        0.396 * k,
        7.214,
        0.921 * k,
        0.886 * k,
        0.724 * k,
        x < -0.8 || (x > 0.25 && x < 0.91) ? 0xe3b8ed : 0xffe7cd,
        'bouquet',
        { geometry: bouquet, pitch: -0.45, roll, yaw: a + 0.21 * Math.sin(x * 6), detail: 2 },
      );
    }
  }
  if (i === 11 || i === 10 || i === 1 || i === 5 || i === 8) {
    const vine = (x, top, w, h, color) =>
      trailIvy(
        (_id, u, v, r, width, height, d, col, mat, opts) =>
          panel(u, v, r, width, height, d, col, mat, { ...opts, detail: 2 }),
        parent,
        x,
        top,
        7.026,
        w,
        h,
        a,
        color,
      );
    if (i !== 11) {
      vine(1.42, 5.99, 1.64, i % 2 ? 2.51 : 3.37, 0x436a2c);
      vine(1.61, 5.93, 1.01, 1.68, 0x86b13a);
      vine(1.68, 3.04, 0.86, 2.54, 0x578432);
    } else {
      // The runner arcs from the ground, around the left window and up to
      // the arch. Each flowering spray touches both the vine and the wall.
      let last = [-1.68, 0.39];
      for (let j = 0; j < 8; j++) {
        const x = -1.54 + 0.45 * j;
        const top = 1.42 + 0.16 * j + (0.92 * Math.max(0, j - 5) ** 2) / 4;
        const dx = x - last[0],
          dy = top - last[1];
        panel(x - dx * 0.5, top - dy * 0.5, 7.003, Math.hypot(dx, dy) + 0.04, 0.059, 0.046, 0x456325, 'wood', {
          roll: Math.atan2(dy, dx),
          detail: 2,
        });
        last = [x, top];
        vine(x, top + 0.094, 1.14, 1.48 - 0.064 * j, j % 2 ? 0x739d31 : 0x4a722c);
        if (j === 3 || j === 5) vine(x - 0.186, top - 0.45, 0.863, 0.879, 0x6d8f27);
        if (j === 6) continue;
        panel(x, top - 0.111, 7.123, 0.82, 0.83, 0.59, j % 3 === 0 ? 0xe3a4de : 0xffebbd, 'bouquet', {
          geometry: bouquet,
          roll: j === 7 ? 0.98 : 0.28 + 0.13 * Math.sin(2.1 * j),
          detail: 2,
        });
      }
    }
  }
}

// A swung-open, curved oak door and ironwork are outside the clear passage.
// All its fittings leave with the doorway's original lintel.
function entrance(q, parent) {
  const { add } = q;
  const yaw = -0.69;
  const joinery = (u, y, d, w, h, depth, col, mat, opts = {}) =>
    add(
      1.66 + u * Math.cos(yaw) + d * Math.sin(yaw),
      y,
      7.23 - u * Math.sin(yaw) + d * Math.cos(yaw),
      w,
      h,
      depth,
      col,
      mat,
      'trim',
      trim(parent, { yaw, ...opts }),
    );
  const top = (t) => 3.72 - 1.16 * (1 - t / 8) ** 2;
  for (let j = 0; j < 8; j++) {
    const h = (top(j) + top(j + 1)) / 2,
      dy = top(j + 1) - top(j);
    joinery((j + 0.5) * 0.18, 0.075 + h / 2, 0, 0.18, h, 0.158, [0x71482d, 0x865332, 0x845234, 0x744834][j % 4], 'wood');
    joinery((j + 0.5) * 0.18, 0.075 + h, 0, Math.hypot(0.18, dy) + 0.016, 0.15, 0.185, oak, 'wood', {
      roll: Math.atan2(dy, 0.18),
    });
  }
  for (const y of [0.62, 2.45]) {
    joinery(0.68, y, 0.08, 1.41, 0.124, 0.11, 0x543937, 'metal');
    joinery(0.036, y, 0.094, 0.119, 0.264, 0.119, 0x5a3d29, 'metal', { geometry: drum, detail: 2 });
    joinery(1.27, y, 0.123, 0.18, 0.18, 0.033, 0x68422b, 'metal', { roll: PI / 4, detail: 2 });
    for (const u of [0.144, 0.54, 1.27])
      joinery(u, y, 0.14, 0.077, 0.052, 0.077, brass, 'metal', { pitch: PI / 2, geometry: drum, detail: 2 });
  }
  joinery(1.26, 1.37, 0.11, 0.214, 0.214, 0.11, 0x59372b, 'metal', { roll: PI / 4 });
  joinery(1.26, 1.427, 0.175, 0.088, 0.076, 0.088, gold, 'metal', { geometry: drum, pitch: PI / 2, detail: 2 });
  joinery(1.26, 1.29, 0.19, 0.26, 0.31, 0.055, gold, 'metal', { geometry: hoop });
  add(2.03, 4.414, 6.98, 0.14, 0.66, 0.28, iron, 'metal', 'trim', trim(parent));
  add(2.03, 4.654, 7.39, 0.12, 0.095, 0.78, iron, 'metal', 'trim', trim(parent));
  add(2.03, 4.484, 7.78, 0.057, 0.4, 0.057, iron, 'metal', 'trim', trim(parent));
  add(
    2.03,
    4.43,
    7.35,
    0.489,
    0.489,
    0.064,
    iron,
    'metal',
    'trim',
    trim(parent, { geometry: hoop, yaw: PI / 2, detail: 2 }),
  );
  lantern(q, 2.03, 3.924, 7.78, parent);
  // The runner climbs out of the roses at the left window and follows
  // the joints of the arch. Its woody stem passes behind the blossoms.
  const ivy = (id, x, y, z, w, h, d, color, mat, opts) =>
    add(x, y, z, w, h, d, color, mat, 'trim', trim(id, { ...opts, detail: 2 }));
  const knots = [
    [-2.034, 3.298, 7.078],
    [-1.729, 3.354, 7.227],
    [-1.46, 3.715, 7.23],
    [-1.159, 3.981, 7.229],
    [-0.723, 4.191, 7.219],
    [-0.256, 4.376, 7.194],
    [0.111, 4.532, 6.94],
    [0.482, 4.684, 6.925],
  ];
  for (let i = 1; i < knots.length; i++) {
    const [x, y, z] = knots[i];
    q.beam(knots[i - 1], knots[i], 0.056, 0x486522, 'wood', 'trim', trim(parent, { detail: 2 }));
    trailIvy(
      ivy,
      parent,
      x,
      y + 0.109,
      z + 0.075,
      i < 4 ? 0.842 : 0.62,
      i < 4 ? 0.785 : 0.437,
      0,
      [0x4a752a, 0x659333, 0x8ca93d][i % 3],
    );
    if (i % 2 || i === 2) {
      const w = i < 4 ? 0.528 : 0.369;
      add(
        x,
        y + 0.085,
        z + 0.096,
        w,
        w,
        w * 0.81,
        i === 1 || i === 5 ? 0xf1b0e0 : 0xffebc5,
        'bouquet',
        'trim',
        trim(parent, { geometry: bouquet, roll: 0.22 + 0.48 * Math.sin(i), detail: 2 }),
      );
    }
  }
  const detail = trim(parent, { detail: 2 });
  add(0, 4.112, 7.315, 0.315, 0.315, 0.042, 0x52412f, 'metal', 'trim', { ...detail, roll: PI / 4 });
  compass(
    (x, y, w, h, roll, col) => add(x, y + 4.112, 7.339, w, h, 0.027, col, 'metal', 'trim', { ...detail, roll }),
    0.321,
  );
  add(0, 4.112, 7.357, 0.071, 0.043, 0.071, gold, 'metal', 'trim', { ...detail, geometry: drum, pitch: PI / 2 });
}

// A painted sky above the garden door, held between two turned rods.
// The star pins, thread and chart hang from the same lintel.
function starChart(q, owner) {
  const piece = (x, y, depth, w, h, d, color, mat, opts = {}) =>
    q.add(x, 5.05 + y, -6.325 + depth, w, h, d, color, mat, 'trim', trim(owner, { detail: 2, ...opts }));
  piece(0, 0, 0.054, 2.955, 1.273, 0.124, 0x253951, 'cloth');
  for (const side of [-1, 1]) {
    piece(0, 0.626 * side, 0.119, 0.104, 3.191, 0.104, 0x945731, 'wood', { geometry: drum, roll: PI / 2 });
    piece(0, 0.518 * side, 0.119, 2.764, 0.019, 0.019, 0xb28f54, 'metal');
    piece(1.374 * side, 0, 0.119, 0.019, 1.032, 0.019, 0xb28f54, 'metal');
  }
  const pins = [
    [-1.17, 0.173],
    [-0.887, -0.085],
    [-0.656, 0.064],
    [-0.423, -0.274],
    [-0.076, 0.138],
    [0.239, 0.287],
    [0.581, -0.173],
    [0.82, 0.155],
    [1.134, 0.067],
  ];
  for (let i = 0; i < pins.length; i++) {
    const [x, y] = pins[i];
    const size = i % 3 === 1 ? 0.118 : 0.083;
    piece(x, y, 0.151, size, size, 0.043, i % 3 === 1 ? 0xffda89 : 0xdec08f, 'metal', { roll: PI / 4 });
    if (!i) continue;
    const dx = x - pins[i - 1][0],
      dy = y - pins[i - 1][1];
    piece(x - dx * 0.5, y - dy * 0.5, 0.124, Math.hypot(dx, dy), 0.024, 0.022, 0xa58452, 'metal', {
      roll: Math.atan2(dy, dx),
    });
  }
  // The instrument maker's compass leaves a construction circle in the ink.
  piece(-0.807, 0.024, 0.125, 0.819, 0.819, 0.021, 0x778176, 'plain', { geometry: hoop });
  for (let i = 0; i < 11; i++) {
    const x = Math.sin(i * 2.36) * 1.23,
      y = Math.sin(i * 3.49 + 0.2) * 0.395;
    piece(x, y, 0.12, 0.039, 0.039, 0.019, 0xd7c695, 'plain', { roll: PI / 4, detail: 3 });
  }
}

function library(q, parent, a) {
  // A shallow book niche below the round inside casement.
  const shelf = (y, rad, w, h, d, color, mat) =>
    q.add(rad * Math.sin(a), y, rad * Math.cos(a), w, h, d, color, mat, 'trim', trim(parent, { yaw: a, trim: true }));
  for (let j = 0; j < 4; j++) {
    shelf(0.16 + j * 0.52, 6.14, 3.12, 0.1, 0.43, oak, 'wood');
    if (j < 3) shelf(0.41 + j * 0.52, 6.14, 2.94, 0.42, 0.35, 0xab5642, 'tomes');
  }
}

export function observatory(q) {
  const { add } = q;
  // The square used to bake indoor corner shadows fits just within the drum.
  q.room(6.17, 6.17, 6.08);
  const base = q.base(14, 14, 0xb8ad9c);
  if (!q.ctx.headless) meridian(q, base);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      s = Math.sin(a),
      c = Math.cos(a);
    const wall = i % 6 !== 0;
    const supports = wall ? undefined : [(i + 11) % 12, (i + 1) % 12].map((side) => q.l.id + '/ring-' + side);
    const b = add(s * 6.61, wall ? 3.18 : 5.13, c * 6.61, 3.66, wall ? 6.36 : 2.46, 0.58, 0xf5e3cb, 'stone', 'wall', {
      visualMat: 'plaster',
      yaw: a,
      name: 'ring-' + i,
      supports,
    });
    if (!q.ctx.headless) facade(q, b, a, i);
    if (!wall) {
      if (i === 0 && !q.ctx.headless) entrance(q, b);
      door(q, 0, 7 * c, 0, a);
    }
    add(s * 6.7, 6.23, c * 6.7, 3.84, 0.43, 0.79, 0x8b6b3d, 'metal', 'trim', trim(b, { yaw: a }));
  }
  const lid = add(0, 6.25, 0, 14.64, 0.35, 14.64, 0x795336, 'plank', 'roof', { geometry: drum });
  add(0, 6.44, 0, 14.74, 0.15, 14.74, gold, 'metal', 'trim', trim(lid, { geometry: drum }));
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 6;
    add(0, 5.96, 0, 0.22, 0.25, 12.76, oak, 'wood', 'trim', trim(lid, { yaw: a, detail: 2 }));
  }
  add(0, 5.84, 0, 2.5, 0.24, 2.5, 0x814527, 'wood', 'trim', trim(lid, { geometry: drum, detail: 2 }));
  add(0, 5.69, 0, 2.22, 0.127, 2.22, brass, 'metal', 'trim', trim(lid, { geometry: drum, detail: 2 }));
  const d = add(0, 9.23, 0, 14.36, 5.45, 14.36, 0x18263e, 'metal', 'roof', { geometry: dome });
  if (!q.ctx.headless) {
    telescope(q, d);
    ceilingDial(q, lid);
  }
  armillary(q, 0, 0, 0);
  const benches = [];
  const reading = table(q, -3.8, 0.24, { benches });
  if (!q.ctx.headless) readingBench(q, reading, benches);
  const desk = add(4.17, 0.59, -1.4, 1.21, 1.18, 3.37, wood, 'plank', 'prop');
  lantern(q, 4.16, 1.5, -0.26, desk);
  // Shallow map drawers beneath the writing surface.
  if (!q.ctx.headless) {
    const rail = trim(desk, { detail: 2 });
    add(4.17, 1.129, -1.4, 1.302, 0.089, 3.463, oak, 'wood', 'trim', rail);
    for (const z of [-0.646, -2.16]) {
      add(3.547, 0.636, z, 0.074, 0.786, 1.467, 0x55372a, 'wood', 'trim', rail);
      for (let j = 0; j < 3; j++) {
        const y = 0.392 + j * 0.239;
        add(3.506, y, z, 0.07, 0.204, 1.373, j % 2 ? 0x8a512f : 0x995a3c, 'wood', 'trim', rail);
        add(3.451, y, z, 0.051, 0.068, 0.232, brass, 'metal', 'trim', rail);
      }
    }
  }
  add(4.17, 1.194, -1.52, 0.93, 0.031, 1.19, 0xf6d88f, 'vellum', 'trim', trim(desk, { yaw: 0.12, detail: 2 }));
  for (let i = 0; i < 3; i++)
    add(
      4.06,
      1.255 + i * 0.105,
      -2.53,
      0.68,
      0.102,
      0.45,
      [0x76352f, 0x315564, 0x86603e][i],
      'binding',
      'trim',
      trim(desk, { yaw: i * 0.14, detail: 2 }),
    );
  spot(q, 3.85, 2.35);
  spot(q, 0, -3.82);
  stargazerStairs(q);
}

// The radius and rise keep a running player within a two-step climb, including
// along the shorter inside edge of the spiral. Navigation follows the arc too.
function stargazerStairs(q) {
  const { add, point, floor, l } = q;
  const r = 8.95,
    n = 30,
    start = 0.42,
    step = 0.045,
    end = start + n * step;
  const upper = 6.425,
    base = floor(r * Math.sin(start), r * Math.cos(start));
  const radial = (a, radius = r) => [radius * Math.sin(a), radius * Math.cos(a)];
  const mark = (a, y) => {
    const [x, z] = radial(a);
    l.stairs.push(point(x, y, z));
  };
  mark(start - 0.067, base);
  for (let i = 0; i < n; i++) {
    const angle = start + (i + 0.5) * step;
    const [x, z] = radial(angle);
    const y = base + ((i + 1) * (upper - base)) / n,
      bottom = Math.min(-0.38, floor(x, z) - 0.26);
    const stair = add(x, (y + bottom) / 2, z, 0.478, y - bottom, 2.78, 0xc3b5a2, 'stone', 'stair', {
      yaw: angle,
      visualMat: 'wetstone',
    });
    if (i % 2 === 0) mark(angle, y);
    add(
      x,
      y - 0.037,
      z,
      0.51,
      0.109,
      2.79,
      [0xe0caae, 0xdcc9b0, 0xcbb99e, 0xd9c3a6, 0xe6d3b3][i % 5],
      'stone',
      'trim',
      trim(stair, { yaw: angle, detail: 2 }),
    );
    if (i % 3 === 1) {
      const [u, v] = radial(angle, 10.23);
      const post = add(u, y + 0.06, v, 1.42, 1.48, 0.33, 0xb1a48d, 'stone', 'wall', { yaw: angle, parent: stair });
      // Sloping bedding stones close the wedges of daylight under the coping.
      const bed = { yaw: angle, roll: 0.41 };
      add(u, y + 0.622, v, 1.526, 0.388, 0.401, 0x9f927b, 'stone', 'trim', trim(post, bed));
      add(u, y + 0.83, v, 1.539, 0.23, 0.54, i % 2 ? 0xd7c4a9 : 0xe0caac, 'stone', 'trim', trim(post, bed));
      if (!q.ctx.headless && (i === 4 || i === 16 || i === 22)) {
        const [vx, vz] = radial(angle, 10.47);
        const drop = i === 4 ? 1.21 : i === 16 ? 2.17 : 1.63;
        const trailing = (owner, x, y, z, w, h, d, col, mat, opts) =>
          add(x, y, z, w, h, d, col, mat, 'trim', trim(owner, { ...opts, detail: 2 }));
        trailIvy(trailing, post, vx, y + 0.84, vz, 1.02, drop, angle, 0x54712e);
        add(
          vx,
          y + 0.713,
          vz,
          0.923,
          0.797,
          0.54,
          i === 16 ? 0xffdfac : 0xf4d2e3,
          'bouquet',
          'trim',
          trim(post, { geometry: bouquet, yaw: angle, roll: 0.438, detail: 2 }),
        );
      }
      if (i === 1 || i === 13 || i === 28) lantern(q, u, y + 1.26, v, post);
    }
  }
  mark(end + 0.018, upper);
  // A connected outer balcony, open below to the rear door.
  const width = 0.268,
    segments = 8;
  for (let i = 0; i < segments; i++) {
    const a = end + (i + 0.5) * width;
    const [x, z] = radial(a);
    // Alternate the exposed courses by 8 mm where these tapered runs
    // overlap. Both clear the square ends of the piers below the paving.
    const deck = add(x, upper - 0.22, z, 2.8, 0.44, 3.42, 0xb59972, 'stone', 'floor', {
      yaw: a,
      visualHeight: i % 2 === 0 ? 0.456 : 0.472,
    });
    const [u, v] = radial(a, 10.39);
    const rail = add(u, upper + 0.53, v, 2.89, 1.08, 0.23, 0xa57951, 'wood', 'wall', {
      yaw: a,
      parent: deck,
      visualMat: 'panel',
    });
    add(u, upper + 1.09, v, 2.93, 0.18, 0.37, 0x775639, 'wood', 'trim', trim(rail, { yaw: a }));
    const [bx, bz] = radial(a - width * 0.5, 10.44);
    add(bx, upper + 0.46, bz, 0.25, 1.69, 0.35, oak, 'wood', 'trim', trim(rail, { yaw: a }));
    add(bx, upper + 1.33, bz, 0.33, 0.103, 0.44, brass, 'metal', 'trim', trim(rail, { yaw: a, detail: 2 }));
    const [px, pz] = radial(a - width * 0.5, 9.78);
    if (i % 2 === 0) {
      const b = floor(px, pz) - 0.29;
      const col = add(px, (upper + b) / 2, pz, 0.93, upper - b, 0.96, 0xb8a381, 'stone', 'pillar', { yaw: a });
      add(px, upper - 0.61, pz, 1.38, 0.39, 1.33, 0x927654, 'stone', 'trim', trim(col, { yaw: a }));
      add(px, b + 0.74, pz, 1.24, 1.47, 1.19, 0x998970, 'stone', 'trim', trim(col, { yaw: a }));
    }
  }
  const [lootX, lootZ] = radial(end + width * 2.48);
  spot(q, lootX, lootZ, upper);
  // Annular footprints are split to keep both ground-level exits clear.
  const count = 9,
    arc = (end + segments * width - start) / count;
  l.extensions = Array.from({ length: count }, (_, i) => {
    const theta = start + (i + 0.5) * arc,
      [x, z] = radial(theta),
      p = point(x, 0, z);
    return { x: p.x, z: p.z, yaw: l.yaw + theta, w: arc * r + 0.55, d: 3.64 };
  });
}

export function starGarden(ctx, footprints, lots) {
  const star = lots.find((l) => l.style === 'observatory');
  const s = place(ctx, footprints, 'star/garden', star.x, star.z, star.yaw, star.y);
  const x = -7.89,
    z = 7.44;
  armillary(s, x, z, s.floor(x, z), true);
  s.reserve(x, z, 3.02, 3.02);
  s.pave(x, z, 3.51, 3.57, 0, 1.2);
  s.pave(0, 10.58, 3.24, 7.82, -0.14, 1.33);
  s.pave(-2.18, 10.53, 11.52, 2.44, 0, 1.27);
}
