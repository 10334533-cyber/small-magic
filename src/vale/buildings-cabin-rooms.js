// Each of the three residents works at home. Hangings live on one solid
// wall panel, never across a door, a shooting window or a second support.
import { drum, cap, gold, iron, PI } from './buildings-kit.js';
import { bedCoverlet } from './rooms-bedding.js';
import { framedView } from './architecture-art.js';
import { doorstep, gong, suspendedRack, windowCloth } from './buildings-hushwood-trim.js';

const ash = 0xc48a52,
  walnut = 0x673b2a,
  cream = 0xf4d798,
  bronze = 0xb26b34;
const near = { detail: 2 },
  close = { detail: 3 },
  cylinder = { geometry: drum },
  round = { geometry: drum, detail: 2 };
const homes = {
  'hushwood/west': { dye: 0x337385, field: 0x28546a, flame: 0xefad5d, work: herbalist },
  'hushwood/north': { dye: 0xb6543a, field: 0x782e29, flame: 0xf8a744, work: chimeMaker },
  'hushwood/south': { dye: 0x698344, field: 0x305640, flame: 0xffc764, work: guide },
};

// Local +Z points into the room, so the same small fittings can sit on
// either wall. Dimensions follow the house kit's two side bays and hearth.
function wall(kit, side, edge) {
  const owner = kit.id + '/side-0-' + side + '-' + edge;
  const z = (edge * (kit.d - 2 * kit.wall + 1.86)) / 4;
  const x = kit.halfW - kit.wall;
  return (u, y, out, w, h, d, color, material = 'wood', extra = {}) =>
    kit.trim(owner, side * (x - out), y, z + side * u, w, h, d, color, material, {
      trim: true,
      ...extra,
      yaw: (-side * PI) / 2 + (extra.yaw || 0),
    });
}

function joinery(kit, home) {
  const { id, trim, w, d, halfW, stairSide: k } = kit;
  // Match the physical pieces of the tiled foundation. Keep the stone
  // apron beside the fire. Losing one tile opens just that patch of floor.
  const nx = Math.ceil((w + 0.09) / 3),
    nz = Math.ceil((d + 0.09) / 3),
    tw = (w + 0.09) / nx,
    td = (d + 0.09) / nz;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = tw * (i + 0.5 - nx / 2),
        z = td * (j + 0.5 - nz / 2);
      if (j === 0 && x * k < -1) continue;
      const center = i === Math.floor(nx / 2) && j === Math.floor(nz / 2);
      const owner = id + '/foundation' + (center ? '' : '/tile-' + i + '-' + j);
      trim(owner, x, 0, z, tw - 0.006, 0.015, td - 0.006, (i + j) % 2 ? 0x925834 : 0x9b603b, 'plank', { trim: true });
    }
  for (const side of [-1, 1]) {
    const lintel = id + '/side-0-' + side + '-lintel';
    trim(lintel, side * 3.697, 2.493, 0, 0.153, 0.148, 2.132, ash);
    if (home.work === guide) {
      // A rolled travelling shade remains entirely above the escape sash.
      trim(lintel, side * 3.604, 2.647, 0, 0.169, 1.911, 0.169, 0xb48454, 'bolt', { geometry: drum, pitch: PI / 2, detail: 2 });
      for (const edge of [-1, 1]) trim(lintel, side * 3.596, 2.657, 0.721 * edge, 0.202, 0.211, 0.081, walnut, 'wood', near);
    }
    for (const end of [-1, 1]) {
      const frame = wall(kit, side, end);
      frame(-side * end * 1.827, 1.685, 0.026, 0.149, 1.572, 0.154, ash);
      const parent = id + (end === 1 ? '/ceiling-' : '/ceiling-back-') + side;
      trim(parent, side * (halfW - 0.793), 3.26, end * 2.49, 0.198, 0.211, 4.914, walnut, 'wood', near);
      trim(parent, side * 3.361, 2.923, end * 2.51, 1.069, 0.146, 0.158, 0x8f532f, 'wood', {
        roll: -side * 0.78,
        detail: 2,
      });
      // Narrow, tied woollen drapes are pulled entirely clear of the opening.
      const u = -side * end;
      windowCloth(frame, u, home);
    }
  }
}

