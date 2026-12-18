// Lantern Row's stalls are seen obliquely through the arches. Their
// closed side panels opposite the stairs carry the oven and sample rail.
// Keep stock behind the window jambs or on the existing displays.
import { drum, hoop, wedge } from './buildings-kit.js';
import { loaf, twist, clothPanel } from './architecture-lane-craft.js';
import { bouquet, pot, trailIvy } from './architecture-ivy.js';

const oak = '#724631',
  brass = '#bc8140',
  iron = '#44322c',
  pearl = '#f9dfa5';
const sides = [-1, 1];
const accent = { detail: 2 },
  fine = { detail: 3 };

export function dressLanternRow(a) {
  if (a.id === 'bellbridge/baker') bakery(a);
  else if (a.id === 'bellbridge/weaver') weaver(a);
  else if (a.id === 'bellbridge/tallow') return marketDisplay(a);
  else return;
  shopGarden(a);
  awning(a);
  guildBoard(a);
  marketDisplay(a);
}

function bakery(a) {
  const { id, trim, halfW, halfD, wall, paint } = a;
  const owner = id + '/side-0-1-1';
  const face = halfW - wall,
    z = halfD - 2.59,
    y = 1.765;
  // This inset baking chamber uses only the closed portion of the wall,
  // between the side opening and the sales counter. The hearth under the
  // rear flue is a separate physical prop.
  trim(owner, face - 0.021, 1.24, z, 0.079, 2.49, 1.762, '#9a5133', 'brick');
  trim(owner, face - 0.021, 2.921, z, 0.077, 0.917, 1.145, '#b47449', 'brick');
  trim(owner, face - 0.042, 2.478, z, 0.131, 0.143, 1.794, paint.trim, 'stone');
  trim(owner, face - 0.074, y, z, 0.037, 1.145, 1.208, '#965339', 'firebox', { light: true });
  trim(owner, face - 0.073, y - 0.626, z, 0.209, 0.151, 1.535, '#d69863', 'stone');
  for (const k of sides) {
    trim(owner, face - 0.074, y - 0.275, z + k * 0.623, 0.156, 0.576, 0.172, '#deab76', 'stone');
    trim(owner, face - 0.079, y - 0.006, z + k * 0.623, 0.189, 0.075, 0.241, paint.trim, 'stone', accent);
  }
  // Individual arch stones sit just proud of the flame opening.
  for (let i = 0; i < 7; i++) {
    const a = (i * Math.PI) / 7,
      b = ((i + 1) * Math.PI) / 7;
    const u = 0.643 * Math.cos(a),
      v = 0.643 * Math.cos(b);
    const low = 0.607 * Math.sin(a),
      high = 0.607 * Math.sin(b);
    trim(
      owner,
      face - 0.079,
      y + (low + high) / 2,
      z + (u + v) / 2,
      0.173,
      i === 3 ? 0.208 : 0.176,
      Math.hypot(high - low, v - u) + 0.011,
      i === 3 ? '#f6d39c' : i % 2 ? '#bf8051' : '#e3b37f',
      'stone',
      { pitch: -Math.atan2(high - low, v - u) }
    );
  }
  // Short drying shelves alongside the oven stay within the outer pier.
  const rack = halfD - 1.034;
  for (const k of sides) trim(owner, face - 0.057, 1.801, rack + 0.574 * k, 0.115, 1.467, 0.086, oak, 'wood', accent);
  for (let j = 0; j < 3; j++) {
    const h = 1.29 + j * 0.398,
      detail = j === 1 ? 2 : 1;
    trim(owner, face - 0.103, h, rack, 0.234, 0.088, 1.223, paint.floor, 'wood', { detail });
    for (const k of [-1, 0, 1]) {
      trim(owner, face - 0.129, h + 0.144, rack + k * 0.342, 0.325, 0.206, 0.221, (k + j) % 2 ? '#de8b2c' : '#f4a038', 'baked', {
        geometry: loaf,
        yaw: -Math.PI / 2 + (k - j + 1) * 0.044,
        pitch: 0.29,
        detail: k === 0 ? 3 : detail,
      });
    }
  }
  // A small oil light on the high end of the rack keeps the shelves warm
  // even when the sun falls on the other side of the street.
  const hook = face - 0.498;
  trim(owner, face - 0.237, 2.913, rack, 0.576, 0.071, 0.075, oak);
  trim(owner, hook, 2.777, rack, 0.039, 0.286, 0.041, iron, 'metal');
  trim(owner, hook, 2.626, rack, 0.184, 0.245, 0.184, '#ffad44', 'lantern', { light: true });
  for (const k of sides) trim(owner, hook, 2.626 + k * 0.126, rack, 0.221, 0.047, 0.217, iron, 'metal', accent);
  // A carved bread board and frame on the inner end of the counter,
  // visible from the passage as well as from the room.
  const counter = id + '/counter',
    cx = halfW - 2.22,
    cz = halfD - 1.421;
  trim(counter, cx - 0.043, 0.535, cz, 0.063, 0.528, 0.643, '#9a6039', 'wood', accent);
  // Bars at the edge of the board stop the round loaves rolling off.
  const center = cx + 0.87;
  for (const k of sides) {
    trim(counter, center, 1.159, cz + k * 0.339, 1.487, 0.129, 0.062, paint.floor, 'wood', accent);
    trim(counter, center + k * 0.712, 1.159, cz, 0.062, 0.128, 0.644, paint.floor, 'wood', accent);
  }
  trim(counter, center + 0.413, 1.234, cz - 0.203, 0.482, 0.281, 0.337, '#c77f3d', 'weave', { geometry: pot });
  for (const j of sides) trim(counter, cx - 0.085, 0.528, cz + j * 0.256, 0.057, 0.597, 0.069, brass, 'metal', fine);
}

