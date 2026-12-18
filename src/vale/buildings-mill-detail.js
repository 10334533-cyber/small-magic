// Dressing follows the same destructible roof halves, panels and apron as
// the mill. Keep the frame open and the eastern flume clear for movement.
import { trailIvy } from './architecture-ivy.js';
import { drum, iron, PI, TAU } from './buildings-kit.js';

const nearby = { trim: true };
const close = { detail: 2 };
const fine = { detail: 3 };

// Folded copper sheets over the original tiled roof. The strip coordinates
// follow its slope so even the narrow highlights lie flush at both ends.
export function copperRoof(f, roofs, ridge) {
  const { block } = f;
  const slope = Math.atan2(3.26, 7.75);
  const width = Math.hypot(3.26, 7.75);
  const c = Math.cos(slope),
    s = Math.sin(slope);
  const palette = [0x72b19a, 0x86b79b, 0x92b698, 0x6da68f, 0x7ab5a1, 0x83ad91, 0x6eac97];
  for (const sign of [-1, 1]) {
    const roof = roofs[sign === -1 ? 0 : 1];
    const rolled = { roll: -sign * slope, trim: true };
    function sheet(start, end, z, d, offset, t, color, mat = 'copper', opts = rolled) {
      const u = (start + end) * 0.5;
      block(roof, sign * (c * u + s * offset), 9.45 - s * u + c * offset, z, end - start, t, d, color, mat, opts);
    }
    const strip = 15.24 / 13;
    for (let j = 0; j < 13; j++) {
      const z = (j - 6) * strip;
      const clasp = 2.65 + ((j * 5 + sign + 1) % 7) * 0.46;
      const paint = (j * 3 + sign + 1) % 7;
      sheet(0.29, clasp, z, strip - 0.014, 0.137, 0.035, palette[paint]);
      sheet(clasp + 0.028, width + 0.046, z, strip - 0.014, 0.137, 0.035, palette[(paint + 2) % 7]);
      // A darker crimp with a narrow line of unoxidized metal along its lip.
      const seam = z - strip * 0.5;
      sheet(0.24, width + 0.054, seam, 0.076, 0.167, 0.087, j % 4 === 1 ? 0x8c684f : 0x477969, 'metal');
      sheet(clasp - 0.034, clasp + 0.046, z, strip - 0.014, 0.157, 0.042, 0x517a68, 'metal', { ...rolled, ...close });
      sheet(width - 0.15, width + 0.09, z, strip - 0.027, 0.159, 0.044, j % 3 ? 0x76a084 : 0xb9895a, 'copper', {
        ...rolled,
        ...close,
      });
      sheet(0.34, width - 0.02, seam + 0.034, 0.023, 0.206, 0.026, 0xd5ad83, 'metal', { ...rolled, ...fine });
    }
    sheet(0.24, width + 0.054, 7.62, 0.088, 0.167, 0.087, 0x9c7550, 'metal');
    // Light catches the mullions against the existing dark vent.
    block(ridge, 0.876 * sign, 9.394, -0.35, 0.196, 0.115, 8.74, 0xb56334, 'wood', nearby);
    block(ridge, 0.898 * sign, 9.935, -0.35, 0.164, 0.09, 8.73, 0x97502d, 'wood', nearby);
    for (const z of [-4.35, -2.35, -0.35, 1.65, 3.65]) {
      block(ridge, 1.037 * sign, 9.956, z, 0.724, 0.051, 0.075, 0x496d5b, 'metal', { roll: -sign * 0.41, ...close });
    }
  }
  for (const end of [-1, 1]) {
    const z = -0.35 + 4.335 * end;
    block(ridge, 0, 9.728, z, 1.63, 0.496, 0.121, 0x3d2722, 'wood', nearby);
    for (const h of [9.616, 9.781, 9.948])
      block(ridge, 0, h, z + 0.083 * end, 1.69, 0.091, 0.164, 0x9f5f39, 'wood', { pitch: end * 0.24, ...close });
  }
  block(ridge, 0, 10.431, -0.35, 0.16, 0.149, 9.339, 0x8bb39c, 'copper', nearby);
}

