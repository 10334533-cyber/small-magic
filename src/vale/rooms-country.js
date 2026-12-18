// Ground-floor trades for the three Academy houses and four valley homes.
// Coordinates on a work surface are measured from its centre. +X faces the
// aisle on either floor plan. All pieces follow an existing solid owner.
import { framedView } from './architecture-art.js';
import { drum, hoop, orb, wedge } from './buildings-kit.js';
import { pot } from './architecture-ivy.js';
import { bedCoverlet } from './rooms-bedding.js';

const ink = '#383341',
  oak = '#70412b',
  honey = '#c58342',
  gold = '#eab85e',
  flax = '#f6d397',
  wax = '#b13228',
  pine = '#304e47',
  sage = '#719342',
  steel = '#a9bab2';
const round = { geometry: drum },
  ball = { geometry: orb },
  horizontal = { geometry: drum, pitch: Math.PI / 2 },
  medallion = { geometry: drum, roll: Math.PI / 2 };

function fixture(a, name, x, y, z, hand = a.stairSide) {
  const parent = a.id + '/' + name;
  return (u, v, t, w, h, d, color, mat = 'wood', detail = 2, opts = {}) => {
    const { yaw = 0, roll = 0 } = opts;
    a.trim(parent, hand * (x + u), y + v, z + t, w, h, d, color, mat, {
      trim: true,
      detail,
      ...opts,
      yaw: hand * yaw,
      // The painted roundels use local X as up, even on mirrored lots.
      roll: opts === medallion ? roll : hand * roll,
    });
  };
}

// Strokes and roundels face into the room from the solid front side bay.
function stroke(panel, z, y, z1, y1, w, color, detail = 2, x = 0.078) {
  panel(x, (y + y1) * 0.5, (z + z1) * 0.5, 0.012, w, Math.hypot(z - z1, y - y1), color, 'plain', detail, {
    pitch: -Math.atan2(y1 - y, z1 - z),
  });
}
function circle(panel, x, y, z, diameter, color, detail = 2, mat = 'plain') {
  panel(x - 0.02, y, z, diameter, 0.058, diameter, color, mat, detail, medallion);
}
function deskCloth(table, color) {
  table(-0.451, 0.005, 0.037, 0.337, 0.012, 1.711, color, 'cloth');
  table(-0.451, -0.117, 0.886, 0.337, 0.247, 0.021, color, 'cloth');
  table(-0.451, -0.201, 0.899, 0.314, 0.024, 0.009, flax, 'cloth', 3);
}
function quill(table, shade) {
  table(0.46, 0.052, 0.54, 0.143, 0.103, 0.143, ink, 'glass', 2, round);
  table(0.46, 0.108, 0.54, 0.088, 0.034, 0.088, gold, 'metal', 2, round);
  table(0.46, 0.27, 0.603, 0.014, 0.334, 0.014, flax, 'wood', 2, { pitch: 0.39 });
  table(0.46, 0.384, 0.655, 0.047, 0.272, 0.074, shade, 'cloth', 2, { ...ball, pitch: 0.39 });
}
function bottle(on, x, y, z, h, tint, detail = 2) {
  const w = h * 0.42;
  on(x, y + h * 0.346, z, w, h * 0.692, w, tint, 'glass', detail, round);
  on(x, y + h * 0.82, z, w * 0.51, h * 0.36, w * 0.51, tint, 'glass', detail, round);
  on(x, y + h * 0.96, z, w * 0.6, h * 0.075, w * 0.6, gold, 'metal', 3, round);
  on(x, y + h * 0.394, z, w + 0.009, h * 0.25, w + 0.009, flax, 'cloth', 3, round);
}
function scroll(on, x, y, z, cord) {
  on(x, y, z, 0.104, 0.507, 0.104, flax, 'cloth', 2, horizontal);
  on(x, y, z, 0.111, 0.067, 0.111, cord, 'cloth', 2, horizontal);
  on(x, y, z + 0.256, 0.056, 0.013, 0.056, oak, 'wood', 3, horizontal);
}

