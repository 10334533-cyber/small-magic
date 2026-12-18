// The working side of a Saltwind shop is opposite its staircase. The open
// window separates two solid bays. Use each bay's own physical wall as the
// support, including for the stock shelf over the existing rear fixture.
import { framedView } from './architecture-art.js';
import { cap, drum, hoop, orb, wedge } from './buildings-kit.js';

const tar = 0x50302c, oak = 0x985939, brass = 0xe4a64e, linen = 0xffe5af;
const indigo = 0x254f6a, red = 0xc44733, jade = 0x347d78, hemp = 0xd3a461;
const bold = { detail: 1 }, disk = { geometry: drum, pitch: Math.PI / 2 };
const both = [-1, 1];

// Left to right on the wall, height above the floor, relief into the room.
// Rotate the whole display so that neither the art nor the tools are mirrored.
function bay(a, end) {
  const s = -a.stairSide;
  const panel = a.id + '/side-0-' + s + '-' + end;
  return (u, y, v, w, h, d, color, mat = 'wood', opt = {}) =>
    a.trim(panel, s * (a.halfW - a.wall - v), y, end * 2.75 + s * u, w, h, d, color, mat,
      { detail: 2, trim: true, ...opt, yaw: (opt.yaw ?? 0) - s * Math.PI / 2 });
}

function sconce(wall, u) {
  wall(u, 1.98, 0.029, 0.27, 0.57, 0.07, tar);
  wall(u, 1.98, 0.11, 0.28, 0.38, 0.23, 0xffb94c, 'lantern', { ...bold, light: true });
  for (const k of both) wall(u, 1.98 + k * 0.2, 0.119, 0.34, 0.061, 0.27, brass, 'metal');
  wall(u, 2.265, 0.115, 0.31, 0.144, 0.242, 0x774431, 'copper', { geometry: wedge });
}

function shelf(wall, u) {
  wall(u, 2.198, 0.245, 1.78, 0.092, 0.51, oak, 'plank');
  wall(u, 2.183, 0.497, 1.81, 0.114, 0.047, tar);
  for (const k of both) wall(u + k * 0.697, 2.068, 0.149, 0.085, 0.083, 0.363, tar, 'wood', { pitch: -0.57 });
}

// A loose end of the counter is left free by each of the original shop kits.
function counter(a) {
  const s = -a.stairSide, fish = a.trade === 'fish';
  const x = s * (fish ? 3.35 : 2.46), z = fish ? 3.58 : -0.035;
  return (u, h, v, w, t, d, color, mat, opt = {}) =>
    a.trim(a.id + '/counter', x + u, 1.108 + h, z + v, w, t, d, color, mat, { detail: 2, trim: true, ...opt });
}

