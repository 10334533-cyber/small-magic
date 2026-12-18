// The working edge of Saltwind. Everything here hangs from a specific
// surviving wall, barrel or post. The lanes, stairs and gangway stay open.
import { cap, drum, hoop, iron, kit, lantern, oak, pennant, PI, trim, wedge } from './buildings-kit.js';
import { ivy } from './buildings-landscape.js';

const tar = 0x523528,
  faded = 0xbb804c,
  brass = 0xb78142,
  straw = 0xe0ad60,
  rope = 0xc38b4b;
const indigo = 0x366b86,
  red = 0xa83f29,
  pine = 0x307067;
const sides = [-1, 1];

// A cap course returns along the crane side as the ground falls away.
// Its lowest face disappears into the bank. Keep the top within 4 cm
// of the original walkable paving and leave the pier mouths open.
function quayFace(q, apron) {
  const { add } = q;
  const stone = (name, detail = 2) => trim(apron, { name: 'quay-' + name, detail });
  const shades = [0xb29e87, 0xbdaa91, 0xc3b49a, 0xab9984, 0xc1ad93];
  add(-12.786, -0.677, -17.314, 0.444, 1.038, 4.095, 0x917e6c, 'wetstone', 'trim', stone('return', 1));
  for (let i = 0; i < 6; i++) {
    add(-12.81, -0.136, -20.389 + i * 0.82, 0.553, 0.357 + 0.012 * Math.cos(i), 0.802, shades[i % 5], 'stone', 'trim', {
      ...stone('corner-' + i),
      visualMat: 'limestone',
    });
  }
  for (const s of sides) {
    // Separate joints chip the rim without stamping a second tile pattern.
    let x = 2.495;
    for (let i = 0; i < 10; i++) {
      const w = i === 9 ? 12.979 - x : 1.038 + 0.138 * Math.sin(i * 2.26);
      add(
        s * (x + w / 2),
        -0.132,
        -15.454 + 0.013 * Math.cos(i),
        w - 0.02,
        0.35 + 0.014 * Math.cos(i * 2.2),
        0.809,
        shades[(i + 2) % 5],
        'stone',
        'trim',
        { ...stone('cap-' + s + '-' + i), visualMat: 'limestone' },
      );
      x += w;
    }
    for (let i = 0; i < 3; i++) {
      const u = s * (3.249 + 4.637 * i);
      add(u, -1.126, -15.27, 0.482, 1.648, 0.381, 0x8f836d, 'wetstone', 'trim', stone('bond-' + u));
      add(u, -0.409, -15.246, 0.61, 0.204, 0.457, 0xaa9173, 'stone', 'trim', stone('ledge-' + u));
      if (i !== 1) continue;
      add(u, -0.748, -15.078, 0.226, 0.253, 0.132, 0x51413a, 'metal', 'trim', stone('plate-' + u));
      add(u, -0.901, -15.028, 0.328, 0.387, 0.067, 0x4f433c, 'metal', 'trim', {
        ...stone('ring-' + u, 3),
        geometry: hoop,
        pitch: 0.117,
      });
    }
  }
}

