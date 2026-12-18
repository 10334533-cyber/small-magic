// Stall fittings for the fourteen addresses on Bellbridge's lower streets.
// Every piece is trim on a wall or on an existing physical shop fitting.
import { drum, cap, hoop, orb, wedge } from './buildings-kit.js';

const oak = 0x70432d,
  pine = 0xa46439,
  dark = 0x492f28,
  gold = 0xe3ad4c,
  iron = 0x403a38;
const copper = 0xbf6237,
  linen = 0xf5d9a0,
  red = 0xab393a,
  blue = 0x315c81,
  teal = 0x22766d;
const sides = [-1, 1],
  rightAngle = Math.PI / 2;
const basic = { detail: 1 },
  round = { geometry: drum },
  sphere = { geometry: orb };
const disc = { geometry: drum, yaw: rightAngle, roll: rightAngle };

// View a shop from the aisle. U runs across the display, V projects towards
// the customer. This mirrors the room without reversing pictures or lettering.
function face(a, parent, z, inset) {
  const k = a.stairSide,
    x = -k * (a.halfW - inset);
  return (u, y, v, w, h, d, color, mat = 'wood', opt) =>
    a.trim(a.id + '/' + parent, x + k * v, y, z - k * u, w, h, d, color, mat, {
      detail: 2,
      trim: true,
      ...opt,
      yaw: k * rightAngle + (opt?.yaw ?? 0),
    });
}

function wall(a, z = a.halfD - 2.23) {
  return face(a, 'side-0-' + -a.stairSide + '-' + Math.sign(z), z, a.wall);
}

function counter(a) {
  const cross = a.trade === 'bread' || a.trade === 'fruit';
  return face(a, 'counter', cross ? a.halfD - 1.421 : 0.88, cross ? 1.35 : 1.54);
}

function table(a) {
  return face(a, 'table', 1.45, 1.548);
}

function shelf(f, u, y, w, detail = 2) {
  f(u, y, 0.124, w, 0.081, 0.26, pine, 'wood', { detail });
  for (const s of sides) f(u + s * (w * 0.5 - 0.12), y - 0.129, 0.082, 0.071, 0.236, 0.078, oak, 'wood', { pitch: -0.66 });
}

function notice(f, u, y, v, w, h, angle = 0) {
  f(u, y, v, w, h, 0.021, linen, 'vellum', { roll: angle });
  f(u - 0.4 * h * Math.sin(angle), y + 0.4 * h * Math.cos(angle), v + 0.019, 0.062, 0.062, 0.025, red, 'cloth');
}

function bottle(f, u, y, v, h, color) {
  const d = h * 0.48;
  f(u, y + h * 0.333, v, d, h * 0.667, d, color, 'glass', round);
  f(u, y + h * 0.8, v, d * 0.51, h * 0.31, d * 0.51, color, 'glass', round);
  f(u, y + h * 0.984, v, d * 0.48, h * 0.09, d * 0.48, pine);
  f(u, y + h * 0.365, v + d * 0.49, d * 0.69, h * 0.23, 0.015, linen, 'cloth');
}

// Existing stock fills the centre of each long counter. The rear end is
// clear for a ledger, seal and brass clasp, opposite the shop's candle.
function ledger(a, cover) {
  const f = counter(a),
    u = a.stairSide * 0.951;
  f(u, 1.14, 0.012, 0.376, 0.064, 0.516, cover, 'cloth');
  f(u, 1.179, 0.012, 0.342, 0.02, 0.478, linen, 'vellum');
  f(u - 0.073, 1.193, 0.17, 0.083, 0.018, 0.073, red, 'cloth', round);
  f(u + 0.074, 1.179, 0.267, 0.092, 0.048, 0.039, gold, 'metal');
}

function apron(f, u, y, color) {
  f(u, y, 0.043, 0.53, 0.081, 0.093, oak);
  f(u, y - 0.219, 0.098, 0.318, 0.415, 0.045, color, 'cloth');
  f(u, y - 0.767, 0.099, 0.551, 0.751, 0.047, color, 'cloth');
  f(u, y - 0.425, 0.13, 0.599, 0.071, 0.039, dark, 'cloth');
  f(u + 0.08, y - 0.764, 0.13, 0.271, 0.217, 0.03, linen, 'cloth');
  for (const s of sides) f(u + s * 0.131, y - 0.016, 0.118, 0.041, 0.113, 0.06, gold, 'metal');
}