// Visible from the street. The high fittings sit wholly on the inboard
// face of the lintel. Longer hangings use the pier between door and window.
function backDoor(a, shop) {
  const z = -a.halfD + a.wall;
  const header = (x, y, v, w, h, d, color, mat, opt) =>
    a.trim(a.id + '/ground-back-header', x, y, z + v, w, h, d, color, mat, { detail: 2, ...opt });
  const pier = (k, y, v, w, h, d, color, mat, opt) =>
    a.trim(a.id + '/ground-back-' + (k > 0 ? 'e' : 'w') + '-inner', k * 1.518, y, z + v, w, h, d, color, mat, { detail: 2, ...opt });
  const badge = { geometry: drum, roll: Math.PI / 2, yaw: Math.PI / 2 };
  if (shop === 'rigger') {
    header(0, 3.179, 0.037, 2.36, 0.076, 0.087, tar, 'wood');
    for (let i = 0; i < 5; i++)
      header((i - 2) * 0.448, 2.904, 0.051, 0.412, 0.492, 0.044, [indigo, linen, red, brass, jade][i], 'cloth',
        { geometry: wedge, roll: Math.PI });
  } else if (shop === 'shipwright') {
    // A pair of oars, crossed at the captain's mark.
    for (const k of both) {
      header(0, 2.969, 0.034 + k * 0.014, 1.935, 0.058, 0.054, oak, 'wood', { roll: k * 0.18 });
      header(k * 0.858, 3.125, 0.045, 0.443, 0.164, 0.096, red, 'wood', { roll: k * 0.18 });
    }
    header(0, 2.976, 0.086, 0.575, 0.109, 0.575, indigo, 'anchor', badge);
  } else if (shop === 'ropewalk' || shop === 'fishmonger') {
    const k = a.stairSide, rope = shop === 'ropewalk';
    pier(k, 2.157, 0.071, 0.096, 0.094, 0.152, brass, 'metal');
    for (let j = 0; j < 2; j++)
      pier(k, 1.729, 0.063 + j * 0.043, 0.446 - j * 0.06, 0.964 - j * 0.051, 0.087, rope ? hemp : jade, 'wood', { geometry: hoop });
    for (const j of both) pier(k, 1.729 + 0.368 * j, 0.081, 0.291, 0.118, 0.131, rope ? red : linen, 'cloth');
    if (!rope) {
      // The flag of the fish auction.
      header(0, 2.958, 0.035, 2.011, 0.466, 0.082, indigo, 'cloth');
      header(0, 2.958, 0.082, 0.587, 0.079, 0.587, jade, 'fish', badge);
    }
  } else {
    const spice = shop === 'spice';
    for (const k of both) {
      const color = spice ? 0x922d44 : jade;
      pier(k, 2.211, 0.043, 0.54, 0.081, 0.101, brass, 'metal');
      pier(k, 1.725, 0.034, 0.436, 0.925, 0.044, color, 'cloth');
      pier(k, 1.149, 0.034, 0.436, 0.229, 0.044, color, 'cloth', { geometry: wedge, roll: Math.PI });
      pier(k, 1.746, 0.072, 0.398, 0.059, 0.398, color, spice ? 'bottle' : 'emblem', badge);
    }
  }
}

// Counter fronts are small enough to lose the fittings together when a
// spell breaks the cabinet. Keep every pull flush with the existing lip.
function cabinet(a, shop) {
  const k = a.stairSide;
  const face = (u, y, v, w, h, d, color, mat, roll = 0) =>
    a.trim(a.id + '/counter', k * (v - 2.046), y, 0.88 - k * u, w, h, d, color, mat, { yaw: k * Math.PI / 2, roll, detail: 2 });
  if (shop === 'importer') {
    for (const j of [-1, 0, 1]) {
      face(j * 0.726, 0.553, 0.016, 0.659, 0.433, 0.041, 0x743531, 'wood');
      face(j * 0.726, 0.615, 0.054, 0.167, 0.066, 0.054, brass, 'metal');
    }
  } else if (shop === 'ropewalk' || shop === 'shipwright') {
    for (const j of both) {
      face(j * 0.915, 0.548, 0.012, 0.112, 0.663, 0.042, tar, 'metal');
      face(j * 0.915, 0.734, 0.035, 0.069, 0.069, 0.035, brass, 'metal');
    }
  } else if (shop === 'rigger' || shop === 'spice') {
    const u = shop === 'rigger' ? 0.397 : -0.293;
    face(u, 0.572, 0.017, 0.86, 0.617, 0.045, shop === 'rigger' ? indigo : 0x852d41, 'cloth');
    for (const j of both) face(u + j * 0.332, 0.572, 0.044, 0.051, 0.611, 0.018, brass, 'cloth');
    face(u, 0.566, 0.045, 0.261, 0.261, 0.018, linen, 'cloth', Math.PI / 4);
  }
}

