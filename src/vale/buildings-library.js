// The reading room's fixtures live on the same breakable desks, pillars and
// walls as their simpler silhouettes. Nothing in here participates in aim.
import * as T from 'three';
import { compassQuarter, star, standard } from './buildings-heraldry.js';
import { drum, gold, hoop, oak, orb, PI, trim, wedge, iron, lantern } from './buildings-kit.js';
import { ivy } from './buildings-landscape.js';

const brass = 0xe6b454,
  purple = 0x754499,
  paper = 0xefd5a3,
  stone = 0xe8c99a,
  chestnut = 0x834626;
const quarter = new T.CircleGeometry(0.5, 8, 0, PI / 2).rotateX(-PI / 2);

// A quadrant per 2.75 m foundation tile, so the gilding never spans a crater.
export function mosaic(q) {
  if (q.ctx.headless) return;
  const { add, l } = q;
  for (const [i, j, spin] of [
    [4, 5, 0],
    [3, 5, 1],
    [3, 6, 2],
    [4, 6, 3],
  ]) {
    const parent = l.id + '/foundation/tile-' + i + '-' + j;
    const yaw = (spin * PI) / 2;
    for (const [y, w, col] of [
      [0.008, 4.42, 0xa66f45],
      [0.015, 4.09, 0xf4d399],
      [0.022, 3.83, 0x7d5947],
    ]) {
      add(0, y, 5.5, w, 0.012, w, col, 'plain', 'trim', trim(parent, { geometry: quarter, yaw, trim: true }));
    }
    add(
      0,
      0.052,
      5.5,
      3.62,
      3.62,
      0.034,
      0xffc256,
      'metal',
      'trim',
      trim(parent, { geometry: compassQuarter, pitch: -PI / 2, yaw, trim: true }),
    );
  }
}