// Each resident hangs a small guild mark just inside the garden exit.
// Both jambs finish outside the 2.4 m opening. Emblems go with the header.
function gardenDoor(kit, home) {
  const { id, trim } = kit,
    end = id + '/ground-back',
    owner = end + '-header';
  for (const k of [-1, 1]) {
    const support = end + (k === 1 ? '-e-inner' : '-w-inner');
    trim(support, k * 1.299, 1.304, -4.703, 0.171, 2.608, 0.14, ash, 'wood', near);
    trim(support, k * 1.301, 2.411, -4.683, 0.193, 0.181, 0.165, walnut, 'wood', near);
  }
  trim(owner, 0, 2.694, -4.688, 2.398, 0.138, 0.163, ash, 'wood', near);
  trim(owner, 0, 2.953, -4.677, 1.413, 0.495, 0.135, home.field, 'panel', near);
  for (const x of [-0.615, 0.615])
    trim(owner, x, 2.963, -4.604, 0.089, 0.089, 0.045, bronze, 'metal', { roll: PI / 4, detail: 2 });
  const mark = (x, y, w, h, col, opt = {}) => trim(owner, x, 2.946 + y, -4.597, w, h, 0.043, col, 'metal', { ...near, ...opt });
  if (home.work === guide) {
    mark(-0.119, -0.017, 0.471, 0.38, cream, { geometry: cap });
    mark(0.173, -0.055, 0.358, 0.311, gold, { geometry: cap });
  } else if (home.work === chimeMaker) {
    for (let j = -1; j <= 1; j++) mark(j * 0.184, 0.019 + j * 0.041, 0.108, 0.298 - j * 0.079, j ? gold : cream);
  } else {
    mark(0, 0, 0.059, 0.345, gold);
    for (const k of [-1, 1]) {
      mark(k * 0.145, -0.028, 0.099, 0.267, 0xa9bb58, { roll: -k * 0.97 });
      mark(k * 0.079, 0.108, 0.101, 0.177, 0xf0b8e7, { roll: -k * 0.57 });
    }
  }
}

function bedstead(kit, home) {
  const { id, trim, stairSide: k, halfW, halfD } = kit;
  const bed = id + '/bed',
    bx = k * (halfW - 1.06),
    bz = -halfD + 1.64;
  // Woven from a wider length of wool than the town coverlets.
  bedCoverlet((u, y, v, ...args) => trim(bed, bx + u, y, bz + v, ...args), home.dye, cream, true);

  const back = wall(kit, k, -1);
  // The small sealed, blue-glass window already has a pane on the outside.
  back(0, 1.693, 0.026, 1.123, 1.34, 0.082, walnut);
  back(0, 1.693, 0.071, 0.929, 1.163, 0.027, 0x7394aa, 'leaded');
  back(0, 1.01, 0.082, 1.37, 0.098, 0.229, ash, 'wood', near);
  back(0, 2.398, 0.067, 1.32, 0.129, 0.169, ash, 'wood', near);
  // One bedside reading lantern on a short bracket, all on the same wall.
  const u = 1.011 * k;
  back(u, 2.292, 0.168, 0.094, 0.082, 0.383, walnut);
  back(u, 2.152, 0.314, 0.029, 0.246, 0.029, iron, 'metal');
  back(u, 1.886, 0.314, 0.276, 0.351, 0.276, home.flame, 'paperlamp', { geometry: drum, light: true });
  for (const sign of [-1, 1]) back(u, 1.886 + sign * 0.179, 0.314, 0.289, 0.049, 0.289, 0x553526, 'metal', round);
}

function stove(kit, home) {
  const { stairSide: k, trim, id } = kit;
  const parent = id + '/hearth',
    x = -k * 3.02,
    z = -3.26;
  // A brick recess behind the existing embers, driven by the shared hearth
  // shader and lamp. The hearth's front flank carries the workshop's tools.
  trim(parent, x + k * 0.681, 0.918, z, 0.037, 1.146, 1.164, 0x65342b, 'firebox');
  trim(parent, x, 1.924, z + 0.942, 1.337, 0.134, 0.151, walnut);
  trim(parent, x, 0.161, z + 0.925, 1.323, 0.305, 0.106, 0x957f65, 'stone', near);
  const face = (u, v, p, w, h, d, c, m = 'wood', extra = {}) => trim(parent, x + u, v, z + 0.93 + p, w, h, d, c, m, extra);
  face(0, 1.291, 0.028, 1.003, 1.076, 0.069, home.field, 'panel');
  face(0, 2.486, -0.454, 0.421, 0.417, 0.065, home.field, 'metal', { roll: PI / 4, detail: 2 });
  face(0, 2.486, -0.414, 0.247, 0.247, 0.061, gold, 'metal', { roll: PI / 4, detail: 2 });
  return face;
}