function tackle(wall, rear, u, desk) {
  // A pair of sheaves, with the standing end belayed to a brass eye.
  wall(0, 2.71, 0.055, 2.69, 0.146, 0.123, tar, 'wood', bold);
  for (const k of both) {
    wall(k * 0.201, 1.91, 0.091, 0.054, 1.03, 0.054, hemp, 'weave', bold);
    wall(k * 0.863, 2.033, 0.048, 0.647, 1.22, 0.046, k < 0 ? red : indigo, 'cloth', bold);
    wall(k * 0.863, 1.277, 0.048, 0.647, 0.3, 0.046, k < 0 ? red : indigo, 'cloth', { geometry: wedge, roll: Math.PI });
    if (k < 0) {
      wall(-0.863, 2.091, 0.078, 0.37, 0.37, 0.028, linen, 'cloth', { roll: Math.PI / 4 });
      wall(-0.863, 2.091, 0.097, 0.186, 0.186, 0.019, red, 'cloth', { roll: Math.PI / 4 });
    } else {
      for (const j of both) wall(0.863, 2.102 + j * 0.196, 0.078, 0.622, 0.112, 0.019, brass, 'cloth', { roll: 0.552 });
    }
    wall(k * 0.863, 1.503, 0.079, 0.65, 0.05, 0.023, brass, 'cloth');
    wall(k * 1.212, 2.711, 0.125, 0.078, 0.039, 0.078, brass, 'metal', disk);
  }
  for (const y of [2.404, 1.399]) {
    wall(0, y, 0.095, 0.483, 0.139, 0.48, oak, 'wood', { ...disk, ...bold });
    wall(0, y, 0.167, 0.373, 0.034, 0.373, tar, 'metal', disk);
    wall(0, y, 0.189, 0.147, 0.049, 0.147, brass, 'metal', { ...disk, ...bold });
  }
  wall(0, 1.894, 0.093, 0.056, 0.72, 0.053, hemp, 'weave');
  wall(0, 1.107, 0.105, 0.249, 0.271, 0.079, brass, 'metal', { geometry: hoop });
  // Waxed sailcloth, folded and tied in two parcels.
  shelf(rear, u);
  for (const k of both) {
    const n = k > 0 ? 3 : 4;
    for (let j = 0; j < n; j++)
      rear(u + k * 0.405, 2.305 + j * 0.122, 0.262, 0.723 - 0.028 * j, 0.123, 0.41, j === 1 ? indigo : linen, 'cloth');
    rear(u + k * 0.405, 2.244 + n * 0.061, 0.262, 0.113, n * 0.122 + 0.012, 0.428, red, 'cloth');
  }
  desk(0, 0.012, 0, 0.581, 0.024, 0.407, linen, 'vellum', { yaw: -0.14 });
  desk(0.216, 0.084, 0.077, 0.125, 0.124, 0.125, indigo, 'glass', { geometry: drum });
}

