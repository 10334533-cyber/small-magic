import * as T from 'three';
import { courtWell } from './buildings-fountain.js';
import { chart, lectureBench, processional, armillary, votives } from './buildings-orrery.js';
import { hallTruss, paintedCeiling } from './buildings-vault.js';
import {
  pier,
  belfryHead,
  cloisterBay,
  cloisterPier,
  lancet,
  openPortal,
  readingWindow,
  clerestory,
  sideDoor,
} from './buildings-gothic.js';
import { readingOak } from './buildings-oak.js';
import { star, standard } from './buildings-heraldry.js';
import { topiary, ivy } from './buildings-landscape.js';
import {
  bindery,
  scriptorium,
  balcony,
  balustrade,
  mosaic,
  standardPier,
  stairEdging,
  catalogue,
  stairLight,
  sillBooks,
  upperRunner,
} from './buildings-library.js';
import {
  beamRoof,
  cap,
  door,
  drum,
  fenestration,
  gold,
  hoop,
  iron,
  lantern,
  oak,
  orb,
  PI,
  spot,
  stairs,
  stone,
  TAU,
  trim,
  wedge,
  wood,
} from './buildings-kit.js';
import { place, walk } from './buildings-place.js';
const sand = 0xd9bd90,
  ivory = 0xe6ce9e,
  blue = 0x415079,
  purple = 0x724293;

// A gilded lead loop repeats over the cobalt window. Its open centre keeps
// the painted glass visible behind it. Its outline returns between each ray.
const lead = (() => {
  const loop = new T.Shape();
  loop.moveTo(0, -0.5);
  loop.bezierCurveTo(-0.44, -0.29, -0.83, 0.18, 0, 0.5);
  loop.bezierCurveTo(0.83, 0.18, 0.44, -0.29, 0, -0.5);
  const recess = new T.Path();
  recess.moveTo(0, -0.421);
  recess.bezierCurveTo(0.34, -0.25, 0.685, 0.151, 0, 0.435);
  recess.bezierCurveTo(-0.685, 0.151, -0.34, -0.25, 0, -0.421);
  loop.holes.push(recess);
  return new T.ShapeGeometry(loop, 4);
})();

function rose(q, x, y, z, r, parent, f = 1) {
  if (q.ctx.headless) return;
  const { add } = q,
    face = trim(parent, { geometry: drum, pitch: PI / 2, light: false });
  const scale = r / 3.1;
  const rim = trim(parent, { geometry: hoop, trim: true });
  add(x, y, z, 2 * r, 0.19 * scale, 2 * r, 0x3c74eb, 'stained', 'trim', face);
  add(x, y, z + 0.087 * f * scale, 2.12 * r, 2.12 * r, 0.38 * scale, ivory, 'stone', 'trim', rim);
  add(x, y, z + 0.126 * f * scale, 1.931 * r, 1.931 * r, 0.14 * scale, 0xbd8846, 'metal', 'trim', {
    ...rim,
    detail: r < 2 ? 2 : 1,
  });
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10,
      s = Math.sin(a),
      c = Math.cos(a);
    const ray = trim(parent, { roll: -a * f, yaw: f > 0 ? 0 : PI, trim: true });
    add(x + s * r * 0.548, y + c * r * 0.548, z + 0.19 * f * scale, r * 0.6, r * 0.842, 0.015, 0xf7ca68, 'metal', 'trim', {
      ...ray,
      geometry: lead,
      detail: r < 2 ? 2 : 1,
    });
    add(
      x + s * r * 0.703,
      y + c * r * 0.703,
      z + 0.149 * f * scale,
      r * 0.148,
      r * 0.218,
      0.085 * scale,
      i % 3 === 0 ? 0x57a1f3 : 0x8453e0,
      'glass',
      'trim',
      { ...ray, geometry: wedge, detail: 2 },
    );
  }
  add(x, y, z + 0.21 * f * scale, r * 0.501, 0.107 * scale, r * 0.501, 0xe7b25e, 'metal', 'trim', {
    ...face,
    detail: r < 2 ? 2 : 1,
  });
  add(x, y, z + 0.27 * f * scale, r * 0.387, 0.082 * scale, r * 0.387, 0x6ac7f0, 'glow', 'trim', { ...face, light: r > 2 });
  star(q, parent, x, y, z + 0.34 * f * scale, r * 0.386, r * 0.386, 0.09 * scale, 0xb3ecff, 'glow', f > 0 ? 0 : PI);
}