// A diagram of planetary orbits, with a matching brass armillary above the books.
function scholars({ panel: p, table: t, shelves: s }) {
  p(0.028, 0, 0, 0.062, 1.48, 2.17, '#27395d', 'cloth', 1);
  for (const k of [-1, 1]) {
    p(0.064, 0.746 * k, 0, 0.086, 0.083, 2.32, honey, 'wood', 1);
    p(0.057, 0, k * 1.098, 0.07, 1.428, 0.056, gold, 'metal');
  }
  p(0.074, 0, 0, 1.917, 0.877, 0.024, gold, 'metal', 1, { geometry: hoop, yaw: Math.PI / 2, roll: 0.21 });
  p(0.076, 0, 0, 1.134, 0.632, 0.025, '#b3cfce', 'metal', 1, { geometry: hoop, yaw: Math.PI / 2, roll: -0.43 });
  circle(p, 0.097, 0, 0, 0.342, '#fac05e', 1, 'metal');
  circle(p, 0.112, 0.025, -0.032, 0.23, '#ffde86', 2, 'metal');
  for (const [z, y, r, c] of [
    [0.876, -0.287, 0.184, '#85c3ce'],
    [-0.747, 0.379, 0.118, '#e29155'],
    [0.277, 0.191, 0.106, flax],
  ])
    circle(p, 0.105, y, z, r, c, 1);
  for (const [u, v] of [
    [-0.93, -0.32],
    [-0.782, -0.45],
    [-0.647, -0.336],
    [-0.486, -0.51],
    [0.931, 0.473],
    [0.69, 0.463],
    [0.559, 0.335],
  ]) {
    p(0.07, v, u, 0.013, 0.061, 0.061, flax, 'metal', 3, { pitch: 0.785 });
  }
  // The far edge of the table is narrow enough for a bound chart and a compass.
  t(-0.451, 0.013, 0.02, 0.322, 0.026, 1.273, '#314760', 'cloth');
  t(-0.45, 0.035, 0.277, 0.297, 0.021, 0.568, flax, 'vellum');
  t(-0.451, 0.054, -0.26, 0.262, 0.055, 0.262, gold, 'metal', 2, round);
  t(-0.451, 0.087, -0.26, 0.204, 0.015, 0.204, ink, 'plain', 2, round);
  t(-0.451, 0.101, -0.26, 0.023, 0.018, 0.183, '#f48149', 'metal', 3, { yaw: 0.52 });
  quill(t, flax);
  s(0, 0.052, 0.33, 0.356, 0.104, 0.356, honey, 'wood', 2, round);
  s(0, 0.199, 0.33, 0.076, 0.268, 0.076, gold, 'metal', 2, round);
  s(0, 0.393, 0.33, 0.337, 0.337, 0.337, '#41717e', 'glass', 2, ball);
  s(0, 0.393, 0.33, 0.5, 0.5, 0.037, gold, 'metal', 2, { geometry: hoop, yaw: 1.19 });
  s(0, 0.393, 0.33, 0.431, 0.431, 0.039, gold, 'metal', 3, { geometry: hoop, pitch: 1.18 });
  for (let i = 0; i < 3; i++) scroll(s, i === 2 ? 0 : i * 0.112 - 0.056, i === 2 ? 0.155 : 0.055, -0.414, '#34527a');
}