function baker(a) {
  // Lantern Row already gives the baker a brick oven and fresh bread on
  // the front wall. The work end has a baking peel, mixing bowl and flour.
  const f = wall(a, -1.608);
  f(0, 2.42, 0.075, 1.02, 0.117, 0.157, dark, 'wood', basic);
  f(-0.204, 1.945, 0.134, 0.069, 1.401, 0.068, pine, 'wood', basic);
  f(-0.204, 1.178, 0.147, 0.421, 0.567, 0.082, 0xd99b56, 'plank', basic);
  f(-0.204, 1.446, 0.193, 0.215, 0.044, 0.026, iron, 'metal');
  f(0.239, 1.818, 0.13, 0.049, 1.034, 0.05, oak);
  f(0.239, 1.273, 0.132, 0.179, 0.31, 0.13, pine, 'wood', sphere);
  for (const s of sides) f(s * 0.218, 2.407, 0.189, 0.083, 0.081, 0.137, gold, 'metal');
  const hearth = face(a, 'hearth', 1.74 - a.halfD, 0.98);
  for (const s of sides) {
    const u = s * 0.721;
    hearth(u, 2.357, 0.183, 0.369, 0.447, 0.395, linen, 'weave', { ...sphere, ...basic });
    hearth(u, 2.542, 0.183, 0.192, 0.068, 0.18, dark, 'cloth', round);
    hearth(u, 2.618, 0.183, 0.224, 0.142, 0.236, linen, 'cloth', { geometry: cap, roll: Math.PI });
    hearth(u, 2.359, 0.386, 0.211, 0.113, 0.027, red, 'cloth');
  }
  // The bowl and its whisk sit forward of the chimney breast.
  hearth(0, 2.245, 0.538, 0.371, 0.214, 0.26, copper, 'clay', round);
  hearth(0, 2.33, 0.538, 0.396, 0.037, 0.274, linen, 'cloth', round);
  hearth(0.088, 2.454, 0.542, 0.047, 0.393, 0.047, oak, 'wood', { roll: -0.384 });
  for (let i = 0; i < 4; i++)
    hearth(-0.396 + i * 0.26, 1.683, 0.704, 0.19, 0.085, 0.197, i % 2 ? 0xd7892d : 0xf1bf62, 'crust', sphere);
  const board = counter(a);
  board(0, 0.538, 0.909, 0.143, 0.033, 0.094, dark, 'wood', basic);
  board(0, 0.538, 0.965, 0.406, 0.044, 0.406, red, 'loaf', { ...disc, ...basic });
  for (const s of sides) board(s * 0.22, 0.536, 0.969, 0.042, 0.071, 0.038, gold, 'metal');
}

function tallow(a) {
  // Dipped tapers hang in pairs from a beam above the copper bath.
  const f = wall(a);
  f(0, 2.676, 0.094, 2.489, 0.137, 0.192, dark, 'wood', basic);
  f(0, 1.14, 0.109, 2.151, 0.357, 0.222, copper, 'copper', basic);
  f(0, 1.313, 0.126, 2.226, 0.082, 0.272, gold, 'metal', basic);
  for (const s of sides) {
    f(s * 1.011, 1.881, 0.055, 0.115, 1.66, 0.112, oak);
    f(s * 0.827, 1.116, 0.223, 0.157, 0.173, 0.037, iron, 'metal');
    f(s * 0.827, 1.116, 0.264, 0.069, 0.069, 0.055, gold, 'metal');
  }
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.389,
      h = 0.71 + 0.123 * ((i + 3) % 3);
    const color = [0xea9244, 0xf6cf74, 0xffedba, 0xe1a449, 0xd88141][i + 2];
    const detail = i % 2 ? 2 : 1;
    f(u, 2.602, 0.159, 0.055, 0.244, 0.048, linen, 'cloth', { detail });
    f(u, 2.478 - h / 2, 0.16, 0.115, h, 0.106, color, 'cloth', { detail });
    f(u + 0.137, 2.466 - h * 0.444, 0.168, 0.093, h * 0.889, 0.096, color, 'cloth');
    f(u + 0.063, 2.489, 0.167, 0.179, 0.038, 0.044, linen, 'cloth');
  }
  const stock = face(a, 'rack', 1.74 - a.halfD, 0.88);
  stock(0, 2.173, 0.043, 1.828, 0.114, 0.796, pine);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      stock((i - 1) * 0.489, 2.302 + j * 0.142, 0.059, 0.427, 0.142, 0.509, j ? 0xe2a94a : 0xffdb80, 'cloth', { yaw: i * 0.053 });
  ledger(a, red);
}

function candle(a) {
  const f = wall(a);
  // A five-light ceremonial branch against a dark blue woven hanging.
  f(0, 1.882, 0.023, 1.683, 1.948, 0.051, 0x374572, 'rug', basic);
  f(0, 2.89, 0.071, 1.981, 0.089, 0.136, gold, 'metal');
  f(0, 1.636, 0.123, 0.121, 1.023, 0.154, gold, 'metal', basic);
  f(0, 1.957, 0.128, 1.358, 0.079, 0.14, gold, 'metal', basic);
  for (const s of sides) {
    f(s * 0.332, 1.684, 0.128, 0.866, 0.055, 0.076, gold, 'metal', { roll: s * 0.692 });
    f(s * 0.948, 2.889, 0.083, 0.159, 0.159, 0.161, gold, 'metal', sphere);
    f(s * 0.681, 1.592, 0.137, 0.073, 0.639, 0.11, gold, 'metal');
  }
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.324,
      h = 0.598 - Math.abs(i) * 0.112;
    const detail = i % 2 ? 2 : 1;
    f(u, 1.987, 0.153, 0.231, 0.047, 0.179, copper, 'metal');
    f(u, 1.989 + h * 0.5, 0.15, 0.129, h, 0.131, linen, 'cloth', { detail });
    f(u, 2.065 + h, 0.151, 0.097, 0.169, 0.087, 0xffb43e, 'glow', { geometry: cap, detail, light: i === 0 });
  }
  shelf(f, 0, 1.092, 1.477);
  for (let i = -1; i <= 1; i++) {
    const u = i * 0.417;
    f(u, 1.246, 0.12, 0.32, 0.226, 0.214, i ? red : blue, 'lantern', { light: false });
    f(u, 1.393, 0.12, 0.316, 0.071, 0.226, iron, 'metal');
  }
  const desk = counter(a);
  desk(0, 0.549, 0.445, 0.526, 0.072, 0.526, blue, 'candle', disc);
  for (const s of sides) {
    desk(s * 0.837, 0.574, 0.442, 0.296, 0.42, 0.057, red, 'rug');
    desk(s * 0.837, 0.37, 0.445, 0.306, 0.063, 0.079, gold, 'metal');
  }
}

