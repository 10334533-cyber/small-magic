// District details sit on the same owners as the roof quarters, broken
// wall bays and furniture. None of the workbench fittings needs a collider.
import { PlaneGeometry } from 'three';
import { drum, hoop, orb, PI } from './buildings-kit.js';

const oak = 0x765037,
  cedar = 0xab7043,
  dark = 0x482b23,
  brass = 0xd8a052;
const near = { detail: 2 },
  fine = { detail: 3 };

// Handwoven linen gathered below the middle of the window. A pleated cloth
// replaces the two straight boards on the two detailed tiers.
function curtain(steps, rows) {
  const g = new PlaneGeometry(1, 1, steps, rows.length - 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = rows[Math.floor(i / (steps + 1))];
    const gather = Math.exp(-((v + 0.067) ** 2) * 21.3);
    const hem = (0.5 - v) ** 4;
    const flick = Math.cos(u * PI * 5);
    p.setXYZ(
      i,
      u * (0.93 - 0.518 * gather) + 0.102 * gather,
      v + hem * (0.023 * flick + 0.031 * (1 - 4 * u * u)),
      (0.265 - 0.197 * gather) * flick + 0.123 * hem - 0.136 * gather,
    );
  }
  g.computeVertexNormals();
  return g;
}
const drape = curtain(8, [0.5, 0.28, 0.13, -0.067, -0.2, -0.34, -0.5]);
drape.qualityVariants = { medium: curtain(6, [0.5, 0.15, -0.067, -0.24, -0.5]) };

export function windowCloth(frame, u, home) {
  frame(u * 1.519, 2.485, 0.117, 0.554, 0.095, 0.216, oak, 'moulding');
  frame(u * 1.517, 1.733, 0.182, 0.463, 1.502, 0.221, home.dye, 'curtain', { geometry: drape, detail: 2, roll: -0.016 * u });
  frame(u * 1.492, 1.632, 0.235, 0.076, 0.124, 0.075, brass, 'metal', { ...fine, roll: PI / 4 });
}

// The guide's canvas sheds rain. The herbalist has a heavier bark awning
// for drying herbs. Both project from the lintel above the 2.62m doorway.
function shelter(kit, home, turf, guide) {
  const { trim, id } = kit;
  const parent = id + '/ground-front-header';
  const put = (...args) => trim(parent, ...args);
  const half = guide ? 1.834 : 1.907,
    reach = guide ? 0.973 : 0.792;
  for (const side of [-1, 1]) {
    put(side * 1.284, 2.986, 5.24, 0.143, 0.163, 0.842, oak, 'wood', { pitch: 0.069 });
    put(side * 1.28, 2.899, 5.174, 0.123, 0.114, 0.608, oak, 'wood', { pitch: -0.645 });
    put(side * 1.29, 2.917, 5.62, 0.096, 0.092, 0.046, brass, 'metal', { ...near, roll: PI / 4 });
  }
  put(0, 3.115, 4.98 + reach / 2, half * 2, 0.141, reach + 0.185, guide ? home.field : oak, guide ? 'cloth' : 'plank', {
    pitch: 0.306,
    trim: true,
  });
  const lip = 5.0 + reach;
  put(0, 2.967, lip, half * 2 + 0.064, 0.13, 0.126, guide ? home.dye : cedar, guide ? 'curtain' : 'wood');
  if (guide) {
    put(0, 3.052, lip - 0.029, half * 2 + 0.141, 0.075, 0.094, 0xb1814f, 'wood', near);
    for (const x of [-1.557, 1.557]) {
      put(x, 2.994, lip + 0.053, 0.136, 0.192, 0.039, 0xc7945d, 'cloth');
      put(x, 2.985, lip + 0.077, 0.077, 0.086, 0.028, 0xf2d27b, 'metal', { ...near, roll: PI / 4 });
    }
  } else {
    const { grass, fringe } = turf();
    for (let j = -1; j <= 1; j++) {
      put(j * 1.168, 3.194, 5.388, 1.297, 0.109, 0.859, 0x608134, 'grass', { pitch: 0.304 });
      put(j * 1.167, 3.309, 5.363, 1.249, 0.323, 0.744, j === 0 ? 0xffdea5 : 0xce9ce9, 'bouquet', {
        geometry: grass,
        pitch: 0.303,
        detail: j === 0 ? 2 : 1,
      });
      put(j * 1.192, 3.087, lip - 0.019, 1.238, 0.301 + 0.046 * j, 0.467, 0x708c2f, 'baked', {
        geometry: fringe,
        detail: j === 0 ? 2 : 1,
      });
    }
  }
}

