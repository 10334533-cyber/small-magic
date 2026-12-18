// Paint directly into one tightly packed RGBA buffer, in either a worker or the main thread.
export const W = 1008, H = 424;
const { min, max, abs, floor, ceil, sqrt, cos, sin, PI } = Math;

// The painter uses packed sRGB pigments. WebGL decodes them to linear light.
function tint(a, b, t) {
  const n = (256 * t) | 0;
  return (((a & 0xff00ff) * (256 - n) + (b & 0xff00ff) * n) >>> 8 & 0xff00ff) |
         (((a & 0xff00) * (256 - n) + (b & 0xff00) * n) >>> 8 & 0xff00);
}

export function portraitPixels() {
  const canvas = new Uint32Array(W * H);
  const rgba = new Uint8Array(canvas.buffer);
  let offset = 0, seed = 0;
  function rnd() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  }
  const jitter = (r) => (rnd() * 2 - 1) * r;
  const pick = (inks) => inks[floor(rnd() * inks.length)];

  // Single scanline of the brush, including fractional coverage at either end.
  function span(c, y, x0, x1, alpha) {
    if (y < -6 || y >= 206 || x1 <= -8 || x0 >= 328 || x1 <= x0) return;
    x0 = max(x0, -8);
    x1 = min(x1, 328);
    const row = offset + y * W, i = floor(x0), end = floor(x1);
    let k = row + i;
    canvas[k] = tint(canvas[k], c, alpha * (min(i + 1, x1) - x0));
    if (end <= i) return;
    if (alpha === 1) {
      for (++k; k < row + end; k++) canvas[k] = c;
    } else {
      for (++k; k < row + end; k++) canvas[k] = tint(canvas[k], c, alpha);
    }
    if (end < x1) canvas[k] = tint(canvas[k], c, alpha * (x1 - end));
  }

  function box(c, x, y, w, h, alpha = 1) {
    for (let j = floor(y); j < y + h; j++)
      span(c, j, x, x + w, alpha * (min(j + 1, y + h) - max(j, y)));
  }

  // Oval dabs and slanted strokes. A brush narrower than a pixel retains
  // its pigment weight instead of appearing and disappearing in thin lines.
  function dab(c, x, y, rx, ry, alpha = 1, lean = 0) {
    const r = ry + 0.3;
    for (let j = floor(y - ry); j < y + ry; j++) {
      const d = j + 0.5 - y;
      const half = rx * sqrt(max(0, 1 - d * d / (r * r)));
      const u = x + lean * d;
      span(c, j, u - half, u + half, alpha * min(1, r + 0.2 - abs(d)));
    }
  }

  function line(c, x, y, u, v, w = 1, alpha = 1) {
    if (y > v) return line(c, u, v, x, y, w, alpha);
    const dx = u - x, dy = v - y;
    if (dy < 0.25) return box(c, min(x, u), y - w * 0.5, abs(dx), w, alpha);
    if (abs(dx) > dy) {
      const slope = dy / dx;
      const a = min(x, u), b = max(x, u);
      for (let i = floor(a); i < b; i++) {
        const yi = y + (i + 0.5 - x) * slope - w * 0.5;
        const f = alpha * (min(i + 1, b) - max(a, i));
        for (let j = floor(yi); j < yi + w; j++) {
          if (i < -8 || i >= 328 || j < -6 || j >= 206) continue;
          const k = offset + i + j * W;
          canvas[k] = tint(canvas[k], c, f * (min(j + 1, yi + w) - max(j, yi)));
        }
      }
    } else {
      for (let j = floor(y); j < v; j++) {
        const xi = x + dx * (j + 0.5 - y) / dy;
        span(c, j, xi - w * 0.5, xi + w * 0.5, alpha * (min(j + 1, v) - max(j, y)));
      }
    }
  }

  const cuts = new Float32Array(64);
  function shape(c, p, alpha = 1) {
    let low = 206, high = -6;
    for (let i = 1; i < p.length; i += 2) { low = min(low, p[i]); high = max(high, p[i]); }
    for (let j = floor(low); j < high; j++) {
      const y = j + 0.5;
      let n = 0;
      for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) {
        const a = p[k + 1], b = p[i + 1];
        if ((a > y) === (b > y)) continue;
        const u = p[k] + ((p[i] - p[k]) * (y - a)) / (b - a);
        let t = n++;
        while (t > 0 && cuts[t - 1] > u) { cuts[t] = cuts[t - 1]; t--; }
        cuts[t] = u;
      }
      for (let i = 0; i < n; i += 2) span(c, j, cuts[i], cuts[i + 1], alpha);
    }
  }

  function wash(a, b, y0, y1) {
    for (let j = y0; j < y1; j++) {
      const start = offset + j * W - 8;
      canvas.fill(tint(a, b, (j - y0) / (y1 - y0)), start, start + 336);
    }
  }

  function light(c, x, y, r, alpha = 1) {
    for (let j = max(-6, floor(y - r)); j < min(206, y + r); j++) {
      const dy = (j - y) / r;
      const w = sqrt(1 - dy * dy) * r;
      for (let i = max(-8, ceil(x - w)); i < min(328, x + w); i++) {
        const dx = (i - x) / r, f = 1 - dx * dx - dy * dy;
        const k = offset + j * W + i;
        canvas[k] = tint(canvas[k], c, alpha * f * f);
      }
    }
  }

  // Broken strokes within a rising or falling oval of light.
  function flecks(inks, count, x, y, rx, ry, w = 2, h = 1, slope = 0, lean = 0) {
    for (let i = 0; i < count; i++) {
      const u = jitter(1), v = jitter(1) * (1 - 0.54 * u * u);
      const size = 0.4 + rnd() * 0.87;
      dab(pick(inks), x + u * rx, y + v * ry + u * slope, w * size, h * size, 0.48 + rnd() * 0.52, lean);
    }
  }

  function cloud(x, y, s, shade, mid, sun) {
    dab(shade, x, y, 50 * s, 8 * s, 0.52, -2);
    for (let i = 0; i < 19; i++) {
      const t = jitter(1);
      const h = s * (1.15 - t * t) * (6 + 12 * rnd());
      const u = x + 38 * s * t, v = y - h * 0.65;
      dab(mid, u, v, h * 1.8, h * 0.82, 0.73, -0.52);
      dab(sun, u + h * 0.54, v - h * 0.5, h * 1.14, h * 0.42, 0.75, -0.54);
      dab(shade, u - h, v + h * 0.53, h * 1.51, h * 0.5, 0.35);
    }
    flecks([shade, mid, sun], 27, x, y + 1, 59 * s, 6 * s, 6.4 * s, 0.95 * s, -3 * s, -1.6);
  }

  function gull(x, y, s, color) {
    for (const k of [-1, 1]) {
      const u = x + k * s * 0.59, v = y - s * (0.51 + 0.16 * k);
      line(color, x, y, u, v, s * 0.158);
      line(color, u, v, x + k * s, v + s * 0.09, s * 0.085);
    }
  }

  function fir(x, y, h, dark, sun) {
    const w = h * (0.12 + 0.073 * rnd());
    line(dark, x, y, x, y - h, h * 0.034);
    for (let i = 1; i < 10; i++) {
      const at = y - h + h * i * 0.091;
      for (const k of [-1, 1]) {
        const r = w * (0.36 + i * 0.078) * (0.63 + rnd() * 0.49);
        const c = k < 0 || rnd() < 0.53 ? dark : sun;
        dab(c, x + k * r * 0.45, at, max(0.7, r * 0.63), h * 0.078, 0.92, k * 0.78);
      }
    }
  }

  function hedge(x, y, u, v, h, dark, sun) {
    for (let a = x; a <= u; a += h * (0.25 + 0.37 * rnd())) {
      const r = h * (0.46 + rnd() * 0.48), b = y + (v - y) * (a - x) / (u - x);
      dab(dark, a, b, r, r * 0.8);
      dab(sun, a + 0.26 * r, b - r * 0.46, r * 0.71, r * 0.51, 0.72);
    }
  }

  // A crown of branches carries several masses of foliage. The outer leaves
  // take the brightest pigment and break the silhouette against the air.
  function leaves(x, y, r, shadow, mid, sun) {
    dab(shadow, x, y, r, r * 0.73);
    for (let i = 0; i < 24; i++) {
      const u = jitter(1), v = jitter(0.76) * sqrt(1 - u * u);
      const w = r * (0.104 + 0.24 * rnd());
      const c = u * 0.37 - v + jitter(0.38) > 0 ? mid : shadow;
      dab(c, x + u * r, y + v * r, w * 1.21, w, 0.96, -0.26);
      dab(c === mid ? sun : mid, x + u * r + w * 0.35, y + v * r - w * 0.6, w * 0.76, w * 0.58, 0.73, -0.48);
    }
    flecks([mid, sun, sun, shadow], floor(r * 2.64), x + r * 0.12, y - r * 0.19, r * 1.1, r * 0.65,
      0.57 + r * 0.056, 0.43 + r * 0.037, -r * 0.21, -0.45);
  }

  function wildflowers(x, y, r, h, bloom, shadow, sun) {
    for (let i = 0; i < 58; i++) {
      const u = x + jitter(r), b = y + jitter(h * 0.31);
      const s = h * (0.27 + rnd() * 0.71);
      line(rnd() > 0.35 ? shadow : sun, u, b, u + jitter(4), b - s, 1.11, 0.8);
      if (i % 2 === 0) {
        dab(pick(bloom), u, b - s, 0.86 + 0.93 * rnd(), 0.68 + rnd());
        dab(0xffdc8d, u + 0.41, b - s - 0.58, 0.75, 0.53);
      }
    }
  }

  function ripples(y, x, w, count, dark, sun, h = 206 - y) {
    for (let i = 0; i < count; i++) {
      const t = rnd(), u = x + jitter(w);
      const c = rnd() < 0.59 ? dark : sun;
      dab(c, u, y + h * t, (1 + 6 * rnd()) * (0.4 + t * 1.53), 0.33 + t * 0.76,
        0.25 + 0.64 * rnd(), jitter(1.2));
    }
  }

  // Drag wet paint from the skyline into the water. Each strip is slightly
  // displaced, with stronger ripples and less reflection nearer the eye.
  function water(y, far, deep, amount, reach = 206 - y) {
    for (let j = 0; j < reach; j++) {
      const t = j / reach, c = tint(far, deep, t);
      const src = offset + max(-6, y - 1 - j) * W, dst = offset + (y + j) * W;
      const shift = floor(jitter(1.9 + t * 4.52));
      for (let i = -8; i < 328; i++) {
        const p = canvas[src + max(-8, min(327, i + shift))];
        canvas[dst + i] = tint(c, p, (1 - t) * amount);
      }
    }
  }

  function pennant(x, y, s, c) {
    line(0x613948, x, y + 17 * s, x, y, s);
    shape(c, [x, y + s, x + s * 6, y, x + s * 15, y + s, x + s * 9, y + s * 3,
      x + s * 13, y + s * 6, x + s * 6, y + s * 5, x, y + s * 7]);
  }

  // A trail of broken marks along a path, wall or edge of foam.
  function drift(inks, n, x, y, u, v, spread, width = 2.5, height = 0.93) {
    for (let i = 0; i < n; i++) {
      const d = rnd(), t = 0.28 + 0.97 * rnd();
      dab(pick(inks), x + d * (u - x) + jitter(spread), y + d * (v - y) + jitter(spread),
        width * t, height * t, 0.36 + 0.62 * rnd(), jitter(1.2));
    }
  }

  // Lift wet pigment from one spot and drag it a few millimetres with
  // a dry brush. Preserve very fine edges under a broken top coat.
  function scumble() {
    for (let i = 0; i < 5450; i++) {
      const x = floor(328 * rnd()) - 4, y = floor(206 * rnd()) - 3;
      const c = canvas[offset + y * W + x];
      const hue = rnd() < 0.45 ? tint(c, 0xffdfb3, 0.097 * rnd()) : tint(c, 0x261846, 0.166 * rnd());
      const size = 0.57 + 1.18 * rnd();
      dab(hue, x + 0.53 + jitter(0.81), y + 0.5 + jitter(0.58), size * 1.86,
        size * 0.68, 0.28 + 0.41 * rnd(), -1.56 + 2.99 * rnd());
    }
  }

  function hills() {
    // The last cut at Cider Hill. A warm track leads through five strips
    // of grass to the striped sails, from the shade below the orchard.
    wash(0x4288c9, 0xf5e6bc, -6, 112);
    light(0xffefd5, 260, 48, 77, 0.46);
    cloud(113, 52, 1.42, 0xbcbbd5, 0xffebd9, 0xfff6d4);
    cloud(321, 32, 1.26, 0xcbbfd0, 0xffded2, 0xfff6d7);
    cloud(219, 69, 0.69, 0xc6c8dd, 0xf6ead8, 0xfff8e2);
    shape(0x8fa6bc, [-8, 73, 33, 65, 67, 81, 94, 76, 128, 90, 165, 83, 206, 72, 238, 78,
      278, 63, 302, 69, 328, 64, 328, 129, -8, 129]);
    shape(0xaabee1, [203, 74, 248, 80, 281, 64, 293, 74, 280, 71, 250, 92], 0.7);
    hedge(-9, 85, 132, 105, 8, 0x648da7, 0x91adba);
    shape(0x689795, [-8, 81, 55, 85, 117, 102, 184, 96, 253, 84, 288, 84, 328, 79, 328, 145, -8, 145]);
    shape(0xb4b768, [-8, 98, 34, 93, 72, 99, 147, 122, 170, 110, 206, 105, 253, 102,
      328, 111, 328, 163, -8, 163]);
    for (let x = 267; x < 336; x += 7) fir(x, 112 - (x - 267) * 0.085, 13 + rnd() * 18, 0x3e706b, 0x81a266);

    // Stone mill, timber cap, tiny windows and four canvas vanes.
    shape(0x675155, [183, 112, 189, 63, 208, 63, 217, 112]);
    shape(0xffd399, [194, 109, 197, 68, 208, 68, 215, 109]);
    shape(0xad7761, [192, 110, 194, 68, 200, 68, 198, 110]);
    shape(0x753645, [184, 69, 186, 61, 198, 52, 209, 59, 214, 68]);
    shape(0xdb6641, [198, 52, 210, 59, 214, 68, 201, 64]);
    line(0x653746, 184, 68, 215, 69, 2.1);
    for (let y = 78; y < 106; y += 12) box(0x4d3647, 202, y, y < 101 ? 2.5 : 5.2, 5.4);
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + 0.49, c = cos(a), s = sin(a);
      const p = (r, w) => [193 + r * c - w * s, 65 + r * s + w * c];
      shape(i === 1 ? 0xeabc8f : 0xfff4d4, [...p(9, 0), ...p(38, 0), ...p(38, 8), ...p(10, 4)]);
      for (let j = 14; j < 39; j += 6) line(0xa26a54, ...p(j, 0), ...p(j, 2 + j * 0.16), 0.75);
      line(0x513549, ...p(0, 0), ...p(40, 0), 2);
      line(0xffd59e, ...p(3, 1), ...p(38, 1), 0.79);
    }
    dab(0x4d3040, 193, 65, 3.9, 3.9);
    dab(0xfda441, 194, 64, 1.6, 1.6);

    line(0x743544, 191, 89, 213, 89, 1.9);
    for (let i = 0; i < 6; i++) box(0x8d533f, 189 + i * 4.6, 84, 1.12, 6.2);
    line(0x633645, 186, 85, 216, 85, 0.84);
    shape(0x773640, [213, 97, 216, 88, 230, 87, 237, 99, 237, 111, 213, 110]);
    shape(0xdc5e37, [209, 100, 216, 86, 229, 86, 224, 100]);
    shape(0xffdb97, [224, 100, 230, 89, 236, 100, 236, 109, 224, 109]);
    box(0x73493d, 229, 103, 3.2, 7);
    hedge(129, 116, 180, 107, 8.3, 0x417254, 0x91ac47);
    hedge(236, 106, 329, 115, 12, 0x426d52, 0x9bb04a);
    shape(0xefd15b, [-8, 128, 65, 124, 152, 112, 211, 104, 264, 111, 328, 129, 328, 206, -8, 206]);
    shape(0xb2bd44, [79, 149, 184, 127, 262, 118, 328, 125, 328, 206, 82, 206]);
    shape(0x689341, [-8, 104, 50, 112, 119, 136, 191, 167, 271, 182, 328, 191, 328, 206, -8, 206]);
    flecks([0xfdeb71, 0xd99831, 0xffeda6], 169, 142, 123, 62, 6, 3.5, 0.71, -11, -1.5);
    flecks([0xbcbf3f, 0x74a441, 0xd6c449], 232, 250, 149, 78, 22, 5, 1.1, -7, -2);
    shape(0xe3a353, [201, 106, 205, 106, 237, 120, 234, 125, 145, 158, 143, 166,
      232, 206, 117, 206, 101, 169, 109, 151, 142, 137, 223, 121]);
    shape(0xffda80, [203, 106, 235, 120, 226, 127, 154, 149, 144, 155, 137, 166, 221, 206,
      188, 206, 113, 162, 143, 140, 228, 122]);
    shape(0x3e7749, [-8, 130, 26, 148, 85, 159, 116, 171, 166, 206, -8, 206]);
    shape(0x467547, [171, 168, 234, 157, 292, 151, 328, 141, 328, 206, 264, 206, 222, 183]);
    flecks([0x4a7b39, 0xadc642, 0x91ad33], 167, 224, 166, 71, 6.5, 3.6, 1.2, -7, -2);
    // A broken trail of umber and straw in the ruts.
    const straw = [0xfcc474, 0xec9847, 0xffea8f], banks = [0x9a942a, 0x6e922e, 0xf0c035];
    drift(straw, 89, 124, 157, 202, 205, 8.5, 5.2, 1.15);
    drift(banks, 53, 119, 173, 140, 204, 7, 5.3, 1.9);
    drift(straw, 98, 216, 125, 125, 154, 2.6, 3.7, 0.77);
    drift(banks, 92, 220, 126, 147, 156, 1.9, 2.6, 0.81);
    drift(straw, 72, 200, 107, 234, 122, 1.5, 1.74, 0.63);
    flecks([0x659043, 0x577027, 0xbfb83a], 120, 54, 143, 74, 15, 6.5, 1.49, 6);
    for (let i = 0; i < 8; i++) {
      const t = i / 7, x = 252 + t * t * 77, y = 127 + t * t * 43;
      line(0x75443b, x, y - 7 - t * t * 17, x + 0.8, y, 2 + t * t * 3);
      if (i) line(0x664533, x, y - 5 - t * t * 11, 252 + (t - 1 / 7) ** 2 * 77, 122 + (t - 1 / 7) ** 2 * 32, 2);
    }
    for (const [x, y, h] of [[118, 124, 16], [91, 125, 20], [54, 136, 31]]) {
      line(0x513e34, x, y, x - 2, y - h, h * 0.13);
      leaves(x, y - h, h * 0.65, 0x23534c, 0x759638, 0xdcce4d);
    }
    shape(0x43313a, [0, 165, 9, 121, 12, 84, -8, 63, -8, 29, 18, 73, 58, 27, 91, 22,
      54, 46, 29, 78, 26, 126, 39, 157]);
    shape(0x69402e, [21, 124, 25, 80, 36, 72, 26, 92, 24, 118, 38, 156]);
    line(0xb76d38, 25, 112, 28, 80, 1.85);
    line(0x482738, 36, 69, 86, 32, 3.98);
    line(0x4c3132, 12, 140, 9, 92, 3.87);
    drift([0x84513c, 0x2b3231, 0x965335], 28, 17, 138, 19, 65, 6, 1.05, 3.28);
    for (const [x, y, r] of [[-8, 50, 37], [31, 15, 49], [68, 13, 32], [4, 2, 45], [95, 2, 21]]) {
      leaves(x, y, r, 0x183e39, 0x4e812b, 0xbdb832);
      flecks([0xf2782c, 0xc9372f], 9, x, y + 0.31 * r, r * 0.8, r * 0.53, 2.4, 2.43);
    }
    flecks([0x214d3e, 0x326444, 0x5d7f40], 121, 56, 175, 78, 17, 6.7, 2.6, 15);
    wildflowers(62, 189, 74, 25, [0xf5d253, 0xff8555, 0xfff3cd], 0x54803a, 0xaabe49);
    wildflowers(279, 195, 54, 29, [0x9891ff, 0xe8aeff, 0xff8770], 0x77a03e, 0xb1bf3d);
    drift([0x6a963e, 0x9caf2c, 0xb4b725], 43, 6, 61, 61, 41, 11.2, 2.5, 1.8);
    drift([0x638c30, 0x9c9f28, 0xe6cb2d], 41, 60, 34, 117, 5, 7.8, 2.14, 1.5);
    drift([0x648833, 0x85a030, 0xe6c834], 79, 236, 146, 328, 190, 17.8, 1.93, 0.94);
    for (const [x, y] of [[19, 175], [39, 182], [66, 169], [289, 171], [302, 163], [251, 180]]) {
      const shade = x < 100 ? 0xf9972c : 0xef5d48;
      line(0x37653a, x - 3, y + 17, x, y, 1.1);
      dab(shade, x, y, 3.07, 2.5);
      dab(0xffcd7a, x - 1, y - 1.35, 2.11, 1.15);
      dab(0x933028, x + 0.87, y + 0.2, 0.96, 1.1);
    }
    light(0xffc65c, 217, 90, 62, 0.085);
    gull(124, 27, 6, 0x5a658b);
    gull(135, 34, 3.7, 0x5a658b);
  }

  function moon() {
    // Star Orchard on the night of the Lyrids.
    wash(0x101748, 0x675dba, -6, 68);
    wash(0x675dba, 0xffa58e, 68, 117);
    light(0x88cbff, 92, 49, 57, 0.63);
    for (let i = 0; i < 258; i++) {
      const x = rnd() * 321, y = rnd() * 88;
      dab(0xd1ebff, x, y, 0.24 + rnd() * 0.44, 0.56, 0.26 + rnd() * 0.68);
    }
    for (const [x, y] of [[164, 29], [251, 19], [46, 48], [127, 64], [182, 48]]) {
      dab(0xffffec, x, y, 3, 0.53);
      dab(0xfffddb, x, y, 0.49, 4.1);
      light(0xb4e5ff, x, y, 6, 0.45);
    }
    for (const [x, y, s] of [[138, 43, 24], [183, 24, 40], [275, 45, 27]]) {
      line(0xffcbb5, x, y, x + s, y - s * 0.47, 0.78, 0.39);
      line(0xfffedd, x, y, x + s * 0.22, y - s * 0.104, 1.45);
    }
    light(0xffecd7, 92, 49, 32, 0.56);
    dab(0xfff8ce, 92, 49, 17.7, 17.7);
    dab(0x859ddd, 99, 44, 16.7, 16.7);
    light(0xb2c3ff, 104, 40, 19, 0.7);
    cloud(16, 95, 1.01, 0x6b5aa3, 0xad7ec8, 0xffabc3);
    cloud(155, 88, 0.83, 0x654c98, 0xa178b4, 0xffbebe);
    flecks([0xe5a2db, 0xb797d8], 36, 85, 73, 69, 4, 13.3, 0.67, -3, -0.6);
    shape(0x625998, [-8, 108, 26, 93, 77, 112, 124, 93, 146, 99, 161, 93, 209, 103, 328, 77, 328, 152, -8, 152]);
    shape(0x414b87, [-8, 105, 21, 108, 58, 117, 105, 110, 153, 119, 235, 97, 328, 98, 328, 154, -8, 154]);
    for (let i = 0; i < 40; i++) fir(rnd() * 336 - 8, 125, 13 + rnd() * 21, 0x334374, 0x45588c);
    wash(0x4e4784, 0x151b48, 122, 206);

    // Patinated copper, moonlit ribs and a long telescope.
    shape(0x313568, [155, 134, 161, 88, 231, 92, 239, 137]);
    box(0x6263a0, 162, 88, 63, 44);
    box(0xb2859b, 177, 91, 36, 42);
    box(0xffc596, 184, 92, 4, 36, 0.47);
    for (let i = 0; i < 89; i++) box(0x493668, 162 + rnd() * 60, 94 + rnd() * 29, 0.5 + 3 * rnd(), 0.78, 0.34);
    dab(0x232954, 194, 91, 39, 5);
    dab(0x32457b, 194, 86, 35, 29);
    box(0x615080, 158, 89, 73, 24);
    box(0xaf84a0, 169, 93, 48, 20);
    for (let i = -3; i < 4; i++) {
      const t = i / 3;
      for (let j = 0; j < 26; j++) {
        const u = j / 26 * 1.67, v = (j + 1) / 26 * 1.67;
        line(i < 0 ? 0x84cdd0 : 0x292b59, 194 + 35 * t * sin(u), 86 - 29 * cos(u),
          194 + 35 * t * sin(v), 86 - 29 * cos(v), i === -3 ? 2.5 : 1.29);
      }
    }
    drift([0x72baa8, 0x8f9476, 0x729aba], 22, 167, 72, 184, 59, 3.6, 1.36, 1.73);
    dab(0x322346, 193, 73, 8.4, 14.8, 1, 0.23);
    line(0x39223a, 193, 74, 160, 41, 9.8);
    line(0xdb984f, 194, 72, 161, 39, 5.1);
    line(0xffdf94, 194, 70, 162, 38, 1.5);
    line(0xae5a3c, 155, 45, 165, 35, 5);
    line(0xffd390, 153, 44, 163, 34, 1.55);
    for (const x of [169, 183]) {
      line(0x61283d, x - 4, x - 117, x + 4, x - 125, 3.17);
      line(0xffdc82, x - 3.57, x - 117.3, x + 4.43, x - 125.3, 1.22);
    }
    box(0x372950, 156, 87, 77, 6);
    line(0xcc8788, 156, 87, 229, 87, 1.8);
    for (const x of [170, 201, 220]) {
      const w = x === 220 ? 3.1 : 5.3;
      dab(0x4b2747, x, 103, w + 1.4, 7.1);
      dab(0xffbe5e, x, 103, w, 5.3);
      light(0xffb035, x, 103, 14, 0.64);
      line(0x713747, x, 97, x, 109, 1);
      line(0x713747, x - w, 103, x + w, 103, 1);
    }
    dab(0x371f48, 187, 117, 6, 8);
    drift([0x4a4651, 0x745397, 0x436774], 35, 160, 113, 196, 95, 3.12, 1.75, 1.43);
    box(0x482347, 181, 117, 12, 15);
    box(0xffbe65, 190, 117, 2.2, 13);
    light(0xff9237, 183, 121, 21, 0.41);
    box(0xffad41, 177, 115, 2.8, 3.7);
    shape(0x544785, [221, 111, 244, 101, 248, 107, 248, 132, 201, 142]);
    for (let j = 0; j < 13; j++) {
      const x = 230 + 8 * sin(j * 0.27) - j * j * 0.16;
      box(0x362857, x - 6, 104 + j * 2.69, 17, 3);
      box(0xc18f9d, x - 6, 104 + j * 2.69, 17, 1.15);
    }
    shape(0x2f4366, [-8, 133, 47, 146, 113, 141, 189, 125, 244, 132, 328, 128, 328, 206, -8, 206]);
    shape(0x1e2a50, [-8, 152, 134, 147, 201, 150, 328, 128, 328, 206, -8, 206]);
    shape(0x936887, [188, 126, 192, 126, 160, 147, 160, 153, 224, 180, 252, 206, 194, 206,
      185, 183, 131, 154, 140, 142]);
    flecks([0xfdab76, 0xffc064, 0xffccae], 42, 174, 134, 12, 3, 3, 0.71, -6);
    drift([0x805187, 0x705085, 0xab6b88, 0x884e69], 64, 142, 154, 223, 201, 10, 7.1, 1.37);
    drift([0x362857, 0x515692, 0x474186], 35, 148, 155, 186, 188, 4.1, 6, 1.52);
    drift([0xfb9a77, 0xe89479, 0xf88c67], 51, 145, 149, 175, 134, 3.4, 2.63, 0.75);
    drift([0x475982, 0x515992, 0x474186], 73, 186, 149, 251, 137, 11.4, 2.7, 1.11);
    drift([0x86b7a8, 0x66699b, 0xf8bd61], 29, 205, 138, 238, 132, 4.53, 1.09, 0.99);
    for (const [x, y, r] of [[21, 119, 21], [68, 125, 16], [117, 117, 13], [269, 110, 27]]) {
      line(0x201d44, x, y, x + 2, y + r * 1.8, r * 0.21);
      leaves(x, y, r, 0x191837, 0x393669, 0x687b9d);
      flecks([0xa4315b, 0xf48062], 13, x, y, r, r * 0.55, 1.56, 1.6);
    }
    shape(0x131731, [264, 176, 283, 128, 291, 73, 254, 41, 259, 36, 292, 55, 306, -6, 328, -6, 328, 206, 296, 206]);
    for (const [x, y, r] of [[237, 1, 30], [258, 24, 28], [293, 33, 43], [314, 6, 41], [13, 4, 45]])
      leaves(x, y, r, 0x12152f, 0x24234d, 0x404370);
    line(0x272546, 287, 125, 301, 51, 6.61);
    line(0x495883, 283, 126, 294, 68, 1.73);
    for (const [x, y] of [[250, 26], [270, 39], [38, 14], [12, 28]]) {
      dab(0x9f335e, x, y, 2.37, 2.85);
      dab(0xff945a, x - 0.84, y - 0.9, 0.98, 1.01);
    }
    flecks([0x725daa, 0x70b1ca, 0x425a98], 189, 74, 178, 88, 23, 3, 1.56, -10, -0.57);
    wildflowers(65, 194, 63, 21, [0xc882e6, 0xffb778, 0xff7394], 0x3a526a, 0x89a078);
    wildflowers(268, 203, 52, 30, [0x9760ba, 0xe4a9cc], 0x375374, 0x6295b6);
    // A brass armillary midway between orchard trees.
    box(0x4b426f, 92, 142, 14, 12);
    box(0x9984a4, 90, 140, 18, 3.5);
    box(0xae7149, 97.8, 134, 3.6, 7);
    for (let i = 0; i < 63; i++) {
      const a = i * 0.1;
      dab(i < 32 ? 0xc47c58 : 0xf8c05d, 99 + cos(a) * 9.8, 127 + sin(a) * 9.8, 0.82, 0.82);
      dab(0xa06847, 99 + cos(a) * 4.2 + sin(a) * 5.58, 127 + sin(a) * 8.1, 0.74, 0.74);
    }
    line(0xffc358, 86, 126, 111, 129, 1.76);
    dab(0xffbd4c, 99, 127, 2.81, 2.85);
    light(0xff9835, 99, 127, 12, 0.41);
    for (let i = 0; i < 35; i++) {
      const x = rnd() * 320, y = 113 + rnd() * 84;
      dab(0xffde69, x, y, 0.98, 0.84);
      light(0xffaf4f, x, y, 4.31, 0.38);
    }
  }

  function coast() {
    // Saltwind from the outer breakwater at the morning tide.
    wash(0x377aca, 0xffedd5, -6, 102);
    cloud(45, 46, 1.73, 0xaebadb, 0xffe8d7, 0xffffe8);
    cloud(246, 66, 1.08, 0xb7c4e1, 0xffe8e5, 0xfff8d6);
    cloud(306, 48, 1.15, 0xafc5da, 0xf5e8de, 0xfff7eb);
    shape(0x7299bd, [-8, 85, 120, 71, 160, 76, 172, 72, 212, 91, 252, 88, 305, 74, 328, 81, 328, 131, -8, 131]);
    shape(0x467e98, [176, 99, 222, 97, 262, 91, 289, 94, 328, 89, 328, 120, -8, 128]);
    for (let i = 0; i < 8; i++) {
      const x = -4 + 25 * i, y = 71 + jitter(11), c = [0xc36f54, 0xa4483d, 0xd36c36][i % 3];
      box(0xe2ae81, x, y, 24, 44);
      shape(c, [x - 1, y + 6, x + 5, y - 3, x + 23, y - 3, x + 26, y + 8]);
      box(0x715768, x + 17, y - 8, 3, 10);
    }
    hedge(-9, 91, 177, 99, 9, 0x397573, 0x9da547);
    box(0x624761, -8, 100, 193, 29);
    box(0xb3998b, -8, 113, 201, 5);
    box(0x4a4c62, -8, 117, 199, 10);
    for (let i = 0; i < 3; i++) {
      const x = 83 + i * 28, y = 59 + i * 8;
      box(0x62414b, x, y + 17, 36, 92 - y);
      box(0xd78c66, x + 19, y + 18, 16, 93 - y);
      shape(0xeeb181, [x + 16, y + 23, x + 28, y, x + 41, y + 23]);
      shape(0xa83430, [x - 6, y + 24, x + 5, y, x + 28, y, x + 17, y + 24]);
      line(0x672b31, x + 27, y, x + 42, y + 24, 3.2);
      line(0xffbe78, x + 28, y, x + 42, y + 24, 1.2);
      line(0x784142, x + 15, y + 24, x + 27, y, 2.5);
      for (let j = 0; j < 3; j++) {
        box(0x593649, x + 22 + j * 6, y + 23, 2.8, 6);
        box(0x603442, x + 20 + j * 7, y + 20, 1.35, 92 - y);
      }
      box(0x70323a, x + 26, y + 10, 4, 7);
      box(0x804245, x + 15, y + 20, 24, 2.2);
    }
    // Lamp and rope guards above the grey harbour keep.
    box(0x776475, 38, 43, 53, 74);
    box(0xf2bf8e, 59, 44, 31, 66);
    box(0xd4986d, 57, 47, 33, 5);
    box(0x935d54, 36, 39, 58, 8);
    for (let i = 0; i < 7; i++) box(i < 3 ? 0x896575 : 0xf4c391, 36 + i * 8.5, 33, 6.8, 11.3);
    for (let i = 0; i < 66; i++) box(0x875151, 59 + 29 * rnd(), 48 + 56 * rnd(), 1 + rnd() * 3, 1.47, 0.26);
    for (const x of [65, 82]) box(0x49364a, x, 57, 3.8, 8.2);
    box(0xb78667, 39, 73, 57, 40);
    box(0xe6b487, 53, 71, 41, 43);
    dab(0x51344b, 72, 95, 10.5, 12.5);
    box(0x463549, 61.5, 95, 21, 20);
    for (const x of [55, 86]) {
      box(0xc0472b, x, 76, 5, 26);
      box(0xffb532, x + 1, 76, 2.7, 25);
    }
    pennant(63, 18, 1.14, 0xcd413e);
    for (let i = 0; i < 7; i++) box(0xffc999, 44 + i * 8, 68, 6, 7);
    hedge(-8, 85, 35, 106, 12, 0x355368, 0x818f4b);

    // Crane and distant light.
    line(0x64424b, 166, 116, 166, 78, 4);
    line(0x60343f, 163, 86, 200, 63, 4);
    line(0x784345, 166, 105, 190, 71, 2);
    line(0x533844, 198, 64, 198, 91, 0.98);
    box(0x995642, 194, 91, 8, 7);
    box(0x877883, 225, 107, 103, 19);
    box(0xd7b689, 224, 106, 104, 4);
    shape(0xf9dbc1, [251, 108, 258, 62, 272, 62, 280, 108]);
    shape(0x726883, [251, 108, 258, 62, 264, 62, 263, 108]);
    box(0x493654, 254, 60, 22, 4);
    box(0x553349, 258, 48, 14, 12);
    box(0xffd568, 260, 50, 9, 9);
    shape(0xb03933, [254, 49, 264, 40, 275, 49]);
    for (const y of [72, 83, 97]) box(0x51415e, 267, y, 2.8, 4.8);
    light(0xffc957, 265, 55, 11, 0.45);
    for (let i = 0; i < 32; i++) {
      const x = 213 + rnd() * 111;
      dab(i % 2 ? 0x60566c : 0x967878, x, 120 + rnd() * 6, 2 + rnd() * 9, 3.9 + rnd() * 3);
    }
    box(0x4b92a8, 191, 110, 34, 15);
    ripples(110, 209, 16, 30, 0x376d8a, 0x8cd0cf, 15);
    box(0x77667c, 186, 107, 9, 17);
    box(0xc78c74, 192, 107, 3, 17);
    line(0x593941, 199, 63, 199, 91, 0.86);
    box(0xa05040, 194, 91, 9, 7);
    line(0xffb44c, 194, 91, 204, 91, 0.76);
    for (let x = 254; x < 278; x += 4) box(0x563542, x, 56, 0.91, 6.3);
    line(0x523143, 253, 56, 276, 56, 0.9);
    line(0x643950, 265, 42, 265, 36, 1.16);
    line(0xffcfa8, 273, 65, 278, 106, 1.49);
    flecks([0xa17f76, 0x92695d, 0xdbad8a], 34, 81, 105, 62, 9.7, 2.38, 0.74);
    line(0x53354a, 67, 92, 67, 113, 0.86);
    dab(0xffbc53, 67, 101, 1.63, 2.5);
    light(0xff8e21, 67, 101, 8, 0.54);
    for (let i = 0; i < 6; i++) {
      const x = 6 + 34 * i;
      box(0x573b48, x, 107 + (i % 3) * 2, 3.68, 16);
      box(0xebab80, x + 2.64, 107 + (i % 3) * 2, 1.25, 15);
    }
    drift([0xffecd1, 0xced5da, 0xffdcad], 30, 211, 121, 318, 122, 2.4, 3, 0.79);
    water(125, 0x46cbd1, 0x095d80, 0.74);
    ripples(125, 155, 171, 460, 0x235471, 0xbaf1e6);
    flecks([0xfff2d1, 0xffdc81], 67, 267, 151, 14, 24, 3.4, 0.68, -2);
    // A dinghy rides at its mooring in front of the quay.
    dab(0x18415d, 90, 165, 41, 6, 0.74);
    shape(0x6f3641, [50, 146, 71, 151, 122, 150, 138, 142, 122, 163, 66, 162]);
    shape(0xe5b582, [51, 146, 81, 151, 126, 147, 139, 141, 132, 149, 81, 156, 57, 152]);
    line(0x70353a, 90, 151, 89, 90, 2.5);
    line(0xf7cb9c, 89, 94, 57, 148, 0.93);
    line(0xffd7aa, 89, 94, 133, 145, 0.89);
    for (let i = 0; i < 6; i++) dab(i % 2 ? 0xffebc1 : 0xe79d6b, 71 + 7 * i, 109 - i, 5.8, 3.3, 1);
    box(0x3c1f34, 64, 152, 46, 1.96);
    line(0xf49e69, 73, 158, 125, 156, 1.35);
    drift([0xfff5cd, 0xe5ffd9, 0xffe589], 33, 48, 162, 126, 164, 1.8, 3.5, 0.64);
    for (const [x, y] of [[12, 168], [32, 188]]) {
      box(0x493042, x, y - 18, 9, 51);
      box(0xad5841, x + 6, y - 18, 2.32, 42);
      dab(0xeab77a, x + 4.51, y - 18, 4.56, 1.51);
      line(0xf1b274, x - 1, y - 8, x + 9, y - 9, 2.34);
    }
    line(0x885145, 19, 160, 32, 183, 2.05);
    line(0xd0a372, 35, 179, 66, 161, 1.5);
    light(0xffc074, 115, 65, 79, 0.127);
    gull(204, 39, 8.2, 0x4a5d80);
    gull(234, 23, 5.1, 0x344b72);
    gull(158, 44, 4.2, 0x5c5975);
  }

  function ship() {
    // Copper light on the homeward run. The cutter heels to starboard,
    // with the red mainsail thrown into shade against a lit jib.
    wash(0x5f588a, 0xf2866e, -6, 68);
    wash(0xf2866e, 0xffca75, 68, 126);
    light(0xffdb71, 76, 91, 76, 0.95);
    cloud(31, 39, 1.53, 0xac5876, 0xe88479, 0xffcc89);
    cloud(287, 76, 1.34, 0x954d71, 0xdf6869, 0xffb782);
    flecks([0xe96057, 0xffdd83, 0xffaa64], 41, 130, 69, 136, 11, 21, 1.65, -12, -1.4);
    dab(0xfff9c2, 76, 95, 17.2, 17.2);
    light(0xffeb8d, 76, 95, 30, 0.57);
    shape(0xb25d6b, [-8, 108, 9, 107, 54, 118, 77, 121, 128, 116, 162, 103, 210, 111, 265, 98,
      281, 104, 307, 90, 328, 89, 328, 136, -8, 136]);
    shape(0x5a405f, [-8, 103, 21, 111, 66, 126, -8, 126]);
    shape(0x62385b, [249, 126, 290, 105, 328, 100, 328, 126]);
    for (let x = 271; x < 328; x += 4) fir(x, 126 - 0.344 * (x - 262), 7 + rnd() * 9, 0x593557, 0x723a5a);
    water(126, 0xe26957, 0x251f4e, 0.37);
    ripples(126, 160, 168, 374, 0x493161, 0xff9354);
    flecks([0xffe88c, 0xffac48, 0xfff7bc], 145, 75, 161, 22, 39, 6.71, 0.73);
    dab(0x291d42, 193, 161, 72, 7, 0.63);
    for (const [x, r] of [[142, 11], [196, 24], [229, 9]]) {
      flecks([0x301f48, 0x693249, 0xa83448], 81, x, 178, r, 26, 5.5, 1.31, -6, -1.41);
    }
    // Spar, mast, pennant and two stays.
    const spar = 0x371738, umber = 0x6d2840, sun = 0xffd071;
    line(spar, 177, 147, 202, 18, 3.7);
    line(0xca653b, 175, 145, 200, 17, 0.99);
    line(spar, 201, 32, 96, 120, 1.1);
    line(spar, 201, 23, 252, 132, 1.27);
    line(spar, 178, 44, 233, 54, 2);
    line(spar, 171, 120, 248, 139, 2.81);
    shape(0xbf2937, [202, 17, 217, 14, 228, 16, 239, 14, 230, 21, 212, 21, 200, 25]);
    // Canvas bells out to the wind. Narrow alternating panels catch the sun.
    shape(0xffd380, [195, 38, 175, 77, 168, 114, 109, 110, 122, 104, 146, 79]);
    shape(0xffef99, [193, 40, 145, 87, 115, 108, 133, 85]);
    shape(0xdf7041, [166, 115, 142, 107, 175, 76]);
    shape(0xea833b, [120, 108, 159, 79, 147, 96, 162, 105]);
    line(0xfff9b5, 107, 111, 195, 38, 1.55);
    shape(0xd33c37, [200, 34, 221, 55, 239, 82, 246, 108, 242, 136, 178, 121, 188, 100, 196, 64]);
    shape(0x9f253b, [221, 55, 239, 82, 246, 108, 242, 136, 233, 130, 231, 97]);
    shape(0xf66030, [201, 35, 218, 95, 217, 115, 208, 111, 205, 90]);
    for (let j = 1; j < 5; j++) {
      const x = 177 + j * 12;
      line(0x943046, 201 + j * 1.5, 40 + j * 4, x + 9, 95, 0.86, 0.64);
      line(0x96233c, x + 9, 95, x, 121 + j * 2.4, 0.93, 0.67);
    }
    shape(0x91203b, [177, 123, 217, 102, 244, 129, 212, 115, 196, 127]);
    shape(0xffdc78, [180, 118, 187, 100, 197, 62, 200, 37, 201, 80, 194, 103]);
    // A gilded compass star, the crest of the college merchant fleet.
    shape(0xffc768, [215, 66, 217, 80, 227, 85, 216, 87, 212, 99, 210, 87, 201, 83, 211, 81]);
    line(0x9f5032, 149, 92, 166, 104, 1.11);
    line(0xffda68, 150, 91, 166, 102, 1.22);
    drift([0xffcc69, 0xff9a44, 0x8d2637], 31, 227, 73, 241, 131, 3.64, 1.14, 3.31);
    drift([0xf9953a, 0xffbc63, 0xffef9d], 29, 153, 78, 124, 105, 4, 1.65, 1.1);
    line(spar, 152, 133, 199, 34, 0.86);
    line(spar, 135, 139, 92, 118, 2.25);
    shape(0x381932, [110, 127, 150, 138, 213, 144, 253, 136, 242, 159, 207, 165, 141, 160]);
    shape(0x72303e, [129, 135, 182, 146, 236, 148, 233, 156, 143, 152]);
    line(sun, 112, 126, 205, 144, 1.83);
    line(sun, 204, 144, 251, 135, 1.36);
    for (let i = 0; i < 8; i++) box(0xffbc5a, 154 + 10.7 * i, 144 + i * 0.66, 2.95, 2.16);
    line(0x5f2437, 187, 138, 246, 133, 1.13);
    for (let i = 0; i < 7; i++) box(0x331933, 189 + i * 9, 137.6 - i * 0.76, 1.8, 6.9);
    line(0xd86a3f, 213, 155, 239, 151, 1.12);
    dab(0xffdd6b, 241, 130, 2.09, 2.09);
    light(0xffb739, 241, 130, 7, 0.48);
    flecks([0xffddd3, 0xffab69, 0xea8683], 74, 134, 158, 27, 5, 3, 1, 6, -0.8);
    flecks([0xff8886, 0xffbc79], 52, 259, 157, 42, 4, 7, 0.72, -1);
    for (const [x, y] of [[45, 182], [133, 192], [230, 184], [309, 164], [18, 139]]) {
      dab(0x2a2352, x, y, 23.1, 3.21, 0.64, -1.8);
      drift([0xdf726a, 0x984265, 0xf29864], 17, x - 23, y + 4, x + 19, y - 5, 1.92, 5.45, 0.72);
      flecks([0xffb673, 0xef885b], 6, x + 20, y - 5, 6.32, 1.64, 2.05, 0.63);
    }
    gull(95, 49, 8.5, 0x73394a);
    gull(111, 58, 4.8, 0x583357);
    gull(60, 66, 5, 0x583357);
    gull(283, 35, 10, 0x553054);
    gull(265, 45, 6, 0x57324f);
  }

  function forest() {
    // A ribbon of clear water under the mill path. Cold mist behind the
    // crossing, broad shafts of gold filtering through the wooded banks.
    wash(0xcfe8c2, 0x3b8e93, -6, 144);
    wash(0x439291, 0x153c51, 144, 206);
    for (let j = 0; j < 2; j++) {
      for (let x = -6; x < 328; x += 11 + rnd() * 11)
        fir(x, 109 + j * 12, 36 + rnd() * 79, j === 0 ? 0x75ae95 : 0x387976, j === 0 ? 0xa5cd8d : 0x5c9a77);
    }
    shape(0x276560, [-8, 0, 12, 21, 62, 67, 84, 87, 143, 101, 193, 62, 222, 44, 328, 15, 328, 142, -8, 142]);
    hedge(42, 78, 152, 85, 11, 0x306b65, 0x649c5b);
    for (const x of [38, 63, 162, 185, 226, 282]) {
      const y = 117 + jitter(15);
      line(0x345453, x, y, x + jitter(9), 0, 6 + rnd() * 5);
      line(0xb5ab64, x + 3, y, x + 7, 0, 1.44);
    }
    for (const [x, y, r] of [[178, 11, 53], [232, 48, 38], [238, 2, 52], [169, 40, 36], [29, 32, 47], [61, 31, 23]])
      leaves(x, y, r, 0x185653, 0x4e843b, 0xb8c937);
    light(0xfff8ae, 100, 39, 94, 0.71);
    for (const [x, y, r] of [[27, 119, 36], [52, 105, 26], [151, 112, 27], [161, 97, 14]])
      dab(0x334c57, x, y, r, r * 0.72);
    // Cascades cut into mossy terraces.
    for (const [x, y, w, h] of [[98, 83, 36, 26], [92, 107, 52, 19], [110, 127, 45, 18]]) {
      box(0x235150, x - w * 0.72, y + 7, w * 1.43, h - 4);
      dab(0x53a47b, x, y, w * 0.66, 4.7);
      for (let j = 0; j < 47; j++) {
        const p = x + jitter(w * 0.45);
        line(pick([0xb9ffff, 0x6bc4cc, 0xe3fff3]), p, y + jitter(1), p + jitter(w * 0.058), y + h,
          0.46 + rnd() * 2.73, 0.5 + rnd() * 0.49);
      }
      flecks([0xabefe4, 0xcffff6, 0xffffff], 33, x, y + h, w * 0.64, 3.5, 4, 1.31);
    }
    for (const [x, y, w] of [[102, 123, 14], [118, 148, 19], [162, 153, 6]])
      shape(0xfffabc, [x, -6, x + w, -6, x - 51, y, x - 54 - w, y], 0.195);
    light(0xffeda4, 96, 84, 48, 0.42);

    // The gables and lit lattice of the forester's house.
    shape(0x3f292c, [169, 93, 203, 53, 236, 90, 236, 125, 174, 125]);
    box(0x653a28, 228, 88, 59, 36);
    for (let y = 95; y < 122; y += 5) {
      box(0xb17643, 172, y, 55, 1.49, 0.61);
      box(0x352025, 229, y, 55, 1.64, 0.55);
    }
    shape(0x2c4234, [196, 53, 255, 47, 295, 88, 232, 94]);
    shape(0x90ab32, [201, 49, 257, 43, 296, 85, 236, 89]);
    flecks([0xcad541, 0xf5d85c, 0xa8ae33, 0x6f992d], 192, 248, 66, 38, 20, 5.8, 1.92, 0, 0.85);
    line(0x42272b, 163, 96, 204, 44, 6);
    line(0xf9aa58, 165, 96, 206, 44, 2);
    line(0x4d292c, 191, 40, 239, 95, 6);
    line(0xc47f48, 194, 40, 242, 95, 2.83);
    box(0x301c27, 184, 94, 14, 27);
    for (const y of [74, 79, 84, 89]) line(0x815338, 189 - (y - 74), y, 218 + (y - 74), y, 1.9);
    line(0xd68b45, 200, 61, 233, 95, 2.72);
    line(0x693927, 204, 59, 231, 95, 2.9);
    for (const x of [214, 255]) {
      box(0x2e232b, x - 9, 94, 17, 19);
      box(0xffa53f, x - 6, 96, 12, 14);
      box(0xffffba, x - 6, 96, 11, 6);
      light(0xff9621, x, 103, 18, 0.49);
      line(0x683321, x, 96, x, 111, 1.71);
      line(0x682e28, x - 7, 103, x + 7, 103, 1.44);
    }
    shape(0x40753e, [148, 126, 231, 116, 328, 108, 328, 206, 269, 206, 210, 168, 142, 145]);
    shape(0xcda145, [181, 122, 199, 118, 212, 127, 264, 136, 296, 163, 252, 170, 242, 145, 198, 134]);
    const turf = [0x70a22b, 0x497432, 0xa6b83f];
    drift(turf, 113, 162, 128, 216, 139, 7.6, 3.7, 1.7);
    drift(turf, 119, 211, 124, 289, 126, 6.22, 3.38, 1.31);
    drift([0x7a542d, 0x8d7d49, 0xfec86a], 39, 212, 130, 254, 138, 4, 3.79, 1.43);
    for (let i = 0; i < 4; i++) {
      box(0x553130, 181 - i, 119 + i * 2.4, 21 + i * 2, 2.5);
      box(0xf9bd61, 181 - i, 119 + i * 2.4, 21 + i * 2, 1.1);
    }
    shape(0x143d42, [-8, 74, 19, 94, 62, 129, 119, 148, 97, 172, 72, 206, -8, 206]);
    ripples(145, 148, 54, 154, 0x317d8c, 0xa0fff5);
    for (const [x, y, r] of [[264, 176, 41], [186, 158, 24], [226, 169, 34], [171, 140, 18],
      [75, 145, 28], [47, 160, 34], [67, 183, 31], [39, 206, 49], [155, 187, 12], [119, 162, 9]]) {
      dab(0x143140, x, y, r * 1.18, 0.6 * r);
      dab(0x355c60, x - r * 0.21, y - r * 0.17, r * 0.89, r * 0.43);
      dab(0x86a93b, x - r * 0.27, y - r * 0.46, r * 0.81, r * 0.23);
      flecks([0xd6d53e, 0x9cac2d, 0x476d35], 16, x, y - r * 0.54, r * 0.77, r * 0.14, 3, 1.2);
    }
    for (const [x, y] of [[37, 134], [106, 168], [175, 181], [194, 141], [40, 156], [53, 173], [102, 191]]) {
      const r = 6 + rnd() * 6;
      shape(0x284653, [x - r, y, x - 5, y - 9, x + 7, y - 7, x + r, y + 3, x - 4, y + 5]);
      shape(0x51716a, [x - r, y, x - 5, y - 9, x + 4, y - 8, x, y - 2]);
      flecks(turf, 13, x, y - 8, r * 0.77, 2.6, 1.95, 1.18);
    }
    flecks([0xacfae6, 0xffffcf, 0xbeffed], 45, 135, 168, 18, 12, 2.85, 0.94, -10);
    drift(turf, 84, 131, 129, 178, 125, 5.3, 2.75, 1.34);
    drift([0x183a42, 0x236342, 0x39713c], 63, 11, 103, 52, 144, 11.1, 5.73, 2.33);
    // The lantern walk.
    line(0x422128, 52, 126, 176, 120, 8.4);
    line(0xe59b54, 52, 122, 176, 116, 2.3);
    line(0x703624, 54, 108, 178, 102, 3.5);
    for (let i = 0; i < 6; i++) {
      const x = 54 + 23 * i, y = 102 - i * 1.14;
      box(0x52282a, x, y, 4, 30);
      box(0xe59447, x + 3, y, 1.41, 24);
      dab(0xfcbc6d, x + 2, y, 2.76, 1.43);
    }
    line(0x2d2332, 76, 127, 76, 139, 3.46);
    line(0x57272c, 101, 127, 76, 139, 2.72);
    line(0x382538, 129, 124, 148, 133, 3.56);
    box(0x3c2630, 146, 124, 3.73, 11);
    box(0x653438, 142, 83, 3, 34);
    line(0xeca850, 144, 82, 144, 113, 1.1);
    box(0x301e31, 138, 82, 11, 14);
    box(0xffc857, 140, 84, 7, 9);
    light(0xffad25, 144, 87, 19, 0.61);
    for (const [x, y, r] of [[2, 72, 39], [36, 14, 37], [7, 4, 38], [311, 35, 41],
      [258, -7, 37], [308, 111, 35], [287, 183, 42], [0, 182, 28]])
      leaves(x, y, r, 0x0e3636, 0x387038, 0x95ad24);
    wildflowers(29, 200, 47, 31, [0xff8861, 0xffef9d], 0x518640, 0xacbb38);
    wildflowers(269, 186, 57, 28, [0xfa7362, 0xffb152], 0x428040, 0x94bd53);
    for (const [u, v] of [[64, 197], [208, 196], [18, 147], [308, 149]]) {
      for (let j = -2; j <= 2; j++) {
        const x = u + j * 9, y = v - 22 + 3 * abs(j);
        line(0x829c39, u, v, x, y, 0.98);
        for (let t = 0.36; t < 1; t += 0.112) {
          const w = (4.4 - t * 3.2) * (j < 0 ? 1 : -1);
          line(j % 2 ? 0x76a635 : 0x92ba37, u + t * (x - u), v + t * (y - v),
            u + t * (x - u) + w, v + t * (y - v) - 3, 1.38);
        }
      }
    }
  }

  function college() {
    // Evensong, seen through the brass leaves of the Academy oak.
    wash(0x4e65a7, 0xf6c8b7, -6, 110);
    cloud(63, 52, 1.42, 0xb996b8, 0xffb89d, 0xffe9b3);
    cloud(229, 51, 0.86, 0xc084aa, 0xe295a5, 0xffdca8);
    hedge(-8, 98, 328, 84, 31, 0x484070, 0x837699);
    wash(0xed944e, 0x493454, 107, 206);
    for (let x = 9; x < 320; x += 8) fir(x, 109, 22 + rnd() * 27, 0x46375c, 0x97617e);
    box(0x926578, -8, 108, 336, 34);
    box(0x4d416a, -8, 93, 335, 12);
    box(0xffc27e, -8, 102, 336, 5);
    for (let x = -6; x < 330; x += 26) {
      dab(0x41365d, x + 10, 120, 10, 11);
      box(0x41365d, x, 119, 20, 21);
      box(0xe59973, x - 5, 112, 4, 30);
      box(0xfcc287, x - 6, 118, 6, 3);
      box(0xffbb6a, x + 10, 124, 3, 5);
      light(0xff7444, x + 12, 124, 10, 0.44);
    }
    shape(0x403361, [124, 58, 187, 60, 222, 99, 201, 122, 131, 133]);
    for (const x of [86, 173]) {
      const y = x > 100 ? 19 : 7;
      box(0x67435b, x - 7, y + 36, 17, 78);
      box(0xf0a774, x - 7, y + 36, 8, 84);
      shape(0x313261, [x - 10, y + 38, x, y - 1, x + 12, y + 38]);
      shape(0x725b88, [x - 10, y + 38, x, y - 1, x - 2, y + 38]);
      line(0xffdb9b, x - 11, y + 39, x, y - 1, 1.35);
      dab(0xffdf8c, x, y, 1.66, 1.72);
      box(0x52304c, x - 5, y + 41, 3.8, 10);
      box(0xffbe73, x - 10, y + 53, 19, 3);
    }
    shape(0x855971, [76, 78, 122, 34, 170, 75, 170, 146, 76, 146]);
    shape(0xf7bb84, [75, 78, 122, 34, 158, 78, 158, 145, 75, 145]);
    shape(0xdf8262, [120, 38, 147, 79, 146, 141, 161, 141, 161, 75]);
    line(0xffda91, 73, 80, 122, 30, 4);
    line(0x8a4a5c, 123, 30, 173, 78, 4.8);
    line(0xffd28a, 120, 29, 170, 80, 1.37);
    box(0xffbc75, 75, 76, 7, 68);
    box(0xf2976e, 157, 79, 7, 66);
    for (const x of [85, 152]) {
      box(0x9a594f, x - 2, 80, 4.8, 61);
      box(0xffdf95, x - 3, 80, 3.3, 61);
      box(0x884c43, x - 4, 119, 7.51, 2.83);
      box(0xfdc572, x - 5, 117, 8, 2.54);
    }
    drift([0xd7895e, 0xffcf88, 0xe58263], 66, 91, 88, 151, 88, 11, 1.7, 0.95);
    for (const x of [90, 148]) {
      box(0x602756, x - 4, 90, 10, 31);
      box(0xc23557, x - 3, 91, 7, 28);
      box(0xffe275, x - 1, 97, 3, 8);
      line(0xffba61, x - 6, 90, x + 7, 90, 2.21);
    }
    // Window tracery and the stone archivolts.
    for (let i = 0; i < 5; i++) {
      const c = [0xb96760, 0xffdf92, 0xad5e50, 0x793f59, 0x34254d][i];
      const w = 23 - i * 2.5;
      dab(c, 120, 121, w, w * 1.04);
      box(c, 120 - w, 120, 2 * w, 23);
    }
    line(0x9d4c4a, 120, 109, 120, 144, 1.67);
    for (const x of [101, 139]) {
      dab(0xffb735, x, 124, 1.8, 2.74);
      light(0xff8d36, x, 124, 5.39, 0.57);
    }
    line(0x70233d, 109, 127, 131, 127, 1.72);
    line(0x70233d, 109, 136, 131, 136, 1.72);
    dab(0xa24c56, 120, 76, 19.3, 19.3);
    dab(0xffdc91, 120, 76, 18, 18);
    dab(0x342951, 120, 76, 16, 16);
    for (let i = 0; i < 10; i++) {
      const a = i * PI / 5, c = cos(a), s = sin(a);
      const p = (r, w) => [120 + c * r - s * w, 76 + s * r + c * w];
      shape(i % 2 ? 0xe45093 : 0x37bbdd, [...p(3, 0), ...p(10, 3), ...p(15, 0), ...p(10, -3)]);
      line(0xffd88c, ...p(5, 0), ...p(10, 0), 1.43);
    }
    dab(0xffb951, 120, 76, 4, 4);
    light(0xff8054, 120, 76, 23, 0.27);
    for (let i = 0; i < 4; i++) {
      box(0x85516c, 99 - i * 3, 142 + i * 2, 42 + i * 6, 3);
      box(0xffc480, 99 - i * 3, 142 + i * 2, 42 + i * 6, 1);
    }
    shape(0xffb35e, [89, 150, 151, 150, 233, 206, -8, 206]);
    shape(0x8a8144, [-8, 142, 93, 144, 24, 181, -8, 190]);
    shape(0x68603a, [145, 147, 328, 135, 328, 206, 238, 206]);
    for (let i = 0; i < 5; i++) {
      const y = 153 + i * i * 2.17;
      line(0xc07353, 85 - 5 * i * i, y, 153 + 4 * i * i, y, 1.11);
    }
    for (let i = -3; i < 4; i++) line(0xc17358, 119 + i * 7, 151, 113 + i * 36, 206, 1);
    for (const x of [15, 56, 186, 215]) {
      dab(0x343847, x, 119, 7.8, 34 - rnd() * 10);
      dab(0x848231, x - 3, 119, 3.62, 26, 0.73);
    }
    hedge(-8, 149, 72, 145, 8, 0x423e39, 0xb09537);
    hedge(171, 153, 328, 148, 13, 0x553238, 0xd48829);
    drift([0xeaa334, 0xcc7b26, 0x787132, 0xfecc5e], 89, -3, 159, 78, 146, 7, 3.41, 1.05);
    drift([0x7f4f28, 0xa73928, 0xe27023], 119, 165, 150, 285, 137, 5, 3.39, 1.18);
    drift([0xd8ad2e, 0xf7c346, 0xff824a], 81, 189, 157, 275, 171, 8, 4, 0.93);
    shape(0x2f2034, [230, 184, 262, 161, 274, 84, 233, 43, 207, 37, 236, 34, 279, 65,
      258, 15, 262, 8, 286, 42, 320, 6, 324, 20, 303, 69, 299, 140, 327, 170, 327, 206, 251, 206]);
    line(0xbc5e36, 264, 163, 282, 89, 5);
    line(0x844034, 282, 89, 255, 58, 7);
    for (const [x, y, r] of [[201, 7, 25], [224, 24, 32], [235, 55, 27], [289, 19, 63], [315, 69, 32], [6, 6, 54]])
      leaves(x, y, r, 0x772638, 0xcc4124, 0xffaf27);
    line(0x30172b, 271, 64, 209, 21, 4.6);
    line(0x62222b, 273, 65, 213, 24, 2.36);
    drift([0xa32321, 0xd5491c, 0xf27315, 0xfaa222], 173, 191, 15, 274, 76, 14.87, 2.75, 1.95);
    drift([0xc72f1d, 0xf76413, 0xffc842], 113, 247, 3, 308, 48, 16.61, 3.29, 1.42);
    flecks([0x923633, 0x642d43, 0xab5439], 111, 203, 182, 146, 14, 13.41, 2.23, 12, -2.3);
    flecks([0x9c3721, 0xffd339, 0xf77524], 133, 203, 187, 153, 22, 2.14, 1.21, 4, 0.6);
    flecks([0xc73032, 0xf77829, 0xffdc42], 28, 189, 81, 69, 55, 1.6, 1.25, -28, -0.6);
  }

  // Faint canvas tooth is baked into the atlas, so no noise is evaluated
  // during a frame. Store bytes explicitly irrespective of host endianness.
  for (const [i, paint] of [hills, moon, coast, ship, forest, college].entries()) {
    offset = (i % 3) * 336 + 8 + (floor(i / 3) * 212 + 6) * W;
    seed = 4211 + i * 211;
    paint();
    scumble();
  }
  for (let i = 0; i < canvas.length; i++) {
    const p = canvas[i], n = (rnd() * 10 - 5) | 0;
    rgba[i * 4] = min(255, max(0, (p >>> 16) + n));
    rgba[i * 4 + 1] = min(255, max(0, ((p >>> 8) & 255) + n));
    rgba[i * 4 + 2] = min(255, max(0, (p & 255) + n));
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}
