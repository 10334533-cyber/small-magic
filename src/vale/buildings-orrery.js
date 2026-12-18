// The Great Hall is a school of celestial navigation. The brass model over
// the aisle, the charts and the students' desks all describe the same sky.
import { drum, gold, hoop, iron, lantern, oak, orb, PI, trim, wedge } from './buildings-kit.js';
import { compassQuarter, star } from './buildings-heraldry.js';
import { volume } from './buildings-library.js';

const brass = 0xd59c47,
  honey = 0xedae57,
  bronze = 0x985528;
// The two open books at the ends belong to the lecturer. The middle
// forms have the shorter runners of the chart and instrument benches.
const benchColours = [0x664896, 0x216477, 0x405190, 0x773e7c];

const routes = [
  [
    [-1.43, -0.45],
    [-1.19, 0.042],
    [-0.68, 0.365],
    [-0.25, 0.177],
    [0.164, 0.495],
    [0.738, -0.136],
    [1.225, -0.294],
    [1.448, 0.11],
  ],
  [
    [-1.517, 0.489],
    [-1.12, -0.062],
    [-0.677, -0.206],
    [-0.304, 0.256],
    [0.261, 0.382],
    [0.665, 0.081],
    [0.544, -0.457],
    [1.136, -0.346],
    [1.45, 0.206],
  ],
];

export function chart(q, id, sign, side) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const yaw = (-sign * PI) / 2;
  // Clear both structural ribs with a margin for the rolled ends.
  const fit = 0.878;
  const p = (u, v, d) => [sign * (7.105 - d), 1.904 + v, 6.555 * side + fit * u * sign];
  const panel = (u, v, d, w, h, b, color, mat, detail = 1) =>
    add(...p(u, v, d), fit * w, h, b, color, mat, 'trim', trim(id, { yaw, detail, trim: true }));
  const warm = sign * side > 0;
  panel(0, 0, 0.037, 3.673, 1.82, 0.096, oak, 'wood');
  panel(0, 0, 0.093, 3.456, 1.635, 0.03, warm ? 0x313457 : 0x154451, 'cloth');
  for (const f of [-1, 1]) {
    panel(1.71 * f, 0, 0.113, 0.037, 1.61, 0.024, brass, 'metal', 2);
    panel(0, 0.853 * f, 0.111, 3.893, 0.116, 0.127, bronze, 'wood');
    panel(0, 0.745 * f, 0.127, 3.394, 0.038, 0.033, honey, 'metal', 2);
  }
  const path = routes[warm ? 0 : 1];
  for (let i = 0; i < path.length; i++) {
    const [u, v] = path[i];
    if (i) beam(p(...path[i - 1], 0.124), p(u, v, 0.124), 0.029, 0xc19b6d, 'plain', 'trim', trim(id));
    if (i === 2 || i === path.length - 2) {
      star(q, id, ...p(u, v, 0.153), 0.338, 0.368, 0.018, 0xffdf90, 'metal', yaw);
    } else {
      add(...p(u, v, 0.149), 0.092, 0.092, 0.027, 0xffdc89, 'metal', 'trim', trim(id, { yaw, roll: PI / 4 }));
    }
  }
  panel(-0.801, -0.548, 0.138, 1.157, 0.041, 0.039, 0xc39559, 'metal', 2);
  panel(-0.95, -0.631, 0.138, 0.826, 0.031, 0.033, 0x9e7146, 'metal', 3);
  // Hang each reading light from the sill directly over its chart.
  add(...p(0, 1.593, 0.228), 0.345, 0.122, 0.594, iron, 'metal', 'trim', trim(id, { yaw }));
  lantern(q, ...p(0, 1.231, 0.392), id);
}

function openFolio(q, id, x, z, cover, lectern) {
  const { add } = q;
  const pitch = lectern ? 0.263 : 0;
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const level = lectern ? 1.243 : 1.055;
  // Rotate the covers, sheets and ribbon about the same hinge, so the
  // spine rests on the writing board even when the book is on a stand.
  const page = (u, v, d = 0) => [x + u, level + v * c - d * s, z + v * s + d * c];
  if (lectern) {
    for (const a of [-1, 1]) {
      const h = level - 0.067 / c - (a * 0.253 * s) / c - 1.055;
      add(x, 1.055 + h / 2, z + a * 0.253, 0.78, h + 0.015, 0.089, bronze, 'wood', 'trim', trim(id));
    }
    add(...page(0, -0.033), 0.966, 0.067, 0.69, 0x6d3421, 'moulding', 'trim', trim(id, { pitch }));
    add(...page(0, 0.024, 0.315), 0.982, 0.068, 0.041, brass, 'metal', 'trim', trim(id, { pitch }));
  }
  for (const side of [-1, 1]) {
    const pose = trim(id, { pitch, roll: side * 0.159 });
    add(...page(0.212 * side, 0.054), 0.426, 0.039, 0.582, cover, 'cloth', 'trim', pose);
    add(...page(0.21 * side, 0.092), 0.408, 0.052, 0.546, 0xffe3ad, 'vellum', 'trim', pose);
  }
  add(...page(0, 0.085, 0.105), 0.025, 0.024, 0.479, 0xb1374d, 'cloth', 'trim', trim(id, { pitch, detail: 2 }));
}

