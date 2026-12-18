import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4, Vector3 } from 'three';
import { pathAt } from './terrain.js';

const cream = 0xffedd1,
  rose = 0xec939b,
  gold = 0xf7c66e,
  lilac = 0xc3a8ff;
// Each pocket is a centre, half-length along the bank, bearing, height
// and blossom colour. Leave open stretches between successive groups.
const POCKETS = [
  // The apple press and old cart road
  [
    [-191.6, 89.4, 1.28, 0.4, 0.78, cream],
    [-174.5, 98.6, 1.8, 0.57, 0.94, rose],
    [-171.3, 101, 0.87, 0.72, 0.82, cream],
    [-163.1, 106.5, 1.11, 0.38, 0.89, cream],
    [-156.8, 110.4, 0.62, 0.64, 0.7, gold],
  ],
  // Hedge returns at the orchard gate, then the stile
  [
    [-136.6, 119.3, 0.97, 0.61, 0.78, cream],
    [-136.8, 118.36, 0.73, -0.71, 0.85, gold],
    [-130.98, 122.9, 1.38, -0.73, 0.85, cream],
    [-138.96, 130.35, 1.64, -0.8, 0.89, rose],
    [-143.34, 134.46, 0.76, -0.8, 0.71, cream],
    [-126.1, 128.1, 1.02, 0.83, 0.73, gold],
    [-123.05, 131.56, 1.69, 0.74, 0.98, cream],
    [-116.1, 146.41, 1.18, 0.37, 0.9, rose],
    [-107.08, 150.17, 1.24, 0.38, 1.04, cream],
  ],
  // The two exposed banks of the ford
  [
    [-66.49, 161.38, 1.37, -0.36, 0.82, cream],
    [-62.39, 157.1, 0.94, -0.58, 0.92, gold],
    [-57.85, 157.41, 0.68, 1.27, 0.69, rose],
    [-55.4, 162.56, 1.24, 1.34, 0.8, lilac],
    [-51.11, 155.77, 0.84, 1.39, 0.74, cream],
    [-48.36, 158.87, 1.34, 1.26, 0.78, gold],
    [-46.44, 163.75, 1.02, 1.27, 0.74, lilac],
    [-41.6, 153.13, 1.29, 0.71, 0.95, rose],
    [-35.41, 158.06, 0.87, 0.61, 0.87, cream],
    [-52.89, 169.27, 0.58, 1.55, 0.59, cream],
  ],
  // Climbing from the inn crossroads to the ridge
  [
    [-35.49, 148.83, 1.48, 0.61, 0.77, rose],
    [-28.77, 153.84, 1.12, 0.59, 0.94, cream],
    [-27.93, 163.49, 0.94, 1.23, 0.86, gold],
    [-30.26, 177.7, 1.81, -0.12, 0.81, cream],
    [-12.6, 171.58, 1.26, 0.48, 0.78, lilac],
    [-0.54, 180.69, 1.24, 0.28, 0.81, rose],
    [7.91, 177.21, 1.1, 0.18, 0.79, cream],
  ],
  // Blue sea holly and straw-coloured seed heads at the old signal tower
  [
    [18.84, 178.09, 0.98, 0.14, 0.74, lilac],
    [23.92, 178.26, 1.08, -0.26, 0.75, cream],
    [24.56, 174.64, 1.51, 0.31, 0.91, lilac],
    [25.37, 172.45, 0.65, 0.88, 0.87, gold],
    [27.4, 169.3, 0.93, 0.39, 0.88, cream],
    [29.91, 176.16, 0.86, 0.93, 0.73, lilac],
    [33.13, 174.65, 1.42, -0.31, 0.73, cream],
    [32.56, 183.84, 1.21, -0.14, 0.88, gold],
    [42.62, 180.41, 1.92, -0.51, 0.83, lilac],
  ],
  // Long descent towards Saltwind
  [
    [45.09, 172.02, 1.14, -0.64, 0.89, cream],
    [57.03, 170.36, 1.47, -0.65, 0.74, gold],
    [60.58, 159.14, 1.49, -0.9, 0.78, lilac],
    [71.87, 154.67, 1.27, -0.87, 0.86, cream],
    [81.2, 138.34, 1.09, -0.8, 0.79, rose],
    [87.01, 133.29, 1.42, -0.52, 0.98, gold],
    [93.27, 129.34, 1.79, -0.59, 0.9, cream],
    [107.44, 128.52, 1.01, 0.04, 0.78, lilac],
    [119.52, 122.58, 1.51, 0.12, 0.83, gold],
  ],
];