// The fellows are collecting specimens. Two pressed branches echo the living
// plant on the bookcase, with a smaller cutting in the notebook below.
function fellows({ panel: p, table: t, shelves: s }) {
  p(0.04, 0.793, 0, 0.084, 0.076, 2.252, oak, 'wood', 1);
  for (const k of [-1, 1]) {
    const u = k * 0.527;
    p(0.034, 0.045, u, 0.044, 1.399, 0.894, k > 0 ? '#eec482' : '#e7cf9d', 'cloth', 1);
    p(0.049, -0.652, u, 0.074, 0.057, 0.997, honey, 'wood', 2);
    p(0.063, 0.063, u, 0.012, 0.908, 0.027, pine, 'plain', 1, { pitch: k * 0.096 });
    for (let i = 0; i < 5; i++) {
      const side = (i % 2 ? 1 : -1) * k;
      const v = -0.313 + i * 0.167;
      p(
        0.081,
        v + 0.089,
        u + side * 0.123 + v * 0.096 * k,
        0.036,
        0.122,
        0.329,
        k < 0 ? (i % 2 ? sage : '#497045') : i % 2 ? '#9a992f' : '#96543a',
        'grass',
        i === 2 ? 1 : 2,
        { ...ball, pitch: -side * 0.58 },
      );
    }
    circle(p, 0.107, 0.529, u + k * 0.043, 0.166, k < 0 ? '#d17838' : '#914746', 1);
    p(0.075, -0.528, u, 0.017, 0.091, 0.442, '#b59360', 'vellum', 3);
    for (const i of [-1, 1]) p(0.079, 0.722, u + i * 0.319, 0.066, 0.152, 0.059, gold, 'wood', 3);
  }
  deskCloth(t, '#3c705a');
  t(0.454, 0.012, 0.287, 0.321, 0.024, 0.59, flax, 'vellum');
  t(0.46, 0.033, 0.266, 0.013, 0.012, 0.408, pine, 'plain', 3, { yaw: 0.14 });
  for (let j = 0; j < 3; j++)
    t(0.453 + (j === 1 ? -0.049 : 0.053), 0.043, 0.169 + 0.09 * j, 0.137, 0.017, 0.063, sage, 'grass', 3, {
      ...ball,
      yaw: j === 1 ? 0.721 : -0.64,
    });
  bottle(t, -0.451, 0.013, -0.37, 0.417, '#417b6c');
  s(0, 0.154, -0.285, 0.435, 0.308, 0.435, '#b86642', 'clay', 1, { geometry: pot });
  for (const k of [-2, -1, 0, 1, 2])
    s(0, 0.417 + 0.085 * (2 - Math.abs(k)), -0.285 + k * 0.107, 0.189, 0.487, 0.164, k % 2 ? '#899839' : '#4d813e', 'grass', 2, {
      ...ball,
      pitch: k * 0.483,
    });
  bottle(s, 0, 0, 0.267, 0.47, '#bb773c');
  bottle(s, 0, 0, 0.555, 0.335, pine);
}

// A hanging seal and two signed writs overlook a table of documents.
function rectory({ panel: p, table: t, shelves: s }) {
  const red = '#86334a';
  p(0.032, 0.121, 0, 0.054, 1.531, 0.894, red, 'cloth', 1);
  p(0.035, -0.812, 0, 0.901, 0.356, 0.054, red, 'cloth', 1, { geometry: wedge, yaw: Math.PI / 2, roll: Math.PI });
  p(0.059, 0.889, 0, 0.092, 0.073, 1.218, gold, 'metal', 1);
  p(0.071, 0.206, 0, 0.61, 0.037, 0.61, '#a86035', 'emblem', 1, medallion);
  for (const k of [-1, 1]) {
    p(0.064, 0.083, k * 0.397, 0.019, 1.408, 0.024, gold, 'metal');
    p(0.039, 0.012, k * 0.847, 0.079, 0.748, 0.457, '#f7d397', 'vellum', 1, { pitch: 0.04 * k });
    for (const e of [-1, 1]) p(0.063, 0.361 * e, k * 0.848, 0.062, 0.058, 0.534, flax, 'wood');
    p(0.069, -0.302, k * 0.916, 0.018, 0.198, 0.065, red, 'cloth');
    circle(p, 0.088, -0.257, k * 0.916, 0.105, wax, 1);
  }
  deskCloth(t, red);
  t(0.456, 0.01, 0.067, 0.322, 0.019, 0.539, flax, 'vellum', 1);
  t(0.465, 0.029, -0.089, 0.116, 0.021, 0.11, wax, 'cloth', 2, round);
  t(0.466, 0.043, -0.089, 0.072, 0.014, 0.072, honey, 'metal', 3, round);
  quill(t, '#f6e6c1');
  for (let i = 0; i < 2; i++) scroll(t, -0.45, 0.066, (i - 0.5) * 0.64, red);
  // Two rows of labelled document drawers, one pulled forward.
  s(0, 0.262, -0.041, 0.421, 0.524, 1.518, oak, 'panel', 1);
  for (const row of [0, 1])
    for (const col of [-1, 0, 1]) {
      const x = 0.226 + (row === 1 && col === -1 ? 0.089 : 0),
        y = 0.141 + row * 0.239,
        z = -0.041 + 0.489 * col;
      s(x, y, z, 0.226, 0.214, 0.464, honey, 'wood');
      s(x + 0.119, y, z, 0.029, 0.09, 0.227, flax, 'vellum', 3);
      s(x + 0.141, y - 0.04, z, 0.081, 0.062, 0.066, ink, 'metal', 3, ball);
    }
}