function inkwell(q, id, x, z, sign) {
  const { add } = q;
  const pot = trim(id, { geometry: drum, detail: 2 });
  add(x, 1.136, z, 0.169, 0.159, 0.169, 0x28406a, 'glass', 'trim', pot);
  add(x, 1.216, z, 0.134, 0.028, 0.134, brass, 'metal', 'trim', pot);
  // A two-colour goose feather on a brass nib, leaning out of the pot.
  const roll = -0.483 * sign;
  const stem = (r) => [x - Math.sin(roll) * r, 1.173 + Math.cos(roll) * r, z];
  const nib = trim(id, { roll, detail: 2 });
  add(...stem(0.19), 0.019, 0.397, 0.021, gold, 'metal', 'trim', nib);
  add(...stem(0.328), 0.114, 0.21, 0.026, 0xffedc1, 'plain', 'trim', { ...nib, geometry: wedge });
  add(...stem(0.176), 0.114, 0.095, 0.026, 0xdcb381, 'plain', 'trim', { ...nib, geometry: wedge, roll: roll + PI });
}

function globe(q, id, x, z) {
  const { add } = q;
  add(x, 1.086, z, 0.315, 0.066, 0.315, bronze, 'metal', 'trim', trim(id, { geometry: drum }));
  add(x, 1.244, z, 0.071, 0.316, 0.063, brass, 'metal', 'trim', trim(id));
  add(x, 1.409, z, 0.352, 0.352, 0.352, 0x3982ad, 'glass', 'trim', trim(id, { geometry: orb }));
  add(x, 1.409, z, 0.502, 0.502, 0.042, brass, 'metal', 'trim', trim(id, { geometry: hoop, roll: 0.41, yaw: 0.32 }));
  add(
    x,
    1.409,
    z,
    0.386,
    0.386,
    0.034,
    brass,
    'metal',
    'trim',
    trim(id, { geometry: hoop, pitch: 1.572, roll: 0.3, detail: 2 }),
  );
  add(x, 1.408, z, 0.031, 0.557, 0.038, brass, 'metal', 'trim', trim(id, { roll: 0.435 }));
}

