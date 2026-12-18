// The observatory doubles as a working archive. Everything in the reading
// room shares the specimen, wall panel or stone tile that carries it.
import { drum, gold, hoop, iron, oak, PI, trim } from './buildings-kit.js';

const navy = 0x254568,
  velvet = 0x64405a,
  brass = 0xc48c49,
  chestnut = 0x814829,
  linen = 0xf4d598;
const near = { detail: 2 },
  circle = { geometry: drum, detail: 2 };

// The lower dial fits the central 2.8 m foundation tile. The pair of narrow
// rugs end either side of it so a blast can reveal individual missing tiles.
export function meridian(q, base) {
  const { add } = q;
  add(0, 0.005, 0, 2.726, 0.021, 2.726, navy, 'cloth', 'trim', trim(base, { geometry: drum, trim: true }));
  add(0, 0.019, 0, 2.631, 2.631, 0.016, brass, 'metal', 'trim', trim(base, { geometry: hoop, pitch: PI / 2, detail: 2 }));
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    add(
      1.171 * Math.sin(a),
      0.021,
      1.171 * Math.cos(a),
      i % 4 ? 0.041 : 0.089,
      0.014,
      i % 4 ? 0.127 : 0.268,
      gold,
      'metal',
      'trim',
      trim(base, { yaw: a, detail: 2 }),
    );
  }
  for (const k of [-1, 1]) {
    const owner = base + '/tile-2-' + (2 + k);
    add(0, 0.004, k * 2.8, 2.021, 0.018, 2.74, navy, 'rug', 'trim', trim(owner, { trim: true }));
    for (const side of [-1, 1])
      add(side * 0.938, 0.014, k * 2.8, 0.051, 0.013, 2.682, brass, 'cloth', 'trim', trim(owner, near));
  }
}

export function studyWall(panel, i) {
  // Dark timber above the plaster catches the ends of the radial ribs.
  panel(0, 5.746, 6.284, 3.382, 0.176, 0.167, oak, 'wood', near);
  if (i % 3 === 1) {
    // Pivoting brass brackets hold folding paper lights between windows.
    const u = -1.374;
    panel(u, 3.171, 6.247, 0.171, 0.465, 0.186, chestnut, 'wood');
    panel(u, 3.304, 6.013, 0.093, 0.081, 0.579, brass, 'metal');
    panel(u, 3.164, 5.771, 0.042, 0.331, 0.041, iron, 'metal');
    panel(u, 2.829, 5.771, 0.365, 0.461, 0.362, 0xffb854, 'paperlamp', { geometry: drum, light: true });
    for (const k of [-1, 1]) panel(u, 2.829 + 0.233 * k, 5.771, 0.377, 0.063, 0.377, brass, 'metal', circle);
    panel(u, 2.512, 5.771, 0.069, 0.143, 0.069, gold, 'metal', near);
  }
  if (i === 3 || i === 9) {
    // Two blue-and-wine hangings mark the east and west book bays.
    for (const k of [-1, 1]) {
      const u = k * 1.313;
      panel(u, 5.095, 6.142, 0.683, 0.078, 0.417, brass, 'metal');
      panel(u, 3.628, 6.156, 0.482, 2.878, 0.067, i === 3 ? navy : velvet, 'cloth', { trim: true });
      panel(u, 3.518, 6.106, 0.271, 0.271, 0.054, gold, 'metal', { ...near, roll: PI / 4 });
      panel(u, 3.52, 6.079, 0.144, 0.144, 0.031, 0xba7d42, 'metal', { ...near, roll: PI / 4 });
      for (const sign of [-1, 1]) panel(u + 0.193 * sign, 3.636, 6.118, 0.025, 2.848, 0.028, brass, 'metal', near);
      panel(u, 2.318, 6.117, 0.485, 0.074, 0.029, linen, 'cloth', near);
    }
  }
}

export function stacks(panel, i) {
  for (const k of [-1, 1]) {
    panel(k * 1.509, 0.886, 6.105, 0.118, 1.697, 0.473, oak, 'wood', near);
    panel(k * 1.509, 1.704, 6.092, 0.169, 0.117, 0.508, chestnut, 'wood', near);
  }
  panel(0, 0.094, 6.111, 3.159, 0.141, 0.475, 0x633f2c, 'wood', near);
  if (i !== 5 && i !== 7) return;
  const x = i === 5 ? -1.138 : 1.138;
  for (let j = 0; j < 3; j++) {
    panel(x, 1.835 + j * 0.093, 6.142, 0.537, 0.089, 0.362, j % 2 ? navy : velvet, 'bindingBack', near);
  }
  // Leather cases of charts stand against the closed part of this wall.
  for (let j = 0; j < 3; j++) {
    const u = -x + (j - 1) * 0.178,
      h = 0.456 + 0.134 * j;
    panel(u, 1.776 + h * 0.5, 6.111, 0.152, h, 0.149, j % 2 ? 0xaa6834 : 0xc1824e, 'wood', circle);
    panel(u, 1.776 + 0.836 * h, 6.111, 0.16, 0.052, 0.158, brass, 'metal', circle);
  }
}

