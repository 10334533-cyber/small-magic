// Drying sails on the port road, trained apple trees on the orchard loop.
// Every installation belongs to one existing coping stone, pier or upper
// rail. Named trim keeps the road kit's running detail numbers unchanged.
import { BufferGeometry, Float32BufferAttribute } from 'three';

const { PI, sin, cos, hypot, atan2 } = Math;
const sides = [-1, 1];

function variants(make) {
  const full = make(2);
  full.qualityVariants = { low: make(0), medium: make(1) };
  return full;
}

function mesh() {
  const positions = [],
    pigments = [],
    index = [];
  function point(x, y, z, a, b) {
    positions.push(x, y, z);
    pigments.push(a, b);
    return positions.length / 3 - 1;
  }
  function tri(a, b, c) {
    index.push(a, b, c);
  }
  function quad(a, b, c, d) {
    index.push(a, b, d, b, c, d);
  }
  function finish() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new Float32BufferAttribute(pigments, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    return g;
  }
  return { point, quad, tri, finish };
}

// Work in the slightly inclined frame of the wall or rail. Only a rigid
// offset is applied, so a shared mesh fits the changing grade of the lane.
function section(f, parent, x, y, slope = 0, yaw = 0) {
  const prefix = 'trade-' + parent.slice(parent.lastIndexOf('/') + 1) + '-';
  const c = cos(slope),
    s = sin(slope);
  let n = 0;
  return (u, v, z, w, h, d, color, mat, geometry, detail = 1, turn = 0, face = 0) => {
    const a = u * c - v * s;
    f.box(
      prefix + n++,
      'trim',
      x + a * cos(yaw) + z * sin(yaw),
      y + u * s + v * c,
      z * cos(yaw) - a * sin(yaw),
      w,
      h,
      d,
      color,
      mat,
      {
        solid: false,
        parent,
        trim: true,
        detail,
        roll: slope + turn,
        yaw: yaw + face,
        geometry,
      }
    );
  };
}

// Saltwind's trade mark, stitched into the windward face. Fit the ink to
// the same triangular folds as the hem so it stays on the cloth when the
// mesh changes at a detail boundary. The stamp faces local -Z.
function portMark({ point, quad }, cols, rows, front, level) {
  function ink(x, y) {
    const u = x + 0.5;
    const i = cols.findIndex((k) => k >= u);
    const j = rows.findIndex((row) => row[1] >= y);
    const s = (u - cols[i - 1]) / (cols[i] - cols[i - 1]);
    const t = (y - rows[j - 1][1]) / (rows[j][1] - rows[j - 1][1]);
    const a = front[j - 1],
      b = front[j];
    const coord = (k) =>
      s + t < 1
        ? a[i - 1][k] * (1 - s - t) + a[i][k] * s + b[i - 1][k] * t
        : b[i][k] * (s + t - 1) + a[i][k] * (1 - t) + b[i - 1][k] * (1 - s);
    return point(coord(0), coord(1), coord(2) - 0.009, 0.79, 0.026);
  }
  function stroke(n, path, width) {
    let prev;
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        [x, y] = path(t);
      const [p, q] = path(t - 0.005),
        [r, s] = path(t + 0.005);
      const gain = width / hypot(1.42 * (r - p), s - q);
      const dx = ((q - s) * gain) / 1.42,
        dy = (r - p) * 1.42 * gain;
      const lo = ink(x + dx, y + dy),
        hi = ink(x - dx, y - dy);
      if (prev) quad(prev[0], lo, hi, prev[1]);
      prev = [lo, hi];
    }
  }
  stroke(4, (t) => [0, 0.166 - 0.284 * t], 0.023);
  stroke(level ? 5 : 3, (t) => [0.169 * (t - 0.5), 0.083], 0.016);
  stroke(level ? 12 : 7, (t) => [0.033 * cos(2 * PI * t), 0.208 + 0.047 * sin(2 * PI * t)], 0.014);
  stroke(level ? 15 : 8, (t) => [0.119 * sin(3.03 * (t - 0.5)), 0.009 - 0.123 * cos(3.03 * (t - 0.5))], 0.021);
  if (level) stroke(level === 2 ? 44 : 26, (t) => [0.17 * cos(2 * PI * t), 0.055 + 0.242 * sin(2 * PI * t)], 0.009);
}