// A tarred timber frame under two slopes of fired clay. The stays rise
// behind the wheel. The boom passes clear of the open face of the shed.
export function wheelHouse(q, id, apron) {
  if (q.ctx.headless) return;
  quayFace(q, apron);
  const { add, beam } = q;
  const host = trim(id),
    fine = trim(id, { detail: 2 });
  const x = -9,
    z = -18.113,
    rise = 0.854,
    span = 1.835,
    angle = Math.atan2(rise, span);
  add(x, 2.856, z, 0.381, 0.229, 2.557, tar, 'wood', 'trim', host);
  for (const s of sides) {
    const end = z + s * 1.122;
    add(x, 3.229, end, 3.53, 0.177, 0.155, tar, 'wood', 'trim', host);
    add(x, 3.571, end, 0.158, 1.056, 0.158, oak, 'wood', 'trim', host);
    add(x, 3.047, end, 0.173, 0.241, 0.173, tar, 'wood', 'trim', host);
    for (const k of sides) {
      beam([x + k * 0.143, 3.267, end], [x + k * 0.882, 3.664, end], 0.117, oak, 'wood', 'trim', fine);
      beam([x + k * 0.164, 2.779, z + s * 0.153], [x + k * 1.432, 3.217, end], 0.153, oak, 'wood', 'trim', host);
      add(
        x + k * span * 0.5,
        3.674,
        end,
        Math.hypot(span, rise),
        0.171,
        0.223,
        tar,
        'wood',
        'trim',
        trim(id, { roll: -k * angle }),
      );
    }
    add(
      x + s * span * 0.5,
      3.778,
      z,
      Math.hypot(span, rise) + 0.094,
      0.167,
      2.657,
      s < 0 ? 0xad492c : 0x963621,
      'tile',
      'trim',
      trim(id, { roll: -s * angle, trim: true }),
    );
    add(x + s * 1.72, 3.229, z, 0.176, 0.212, 2.691, tar, 'wood', 'trim', host);
    add(x + s * 1.806, 3.274, z, 0.096, 0.121, 2.699, 0x776245, 'copper', 'trim', fine);
    for (let k = -2; k <= 2; k++)
      add(
        x + s * 1.711,
        3.141,
        z + k * 0.514,
        0.444,
        0.113,
        0.136,
        oak,
        'wood',
        'trim',
        trim(id, { roll: -s * 0.29, detail: 2 }),
      );
    // Rope guide on the outboard face of each winch.
    add(
      x + s * 1.17,
      1.52,
      -18,
      0.247,
      0.188,
      0.247,
      brass,
      'metal',
      'trim',
      trim(id, { geometry: drum, roll: PI / 2, detail: 2 }),
    );
    add(
      x + s * 1.304,
      1.52,
      -18,
      0.121,
      0.081,
      0.121,
      iron,
      'metal',
      'trim',
      trim(id, { geometry: drum, roll: PI / 2, detail: 2 }),
    );
    // The mast is scarfed above the roof. A bolted cheek and a pair of
    // straps pick up the thrust of the boom on each side of the joint.
    add(x + s * 0.333, 5.242, z + 0.113, 0.136, 1.332, 0.409, 0x764329, 'wood', 'trim', fine);
    for (const v of [4.78, 5.687]) {
      add(
        x + s * 0.411,
        v,
        -18,
        0.088,
        0.102,
        0.107,
        brass,
        'metal',
        'trim',
        trim(id, { name: 'boss-' + s + '-' + v, detail: 2 }),
      );
    }
    beam(
      [x + s * 0.389, 4.881, -17.926],
      [x + s * 0.104, 4.137, -15.904],
      0.129,
      0x5f3822,
      'wood',
      'trim',
      trim(id, { name: 'strut-' + s, detail: 2 }),
    );
    add(x + s * 0.429, 7.343, -18, 0.096, 0.193, 0.19, 0x47352b, 'metal', 'trim', trim(id, { name: 'pivot-' + s, detail: 2 }));
  }
  for (const v of [4.78, 5.687]) add(x, v, -18, 0.834, 0.154, 0.709, 0x4a4039, 'metal', 'trim', trim(id, { name: 'scarf-' + v }));
  add(x, 4.207, z, 0.264, 0.189, 2.795, 0x9a4b2d, 'tile', 'trim', host);
  add(x, 7.184, -13, 0.495, 0.535, 0.296, iron, 'metal', 'trim', trim(id, { pitch: -0.12 }));
  // A brass gauge, an oil light and signal colours mark the active hoist.
  beam([x - 0.176, 2.934, z - 0.97], [x - 1.803, 2.934, z - 0.97], 0.113, iron, 'metal', 'trim', host);
  add(x - 1.677, 2.801, z - 0.97, 0.064, 0.338, 0.064, iron, 'metal', 'trim', host);
  lantern(q, x - 1.677, 2.497, z - 0.97, id);
  add(x - 1.677, 2.247, z - 0.97, 0.452, 0.072, 0.452, brass, 'metal', 'trim', fine);
  add(x, 8.419, -18, 0.108, 1.806, 0.108, tar, 'wood', 'trim', host);
  add(x, 9.291, -18, 0.163, 0.225, 0.163, brass, 'metal', 'trim', host);
  add(
    x + 0.172,
    8.844,
    -18.906,
    1.845,
    0.711,
    0.032,
    pine,
    'flag',
    'trim',
    trim(id, { geometry: pennant, yaw: 1.382, roll: -0.066 }),
  );
  add(
    x + 0.088,
    8.188,
    -18.459,
    0.94,
    0.291,
    0.026,
    straw,
    'flag',
    'trim',
    trim(id, { geometry: pennant, yaw: 1.382, roll: -0.088, detail: 2 }),
  );
}

