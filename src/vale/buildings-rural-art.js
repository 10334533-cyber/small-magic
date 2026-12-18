import * as T from 'three';
import { cap, drum, PI, TAU, trim } from './buildings-kit.js';
import { trailIvy } from './architecture-ivy.js';
export const umber = 0x503221,
  bark = 0x825135,
  honey = 0xf3bd52,
  brass = 0xc68d39;

// Details share the owner's destruction state and the surrounding district's
// instanced draws. The server can skip them without changing any building IDs.
export function fittings(q, parent) {
  const put = (x, y, z, w, h, d, tint, surface = 'wood', options = {}) =>
    q.add(x, y, z, w, h, d, tint, surface, 'trim', trim(parent, options));
  const ivy = (x, y, z, w, h, yaw = 0, tint = 0x65a13a, detail = 1) =>
    trailIvy(
      (_, ...args) => {
        const shape = args.pop();
        return put(...args, { ...shape, detail });
      },
      parent,
      x,
      y,
      z,
      w,
      h,
      yaw,
      tint,
    );
  const rail = (a, b, t, tint = bark) => q.beam(a, b, t, tint, 'wood', 'trim', trim(parent));
  return { put, ivy, rail };
}

// One folded five-petal flower. Overlapping spheres would cost hundreds of
// triangles per blossom. The whole bloom here has twenty and is instanced.
function blossom() {
  const xyz = [];
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5;
    const pt = (u, v, z) => [u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a), z];
    const root = pt(0.015, 0, -0.22),
      left = pt(0.31, -0.225, 0.32),
      tip = pt(0.53, 0, 0.09),
      right = pt(0.31, 0.225, 0.32);
    xyz.push(...root, ...left, ...tip, ...root, ...tip, ...right, ...root, ...tip, ...left, ...root, ...right, ...tip);
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  mesh.computeVertexNormals();
  return mesh;
}
export const floret = blossom();

// Cut corners catch the sunlight independently of the front face. The same
// 44-triangle unit block dresses jambs, lintels and quoins on both approaches.
export const cutBlock = (() => {
  const xyz = [];
  const face = (p, q, r, t) => {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q),
      c = new T.Vector3(...r);
    const flip = b.sub(a).cross(c.sub(a)).dot(a) < 0;
    if (flip) xyz.push(...p, ...r, ...q);
    else xyz.push(...p, ...q, ...r);
    if (t) face(p, r, t);
  };
  const point = (a, x, b, y, c, z) => {
    const p = [];
    p[a] = x;
    p[b] = y;
    p[c] = z;
    return p;
  };
  const inner = 0.418;
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    for (const f of [-1, 1]) {
      const p = (x, y) => point(axis, f * 0.5, u, x, v, y);
      face(p(-inner, -inner), p(inner, -inner), p(inner, inner), p(-inner, inner));
      for (const s of [-1, 1]) {
        const edge = (w, z) => point(axis, f * (w ? 0.5 : inner), u, s * (w ? inner : 0.5), v, z);
        face(edge(true, inner), edge(true, -inner), edge(false, -inner), edge(false, inner));
      }
    }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        face([x * 0.5, y * inner, z * inner], [x * inner, y * 0.5, z * inner], [x * inner, y * inner, z * 0.5]);
      }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.computeVertexNormals();
  return geometry;
})();