// Only short trails cling to the drip edge. The first cluster faces the
// spray, followed by a few smaller offshoots toward the dry eastern side.
export function rainGarden(f, roofs) {
  const { block } = f;
  for (const [i, z, w, h] of [
    [0, 6.33, 1.23, 0.94],
    [0, 5.34, 0.89, 0.52],
    [0, -5.19, 1.12, 1.13],
    [1, 4.21, 0.83, 0.74],
    [1, -6.65, 0.93, 0.53],
  ]) {
    const sign = i ? 1 : -1,
      x = sign * 7.95,
      roof = roofs[i];
    trailIvy(block, roof, x, 6.294, z, w, h, sign * PI * 0.5, 0x769142);
    for (const side of [-1, 1]) {
      block(
        roof,
        x - sign * 0.092,
        6.28,
        z + side * w * 0.19,
        0.32,
        0.159,
        w * 0.64,
        side > 0 ? 0x86a142 : 0x617c3e,
        'grass',
        { geometry: drum, roll: -sign * 0.34, ...close },
      );
    }
  }
  // The wet corners wrap round the end grain of the bargeboards.
  for (const [sign, end, x] of [
    [-1, 1, 7.11],
    [-1, -1, 6.88],
    [1, 1, 6.94],
  ]) {
    const y = 9.48 - x * 0.421;
    const toward = end < 0 ? PI : 0;
    const roof = roofs[sign < 0 ? 0 : 1];
    block(roof, x * sign, y, 7.76 * end, 1.255, 0.135, 0.205, 0x647c39, 'grass', { roll: -sign * 0.397, ...close });
    for (const a of [-1, 1]) {
      const leaf = (parent, x, y, z, w, h, d, color, mat, settings) =>
        block(parent, x, y, z, w, h, d, color, mat, { ...settings, ...close });
      trailIvy(
        leaf,
        roof,
        (x + 0.211 * a) * sign,
        y - 0.082 * a,
        7.876 * end,
        0.642,
        a > 0 ? 0.602 : 0.932,
        toward,
        a > 0 ? 0x82a33d : 0x57753a,
      );
    }
  }
}

// Cleats, tapered corner shoes and pinned scarf joints sit against the
// existing posts. The little feet remain inside the stone plinth.
export function joinery(f, post, x, z) {
  const { block } = f;
  const face = Math.sign(z);
  block(post, x, 0.224, z, 1.003, 0.204, 0.994, 0xab9b82, 'stone', nearby);
  block(post, x, 0.623, z, 0.947, 0.121, 0.986, 0xc5b59c, 'stone', close);
  for (const sign of [-1, 1]) {
    const foot = x + sign * 0.311;
    block(post, foot, 1.343, z, 0.137, 0.726, 0.413, 0x7a422a, 'wood', { roll: sign * 0.123, ...close });
    block(post, x + sign * 0.185, 2.768, z + face * 0.276, 0.054, 3.049, 0.026, 0xad603c, 'wood', close);
    block(post, x + sign * 0.362, 5.586, z, 0.151, 0.547, 0.471, 0x6e3926, 'wood', { roll: -sign * 0.28, ...close });
  }
  for (const y of [1.04, 4.225, 5.92]) {
    block(post, x, y, z + face * 0.337, 0.112, 0.106, 0.063, 0x958770, 'metal', { roll: PI / 4, ...close });
  }
}

