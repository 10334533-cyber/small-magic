import * as T from 'three';
import { rng } from '../noise.js';

// Small, isolated washes. Red and green carry the value and the tint of
// each stroke. Premultiplication keeps the petal colours stable through the mips.
export function gardenPaint() {
  const size = 128,
    layers = 13,
    paper = new Uint8ClampedArray(4 * size * size * layers);
  const random = rng(21523);
  function stroke(page, x, y, r, g, b) {
    if (x < 2 || x >= size - 2 || y < 2 || y >= size - 2) return;
    const i = ((page * size + y) * size + x) * 4;
    paper[i] = r;
    paper[i + 1] = g;
    paper[i + 2] = b;
    paper[i + 3] = 255;
  }
  function oval(page, x, y, w, h, a, value, core = 0) {
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let j = Math.floor(y - w - h); j <= y + w + h; j++) {
      for (let i = Math.floor(x - w - h); i <= x + w + h; i++) {
        const u = (c * (i - x) - s * (j - y)) / w,
          v = (c * (j - y) + s * (i - x)) / h;
        if (u * u + v * v > 1) continue;
        stroke(page, i, j, value * (1 + 0.16 * v + 0.09 * u), core, 0);
      }
    }
  }
  // A creamy oxeye, dark-eyed poppy, cornflower and a pink rosette.
  for (const [i, n] of [13, 5, 9, 6].entries()) {
    for (let j = 0; j < n; j++) {
      const a = (2 * Math.PI * (j + 0.07 * i)) / n;
      const r = i === 1 ? 24 : 32;
      const w = [7.3, 26.4, 13, 17][i];
      oval(i, 64 + Math.sin(a) * r, 64 + Math.cos(a) * r, w, 59 - r - random() * 6, a, 110 + random() * 45);
    }
    const centre = i === 1 ? 12 : i === 2 ? 10 : 17;
    oval(i, 64, 64, centre, centre, 0, 131, 255);
    oval(i, 61, 67, centre * 0.67, centre * 0.68, 0, 174, 255);
  }
  // Narrow spikes of bellflowers.
  for (let j = 0; j < 19; j++) {
    const dir = j % 2 ? -1 : 1;
    const y = 10 + j * 5.8;
    const width = 27 - 0.9 * j;
    oval(4, 63 + dir * width * 0.67, y, width * 0.64, 13, dir * 0.81, 92 + random() * 28 + j * 2.8);
  }
  // Tapered patches with staggered roots and independently bent tips.
  // Each stroke stays within a single ground-facing triangle.
  for (let k = 0; k < 6; k++) {
    const breeze = (random() - 0.5) * 36;
    for (let blade = 0; blade < 19; blade++) {
      const x = 9 + 110 * random();
      const reach = (127 - 1.67 * Math.abs(x - 64)) * (0.5 + 0.48 * random());
      const w = 1.71 + random() * 1.98;
      const lean = ((breeze + (random() - 0.5) * 42) * reach) / 110;
      const arch = (random() - 0.5) * 17;
      const shade = 0.67 + 0.49 * random();
      const straw = random() > 0.94 ? 167 : random() * 44;
      const rim = 0.34 + 0.57 * random();
      for (let y = 2; y < reach; y++) {
        const t = y / reach;
        const centre = x + lean * t * t + arch * t * (1 - t);
        // An irregular narrow heel leaves a little earth between stems,
        // so no two neighbouring strokes finish in the same flat line.
        const heel = Math.min(1, t / (0.14 + 0.43 * rim));
        const r = w * Math.pow(1 - t, 0.69) * (0.28 + 0.96 * heel);
        for (let i = Math.ceil(centre - r); i <= centre + r; i++) {
          const along = (i - centre) / r;
          stroke(k + 5, i, y, (along < -0.1 ? 113 : 168) * shade, straw, Math.min(255, Math.max(0, t - rim * 0.29) * 305));
        }
      }
    }
  }
  // Between the taller grass, a few rounded trefoils and white seedheads.
  for (let page = 11; page <= 12; page++) {
    for (let stem = 0; stem < 10; stem++) {
      const root = 15 + 10 * stem + 6 * random();
      const x = 64 + (root - 64) * 0.64 + 10 * random() - 5;
      const y = 23 + (71 - Math.abs(x - 64) * 1.95) * (0.43 + 0.45 * random());
      const k = 5 + 4 * random();
      for (let j = 2; j < y; j++) {
        const cx = root + (x - root) * (j / y) ** 2;
        for (let i = Math.ceil(cx - 1.9); i < cx + 1.9; i++) stroke(page, i, j, 112, 21, 83);
      }
      const phase = random() * Math.PI * 2;
      if (stem === 5 || (page === 11 && stem === 7)) {
        oval(page, x, y, 5.6, 6.4, phase, 189, 255);
      } else {
        for (let j = 0; j < 3; j++) {
          const a = phase + (j * Math.PI * 2) / 3;
          oval(
            page,
            x + Math.sin(a) * k * 0.72,
            y + Math.cos(a) * k * 0.72,
            k * 0.72,
            k,
            a,
            112 + 45 * random(),
            65 + random() * 77,
          );
        }
      }
    }
  }
  const paint = new T.DataArrayTexture(new Uint8Array(paper.buffer), size, size, layers);
  paint.name = 'Hollow Inn · meadow and herbs';
  paint.minFilter = T.LinearMipmapLinearFilter;
  paint.magFilter = T.LinearFilter;
  paint.generateMipmaps = true;
  paint.needsUpdate = true;
  return paint;
}