function naveWindow(q, z, parent, f) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    p = trim(parent),
    face = z + 0.429 * f;
  // A double-height five-light lancet, dark rebates behind the upright stone.
  for (let i = -2; i <= 2; i++) {
    const start = 5.89 - 0.35 * Math.abs(i),
      end = 8.18 + 0.58 * Math.abs(i),
      x = i * 1.111;
    add(x, (start + end) * 0.5, face, 1.112, end - start, 0.17, 0x4c84e3, 'stained', 'trim', p);
    add(
      x,
      (start + end) * 0.5,
      face + 0.106 * f,
      0.052,
      end - start,
      0.046,
      gold,
      'metal',
      'trim',
      trim(parent, { detail: 2 }),
    );
    for (const sign of [-1, 1]) {
      add(x + 0.524 * sign, (start + end) * 0.5, face + 0.095 * f, 0.078, end - start, 0.14, 0xdbb783, 'stone', 'trim', p);
      beam(
        [x + sign * 0.498, end - 0.72, face + 0.171 * f],
        [x, end - 0.12, face + 0.171 * f],
        0.081,
        gold,
        'metal',
        'trim',
        p,
      );
    }
  }
  for (const sign of [-1, 1]) {
    add(3.03 * sign, 8.027, z + f * 0.546, 0.519, 5.45, 0.471, 0x916d53, 'stone', 'trim', p);
    add(3.17 * sign, 8.023, z + f * 0.774, 0.311, 5.523, 0.427, ivory, 'stone', 'trim', p);
    add(2.854 * sign, 7.076, z + f * 0.816, 0.097, 3.602, 0.105, gold, 'metal', 'trim', trim(parent, { detail: 2 }));
  }
  lancet(q, parent, 0, 10.576, z + 0.652 * f, 6.863, 3.945, 0.386, ivory, f > 0 ? 0 : PI);
  rose(q, 0, 10.572, z + 0.741 * f, 2.88, parent, f);
}
export function hall(q) {
  const { add, beam } = q;
  q.room(7.61, 11.38, 10.12);
  q.base(18, 23, sand);
  for (const f of [-1, 1]) {
    const x = f * 7.42;
    // Broad wall bays leave a clear exit under the central buttresses.
    for (const side of [-1, 1]) {
      const z = side * 6.27;
      const wall = add(x, 5.04, z, 0.63, 10.08, 9.38, sand, 'stone');
      chart(q, wall, f, side);
      clerestory(q, wall, f, side);
      add(x, 9.87, z, 1.1, 0.44, 9.54, ivory, 'stone', 'trim', trim(wall));
      add(x + 0.115 * f, 1.94, z, 0.842, 0.32, 9.47, ivory, 'stone', 'trim', trim(wall));
    }
    const lintel = add(x, 7.03, 0, 0.66, 6.19, 3.23, sand, 'stone');
    sideDoor(q, lintel, f);
    for (const z of [-9.08, -4.54, -2.23, 2.23, 4.54, 9.08]) {
      const pillar = add(f * 8.1, 4.35, z, 0.88, 8.7, 0.91, ivory, 'stone', 'pillar', { visualGeometry: pier });
      add(f * 8.38, 2.01, z, 1.11, 4, 1.55, 0xb3a287, 'stone', 'trim', trim(pillar, { geometry: pier }));
      add(f * 8.1, 9.6, z, 1.24, 2.21, 1.24, blue, 'slate', 'trim', trim(pillar, { geometry: cap }));
    }
    const z = f * 11.07;
    for (const n of [-1, 1]) {
      const wall = add(n * 5, 5.05, z, 5, 10.1, 0.61, sand, 'stone');
      standard(q, wall, n * 4.85, 8.24, z + 0.46 * f, 1.49, 5.45, f, purple);
      standard(q, wall, n * 5.05, 8.12, z - 0.426 * f, 1.37, 5.11, -f, purple);
      add(3.51 * n, 2.82, z + 0.95 * f, 0.77, 5.64, 1.51, 0xb89f72, 'stone', 'trim', trim(wall));
      add(3.51 * n, 6.58, z + 0.61 * f, 0.53, 10.43, 0.79, ivory, 'stone', 'trim', trim(wall));
      add(3.51 * n, 12.81, z + 0.61 * f, 0.96, 2.06, 0.96, blue, 'slate', 'trim', trim(wall, { geometry: cap }));
      add(n * 2.472, 1.695, z + f * 0.396, 0.532, 3.47, 0.951, 0xb99969, 'stone', 'trim', trim(wall));
      add(n * 2.39, 3.35, z + 0.53 * f, 0.81, 0.3, 1.17, ivory, 'stone', 'trim', trim(wall));
      add(n * 2.96, 3.193, z + 1.187 * f, 0.102, 0.106, 0.716, iron, 'metal', 'trim', trim(wall));
      lantern(q, n * 2.96, 2.823, z + 1.485 * f, wall);
      const x = n * 7.17;
      const h = 13.12 + (n > 0 ? 1.38 : 0);
      const t = add(x, h / 2, z, 2.04, h, 2.04, ivory, 'stone', 'pillar', { visualGeometry: pier });
      topiary(q, t, x - 0.563 * n, z + f * 1.2, f, n > 0 ? 3.73 : 3.21);
      belfryHead(q, t, x, h, z, f);
      const spire = add(x, h + 3.7, z, 3.31, 7.46, 3.31, blue, 'slate', 'roof', { geometry: cap });
      add(x, h + 1.436, z, 3.527, 2.884, 3.527, 0x354676, 'slate', 'trim', trim(spire, { geometry: cap }));
      add(x, h + 7.585, z, 0.339, 0.352, 0.339, gold, 'metal', 'trim', trim(spire, { geometry: orb }));
      add(x, h + 7.73, z, 0.145, 1.57, 0.145, gold, 'metal', 'trim', trim(spire, { geometry: cap }));
    }
    const face = add(0, 8, z, 5.15, 6, 0.65, ivory, 'stone');
    openPortal(q, face, z, f, true);
    const g = add(0, 13.31, z, 15.5, 6.42, 0.58, sand, 'stone', 'wall', { geometry: wedge });
    naveWindow(q, z, face, f);
    naveWindow(q, z, face, -f);
    for (const k of [-1, 1])
      beam([k * 5.95, 11.58, z + 0.37 * f], [0, 16.41, z + 0.37 * f], 0.41, ivory, 'stone', 'trim', trim(g));
    add(0, 15.3, z + 0.37 * f, 0.167, 1.51, 0.193, ivory, 'stone', 'trim', trim(g));
    star(q, g, 0, 14.67, z + 0.791 * f, 0.648, 0.648, 0.068, gold, 'metal', f > 0 ? 0 : PI);
    door(q, 0, f * 11.5, 0, f > 0 ? 0 : PI);
    door(q, f * 7.75, 0, 0, (f * PI) / 2);
  }
  const roof = beamRoof(q, 0, 0, 16.4, 23.4, 10.12, 6.64, blue);
  paintedCeiling(q, roof);
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const z = -6.22 + i * 3.9,
        x = sign * 3.98;
      const seat = add(x, 0.47, z, 3.9, 0.94, 0.66, oak, 'wood', 'prop');
      add(x, 0.99, z, 4.21, 0.13, 0.81, wood, 'wood', 'trim', trim(seat));
      lectureBench(q, seat, x, z, i, sign);
    }
  processional(q);
  for (const z of [-8.71, -4.4, 0, 4.4, 8.71]) {
    const ridge = add(0, 10.08, z, 14.62, 0.51, 0.62, 0xc0a885, 'stone', 'pillar');
    hallTruss(q, ridge, z);
    if (z === 0) armillary(q, ridge);
    if (Math.abs(z) > 7) votives(q, ridge, z);
  }
  spot(q, 0, 3);
  spot(q, 4, -3.97);
}