export function lampPost(q, id, x, z) {
  if (q.ctx.headless) return;
  const { add, beam } = q;
  const frame = trim(id),
    fine = trim(id, { detail: 2 });
  // A tied knee brace and one face of verdigris break up the square shaft.
  add(x, 3.533, z, 0.409, 0.096, 0.409, brass, 'metal', 'trim', frame);
  add(x, 3.723, z, 0.495, 0.296, 0.495, 0x996b51, 'copper', 'trim', trim(id, { geometry: cap }));
  for (const y of [0.247, 0.721, 2.551, 3.069])
    add(x, y, z, 0.364, 0.113, 0.357, y === 3.069 || y === 0.721 ? brass : iron, 'metal', 'trim', y === 2.551 ? fine : frame);
  beam([x, 2.684, z], [x + 0.402, 3.33, z], 0.096, iron, 'metal', 'trim', frame);
  add(x + 0.628, 2.702, z, 0.445, 0.062, 0.449, brass, 'metal', 'trim', frame);
  add(x + 0.628, 3.209, z, 0.456, 0.068, 0.455, 0x946135, 'copper', 'trim', frame);
  for (const f of sides) {
    add(x + 0.626 + f * 0.211, 2.945, z, 0.03, 0.462, 0.033, brass, 'metal', 'trim', fine);
    for (const y of [2.575, 3.066])
      add(x, y, z + 0.193 * f, 0.071, 0.071, 0.042, brass, 'metal', 'trim', trim(id, { detail: 3 }));
  }
  if (z > 0) return;
  // A double-faced brass guild sign hangs over the water, outside the pier.
  add(x - 0.529, 3.228, z, 1.189, 0.11, 0.113, tar, 'wood', 'trim', frame);
  beam([x, 2.747, z], [x - 0.474, 3.222, z], 0.072, iron, 'metal', 'trim', frame);
  for (const f of sides) add(x - 0.708 + f * 0.152, 3.028, z, 0.041, 0.41, 0.046, iron, 'metal', 'trim', frame);
  add(
    x - 0.708,
    2.546,
    z,
    0.719,
    0.094,
    0.719,
    0x21556c,
    'anchor',
    'trim',
    trim(id, { geometry: drum, roll: PI / 2, yaw: PI / 2 }),
  );
  add(x - 0.708, 2.546, z, 0.739, 0.739, 0.139, brass, 'metal', 'trim', trim(id, { geometry: hoop }));
  add(x - 0.708, 3.245, z, 0.619, 0.043, 0.143, brass, 'metal', 'trim', fine);
}

function fish(q, id, x, y, z, detail, sign) {
  q.add(x, y, z, 0.213, 0.113, 0.451, sign < 0 ? 0x5291a2 : 0x829bb0, 'metal', 'trim', trim(id, { geometry: drum, detail }));
  q.add(
    x,
    y,
    z + sign * 0.231,
    0.19,
    0.163,
    0.048,
    0x3f657e,
    'metal',
    'trim',
    trim(id, { geometry: wedge, pitch: (-sign * PI) / 2, detail }),
  );
}

// One open barrel is packed with fish. The other two have dyed covers
// held down by rope, with a marked bung in the end grain.
export function cooperage(q, id, x, z, i) {
  if (q.ctx.headless) return;
  const { add } = q;
  const coarse = trim(id, { geometry: drum }),
    fine = trim(id, { geometry: drum, detail: 2 });
  const tint = [0x795132, indigo, red][i];
  add(x, 0.645, z, 0.868, 0.506, 0.868, tint, i ? 'cloth' : 'weave', 'trim', coarse);
  add(x, 0.898, z, 0.891, 0.087, 0.891, rope, 'weave', 'trim', fine);
  add(x, 1.193, z, 0.79, 0.036, 0.79, i ? tint : 0x3f3528, i ? 'cloth' : 'plain', 'trim', coarse);
  if (i === 0) {
    add(x, 1.193, z, 0.9, 0.902, 0.094, rope, 'wood', 'trim', trim(id, { geometry: hoop, pitch: PI / 2, detail: 2 }));
    for (const k of [-1, 0, 1]) fish(q, id, x + k * 0.186, 1.233, z, k === 0 ? 2 : 3, k === 0 ? 1 : -1);
  } else {
    add(x, 1.147, z, 0.887, 0.071, 0.887, rope, 'weave', 'trim', fine);
    for (const s of sides) add(x + s * 0.24, 1.211, z, 0.048, 0.021, 0.61, straw, 'wood', 'trim', trim(id, { detail: 2 }));
    add(
      x,
      0.633,
      z - 0.441,
      0.266,
      0.031,
      0.268,
      0x4c2920,
      'anchor',
      'trim',
      trim(id, { geometry: drum, roll: PI / 2, yaw: -PI / 2, detail: 2 }),
    );
  }
}