// The cabins and farmhouses have a bed tucked opposite the hearth. The
// folded coverlet stays within its footprint, clear of the foot passage.
function coverlet(b, color, thread) {
  bedCoverlet((x, y, z, w, h, d, tint, mat, opts) => b(x, y - 0.685, z, w, h, d, tint, mat, opts.detail, opts), color, thread);
}

// The far wall uses X as its normal. Rotate the canvas and its frame
// together so the short side stays flush against the plaster.
function landscape(panel, subject) {
  const view = (x,y,z,w,h,d,color,mat,opts) =>
    panel(z,y,-x,w,h,d,color,mat,opts.detail,{yaw: Math.PI/2});
  framedView(view, subject, 0, 1.5, oak);
}

// A chalk elevation of the timber truss, dimensions and a tally of the logs.
function foreman({ panel: p, table: t, mantel: m, bed: b, bedside: q, opposite: f }) {
  const chalk = '#f8dea8';
  p(0.03, 0, 0, 0.067, 1.366, 2.192, '#2b4a48', 'plain', 1);
  for (const k of [-1, 1]) {
    p(0.056, 0.698 * k, 0, 0.107, 0.087, 2.317, honey, 'wood', 1);
    p(0.064, 0, k * 1.119, 0.086, 1.36, 0.075, honey, 'wood');
  }
  stroke(p, -0.978, 0.012, -0.227, 0.416, 0.033, chalk, 1);
  stroke(p, -0.227, 0.416, 0.514, 0.012, 0.033, chalk, 1);
  stroke(p, -0.894, 0.033, 0.447, 0.033, 0.024, chalk, 1);
  for (const k of [-1, 1]) {
    const u = -0.22 + k * 0.596;
    stroke(p, u, 0.07, u, -0.361, 0.026, chalk, 1);
    stroke(p, u, -0.173, u - k * 0.229, 0.03, 0.022, chalk);
    stroke(p, u, -0.422, u, -0.535, 0.019, chalk, 3);
  }
  stroke(p, -0.22, 0.39, -0.22, 0.026, 0.025, chalk);
  stroke(p, -0.912, -0.479, 0.47, -0.479, 0.019, chalk, 3);
  stroke(p, 0.584, 0.561, 0.584, -0.568, 0.019, '#c5b177');
  for (const row of [0.343, -0.055]) {
    for (let i = 0; i < 4; i++) stroke(p, 0.709 + 0.07 * i, row - 0.099, 0.718 + 0.07 * i, row + 0.099, 0.022, chalk, 2);
    stroke(p, 0.668, row - 0.078, 0.98, row + 0.087, 0.025, chalk, 2);
  }
  p(0.108, -0.68, -0.412, 0.175, 0.036, 0.979, oak);
  p(0.143, -0.637, -0.274, 0.032, 0.038, 0.184, chalk, 'plain', 3);
  t(-0.414, 0.011, -0.07, 0.396, 0.024, 1.215, flax, 'vellum', 1);
  t(-0.499, 0.044, 0.046, 0.058, 0.041, 1.069, honey);
  for (let i = 0; i < 9; i++) t(-0.485, 0.067, i * 0.109 - 0.385, 0.029, 0.007, 0.014, ink, 'plain', 3);
  t(0.393, 0.023, 0.243, 0.073, 0.042, 0.719, steel, 'metal');
  t(0.514, 0.023, 0.577, 0.236, 0.042, 0.064, steel, 'metal');
  // A pair of billets drying on the stone mantel.
  for (const i of [0, 1, 2]) m(0.533, 0.058 + 0.109 * i, 0.043, 0.217, 0.112, 1.178, i === 1 ? honey : '#aa693b', 'wood');
  q(0.045, 0.041, -0.072, 0.098, 0.796, 1.097, oak, 'panel');
  for (const i of [-1, 0, 1]) {
    q(0.102, 0.015, i * 0.33 - 0.058, 0.026, 0.439, 0.27, i === 0 ? '#e8b267' : flax, 'vellum', 2, { pitch: i * 0.106 });
    circle(q, 0.135, 0.228, i * 0.33 - 0.058, 0.058, wax, 3);
  }
  coverlet(b, '#385866', '#dfb964');
  landscape(f, 'stream');
}