// Bolts sit on the spindle visible between their turned wooden ends.
function reels(f, x, y, colors, spacing) {
  for (const [i, color] of colors.entries()) {
    const u = x + (i - (colors.length - 1) / 2) * spacing;
    f(u, y + 0.166, 0.134, 0.187, 0.282, 0.179, color, 'bolt', round);
    for (const s of sides) f(u, y + 0.166 + s * 0.141, 0.134, 0.21, 0.047, 0.199, pine);
  }
}

function tailor(a) {
  const f = wall(a);
  // A half-finished gown on the dressmaker's form. Leave the bottom
  // of the burgundy skirt open above the baseboard.
  const burgundy = 0x96314e;
  f(-0.354, 2.578, 0.09, 0.162, 0.389, 0.166, pine, 'wood', basic);
  f(-0.354, 2.219, 0.108, 0.584, 0.584, 0.201, burgundy, 'cloth', { ...sphere, ...basic });
  f(-0.354, 1.574, 0.11, 1.02, 1.118, 0.214, burgundy, 'rug', { geometry: cap, ...basic });
  f(-0.354, 1.965, 0.14, 0.394, 0.132, 0.196, gold, 'metal', basic);
  f(-0.354, 1.028, 0.112, 1.029, 0.091, 0.229, 0xf2bb6f, 'cloth', round);
  for (const s of sides) {
    f(-0.354 + s * 0.398, 2.238, 0.112, 0.233, 0.442, 0.193, burgundy, 'cloth', { roll: s * 0.537, ...basic });
    f(-0.354 + s * 0.494, 2.052, 0.118, 0.226, 0.062, 0.205, linen, 'cloth', { roll: s * 0.537 });
    f(-0.354 + s * 0.12, 2.438, 0.201, 0.255, 0.111, 0.051, linen, 'cloth', { roll: s * 0.452 });
  }
  for (let i = 0; i < 3; i++) f(-0.354, 2.102 + i * 0.106, 0.211, 0.039, 0.038, 0.031, gold, 'metal');
  // Brass-handled shears hung point down from a pair of pegs.
  f(0.731, 2.629, 0.058, 0.71, 0.099, 0.13, oak);
  for (const s of sides) {
    f(0.731 + s * 0.146, 2.559, 0.119, 0.065, 0.066, 0.145, gold, 'metal');
    f(0.731 + s * 0.146, 2.446, 0.154, 0.26, 0.318, 0.052, gold, 'metal', { geometry: hoop });
    f(0.731 + s * 0.037, 2.017, 0.124, 0.067, 0.737, 0.037, 0xaab3af, 'metal', { roll: s * 0.337 });
  }
  f(0.731, 2.127, 0.17, 0.089, 0.095, 0.049, gold, 'metal');
  shelf(f, 0.782, 1.245, 0.926);
  reels(f, 0.782, 1.286, [teal, red, linen], 0.246);
  const c = counter(a);
  // A tape dangling over the edge of the sales desk.
  c(0.38, 1.121, 0.377, 0.118, 0.025, 0.213, linen, 'cloth');
  c(0.38, 0.84, 0.484, 0.118, 0.57, 0.019, linen, 'cloth');
  for (let j = 0; j < 5; j++) c(0.355, 0.61 + 0.104 * j, 0.498, 0.063, 0.015, 0.009, iron, 'metal');
}

function weaver(a) {
  // The sample rail occupies the front panel. A small brass-rimmed
  // spinning wheel and its shuttle fit the strip beside the rear loom.
  const f = wall(a, -1.606);
  f(0, 1.819, 0.127, 1.024, 1.024, 0.114, oak, 'wood', { geometry: hoop, ...basic });
  for (let i = 0; i < 4; i++)
    f(0, 1.819, 0.1, 0.972, 0.045, 0.069, pine, 'wood', { roll: (i * Math.PI) / 4, detail: i % 2 ? 2 : 1 });
  f(0, 1.819, 0.115, 0.183, 0.233, 0.183, gold, 'metal', { ...disc, ...basic });
  for (const s of sides) f(s * 0.176, 1.432, 0.05, 0.084, 0.89, 0.093, dark, 'wood', { roll: s * 0.384, ...basic });
  shelf(f, 0, 1.022, 1.079, 1);
  f(0, 2.557, 0.068, 1.034, 0.102, 0.14, oak);
  for (let i = -1; i <= 1; i++) {
    f(i * 0.281, 2.582, 0.131, 0.149, 0.127, 0.12, [red, teal, linen][i + 1], 'cloth', sphere);
    f(i * 0.281, 2.328, 0.135, 0.018, 0.447, 0.02, linen, 'cloth');
  }
  const loom = face(a, 'loom', 1.74 - a.halfD, 0.76);
  loom(0, 2.087, 0, 2.043, 0.086, 0.307, oak);
  reels(loom, 0, 2.13, [0xb43851, 0x4b7a68, 0xe4963d, 0x5664a4, 0xdecb80], 0.336);
  for (const s of sides) loom(s * 0.487, 1.4, 0.137, 0.042, 1, 0.055, linen, 'cloth');
  loom(0, 0.881, 0.206, 0.597, 0.136, 0.102, pine, 'wood', { roll: 0.157 });
  loom(0, 0.881, 0.266, 0.229, 0.057, 0.046, teal, 'cloth', { roll: 0.157 });
  ledger(a, teal);
}