function bookcase(q, x, z, y, angle = 0) {
  const { add } = q;
  const body = add(x, y + 1.58, z, 4.36, 3.16, 0.44, oak, 'wood', 'prop', { yaw: angle });
  bindery(q, body, x + 0.21 * Math.sin(angle), y, z + 0.21 * Math.cos(angle), angle);
}

export function library(q, trees) {
  const { add, point } = q;
  q.room(10.98, 10.98, 8.49, 4.2);
  q.base(22, 22, 0xfdd6a1);
  const ring = add(0, 0.29, 0, 5.56, 0.58, 5.56, sand, 'stone', 'prop', { geometry: drum });
  add(0, 0.56, 0, 5.65, 0.12, 5.65, 0x698444, 'grass', 'trim', trim(ring, { geometry: drum }));
  add(0, 0.53, 0, 5.82, 5.82, 0.196, ivory, 'stone', 'trim', trim(ring, { geometry: hoop, trim: true, pitch: PI / 2 }));
  add(0, 0.092, 0, 5.72, 0.164, 5.72, 0xb39265, 'stone', 'trim', trim(ring, { geometry: drum }));
  // The twelve carved faces of the planter align with the masonry drum.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * PI) / 6;
    const x = Math.sin(a),
      z = Math.cos(a);
    add(
      x * 2.679,
      0.323,
      z * 2.679,
      1.398,
      0.317,
      0.063,
      i % 3 === 2 ? 0xb58c5f : 0xd6ad79,
      'stone',
      'trim',
      trim(ring, { yaw: a, detail: 2 }),
    );
    if (i % 2 === 0) ivy(q, ring, x * 2.782, 0.782, z * 2.782, 0.954, 0.517, a, 0x718e31);
  }
  mosaic(q);
  const p = point(0, 0.6, 0);
  trees.push({ kind: 'oak', x: p.x, z: p.z, baseY: p.y, height: 14, spread: 6.4 });
  for (const f of [-1, 1]) {
    const z = 10.71 * f;
    for (const s of [-1, 1]) {
      const wall = add(s * 6.66, 4.22, z, 8.66, 8.44, 0.54, sand, 'stone');
      if (f > 0) topiary(q, wall, s * 6.36, 11.42, 1, 2.44 + 0.13 * s);
      for (const u of [4.35, 8.5]) {
        fenestration(q, s * u, 11.06 * f, 5.96, 2.1, 2.49, 0x7282ab, wall, f === 1 ? 0 : PI);
        add(s * u, 7.58, f * 11.07, 2.28, 0.77, 0.14, blue, 'leaded', 'trim', trim(wall, { geometry: wedge }));
        if (u > 5) fenestration(q, s * u, f * 11.06, 2.11, 2.13, 2.3, 0x567496, wall, f === 1 ? 0 : PI);
        else {
          standard(q, wall, s * u, 3.94, f * 11.095, 1.34, 3.24, f, purple);
        }
      }
      for (const u of [2.75, 6.29, 10.45]) {
        add(s * u, 4.21, f * 11.03, 0.62, 8.42, 0.84, ivory, 'stone', 'trim', trim(wall));
        // Leave a 2 cm setback from the door reveal on the innermost base.
        const plinth = u === 2.75 ? 0.8 : 0.84;
        add(s * u, 0.49, f * 11.14, plinth, 0.98, 0.98, stone, 'stone', 'trim', trim(wall));
      }
      ivy(q, wall, s * 9.83, 4.257, 11.584 * f, 1.66, 1.24, f > 0 ? 0 : PI);
      add(s * 6.66, 4.13, f * 11.09, 8.66, 0.37, 0.86, stone, 'stone', 'trim', trim(wall));
      const pillar = add(s * 6.12, 4.24, f * 6.49, 0.85, 8.48, 0.85, sand, 'stone', 'pillar', { visualGeometry: pier });
      add(s * 6.12, 2.43, f * 6.49, 1.03, 0.21, 1.03, ivory, 'stone', 'trim', trim(pillar));
      standardPier(q, pillar, s * 6.12, f);
      const inward = f > 0 ? PI : 0;
      bindery(q, wall, s * 5.52, 4.2, 10.44 * f, inward, 5.78, false);
      if (f < 0) bookcase(q, s * 5.06, -10.1, 0);
      else bindery(q, wall, s * 5.19, 0, 10.44 * f, inward, 4.75, false);
      for (const h of [1.94, 6.15]) fenestration(q, s * 9.34, 10.389 * f, h, 1.42, 2.41, 0x7da6ab, wall, inward);
      add(s * 2.703, 3.388, f * 10.035, 0.144, 0.142, 0.956, iron, 'metal', 'trim', trim(wall));
      add(s * 2.703, 3.26, f * 9.706, 0.048, 0.224, 0.052, iron, 'metal', 'trim', trim(wall));
      lantern(q, s * 2.703, 2.734, f * 9.706, wall);
    }
    const archTop = add(0, 6.53, z, 5, 3.9, 0.5, sand, 'stone');
    openPortal(q, archTop, z, f, false);
    rose(q, 0, 6.66, z + 0.41 * f, 1.22, archTop, f);
    rose(q, 0, 6.66, z - 0.328 * f, 1.22, archTop, -f);
    door(q, 0, 11 * f, 0, f > 0 ? 0 : PI);
    const walkway = add(0, 4.02, f * 8.39, 14.5, 0.36, 4.63, wood, 'plank', 'floor', { visualHeight: 0.376 });
    upperRunner(q, walkway, f);
    balcony(q, walkway, 0, f * 6.06, 14.5, f > 0 ? PI : 0);
    const ledge = add(0, 8.59, f * 8.36, 22.9, 0.51, 5.42, blue, 'slate', 'roof');
    add(0, 9.5, f * 8.27, 5.92, 1.76, 23.17, blue, 'slate', 'trim', trim(ledge, { geometry: wedge, yaw: PI / 2 }));
    const sideRoof = add(f * 8.89, 8.59, 0, 5.09, 0.51, 12, blue, 'slate', 'roof');
    add(f * 8.89, 9.5, 0, 5.33, 1.76, 16.84, blue, 'slate', 'trim', trim(sideRoof, { geometry: wedge }));
    for (const k of [-1, 1]) {
      const body = add(f * 10.71, 4.17, k * 5.43, 0.55, 8.34, 10.9, 0xf5cca1, 'stone');
      const angle = (-f * PI) / 2;
      if (f > 0 || k < 0) for (const zz of [2.53, 7.57]) bindery(q, body, f * 10.435, 0, k * zz, angle, 4.51, false);
      if (f > 0 || k > 0) {
        readingWindow(q, body, f, k * 7.86);
        sillBooks(q, body, f, k * 7.86);
      }
      if (f < 0 && k > 0) {
        readingWindow(q, body, f, k * 2.66, true);
        stairLight(q, body);
      }
      if (f < 0 && k < 0) catalogue(q, body);
      for (const z of [2.66, 7.86]) {
        fenestration(q, 11.05 * f, z * k, 5.98, 2.43, 2.6, 0x567496, body, (f * PI) / 2);
        fenestration(q, 11.05 * f, z * k, 1.92, 2.43, 1.95, 0x567496, body, (f * PI) / 2);
      }
      add(f * 11.11, 4.13, k * 5.43, 0.85, 0.37, 10.94, stone, 'stone', 'trim', trim(body));
      add(f * 11.07, 4.02, k * 5.43, 0.59, 8.06, 0.65, sand, 'stone', 'trim', trim(body));
      add(f * 9.91, 9.54, k * 9.91, 2.38, 2.39, 2.38, ivory, 'stone', 'trim', trim(body, { geometry: pier }));
      add(f * 9.91, 11.81, k * 9.91, 3.83, 2.58, 3.83, blue, 'slate', 'trim', trim(body, { geometry: cap }));
      add(f * 9.91, 13.14, k * 9.91, 0.4, 0.49, 0.4, gold, 'metal', 'trim', trim(body, { geometry: drum }));
    }
    if (f === 1) {
      const side = add(8.98, 4.02, 0, 3.97, 0.36, 21.5, wood, 'plank', 'floor');
      balcony(q, side, 6.99, 0, 12.14, -PI / 2);
    } else {
      const side = add(-8.98, 4.02, -5.84, 3.97, 0.36, 9.82, wood, 'plank', 'floor');
      balcony(q, side, -6.99, -3.52, 5.14, PI / 2);
      const landing = add(-8.98, 4.02, 8.59, 3.97, 0.36, 4.33, wood, 'plank', 'floor');
      add(-8.98, 4.03, 6.438, 3.97, 0.39, 0.13, oak, 'wood', 'trim', trim(landing));
    }
    for (let i = -2; i <= 2; i++) {
      const col = add(f * 6.87, 2.04, i * 2.97, 0.52, 4.08, 0.52, ivory, 'stone', 'pillar', { visualGeometry: pier });
      add(f * 6.87, 3.87, i * 2.97, 0.799, 0.27, 0.799, sand, 'stone', 'trim', trim(col, { geometry: drum }));
      add(f * 6.87, 0.28, i * 2.97, 0.814, 0.56, 0.814, stone, 'stone', 'trim', trim(col, { geometry: drum }));
    }
    for (const s of [-1, 1]) {
      const rail = add(s * 4.52, 4.67, f * 6.29, 3.24, 1.02, 0.17, oak, 'wood');
      balustrade(q, rail, s * 4.52, f * 6.29, f);
    }
    for (const z of f === 1 ? [-3.21, 2.04] : [-5.6]) bookcase(q, f * 10.07, z, 4.2, (-f * PI) / 2);
    const desk = add(f * 4.23, 0.47, f * 2.87, 1.32, 0.93, 2.82, wood, 'plank', 'prop');
    scriptorium(q, desk, f);
  }
  // The landing leaves the entire stairwell open along the left wall.
  stairs(q, { x: -8.68, z: 6.27, dz: -1, n: 19, run: 7.2, height: 4.2, dress: stairEdging });
  gardenSteps(q);
  spot(q, 3.55, -3.77);
  spot(q, 7.96, 3.12, 4.2);
  return readingOak(q, ring);
}