function weaver(a) {
  const { id, trim, halfW, halfD, wall, paint } = a;
  const owner = id + '/side-0--1-1';
  const face = -halfW + wall,
    z = halfD - 2.423;
  // Three sample lengths hang from a single rod, clear of the side window.
  trim(owner, face + 0.118, 2.69, z, 0.099, 0.099, 2.263, brass, 'metal');
  for (const k of sides) {
    trim(owner, face + 0.073, 2.667, z + k * 0.985, 0.225, 0.152, 0.134, oak);
    trim(owner, face + 0.118, 2.69, z + k * 1.108, 0.162, 0.149, 0.107, brass, 'metal', fine);
  }
  for (let i = 0; i < 3; i++) {
    const h = [1.51, 1.774, 1.344][i],
      pz = z + (i - 1) * 0.612;
    trim(owner, face + 0.105, 2.658 - h / 2, pz, 0.059, h, 0.556, ['#8c304a', '#604b90', '#1e7377'][i], 'rug');
    trim(owner, face + 0.112, 2.702 - h, pz, 0.089, 0.064, 0.574, pearl, 'cloth', accent);
  }
  trim(owner, face + 0.095, 0.841, z, 0.241, 0.092, 1.999, paint.floor);
  for (const k of sides)
    trim(owner, face + 0.054, 0.681, z + k * 0.731, 0.126, 0.252, 0.103, oak, 'wood', { roll: 0.521, detail: 2 });
  // Folded linen on the far end of the shelf.
  for (let i = 0; i < 3; i++)
    trim(owner, face + 0.119, 0.934 + i * 0.102, z + 0.689, 0.179, 0.096, 0.462, ['#6e437e', '#ecbc72', '#763046'][i], 'cloth', {
      pitch: 0.036 * (i - 1),
      detail: 2,
    });
}