function dyer(a) {
  const f = wall(a),
    colors = [0x872947, 0xb4484c, 0xdb8339, 0x3b826a, 0x286589, 0x454779];
  // A row of damp twists, with the long folds ending at different heights.
  f(0, 2.663, 0.08, 2.396, 0.096, 0.158, dark, 'wood', basic);
  shelf(f, 0, 1.044, 2.275);
  for (const [i, col] of colors.entries()) {
    const u = (i - 2.5) * 0.363,
      h = 1.013 + ((i * 2) % 5) * 0.074;
    f(u, 2.665 - h / 2, 0.096, 0.247, h, 0.119, col, 'cloth', basic);
    f(u + 0.039, 2.513 - h * 0.41, 0.153, 0.083, 0.78 * h, 0.06, col, 'bolt', { roll: -0.08 });
    f(u, 2.462, 0.17, 0.27, 0.067, 0.041, linen, 'cloth');
    if (i % 2 === 0) f(u, 2.674, 0.096, 0.243, 0.121, 0.167, col, 'cloth', sphere);
    f(u, 1.174, 0.128, 0.259, 0.184, 0.207, col, 'clay', round);
  }
  const t = table(a);
  for (let i = 0; i < 3; i++) bottle(t, (i - 1) * 0.552, 0.85, -0.464, 0.338 + i * 0.056, colors[2 * i]);
  const rail = face(a, 'loom', 1.74 - a.halfD, 0.76);
  for (let i = 0; i < 4; i++) {
    rail((i - 1.5) * 0.375, 0.648, 0.211, 0.278, 0.39, 0.062, colors[5 - i], 'cloth');
    rail((i - 1.5) * 0.375, 0.473, 0.238, 0.278, 0.044, 0.035, linen, 'cloth');
  }
}

function leather(a) {
  const f = wall(a);
  // A hide laced inside a squared stretcher, with straps and buckles
  // hanging separately to the right.
  for (const s of sides) {
    f(-0.38 + s * 0.731, 1.928, 0.058, 0.112, 1.779, 0.117, dark, 'wood', basic);
    f(-0.38, 1.928 + s * 0.785, 0.074, 1.617, 0.106, 0.126, oak, 'wood', basic);
  }
  f(-0.38, 1.911, 0.106, 0.809, 1.254, 0.074, 0xae552d, 'cloth', basic);
  for (const s of sides) {
    f(-0.38 + s * 0.437, 2.315, 0.106, 0.258, 0.528, 0.067, 0xae552d, 'cloth', { roll: -s * 0.549, ...basic });
    f(-0.38 + s * 0.424, 1.457, 0.111, 0.212, 0.431, 0.059, 0xae552d, 'cloth', { roll: s * 0.574, ...basic });
    for (let i = 0; i < 4; i++)
      f(-0.38 + s * 0.522, 1.356 + i * 0.371, 0.093, 0.42, 0.029, 0.027, linen, 'cloth', { roll: 0.153 * s });
  }
  f(0.876, 2.612, 0.065, 0.771, 0.115, 0.127, oak);
  for (let i = -1; i <= 1; i++) {
    const u = 0.879 + i * 0.222,
      h = 1.031 + 0.192 * (i + 1);
    f(u, 2.61 - h * 0.5, 0.126, 0.127, h, 0.084, [0x682e29, 0x8a4f2c, 0x5d3631][i + 1], 'cloth');
    f(u, 2.532, 0.164, 0.087, 0.07, 0.054, gold, 'metal');
    f(u, 2.762 - h, 0.172, 0.149, 0.179, 0.049, gold, 'metal');
    f(u, 2.762 - h, 0.2, 0.091, 0.117, 0.018, oak);
  }
  const c = counter(a);
  for (const i of sides) {
    c(i * 0.708, 0.566, 0.448, 0.407, 0.369, 0.108, 0x663028, 'cloth');
    c(i * 0.708, 0.679, 0.507, 0.424, 0.174, 0.056, 0x9e4f2b, 'cloth');
    c(i * 0.708, 0.623, 0.551, 0.092, 0.139, 0.067, gold, 'metal');
  }
  ledger(a, dark);
}

function canary(a) {
  const f = wall(a);
  // A pressed specimen in a gold-edged frame, and drying herbs beside it.
  f(-0.604, 2.025, 0.04, 1.058, 1.431, 0.081, oak, 'wood', basic);
  f(-0.604, 2.025, 0.085, 0.91, 1.284, 0.024, linen, 'cloth', basic);
  f(-0.604, 2.025, 0.104, 0.035, 1.053, 0.021, teal, 'wood', { roll: -0.089, ...basic });
  for (let i = 0; i < 3; i++)
    for (const s of sides) {
      const detail = i === 1 ? 1 : 2;
      f(
        -0.603 + s * (0.19 - 0.025 * i),
        1.726 + i * 0.298,
        0.124,
        0.417 - 0.062 * i,
        0.127,
        0.042,
        i % 2 ? 0x355c3a : 0x648545,
        'grass',
        { geometry: orb, roll: s * (0.318 + i * 0.137), detail },
      );
    }
  for (const s of sides) f(-0.604, 2.025 + s * 0.681, 0.081, 1.06, 0.045, 0.044, gold, 'metal');
  f(0.592, 2.731, 0.071, 1.211, 0.082, 0.145, pine, 'wood', basic);
  for (let i = -1; i <= 1; i++) {
    const u = 0.592 + i * 0.404,
      h = 0.753 + i * 0.126;
    const detail = i ? 2 : 1;
    f(u, 2.696 - h * 0.5, 0.117, 0.33, h, 0.19, [0x669444, 0x4b7641, 0xa48847][i + 1], 'grass', { geometry: cap, detail });
    f(u, 2.478, 0.121, 0.144, 0.046, 0.139, linen, 'cloth');
    for (const s of sides)
      f(u + s * 0.097, 2.655 - h, 0.121, 0.142, 0.253, 0.111, i === 1 ? 0xc984b8 : 0xc3b669, 'grass', {
        geometry: orb,
        roll: s * 0.29,
      });
  }
  shelf(f, 0.611, 1.233, 1.251);
  for (let i = 0; i < 4; i++) bottle(f, 0.15 + i * 0.298, 1.274, 0.124, i % 2 ? 0.387 : 0.483, i % 2 ? teal : 0x954044);
  ledger(a, 0x386547);
}