function table(kit, home) {
  const { trim, id, stairSide: k } = kit;
  const owner = id + '/table',
    bx = -k * 2.452;
  const put = (u, y, z, w, h, d, c, m = 'wood', opts = {}) => trim(owner, bx + k * u, 0.85 + y, 1.45 + z, w, h, d, c, m, opts);
  put(
    0,
    0.004,
    0,
    0.534,
    0.016,
    1.74,
    home.field,
    home.work === guide ? 'windrose' : home.work === herbalist ? 'blossom' : 'kilim',
  );
  // Pewter cups, a cork stopper and wax label complete the shared meal.
  for (const z of [-0.41, 0.41]) {
    put(0, 0.19, z, 0.172, 0.014, 0.172, 0x693f22, 'plain', round);
    put(-0.126, 0.109, z, 0.108, 0.092, 0.06, bronze, 'metal', close);
  }
  put(0, 0.547, 0, 0.096, 0.079, 0.096, ash, 'wood', round);
  // Different sleeves over the same stock bottle. Only the herbalist
  // leaves it unwrapped so the contents are visible.
  if (home.work !== herbalist) {
    put(
      0,
      0.182,
      0,
      0.221,
      0.316,
      0.221,
      home.work === guide ? 0x87563b : bronze,
      home.work === guide ? 'weave' : 'metal',
      cylinder,
    );
    put(0, 0.313, 0, 0.226, 0.041, 0.226, home.work === guide ? walnut : iron, 'metal', round);
    put(0, 0.417, 0, 0.118, 0.148, 0.118, home.work === guide ? gold : bronze, 'metal', round);
  }
  if (home.work === herbalist) put(0.109, 0.164, 0, 0.023, 0.135, 0.124, cream, 'cloth', near);
  put(0, -0.266, -0.013, 1.118, 0.124, 0.079, walnut, 'wood', near);
  return put;
}

// The spring herbalist keeps a row of distilled oils in corked glass,
// and ties bundles above the stove to dry without losing their colour.
function herbalist({ kit, face, work, spare, put, turf }) {
  const { bracken, grass } = turf();
  function bundle(place, u, y, p, k) {
    place(u, y - 0.162 * k, p, 0.038, 0.339 * k, 0.039, 0x7f8e3e, 'grass');
    place(u, y - 0.316 * k, p, 0.159 * k, 0.422 * k, 0.127 * k, 0x758635, 'grass', { geometry: cap });
    place(u, y - 0.108 * k, p, 0.099, 0.083, 0.091, cream, 'cloth');
    place(u, y - 0.376 * k, p, 0.463 * k, 0.642 * k, 0.449 * k, 0x88a351, 'bouquet', {
      geometry: bracken,
      detail: 2,
      roll: PI + u * 0.19,
    });
    for (const side of [-1, 0, 1])
      place(
        u + side * 0.067 * k,
        y - (side ? 0.531 : 0.587) * k,
        p + 0.034,
        (side ? 0.058 : 0.092) * k,
        0.164 * k,
        (side ? 0.068 : 0.089) * k,
        side === 0 ? 0xd89ce8 : 0x956bb2,
        'cloth',
        {
          geometry: drum,
          roll: side * 0.232,
          detail: side === 0 ? 1 : 3,
        },
      );
  }
  for (let i = -1; i <= 1; i++) bundle(face, i * 0.324, 1.91, 0.093, i === 0 ? 1.3 : 0.957);
  const dry = suspendedRack(kit);
  for (let i = -1; i <= 1; i++) bundle(dry, i * 0.427, 2.852, 0.015, [0.961, 1.256, 1.091][i + 1]);
  // Shelves and bottles all sit on the panel behind the table.
  work(0, 1.743, 0.034, 2.24, 1.503, 0.097, 0x28433a, 'panel');
  for (const u of [-1.076, 1.076]) {
    work(u, 1.74, 0.109, 0.103, 1.566, 0.225, walnut);
    work(u, 0.951, 0.102, 0.108, 0.335, 0.211, 0x93623d, 'wood', { ...near, pitch: 0.45 });
  }
  for (const y of [1.102, 1.728, 2.392]) work(0, y, 0.131, 2.377, 0.083, 0.294, ash);
  for (let i = 0; i < 6; i++) {
    const u = -0.835 + i * 0.332,
      h = [0.286, 0.351, 0.239][i % 3];
    const pigment = [0x57839d, 0x9e7741, 0x429580, 0x8d5689][i % 4];
    work(u, 1.141 + h / 2, 0.163, 0.213, h, 0.21, pigment, 'glass', cylinder);
    work(u, 1.183 + h, 0.163, 0.104, 0.121, 0.106, pigment, 'glass', cylinder);
    work(u, 1.253 + h, 0.163, 0.092, 0.057, 0.095, ash, 'wood', near);
    work(u, 1.27, 0.267, 0.125, 0.103, 0.019, cream, 'cloth', near);
  }
  for (let j = -1; j < 2; j++) {
    const u = -0.576 + j * 0.333;
    work(u, 1.912, 0.156, 0.23, 0.303, 0.228, j === 0 ? 0x5c9284 : 0xa55437, 'clay', round);
    work(u, 2.104, 0.171, 0.184, 0.314, 0.184, 0xe693bf, 'bouquet', { geometry: grass, detail: 2 });
  }
  work(0.595, 1.993, 0.153, 0.656, 0.455, 0.198, gold, 'tomes');
  // A pressed fern under glass, and a second set for the next batch.
  spare(0.26, 1.754, 0.041, 1.177, 1.367, 0.1, walnut, 'wood', near);
  spare(0.26, 1.754, 0.092, 1.041, 1.231, 0.046, 0xe2bb75, 'cloth', near);
  for (let i = -1; i <= 1; i++)
    spare(0.26 + i * 0.214, 1.733, 0.135, 0.669, 1.001, 0.153, 0x689327, 'bouquet', {
      geometry: bracken,
      roll: -i * 0.381,
      detail: 2,
    });
  spare(-1.02, 2.421, 0.112, 0.812, 0.073, 0.232, ash);
  bundle(spare, -1.18, 2.395, 0.132, 1.43);
  bundle(spare, -0.836, 2.395, 0.127, 1.193);
  // A small mortar with a slanted pestle.
  put(-0.387, 0.09, 0.259, 0.316, 0.181, 0.309, 0xc9baa3, 'stone', cylinder);
  put(-0.387, 0.174, 0.259, 0.273, 0.024, 0.274, 0x627533, 'grass', round);
  put(-0.387, 0.253, 0.316, 0.067, 0.334, 0.067, ash, 'wood', { ...round, pitch: 0.553 });
}