// A small hanging wall garden stays in the width of the pier. Keep the
// opening under the header entirely clear for a direct run through the shop.
function shopGarden(a) {
  const { trim, halfDoor, halfD, stairSide, paint, trade } = a;
  const k = -stairSide,
    baker = trade === 'bread';
  const post = a.jambs[k],
    top = a.headers.find((h) => Math.sign(h.x) === k).id;
  const x = k * (halfDoor + 0.262),
    z = halfD + 0.31;
  const yaw = -k * 1.046;
  const colors = baker ? ['#fff0bf', '#6e95de', '#eca6e0'] : ['#ee6db2', '#fcda45', '#9d78fa'];
  // An oak shelf hooks onto each jamb. Its pot stays attached to the
  // wall even when the separate cart or counter breaks.
  const y = baker ? 0.383 : 0.467;
  trim(post, x, y, z - 0.05, 0.429, 0.112, 0.601, paint.floor);
  trim(post, x, y - 0.161, z - 0.101, 0.109, 0.117, 0.54, oak, 'wood', { pitch: -0.658, detail: 2 });
  trim(post, x, y + 0.219, z + 0.051, 0.389, 0.35, 0.388, '#b86c45', 'clay', { geometry: pot });
  trim(post, x, y + 0.501, z + 0.06, 0.572, 0.684, 0.378, colors[0], 'bouquet', { geometry: bouquet, yaw });
  trim(post, x + k * 0.013, y + 0.513, z + 0.067, 0.465, 0.578, 0.393, colors[1], 'bouquet', {
    geometry: bouquet,
    yaw: -yaw * 0.184,
    detail: 2,
  });
  // A second basket hangs from the canopy bracket, above the heads of
  // the flowers below. No strands over the glass or crossing the arch.
  if (!baker) {
    trim(post, x, 2.188, z - 0.04, 0.083, 0.088, 0.661, oak);
    for (const s of sides) trim(post, x + s * 0.072, 1.939, z + 0.168, 0.028, 0.446, 0.029, iron, 'metal', { roll: s * 0.361 });
    trim(post, x, 1.665, z + 0.16, 0.443, 0.288, 0.447, '#b8804a', 'weave', { geometry: pot });
    trim(post, x, 1.873, z + 0.203, 0.565, 0.523, 0.371, colors[2], 'bouquet', { geometry: bouquet, yaw });
    trailIvy(trim, post, x, 1.831, z + 0.343, 0.392, 0.427, yaw, '#86ac3c');
  }
  // Wisteria heads and cascading greenery follow the lit edge of the shop.
  const outside = k * (a.halfW - 0.305);
  trim(top, outside - k * 0.335, 3.39, halfD + 0.174, 1.33, 0.189, 0.37, oak, 'plank');
  trailIvy(trim, top, outside - k * 0.251, 3.496, halfD + 0.356, 1.028, 0.927, -k * 0.239, '#799637');
  const tip = halfD + 0.37;
  for (const i of [-1, 0, 1]) {
    trim(top, outside - k * (0.335 + i * 0.289), 3.661 + i * 0.043, tip, 0.525, 0.733, 0.451, colors[i + 1], 'bouquet', {
      geometry: bouquet,
      yaw: yaw * 0.639,
      detail: i === 0 ? 2 : 3,
    });
  }
  if (baker) trailIvy(trim, post, x, 2.193, z - 0.104, 0.428, 0.653, yaw * 0.57, '#829743');
}

function marketDisplay(a) {
  const { trim, id, stairSide, halfW, halfD, trade } = a;
  const k = -stairSide,
    x = (k * (halfW + 1.2)) / 2,
    z = halfD + 0.57;
  const parent = id + '/display';
  cart(a, x, z, parent);
  if (trade === 'wax') chandler(a, parent, x, z);
  if (trade === 'bread') {
    breadTray(a, parent, x, z);
    baguettes(a);
  }
  if (trade === 'cloth') {
    fabricRolls(a, parent, x, z);
    // Keep the posy under the open sill, on a cleat fixed to the cart.
    const u = x - k * 0.594;
    trim(parent, u, 0.197, z + 0.468, 0.343, 0.085, 0.277, oak);
    trim(parent, u, 0.363, z + 0.525, 0.271, 0.264, 0.259, '#ad5841', 'clay', { geometry: pot });
    trim(parent, u, 0.609, z + 0.571, 0.495, 0.551, 0.352, '#ffca37', 'bouquet', { geometry: bouquet, yaw: -k * 0.917 });
    trim(parent, u, 0.604, z + 0.544, 0.535, 0.571, 0.323, '#f085b8', 'bouquet', {
      geometry: bouquet,
      yaw: k * 0.452,
      detail: 2,
    });
  }
}