// The west wall of the Ropewalk looks directly down the shorter pier. Its
// closed bay already carries a little glazed opening. Keep all the coils,
// hanging stock and painted shutters on that one solid panel.
export function ropewalk(ctx) {
  if (ctx.headless) return;
  const id = 'saltwind/ropewalk/side-0-1--1';
  const panel = ctx.destruction.parts?.get(id);
  if (!panel) return;
  const q = kit(ctx, { id: 'saltwind/netmender', x: panel.x - panel.w / 2, y: panel.y - panel.h / 2, z: panel.z, yaw: -PI / 2 });
  const { add, beam } = q,
    frame = trim(id),
    fine = trim(id, { detail: 2 });
  // Turned-back shutters and a low hanging trough, clear of the side exit.
  for (const s of sides) {
    const x = s * 0.746;
    add(x, 1.699, 0.055, 0.388, 1.258, 0.153, pine, 'panel', 'trim', frame);
    for (const y of [1.228, 2.138]) {
      add(x, y, 0.145, 0.39, 0.094, 0.055, tar, 'wood', 'trim', fine);
      add(x - s * 0.118, y, 0.179, 0.054, 0.054, 0.028, brass, 'metal', 'trim', trim(id, { detail: 3 }));
    }
  }
  add(0, 0.797, 0.14, 1.644, 0.339, 0.351, oak, 'plank', 'trim', frame);
  add(0, 0.954, 0.146, 1.754, 0.091, 0.414, faded, 'wood', 'trim', frame);
  for (const s of sides) add(s * 0.584, 0.711, 0.215, 0.079, 0.33, 0.298, iron, 'metal', 'trim', fine);
  ivy(q, id, 0.157, 1.177, 0.33, 1.199, 0.372, 0.063, 0x96ac48);
  ivy(q, id, -0.102, 1.043, 0.334, 1.55, 0.683, 0.085, 0x64862e);
  // The cream and blue rain hood is wide enough to shelter the hand-spliced
  // rope, but stops before either doorway or the upper storey.
  const pitch = 0.311;
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.448,
      tint = i % 2 ? 0xf3d798 : indigo;
    add(x, 2.862, 0.516, 0.448, 0.079, 1.203, tint, 'awning', 'trim', trim(id, { pitch }));
    add(x, 2.593, 1.068, 0.448, 0.223, 0.068, tint, 'cloth', 'trim', frame);
  }
  add(0, 3.084, 0.089, 3.386, 0.14, 0.247, tar, 'wood', 'trim', frame);
  add(0, 2.612, 1.019, 3.327, 0.131, 0.116, tar, 'wood', 'trim', frame);
  for (const s of sides) {
    const x = s * 1.451;
    beam([x, 2.304, 0.023], [x, 2.619, 1.036], 0.097, oak, 'wood', 'trim', frame);
    add(x, 2.412, 0.118, 0.127, 0.47, 0.23, tar, 'wood', 'trim', fine);
    add(x, 2.667, 1.109, 0.147, 0.15, 0.132, brass, 'metal', 'trim', fine);
  }
  // The lamp hangs outside the side light's sightline.
  add(1.739, 3.146, 0.341, 0.122, 0.118, 0.783, iron, 'metal', 'trim', frame);
  add(1.739, 3.051, 0.587, 0.046, 0.199, 0.045, iron, 'metal', 'trim', frame);
  lantern(q, 1.739, 2.581, 0.587, id);
  add(1.434, 1.537, 0.086, 0.147, 1.529, 0.151, oak, 'wood', 'trim', fine);
  // Two hanks in different gauges on an oak peg, both within the jamb.
  add(-1.366, 2.143, 0.173, 0.14, 0.112, 0.399, tar, 'wood', 'trim', frame);
  for (let i = 0; i < 2; i++) {
    add(
      -1.366,
      1.628,
      0.144 + i * 0.067,
      0.604 - i * 0.074,
      1.163 - i * 0.087,
      0.091,
      i === 1 ? straw : rope,
      'wood',
      'trim',
      trim(id, { geometry: hoop, detail: i ? 2 : 1, roll: 0.045 * i }),
    );
  }
  for (const y of [1.168, 2.059]) add(-1.366, y, 0.227, 0.173, 0.171, 0.399, tar, 'weave', 'trim', fine);
}