// The chime maker has just cut a fresh scale for the hanging set at the
// bridge. A pair of mallets and the joiner's chisels hang on pegs.
function chimeMaker({ face, work, spare, put, home }) {
  function chimes(place, n, y, spacing, k, depth) {
    for (let j = 0; j < n; j++) {
      const u = (j - (n - 1) * 0.5) * spacing;
      const h = k * (1.13 - (0.65 * j) / (n - 1));
      const t = y - 0.17 * k;
      place(u, y - 0.09 * k, depth, 0.021, 0.2 * k, 0.019, walnut, 'metal');
      place(u, t - h / 2, depth, 0.113 * k, h, 0.113 * k, j % 2 ? 0xd79644 : 0xedbf60, 'metal', cylinder);
      place(u, t - h + 0.057 * k, depth, 0.125 * k, 0.042 * k, 0.125 * k, bronze, 'metal', round);
      place(u, t - 0.064 * k, depth, 0.125 * k, 0.032 * k, 0.125 * k, bronze, 'metal', { geometry: drum, detail: 3 });
    }
  }
  gong(face, home);
  work(0, 1.73, 0.017, 2.383, 1.771, 0.101, home.field, 'panel');
  work(0, 2.59, 0.134, 2.478, 0.129, 0.293, ash);
  chimes(work, 8, 2.567, 0.284, 1.136, 0.191);
  for (const k of [-1, 1]) {
    work(k * 1.177, 1.756, 0.093, 0.11, 1.86, 0.169, walnut);
    work(k * 1.155, 2.591, 0.284, 0.09, 0.089, 0.026, gold, 'metal', { ...near, roll: PI / 4 });
  }
  work(0, 0.889, 0.122, 2.48, 0.092, 0.279, ash, 'wood', near);
  for (let i = 0; i < 3; i++) {
    const u = 0.339 + i * 0.275;
    work(u, 1.022, 0.16, 0.214, 0.167, 0.216, bronze, 'metal', round);
    work(u, 1.132, 0.16, 0.248, 0.11, 0.244, gold, 'metal', { ...near, geometry: cap });
  }

  spare(0, 1.776, 0.018, 2.339, 1.477, 0.092, 0x72442d, 'panel');
  spare(0, 2.419, 0.078, 2.438, 0.169, 0.12, ash);
  for (const side of [-1, 1]) {
    const roll = side * 0.424;
    spare(side * 0.221, 1.952, 0.133, 0.067, 0.983, 0.068, ash, 'wood', { roll });
    spare(side * 0.417, 1.534, 0.144, 0.355, 0.176, 0.173, side > 0 ? iron : bronze, 'metal', { roll });
    spare(side * 0.926, 1.976, 0.141, 0.063, 0.846, 0.08, 0xb07244, 'wood', near);
    spare(side * 0.926, 2.383, 0.166, 0.104, 0.121, 0.133, iron, 'metal', near);
  }
  put(-0.395, 0.081, 0.185, 0.187, 0.175, 0.353, 0x714129, 'wood');
  put(-0.395, 0.192, 0.171, 0.214, 0.148, 0.297, iron, 'metal');
  put(-0.395, 0.139, 0.445, 0.129, 0.143, 0.288, iron, 'metal', { geometry: cap, pitch: PI / 2, detail: 2 });
  put(0.248, 0.048, 0.393, 0.092, 0.084, 0.521, ash, 'wood', near);
  put(0.248, 0.083, 0.619, 0.38, 0.144, 0.122, bronze, 'metal', near);
}