// A U-shaped strip, rolled over the top edge of the coping. The shared
// baked-pigment shader mixes a dyed ground with sun-bleached warm linen.
// Broad selvedges stay legible even on the simplest folded sheet.
function sailcloth(level) {
  const cloth = mesh();
  const { point, quad, finish } = cloth;
  const front = [];
  const cols = level
    ? [0, 0.038, 0.057, 0.098, 0.17, 0.22, 0.237, 0.31, 0.39, 0.45, 0.53, 0.61, 0.72, 0.77, 0.8, 0.852, 0.921, 0.95, 0.962, 1]
    : [0, 0.065, 0.17, 0.22, 0.43, 0.638, 0.79, 0.886, 1];
  // Z, Y, amount of fall, hem band. Each successive row is farther
  // around the sheet, from its long front skirt to its shorter return.
  const rows = [
    [-0.408, -0.482, 1, 0],
    [-0.404, -0.427, 0.95, 1],
    [-0.397, -0.343, 0.86, 1],
    [-0.39, -0.307, 0.82, 0],
    [-0.376, 0.052, 0.465, 0],
    [-0.366, 0.414, 0.071, 0],
    [-0.341, 0.481, 0, 0],
    [-0.302, 0.493, 0, 0],
    [0.302, 0.493, 0, 0],
    [0.341, 0.481, 0, 0],
    [0.366, 0.425, 0.064, 0],
    [0.374, 0.165, 0.318, 0],
    [0.397, -0.066, 0.56, 0],
    [0.404, -0.106, 0.62, 1],
    [0.41, -0.172, 0.68, 1],
    [0.414, -0.215, 0.71, 0],
  ];
  if (!level) {
    rows.splice(10, 3);
    rows.splice(4, 2);
  }
  if (level === 2) rows.splice(8, 0, [0, 0.49, 0, 0]);
  let prev;
  for (const [z, y, drop, hem] of rows) {
    const row = cols.map((u, i) => {
      const ripple = 0.667 * sin(22.1 * u + 0.925 * drop) + 0.333 * cos(39.2 * u - 1.27 * drop);
      const fold = drop * (0.028 + 0.078 * ripple);
      const edge = (u >= 0.065 && u <= 0.17) || (u >= 0.8 && u <= 0.921) || (level && (i === 1 || i === 18));
      const blue = hem || edge;
      const shade = 0.846 + 0.188 * ripple + 0.08 * (1 - drop);
      const p = [
        u - 0.5 + drop * (0.065 * sin(4.8 * u) + 0.057 * drop),
        y + 0.007 * ripple + drop * (0.093 * sin(5.31 * u + 0.8) + 0.03 * sin(15.6 * u)),
        z + Math.sign(z) * fold,
      ];
      if (z < 0) {
        if (!i) front.push([]);
        front.at(-1).push(p);
      }
      return point(...p, blue ? shade : 6.6 * shade, blue ? 0.012 : 0.857 * shade);
    });
    if (prev) for (let i = 1; i < row.length; i++) quad(prev[i - 1], row[i - 1], row[i], prev[i]);
    prev = row;
  }
  portMark(cloth, cols, rows, front, level);
  return finish();
}