// A small sawmaker's badge on the two outer boards beside the wheel.
// Both blade and rivets stay flat against the panel when seen edge-on.
export function sawMark(f, panel, x, z) {
  const { block } = f;
  const sign = Math.sign(x);
  const face = x + sign * 0.116;
  for (const end of [-1, 1]) {
    const tip = z + 0.937 * end;
    block(panel, face, 1.142, tip, 0.111, 0.171, 1.53, 0x6c3721, 'wood', { pitch: end * 0.572 });
    for (const i of [-1, 1]) {
      block(panel, face + 0.058 * sign, 1.145 - i * end * 0.335, tip + 0.513 * i, 0.068, 0.105, 0.105, 0xbc9b65, 'metal', {
        pitch: PI / 4,
        ...close,
      });
    }
  }
  if (sign > 0) return;
  function disk(depth, r, color, mat, detail = 1) {
    block(panel, face + sign * depth, 1.14, z, r, 0.049, r, color, mat, { geometry: drum, roll: PI * 0.5, detail });
  }
  disk(0.017, 1.189, 0x663922, 'wood');
  disk(0.05, 0.889, 0xbda673, 'metal');
  disk(0.076, 0.438, 0x5b3923, 'wood');
  disk(0.111, 0.226, 0xcf934c, 'metal', 2);
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12;
    block(
      panel,
      face + sign * 0.051,
      1.14 + 0.445 * Math.cos(a),
      z + 0.445 * Math.sin(a),
      0.043,
      0.134,
      0.147,
      0xdcbd80,
      'metal',
      { pitch: a + 0.41, ...close },
    );
  }
}

// The race wets three piles. The fourth is high up the bank beside
// the stair. Keep the dark cuffs on the actual timber, even in a breach.
export function wetPile(q, f, pile, x, z, bottom, inward) {
  const p = q.point(x, 0, z);
  const tide = q.ctx.world.waterAt(p.x, p.z) - p.y;
  const low = Math.max(bottom, tide - 0.228);
  const high = tide + 0.293 + 0.057 * Math.cos(x * 3.75);
  if (low >= high) return;
  const ring = { geometry: drum };
  f.block(pile, x, (low + high) / 2, z, 0.424, high - low, 0.424, 0x484331, 'wood', ring);
  f.block(pile, x, high + 0.057, z, 0.417, 0.143, 0.417, 0x65432c, 'wood', { ...ring, detail: 2 });
  // A pair of oak knees directly under the loading platform. Keep the
  // open stair free, including when viewed from below the waterline.
  if (x < -3) f.brace(pile, [x, -1.254, z], [x + inward * 0.788, -0.419, z], 0.156, 0x67412b);
}

// The river packet is freshly sawn. One yard stack has been seasoning
// long enough to grey, while the smaller upriver logs are redder at heart.
const shipments = [
  [0x97542f, 0xb87849, 0xab6236, 0xc78b53],
  [0x765036, 0x916544, 0xa27858, 0x996646],
  [0x81442c, 0x9d5832, 0xb16d40, 0x99522e],
];
const cuts = [0xd39b60, 0xc08857, 0xcd935c, 0xb47a49, 0xe1b379, 0xab7144];