// A spray has three five-petalled blooms at different heights and two
// arching seed heads. The UVs encode pigment family and light at the tip.
// Both sides of a folded leaf catch light, even on a path walked backwards.
function sprig() {
  const positions = [],
    pigments = [];
  function tri(a, b, c, ink) {
    positions.push(...a, ...b, ...c);
    pigments.push(ink, 0.11, ink, 0.79, ink, 0.95);
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * 2.4,
      s = Math.sin(angle),
      c = Math.cos(angle);
    const tall = [0.94, 0.743, 0.847, 1.02, 0.817][i];
    const spread = [0.177, 0.417, 0.309, 0.334, 0.475][i];
    const point = (r, h, t = 0) => [c * r - s * t, h, s * r + c * t];
    const centre = point(spread, tall);
    tri(point(0, -0.12, -0.015), point(0, -0.12, 0.015), centre, 2);
    tri(point(-0.014, -0.12), point(0.014, -0.12), centre, 2);
    for (const side of [-1, 1]) {
      const h = 0.24 + 0.062 * side;
      const root = point((spread * (h * tall + 0.12)) / (tall + 0.12), h * tall);
      const tip = point(0.531, (h + 0.314) * tall, side * 0.153);
      const mid = point(0.312, (h + 0.234) * tall, side * 0.036);
      const outer = point(0.277, (h + 0.191) * tall, side * 0.213);
      tri(root, mid, tip, 2);
      tri(root, tip, outer, 2);
    }
    if (i >= 3) {
      const tip = point(spread + 0.104, tall + 0.152);
      const l = point(spread + 0.026, tall + 0.082, -0.029),
        r = point(spread + 0.026, tall + 0.082, 0.029);
      tri(centre, l, tip, 5);
      tri(centre, tip, r, 5);
      continue;
    }
    const ring = (a, k) => point(spread - 0.67 * k * Math.sin(a), tall + 0.74 * k * Math.sin(a), k * Math.cos(a));
    for (let j = 0; j < 5; j++) {
      const phi = j * 1.256637;
      const petal = ring(phi, 0.075 + 0.006 * Math.sin(phi + i));
      tri(centre, ring(phi - 0.477, 0.059), petal, 3);
      tri(centre, ring(phi + 0.463, 0.061), petal, 3);
    }
    const l = point(spread + 0.008, tall + 0.009, -0.019),
      r = point(spread + 0.008, tall + 0.009, 0.019);
    tri(l, r, point(spread - 0.006, tall + 0.023), 4);
    tri(r, l, point(spread + 0.022, tall - 0.006), 4);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new Float32BufferAttribute(pigments, 2));
  g.computeVertexNormals();
  return g;
}