// Mended seine. Each strand bends over the sill, with open diamond
// spaces between knots. Share the centre of each crossing and pull the
// first row forward to meet the rope threaded through the cork floats.
function seine(level) {
  const { point, tri, quad, finish } = mesh();
  const count = [5, 7, 8][level];
  const depth = (x, t) => -0.388 - 0.028 * cos(21 * x + 0.77 * t) - 0.038 * t;
  const height = (x, t) => 0.429 - (0.728 + 0.154 * cos(5.4 * x)) * t - 0.073 * cos(3.8 * x);
  function strand(u, v) {
    let tail;
    const width = [0.01, 0.0075, 0.006][level];
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        x = u + (v - u) * t;
      if (x < -0.51 || x > 0.51) {
        tail = null;
        continue;
      }
      const y = height(x, t),
        z = depth(x, t) - (i === 0 ? 0.024 : 0);
      const a = point(x - width, y, z + 0.003, 0.33, 0.17);
      const b = point(x + width, y, z - 0.003, 0.46, 0.55);
      if (tail) quad(tail[0], tail[1], b, a);
      tail = [a, b];
    }
  }
  for (let i = 0; i < 2 * count; i++) {
    const x = i / count - 0.5;
    strand(x, x - 1);
    strand(x - 1, x);
  }
  // The two ends hitch over the stone, with an uneven row of floats.
  let prev;
  for (let k = 0; k <= count; k++) {
    const x = k / count - 0.5,
      y = height(x, 0),
      z = depth(x, 0);
    const a = point(x, y + 0.022, z - 0.024, 0.57, 0.63),
      b = point(x, y - 0.027, z - 0.024, 0.49, 0.23);
    if (prev) quad(prev[0], a, b, prev[1]);
    prev = [a, b];
    if (k === 0 || k === count) {
      const l = x * 0.94,
        r = x * 1.03;
      const top = point(l, 0.503, -0.35, 0.65, 0.53),
        end = point(r, 0.503, -0.35, 0.48, 0.33);
      const a = point(l, y - 0.017, z - 0.027, 0.53, 0.45),
        b = point(r, y - 0.017, z - 0.027, 0.75, 0.68);
      const p = point(l, 0.492, 0.333, 0.53, 0.55),
        q = point(r, 0.492, 0.333, 0.41, 0.31);
      const c = point(l, 0.349, 0.353, 0.62, 0.36),
        d = point(r, 0.349, 0.353, 0.44, 0.29);
      if (!k) {
        quad(a, b, end, top);
        quad(top, end, q, p);
        quad(p, q, d, c);
      } else {
        quad(b, a, top, end);
        quad(end, top, p, q);
        quad(q, p, c, d);
      }
    }
    if (k % 2 !== 1 || k === count) continue;
    let ring, bottom;
    const facets = level ? 7 : 4;
    for (const [dy, r, tone] of [
      [-0.08, 0.017, 0.37],
      [-0.047, 0.043, 0.87],
      [0.047, 0.042, 1.09],
      [0.078, 0.017, 0.63],
    ]) {
      const next = [];
      for (let i = 0; i < facets; i++) {
        const t = (2 * PI * i) / facets;
        next.push(point(x + r * cos(t), y + dy, z - 0.035 + 1.36 * r * sin(t), tone, 0.098));
      }
      if (ring)
        for (let i = 0; i < facets; i++) {
          const j = (i + 1) % facets;
          quad(ring[i], next[i], next[j], ring[j]);
        }
      else bottom = next;
      ring = next;
    }
    for (let i = 1; i < facets - 1; i++) {
      tri(bottom[0], bottom[i], bottom[i + 1]);
      tri(ring[0], ring[i + 1], ring[i]);
    }
  }
  return finish();
}

let sheet, net, sprig;
export function dryCanvas(f, p, i, x, step, a, b) {
  if (i !== 0 && i !== 2 && i !== 4) return;
  const put = section(f, p, x + step / 2, (a + b) / 2, atan2(b - a, step));
  if (i === 2) {
    net ??= variants(seine);
    put(0, 0.113 - 0.42, 0, 1.73, 0.84, 0.98, 0xbe5030, 'baked', net);
    // The rope runs beneath a wooden belaying pin at either end.
    for (const side of sides) put(side * 0.851, 0.133, -0.095, 0.149, 0.083, 0.073, 0x814d33, 'wood', null, 1, side * 0.112);
    return;
  }
  sheet ??= variants(sailcloth);
  const u = i ? -0.033 : 0.164,
    width = i ? 1.72 : 1.35,
    drop = i ? 0.835 : 0.953;
  // Reverse one sail. In the opposite frame the grade also changes sign.
  put(
    u,
    0.123 - drop / 2,
    0,
    width,
    drop,
    1.0,
    i ? 0x1a7474 : 0x264d94,
    'baked',
    sheet,
    1,
    i ? 0 : -2 * atan2(b - a, step),
    i ? 0 : PI
  );
  // Two wood pegs hold the top edge against the sea breeze.
  for (const side of sides) {
    const edge = u + side * width * 0.427;
    put(edge, 0.132, -0.21, 0.059, 0.06, 0.268, 0x9f6444, 'wood', null, 1, side * 0.08);
    put(edge, 0.146, -0.188, 0.068, 0.066, 0.046, 0xc39761, 'plain', null, 3);
  }
}