export function lectureBench(q, id, x, z, row, sign) {
  if (q.ctx.headless) return;
  const { add } = q,
    bare = trim(id),
    fine = trim(id, { detail: 2 });
  const paper = 0xf9d59f;
  const cloth = benchColours[row],
    long = row === 0 || row === 3;
  // A carved joiner's front close to the old solid, including the ends.
  add(x, 0.112, z, 4.031, 0.179, 0.757, 0x50301f, 'wood', 'trim', bare);
  add(x, 0.864, z, 4.114, 0.086, 0.772, 0xb77440, 'moulding', 'trim', fine);
  for (const k of [-1, 1]) {
    add(x + k * 1.94, 0.492, z, 0.161, 0.826, 0.753, 0x97562b, 'moulding', 'trim', bare);
    add(x + k * 1.943, 0.804, z, 0.186, 0.077, 0.774, brass, 'metal', 'trim', fine);
    add(x + k * 0.941, 0.485, z + 0.339, 1.681, 0.533, 0.043, 0x523121, 'plank', 'trim', fine);
    add(x + k * 0.941, 0.485, z + 0.372, 1.51, 0.394, 0.042, 0x93572f, 'moulding', 'trim', fine);
    // A chamfered end stile and brass pin finish the inset panel.
    add(x + k * 1.756, 0.483, z + 0.363, 0.09, 0.579, 0.073, 0xb36b3b, 'wood', 'trim', fine);
    add(
      x + k * 1.756,
      0.483,
      z + 0.401,
      0.064,
      0.064,
      0.026,
      honey,
      'metal',
      'trim',
      trim(id, { roll: PI / 4, detail: 3 }),
    );
  }
  add(x - sign * 2.023, 0.478, z, 0.035, 0.474, 0.498, 0x532f23, 'moulding', 'trim', fine);
  add(x - sign * 2.051, 0.477, z, 0.038, 0.171, 0.171, honey, 'metal', 'trim', trim(id, { pitch: PI / 4, detail: 2 }));
  const band = x + sign * (long ? 0.08 : 0.186);
  const drop = long ? 0.914 : 0.639,
    width = long ? 0.714 : 0.573;
  add(band, 1.074 - drop / 2, z + 0.412, width, drop, 0.041, cloth, 'cloth', 'trim', bare);
  add(band, 1.069, z, width, 0.028, 0.834, cloth, 'cloth', 'trim', bare);
  add(band, 1.111 - drop, z + 0.444, width - 0.042, 0.048, 0.036, brass, 'cloth', 'trim', fine);
  for (const k of [-1, 1])
    add(
      band + 0.456 * k * width,
      1.084 - drop / 2,
      z + 0.438,
      0.021,
      drop - 0.036,
      0.017,
      honey,
      'cloth',
      'trim',
      fine,
    );
  if (long) star(q, id, band, 0.6, z + 0.451, 0.456, 0.506, 0.038, gold, 'metal', 0);
  else
    add(
      band,
      0.772,
      z + 0.447,
      0.343,
      0.043,
      0.343,
      cloth,
      'emblem',
      'trim',
      trim(id, { geometry: drum, pitch: PI / 2 }),
    );
  // Different pairs have a globe, a chart, a new volume or student notes.
  const kind = (row + (sign > 0 ? 1 : 0)) % 4;
  const inside = x - 0.959 * sign,
    outside = x + 1.32 * sign;
  if (kind === 0 || kind === 3) openFolio(q, id, inside, z - 0.021, kind === 0 ? 0x83353c : 0x296757, long && sign < 0);
  else {
    add(inside, 1.067, z, 0.913, 0.018, 0.53, paper, 'vellum', 'trim', trim(id, { yaw: 0.093 * sign }));
    add(
      inside - 0.261 * sign,
      1.101,
      z - 0.024,
      0.519,
      0.03,
      0.033,
      0x622d18,
      'wood',
      'trim',
      trim(id, { yaw: -0.42 * sign, detail: 2 }),
    );
  }
  if (kind === 2) globe(q, id, outside, z);
  else if (kind === 0) {
    for (const side of [-1, 1]) {
      add(
        outside + 0.119 * side,
        1.147,
        z,
        0.179,
        0.549,
        0.179,
        paper,
        'plain',
        'trim',
        trim(id, { geometry: drum, pitch: PI / 2 }),
      );
      add(
        outside + 0.119 * side,
        1.147,
        z,
        0.189,
        0.093,
        0.189,
        0x9c4634,
        'cloth',
        'trim',
        trim(id, { geometry: drum, pitch: PI / 2, detail: 2 }),
      );
    }
  } else {
    volume(q, id, outside, 1.059, z, kind, -0.179 * sign);
    if (kind === 3) volume(q, id, outside, 1.193, z, 0, 0.093 * sign, 2);
  }
  if (row % 2 === 0) inkwell(q, id, x + 0.704 * sign, z - 0.106, sign);
}

// A runner in two halves across the nave. Its weave, border and stars go
// with their exact foundation quadrant when a spell cuts through the floor.
export function processional(q) {
  if (q.ctx.headless) return;
  const root = q.l.id + '/foundation';
  const { add } = q;
  // Embroidery sits just above the walkable flags. Thick tread and raised
  // stars formerly swallowed the toe of a standing wizard by up to 10 cm.
  for (let j = 0; j < 8; j++)
    for (const side of [-1, 1]) {
      const i = side < 0 ? 2 : 3;
      const owner = i === 3 && j === 4 ? root : root + '/tile-' + i + '-' + j;
      const z0 = Math.max(-10.27, j * 2.875 - 11.5);
      const z1 = Math.min(10.27, (j + 1) * 2.875 - 11.5);
      const z = (z0 + z1) / 2;
      add(0.835 * side, 0.01, z, 1.67, 0.018, z1 - z0, 0x724293, 'cloth', 'trim', trim(owner));
      add(1.524 * side, 0.021, z, 0.081, 0.011, z1 - z0, gold, 'cloth', 'trim', trim(owner));
      add(1.413 * side, 0.021, z, 0.029, 0.011, z1 - z0, brass, 'cloth', 'trim', trim(owner, { detail: 2 }));
      if (j === 1 || j === 3 || j === 4 || j === 6) {
        for (const quarter of side < 0 ? [1, 2] : [0, 3]) {
          add(
            0,
            0.025,
            z,
            1.448,
            1.448,
            0.013,
            gold,
            'metal',
            'trim',
            trim(owner, { geometry: compassQuarter, pitch: -PI / 2, yaw: (quarter * PI) / 2 }),
          );
        }
      }
    }
}

// A socket below the keystone and a turned collar show where the weight
// transfers to the arch. The bridle and the lamp share that same owner.
function hanger(q, id, z, y) {
  const { add } = q,
    boss = trim(id, { geometry: drum });
  add(0, 9.168, z, 0.507, 0.204, 0.507, bronze, 'metal', 'trim', boss);
  add(0, 9.057, z, 0.433, 0.068, 0.433, gold, 'metal', 'trim', { ...boss, detail: 2 });
  add(0, (9.125 + y) / 2, z, 0.146, 9.125 - y, 0.146, brass, 'metal', 'trim', trim(id));
  add(0, y, z, 0.386, 0.183, 0.386, bronze, 'metal', 'trim', boss);
  add(0, y + 0.074, z, 0.406, 0.057, 0.406, honey, 'metal', 'trim', { ...boss, detail: 2 });
}