function ferryman(a) {
  const f = wall(a);
  // Wheel spokes run through the rim and terminate in turned grips.
  const x = -0.492,
    y = 1.877;
  f(x, y, 0.135, 1.324, 1.324, 0.122, pine, 'wood', { geometry: hoop, ...basic });
  f(x, y, 0.112, 0.337, 0.239, 0.337, oak, 'wood', { ...disc, ...basic });
  f(x, y, 0.238, 0.162, 0.041, 0.162, gold, 'metal', disc);
  for (let i = 0; i < 4; i++) {
    const roll = (i * Math.PI) / 4;
    f(x, y, 0.102, 1.681, 0.064, 0.071, oak, 'wood', { roll, ...basic });
    for (const s of sides) {
      f(x + s * 0.797 * Math.cos(roll), y + s * 0.797 * Math.sin(roll), 0.1, 0.184, 0.108, 0.104, pine, 'wood', {
        roll,
        geometry: orb,
      });
      f(x + s * 0.64 * Math.cos(roll), y + s * 0.64 * Math.sin(roll), 0.2, 0.062, 0.075, 0.035, gold, 'metal', { roll });
    }
  }
  f(0.804, 1.976, 0.03, 0.826, 1.29, 0.066, blue, 'panel', basic);
  notice(f, 0.79, 2.071, 0.08, 0.723, 0.957, -0.068);
  for (let i = 0; i < 3; i++)
    f(0.803 + 0.083 * (i % 2), 1.827 + i * 0.214, 0.102, 0.049, 0.282, 0.017, blue, 'cloth', { roll: i % 2 ? 0.421 : -0.397 });
  f(0.814, 1.626, 0.097, 0.238, 0.039, 0.238, red, 'anchor', disc);
  const c = counter(a);
  c(0.921, 1.159, 0, 0.386, 0.103, 0.417, gold, 'metal', round);
  c(0.921, 1.223, 0, 0.339, 0.03, 0.35, blue, 'emblem', round);
  c(0.921, 1.243, 0, 0.028, 0.017, 0.298, red, 'metal', { yaw: 0.42 });
  const rack = face(a, 'rack', 1.74 - a.halfD, 0.88);
  for (let i = 0; i < 3; i++)
    rack(-0.45, 0.666, 0.501 + i * 0.051, 0.727 - i * 0.119, 0.727 - i * 0.119, 0.068, 0xe9ab5a, 'wood', { geometry: hoop });
  rack(-0.45, 0.911, 0.619, 0.127, 0.298, 0.09, dark, 'cloth');
  rack(-0.45, 0.946, 0.515, 0.067, 0.082, 0.222, gold, 'metal');
}

function books(a) {
  const f = wall(a);
  // A writing press beside the apprentice's sample bindings.
  f(-0.54, 1.87, 0.047, 1.381, 1.85, 0.097, dark, 'panel', basic);
  for (let j = 0; j < 3; j++) {
    const y = 1.004 + j * 0.556;
    f(-0.54, y, 0.142, 1.491, 0.101, 0.286, pine, 'wood', basic);
    f(-0.652, y + 0.267, 0.198, 0.946, 0.433, 0.133, red, 'tomes', basic);
    f(-0.042, y + 0.246, 0.199, 0.212, 0.37, 0.149, gold, 'tomes', { roll: 0.125 });
  }
  for (const s of sides) f(-0.545 + s * 0.689, 1.863, 0.129, 0.066, 1.919, 0.223, oak);
  f(-0.54, 2.805, 0.132, 1.553, 0.11, 0.27, oak);
  f(-0.54, 2.784, 0.276, 0.334, 0.073, 0.334, teal, 'book', disc);
  shelf(f, 0.795, 1.132, 1.025);
  for (const s of sides) f(0.796 + s * 0.388, 1.632, 0.12, 0.113, 1.005, 0.175, dark);
  f(0.797, 2.109, 0.109, 1.017, 0.137, 0.213, pine);
  f(0.797, 1.982, 0.157, 0.089, 0.988, 0.103, iron, 'metal');
  f(0.797, 2.44, 0.154, 0.619, 0.061, 0.075, gold, 'metal');
  f(0.797, 1.497, 0.131, 0.683, 0.122, 0.211, oak);
  for (let j = 0; j < 3; j++) {
    f(0.797, 1.216 + j * 0.086, 0.152, 0.612, 0.088, 0.182, j % 2 ? teal : red, 'binding');
  }
  const t = table(a);
  t(0.301, 0.87, -0.439, 0.574, 0.036, 0.316, linen, 'vellum', { yaw: -0.113 });
  t(-0.292, 0.928, -0.446, 0.189, 0.152, 0.184, 0x1e3151, 'glass', round);
  t(-0.292, 1.014, -0.445, 0.137, 0.061, 0.136, gold, 'metal', round);
  t(-0.218, 1.194, -0.448, 0.025, 0.445, 0.033, oak, 'wood', { roll: -0.357 });
  t(-0.155, 1.362, -0.447, 0.127, 0.347, 0.063, linen, 'cloth', { geometry: orb, roll: -0.367 });
  const rear = face(a, 'shelves', 1.74 - a.halfD, 0.66);
  rear(0, 2.368, 0.047, 1.943, 0.113, 0.699, pine);
  for (let i = -2; i <= 2; i++)
    rear(i * 0.304, 2.571, 0.163, 0.278, 0.301, 0.261, i % 2 ? blue : red, 'tomes', { roll: i * 0.022 });
}

