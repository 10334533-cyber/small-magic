// The writing cabinet is already solid. All the joinery and tools below are
// small trim on that one owner, measured from its centre in the writer's view.
// The existing lid spans ±0.775 across and ±0.62 deep, with its face at 0.96.
import { BufferGeometry, Float32BufferAttribute, TorusGeometry } from 'three';
import { drum, cap, orb } from './buildings-kit.js';

const sides = [-1, 1],
  basic = { detail: 1 },
  fine = { detail: 3 },
  round = { geometry: drum },
  circle = { geometry: drum, pitch: Math.PI / 2 },
  pin = { roll: Math.PI / 4, ...fine },
  drip = { geometry: cap, roll: Math.PI, ...fine },
  bead = { geometry: orb };
const brass = 0xe9af51,
  amber = 0xc4813a,
  brassOxide = 0x704729,
  black = 0x322329,
  ink = 0x211b29,
  copper = 0xc47140,
  flax = 0xffe7b7,
  wax = 0xab2631;
const finishes = {
  market: [0x70412e, 0x995137, 0xbc7746, 0x60352a, brass],
  spice: [0x62372c, 0x853e2b, 0xb45736, 0x4e3327, 0xf0b958],
  college: [0x70422e, 0x9f6744, 0xc28455, 0x503330, 0xeec167],
  harbour: [0x51362d, 0x6e3e2e, 0x93553a, 0x372f30, 0xe9ab61],
};

// One lighter hoop for all the 10 cm handles. The normal trim batches
// switch to the smaller mesh on Medium, and omit the rings entirely on Low.
let loop;
export function smallRing() {
  if (loop) return loop;
  const hoop = (sides, segments) => new TorusGeometry(0.455, 0.045, sides, segments).scale(1, 1, 1 / 0.09);
  const geometry = hoop(4, 10);
  geometry.qualityVariants = { medium: hoop(3, 8) };
  loop = { geometry };
  return loop;
}

function cabinet(f, a) {
  const port = a.style === 'port',
    college = a.style === 'academy',
    [post, rail, heart, foot, metal] = port
      ? finishes.harbour
      : college
        ? finishes.college
        : a.variant % 2
          ? finishes.market
          : finishes.spice;

  // Jointed stile, recessed side panel and small feet below the projecting
  // base rail. The narrow bands live inside the existing overhang.
  f(0, 0.132, 0, 1.531, 0.092, 1.212, foot, 'moulding', basic);
  f(0, 0.791, 0, 1.533, 0.084, 1.209, post, 'moulding');
  f(0, 0.814, 0, 1.543, 0.011, 1.234, port ? brassOxide : amber, 'metal', fine);
  for (const s of sides) {
    f(s * 0.693, 0.4, 0.553, 0.135, 0.797, 0.112, post, 'wood', basic);
    f(s * 0.693, 0.4, -0.553, 0.135, 0.797, 0.112, post, 'wood');
    f(s * 0.745, 0.476, 0, 0.024, 0.498, 0.918, rail, 'moulding');
    f(s * 0.758, 0.476, 0, 0.015, 0.392, 0.796, post, 'wood', fine);
    f(s * 0.693, 0.061, 0.546, 0.156, 0.122, 0.133, foot, 'wood');
    f(s * 0.693, 0.163, 0.545, 0.156, 0.037, 0.136, port ? black : amber, 'metal', fine);
    if (port) {
      // Patinated corner irons with copper pin heads.
      f(s * 0.694, 0.696, 0.605, 0.134, 0.134, 0.022, foot, 'metal');
      f(s * 0.694, 0.696, 0.615, 0.039, 0.039, 0.022, metal, 'metal', pin);
    }
  }
  // Broad lower drawer for ledgers. The college uses separate index drawers.
  function drawer(x, y, w, h, split) {
    f(x, y, 0.582, w, h, 0.036, rail, 'moulding', basic);
    f(x, y, 0.599, w - 0.083, h - 0.076, 0.021, heart, 'wood');
    const dx = split ? 0 : 0.376;
    for (const s of split ? [1] : sides) {
      const u = x + s * dx;
      const z = 0.611;
      f(u, y + 0.014, z, 0.153, 0.088, 0.017, brassOxide, 'metal');
      f(u, y + 0.017, z + 0.013, 0.091, 0.046, 0.049, metal, 'metal', basic);
      f(u, y - 0.026, z + 0.026, 0.098, 0.095, 0.021, metal, 'metal', smallRing());
      for (const e of sides) f(u + e * 0.056, y + 0.015, z + 0.012, 0.014, 0.014, 0.013, brass, 'metal', pin);
    }
    if (!split) {
      f(0, y, 0.613, 0.083, 0.013, 0.102, metal, 'metal', circle);
      f(0, y, 0.622, 0.016, 0.043, 0.01, black, 'plain', fine);
      f(0, y + 0.014, 0.622, 0.029, 0.011, 0.029, black, 'plain', { ...circle, ...fine });
    }
    if (college && split) {
      f(x, 0.71, 0.616, 0.23, 0.049, 0.017, brass, 'metal');
      f(x, 0.71, 0.626, 0.209, 0.038, 0.011, flax, 'vellum', fine);
    }
  }
  drawer(0, 0.338, 1.223, 0.284, false);
  const split = college || (!port && a.variant % 3 !== 0);
  if (split) for (const s of sides) drawer(0.31 * s, 0.62, 0.6, 0.234, true);
  else drawer(0, 0.62, 1.223, 0.234, false);
  // Rubbed edge on the lid, and a narrow leather writing pad under the page.
  f(0, 0.9605, 0.593, 1.492, 0.003, 0.014, 0xcb8a4b, 'wood', fine);
  f(-a.stairSide * 0.29, 0.963, 0, 0.438, 0.007, 0.606, port ? 0x244341 : college ? 0x463341 : 0x74332c, 'cloth', { yaw: -0.16 });
}