// The front face is expressed in the case's own frame. Deep cases hold the
// silhouettes for gameplay. Recessed cases instead share an existing wall.
export function bindery(q, parent, x, y, z, yaw, w = 4.36, deep = true) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const pos = (u, v, b) => [x + c * u + s * b, y + v, z - s * u + c * b];
  const box = (u, v, b, width, height, depth, col, mat = 'wood', detail = 1) =>
    add(...pos(u, v, b), width, height, depth, col, mat, 'trim', trim(parent, { yaw, detail, trim: true }));
  const d = deep ? 0.34 : 0.125;
  if (!deep) box(0, 1.56, 0.005, w, 3.12, 0.079, 0x573121);
  const inside = w - 0.31;
  const volumeMark = Math.round(Math.abs(x * 29 + z * 17 + y * 13));
  const side = volumeMark % 2 ? 1 : -1;
  // Keep one run free for atlases with hand-bound spines. Alternating
  // their side and tier breaks up the long rows of smaller volumes.
  for (let j = 0; j < 5; j++) {
    const level = 0.19 + j * 0.569;
    const atlas = j === (volumeMark % 3) + 1;
    const run = inside - (atlas ? 0.753 : 0);
    const n = deep || run > 4.5 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const variation = (k * 3 + j * 5 + Math.round(Math.abs(x + z))) % 7;
      const height = 0.47 - 0.021 * variation;
      box(
        ((k + 0.5) / n - 0.5) * run - (atlas ? side * 0.3765 : 0),
        level + height * 0.5,
        d * 0.52,
        run / n - 0.018,
        height,
        d + 0.014,
        [0x9d6741, 0x466578, 0x805266, 0x7e5944][variation % 4],
        'tomes',
      );
    }
    if (atlas) {
      const u = side * (inside / 2 - 0.379);
      const colors = [0x863a28, 0x28605b, 0x472f56, 0x744c26];
      for (let i = 0; i < 3; i++) {
        const t = (volumeMark + i) % 4;
        const a = u + (i - 1) * 0.235,
          h = 0.467 - 0.023 * t;
        box(a, level + h * 0.5, d * 0.53, 0.219, h, d + 0.041, colors[t], 'binding', i === 2 ? 2 : 1);
        box(a, level + h * 0.72, d + 0.031, 0.184, 0.042, 0.026, brass, 'metal', 2);
      }
    }
    box(0, level - 0.05, d * 0.52, w - 0.1, 0.091, d + 0.094, 0x975534);
  }
  for (const side of [-1, 1]) {
    const u = side * (w - 0.17) * 0.5;
    box(u, 1.58, d * 0.53, 0.19, 3.16, d + 0.12, chestnut);
    box(u, 2.98, d * 0.53, 0.27, 0.14, d + 0.18, 0xb87d44, 'wood', 2);
    box(u, 1.52, d + 0.082, 0.039, 2.56, 0.047, 0xdea354, 'metal', 3);
  }
  box(0, 0.115, d * 0.45, w + 0.13, 0.23, d + 0.17, chestnut);
  box(0, 3.024, d * 0.5, w + 0.09, 0.192, d + 0.16, oak);
  box(0, 3.15, d * 0.5, w + 0.24, 0.076, d + 0.25, 0xa8673c);
  box(0, 3.302, d * 0.223, w * 0.536, 0.233, d * 0.63, 0xb08362, 'tomes', 2);
  // Shallow relieving arch and keystone cut across the top shelf.
  let start = pos(-w * 0.5, 3.106, d * 0.76);
  for (let i = 1; i <= 8; i++) {
    const a = (i * PI) / 8;
    const end = pos(-Math.cos(a) * w * 0.5, 3.106 + Math.sin(a) * 0.544, d * 0.76);
    beam(start, end, 0.22, stone, 'stone', 'trim', trim(parent, { detail: 2 }));
    start = end;
  }
  box(0, 3.638, d * 0.43, 0.34, 0.38, 0.32, 0xc9a477, 'stone', 2);
  // The reading lights belong to their bookcases, with all glass and
  // fixtures removed together if that case is struck.
  if (y > 3) {
    const u = side * (w * 0.5 - 0.135);
    box(u, 2.467, d + 0.16, 0.141, 0.385, 0.273, oak);
    box(u, 2.614, d + 0.277, 0.354, 0.079, 0.373, brass, 'metal');
    add(...pos(u, 2.38, d + 0.282), 0.265, 0.378, 0.269, 0xffac4b, 'lantern', 'trim', trim(parent, { yaw, light: true }));
    box(u, 2.166, d + 0.282, 0.314, 0.065, 0.318, iron, 'metal');
    for (const s of [-1, 1]) box(u + s * 0.137, 2.396, d + 0.394, 0.035, 0.388, 0.063, brass, 'metal', 2);
    // A coloured ribbon tied over the high shelf marks each subject.
    const tint = [0x296363, 0x8d3542, 0x62408a][volumeMark % 3];
    box(-u, 2.353, d + 0.185, 0.334, 1.425, 0.055, tint, 'cloth');
    add(
      ...pos(-u, 1.488, d + 0.185),
      0.334,
      0.321,
      0.055,
      tint,
      'cloth',
      'trim',
      trim(parent, { geometry: wedge, roll: PI, yaw }),
    );
    box(-u, 1.719, d + 0.222, 0.274, 0.056, 0.032, brass, 'metal', 2);
    box(-u, 2.869, d + 0.222, 0.275, 0.046, 0.03, brass, 'metal', 2);
  }
}

// Segmenting the stair edging at every tread lets a blast cut a real gap.
export function stairEdging(q, id, x, y, z, i, step, rise) {
  const host = trim(id),
    angle = Math.atan2(rise, step),
    run = Math.hypot(step, rise);
  q.add(x, y - 0.045, z + step * 0.424, 2.23, 0.081, 0.062, 0xca8d46, 'wood', 'trim', trim(id, { detail: 2 }));
  if (i % 4 === 0)
    q.add(x + 1.203, y - 0.275, z, 0.044, 0.164, 0.164, brass, 'metal', 'trim', trim(id, { pitch: PI / 4, detail: 2 }));
  q.add(x + 1.075, y - 0.26, z, 0.249, 0.517, run + 0.022, 0xceaa7c, 'stone', 'trim', trim(id, { pitch: angle }));
  q.add(x + 1.07, y + 0.032, z, 0.289, 0.126, run + 0.015, 0xe7ca9e, 'stone', 'trim', trim(id, { pitch: angle }));
  q.add(
    x - 1.102,
    y - 0.207,
    z,
    0.187,
    0.437,
    run + 0.019,
    chestnut,
    'wood',
    'trim',
    trim(id, { pitch: angle, detail: 2 }),
  );
  if (i % 3 === 0) q.add(x - 1.112, y + 0.326, z, 0.146, 1.049, 0.158, chestnut, 'wood', 'trim', host);
  q.add(x - 1.112, y + 0.848, z, 0.158, 0.133, run + 0.014, 0xb47640, 'wood', 'trim', trim(id, { pitch: angle }));
}