function spicer(a) {
  const f = wall(a);
  // Brass scales hang from a pegged pivot over the spice drawers.
  f(0, 1.218, 0.085, 2.054, 0.712, 0.182, oak, 'panel', basic);
  f(0, 1.567, 0.132, 2.191, 0.083, 0.264, pine, 'wood', basic);
  f(0, 2.161, 0.107, 0.115, 1.207, 0.213, dark, 'wood', basic);
  f(0, 2.497, 0.157, 1.904, 0.089, 0.116, gold, 'metal', basic);
  f(0, 2.506, 0.218, 0.193, 0.067, 0.193, copper, 'metal', disc);
  for (const s of sides) {
    const u = s * 0.726;
    f(u, 1.887, 0.139, 0.562, 0.081, 0.231, gold, 'metal', { ...round, ...basic });
    f(u, 2.209, 0.139, 0.024, 0.556, 0.024, gold, 'metal', basic);
    for (const k of sides) f(u + k * 0.118, 2.187, 0.138, 0.023, 0.616, 0.023, gold, 'metal', { roll: k * 0.411 });
    f(u, 2.017, 0.142, 0.443, 0.213, 0.182, s < 0 ? 0xde5722 : 0xf3bf2c, 'grass', { geometry: cap });
  }
  for (let j = 0; j < 2; j++)
    for (let i = -2; i <= 2; i++) {
      const y = 1.066 + j * 0.271;
      f(i * 0.387, y, 0.184, 0.353, 0.245, 0.057, i % 2 ? 0xae6637 : 0x8b4531, 'wood');
      f(i * 0.387, y, 0.224, 0.106, 0.057, 0.043, gold, 'metal');
    }
  const c = counter(a),
    u = -a.stairSide * 0.427;
  c(u, 1.22, 0.314, 0.295, 0.226, 0.252, copper, 'clay', round);
  c(u, 1.331, 0.314, 0.313, 0.043, 0.268, gold, 'metal', round);
  c(u - 0.038, 1.435, 0.315, 0.071, 0.332, 0.073, oak, 'wood', { roll: 0.428 });
  apron(wall(a, -1.605), 0, 2.432, red);
}

function grocer(a) {
  const f = wall(a);
  // Tiered baskets sit high enough to see above the fresh fruit on the counter.
  shelf(f, 0, 1.63, 2.475, 1);
  f(0, 2.801, 0.07, 2.481, 0.118, 0.154, oak);
  for (let i = -1; i <= 1; i++) {
    const u = i * 0.779;
    f(u, 1.825, 0.12, 0.651, 0.341, 0.231, 0xbd8040, 'weave', basic);
    f(u, 1.983, 0.13, 0.677, 0.067, 0.247, dark);
    for (let j = -1; j <= 1; j++)
      f(u + 0.178 * j, 2.046 + 0.057 * (j === 0), 0.14, 0.207, 0.219, 0.181, [0xa9bf35, 0xd64026, 0xf39b2c][i + 1], 'cloth', {
        geometry: orb,
        detail: j === 0 ? 1 : 2,
      });
    f(u, 1.827, 0.252, 0.249, 0.12, 0.018, linen, 'vellum');
  }
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 0.438,
      y = 2.442 + (i % 2) * 0.124;
    f(u, (2.777 + y) / 2, 0.116, 0.037, 2.777 - y, 0.033, oak);
    for (const s of sides)
      f(u + s * 0.058, y, 0.127, 0.127, 0.221, 0.118, i % 2 ? 0xa64547 : linen, 'cloth', { geometry: orb, roll: 0.345 * s });
  }
  const c = counter(a);
  c(0, 0.551, 0.896, 0.487, 0.082, 0.487, teal, 'apple', { ...disc, ...basic });
  for (const s of sides) c(s * 0.324, 0.55, 0.893, 0.056, 0.637, 0.069, oak);
  apron(wall(a, -1.649), 0, 2.492, 0x4d8764);
}

function eastgate(a) {
  const f = wall(a);
  // The freight office sorts dispatches into six pigeonholes.
  f(-0.268, 1.836, 0.027, 1.908, 1.569, 0.068, dark, 'panel', basic);
  for (let i = -1; i <= 1; i++) {
    f(-0.268, 1.841 + i * 0.741, 0.124, 1.973, 0.089, 0.243, pine, 'wood', basic);
  }
  for (let i = 0; i < 4; i++) f(-1.171 + i * 0.601, 1.831, 0.121, 0.069, 1.501, 0.235, oak, 'wood', { detail: i % 3 ? 2 : 1 });
  for (let row = 0; row < 2; row++)
    for (let i = -1; i <= 1; i++) {
      const u = -0.268 + i * 0.601,
        y = 1.137 + row * 0.741,
        h = 0.367 + 0.084 * ((i + 2 + row) % 3);
      f(u, y + 0.5 * h, 0.141, 0.464, h, 0.152, i === row ? 0xad6741 : 0xc39868, 'cloth', {
        detail: Math.abs(i) + row === 1 ? 1 : 2,
      });
      f(u, y + 0.5 * h, 0.216, 0.075, h + 0.017, 0.037, dark, 'cloth');
      f(u, y + 0.394 * h, 0.227, 0.476, 0.071, 0.032, oak, 'cloth');
      f(u, y + 0.394 * h, 0.254, 0.106, 0.071, 0.106, red, 'cloth', disc);
    }
  f(0.977, 2.536, 0.055, 0.368, 0.085, 0.125, dark, 'wood');
  notice(f, 0.979, 2.202, 0.06, 0.379, 0.628, -0.086);
  notice(f, 0.917, 1.594, 0.039, 0.401, 0.518, 0.095);
  ledger(a, blue);
  const c = counter(a);
  c(0, 0.573, 0.457, 0.932, 0.459, 0.086, dark, 'panel');
  c(0, 0.583, 0.514, 0.452, 0.042, 0.452, blue, 'emblem', disc);
  for (const s of sides) c(0.385 * s, 0.556, 0.521, 0.091, 0.581, 0.064, gold, 'metal');
}

