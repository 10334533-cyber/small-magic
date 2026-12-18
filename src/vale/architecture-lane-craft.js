// Hand-cut profiles for Lantern Row. Small reusable meshes keep their
// silhouettes at lower tiers. The baker's UV channels hold the
// browning factor and the amount of pale crumb exposed by a score.
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three';
const tau = Math.PI * 2;
function variants(shape) {
  const high = shape(2);
  high.qualityVariants = { medium: shape(1), low: shape(0) };
  return high;
}
function profile() {
  const positions = [],
    pigment = [],
    indices = [];
  function point(x, y, z, toast = 1, flour = 0) {
    pigment.push(toast, flour);
    return positions.push(x, y, z) / 3 - 1;
  }
  function finish() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new Float32BufferAttribute(pigment, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }
  return { point, indices, finish };
}

// Long axis X. The crown opens at oblique slashes and the bottom
// flattens against a board. The same dough stretches into a baguette.
export const loaf = variants((level) => {
  const { point, indices, finish } = profile();
  // Save the tightest pairs of score lips for the close silhouette. Use
  // the same radial order at all tiers, omitting one slash on low.
  const rings =
    level === 0
      ? [0.103, 0.245, 0.464, 0.678, 0.877]
      : level === 1
        ? [0.076, 0.21, 0.314, 0.473, 0.601, 0.756, 0.93]
        : [0.066, 0.168, 0.231, 0.292, 0.419, 0.49, 0.56, 0.662, 0.736, 0.797, 0.932];
  const scores = level === 0 ? [1, 3] : level === 1 ? [1, 3, 5] : [2, 5, 8];
  const angles =
    level === 0
      ? [0, 56, 126, 180, 241, 297]
      : level === 1
        ? [0, 45, 93, 155, 207, 274, 318]
        : [0, 36, 74, 112, 157, 201, 252, 287, 325];
  const n = angles.length;
  const left = point(-0.5, -0.076, 0, 0.64);
  let prev;
  for (let i = 0; i < rings.length; i++) {
    const t = rings[i],
      r = Math.pow(Math.sin(Math.PI * t), 0.452);
    const slit = scores.includes(i);
    const current = [];
    for (let j = 0; j < n; j++) {
      const a = (angles[j] * Math.PI) / 180,
        c = Math.cos(a),
        s = Math.sin(a);
      const cut = slit ? Math.max(0, c + 0.036 * s) : 0;
      const lump = 1 + 0.018 * Math.sin(4 * a + t * 27) + 0.016 * Math.sin(3 * a - t * 11);
      const x = t - 0.5 + r * (0.086 * s + 0.097 * s * c);
      const y = Math.max(-0.469, -0.063 + r * 0.553 * c * lump) - 0.05 * cut;
      const z = r * (0.49 * s * lump + 0.013 * Math.sin(t * 24));
      const browning = 0.38 + 0.676 * Math.sqrt(Math.max(0, y + 0.47)) + 0.132 * Math.cos(3 * a + t * 29);
      current.push(point(x, y, z, browning, cut * (level === 2 ? 0.967 : 0.728)));
    }
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      if (!prev) indices.push(left, current[k], current[j]);
      else indices.push(prev[j], prev[k], current[k], prev[j], current[k], current[j]);
    }
    prev = current;
  }
  const right = point(0.5, -0.076, 0, 0.76);
  for (let j = 0; j < n; j++) indices.push(prev[j], prev[(j + 1) % n], right);
  return finish();
});