const bookColors = [0x883046, 0x337281, 0x613982, 0x4d3973];
export function volume(q, id, x, y, z, index, a, detail = 1) {
  // One fitted cover, pages, and spine. Keep the physical footprint of
  // the earlier stack while the gilding and paper share the leather surface.
  q.add(x,y+.066,z,.54,.13,.38,bookColors[index],'bindingBack','trim',trim(id,{yaw:a,detail}));
}

function astrolabe(q, id, x, z) {
  const { add } = q;
  const ring = (width, pitch, roll, yaw = 0, detail = 1) =>
    add(x, 1.54, z, width, width, 0.042, brass, 'metal', 'trim', trim(id, { geometry: hoop, pitch, roll, yaw, detail }));
  add(x, 1.06, z, 0.49, 0.106, 0.49, brass, 'metal', 'trim', trim(id, { geometry: drum }));
  add(x, 1.132, z, 0.311, 0.081, 0.311, 0x9f662f, 'metal', 'trim', trim(id, { geometry: drum, detail: 2 }));
  add(x + 0.107, 1.54, z, 0.724, 0.037, 0.039, 0xd29437, 'metal', 'trim', trim(id, { roll: 0.479, detail: 2 }));
  add(x, 1.28, z, 0.082, 0.43, 0.082, 0x925225, 'metal', 'trim', trim(id));
  ring(0.67, 0, 0.2, 0.92);
  ring(0.59, 0.7, 0.53, -0.23, 2);
  ring(0.61, -0.58, -0.73, 1.12);
  add(x, 1.55, z, 0.045, 0.82, 0.045, brass, 'metal', 'trim', trim(id, { roll: -0.34 }));
  add(x, 1.54, z, 0.183, 0.183, 0.183, 0xffbe4b, 'metal', 'trim', trim(id, { geometry: orb }));
}

export function openBook(q, id, x, y, z, f) {
  const { add } = q;
  for (const sign of [-1, 1]) {
    const u = sign * 0.213;
    const angle = sign * 0.24;
    const pose = trim(id, { yaw: f > 0 ? -PI / 2 : PI / 2, roll: angle });
    add(x, y + 0.05, z + f * u, 0.46, 0.034, 0.576, 0x6c2860, 'cloth', 'trim', pose);
    add(x, y + 0.097, z + f * u, 0.438, 0.085, 0.552, paper, 'vellum', 'trim', pose);
  }
  add(x + 0.125 * f, y + 0.114, z, 0.6, 0.018, 0.033, purple, 'cloth', 'trim', trim(id));
}