// The back of the library stands above the south meadow. Thick stone treads
// meet the slope individually, including after the adjoining landing breaks.
function gardenSteps(q) {
  const { add, l, point, floor } = q;
  add(0, -0.61, -11.75, 6.86, 1.22, 1.54, sand, 'stone', 'floor', { anchor: true });
  const n = 27,
    dz = 9.75 / n,
    start = -12.5,
    height = -floor(0, start - n * dz);
  for (let i = 0; i < n; i++) {
    const z = start - (i + 0.5) * dz,
      y = (-(i + 1) * height) / n;
    const bottom = Math.min(y - 0.28, floor(0, z) - 0.43);
    add(0, (y + bottom) * 0.5, z, 5.18, y - bottom, dz + 0.006, ivory, 'stone', 'stair');
  }
  for (const f of [-1, 1]) {
    for (let i = 0; i <= 8; i++) {
      const z = start - (i + 0.23) * dz * 3,
        top = 0.72 - (i * height * 3) / n,
        x = f * 2.96;
      const bottom = Math.min(top - 0.87, floor(x, z) - 0.41);
      const wall = add(x, (top + bottom) / 2, z, 0.77, top - bottom, dz * 3.05, sand, 'stone');
      add(x, top + 0.02, z, 0.92, 0.19, dz * 3.05, ivory, 'stone', 'trim', trim(wall));
      if (i === 0 || i === 8) {
        add(x, top + 0.37, z, 0.23, 0.72, 0.23, iron, 'metal', 'trim', trim(wall));
        lantern(q, x, top + 0.83, z, wall);
      }
    }
  }
  const p = point(0, 0, -16.71);
  l.extensions = [{ x: p.x, z: p.z, w: 7.42, d: 11.55, yaw: l.yaw }];
}