// One continuous rope of dough. The underpass turns back behind the
// crossing and both ends press onto the outside of the lower loop.
export const twist = variants((level) => {
  const { point, indices, finish } = profile();
  const path = new CatmullRomCurve3(
    [
      [-0.259, -0.197, 0.029],
      [-0.171, -0.168, 0.073],
      [0.017, 0.047, 0.102],
      [0.119, 0.202, 0.043],
      [0.246, 0.28, 0.027],
      [0.37, 0.229, 0.014],
      [0.407, 0.074, -0.007],
      [0.337, -0.118, -0.012],
      [0.219, -0.216, -0.03],
      [-0.004, -0.264, -0.018],
      [-0.232, -0.199, -0.024],
      [-0.365, -0.075, -0.021],
      [-0.409, 0.097, -0.016],
      [-0.357, 0.238, 0.012],
      [-0.235, 0.284, 0.031],
      [-0.111, 0.196, -0.021],
      [-0.008, 0.035, -0.057],
      [0.161, -0.146, 0.068],
      [0.285, -0.17, 0.032],
    ].map((p) => new Vector3(...p))
  );
  const steps = [22, 30, 36][level],
    n = [4, 5, 6][level];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      mid = path.getPointAt(t),
      tangent = path.getTangentAt(t);
    const wide = new Vector3(-tangent.y, tangent.x, 0).normalize();
    const rise = new Vector3().crossVectors(tangent, wide).normalize();
    const r = 0.069 - 0.006 * Math.cos(4 * tau * t) + 0.003 * Math.sin(9 * tau * t);
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        c = Math.cos(a),
        s = Math.sin(a);
      const p = mid
        .clone()
        .addScaledVector(wide, r * c)
        .addScaledVector(rise, r * s);
      const toast = 0.732 + 0.239 * s + 0.146 * Math.cos(12.38 * t + 2 * a);
      point(p.x, p.y, p.z, toast, s > 0.6 && (j + 7 * i) % 13 === 0 ? 0.164 : 0);
      if (!i) continue;
      const u = i * n + j,
        v = i * n + ((j + 1) % n);
      indices.push(u - n, v - n, v, u - n, v, u);
    }
  }
  for (let cap = 0; cap < 2; cap++) {
    const p = path.getPoint(cap),
      end = point(p.x, p.y, p.z, 0.743);
    for (let j = 0; j < n; j++) {
      const a = cap * steps * n + j,
        b = cap * steps * n + ((j + 1) % n);
      if (cap) indices.push(a, b, end);
      else indices.push(b, a, end);
    }
  }
  return finish();
});

// One sewn panel, with a rolled nose at the pole and a rounded hanging
// hem. Both sides use the same cut so the view from indoors is continuous.
export const clothPanel = variants((level) => {
  const { point, indices, finish } = profile();
  const width = [2, 3, 4][level],
    run = [2, 3, 3][level];
  for (let inside = 0; inside < 2; inside++) {
    function face(a, b, c) {
      if (inside) indices.push(a, c, b);
      else indices.push(a, b, c);
    }
    for (let j = 0; j <= run + 2; j++) {
      const t = Math.min(1, j / run);
      for (let i = 0; i <= width; i++) {
        const u = i / width - 0.5;
        const end = 1 - 4 * u * u;
        const fold = 0.031 * Math.cos(tau * u) * Math.sin(t * Math.PI);
        let y = 0.5 - 0.548 * t - 0.117 * Math.sin(t * Math.PI) - fold;
        let z = -0.5 + 0.954 * t + 0.018 * end * Math.sin(t * Math.PI);
        if (j === run + 1) {
          z = 0.486;
          y = -0.137;
        }
        if (j === run + 2) {
          z = 0.467 + 0.018 * Math.cos(u * tau);
          y = -0.351 - 0.137 * Math.pow(end, 0.571);
        }
        const at = point(u, y, z);
        if (!i || !j) continue;
        const before = at - width - 1;
        face(before - 1, at - 1, at);
        face(before - 1, at, before);
      }
    }
  }
  return finish();
});

// Both displays keep their original solid prop and its plank debris. Map
// the visible timber frame into that prop's unit box. An inset chest fills
// the recess behind the market baskets, so there is no false line of fire.
export const stallFrame = (() => {
  const { point, indices, finish } = profile();
  const corner = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  function timber(x, y, z, w, h, d) {
    const base = [];
    for (const k of [-1, 1]) {
      const ring = [];
      for (const [a, b] of corner) {
        const u = (x + a * w * 0.5) / 1.49,
          v = (y + k * h * 0.5 - 0.24) / 0.78,
          t = (z + b * d * 0.5) / 0.78;
        ring.push([u, v, t]);
      }
      base.push(ring);
    }
    // Each face gets its own normal, including the undersides of the rails.
    const quad = (a, b, c, d) => {
      const at = point(...a);
      point(...b);
      point(...c);
      point(...d);
      indices.push(at, at + 1, at + 2, at, at + 2, at + 3);
    };
    const [lower, upper] = base;
    quad(...lower);
    quad(...upper.slice().reverse());
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(lower[i], upper[i], upper[j], lower[j]);
    }
  }
  timber(0, 0.581, 0, 1.49, 0.098, 0.78);
  timber(0, -0.082, 0, 1.442, 0.092, 0.718);
  timber(0, 0.245, -0.264, 1.389, 0.572, 0.143);
  timber(0, 0.208, -0.061, 1.242, 0.467, 0.289);
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) timber(s * 0.649, 0.205, f * 0.299, 0.125, 0.709, 0.121);
    timber(s * 0.636, 0.224, -0.021, 0.081, 0.379, 0.507);
  }
  return finish();
})();

export const isLanternShop = (id) => id === 'bellbridge/baker' || id === 'bellbridge/weaver';
export const hasMarketDisplay = (id) => isLanternShop(id) || id === 'bellbridge/tallow';
