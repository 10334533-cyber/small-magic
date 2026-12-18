// Everything in the workshop is mounted on an existing solid. The rack
// goes with its panel, the ledger with the box and each chip with its floor.
import { drum, iron, lantern, PI, TAU } from './buildings-kit.js';

const close = { detail: 2 };
const fine = { detail: 3 };

export function taskLight(q, f, tie) {
  // The lantern hangs just to the right of the blade, well above the teeth.
  const x = -2.63,
    y = 4.258,
    z = 0.085;
  const { block } = f;
  lantern(q, x, y, z, tie);
  block(tie, x, 5.314, z, 0.051, 1.286, 0.051, iron, 'metal');
  block(tie, x, 5.952, z, 0.308, 0.117, 0.297, 0x6a4939, 'metal');
  for (const h of [4.744, 5.633]) {
    block(tie, x, h, z, 0.151, 0.159, 0.141, 0xab7541, 'metal', { geometry: drum, ...close });
  }
  return { ...q.point(x, y, z), tie };
}

// Local panel axes are horizontal along Z and vertical along Y. The
// shallowest layer sits on the planks. Each tool hangs from a wooden peg.
export function toolRack(f, panel, x, z) {
  // Keep the last tool clear of the stone plinth beside the rack.
  z -= 0.193;
  const put = (u, v, offset, w, h, d, col, mat = 'wood', pitch = 0, detail = 2) =>
    f.block(panel, x + 0.085 + offset, v, z + u, d, h, w, col, mat, { pitch, detail });
  for (const y of [0.686, 1.686]) {
    put(0, y, 0.051, 2.875, 0.146, 0.112, 0x794126, 'wood', 0, 1);
    for (const u of [-1.331, 1.331]) put(u, y, 0.119, 0.091, 0.091, 0.049, 0xca9057, 'metal', PI / 4, 3);
  }
  for (const u of [-1.234, -0.438, 0.132, 0.746, 1.163]) {
    put(u, 1.674, 0.134, 0.087, 0.082, 0.228, 0xe6ac67, 'wood', 0, 1);
    put(u, 1.674, 0.244, 0.104, 0.104, 0.036, 0xab884b, 'metal', 0, 3);
  }
  // Bow saw with scissor handles, tension cord and a narrow bright edge.
  for (const side of [-1, 1]) {
    const u = -0.83 + side * 0.488;
    put(u, 1.232, 0.164, 0.093, 0.935, 0.124, 0xc98a4e, 'wood', side * 0.082, 1);
    for (const h of [0.903, 1.542]) {
      put(u, h, 0.235, 0.057, 0.062, 0.042, 0x4c473c, 'metal', 0, 3);
    }
  }
  put(-0.83, 1.719, 0.168, 1.092, 0.045, 0.036, 0xf1b25e, 'wood', 0, 1);
  put(-0.83, 1.25, 0.169, 0.97, 0.102, 0.092, 0xf2bd77, 'wood', 0, 1);
  put(-0.83, 0.891, 0.168, 0.937, 0.114, 0.037, 0xd0ccbe, 'metal', 0, 1);
  put(-0.83, 1.539, 0.196, 0.051, 0.515, 0.062, 0x955b31, 'wood', -0.269);
  for (let j = 0; j < 8; j++) put(-1.218 + j * 0.11, 0.829, 0.168, 0.052, 0.052, 0.033, 0xc4beb4, 'metal', PI / 4, 3);
  // Hammer, mallet and a carpenter's square with a brass heel.
  put(0.132, 1.345, 0.16, 0.074, 0.914, 0.085, 0xd69a56, 'wood', -0.08, 1);
  put(0.134, 1.739, 0.163, 0.322, 0.129, 0.131, 0x62606a, 'metal', 0, 1);
  put(0.309, 1.735, 0.163, 0.078, 0.153, 0.149, 0xa9a7a0, 'metal');
  put(0.747, 1.321, 0.164, 0.083, 0.933, 0.087, 0xebbd81, 'wood', 0.065, 1);
  put(0.723, 1.755, 0.174, 0.407, 0.211, 0.179, 0x9c5d33, 'wood', 0, 1);
  put(0.722, 1.759, 0.263, 0.137, 0.214, 0.023, 0xaf8049, 'metal');
  put(1.224, 1.339, 0.165, 0.108, 0.824, 0.059, 0xc6bc9e, 'metal');
  put(1.144, 1.738, 0.167, 0.308, 0.074, 0.093, 0xd69e4b, 'metal');
}