// The long saw and two hand tools hang flat against the planked side wall.
// A jack plane sits on a fresh shaving with its iron tilted toward the tote.
function timber({ panel: p, table: t, bed: b, bedside: q, mantel: m, opposite: f }) {
  p(0.033, 0.467, 0, 0.068, 0.216, 2.275, honey, 'wood', 1);
  p(0.029, -0.147, 0, 0.063, 0.138, 2.234, oak, 'wood', 2);
  for (const u of [-0.744, -0.118, 0.47, 0.864]) circle(p, 0.092, 0.454, u, 0.079, ink, 2, 'metal');
  p(0.087, -0.042, -0.708, 0.039, 1.128, 0.217, steel, 'metal', 1, { pitch: 0.065 });
  p(0.092, 0.566, -0.748, 0.091, 0.292, 0.372, oak, 'wood', 1, { pitch: 0.065 });
  p(0.139, 0.571, -0.751, 0.022, 0.127, 0.21, '#372920', 'plain', 2);
  for (let j = 0; j < 9; j++)
    p(0.083, 0.334 - 0.103 * j, -0.576 - 0.0067 * j, 0.035, 0.056, 0.069, steel, 'metal', 3, { pitch: 0.785 });
  // Adze and mallet.
  p(0.105, -0.009, -0.119, 0.076, 1.084, 0.084, honey, 'wood', 1, { pitch: -0.147 });
  p(0.122, 0.398, -0.058, 0.129, 0.195, 0.429, ink, 'metal', 1);
  p(0.131, 0.343, 0.097, 0.126, 0.275, 0.184, steel, 'metal', 2, { pitch: 0.228 });
  p(0.111, 0.017, 0.628, 0.078, 0.902, 0.082, honey, 'wood', 1, { pitch: 0.15 });
  p(0.125, 0.358, 0.678, 0.155, 0.262, 0.548, '#b56a37', 'wood', 1, { pitch: 0.15 });
  for (const k of [-1, 1]) p(0.125, 0.358 - k * 0.028, 0.678 + k * 0.19, 0.169, 0.277, 0.038, ink, 'metal', 2, { pitch: 0.15 });
  for (const u of [0.061, 0.228, 0.395]) {
    p(0.087, -0.689, u, 0.062, 0.371, 0.064, honey, 'wood', 2);
    p(0.084, -0.396, u, 0.038, 0.236, 0.053, steel, 'metal', 2);
  }
  p(0.103, -0.522, 0.228, 0.116, 0.093, 0.464, oak);
  t(-0.401, 0.044, -0.003, 0.376, 0.091, 1.579, '#dfa969', 'wood');
  t(0.39, 0.06, 0.279, 0.221, 0.123, 0.646, honey, 'wood', 1);
  t(0.39, 0.023, 0.279, 0.232, 0.051, 0.656, ink, 'metal');
  t(0.39, 0.168, 0.273, 0.169, 0.22, 0.05, steel, 'metal', 1, { pitch: 0.73 });
  t(0.39, 0.164, 0.066, 0.098, 0.154, 0.106, oak, 'wood', 2, { pitch: -0.237 });
  t(0.39, 0.26, 0.042, 0.147, 0.086, 0.164, oak, 'wood', 2, ball);
  t(0.39, 0.183, 0.492, 0.101, 0.133, 0.101, oak, 'wood', 2, ball);
  for (let j = 0; j < 3; j++)
    t(-0.39, 0.145, -0.204 + j * 0.246, 0.113, 0.113, 0.044, flax, 'wood', 3, { geometry: hoop, yaw: j * 0.82 });
  // A patched work apron left on its peg.
  q(0.037, 0.573, 0, 0.086, 0.111, 1.148, oak);
  q(0.092, 0.493, 0, 0.132, 0.096, 0.106, ink, 'metal');
  for (const k of [-1, 1]) q(0.08, 0.342, k * 0.113, 0.038, 0.415, 0.06, oak, 'cloth', 2, { pitch: -k * 0.6 });
  q(0.055, -0.186, 0, 0.063, 0.923, 0.611, '#ce8048', 'cloth');
  q(0.097, -0.356, 0, 0.037, 0.241, 0.427, '#86482e', 'cloth', 3);
  m(0.53, 0.102, 0.391, 0.211, 0.203, 0.211, ink, 'metal', 2, round);
  m(0.53, 0.216, 0.391, 0.229, 0.052, 0.229, honey, 'wood', 3, round);
  coverlet(b, '#8e4532', '#e2ae71');
  landscape(f, 'evening');
}

