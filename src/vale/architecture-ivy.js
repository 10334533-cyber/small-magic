import { BufferGeometry, Float32BufferAttribute, LatheGeometry, Vector2 } from 'three';

// All tiers use the same instance transforms, pigment and parent. The
// renderer can swap geometry with distance without rebuilding the street.
function variants(make) {
  const full = make(2);
  full.qualityVariants = { low: make(0), medium: make(1) };
  return full;
}

// Shared planter and market pottery, unit diameter with a rolled rim.
export const pot = variants((level) => {
  const profile = [
    [0, -0.5],
    [0.31, -0.5],
    [0.428, 0.305],
    [0.5, 0.323],
    [0.5, 0.477],
    [0.466, 0.5],
    [0.412, 0.5],
    [0.397, 0.406],
    [0, 0.406],
  ];
  if (!level) profile.splice(5, 3);
  else if (level === 1) profile.splice(5, 1);
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    [7, 8, 10][level],
  );
});

// Street-facing folded leaves use the same pigment channels as the pots.
// The shader reads a flat colour per face. Keep the pigment vertex last
// when winding a mirrored blade towards the street.
const { sin, cos, PI } = Math;
function leaves() {
  const positions = [],
    indices = [],
    uv = [];
  function point(x, y, z, type = 0, tint = 0) {
    const index = positions.length / 3;
    positions.push(x, y, z);
    uv.push(type, tint);
    return index;
  }
  function face(i, j, k) {
    const a = i * 3,
      b = j * 3,
      c = k * 3;
    const area =
      (positions[b] - positions[a]) * (positions[c + 1] - positions[a + 1]) -
      (positions[b + 1] - positions[a + 1]) * (positions[c] - positions[a]);
    if (area > 0) indices.push(i, j, k);
    else indices.push(j, i, k);
  }
  function geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  return { point, face, geometry };
}

// Close leaves have two shoulders, a vein catching the sun and a hanging
// tip. Thread the stems through a dark centre, then arch out over the lip.
export const ivy = variants((level) => {
  const { point, face, geometry } = leaves();
  const trails = [
    [3, 4, 2],
    [4, 6, 4],
    [3, 6, 4, 5],
  ][level];
  const weight = [1.39, 1.08, 1][level];
  const step = 0.715 / (Math.max(...trails) - 1);
  for (let i = 0; i < trails.length; i++) {
    const rootX = (i / (trails.length - 1) - 0.5) * (0.61 - 0.366 * (weight - 1));
    let left = point(rootX, 0.495, -0.34),
      right = point(rootX + 0.031, 0.495, -0.34);
    for (let j = 0; j < trails[i]; j++) {
      const a = i * 2.31 + j * 1.54;
      const x = rootX + 0.064 * sin(a + 0.23),
        y = 0.433 - j * step + 0.035 * sin(a + 0.22),
        z = 0.008 + 0.131 * cos(a * 0.74);
      const next = point(x, y, z),
        edge = point(x + 0.032, y, z);
      face(left, next, right);
      if (level) face(next, edge, right);
      left = next;
      right = edge;
      // At a distance, use one rounded, heart-shaped leaf instead of
      // two small blades whose shoulders disappear at a few pixels.
      if (!level) {
        const scale = 0.198 + 0.016 * sin(2.13 * a);
        const tip = point(x + 0.084 * sin(a), y - 1.264 * scale, z + 0.265);
        for (const side of [-1, 1]) {
          const hue = 0.49 + 0.194 * side + 0.236 * cos(a);
          const shoulder = point(x + side * 0.677 * scale, y + 0.126 * scale, z + 0.089, 0, hue);
          const lobe = point(x + side * 0.958 * scale, y - 0.46 * scale, z + 0.188, i % 2, hue * 0.58);
          face(next, tip, lobe);
          face(next, lobe, shoulder);
        }
        continue;
      }
      for (const k of [-1, 1]) {
        const scale = weight * (0.146 + 0.019 * sin(a + k)) * (j === trails[i] - 1 ? 0.86 : 1);
        const tone = 0.502 + 0.38 * cos(a * 2 + k) + 0.086 * k;
        const type = (i + j) % 3 === 1 ? 1 : 0;
        const tip = point(x + k * scale * 0.74, y - 1.29 * scale, z + 0.27, type, tone * 0.38);
        const outer = point(x + k * scale * 1.03, y - 0.12 * scale, z + 0.104, type, tone);
        const inner = point(x - k * scale * 0.121, y - 0.91 * scale, z + 0.125, 0, 0.044);
        face(next, tip, inner);
        face(next, tip, outer);
        if (level === 2) {
          const edge = point(x + k * scale * 1.223, y - 0.652 * scale, z + 0.164, type, tone * 0.71);
          face(outer, tip, edge);
        }
      }
    }
  }
  return geometry();
});

export function trailIvy(trim, parent, x, top, z, w, h, yaw = 0, color = '#688943') {
  trim(parent, x, top - h / 2, z, w, h, 0.28, color, 'bouquet', { geometry: ivy, yaw, trim: true });
}