export function measuringPost(f, post) {
  const { block, brace } = f;
  // The large marks stay on Low. Closer views add the intermediate ticks.
  block(post, 0.051, 1.932, 0.291, 0.181, 1.829, 0.043, 0xd9a954, 'metal');
  for (let i = 0; i <= 12; i++)
    block(
      post,
      i % 2 ? 0.023 : 0.044,
      1.042 + i * 0.146,
      0.321,
      i % 2 ? 0.093 : 0.137,
      0.021,
      0.024,
      0x533d2f,
      'plain',
      i % 2 ? close : undefined,
    );
  for (const h of [1.151, 2.737])
    block(post, 0.097, h, 0.327, 0.041, 0.041, 0.024, 0x59443b, 'metal', { roll: PI / 4, ...close });
  // A length of spare hemp looped on an iron dog on the other face.
  block(post, -0.366, 2.203, 0, 0.262, 0.087, 0.087, iron, 'metal', close);
  block(post, -0.463, 2.263, 0, 0.072, 0.139, 0.093, iron, 'metal', close);
  for (const side of [-1, 1]) {
    const p = (a) => [-0.361 + side * 0.033, 1.838 + 0.418 * Math.cos(a), 0.159 * Math.sin(a) + side * 0.026];
    for (let i = 0; i < 10; i++)
      brace(post, p((i * TAU) / 10), p(((i + 1) * TAU) / 10), 0.062, side > 0 ? 0xbd8046 : 0xe3aa5e, 'wood', close);
  }
  block(post, -0.363, 2.114, 0, 0.159, 0.111, 0.317, 0x74432c, 'wood', close);
}

// A dark split, an off-centre knot and end grain on the logs in the aisle.
export function billet(f, log, x, y, z, sign, index) {
  const { block } = f;
  if (index % 2 === 0) {
    block(log, x + sign * 0.018, y, z, 0.312, 0.014, 0.312, 0xc58041, 'wood', { geometry: drum, roll: PI / 2, ...fine });
    block(log, x + sign * 0.026, y + 0.014, z - 0.02, 0.254, 0.014, 0.254, 0xe0a464, 'wood', {
      geometry: drum,
      roll: PI / 2,
      ...fine,
    });
  }
  block(
    log,
    x + sign * 0.024,
    y + 0.023 * Math.cos(index),
    z + 0.028 * Math.sin(index),
    0.03,
    0.064,
    0.064,
    0xad6037,
    'wood',
    { pitch: index, ...close },
  );
  const a = 1.713 * index;
  block(log, x + sign * 0.025, y + 0.158 * Math.cos(a), z + 0.158 * Math.sin(a), 0.022, 0.117, 0.012, 0x96582e, 'wood', {
    pitch: a,
    ...close,
  });
}

// Mark the completed consignment on the upper crate.
export function cargo(f, id, x, y, z, upper = false) {
  const { block } = f;
  for (const side of [-1, 1]) {
    block(id, x + side * 0.403, y + 0.48, z + 0.511, 0.075, 0.784, 0.074, 0x865238, 'wood', close);
    block(id, x - 0.514, y + 0.48, z + side * 0.403, 0.078, 0.784, 0.075, 0x865238, 'wood', close);
  }
  block(id, x, y + 0.48, z + 0.51, 1.109, 0.107, 0.076, 0x815030, 'wood', { roll: 0.767 });
  if (!upper) {
    block(id, x - 0.512, y + 0.48, z, 0.067, 0.098, 1.121, 0x845331, 'wood', { pitch: -0.759 });
    return;
  }
  // The dispatch list is fixed to the lid lip with a brass clip.
  block(id, x - 0.512, y + 0.511, z, 0.024, 0.621, 0.601, 0xf7d68c, 'vellum', { pitch: -0.079 });
  block(id, x - 0.531, y + 0.824, z, 0.051, 0.115, 0.192, 0x945f34, 'metal');
  block(id, x - 0.565, y + 0.829, z, 0.039, 0.067, 0.067, 0xeeb359, 'metal', { pitch: PI / 4, ...close });
}