// A long scalloped valance covers the entrance and the goods in one run.
// Its two bays meet at the inner jamb, each on a separate physical header.
// One may break away while the other remains supported on both bracket arms.
function awning(a) {
  const { trim, halfDoor, halfW, halfD } = a;
  const side = -a.stairSide;
  const baker = a.trade === 'bread';
  const bearer = a.headers.find((h) => Math.sign(h.x) === side).id;
  const reach = baker ? 1.854 : 1.622;
  const nose = halfD + reach - 0.164;
  const ink = baker ? '#c95140' : '#286689';
  const bays = [
    [a.header, -halfDoor, halfDoor],
    [bearer, halfDoor, halfW - (baker ? 0.094 : 0.573)],
  ];
  for (const [bay, [parent, start, end]] of bays.entries()) {
    const centre = side * (start + end) * 0.5,
      span = end - start;
    const count = 5,
      width = span / count;
    for (let i = 0; i < count; i++) {
      const x = side * (start + (i + 0.5) * width);
      const color = (i + bay) % 2 ? '#ffe3b7' : ink;
      trim(parent, x, 3.071, halfD + reach * 0.5 - 0.031, width + 0.001, 0.877, reach, color, 'awning', { geometry: clothPanel });
    }
    trim(parent, centre, 3.472, halfD + 0.063, span, 0.119, 0.212, oak, 'moulding');
    trim(parent, centre, 2.938, nose, span, 0.068, 0.071, '#5c3b2c');
    for (const k of sides) {
      const x = centre + k * (span * 0.5 - 0.094);
      trim(parent, x, 2.961, halfD + 0.042, 0.103, 0.618, 0.172, oak);
      // Brackets rise along the underside of the canvas. At full span
      // even the closest hem is above the top of the doorway.
      trim(parent, x, 2.885, halfD + (reach - 0.172) * 0.5, 0.108, 0.12, reach - 0.104, oak, 'wood', { pitch: -0.058 });
      trim(parent, x, 2.781, halfD + 0.31, 0.088, 0.076, 0.728, '#70412c', 'wood', { pitch: -0.327, detail: 2 });
    }
    const outer = bay ? end : start;
    trim(parent, side * outer, 2.934, nose, 0.117, 0.132, 0.137, brass, 'metal', accent);
  }
}

function guildBoard(a) {
  const { trim, halfDoor, halfD, headers } = a;
  const side = a.stairSide;
  const id = headers.find((h) => Math.sign(h.x) === side).id;
  const baker = a.trade === 'bread';
  const x = side * (halfDoor + 0.205),
    z = halfD + (baker ? 1.908 : 1.572);
  const y = baker ? 2.411 : 2.376;
  const reach = z - halfD + 0.431;
  const cord = baker ? 0.174 : 0.15;
  trim(id, x, y + 0.517, halfD + reach * 0.5 - 0.041, 0.132, 0.127, reach, oak);
  trim(id, x, y + 0.197, halfD + 0.566, 0.097, 0.098, 1.398, '#583621', 'wood', { pitch: -0.508 });
  trim(id, x, y + 0.17, halfD + 0.04, 0.153, 0.796, 0.145, '#73452f');
  trim(id, x, y + 0.517, z + 0.355, 0.164, 0.153, 0.09, iron, 'metal', accent);
  for (const f of sides) {
    trim(id, x, y + 0.386, z + f * cord, 0.043, 0.281, 0.046, iron, 'metal');
    trim(id, x, y + 0.508, z + f * cord, 0.152, 0.163, 0.064, iron, 'metal', accent);
  }
  if (!baker) {
    // Turned beech ends and an angled skein, standing proud of the blue
    // backing on both sides. The drum is centred on the disc's spine.
    trim(id, x, y, z, 0.636, 0.101, 0.636, '#2c5664', 'panel', { geometry: drum, roll: Math.PI / 2 });
    trim(id, x, y, z, 0.657, 0.657, 0.135, '#ac7640', 'metal', { geometry: hoop, yaw: Math.PI / 2 });
    trim(id, x, y, z, 0.266, 0.334, 0.266, '#e59f50', 'weave', { geometry: drum });
    for (const k of sides) {
      trim(id, x, y + k * 0.178, z, 0.354, 0.066, 0.354, '#dbac6c', 'wood', { geometry: drum });
      trim(id, x, y + k * 0.057, z, 0.284, 0.037, 0.284, '#ffe0a2', 'cloth', { geometry: drum, pitch: 0.283, detail: 2 });
    }
    return;
  }
  // A plank shield with a short pointed foot and dark end-grain borders.
  trim(id, x, y, z, 0.103, 0.493, 0.636, '#7d4933', 'panel');
  trim(id, x, y - 0.306, z, 0.636, 0.153, 0.103, oak, 'wood', { geometry: wedge, yaw: Math.PI / 2, roll: Math.PI });
  trim(id, x, y + 0.249, z, 0.13, 0.047, 0.662, '#5b3626', 'moulding');
  for (const f of sides) {
    trim(id, x, y, z + f * 0.303, 0.133, 0.505, 0.038, '#573623', 'wood', accent);
    trim(id, x, y - 0.305, z + f * 0.156, 0.128, 0.044, 0.354, '#5c3520', 'wood', { pitch: -f * 0.449, detail: 2 });
    for (const t of sides) trim(id, x + f * 0.057, y + 0.191, z + t * 0.25, 0.03, 0.031, 0.032, brass, 'metal', fine);
    trim(id, x + f * 0.073, y - 0.014, z, 0.526, 0.639, 0.573, '#c27d42', 'baked', { geometry: twist, yaw: (f * Math.PI) / 2 });
  }
}