// A shallow saucer, curled finger loop and a few runs of old wax. The cap
// keeps the original light and attachment point even on the cheapest tier.
function candle(f, a) {
  const k = a.stairSide,
    u = k * 0.461,
    height = a.trade === 'wax' ? 0.329 : 0.226;
  f(u, 1.008 + height / 2, -0.381, 0.128, height + 0.102, 0.128, flax, 'cloth', { ...round, ...basic });
  f(u, 1.115 + height, -0.381, 0.091, 0.146, 0.091, 0xffac38, 'glow', { geometry: cap, light: true, ...basic });
  f(u, 0.976, -0.381, 0.271, 0.032, 0.271, amber, 'metal', round);
  f(u, 0.994, -0.381, 0.283, 0.018, 0.283, brass, 'metal', { ...round, ...fine });
  f(u, 1.003, -0.381, 0.247, 0.009, 0.247, brassOxide, 'metal', { ...round, ...fine });
  f(u, 1.02, -0.381, 0.165, 0.062, 0.165, brass, 'metal', round);
  f(u + k * 0.149, 1.034, -0.381, 0.111, 0.116, 0.044, brass, 'metal', smallRing());
  const top = 1.059 + height;
  f(u, top - 0.013, -0.381, 0.137, 0.027, 0.137, flax, 'cloth', round);
  f(u + 0.013 * k, top - 0.057, -0.322, 0.026, 0.135, 0.025, 0xffedcd, 'cloth', bead);
  f(u + 0.054 * k, top - 0.041, -0.349, 0.032, 0.082, 0.029, 0xffe4ab, 'cloth', drip);
  f(u - 0.026 * k, top - 0.031, -0.323, 0.032, 0.061, 0.026, 0xffecca, 'cloth', drip);
}

// Shared, notched feather with two angled vanes meeting along a curved rib.
// The rolled shaft and the visible centreline use one local coordinate frame.
let plume;
function feather() {
  if (plume) return plume;
  const positions = [],
    uv = [];
  const profile = [
    [-0.5, -0.04, 0.015],
    [-0.414, -0.193, 0.266],
    [-0.347, -0.113, 0.366],
    [-0.322, -0.31, 0.383],
    [-0.212, -0.4, 0.418],
    [-0.125, -0.443, 0.185],
    [-0.11, -0.415, 0.461],
    [0.041, -0.444, 0.465],
    [0.157, -0.177, 0.436],
    [0.178, -0.38, 0.427],
    [0.259, -0.302, 0.39],
    [0.317, -0.237, 0.211],
    [0.336, -0.214, 0.328],
    [0.427, -0.082, 0.214],
    [0.5, 0.059, 0.064],
  ];
  function vane(s, point) {
    const [y, left, right] = point;
    const mid = y * (y + 0.5) * 0.123;
    return [
      [mid, y, 0.29],
      [s < 0 ? left : right, y, -0.19],
    ];
  }
  function tri(a, b, c, shade) {
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) uv.push(shade, 0);
  }
  for (const s of sides)
    for (let i = 1; i < profile.length; i++) {
      const [A, B] = vane(s, profile[i - 1]),
        [C, D] = vane(s, profile[i]);
      const shade = (s === 1 ? 1 : 0.81) - (i % 3) * 0.033;
      tri(A, B, D, shade);
      tri(D, B, A, shade);
      tri(A, D, C, shade);
      tri(C, D, A, shade);
    }
  plume = new BufferGeometry();
  plume.setAttribute('position', new Float32BufferAttribute(positions, 3));
  plume.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  plume.computeVertexNormals();
  return plume;
}