// The road approaches the low wall almost end-on. Fold dyed canvas over
// both pier caps so the drying ground reads from either direction.
export function reef(f, post, i, u, capY) {
  sheet ??= variants(sailcloth);
  const put = section(f, post, u, capY, 0, i ? -PI / 2 : PI / 2);
  const drop = i ? 0.81 : 0.715;
  put(0, 0.083 - drop / 2, 0, 0.65, drop, 1.137, i ? 0x264d94 : 0x92422c, 'baked', sheet);
  put(0, 0.102, -0.182, 0.736, 0.092, 0.088, 0x965d38, 'wood', null, 1, 0, i ? -0.05 : 0.047);
  for (const s of sides) put(s * 0.268, 0.118, -0.182, 0.074, 0.085, 0.111, 0xe0aa69, 'cloth', null, 2, s * 0.132);
}

// A single apple spur. Folded leaves partly surround a spray of pale
// five-petal blossom. The florist's bouquet pigment keeps the leaf and
// petal washes separate, including in the simpler distant version.
function appleSpur(level) {
  const { point, tri, quad, finish } = mesh();
  const n = [5, 7, 9][level];
  for (let i = 0; i < n; i++) {
    const angle = 2.398 * i + 0.8;
    const x = 0.405 * cos(angle),
      z = 0.408 * sin(angle),
      y = 0.143 + 0.151 * cos(2.15 * i);
    const stem = point(0.04 * x, -0.418, 0.04 * z, 0, 0.09);
    const fold = point(0.61 * x, y * 0.59 - 0.17, 0.61 * z, 0, 0.746);
    const tip = point(x, y, z, 0, 0.27);
    for (const k of sides) {
      const shade = 0.352 + 0.164 * k + 0.132 * sin(2.17 * i);
      const a = point(0.435 * x - 0.296 * k * z, 0.442 * y - 0.221, 0.435 * z + 0.296 * k * x, 0, shade);
      if (k === 1) tri(stem, a, fold);
      else tri(stem, fold, a);
      if (level) {
        const b = point(0.811 * x - 0.212 * k * z, 0.76 * y - 0.102, 0.811 * z + 0.212 * k * x, 0, shade + 0.109);
        if (k === 1) {
          tri(fold, a, b);
          tri(fold, b, tip);
        } else {
          tri(a, fold, b);
          tri(b, fold, tip);
        }
      } else if (k === 1) tri(fold, a, tip);
      else tri(a, fold, tip);
    }
  }
  // Fans of alternating leaves curl over the bare cane. Keep them on
  // both sides of the rail so the tree also reads from the orchard.
  for (let i = 0; i < [5, 8, 9][level]; i++) {
    const s = i % 2 ? 1 : -1,
      a = i * 2.398;
    const x = 0.424 * sin(a),
      z = s * (0.325 + 0.082 * cos(a)),
      h = -0.483 + 0.176 * sin(a * 4.16);
    const stem = point(0, -0.419, 0, 0, 0.17);
    const rib = point(x * 0.536, -0.181 + 0.052 * cos(a), z * 0.812, 0, 0.678);
    const tip = point(x, h, z, 0, 0.279 + 0.063 * cos(a));
    for (const t of sides) {
      const width = 0.105 + 0.017 * cos(3.21 * i);
      const shade = 0.461 + 0.132 * t + 0.089 * sin(a);
      const shoulder = point(0.441 * x + t * width, -0.235 + 0.054 * t * sin(a), 0.576 * z - 0.218 * t * x * s, 0, shade);
      const edge = point(0.806 * x + 0.819 * t * width, h * 0.591 - 0.094, 0.93 * z - 0.126 * t * x * s, 0, 0.801 * shade);
      if (s * t > 0) {
        tri(stem, rib, shoulder);
        tri(shoulder, rib, edge);
        tri(edge, rib, tip);
      } else {
        tri(rib, stem, shoulder);
        tri(rib, shoulder, edge);
        tri(rib, edge, tip);
      }
    }
  }
  function blossom(cx, cy, cz, r, turn) {
    const face = cos(turn),
      across = sin(turn);
    const pin = (x, y, z, type, shade) =>
      point(
        cx + r * (x * face + z * across),
        cy + r * (y * 0.85 + z * 0.52),
        cz + r * (z * face - x * across - 0.47 * y),
        type,
        shade
      );
    const heart = pin(0, 0, 0.013, 1, 0.22);
    const stem = point(0, -0.425, 0, 0, 0.035),
      join = point(0.046, -0.431, -0.043, 0, 0.17);
    // The final vertex holds the pigment for each triangular face.
    tri(heart, stem, join);
    const pollen = [];
    for (let j = 0; j < 5; j++) {
      const a = j * PI * 0.4 + 0.53 * turn;
      const edge = (offset, d, z, shade) => pin(cos(a + offset) * d, sin(a + offset) * d, z, 1, shade);
      const left = edge(-0.6, 0.53, 0.003, 0.17);
      const right = edge(0.6, 0.53, 0.003, 0.17);
      const peak = edge(0, 1, 0.235, 0.951);
      if (level) {
        const lo = edge(-0.414, 0.913, 0.141, 0.594);
        const hi = edge(0.414, 0.918, 0.218, 0.832);
        quad(heart, left, lo, peak);
        quad(heart, peak, hi, right);
      } else {
        tri(heart, left, peak);
        tri(heart, peak, right);
      }
      pollen.push(pin(0.246 * cos(a), 0.246 * sin(a), 0.147, 2, 1));
    }
    for (let j = 1; j < 4; j++) tri(pollen[0], pollen[j], pollen[j + 1]);
  }
  blossom(-0.12, 0.153, 0.21, 0.157, 0.31);
  blossom(0.197, 0.026, -0.226, 0.146, 3.58);
  if (level) blossom(0.143, 0.244, 0.148, 0.127, 1.045);
  if (level === 2) blossom(-0.189, 0.101, -0.22, 0.114, 4.306);
  return finish();
}