export function lumber(q, f, board, x, v, z, row, deck) {
  const { block } = f;
  const packet = deck !== null ? 0 : x < 11 ? 1 : 2;
  const u = x + (row % 2) * 0.12;
  const tint = shipments[packet][row];
  for (const side of [-1, 1]) {
    const binding = x + side * 1.37;
    if (row === 0) {
      // Seat both ends of each skid on the slope. The river packet rests
      // on deck boards just above the floor, never on the river bed.
      const below = deck ?? Math.min(q.floor(binding, z - 0.953), q.floor(binding, z + 0.953));
      const foot = below - 0.039;
      const shoulder = v - 0.132;
      block(board, binding, (foot + shoulder) / 2, z, 0.236, shoulder - foot, 1.954, 0x593927);
    }
    block(board, u, v, z + side * 0.897, 3.96, 0.317, 0.046, tint);
    block(board, u + side * 1.981, v, z, 0.038, 0.339, 1.805, tint, 'plank');
    block(board, binding, v, z, 0.11, 0.36, 1.87, iron, 'metal');
    // Thick ash packing strips sit behind the two iron straps.
    block(board, binding, v, z + 0.918, 0.227, 0.354, 0.091, 0x6f4227, 'wood', nearby);
    block(board, binding, v, z + 0.969, 0.087, 0.36, 0.036, 0x735743, 'metal', close);
    block(board, binding, v, z + 0.996, 0.065, 0.067, 0.037, 0xc39f61, 'metal', { roll: PI / 4, ...fine });
    if (row === 3) block(board, binding, v + 0.204, z, 0.21, 0.078, 1.925, 0x64412c, 'wood', nearby);
  }

  // Three uneven lengths per row. The top faces meet their actual cut
  // ends and stop short of the straps' crests. No piece spans two owners.
  const phase = z * 7.3 + row * 2.4;
  const ends = [-0.898, -0.275 + 0.128 * Math.sin(phase), 0.284 + 0.104 * Math.cos(phase), 0.898];
  for (let i = 0; i < 3; i++) {
    const width = ends[i + 1] - ends[i] - 0.023;
    const centre = z + (ends[i + 1] + ends[i]) / 2;
    const left = 2.047 + 0.028 * Math.sin(phase + i * 2.11);
    const right = 2.038 + 0.021 * Math.cos(phase - i * 2.42);
    if (row === 3) {
      block(
        board, u + (right - left) / 2, v + 0.179, centre, left + right - 0.061, 0.058, width,
        shipments[packet][3 - i], 'wood', { trim: true, detail: 2 },
      );
    }
    for (const side of [-1, 1]) {
      const reach = side < 0 ? left : right;
      const seed = packet * 3 + row * 5 + i + side + 1;
      const colour = cuts[seed % cuts.length];
      const back = 1.977;
      const cap = u + side * (back + reach) / 2;
      // Some pieces show the end grain. Others were turned onto their
      // sides before binding, with a strip of face grain exposed.
      if ((seed + row * 2 + packet) % 5 < 4) {
        block(board, cap, v, centre, 0.311, reach - back, width, colour, 'wood', {
          roll: PI / 2, visualMat: 'endGrain', detail: 2,
        });
      } else {
        block(board, cap, v, centre, reach - back, 0.311, width, colour, 'wood', close);
      }
    }
  }
}

// A short return at the end of the river wall follows the curved bank.
// Only face the exposed earth. Keep clear water open beneath the apron.
export function quayStone(q, f, panel, west) {
  const { block } = f;
  for (let j = 0; j < 6; j++) {
    const y = -0.321 - j * 0.293;
    const start = west ? -8.87 : -2.95;
    const end = west ? -2.95 : -1.19;
    const columns = west ? 7 : 3;
    let left = start;
    for (let i = 0; i < columns; i++) {
      const right =
        start + ((i + 1) * (end - start)) / columns + (i + 1 < columns ? 0.132 * Math.sin(1.7 * i + 0.94 * j) : 0);
      const x = (left + right) * 0.5;
      // Stop at the waterline where the bank shallows under the landing.
      if ((j < 5 || x < -6.37) && q.floor(x, 7) > y - 0.14) {
        let a = 7,
          b = west ? 10.55 : 11.57;
        for (let n = 0; n < 6; n++) {
          const mid = (a + b) * 0.5;
          if (q.floor(x, mid) > y - 0.127) a = mid;
          else b = mid;
        }
        const tint = [0xb7a993, 0xb5a695, 0xa79e90, 0xaaa38b, 0x948a7b, 0x8d8477][j];
        block(
          panel,
          x,
          y,
          (7 + a) * 0.5 + 0.061,
          right - left - 0.012,
          0.289,
          a - 7 + 0.16,
          tint,
          j < 4 ? 'stone' : 'wetstone',
          nearby,
        );
      }
      left = right;
    }
  }
}