function quill(f, x, v, k, dye) {
  f(x, 0.974, v, 0.162, 0.029, 0.162, brassOxide, 'metal', round);
  f(x, 1.032, v, 0.198, 0.151, 0.198, dye, 'clay', bead);
  f(x, 1.09, v, 0.115, 0.053, 0.115, dye, 'clay', round);
  f(x, 1.113, v, 0.138, 0.031, 0.138, brass, 'metal', round);
  f(x, 1.128, v, 0.1, 0.008, 0.1, ink, 'plain', round);
  const yaw = k * 0.435,
    roll = -k * 0.372;
  function along(t, w, h, d, color, mat, opts) {
    const dx = -Math.sin(roll) * t;
    f(x + dx * Math.cos(yaw), 1.118 + Math.cos(roll) * t, v - dx * Math.sin(yaw), w, h, d, color, mat, { yaw, roll, ...opts });
  }
  along(0.139, 0.014, 0.283, 0.016, 0xbc8941, 'wood');
  along(0.101, 0.023, 0.052, 0.023, brass, 'metal', { ...round, ...fine });
  along(0.263, 0.129, 0.293, 0.048, 0xfff1cc, 'baked', { geometry: feather() });
  // A raised line of pale keratin down the middle of the vane.
  const fx = 0.015 * Math.sin(yaw),
    fz = 0.015 * Math.cos(yaw);
  f(
    x + Math.cos(yaw) * -Math.sin(roll) * 0.249 + fx,
    1.118 + Math.cos(roll) * 0.249,
    v + Math.sin(roll) * Math.sin(yaw) * 0.249 + fz,
    0.009,
    0.237,
    0.007,
    0xe9c184,
    'wood',
    { yaw, roll, ...fine },
  );
  // A still-warm seal on the corner of the open page.
  f(-0.191 * k, 1, 0.179, 0.077, 0.015, 0.077, wax, 'cloth', { ...round, ...fine });
  f(-0.191 * k, 1.009, 0.179, 0.046, 0.007, 0.046, amber, 'metal', { ...round, ...fine });
}

export function writingTable(f, work, dye, a) {
  const k = a.stairSide;
  cabinet(f, a);
  candle(f, a);
  const x = -k * 0.47,
    v = 0.445;
  if (work === 'quill') quill(f, x, v, k, dye);
  else if (work === 'thread') {
    for (const s of sides) {
      const h = s < 0 ? 0.224 : 0.143,
        p = x + k * (0.108 + s * 0.118);
      f(p, 0.975, v, 0.191, 0.031, 0.191, brassOxide, 'wood', round);
      f(p, 0.984 + h / 2, v, 0.158, h, 0.158, s < 0 ? dye : brass, 'bolt', round);
      f(p, 0.994 + h, v, 0.19, 0.033, 0.19, brassOxide, 'wood', round);
      f(p, 1.012 + h, v, 0.051, 0.009, 0.051, black, 'plain', { ...round, ...fine });
    }
  } else if (work === 'cup') {
    f(x, 0.977, v, 0.184, 0.031, 0.184, brassOxide, 'metal', round);
    f(x, 1.087, v, 0.215, 0.217, 0.215, dye, 'clay', round);
    f(x, 1.192, v, 0.228, 0.026, 0.228, brass, 'metal', round);
    f(x, 1.205, v, 0.194, 0.011, 0.194, black, 'plain', round);
    f(x + k * 0.115, 1.093, v, 0.149, 0.159, 0.062, brass, 'metal', smallRing());
    f(x, 1.087, v + 0.106, 0.092, 0.016, 0.092, dye, 'emblem', {
      ...circle,
      yaw: Math.PI / 2,
      roll: Math.PI / 2,
      pitch: 0,
      ...fine,
    });
  } else if (work === 'scales') {
    // Leave the inner weighing pan clear of the rotated folios.
    const base = -k * 0.224,
      z = 0.51;
    f(base, 0.99, z, 0.248, 0.061, 0.175, brassOxide, 'moulding');
    f(base, 1.189, z, 0.039, 0.392, 0.039, amber, 'metal', round);
    f(base, 1.371, z, 0.609, 0.027, 0.045, brass, 'metal');
    f(base, 1.37, z + 0.019, 0.083, 0.039, 0.083, amber, 'metal', circle);
    f(base, 1.37, z + 0.039, 0.046, 0.013, 0.046, brass, 'metal', { ...circle, ...fine });
    for (const s of sides) {
      const u = base + 0.25 * s;
      for (const e of sides) f(u + e * 0.037, 1.273, z, 0.009, 0.21, 0.009, brassOxide, 'metal', { roll: e * 0.36 });
      f(u, 1.168, z, 0.183, 0.038, 0.181, copper, 'metal', round);
      f(u, 1.185, z, 0.196, 0.017, 0.193, brass, 'metal', { ...round, ...fine });
    }
  } else {
    f(x, 1.071, v, 0.264, 0.238, 0.251, dye, 'cloth', bead);
    f(x, 1.168, v, 0.145, 0.042, 0.145, brass, 'metal', round);
    f(x, 1.221, v, 0.189, 0.114, 0.181, dye, 'cloth', { geometry: cap, roll: Math.PI });
    for (const s of sides) {
      const u = x + k * (0.28 + 0.061 * s),
        h = s > 0 ? 0.157 : 0.081;
      f(u, 0.96 + h / 2, v, 0.108, h, 0.108, amber, 'metal', round);
      for (let j = 0; j < 3; j++) f(u, 0.954 + h - 0.025 * j, v, 0.115, 0.014, 0.115, brass, 'metal', { ...round, ...fine });
    }
  }
}