// The little loading trays have an open rim on the near side. Goods sit
// below the sill and the foot of each basket is visible behind the spokes.
function cart(a, x, z, id) {
  const { trim, paint } = a;
  const street = z + 0.39;
  for (const y of [-0.045, 0.547]) {
    trim(id, x, y, street - 0.021, 1.526, 0.097, 0.089, paint.beam, 'moulding');
  }
  for (const s of sides) {
    trim(id, x + s * 0.663, 0.234, street - 0.052, 0.112, 0.636, 0.105, oak, 'wood');
    trim(id, x + s * 0.727, 0.571, z, 0.083, 0.128, 0.827, oak, 'wood');
    trim(id, x + s * 0.738, 0.098, z, 0.071, 0.119, 0.735, paint.beam, 'wood', accent);
    for (const t of sides) {
      trim(id, x + s * 0.747, 0.502, z + t * 0.316, 0.086, 0.112, 0.138, iron, 'metal', accent);
      trim(id, x + s * 0.788, 0.503, z + t * 0.316, 0.029, 0.049, 0.048, brass, 'metal', fine);
    }
    trim(id, x + s * 0.292, 0.188, z + 0.232, 0.563, 0.46, 0.342, s < 0 ? '#b27a46' : '#c59158', 'weave', { geometry: pot });
    trim(id, x + s * 0.29, 0.396, z + 0.219, 0.557, 0.092, 0.303, '#815631', 'weave', { geometry: drum, detail: 2 });
  }
  if (a.trade === 'bread') {
    trim(id, x, 0.155, street - 0.014, 1.476, 0.083, 0.096, paint.beam, 'metal', accent);
    for (const s of sides) {
      wheel(a, id, x + s * 0.596, street + 0.064);
      // Two dark cleats and brass nails at the ends of the folded cloth.
      trim(id, x + s * 0.32, 0.543, street + 0.044, 0.058, 0.128, 0.038, iron, 'metal', accent);
      trim(id, x + s * 0.32, 0.543, street + 0.065, 0.038, 0.039, 0.027, brass, 'metal', fine);
    }
  } else if (a.trade === 'cloth') {
    // The weaver stores matching hand-folded pieces alongside the bolts.
    for (let i = 0; i < 3; i++) {
      trim(id, x - 0.729, 0.178 + 0.107 * i, z, 0.139, 0.111, 0.501, ['#83355c', '#ebbb6d', '#2f7084'][i], 'cloth', {
        pitch: 0.071 * (i - 1),
        detail: 2,
      });
    }
  }
}

function wheel({ trim }, id, x, z) {
  const y = 0.176;
  trim(id, x, y, z, 0.671, 0.671, 0.117, '#453735', 'metal', { geometry: hoop });
  for (let i = 0; i < 4; i++) trim(id, x, y, z, 0.626, 0.048, 0.078, '#8b5431', 'wood', { roll: (i * Math.PI) / 4 });
  // Curved tyre around ten oak felloes, each with an angled meeting face.
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI * 0.2;
    trim(id, x + 0.288 * Math.sin(a), y + 0.288 * Math.cos(a), z, 0.188, 0.051, 0.084, i % 2 ? '#8f5432' : '#a06237', 'wood', {
      roll: -a,
      detail: 2,
    });
  }
  trim(id, x, y, z, 0.169, 0.173, 0.169, '#704027', 'wood', { geometry: drum, pitch: Math.PI / 2 });
  trim(id, x, y, z + 0.081, 0.11, 0.082, 0.11, brass, 'metal', { geometry: drum, pitch: Math.PI / 2 });
  trim(id, x, y, z + 0.125, 0.061, 0.066, 0.023, iron, 'metal', fine);
}