function apple(on, x, y, z, r, pigment, detail = 2) {
  on(x, y, z, 2 * r, 1.87 * r, 2 * r, pigment, 'cloth', detail, ball);
  on(x, y + r, z, 0.014, 0.071, 0.014, oak, 'wood', 3, { pitch: 0.28 });
  on(x, y + r + 0.013, z + 0.042, 0.062, 0.024, 0.108, sage, 'grass', 3, { ...ball, pitch: -0.29 });
}
function cottage({ table: t, panel: p, bed: b, bedside: q, mantel: m, opposite: f }) {
  // A shallow ceramic bowl, piled toward the centre so the candle stays clear.
  const hues = ['#d83927', '#eb952d', '#9eb43c'];
  t(0.365, 0.075, 0.318, 0.469, 0.15, 0.469, '#4b7765', 'clay', 1, { geometry: pot });
  for (let j = 0; j < 5; j++) {
    const phi = (2 * Math.PI * j) / 5;
    apple(t, 0.365 + Math.sin(phi) * 0.124, 0.184, 0.318 + Math.cos(phi) * 0.124, 0.075, hues[j % 3], j % 2 ? 2 : 1);
  }
  apple(t, 0.365, 0.293, 0.318, 0.089, hues[0]);
  deskCloth(t, '#973932');
  t(-0.439, 0.102, 0.177, 0.286, 0.178, 0.624, '#dda04b', 'crust', 2, ball);
  // A kitchen rail, with the bowl of each pan facing the fire.
  p(0.046, 0.473, 0, 0.102, 0.153, 2.203, '#aa6738', 'wood', 1);
  for (const [z, r, c] of [
    [-0.72, 0.259, '#e38746'],
    [0, 0.347, '#efb853'],
    [0.741, 0.226, '#e7954b'],
  ]) {
    const tier = z === 0 ? 2 : 1;
    p(0.096, 0.257, z, 0.057, 0.576, 0.078, ink, 'metal', tier);
    circle(p, 0.136, -0.128, z, 2 * r, c, tier, 'metal');
    circle(p, 0.151, -0.128, z, 2 * r - 0.089, '#ac552d', 2, 'metal');
    circle(p, 0.141, 0.49, z, 0.058, gold, 3, 'metal');
  }
  for (let j = 0; j < 3; j++) {
    const z = (j - 1) * 0.333;
    m(0.531, 0.137, z, 0.247, 0.274, 0.247, j === 1 ? '#ad482a' : '#91472e', 'clay', 2, { geometry: pot });
    m(0.531, 0.296, z, 0.256, 0.058, 0.256, j === 1 ? flax : '#e79545', 'cloth', 2, round);
  }
  q(0.036, 0.021, 0.024, 0.074, 0.991, 0.833, '#6b874f', 'rug');
  q(0.081, 0.531, 0.024, 0.092, 0.069, 1.003, oak);
  q(0.092, 0.047, 0.024, 0.426, 0.051, 0.426, '#ab4a37', 'apple', 2, medallion);
  coverlet(b, '#dba44e', '#fff0bd');
  landscape(f, 'hayfields');
}
function press({ table: t, panel: p, bed: b, bedside: q, mantel: m, opposite: f }) {
  // A retired cask end, with its iron hoop, cooper's mark and brass spigot.
  p(0.049, 0.139, -0.16, 1.454, 0.104, 1.454, '#a86735', 'plank', 1, medallion);
  p(0.111, 0.139, -0.16, 1.44, 1.44, 0.054, ink, 'metal', 1, { geometry: hoop, yaw: Math.PI / 2 });
  for (let j = 0; j < 10; j++) {
    const angle = j * Math.PI * 0.2;
    circle(p, 0.147, 0.139 + Math.sin(angle) * 0.691, -0.16 + Math.cos(angle) * 0.691, 0.047, honey, 3, 'metal');
  }
  p(0.115, 0.269, -0.16, 0.527, 0.035, 0.527, '#91332a', 'apple', 1, medallion);
  circle(p, 0.127, -0.287, -0.16, 0.213, ink, 2, 'metal');
  p(0.163, -0.287, -0.16, 0.12, 0.131, 0.12, gold, 'metal', 1, medallion);
  p(0.204, -0.357, -0.16, 0.086, 0.154, 0.086, gold, 'metal', 1, round);
  p(0.186, -0.197, -0.16, 0.063, 0.161, 0.064, gold, 'metal');
  p(0.186, -0.112, -0.16, 0.07, 0.054, 0.235, oak);
  p(0.035, 0.048, 0.841, 0.074, 1.11, 0.324, flax, 'vellum');
  for (const k of [-1, 1]) p(0.074, 0.587 * k + 0.048, 0.841, 0.091, 0.069, 0.415, honey);
  deskCloth(t, '#c69145');
  for (const [i, z] of [-0.56, -0.137, 0.26, 0.612].entries()) {
    bottle(t, -0.441, 0.001, z, i % 2 ? 0.43 : 0.516, i % 2 ? '#ab582c' : '#335e4e', i % 2 ? 2 : 1);
  }
  t(0.421, 0.018, 0.217, 0.356, 0.037, 0.572, flax, 'vellum');
  t(0.441, 0.049, 0.399, 0.078, 0.033, 0.112, wax, 'cloth', 3, round);
  q(0.041, 0.125, 0.128, 0.089, 0.912, 1.146, '#5d7a5e', 'cloth');
  for (let i = 0; i < 3; i++)
    q(0.096, 0.128, 0.129 + 0.331 * (i - 1), 0.035, 0.529, 0.252, '#ebc381', 'vellum', 3, { pitch: i * 0.057 - 0.069 });
  bottle(m, 0.535, 0, 0.354, 0.458, '#6f913f');
  bottle(m, 0.531, 0, -0.227, 0.62, pine);
  coverlet(b, '#476963', '#ffde89');
  landscape(f, 'harbour');
}

const rooms = {
  'academy/scholars': scholars,
  'academy/fellows': fellows,
  'academy/rectory': rectory,
  'copper/foreman': foreman,
  'copper/timber': timber,
  'cider/cottage': cottage,
  'cider/press': press,
};

export function dressCountry(a) {
  const dress = rooms[a.id];
  if (!dress) return;
  const k = a.stairSide,
    wallX = a.wall - a.halfW;
  dress({
    table: fixture(a, 'table', 1.548 - a.halfW, 0.85, 1.45),
    panel: fixture(a, 'side-0-' + -k + '-1', wallX, 1.934, 2.393),
    opposite: fixture(a, 'side-0-' + k + '-1', wallX, 1.926, 2.479, -k),
    shelves: fixture(a, 'shelves', 0.66 - a.halfW, 2.34, 1.74 - a.halfD),
    mantel: fixture(a, 'hearth', 0.98 - a.halfW, 2.139, 1.74 - a.halfD),
    bed: fixture(a, 'bed', a.halfW - 1.06, 0.685, 1.64 - a.halfD),
    bedside: fixture(a, 'side-0-' + k + '--1', wallX, 1.93, 1.64 - a.halfD, -k),
  });
}