// The woodland guide has marked a route beside a painted view of the
// stream outside. The brass markers and paper share the board's owner.
function guide({ face, work, spare, put, home }) {
  framedView(work, 'stream', 1.826, 2.385, walnut);
  work(-0.841, 1.392, 0.105, 0.434, 0.571, 0.029, cream, 'vellum', { roll: 0.13, detail: 2 });
  work(-0.866, 1.611, 0.123, 0.068, 0.068, 0.043, bronze, 'metal', { roll: PI / 4, detail: 2 });
  work(0.739, 1.131, 0.124, 0.081, 0.845, 0.089, 0xe1b87f, 'cloth', { geometry: drum, roll: PI / 2 });
  for (const side of [-1, 1]) work(0.739 + side * 0.337, 1.131, 0.124, 0.069, 0.117, 0.107, walnut, 'wood', near);
  // A walking stick, tied map cases and the guide's patched satchel.
  spare(0, 2.421, 0.093, 2.652, 0.135, 0.204, ash);
  spare(-0.965, 1.61, 0.145, 0.077, 1.697, 0.079, ash, 'wood', { ...cylinder, roll: 0.14 });
  spare(-1.061, 2.396, 0.146, 0.211, 0.142, 0.143, bronze, 'metal', round);
  for (const side of [-1, 1]) {
    spare(side * 0.185, 2.13, 0.128, 0.056, 0.762, 0.094, 0x884226, 'wood', { roll: side * 0.58 });
    const u = 0.793 + 0.229 * side;
    spare(u, 1.93, 0.143, 0.182, 1.069, 0.181, cream, 'cloth', cylinder);
    spare(u, 1.966, 0.153, 0.191, 0.101, 0.191, home.field, 'cloth', round);
  }
  spare(0, 1.524, 0.14, 0.878, 0.647, 0.213, 0x8f482f, 'cloth');
  spare(0, 1.759, 0.238, 0.887, 0.329, 0.109, 0xc38244, 'cloth');
  for (const side of [-1, 1]) {
    spare(side * 0.27, 1.588, 0.289, 0.107, 0.526, 0.061, walnut, 'wood', near);
    spare(side * 0.27, 1.553, 0.337, 0.141, 0.106, 0.046, gold, 'metal', near);
  }
  // Dried field notes and a travelling telescope.
  face(0, 1.344, 0.094, 0.766, 0.896, 0.068, cream, 'vellum');
  face(0, 1.858, 0.118, 0.887, 0.083, 0.067, ash);
  for (const k of [-1, 1]) face(k * 0.273, 1.791, 0.13, 0.076, 0.076, 0.064, bronze, 'metal', { roll: PI / 4 });
  put(0.337, 0.022, 0.302, 0.471, 0.036, 0.654, cream, 'vellum', { yaw: 0.119 });
  put(-0.391, 0.069, 0.144, 0.145, 0.936, 0.145, bronze, 'metal', { geometry: drum, pitch: PI / 2 });
  for (const z of [-0.255, 0.534]) put(-0.391, 0.083, z, 0.174, 0.163, 0.174, gold, 'metal', { ...round, pitch: PI / 2 });
}

export function cabinRoom(kit, turf) {
  const home = homes[kit.id];
  if (!home) return;
  doorstep(kit, home, turf);
  joinery(kit, home);
  bedstead(kit, home);
  gardenDoor(kit, home);
  const face = stove(kit, home),
    put = table(kit, home);
  home.work({ kit, face, put, home, turf, work: wall(kit, -kit.stairSide, 1), spare: wall(kit, kit.stairSide, 1) });
}