function breadTray(a, id, x, z) {
  const { trim, paint } = a;
  const centre = x - 0.214;
  const width = 0.958;
  trim(id, centre, 0.661, z, width, 0.061, 0.731, paint.floor, 'wood', { pitch: 0.081 });
  for (const s of sides) {
    trim(id, centre + s * width * 0.491, 0.716, z, 0.035, 0.103, 0.728, oak, 'wood', { pitch: 0.081 });
    trim(id, centre, 0.718 - s * 0.033, z + s * 0.356, width, 0.09, 0.044, oak, 'wood');
    trim(id, centre, 0.758 - s * 0.033, z + s * 0.352, width + 0.017, 0.019, 0.059, '#ce9056', 'wood', accent);
  }
  const tints = ['#cc782a', '#d58138', '#bd672d', '#dc913f', '#d07b34', '#dda960'];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 3; i++) {
      const rear = row === 1,
        shade = tints[row * 3 + i];
      const u = centre + (i - 1) * 0.296 + (rear ? 0.012 : 0);
      trim(id, u, rear ? 0.806 : 0.768, z + (rear ? -0.154 : 0.153), 0.307, 0.201, 0.268, shade, 'baked', {
        geometry: loaf,
        pitch: 0.221,
        yaw: [-0.23, 0.122, -0.075, 0.183, 0.29, -0.13][i + row * 3],
      });
    }
  // Honey buns nested in a shallow woven tray beside the scored loaves.
  trim(id, x + 0.469, 0.678, z, 0.448, 0.147, 0.675, '#bc844a', 'weave', { geometry: pot });
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 2; i++) {
      const u = x + 0.473 + (i - 0.5) * 0.171;
      trim(id, u, 0.778, z + (j - 1) * 0.179, 0.186, 0.138, 0.164, (i + j) % 2 ? '#d68c39' : '#e89a39', 'baked', {
        geometry: loaf,
        pitch: 0.127,
        yaw: (i * 3 - j) * 0.428,
        detail: j === 1 ? 1 : 2,
      });
    }
  // An embroidered cloth with the baker's diamond over the front rail.
  trim(id, x + 0.006, 0.421, z + 0.429, 0.539, 0.526, 0.183, '#af3c2b', 'rug', { geometry: clothPanel });
}

function baguettes(a) {
  const { trim, halfW, halfD } = a;
  const id = a.id + '/ground-front-e-outer';
  const x = halfW - 0.26,
    z = halfD + 0.38;
  trim(id, x, 0.396, z - 0.098, 0.512, 0.089, 0.63, oak, 'wood');
  trim(id, x, 0.297, z - 0.162, 0.096, 0.105, 0.529, oak, 'wood', { pitch: -0.541, detail: 2 });
  trim(id, x, 0.706, z, 0.496, 0.558, 0.461, '#b87c3a', 'weave', { geometry: pot });
  trim(id, x, 0.951, z, 0.493, 0.058, 0.467, '#d69e56', 'weave', { geometry: drum, detail: 2 });
  for (let i = 0; i < 4; i++) {
    const s = i - 1.5,
      high = 0.731 + [0.103, 0.173, 0.032, 0.114][i];
    trim(
      id,
      x + s * 0.097,
      0.887 + high * 0.39,
      z + 0.073 * (i % 2 ? 1 : -1),
      high,
      0.135,
      0.128,
      ['#de8d36', '#e9a241', '#d78338', '#e69847'][i],
      'baked',
      {
        geometry: loaf,
        roll: Math.PI / 2 - s * 0.131,
        yaw: 0.721 + i * 0.133,
        detail: i === 2 ? 2 : 1,
      }
    );
  }
}