function chart(wall, rear, u, desk) {
  // The importer's sea chart. Two chart rollers, islands, a marked passage
  // and the little rose in its top right corner.
  wall(0, 1.915, 0.035, 2.364, 1.527, 0.078, 0x4e9397, 'cloth', bold);
  for (const k of both) {
    wall(0, 1.915 + k * 0.76, 0.071, 2.519, 0.089, 0.111, tar, 'wood', { detail: k > 0 ? 1 : 2 });
    for (const j of both) wall(j * 1.224, 1.915 + k * 0.76, 0.073, 0.069, 0.101, 0.128, brass, 'metal');
  }
  for (const [x, y, w, h, roll] of [[-0.747, 2.251, 0.713, 0.387, 0.36], [-0.111, 1.637, 0.486, 0.211, -0.49], [0.737, 1.835, 0.623, 0.346, 0.32]]) {
    wall(x, y, 0.078, w, h, 0.058, 0xffce79, 'cloth', { geometry: orb, roll, ...bold });
    wall(x - 0.076, y + 0.057, 0.093, w * 0.68, h * 0.71, 0.058, 0x96ac56, 'cloth', { geometry: orb, roll, ...bold });
  }
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    wall(-0.65 + 1.31 * t, 2.21 - 0.38 * t - 0.313 * Math.sin(t * Math.PI), 0.101,
      0.084, 0.025, 0.067, red, 'cloth', { roll: -0.28 - 0.63 * Math.cos(t * Math.PI) });
  }
  wall(0.865, 2.374, 0.089, 0.319, 0.051, 0.319, indigo, 'emblem', { ...disk, ...bold });
  shelf(rear, u);
  for (let i = 0; i < 7; i++) {
    const y = i < 4 ? 2.424 : 2.734;
    rear(u + (i < 4 ? i - 1.5 : i - 5) * 0.369, y, 0.287, 0.362, 0.367, 0.362,
      [red, jade, brass, linen, indigo, 0x9f487b, 0x64849d][i], 'bolt', disk);
  }
  // Scales and suspended brass pans.
  desk(0, 0.041, 0, 0.304, 0.082, 0.254, tar, 'wood', { geometry: drum });
  desk(0, 0.316, 0, 0.043, 0.524, 0.043, brass, 'metal');
  desk(0, 0.511, 0, 0.69, 0.039, 0.047, brass, 'metal', { roll: 0.095 });
  for (const k of both) {
    for (const j of both) desk(k * 0.293, 0.385 + k * 0.028, j * 0.047, 0.018, 0.279, 0.018, tar, 'metal', { pitch: -j * 0.344 });
    desk(k * 0.293, 0.242 + k * 0.028, 0, 0.236, 0.053, 0.236, brass, 'metal', { geometry: drum });
  }
}

function windlass(wall, rear, u, desk) {
  const x = -0.514, y = 1.85;
  wall(x, y, 0.023, 0.234, 1.82, 0.061, tar, 'wood', bold);
  wall(x, y, 0.094, 1.511, 1.511, 0.099, oak, 'wood', { geometry: hoop, ...bold });
  wall(x, y, 0.091, 1.332, 1.332, 0.088, hemp, 'weave', { geometry: hoop });
  for (let i = 0; i < 4; i++) {
    const roll = i * Math.PI / 4;
    wall(x, y, 0.101, 1.661, 0.077, 0.084, oak, 'wood', { roll, ...bold });
    for (const k of both)
      wall(x + k * 0.784 * Math.cos(roll), y + k * 0.784 * Math.sin(roll), 0.099, 0.065, 0.084, 0.09, brass, 'metal', { roll });
  }
  wall(x, y, 0.139, 0.269, 0.123, 0.269, brass, 'metal', { ...disk, ...bold });
  wall(x, y, 0.199, 0.138, 0.046, 0.138, indigo, 'metal', disk);
  wall(0.911, 2.61, 0.043, 1.081, 0.119, 0.093, tar, 'wood', bold);
  for (const k of both) {
    const px = 0.921 + k * 0.266;
    wall(px, 2.605, 0.114, 0.079, 0.079, 0.219, brass, 'metal');
    for (let i = 0; i < 3; i++)
      wall(px, 1.926, 0.086 + i * 0.039, 0.429 - i * 0.063, 1.393 - i * 0.035, 0.062, i === 1 ? linen : hemp,
        'wood', { geometry: hoop, detail: k > 0 && !i ? 1 : 2 });
    wall(px, 2.279, 0.116, 0.434, 0.109, 0.193, k > 0 ? jade : red, 'cloth');
  }
  shelf(rear, u);
  for (let i = 0; i < 4; i++) {
    const px = u + (i - 1.5) * 0.412;
    rear(px, 2.514, 0.259, 0.315, 0.48, 0.315, [hemp, jade, 0xbf6644, linen][i], 'weave', { geometry: drum });
    for (const k of both) rear(px, 2.514 + k * 0.241, 0.259, 0.366, 0.059, 0.366, oak, 'wood', { geometry: drum });
  }
  desk(0, 0.025, 0, 0.54, 0.052, 0.331, indigo, 'cloth');
  for (const k of both) desk(0.038, 0.082, k * 0.069, 0.44, 0.057, 0.062, k === 1 ? brass : linen, 'wood', { yaw: k * 0.143 });
}