function cloister(q, posts) {
  const { add, floor } = q;
  q.room(Math.max(-posts[0], posts.at(-1)) + 0.3, 1.211, 5.87);
  const h = 4.97;
  for (let i = 0; i < posts.length; i++) {
    const x = posts[i],
      bottom = floor(x, 0) - 0.28;
    const column = add(x, (h + bottom) * 0.5, 0, 0.99, h - bottom, 1.77, sand, 'stone', 'pillar', { visualGeometry: pier });
    cloisterPier(q, column, x, i, i === posts.length - 1);
    if (i % 2) standard(q, column, x, 5.462, 1.472, 0.987, 3.426, 1, purple);
    if (!i) continue;
    const left = posts[i - 1],
      span = x - left,
      mid = left + span * 0.5;
    const bridge = add(mid, 5.36, 0, span - 0.03, 0.94, 2.06, sand, 'stone', 'wall');
    cloisterBay(q, bridge, mid, span);
    add(mid, 6.37, 0, 2.97, 1.15, span + 0.18, blue, 'slate', 'roof', { geometry: wedge, yaw: PI / 2 });
  }
  q.reserve((posts.at(-1) + posts[0]) / 2, 0, posts.at(-1) - posts[0] + 1.6, 2.7);
  q.pave((posts.at(-1) + posts[0]) / 2, 0, posts.at(-1) - posts[0] + 2, 4);
}

export function collegeCourt(ctx, footprints) {
  // Irregular bay widths keep the north approaches clear. A cloister across the
  // road makes the hall legible from the valley without walling off the court.
  cloister(place(ctx, footprints, 'academy/walk-north', 178, -105), [-23.5, -17.1, -10.45, 0.9, 11.3, 19.9]);
  cloister(place(ctx, footprints, 'academy/walk-east', 200.91, -81, -PI / 2), [-8.5, -3.24, 6.48, 17.24]);
  const fountain = courtWell(place(ctx, footprints, 'academy/fountain', 178.08, -93.88));
  walk(ctx, footprints, 'academy/hall-path', [205.45, -101], [189, -92], 4.3);
  walk(ctx, footprints, 'academy/library-path', [170.74, -65.12], [179.43, -86.53], 3.5);
  walk(ctx, footprints, 'academy/rectory-path', [160.9, -99], [177, -94], 2.66);
  walk(ctx, footprints, 'academy/scholars-path', [204.8, -80], [190.56, -80], 2.6);
  walk(ctx, footprints, 'academy/fellows-path', [204.8, -69], [195.48, -69], 2.6);
  return fountain;
}