export function scriptorium(q, id, f) {
  if (q.ctx.headless) return;
  const { add } = q,
    x = f * 4.23,
    z = f * 2.87,
    b = trim(id),
    fine = trim(id, { detail: 2 });
  add(x, 0.933, z, 1.46, 0.14, 2.95, 0x994c25, 'plank', 'trim', b);
  for (const side of [-1, 1]) {
    add(x, 0.084, z + side * 1.34, 1.46, 0.16, 0.22, oak, 'wood', 'trim', b);
    for (const t of [-1, 1]) {
      add(x + t * 0.606, 0.45, z + side * 1.29, 0.22, 0.9, 0.24, chestnut, 'wood', 'trim', b);
      add(x + t * 0.606, 0.778, z + side * 1.29, 0.24, 0.082, 0.26, brass, 'metal', 'trim', fine);
    }
    for (const h of [0.274, 0.648])
      add(x + side * 0.673, h, z, 2.28, 0.332, 0.066, 0xd6b78a, 'tomes', 'trim', trim(id, { yaw: PI / 2 }));
    add(x + side * 0.661, 0.455, z, 0.17, 0.06, 2.32, oak, 'wood', 'trim', b);
  }
  add(x, 1.022, z, 1.51, 0.032, 1.01, purple, 'cloth', 'trim', b);
  for (const side of [-1, 1]) {
    add(x + side * 0.751, 0.723, z, 0.038, 0.627, 1.01, purple, 'cloth', 'trim', b);
    for (const t of [-1, 1]) {
      add(x + side * 0.779, 0.738, z + t * 0.442, 0.028, 0.593, 0.043, gold, 'cloth', 'trim', fine);
      add(x + side * 0.373, 1.042, z + t * 0.442, 0.771, 0.014, 0.045, gold, 'cloth', 'trim', fine);
    }
    add(x + side * 0.78, 0.47, z, 0.023, 0.037, 0.9, gold, 'cloth', 'trim', fine);
    star(q, id, x + side * 0.791, 0.75, z, 0.44, 0.45, 0.034, brass, 'metal', (side * PI) / 2);
  }
  openBook(q, id, x - 0.22 * f, 1.043, z, f);
  astrolabe(q, id, x - 0.143 * f, z + 0.986 * f);
  volume(q, id, x + 0.359 * f, 1.011, z + 0.613 * f, 1, 0.27);
  volume(q, id, x + 0.358 * f, 1.147, z + 0.611 * f, 0, -0.11);
  volume(q, id, x - 0.278 * f, 1.014, z - 0.861 * f, 2, -0.16);
  volume(q, id, x - 0.274 * f, 1.147, z - 0.888 * f, 3, 0.18);
  // A brass candle dish, tallow and a nib reach above the open manuscript.
  const u = x + 0.357 * f,
    v = z - 0.936 * f;
  add(u, 1.055, v, 0.33, 0.083, 0.33, 0xc99445, 'metal', 'trim', trim(id, { geometry: drum }));
  for (const [du, dv, h] of [
    [-0.044, 0.075, 0.321],
    [0.067, -0.06, 0.23],
  ]) {
    add(u + du, 1.09 + h * 0.5, v + dv, 0.092, h, 0.092, 0xf7dab1, 'plain', 'trim', trim(id, { geometry: drum }));
    add(
      u + du,
      1.143 + h,
      v + dv,
      0.046,
      0.123,
      0.046,
      0xffbd59,
      'glow',
      'trim',
      trim(id, { geometry: orb, light: du < 0 }),
    );
  }
  add(
    x + 0.427 * f,
    1.132,
    z + 0.069 * f,
    0.19,
    0.206,
    0.19,
    0x273244,
    'glass',
    'trim',
    trim(id, { geometry: drum, detail: 2 }),
  );
  add(
    x + 0.427 * f,
    1.32,
    z + 0.137 * f,
    0.028,
    0.36,
    0.021,
    0x472618,
    'wood',
    'trim',
    trim(id, { pitch: 0.48 * f, detail: 2 }),
  );
  add(
    x + 0.426 * f,
    1.503,
    z + 0.221 * f,
    0.072,
    0.277,
    0.078,
    paper,
    'plain',
    'trim',
    trim(id, { geometry: orb, pitch: 0.48 * f, detail: 2 }),
  );
}

// Oak braces beneath a run of gallery. Keep the top edge of the balcony
// visibly open where players can jump or cast over it.
export function balcony(q, id, x, z, length, yaw) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const p = (u, y, d = 0) => [x + c * u + s * d, y, z - s * u + c * d];
  const frame = trim(id, { yaw, trim: true });
  add(...p(0, 4.01), length, 0.41, 0.19, 0x814824, 'wood', 'trim', frame);
  add(...p(0, 4.185), length, 0.119, 0.24, 0xb67945, 'wood', 'trim', frame);
  add(...p(0, 3.81), length, 0.099, 0.28, 0xbd884c, 'wood', 'trim', frame);
  const studs = trim(id, { yaw, detail: 2 });
  const count = Math.round(length / 1.48);
  for (let i = 0; i < count; i++) {
    const u = ((i + 0.5) / count - 0.5) * length;
    add(...p(u, 4, 0.055), 0.155, 0.492, 0.16, oak, 'wood', 'trim', studs);
    add(...p(u, 4, 0.145), 0.088, 0.093, 0.064, brass, 'metal', 'trim', studs);
    if (i % 4 === 0) ivy(q, id, ...p(u + 0.34, 4.22, 0.21), 0.91, 0.85, yaw, 0x7b9b37);
  }
  // The posts are on two different grids. Start each brace in a real
  // bearing, clear of the stairs and the faces of neighbouring masonry.
  const brace = trim(id, { detail: 2 });
  if (Math.abs(s) < 0.01) {
    for (const side of [-1, 1])
      beam(p(side * 6.12, 3.172, -0.426), p(side * 5.416, 3.858, -0.17), 0.178, oak, 'wood', 'trim', brace);
  } else {
    for (const column of [-5.94, -2.97, 0, 2.97, 5.94]) {
      const u = (z - column) / s;
      if (Math.abs(u) < length * 0.5) beam(p(u, 3.14, 0.039), p(u, 3.867, -0.636), 0.176, oak, 'wood', 'trim', brace);
    }
  }
}