function bellLintel(kit, home) {
  const { trim, id } = kit,
    owner = id + '/ground-front-header';
  const put = (...args) => trim(owner, ...args);
  put(0, 3.092, 5.09, 2.237, 0.536, 0.236, dark, 'panel');
  put(0, 3.09, 5.218, 2.041, 0.451, 0.065, home.field, 'panel');
  put(0, 3.341, 5.149, 2.471, 0.099, 0.451, oak, 'moulding');
  for (let i = -2; i <= 2; i++) {
    const h = 0.374 - 0.069 * Math.abs(i);
    put(i * 0.157, 3.268 - h / 2, 5.28, 0.093, h, 0.092, brass, 'metal', { geometry: drum });
  }
  for (const side of [-1, 1]) {
    put(side * 0.701, 3.076, 5.248, 0.147, 0.147, 0.069, 0xd88c36, 'metal', { roll: PI / 4, detail: 2 });
    put(side * 1.087, 3.052, 5.211, 0.134, 0.463, 0.149, cedar, 'wood');
    const x = 2.619 * side;
    const header = id + (side > 0 ? '/ground-front-e-header' : '/ground-front-w-header');
    trim(header, x, 2.885, 5.073, 1.557, 0.33, 0.216, home.field, 'panel', { detail: 2 });
    trim(header, x, 2.85, 5.209, 1.293, 0.092, 0.118, cedar, 'wood', { detail: 2 });
    for (let i = -1; i <= 1; i++)
      trim(header, x + 0.317 * i, 2.873, 5.265, 0.219, 0.111, 0.087, brass, 'metal', { roll: i * 0.465, detail: 3 });
  }
}

// Use the existing woodshed and log-end bays. The little end grain shelf and
// growth stop below the windows, leaving every open pane available to aim.
export function doorstep(kit, home, turf) {
  const { id, trim, stairSide: k } = kit;
  const guide = id.endsWith('/south'),
    herb = id.endsWith('/west');
  if (guide || herb) shelter(kit, home, turf, guide);
  else bellLintel(kit, home);
  const { bracken, grass } = turf();
  for (const side of [-1, 1]) {
    const reveal = id + (side === 1 ? '/ground-front-e' : '/ground-front-w');
    const pier = reveal + '-outer',
      x = 3.648 * side;
    // Joint and gable overlap; the bracket belongs to the wall.
    trim(pier, x, 2.524, 5.139, 0.238, 0.152, 0.614, 0x955e37, 'wood');
    trim(pier, x, 2.328, 5.092, 0.193, 0.174, 0.596, 0x7f5037, 'wood', { pitch: -0.68, detail: 2 });
    trim(pier, x, 2.526, 5.445, 0.089, 0.092, 0.036, dark, 'metal', { roll: PI / 4, detail: 2 });
    if (side === k) {
      const stack = id + '/firewood';
      trim(stack, side * 3.262, 0.337, 5.894, 0.112, 0.965, 0.141, cedar, 'wood', { roll: -side * 0.078, detail: 2 });
      trim(stack, side * 3.261, 0.527, 5.895, 0.133, 0.081, 0.157, 0x5f4431, 'metal', near);
      trim(stack, side * 3.294, 0.064, 6.177, 0.718, 0.562, 0.669, 0x789834, 'bouquet', {
        geometry: bracken,
        detail: 2,
        yaw: side * 1.644,
      });
    } else {
      const sill = reveal + '-sill';
      trim(sill, side * 2.61, 0.765, 5.118, 1.42, 0.167, 0.338, 0x82502d, 'moulding', near);
      trim(sill, side * 2.948, 0.006, 5.162, 0.819, 0.369, 0.481, 0x759237, 'bouquet', {
        geometry: grass,
        yaw: 0.246,
        detail: 2,
      });
    }
  }
}

// Ceiling hangers are secured entirely to one quarter, directly over the
// physical workbench. They never hang over the centre or the side sash.
export function suspendedRack(kit) {
  const { trim, id, stairSide: k } = kit,
    owner = id + '/ceiling-' + -k;
  const hang = (u, y, p, ...args) => trim(owner, -k * 2.452 + u, y, 1.334 + p, ...args);
  for (const s of [-1, 1]) {
    hang(s * 0.571, 3.106, 0, 0.046, 0.54, 0.051, 0x5e3f2c, 'wood');
    hang(s * 0.571, 2.848, 0, 0.087, 0.121, 0.153, 0xb08243, 'metal', near);
  }
  hang(0, 2.872, 0, 1.377, 0.089, 0.132, cedar, 'wood');
  return hang;
}

// A raised brass boss and a padded striker identify the instrument maker
// from the open door. The whole fitting follows the stove when it breaks.
export function gong(face, home) {
  const plate = (y, p, size, depth, colour) =>
    face(0, y, p, size, depth, size, colour, 'metal', { pitch: PI / 2, geometry: drum });
  face(0, 1.817, 0.142, 1.113, 0.119, 0.135, 0x673e28);
  for (let i of [-1, 1]) face(i * 0.241, 1.656, 0.129, 0.026, 0.341, 0.029, 0x58341c, 'wood', { roll: -i * 0.221 });
  plate(1.211, 0.137, 0.875, 0.081, 0x6d3a19);
  plate(1.211, 0.179, 0.818, 0.036, 0xc18237);
  plate(1.211, 0.198, 0.654, 0.029, 0xa95c28);
  plate(1.211, 0.217, 0.594, 0.038, 0xe4a143);
  face(0, 1.211, 0.214, 0.331, 0.335, 0.169, 0xf7c85c, 'metal', { geometry: orb, detail: 2 });
  face(0, 1.211, 0.258, 0.676, 0.681, 0.063, home.field, 'metal', { geometry: hoop, detail: 3 });
  face(-0.484, 0.967, 0.177, 0.062, 0.833, 0.072, 0x895633, 'wood', { roll: 0.221 });
  face(-0.568, 1.344, 0.179, 0.199, 0.176, 0.169, 0x4f2733, 'cloth', { geometry: orb, detail: 2 });
}