// A cupped flower in a tilted plane. The petals turn out towards the
// player while the pollen sits on a raised centre.
function bloom({ point, face }, x, y, z, r, twist, lean, petals, round) {
  const edge = (a, d, off, type, tint) => {
    const u = r * d * cos(a),
      v = r * d * sin(a);
    return point(x + u, y + 0.91 * v, z + u * lean - 0.39 * v + off * r, type, tint);
  };
  const middle = point(x, y, z + 0.013 * r, 1, 0.159);
  const ring = [],
    inner = [];
  const step = (PI * 2) / petals;
  for (let i = 0; i < petals; i++) {
    const a = twist + i * step;
    ring.push(edge(a, 0.565, 0.098, 1, 0.18 + 0.27 * sin(i * 4) * 0.5));
    inner.push(edge(a, 0.284, 0.31, 2, 0));
  }
  for (let i = 0; i < petals; i++) {
    const j = (i + 1) % petals;
    const a = twist + step * (i + 0.5),
      tint = 0.575 + 0.325 * cos(a - 1.7);
    const scallop = round && petals === 6;
    const petal = edge(a - (round ? 0.244 : 0), scallop ? 0.906 : 1, 0.222, 1, tint);
    const finish = round ? edge(a + 0.247, scallop ? 0.89 : 0.982, 0.296, 1, tint * 0.83) : petal;
    face(middle, ring[i], petal);
    if (scallop) {
      const tip = edge(a, 1, 0.353, 1, tint + 0.09);
      face(middle, petal, tip);
      face(middle, tip, finish);
    } else if (round) face(middle, petal, finish);
    face(middle, ring[j], finish);
    if (i > 0 && j !== 0) face(inner[0], inner[i], inner[j]);
  }
  return middle;
}

export const bouquet = variants((level) => {
  const kit = leaves();
  const { point, face, geometry } = kit;
  // A raised central mass fills the planter. Outer leaves turn down over
  // the lip with their dark folds visible through the gaps in the petals.
  const n = [5, 9, 10][level];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.24,
      dx = sin(a),
      dz = cos(a);
    const x = 0.354 * dx,
      z = 0.341 * dz;
    const root = point(x * 0.45, -0.28, z * 0.23, 0, 0.05);
    const ridge = point(x * 0.77, 0.079 + 0.088 * sin(a * 3), z * 0.71 + 0.064, 0, 0.78);
    const end = point(dx * 0.475, -0.184 + 0.126 * cos(3.1 * a), z + 0.058, 0, 0.271);
    for (const k of [-1, 1]) {
      const edge = point(x * 0.92 + k * 0.155, -0.061 + 0.068 * dx * k, z * 0.82 - k * 0.113 * dx, 0, 0.46 + 0.31 * k);
      face(root, ridge, edge);
      face(end, edge, ridge);
    }
  }
  // Two staggered arcs, with smaller and slightly tilted outer blooms.
  const heads = [
    [0, 0.306, -0.02, 0.172, 0.13],
    [-0.245, 0.141, 0.109, 0.168, 0.46],
    [0.242, 0.115, 0.16, 0.174, -0.63],
    [-0.041, 0.058, 0.281, 0.153, -0.14],
    [0.289, 0.269, -0.11, 0.116, -0.25],
  ];
  for (let i = 0; i < [3, 5, 5][level]; i++) {
    const [x, y, z, r, turn] = heads[i];
    const center = bloom(kit, x, y, z, r * (level ? 1.07 : 1.133), 0.644 * i, turn, level === 2 && i < 2 ? 6 : 5, level === 2);
    const footX = x * 0.576;
    face(center, point(footX - 0.031, -0.225, z * 0.4), point(footX + 0.03, -0.225, z * 0.4));
  }
  return geometry();
});

// A single planted seam can span several cobbles. Sparse at the ends and
// rooted below the surface, so neighbouring seams interlock on a slope.
export const meadowSprig = variants((level) => {
  const kit = leaves(),
    { point, face, geometry } = kit;
  const blades = [16, 24, 33][level];
  for (let i = 0; i < blades; i++) {
    const a = i * 2.412;
    const x = 0.329 * sin(a * 0.756),
      z = 0.24 * cos(a);
    const h = (0.64 + 0.258 * cos(a * 0.736)) * (1 - 0.73 * Math.abs(x));
    const s = [0.046, 0.035, 0.029][level] * (0.94 + 0.35 * sin(i * 3));
    const bend = 0.145 * cos(a * 0.572);
    const l = point(x - s, -0.5, z, 0, 0.02),
      r = point(x + s, -0.5, z, 0, 0.114);
    const tip = point(x + bend, -0.5 + h, z + 0.16 * sin(a), 0, 0.69 + 0.306 * cos(a * 0.922));
    if (level && i % 3 === 0) {
      const elbow = point(x + bend * 0.24 + Math.sign(bend) * s, -0.5 + h * 0.62, z + 0.082 * sin(a), 0, 0.306);
      face(l, r, elbow);
      face(bend > 0 ? l : r, elbow, tip);
    } else face(l, r, tip);
  }
  const count = [1, 2, 2][level];
  for (let i = 0; i < count; i++) {
    const x = [-0.112, 0.238][i],
      y = [0.294, 0.142][i],
      z = [0.143, 0.218][i];
    const footA = point(x - 0.065, -0.5, z - 0.114),
      footB = point(x - 0.041, -0.5, z - 0.114);
    const neck = point(x, y, z);
    face(footA, footB, neck);
    bloom(kit, x, y, z, [0.069, 0.053][i], i * 1.64, i % 2 ? -0.32 : 0.37, 5, false);
  }
  return geometry();
});