function inn(a) {
  const f = wall(a);
  // Both barrels mount to the same timber corbel. The rim, tap and
  // pewter drinking cups face the table, away from the through route.
  f(0, 1.819, 0.088, 2.373, 0.133, 0.18, dark, 'wood', basic);
  for (const s of sides) {
    const u = s * 0.554;
    f(u, 2.273, 0.107, 0.961, 0.214, 0.961, pine, 'plank', { ...disc, ...basic });
    f(u, 2.273, 0.214, 0.946, 0.946, 0.088, iron, 'metal', { geometry: hoop, ...basic });
    f(u, 2.088, 0.223, 0.123, 0.127, 0.123, gold, 'metal', { ...disc, ...basic });
    f(u, 1.988, 0.281, 0.067, 0.163, 0.062, gold, 'metal');
    f(u, 2.156, 0.265, 0.183, 0.038, 0.046, iron, 'metal');
    for (const side of sides) f(u + side * 0.244, 2.275, 0.217, 0.037, 0.811, 0.02, oak);
    f(u, 2.466, 0.242, 0.388, 0.047, 0.388, red, 'mug', disc);
  }
  shelf(f, 0, 0.967, 1.991);
  for (let i = 0; i < 5; i++) {
    const u = (i - 2) * 0.337;
    f(u, 1.178, 0.125, 0.208, 0.337, 0.195, i % 2 ? gold : 0x888f8a, 'metal', round);
    f(u, 1.347, 0.125, 0.203, 0.037, 0.196, dark, 'wood', round);
    f(u + 0.128, 1.181, 0.132, 0.127, 0.194, 0.072, gold, 'metal', { geometry: hoop });
  }
  const t = table(a);
  t(0.296, 0.872, -0.397, 0.449, 0.054, 0.45, linen, 'clay', round);
  t(0.296, 0.948, -0.397, 0.357, 0.165, 0.237, 0xe3a240, 'crust', sphere);
  t(-0.251, 0.871, -0.427, 0.047, 0.037, 0.505, iron, 'metal', { yaw: 0.217 });
  const fire = face(a, 'hearth', 1.74 - a.halfD, 0.98);
  for (const s of sides) {
    bottle(fire, s * 0.739, 2.139, 0.27, s < 0 ? 0.516 : 0.624, s < 0 ? teal : 0x815442);
    fire(s * 0.455, 2.186, 0.548, 0.176, 0.098, 0.19, 0xb27245, 'clay', round);
  }
}

// The very end of the counter is what you see on entering through the arch.
// The baker and grocer serve across their front window, facing into the room.
function endFace(a) {
  const cross = a.trade === 'bread' || a.trade === 'fruit';
  const isTable = ['books', 'dye', 'ale'].includes(a.trade);
  const x = -a.stairSide * (a.halfW - (cross ? 1.35 : isTable ? 1.548 : 1.54));
  const dir = cross ? -1 : 1,
    z = cross ? a.halfD - 1.823 : isTable ? 2.33 : 2.0825;
  const parent = a.id + (isTable ? '/table' : '/counter');
  return (u, y, v, w, h, d, col, mat = 'wood', opt) =>
    a.trim(parent, x + dir * u, y, z + dir * v, w, h, d, col, mat, {
      detail: 2,
      trim: true,
      ...opt,
      yaw: (cross ? Math.PI : 0) + (opt?.yaw ?? 0),
    });
}

