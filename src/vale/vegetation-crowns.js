import * as T from 'three';
import { rng } from '../noise.js';

// Crown studies in a 128px square. Each group is [x,y,spread,rise] for
// one mass of leaves, from the two low, trailing arms up to the leader.
// Keep a window of daylight at each fork and a gutter for filtered mips.
const crowns = [
  [
    [27, 44, 20, 19],
    [99, 50, 20, 20],
    [55, 60, 24, 24],
    [40, 73, 20, 19],
    [84, 78, 24, 23],
    [63, 94, 18, 19],
  ],
  [
    [29, 56, 23, 23],
    [99, 39, 18, 19],
    [67, 46, 17, 16],
    [85, 68, 21, 22],
    [42, 88, 22, 19],
    [62, 82, 15, 20],
  ],
  [
    [38, 39, 18, 15],
    [97, 54, 23, 18],
    [59, 62, 24, 22],
    [33, 71, 21, 23],
    [88, 87, 17, 18],
    [62, 92, 22, 23],
  ],
  [
    [25, 50, 17, 21],
    [95, 56, 23, 24],
    [56, 51, 17, 14],
    [44, 76, 24, 23],
    [83, 91, 19, 21],
  ],
  [
    [27, 49, 21, 17],
    [98, 47, 22, 19],
    [70, 56, 21, 22],
    [39, 72, 17, 16],
    [83, 79, 24, 20],
    [61, 87, 16, 15],
  ],
  [
    [30, 44, 19, 21],
    [96, 66, 21, 24],
    [63, 60, 18, 17],
    [39, 80, 21, 18],
    [79, 95, 22, 19],
  ],
  [
    [34, 53, 25, 24],
    [99, 41, 19, 16],
    [72, 45, 16, 15],
    [82, 68, 22, 22],
    [41, 82, 16, 17],
    [63, 94, 17, 22],
  ],
  [
    [27, 56, 18, 18],
    [94, 42, 16, 18],
    [52, 59, 19, 22],
    [95, 71, 20, 21],
    [45, 91, 19, 20],
    [71, 88, 17, 18],
  ],
  // Tall roadside poplars carry short upright shoots to the tip.
  [
    [58, 23, 32, 13],
    [84, 37, 23, 14],
    [41, 46, 25, 16],
    [87, 58, 25, 15],
    [52, 65, 31, 13],
    [76, 80, 24, 11],
    [46, 89, 19, 13],
    [73, 94, 18, 10],
    [62, 109, 14, 8],
  ],
];

// Premultiplied channels retain their meaning through the mip chain.
// Red is the value of the stroke, green its horizontal facing and blue
// separates the shaded wood from the leaves. Lighting is applied in game.
export const crownLayers = crowns.length;
export function crownAtlas(extraLayers = 0) {
  const layers = crownLayers + extraLayers;
  const tile = 128;
  const data = new Uint8ClampedArray(tile * tile * 4 * layers);
  const random = rng(731311);
  const tau = Math.PI * 2;
  let base = 0;
  function daub(x, y, w, h, value, facing, wood = 0) {
    const x0 = Math.max(3, Math.ceil(x - w)),
      x1 = Math.min(124, x + w);
    const y0 = Math.max(3, Math.ceil(y - h)),
      y1 = Math.min(124, y + h);
    for (let v = y0; v <= y1; v++) {
      const b = (v - y) / h;
      for (let u = x0; u <= x1; u++) {
        const a = (u - x) / w;
        if (a * a + b * b > 1) continue;
        const i = base + 4 * (v * tile + u);
        data[i] = value * (1 + b * 0.15);
        data[i + 1] = 128 + 114 * facing + 13 * a;
        data[i + 2] = wood;
        data[i + 3] = 255;
      }
    }
  }
  function twig(x0, y0, x1, y1, r0, r1) {
    const count = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const r = r0 + (r1 - r0) * t;
      daub(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, 91 + 39 * t, 0, 255);
    }
  }
  for (const [n, groups] of crowns.entries()) {
    base = 4 * tile * tile * n;
    for (const [x, y] of groups.slice(0, 4)) {
      const fork = 10 + random() * 14;
      const bx = 64 + (x - 64) * (0.38 + 0.28 * random()),
        by = fork + (y - fork) * (0.26 + 0.39 * random());
      const px = 64 + (bx - 64) * 0.49,
        py = fork + (by - fork) * (0.48 + 0.29 * random());
      twig(64, fork, px, py, 3.5, 2.57);
      twig(px, py, bx, by, 2.8, 1.7);
      twig(bx, by, x, y, 2.1, 0.85);
      twig(bx, by, bx + 0.2 * (x - 64), by + 16, 1.6, 0.72);
    }
    for (const [x, y, w, h] of [[64, 68, 30, 33], ...groups]) {
      // Paint from the cool heart out to the little sun-facing sprays.
      // Individual leaf marks share the value of their patch of light.
      const wash = 48 + y * 0.82 + 14 * random();
      const flank = (x - 64) / 80;
      daub(x, y, w * 0.87, h * 0.82, wash * 0.72, flank);
      const turn = random() * tau;
      for (let j = 0; j < 29; j++) {
        const a = turn + j * 2.39996;
        const d = Math.sqrt((j + 1) / 28) * (0.55 + 0.47 * random());
        const u = d * Math.cos(a),
          v = d * Math.sin(a);
        const px = x + (w + 3) * u,
          py = y + (h + 3) * v;
        const slope = flank * 0.73 + 0.55 * u;
        const value = wash + v * 66 + (random() - 0.49) * 91;
        const size = 2.9 + random() * 3.3;
        daub(px, py, size, size * 0.9, value * 0.85, slope);
        for (let k = 0; k < 20; k++) {
          const angle = k * 2.4 + a;
          const radius = size * (0.25 + 1.23 * random());
          const dx = Math.cos(angle),
            dy = Math.sin(angle);
          const r = 0.57 + 1.32 * random();
          daub(
            px + radius * dx,
            py + radius * dy,
            r,
            r * (0.74 + 0.63 * random()),
            value + (random() - 0.34) * 87 + 25 * dy,
            slope + 0.16 * dx,
          );
        }
      }
    }
  }
  // Filter each profile independently. On the horizon a whole crown can
  // be a handful of pixels wide, too small for a shared sheet's gutters.
  const texture = new T.DataArrayTexture(new Uint8Array(data.buffer), tile, tile, layers);
  texture.name = 'Bellwater · distant broadleaf crowns';
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