// Tallow faces the covered walk. Tall tapers stand beside the opening on a
// brass sconce fixed to the masonry pier. Only low votives and bundles lie
// on the cart, leaving the space above the physical sill entirely open.
function chandler(a, owner, x, z) {
  const { trim, halfW, halfD } = a;
  const bronze = '#926235',
    ivory = '#efd497',
    berry = '#a54032';
  const round = { geometry: drum };
  const pier = a.id + '/ground-front-w-outer';
  const cx = -halfW + 0.356,
    cz = halfD + 0.512;
  trim(pier, cx, 0.948, halfD + 0.025, 0.137, 0.434, 0.132, oak);
  trim(pier, cx, 1.019, halfD + 0.244, 0.079, 0.089, 0.601, iron, 'metal');
  trim(pier, cx, 0.925, halfD + 0.223, 0.058, 0.061, 0.566, brass, 'metal', { pitch: -0.514, detail: 2 });
  trim(pier, cx, 1.085, cz, 0.478, 0.097, 0.478, bronze, 'metal', { geometry: pot });
  // Hand-dipped beeswax tapers. An inverted rolled rim seats each base.
  for (const [dx, dz, h, hue, detail] of [
    [-0.097, -0.046, 0.34, ivory, 1],
    [0.077, -0.07, 0.494, '#bc692c', 1],
    [0.026, 0.079, 0.287, berry, 2],
  ]) {
    const px = cx + dx,
      pz = cz + dz,
      y = 1.114 + h;
    trim(pier, px, y - h * 0.5, pz, 0.155, h, 0.155, hue, 'cloth', { geometry: pot, pitch: Math.PI, detail });
    trim(pier, px, y - 0.028, pz, 0.111, 0.049, 0.108, '#ffe4ab', 'cloth', { geometry: drum, detail: 2 });
    trim(pier, px - 0.027, y - 0.074, pz + 0.044, 0.024, 0.111, 0.026, ivory, 'cloth', { geometry: drum, detail: 3 });
    trim(pier, px, y + 0.069, pz, 0.082, 0.166, 0.082, '#ffbd50', 'glow', { light: h > 0.4, detail });
  }
  // Two squat bronze saucers hold little pools of coloured wax. The
  // outer dishes meet the tabletop even when medium trim is disabled.
  trim(owner, x, 0.408, z + 0.416, 0.793, 0.558, 0.206, '#535483', 'rug', { geometry: clothPanel });
  for (const k of sides) {
    const px = x + k * 0.354;
    trim(owner, px, 0.646, z + 0.044, 0.61, 0.045, 0.586, bronze, 'metal', round);
    for (let i = 0; i < 3; i++) {
      const u = px + (i - 1) * 0.158,
        v = z + (i === 1 ? 0.19 : -0.009);
      const lit = k === -1 ? i === 0 : i === 1;
      const detail = i === 2 ? 2 : 1;
      const h = lit ? 0.083 : 0.124 + i * 0.028;
      const hue = lit ? ivory : k === 1 ? '#db8538' : berry;
      trim(owner, u, 0.664 + h * 0.5, v, 0.171, h, 0.162, hue, 'cloth', { geometry: drum, detail });
      if (lit) trim(owner, u, 0.807, v, 0.073, 0.137, 0.073, '#ffca62', 'glow', { light: false });
      else trim(owner, u, 0.672 + h, v, 0.018, 0.033, 0.016, iron, 'plain', fine);
    }
    // Spare tapers tied in pairs behind each dish.
    for (const f of sides)
      trim(owner, px, 0.683, z - 0.246 + f * 0.048, 0.092, 0.463, 0.092, k < 0 ? ivory : '#cb703d', 'cloth', {
        geometry: drum,
        roll: Math.PI * 0.5,
        detail: 2,
      });
    trim(owner, px, 0.681, z - 0.248, 0.114, 0.048, 0.207, brass, 'weave', { geometry: drum, roll: Math.PI * 0.5, detail: 2 });
  }
}

function fabricRolls(a, id, x, z) {
  const { trim } = a;
  const colors = ['#894661', '#c79b3d', '#2c6c83', '#ae4535'];
  for (let i = 0; i < 4; i++) {
    const u = x - 0.506 + i * 0.305,
      v = z + 0.033 * (i % 2 ? 1 : -1);
    const h = 0.744 + (i === 1 ? 0.009 : 0);
    trim(id, u, h, v, 0.253, 0.604, 0.253, colors[i], 'bolt', { geometry: drum, pitch: Math.PI / 2 });
    trim(id, u, h, v + 0.309, 0.099, 0.048, 0.099, pearl, 'bolt', { geometry: drum, pitch: Math.PI / 2, detail: 2 });
    trim(id, u, h, v + 0.204, 0.267, 0.056, 0.267, '#cda25b', 'weave', { geometry: drum, pitch: Math.PI / 2, detail: 2 });
  }
  for (const k of [-1, 0, 1]) {
    trim(id, x - 0.187 + k * 0.267, 0.453, z + 0.434, 0.277, 0.566, 0.194, colors[k + 1], 'curtain', { geometry: clothPanel });
  }
}