export function fieldFlowers(material, world) {
  const geometry = sprig(),
    pose = new Matrix4(),
    scale = new Vector3(),
    tint = new Color();
  const patches = POCKETS.map((rows) => {
    const mesh = new InstancedMesh(geometry, material, rows.length * 5);
    mesh.name = 'Bellwater — flowering hedges';
    mesh.receiveShadow = true;
    mesh.visible = false;
    let slot = 0;
    for (const offset of [0, 0.632, -0.659, 0.987, -0.967]) {
      for (const [x, z, half, angle, height, color] of rows) {
        const seed = x * 0.58 + z * 0.339 + offset * 5.64;
        const t = offset * half,
          side = 0.24 * Math.sin(seed);
        const u = x + t * Math.cos(angle) - side * Math.sin(angle),
          v = z + t * Math.sin(angle) + side * Math.cos(angle);
        const y = world.ground(u, v),
          wet = (world.waterAt?.(u, v) ?? -Infinity) - y;
        if (pathAt(u, v) > 0.35 || wet > 0.069) continue;
        const size = height * (0.899 + 0.131 * Math.sin(seed * 0.38) - 0.122 * Math.abs(offset));
        const width = 0.828 + 0.17 * Math.cos(seed * 2.13);
        pose.makeRotationY(seed).scale(scale.set(width, size, width));
        pose.setPosition(u, y, v);
        mesh.setMatrixAt(slot, pose);
        mesh.setColorAt(slot++, tint.set(color).multiplyScalar(0.88 + 0.126 * Math.sin(seed)));
      }
    }
    mesh.count = slot;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    return { mesh, high: slot, medium: Math.ceil(slot * 0.58), range: 25 };
  });
  return { patches, geometry };
}

// Catch the light along the crests of the short grass. Each stroke bends
// in the wind with the hedge flowers and uses the same fire, ice and
// crater samples. Leave gaps to let the wheel ruts show through.
export function oatGrass(material, world, verges) {
  const positions = [],
    pigments = [],
    indices = [];
  for (let i = 0; i < 7; i++) {
    const s = i * 2.398;
    const x = (i - 3) * 0.081,
      z = 0.115 * Math.sin(s);
    const lean = 0.175 + 0.113 * Math.cos(s),
      height = 0.81 + 0.214 * Math.sin(1.46 * s);
    const width = 0.03 + 0.007 * Math.cos(2.4 * s);
    const point = (t, side) => {
      const bend = Math.max(0, t),
        w = side * width * (1 - 0.48 * bend);
      positions.push(x + (0.056 * bend + w) * Math.sin(s), t * height, z + bend * bend * lean + w * Math.cos(s));
      pigments.push(3, -0.6 + 2.8 * bend);
    };
    // Sink the roots below the slope at the steep inn turning. Only
    // five distinct vertices need to sample the ground for each blade.
    const a = i * 5;
    point(-0.47, -1);
    point(-0.47, 1);
    point(0.55, -1);
    point(0.55, 1);
    point(1, 0);
    indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a + 2, a + 3, a + 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(pigments, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const pose = new Matrix4(),
    scale = new Vector3(),
    tint = new Color(),
    straw = new Color(0xe3da5a);
  const patches = verges.map((row) => {
    const mesh = new InstancedMesh(geometry, material, row.length);
    mesh.name = 'Bellwater — wayside oats';
    mesh.receiveShadow = true;
    mesh.visible = false;
    let slot = 0;
    // Submit alternating tufts first so Medium can skip every second
    // tuft with a count change and keep the same contour.
    for (const phase of [0, 1])
      for (let i = phase; i < row.length; i += 2) {
        const [x, z, yaw, h, side] = row[i];
        const seed = x * 2.86 - z * 5.19;
        const jitter = 0.157 * Math.sin(seed);
        const u = x + jitter * Math.cos(yaw),
          v = z - jitter * Math.sin(yaw);
        const y = world.ground(u, v);
        if (world.waterAt?.(u, v) > y - 0.17 || pathAt(u, v) < 0.12) continue;
        const size = 0.85 + 0.175 * Math.sin(seed * 2.41);
        pose.makeRotationY(yaw + 0.468 * Math.cos(seed) + (side > 0 ? Math.PI : 0)).scale(scale.set(size, h, size));
        pose.setPosition(u, y, v);
        mesh.setMatrixAt(slot, pose);
        mesh.setColorAt(
          slot++,
          tint
            .set(0xa5db37)
            .lerp(straw, 0.28 + 0.277 * Math.sin(seed))
            .multiplyScalar(0.89 + 0.27 * size)
        );
      }
    mesh.count = slot;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    return { mesh, high: slot, medium: Math.ceil(slot * 0.5), range: 25 };
  });
  return { patches, geometry };
}