function serviceEnd(a, name) {
  const f = endFace(a);
  if (name === 'books' || name === 'inn') {
    const color = name === 'books' ? teal : red;
    f(0, 0.648, 0.016, 0.712, 0.421, 0.042, color, 'rug', basic);
    f(0, 0.856, -0.063, 0.708, 0.028, 0.187, color, 'cloth', basic);
    f(0, 0.596, 0.047, 0.736, 0.041, 0.024, gold, 'cloth');
    if (name === 'books') notice(f, -0.092, 0.687, 0.053, 0.295, 0.301, -0.058);
    else for (const s of sides) f(s * 0.27, 0.48, 0.052, 0.066, 0.101, 0.041, linen, 'cloth');
  } else if (name === 'dyer') {
    for (let i = -1; i <= 1; i++) {
      const color = [0xb53f4d, 0x594695, 0x234e78][i + 1],
        h = 0.349 + 0.082 * i;
      f(i * 0.326, 0.856, -0.06, 0.298, 0.028, 0.202, color, 'cloth', { detail: i ? 2 : 1 });
      f(i * 0.326, 0.859 - h / 2, 0.016, 0.301, h, 0.036, color, 'cloth', { detail: i ? 2 : 1 });
      f(i * 0.326, 0.9 - h, 0.038, 0.299, 0.033, 0.024, linen, 'cloth');
    }
  } else if (name === 'tailor' || name === 'weaver' || name === 'candle') {
    const color = name === 'tailor' ? 0x993556 : name === 'weaver' ? teal : blue;
    const detail = name === 'candle' ? 2 : 1;
    f(0, 0.742, 0.068, 0.586, 0.751, 0.036, color, 'rug', { detail });
    f(0, 1.119, -0.005, 0.586, 0.03, 0.18, color, 'cloth', { detail });
    for (let i = -1; i <= 1; i++) f(i * 0.197, 0.341, 0.068, 0.072, 0.094, 0.041, gold, 'cloth');
    if (name === 'tailor') notice(counter(a), -0.529, 0.59, 0.424, 0.341, 0.471, 0.111);
  } else if (name === 'eastgate' || name === 'leather') {
    if (name === 'eastgate') {
      f(0, 0.542, 0.023, 0.639, 0.577, 0.054, oak, 'wood');
      // Pin both sheets directly to the board, with a narrow gap between.
      notice(f, -0.138, 0.583, 0.059, 0.324, 0.467, 0.048);
      notice(f, 0.177, 0.507, 0.059, 0.253, 0.352, -0.056);
    } else {
      f(0, 0.627, 0.067, 0.55, 0.379, 0.142, 0x8f4827, 'cloth');
      f(0, 0.737, 0.144, 0.579, 0.231, 0.048, 0x602a24, 'cloth');
      for (const s of sides) f(s * 0.186, 0.61, 0.176, 0.062, 0.4, 0.046, dark, 'cloth');
      f(0, 0.651, 0.195, 0.133, 0.108, 0.048, gold, 'metal');
    }
  } else if (name === 'baker' || name === 'grocer' || name === 'spicer') {
    const wide = name !== 'spicer',
      span = wide ? 0.531 : 0.571;
    for (const i of wide ? [-1, 0, 1] : [0]) {
      f(i * 0.531, 0.573, 0.027, span - 0.035, 0.421, 0.065, name === 'grocer' ? teal : pine, 'panel');
      f(i * 0.531, 0.566, 0.081, 0.199, 0.05, 0.042, gold, 'metal');
    }
    if (!wide) {
      f(0, 0.578, 0.128, 0.145, 0.145, 0.048, gold, 'metal', { geometry: hoop });
      notice(counter(a), 0.686, 0.536, 0.424, 0.381, 0.464, -0.083);
    }
  } else {
    const motif = name === 'tallow' ? 'candle' : name === 'ferryman' ? 'anchor' : 'bottle';
    const color = name === 'tallow' ? red : name === 'ferryman' ? blue : teal;
    f(0, 0.547, 0.047, 0.459, 0.107, 0.459, color, motif, { ...disc, detail: name === 'tallow' ? 2 : 1 });
    for (const s of sides) f(s * 0.321, 0.555, 0.029, 0.063, 0.612, 0.073, oak);
    const side = counter(a);
    for (const s of sides) side(s * 0.91, 0.534, 0.442, 0.075, 0.624, 0.066, color, 'cloth');
  }
}

// From the street the rear doorway frames the route out. Keep all colour
// on the lintel, and leave the entire 2.62 m opening underneath unobstructed.
function rearDoor(a, name) {
  const z = -a.halfD + a.wall;
  function put(x, y, v, w, h, d, c, m = 'wood', opt) {
    a.trim(a.id + '/ground-back-header', x, y, z + v, w, h, d, c, m, { detail: 2, trim: true, ...opt });
  }
  if (['tailor', 'weaver', 'dyer', 'leather'].includes(name)) {
    const colors = { tailor: [red, linen], weaver: [teal, gold], dyer: [blue, red], leather: [0x86412a, 0xba814c] }[name];
    put(0, 3.109, 0.048, 2.185, 0.087, 0.107, oak);
    put(0, 2.973, 0.079, 1.9, 0.244, 0.048, colors[0], 'cloth');
    for (let i = -2; i <= 2; i++) {
      const col = colors[Math.abs(i) % 2];
      put(i * 0.38, 2.772, 0.079, 0.371, 0.166, 0.048, col, 'cloth', { geometry: wedge, roll: Math.PI });
    }
  } else if (name === 'ferryman') {
    for (const s of sides) {
      put(0, 2.931, 0.056, 1.78, 0.063, 0.071, pine, 'wood', { roll: s * 0.209 });
      put(s * 0.811, 3.103, 0.071, 0.383, 0.139, 0.089, linen, 'plank', { roll: s * 0.209 });
    }
    put(0, 2.963, 0.122, 0.507, 0.084, 0.507, blue, 'anchor', disc);
  } else if (name === 'canary' || name === 'grocer' || name === 'eastgate' || name === 'candle' || name === 'tallow') {
    const color = name === 'canary' || name === 'grocer' ? teal : name === 'eastgate' ? blue : red;
    put(0, 2.976, 0.061, 1.982, 0.101, 0.137, oak);
    for (const s of sides) {
      put(s * 0.779, 2.91, 0.142, 0.242, 0.283, 0.183, name === 'candle' ? 0xfe8a35 : 0xebaf51, 'lantern', { light: false });
      put(s * 0.779, 3.067, 0.125, 0.287, 0.046, 0.235, iron, 'metal');
      put(s * 0.779, 2.757, 0.138, 0.277, 0.047, 0.228, iron, 'metal');
    }
    put(0, 2.978, 0.134, 0.444, 0.056, 0.444, color, 'emblem', disc);
  } else {
    const badge = { baker: 'loaf', books: 'book', spicer: 'bottle', inn: 'mug' }[name];
    const detail = name === 'baker' ? 1 : 2;
    put(0, 2.948, 0.052, 1.862, 0.262, 0.111, dark, 'panel', { detail });
    for (const s of sides) put(0.54 * s, 2.954, 0.121, 0.515, 0.037, 0.038, gold, 'metal');
    put(0, 2.95, 0.154, 0.518, 0.103, 0.518, name === 'books' ? teal : red, badge, { ...disc, detail });
  }
}

const shops = { baker, tallow, tailor, weaver, dyer, canary, ferryman, books, spicer, candle, grocer, eastgate, inn, leather };
export function dressMarket(a) {
  if (!a.id.startsWith('bellbridge/')) return;
  const name = a.id.slice('bellbridge/'.length);
  if (!Object.hasOwn(shops, name)) return;
  shops[name](a);
  serviceEnd(a, name);
  rearDoor(a, name);
}