export function armillary(q, id) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const y = 6.644;
  const stem = trim(id);
  hanger(q, id, 0, 8.784);
  add(0, 7.714, 0, 0.109, 2.143, 0.109, bronze, 'metal', 'trim', stem);
  const ring = (w, d, a, b, c, tone, detail = 1) =>
    add(
      0,
      y,
      0,
      w,
      w,
      d,
      tone,
      'metal',
      'trim',
      trim(id, { geometry: hoop, pitch: a, yaw: b, roll: c, trim: true, detail }),
    );
  const planes = [
    [0.139, 0.184],
    [0.806, -0.532],
    [-0.369, 0.733],
  ];
  ring(3.31, 0.136, ...planes[0], -0.162, brass);
  ring(2.748, 0.117, ...planes[1], 0.163, 0xb06d34);
  ring(2.223, 0.086, ...planes[2], 0.367, gold, 2);
  add(0, y, 0, 0.703, 0.703, 0.703, 0xffad42, 'glow', 'trim',
    trim(id, { geometry: orb, light: true, visualMat: 'miniatureSun' }));
  add(0, y, 0, 0.096, 3.877, 0.096, gold, 'metal', 'trim', trim(id, { roll: -0.387 }));
  const equator = 0.264;
  const node = (a, r) => [
    Math.cos(a) * r,
    y + Math.sin(a) * r * Math.sin(equator),
    Math.sin(a) * r * Math.cos(equator),
  ];
  // Place the planet rods where each brass hoop crosses the orbital
  // plane. Each pair of opposed rods doubles as the hoop's pivots.
  for (let i = 0; i < 6; i++) {
    const [pitch, yaw] = planes[i % 3];
    const nodeAngle = Math.atan2(
      -Math.sin(yaw),
      Math.cos(yaw) * Math.cos(equator) - Math.tan(pitch) * Math.sin(equator),
    );
    const a = nodeAngle + (i % 3 === 2 ? PI : 0) + (i >= 3 ? PI : 0),
      tip = node(a, 1.698);
    const detail = i % 2 ? 2 : 1;
    beam([0, y, 0], tip, 0.041, gold, 'metal', 'trim', trim(id, { detail }));
    const size = i % 2 ? 0.218 : 0.317;
    add(
      ...tip,
      size,
      size,
      size,
      [0x7bbada, 0xc8673f, 0xe4a442, 0x5ea88e, 0x7764bb, 0xf1e7ba][i],
      'metal',
      'trim',
      trim(id, { geometry: orb, detail }),
    );
  }
  // The two stays terminate exactly on the tilted outer hoop.
  const [tilt, turn] = planes[0];
  for (const f of [-1, 1]) {
    const radius = 3.31 * 0.47,
      dy = 0.663;
    const x = Math.sqrt(radius * radius - dy * dy) * f,
      z = Math.sin(tilt) * dy;
    const s = Math.sin(turn),
      c = Math.cos(turn);
    const hook = [c * x + s * z, y + Math.cos(tilt) * dy, c * z - s * x];
    beam([0.193 * f, 9.207, 0], hook, 0.078, 0xc68842, 'metal', 'trim', stem);
    add(...hook, 0.185, 0.144, 0.185, bronze, 'metal', 'trim', trim(id, { geometry: drum, pitch: PI / 2, detail: 2 }));
  }
}

// Six amber panes hang from a three-point bridle. All components share
// the supporting stone arch, including when the ridge is destroyed.
export function votives(q, id, z) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const body = trim(id),
    fine = trim(id, { detail: 2 });
  hanger(q, id, z, 8.423);
  add(0, 7.24, z, 2.58, 2.58, 0.169, brass, 'metal', 'trim', trim(id, { geometry: hoop, trim: true, pitch: PI / 2 }));
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      x = 1.21 * Math.sin(a),
      w = z + 1.21 * Math.cos(a);
    if (i % 2 === 0) beam([0, 8.423, z], [x, 7.24, w], 0.074, brass, 'metal', 'trim', body);
    add(x, 7.322, w, 0.31, 0.112, 0.31, bronze, 'metal', 'trim', fine);
    add(x, 7.559, w, 0.254, 0.467, 0.254, 0xffb652, 'lantern', 'trim', trim(id, { yaw: a, light: i % 3 === 0 }));
    add(x, 7.808, w, 0.287, 0.088, 0.287, iron, 'metal', 'trim', fine);
  }
}