export function balustrade(q, id, x, z, f) {
  if (q.ctx.headless) return;
  const { add, beam } = q,
    frame = trim(id, { trim: true });
  add(x, 5.19, z, 3.46, 0.206, 0.32, 0xa66438, 'wood', 'trim', frame);
  add(x, 4.27, z, 3.38, 0.19, 0.27, 0x905027, 'wood', 'trim', frame);
  for (const sign of [-1, 1]) {
    const u = x + 0.806 * sign;
    for (const k of [-1, 1])
      beam(
        [u - 0.769, 4.711 - 0.403 * k, z - 0.112 * f],
        [u + 0.769, 4.711 + 0.403 * k, z - 0.112 * f],
        0.092,
        0xb37749,
        'wood',
        'trim',
        frame,
      );
  }
  for (const post of [-1, 0, 1]) {
    const u = x + post * 1.59;
    add(u, 4.764, z, 0.162, 1.18, 0.327, 0x925022, 'wood', 'trim', frame);
    add(u, 5.382, z, 0.206, 0.09, 0.36, brass, 'metal', 'trim', frame);
    add(u, 4.731, z - 0.189 * f, 0.144, 0.143, 0.061, brass, 'metal', 'trim', trim(id, { roll: PI / 4, detail: 2 }));
  }
}

export function standardPier(q, id, x, f) {
  const { add } = q;
  const z = f * 6.49;
  for (const h of [0.38, 3.611, 4.318, 7.93]) {
    add(x, h, z, 1.06, 0.248, 1.06, stone, 'stone', 'trim', trim(id));
    add(x, h + 0.145, z, 1.08, 0.074, 1.08, 0xb08f61, 'stone', 'trim', trim(id, { detail: 2 }));
  }
  standard(q, id, x, 8.18, f * 5.919, 1.43, 5.26, -f, purple);
}