export function readingBench(q, table, benches) {
  const { add } = q;
  const piece = (x, y, z, w, h, d, col, mat, options = {}) =>
    add(-3.8 + x, 1.133 + y, 0.24 + z, w, h, d, col, mat, 'trim', trim(table, options));
  // An open ledger with raised covers, gilt corner guards and a silk ribbon.
  piece(0, 0.036, 0.474, 1.164, 0.082, 0.508, velvet, 'cloth');
  for (const side of [-1, 1]) {
    piece(0.274 * side, 0.088, 0.474, 0.545, 0.081, 0.452, linen, 'vellum', { roll: -side * 0.105 });
    piece(0.525 * side, 0.087, 0.706, 0.109, 0.048, 0.041, gold, 'metal', near);
    piece(0.828 * side, 0.017, 0.02, 0.421, 0.041, 0.419, brass, 'metal', circle);
    piece(0.86 * side, 0.317, 0, 0.188, 0.018, 0.188, 0x653226, 'plain', circle);
    // Cast handles of the two brass cups next to the ledger.
    for (const lift of [0.101, 0.242]) piece(0.86 * side, lift, 0.165, 0.043, 0.036, 0.137, brass, 'metal', near);
    piece(0.86 * side, 0.171, 0.221, 0.043, 0.169, 0.036, brass, 'metal', near);
  }
  piece(0.001, 0.159, 0.503, 0.039, 0.018, 0.531, 0xae3d48, 'cloth', near);
  piece(0.001, 0.105, 0.761, 0.039, 0.154, 0.019, 0xae3d48, 'cloth', near);
  piece(0.013, 0.074, -0.452, 0.136, 1.188, 0.137, linen, 'cloth', { geometry: drum, roll: PI / 2 });
  piece(0.013, 0.076, -0.452, 0.146, 0.123, 0.148, velvet, 'cloth', { ...circle, roll: PI / 2 });
  piece(-0.733, 0.104, -0.475, 0.22, 0.219, 0.224, 0x26415b, 'glass', circle);
  piece(-0.733, 0.236, -0.475, 0.148, 0.089, 0.148, brass, 'metal', circle);
  piece(-0.77, 0.386, -0.475, 0.027, 0.407, 0.027, linen, 'wood', { roll: 0.244, detail: 2 });
  for (let j = 0; j < 4; j++)
    piece(-0.806 - j * 0.036, 0.522 + j * 0.044, -0.475, 0.143 - j * 0.018, 0.084, 0.032, 0xffebbf, 'cloth', {
      roll: 0.403,
      detail: 2,
    });
  // Upholstery and brass-bound corners leave with the original bench.
  for (const [i, owner] of benches.entries()) {
    const z = 0.24 + (i ? 1 : -1) * 1.29;
    add(-3.8, 0.641, z, 2.517, 0.077, 0.473, velvet, 'rug', 'trim', trim(owner, { trim: true }));
    for (const side of [-1, 1])
      add(-3.8 + 1.091 * side, 0.314, z, 0.082, 0.634, 0.492, brass, 'metal', 'trim', trim(owner, near));
  }
}

// The service side of the orrery shows its winding train. Opposing pairs
// of teeth share one brass bar beneath the wheel, out of the light.
export function windingCase(q, owner, x, y, z) {
  const face = (u, v, d, w, h, depth, c, m, opt = {}) =>
    q.add(x + u, y + v, z - d, w, h, depth, c, m, 'trim', trim(owner, { detail: 2, ...opt }));
  face(0, 0.831, 0.768, 1.042, 0.942, 0.092, oak, 'wood');
  face(0, 0.831, 0.814, 0.907, 0.805, 0.046, 0x342d31, 'plain');
  function wheel(u, v, r, n, phase, col) {
    for (let j = 0; j < n; j++) {
      face(u, v, 0.854, 0.063, r * 2.253, 0.048, col, 'metal', { roll: phase + (j * PI) / n });
    }
    const axis = { geometry: drum, pitch: PI / 2 };
    face(u, v, 0.874, 2 * r, 0.072, 2 * r, col, 'metal', axis);
    face(u, v, 0.909, 1.56 * r, 0.034, 1.56 * r, 0x81512e, 'metal', axis);
    face(u, v, 0.929, 0.147, 0.082, 0.147, gold, 'metal', axis);
  }
  wheel(-0.131, 0.94, 0.22, 6, 0.11, brass);
  wheel(0.178, 0.712, 0.151, 4, 0.415, gold);
}

export function ceilingDial(q, lid) {
  const { add } = q,
    n = trim(lid, near);
  add(0, 5.613, 0, 2.031, 0.07, 2.031, navy, 'plain', 'trim', { ...n, geometry: drum });
  add(0, 5.562, 0, 0.476, 0.092, 0.476, gold, 'metal', 'trim', { ...n, geometry: drum });
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    add(0.574 * Math.sin(a), 5.566, 0.574 * Math.cos(a), 0.063, 0.048, j % 3 ? 0.516 : 0.807, brass, 'metal', 'trim', {
      ...n,
      yaw: a,
    });
    add(4.916 * Math.sin(a), 5.944, 4.916 * Math.cos(a), 0.246, 0.277, 0.147, brass, 'metal', 'trim', { ...n, yaw: a });
  }
}
