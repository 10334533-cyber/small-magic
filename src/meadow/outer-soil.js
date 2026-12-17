import { BufferAttribute } from 'three';

// The distant hills are a coarse, rotated plane outside the meadow height atlas.
// Store the deepest cut in each vertex so overlapping samples and recasts don't
// accumulate depth. Only touch rows that intersect the incoming wave.
export function outerSoil(geometry) {
  const p = geometry.attributes.position;
  const { width, widthSegments } = geometry.parameters;
  const n = widthSegments + 1, step = width / widthSegments;
  const depth = new BufferAttribute(new Float32Array(p.count), 1);
  geometry.setAttribute('fault', depth);
  const original = new Map();
  function dirty(a, b) {
    for (const attribute of [p, depth]) {
      attribute.addUpdateRange(a * attribute.itemSize, (b - a + 1) * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
  return {
    carve(x, z, radius, drop) {
      if (Math.max(Math.abs(x), Math.abs(z)) + radius < 119) return;
      const cell = v => Math.floor((v + width / 2) / step);
      const right = Math.min(n - 1, cell(x + radius)), bottom = Math.min(n - 1, cell(z + radius));
      for (let j = Math.max(0, cell(z - radius)); j <= bottom; j++) {
        let a = Infinity, b = -1;
        for (let i = Math.max(0, cell(x - radius)); i <= right; i++) {
          const k = j * n + i, X = p.getX(k), Z = p.getZ(k);
          const u = Math.hypot(X - x, Z - z) / radius;
          if (u >= 1) continue;
          const d = drop * (1 - u * u) ** 2 * (.93 + .07 * Math.sin(X * 3 + Z * 1.7));
          if (d <= depth.getX(k)) continue;
          if (!original.has(k)) original.set(k, p.getY(k));
          p.setY(k, original.get(k) - d);
          depth.setX(k, d);
          a = Math.min(a, k);
          b = k;
        }
        if (a <= b) dirty(a, b);
      }
    },
    reset() {
      if (!original.size) return;
      for (const [k, y] of original) p.setY(k, y);
      original.clear();
      depth.array.fill(0);
      dirty(0, p.count - 1);
    },
  };
}