function apothecary(wall, rear, u, desk) {
  // The side display holds sealed vials, well behind the open sample bowls.
  wall(-0.35, 1.963, 0.024, 2.024, 1.456, 0.064, 0x672b30, 'panel', bold);
  for (let row = 0; row < 2; row++) {
    const y = 1.334 + row * 0.651;
    wall(-0.35, y, 0.108, 2.104, 0.091, 0.226, oak, 'wood', bold);
    for (let j = 0; j < 5; j++) {
      const x = -1.095 + 0.373 * j, h = 0.287 + ((row + j) % 3) * 0.064;
      const pigment = [0xf09e25, jade, 0xb24830, 0x9a5398, 0x80a558][(j + row * 2) % 5];
      wall(x, y + 0.044 + h / 2, 0.137, 0.23, h, 0.173, pigment, 'glass', { geometry: drum, detail: j % 2 ? 2 : 1 });
      wall(x, y + h + 0.071, 0.137, 0.187, 0.063, 0.157, brass, 'metal', { geometry: drum });
      if (j % 2 === row) wall(x, y + 0.18, 0.219, 0.126, 0.078, 0.016, linen, 'cloth');
    }
  }
  wall(1.065, 2.603, 0.065, 0.694, 0.102, 0.132, tar);
  for (const k of both) {
    const x = 1.062 + k * 0.159;
    wall(x, 2.171, 0.084, 0.037, 0.868, 0.036, hemp);
    for (let i = 0; i < 4; i++)
      wall(x + (i % 2 ? -0.046 : 0.046), 2.316 - i * 0.206, 0.128, 0.164, 0.338, 0.137, k < 0 ? red : 0xf58724,
        'cloth', { geometry: cap, roll: Math.PI + (i % 2 ? -0.38 : 0.38) });
  }
  shelf(rear, u);
  for (const k of [-1, 0, 1]) {
    rear(u + k * 0.525, 2.467, 0.278, 0.451, 0.453, 0.409, k ? jade : indigo, 'panel');
    rear(u + k * 0.525, 2.465, 0.279, 0.103, 0.464, 0.419, brass, 'metal');
  }
  desk(0, 0.089, 0, 0.336, 0.18, 0.322, linen, 'clay', { geometry: drum });
  desk(0.062, 0.246, 0, 0.071, 0.329, 0.071, oak, 'wood', { roll: -0.431, geometry: drum });
}