export const sprig = new T.OctahedronGeometry(0.5, 0);
export const pink = [0xed6095, 0xc84789, 0xf8c7ab, 0xff826b];
export function lantern(q, x, y, z, owner) {
  const { put } = fittings(q, owner);
  put(x, y, z, 0.337, 0.471, 0.337, 0xfb9e32, 'lantern', { light: true });
  for (const f of [-1, 1]) put(x, y + f * 0.241, z, 0.404, 0.061, 0.403, 0x503522, 'metal');
  put(x, y + 0.352, z, 0.531, 0.173, 0.531, 0x734329, 'copper', { geometry: cap });
  put(x, y + 0.442, z, 0.134, 0.126, 0.132, 0x68462f, 'metal', { geometry: drum, detail: 2 });
}
// A few cut stalks interrupt the clean box edge of every hay bale. Reuse a
// single set of shallow triangles at the exposed top corners.
export const strawEnds = (() => {
  const points = [];
  for (let i = 0; i < 31; i++) {
    const x = Math.sin(i * 37.57) * 0.491,
      y = Math.cos(i * 31.63) * 0.387,
      z = Math.sin(i * 482.41) * 0.412;
    const u = 0.041 * Math.sin(i * 5),
      v = 0.237 * Math.sin(i * 3.57) + 0.249;
    points.push(
      x - 0.009,
      y,
      z,
      x + 0.014,
      y + 0.004,
      z + 0.032,
      x + u,
      y + v,
      z + 0.127,
      x - 0.009,
      y,
      z,
      x + u,
      y + v,
      z + 0.127,
      x + 0.014,
      y + 0.004,
      z + 0.032,
    );
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
})();

// Only vertex density changes between tiers. The placement, attachments and
// silhouette stay the same whether a village is near the camera or far away.
export function graduated(make) {
  const full = make(2);
  full.qualityVariants = { low: make(0), medium: make(1) };
  return full;
}

function geometry(xyz, indices) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  if (indices) g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Both the inn roof and the sunflower bed use the street bouquet's shader.
// One texture channel selects stem, petal or pollen. The second varies tint.
export function plantMesh(make) {
  const xyz = [],
    uv = [];
  const face = (a, b, c, pigment, tint, back = true) => {
    xyz.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) uv.push(pigment, tint);
    if (back) face(c, b, a, pigment, tint * 0.774, false);
  };
  make(face);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// A wider outer edge lets the stones turn naturally around each arch.
// Relief and small dents break the rim, with a shallow convex face that
// catches late light across the chips, even at a glancing angle.
function limestone(taper, level) {
  const xyz = [];
  const perimeter = [
    [-0.383, -0.5],
    [0.422, -0.494],
    [0.489, -0.413],
    [0.488, 0.421],
    [0.387, 0.497],
    [-0.405, 0.489],
    [-0.495, 0.395],
    [-0.498, -0.372],
  ];
  const ring = [];
  const divisions = level === 2 && taper !== 0 ? 2 : 1;
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i],
      b = perimeter[(i + 1) % perimeter.length];
    const steps = i % 2 === 0 ? divisions : 1;
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      const y = a[1] + (b[1] - a[1]) * t + 0.012 * Math.sin(7 * i - 3 * j);
      const x = (a[0] + (b[0] - a[0]) * t + 0.01 * Math.cos(i * 9.73 + j)) * (1 - taper * (0.5 - y));
      const dent = 0.037 * Math.cos(4.73 * i + j * 11.1);
      const points = [[x * 0.986, y * 0.986, -0.5]];
      if (level > 0) points.push([x, y, 0.31 + dent]);
      if (level === 2) points.push([x * (0.946 + dent), y * 0.939, 0.412 + dent * 0.52]);
      const inset = level === 0 ? 0.966 : 0.83;
      points.push([x * (inset - dent), y * (inset + dent), 0.456 + dent * 0.268]);
      ring.push(points);
    }
  }
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length],
      last = a.length - 1;
    for (let j = 0; j < last; j++) xyz.push(...a[j], ...b[j], ...b[j + 1], ...a[j], ...b[j + 1], ...a[j + 1]);
    xyz.push(0, 0, -0.5, ...b[0], ...a[0], 0.033, 0.066, 0.49, ...a[last], ...b[last]);
  }
  return geometry(xyz);
}
export const archStone = graduated((level) => limestone(0.288, level));
export const fieldstone = graduated((level) => limestone(0, level));

// Ragged ends catch light across the pressed end of a sheaf. These short
// blades lie against the flat face of the bale instead of projecting into
// the lane. The original chamfer and all strike surfaces are untouched.
export const chaff = graduated((level) =>
  plantMesh((face) => {
    const n = [11, 29, 56][level];
    for (let i = 0; i < n; i++) {
      const x = Math.sin(i * 37.39) * 0.318,
        y = Math.cos(i * 18.113) * 0.381;
      const a = (i * 0.649 + 0.897 * Math.sin(i * 1.332)) * PI;
      const dx = Math.cos(a),
        dy = Math.sin(a);
      const len = 0.058 + 0.074 * Math.sin(i * 17.71) ** 2;
      const width = 0.006 + 0.011 * Math.cos(i * 13.88) ** 2;
      const point = (l, s, h) => [x + dx * l - dy * s, y + dy * l + dx * s, h];
      const left = point(-len, 0, -0.427),
        center = point(0, -width, 0.093),
        right = point(len, 0, -0.382);
      const tint = 0.165 + 0.53 * Math.sin(i * 7.39) ** 2;
      face(left, center, right, 1, tint, false);
      face(left, right, point(0.023, width, 0.079), 1, tint + 0.254, false);
    }
  }),
);

// A low, spreading fan of folded heart-shaped leaves. It shades the lintel
// and hides the joint between the trailing ivy and the planted roof.
export const runner = graduated((level) =>
  plantMesh((face) => {
    const count = [6, 9, 12][level];
    for (let i = 0; i < count; i++) {
      const a = i * 2.391,
        root = [(i / (count - 1) - 0.5) * 0.796, 0.13 * Math.cos(a), -0.256];
      const side = Math.sin(a);
      const tint = 0.68 + 0.218 * Math.cos(i * 11.4);
      const mid = [root[0] + 0.072 * side, root[1] - 0.161, 0.192];
      const tip = [root[0] + 0.113 * side, root[1] - 0.497 + 0.12 * side, 0.236 + 0.14 * Math.sin(i * 3.9)];
      for (const f of [-1, 1]) {
        const ear = [mid[0] + 0.096 * f, mid[1] + 0.118 + 0.076 * side * f, mid[2] - 0.062];
        const edge = [mid[0] + 0.113 * f, mid[1] - 0.063 + 0.084 * f * side, mid[2] - 0.027];
        face(root, mid, ear, 0, tint - 0.154 * f);
        face(mid, edge, ear, 0, tint - 0.073 * f);
        face(mid, tip, edge, 0, tint - 0.271);
      }
    }
  }),
);