// The stair leads to a shallow catalogue and a board of call slips. Its
// side projection leaves the entire stair and upper landing free.
export function catalogue(q, id) {
  if (q.ctx.headless) return;
  const { add } = q,
    yaw = PI / 2;
  const p = (u, y, d) => [-10.435 + d, y, -2.087 - u];
  const panel = (u, y, d, w, h, b, c, mat = 'wood', detail = 1, roll = 0) =>
    add(...p(u, y, d), w, h, b, c, mat, 'trim', trim(id, { yaw, roll, trim: true, detail }));
  panel(0, 5.642, 0.064, 1.884, 2.857, 0.181, oak);
  panel(0, 5.941, 0.179, 1.745, 1.211, 0.079, 0x354950, 'cloth');
  panel(0, 4.311, 0.121, 2.014, 0.205, 0.283, chestnut);
  panel(0, 5.211, 0.179, 2.043, 0.121, 0.429, 0xaf743b);
  panel(0, 6.681, 0.154, 2.063, 0.119, 0.334, 0xa46a36);
  panel(0, 7.079, 0.133, 2.227, 0.127, 0.396, 0xb97b3b);
  for (const s of [-1, 1]) {
    panel(s * 0.929, 5.654, 0.18, 0.113, 2.863, 0.176, 0x85512d);
    panel(s * 0.929, 6.913, 0.217, 0.154, 0.132, 0.167, brass, 'metal', 2);
    panel(s * 0.429, 6.875, 0.216, 0.66, 0.058, 0.071, brass, 'metal', 2);
  }
  star(q, id, ...p(0, 6.875, 0.204), 0.347, 0.361, 0.066, brass, 'metal', yaw);
  // Stagger the notes and pins, without anything resting in the path.
  for (const [u, y, angle] of [
    [-0.562, 5.836, -0.112],
    [0.035, 6.069, 0.064],
    [0.513, 5.775, -0.135],
  ]) {
    const offset = Math.abs(u) < 0.1 ? 0.248 : 0.228;
    panel(u, y, offset, 0.541, 0.676, 0.018, paper, 'vellum', 1, angle);
    panel(u, y + 0.273, offset + 0.014, 0.047, 0.045, 0.038, brass, 'metal', 2, angle);
    add(
      ...p(u + 0.137, y - 0.21, offset + 0.018),
      0.102,
      0.033,
      0.097,
      0xb53431,
      'plain',
      'trim',
      trim(id, { geometry: drum, detail: 2, yaw, pitch: PI / 2 }),
    );
  }
  for (let n = 0; n < 3; n++)
    for (const s of [-1, 1]) {
      const u = (n - 1) * 0.549,
        y = 4.773 + s * 0.164;
      panel(u, y, 0.19, 0.515, 0.302, 0.111, s > 0 ? 0x9b5d34 : 0x7c4328);
      panel(u, y, 0.268, 0.199, 0.069, 0.074, brass, 'metal', 2);
    }
  // Bundled request records and a little lamp over the newest slips.
  volume(q, id, ...p(-0.632, 5.272, 0.182), 1, yaw - 0.042);
  panel(-0.731, 6.924, 0.319, 0.139, 0.113, 0.713, iron, 'metal');
  lantern(q, ...p(-0.731, 6.525, 0.551), id);
}

export function stairLight(q, id) {
  if (q.ctx.headless) return;
  const { add } = q;
  // Rubbed brass on the wall where readers turn towards the first step.
  const z = 5.754;
  add(-10.369, 2.866, z, 0.153, 1.157, 0.421, oak, 'wood', 'trim', trim(id));
  add(-10.14, 3.178, z, 0.624, 0.144, 0.121, iron, 'metal', 'trim', trim(id));
  lantern(q, -10.029, 2.806, z, id);
  for (const s of [-1, 1]) {
    add(-10.28, 2.841 + s * 0.417, z, 0.077, 0.103, 0.455, brass, 'metal', 'trim', trim(id, { detail: 2 }));
  }
}

export function sillBooks(q, id, f, z) {
  if (q.ctx.headless) return;
  const x = f * 10.213,
    yaw = PI / 2;
  if (f < 0 || z < 0) {
    volume(q, id, x, 4.85, z - 0.498, 2, yaw - 0.102);
    volume(q, id, x - 0.04 * f, 4.985, z - 0.491, 1, yaw + 0.138, 2);
  } else {
    volume(q, id, x, 4.85, z + 0.343, 0, yaw + 0.118);
  }
  ivy(q, id, x - f * 0.214, 4.849, z + 0.841, 0.565, 0.517, (-f * PI) / 2, 0x6e973f);
}

export function upperRunner(q, id, f) {
  if (q.ctx.headless) return;
  const { add } = q,
    z = f * 8.443;
  const frame = trim(id, { trim: true });
  add(0, 4.217, z, 11.64, 0.027, 1.482, 0x305a68, 'cloth', 'trim', frame);
  for (const s of [-1, 1]) {
    add(0, 4.237, z + s * 0.641, 11.57, 0.017, 0.049, 0xc79750, 'cloth', 'trim', frame);
    add(s * 5.713, 4.237, z, 0.051, 0.013, 1.272, 0xc79750, 'cloth', 'trim', frame);
  }
  for (const x of [-4.756, 0, 4.756])
    for (let i = 0; i < 4; i++) {
      add(
        x,
        4.253,
        z,
        0.872,
        0.872,
        0.038,
        0xd6ac68,
        'cloth',
        'trim',
        trim(id, { geometry: compassQuarter, pitch: -PI / 2, yaw: (i * PI) / 2, detail: 2 }),
      );
    }
}