function catchOfDay(wall, rear, u, desk) {
  // Painted trophy above the stall. Both forked tail fins meet the body.
  wall(0, 1.947, 0.033, 2.589, 1.283, 0.078, indigo, 'panel', bold);
  for (const k of both) {
    wall(0, 1.947 + k * 0.603, 0.077, 2.512, 0.045, 0.031, brass, 'metal');
    wall(-0.782, 1.9 + k * 0.148, 0.117, 0.599, 0.32, 0.081, 0x5ab7ba, 'metal',
      { geometry: wedge, roll: -Math.PI / 2 - k * 0.62, ...bold });
  }
  wall(0.144, 1.914, 0.115, 1.667, 0.695, 0.174, 0x61b5bc, 'metal', { geometry: orb, ...bold });
  wall(0.159, 1.792, 0.128, 1.439, 0.442, 0.162, linen, 'metal', { geometry: orb, ...bold });
  wall(-0.06, 2.278, 0.107, 0.65, 0.309, 0.069, red, 'cloth', { geometry: wedge, roll: 0.24, ...bold });
  wall(0.27, 1.812, 0.217, 0.375, 0.212, 0.043, 0xd98437, 'metal', { geometry: wedge, roll: -0.59 });
  wall(0.671, 2.011, 0.188, 0.155, 0.041, 0.155, linen, 'plain', { ...disk, ...bold });
  wall(0.689, 2.018, 0.21, 0.087, 0.024, 0.087, tar, 'plain', { ...disk, ...bold });
  for (const j of [-2, -1, 0, 1]) wall(-0.103 + j * 0.183, 2.131, 0.171, 0.065, 0.222, 0.031, indigo, 'cloth', { roll: -0.25 });
  for (const k of both) for (let j = 0; j < 2; j++)
    wall(0.895 * k, 1.481 + j * 0.049, 0.081, 0.402 - j * 0.093, 0.018, 0.013, 0x829ea7, 'cloth');
  // Salted fish hang by their tails high above the brine casks.
  rear(u, 2.913, 0.094, 1.928, 0.119, 0.201, tar);
  for (let i = 0; i < 5; i++) {
    const x = u + (i - 2) * 0.359;
    rear(x, 2.818, 0.117, 0.035, 0.195, 0.04, hemp);
    rear(x, 2.682, 0.118, 0.207, 0.173, 0.061, 0x427184, 'metal', { geometry: wedge, roll: Math.PI });
    rear(x, 2.356, 0.118, 0.223, 0.532, 0.173, i % 2 ? 0x9baec7 : 0x6f9fb2, 'metal', { geometry: orb });
    rear(x + 0.029, 2.208, 0.193, 0.043, 0.024, 0.043, tar, 'plain', disk);
  }
  desk(0, 0.14, 0, 0.214, 0.281, 0.216, jade, 'clay', { geometry: drum });
  desk(0, 0.291, 0, 0.188, 0.087, 0.188, linen, 'cloth', { geometry: cap });
  desk(1.429, 0.146, 0.025, 0.191, 0.298, 0.207, 0xffbf56, 'lantern', { ...bold, light: true });
  desk(1.429, 0.309, 0.025, 0.221, 0.061, 0.236, tar, 'metal');
}

function shipyard(wall, rear, u, desk) {
  // The shipwright's commission.
  framedView(wall, 'vessel', 1.925, 2.483, 0x633225);
  // A graduated set of iron chisels and a mallet on the tool rail.
  rear(u, 2.427, 0.057, 1.845, 0.124, 0.132, tar);
  for (let j = 0; j < 4; j++) {
    const x = u + j * 0.229 - 0.718;
    rear(x, 2.279, 0.127, 0.067 + j * 0.027, 0.396, 0.041, 0x889399, 'metal');
    rear(x, 2.628, 0.129, 0.107, 0.337, 0.113, oak, 'wood', { geometry: drum });
    rear(x, 2.487, 0.129, 0.126, 0.052, 0.128, brass, 'metal', { geometry: drum });
  }
  rear(u + 0.504, 2.368, 0.135, 0.089, 0.622, 0.096, oak);
  rear(u + 0.504, 2.683, 0.135, 0.417, 0.181, 0.182, 0x704031);
  desk(0, 0.007, 0, 0.667, 0.014, 0.375, linen, 'vellum', { yaw: 0.052 });
  desk(-0.157, 0.036, 0, 0.056, 0.041, 0.353, brass, 'metal', { yaw: 0.305 });
  desk(0.024, 0.033, 0.1, 0.421, 0.036, 0.054, brass, 'metal', { yaw: 0.305 });
}

const trades = { rigger: tackle, importer: chart, ropewalk: windlass, spice: apothecary, fishmonger: catchOfDay, shipwright: shipyard };

export function dressPort(a) {
  const shop = a.id.split('/')[1], draw = trades[shop];
  if (!draw || !a.id.startsWith('saltwind/')) return;
  const rear = bay(a, -1);
  sconce(rear, -a.stairSide * 1.146);
  draw(bay(a, 1), rear, a.stairSide * 0.51, counter(a));
  backDoor(a, shop);
  cabinet(a, shop);
}