// Individual blooms taper down a curling stem. Colours are taken from each
// instance so the same mesh works for the inn and the honey seller.
export const raceme = graduated((level) =>
  plantMesh((face) => {
    const n = [8, 12, 19][level];
    const stem = (t) => [0.071 * Math.cos(t * 4.93), 0.5 - t, 0.042 * Math.sin(t * 7.81)];
    for (let i = 0; i < n; i++) {
      const t = i / n,
        a = i * 2.42;
      const base = stem(t),
        next = stem((i + 1) / n);
      const width = 0.85 - 0.535 * t;
      const lateral = (dx, dy, dz) => [
        base[0] + width * (Math.sin(a) * dz + Math.cos(a) * dx),
        base[1] + width * dy,
        base[2] + width * (Math.cos(a) * dz - Math.sin(a) * dx),
      ];
      const core = lateral(0, -0.087, 0.329),
        tip = lateral(0.016, -0.266, 0.346);
      face(base, next, [base[0] + 0.064, base[1], base[2]], 0, 0.25);
      for (const f of [-1, 1]) {
        const ear = lateral(f * 0.207, -0.027, 0.238),
          wing = lateral(0.163 * f, -0.159, 0.388);
        face(base, core, ear, 1, 0.18 + 0.213 * (f + 1));
        face(core, wing, ear, 1, 0.72 - 0.121 * f);
        face(core, tip, wing, 1, 0.49 + 0.211 * Math.sin(i * 7));
      }
    }
  }),
);

// A circular joinery panel in the original drum's frame. The cover, hinge and
// cast rays still use the same drum. Only the weathered skin is narrower at
// its rebates. Both faces of the open door have individual plank bevels.
export const roundDoor = graduated((level) => {
  const xyz = [],
    n = 14;
  const edge = (u, d) => {
    const z = Math.sqrt(Math.max(0, 0.25 - u * u));
    return [
      [u, d, z],
      [u, d, -z],
      [u, -d, -z],
      [u, -d, z],
    ];
  };
  const slice = (a, b) => {
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      // At each pole a plank ends in a single point on one face.
      if (b[k][1] !== b[j][1] || b[k][2] !== b[j][2]) xyz.push(...a[k], ...b[k], ...b[j]);
      if (a[k][1] !== a[j][1] || a[k][2] !== a[j][2]) xyz.push(...a[k], ...b[j], ...a[j]);
    }
  };
  for (let i = 0; i < n; i++) {
    const inset = level === 2 ? 0.0038 : 0.0027;
    const u = i / n - 0.5,
      v = (i + 1) / n - 0.5;
    const d = 0.498 - 0.038 * Math.cos(i * 4.77) ** 2;
    const a = edge(u, 0.388),
      b = edge(u + inset, d),
      c = edge(v - inset, d - 0.003),
      e = edge(v, 0.388);
    slice(a, b);
    if (level === 2 || i === 0 || i === n - 1) {
      const middle = edge((u + v) / 2, d + 0.008);
      slice(b, middle);
      slice(middle, c);
    } else slice(b, c);
    slice(c, e);
  }
  return geometry(xyz);
});

// A course of split shingles. The inner ends vanish into the roof skin,
// the lower edge stands proud and catches the sun. One instance per course.
export const shakeCourse = graduated((level) => {
  const xyz = [],
    count = [27, 33, 37][level];
  for (let j = 0; j < count; j++) {
    const u = (j + 0.021) / count - 0.5,
      v = (j + 0.98) / count - 0.5;
    const variation = 0.052 * Math.cos(j * 4.719);
    const a = [-0.501, -0.232, u],
      b = [-0.49, -0.243, v];
    const c = [0.482 + variation, 0.356, v],
      d = [0.495 + variation, 0.47 - 0.117 * Math.sin(j * 2.153), u];
    const e = [c[0], -0.418, v],
      f = [d[0], -0.433, u];
    xyz.push(...a, ...b, ...c, ...a, ...c, ...d, ...d, ...c, ...e, ...d, ...e, ...f);
    if (j === 0 || level === 2) xyz.push(...a, ...d, ...f);
    if (j === count - 1 || level === 2) xyz.push(...b, ...e, ...c);
  }
  return geometry(xyz);
});