export function nailPot(f, id, x, z) {
  const { block } = f;
  // Pegs and a small bench mallet on the coopered lid.
  block(id, x, 1.204, z, 0.817, 0.044, 0.817, 0xc78849, 'plank', { geometry: drum });
  for (const [h, w, d, tint] of [
    [1.351, 0.284, 0.259, 0x634937],
    [1.466, 0.309, 0.033, 0xbf8554],
    [1.487, 0.239, 0.016, 0x28212a],
  ]) {
    block(id, x + 0.118, h, z + 0.087, w, d, w, tint, 'metal', { geometry: drum, ...close });
  }
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.399;
    const px = x + 0.118 + 0.083 * Math.cos(angle),
      pz = z + 0.087 + 0.085 * Math.sin(angle);
    const h = 0.214 + 0.026 * (i % 3);
    block(id, px, 1.431 + h * 0.5, pz, 0.024, h, 0.024, 0xa88954, 'metal', { roll: 0.171 * Math.sin(angle), ...fine });
    block(id, px - 0.019 * Math.sin(angle), 1.428 + h, pz, 0.052, 0.023, 0.052, 0xd4b173, 'metal', fine);
  }
  block(id, x, 1.268, z - 0.166, 0.587, 0.073, 0.074, 0x9a4f32, 'wood', close);
  block(id, x - 0.204, 1.289, z - 0.166, 0.123, 0.112, 0.248, iron, 'metal', close);
}

// Chips are small enough to clear entirely at distance. Tie each to the
// actual breakable foundation tile instead of a single building origin.
export function woodChips(q, f, foundation) {
  const parts = q.ctx.destruction.parts;
  if (!parts) return;
  for (let i = 0; i < 49; i++) {
    const r = 0.37 + Math.sqrt((i + 0.5) / 49) * 1.155;
    const angle = i * 2.39996;
    const x = -3.47 + r * Math.cos(angle),
      z = r * Math.sin(angle) * 1.16;
    if (Math.abs(x + 3.92) < 0.456 && Math.abs(z) < 0.62) continue;
    const id = foundation + '/tile-' + Math.floor((x + 7) / 2.8) + '-' + Math.floor((z + 7) / 2.8);
    if (!parts.has(id)) continue;
    const tint = [0xefbc68, 0xce874a, 0xcf9c57, 0xaa713e][i % 4];
    f.block(id, x, 0.011, z, 0.069 + (i % 4) * 0.031, 0.017, 0.029 + (i % 3) * 0.023, tint, 'wood', {
      yaw: 1.49 * i,
      detail: i % 2 ? 3 : 2,
    });
  }
}

// Two hemp lashings follow the outer row of each stockpile. Short
// sections follow the round billets so none hang when one is removed.
export function lashings(f, id, x, y, z) {
  for (const sign of [-1, 1]) {
    const u = x + sign * 1.387;
    f.block(id, u, y, z, 0.577, 0.092, 0.577, 0xb68047, 'weave', { geometry: drum, roll: PI / 2, ...close });
  }
}

// Seated under the existing flue, an iron-lined hood draws hot air out
// through the ridge above the timber chute.
export function vent(f, stack) {
  const { block } = f;
  block(stack, 3.23, 7.552, -4.57, 1.41, 0.206, 1.391, 0x743f2f, 'metal');
  block(stack, 3.23, 7.464, -4.57, 1.188, 0.088, 1.156, 0x312925, 'plain');
  for (let i = -2; i <= 2; i++) block(stack, 3.23, 7.409, -4.57 + 0.211 * i, 1.17, 0.068, 0.066, 0x9f7045, 'metal', close);
  for (const sign of [-1, 1]) {
    block(stack, 3.23 + 0.456 * sign, 7.912, -3.981, 0.11, 0.652, 0.119, 0x895737, 'metal', close);
  }
}