// Each trained Y is tied to its upper rail, on the orchard side. Arms are
// deliberately uneven in both height and reach. Do not grow a branch onto
// the next panel, which may disappear independently during a fight.
export function espalier(f, rail, i, x, step, a, b) {
  if (i >= 3) return;
  sprig ??= variants(appleSpur);
  const put = section(f, rail, x + step / 2, (a + b) / 2, atan2(b - a, step));
  const base = [-0.116, 0.185, -0.05][i];
  function limb(u, v, r, t, d) {
    put((u + r) / 2, (v + t) / 2, 0.052, hypot(r - u, t - v) + 0.025, d, d, 0x755236, 'wood', null, 1, atan2(t - v, r - u));
  }
  limb(base + 0.064, -0.84, base, -0.202, 0.076);
  limb(base, -0.21, base + 0.026, 0.025, 0.067);
  for (const side of sides) {
    const sign = side === 1 ? 1 : 0;
    const seed = i * 2 + sign;
    const height = 0.094 + 0.071 * cos(3.7 * seed);
    const elbow = base + side * (0.29 + 0.054 * cos(2 * seed)),
      tip = side * (1.116 + 0.101 * sin(3.4 * seed));
    limb(base, -0.175, elbow, height, 0.052);
    const collar = (elbow + tip) * 0.5;
    const arch = height + 0.07 + 0.049 * sin(1.76 * seed),
      end = height + 0.107 * sin(2.061 * seed);
    limb(elbow, height, collar, arch, 0.035);
    limb(collar, arch, tip, end, 0.029);
    put(collar, arch * 0.5, 0.111, 0.044, arch + 0.137, 0.202, 0xaf402d, 'cloth', null, 1, side * 0.067);
    put(collar + 0.016, 0.019, 0.217, 0.099, 0.045, 0.038, 0xe98351, 'cloth', null, 2, -side * 0.227);
    put(collar - 0.016 * side, -0.076, 0.206, 0.039, 0.179, 0.024, 0xd2583b, 'cloth', null, 2, -side * 0.364);
    for (let j = 0; j < 3; j++) {
      const q = j * 0.5;
      const u = elbow * (1 - q) + tip * q;
      const reach = 0.681 + 0.136 * cos(seed * 1.46 + 2.46 * j);
      const lift = 0.521 + 0.157 * cos(seed * 1.938 - 1.89 * j);
      const turn = side * (0.147 - 0.154 * j + 0.227 * sin(seed * 1.37 + j * 3.9));
      const face = side * 0.306 + 0.624 * sin(2.51 * j + seed);
      const offset = lift * 0.419 * sin(turn);
      put(
        u - offset * cos(face),
        [height, arch, end][j] + lift * 0.419 * cos(turn),
        0.052 + offset * sin(face),
        reach,
        lift,
        reach * 0.81,
        j === 1 ? 0xf5a2a0 : i === 1 ? 0xffede4 : 0xffd4cf,
        'bouquet',
        sprig,
        1,
        turn,
        face
      );
    }
  }
}
