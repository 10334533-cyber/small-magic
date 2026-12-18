import * as T from 'three';
import { rng } from '../noise.js';

// One repeat covers roughly a metre and a half around the trunk, and
// three metres along a limb. Bake the work here once, never per tree.
function barkBrush() {
  const side = 192,
    columns = 11,
    rows = 6;
  const pixels = new Uint8ClampedArray(side * side * 4);
  const random = rng(78864);
  const grain = Float32Array.from({ length: 32 * 32 }, random);
  const cell = (x, y) => grain[(x & 31) + (y & 31) * 32];
  function wash(x, y, w, h) {
    x *= w;
    y *= h;
    const i = Math.floor(x),
      j = Math.floor(y);
    const u = x - i,
      v = y - j;
    const a = i % w,
      b = (i + 1) % w,
      c = j % h,
      d = (j + 1) % h;
    return ((1 - u) * cell(a, c) + u * cell(b, c)) * (1 - v) + ((1 - u) * cell(a, d) + u * cell(b, d)) * v;
  }
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const sites = Array.from({ length: columns * rows }, () => ({
    x: 0.18 + 0.64 * random(),
    y: 0.09 + 0.82 * random(),
    tint: random(),
  }));
  for (let j = 0; j < side; j++) {
    for (let i = 0; i < side; i++) {
      const u = i / side,
        v = j / side;
      const broad = wash(u, v, 6, 7),
        fine = wash(u, v, 27, 19);
      // Warped, tapered flakes. Make the vertical splits more pronounced
      // than the cross grain so the marks follow the growing wood.
      const x = u * columns + 0.68 * broad + 0.23 * fine;
      const y = v * rows + 0.45 * wash(u, v, 9, 5) + 0.13 * fine;
      let first = 9,
        second = 9,
        tint = 0,
        edge = 0,
        flank = 0;
      const a = Math.floor(x),
        b = Math.floor(y);
      for (let t = b - 1; t <= b + 1; t++) {
        for (let s = a - 1; s <= a + 1; s++) {
          const site = sites[((t + rows) % rows) * columns + ((s + columns) % columns)];
          const dx = x - s - site.x,
            dy = y - t - site.y;
          const d = dx * dx + dy * dy;
          if (d < first) {
            second = first;
            first = d;
            tint = site.tint;
            edge = Math.abs(dx);
            flank = dx;
          } else if (d < second) second = d;
        }
      }
      const gap = second - first,
        ridge = clamp(0.23 + edge * 1.8);
      const score = clamp(1 - gap * 8.9) * ridge;
      const curl = clamp(1 - Math.abs(gap - 0.165) * 6.4) * clamp(0.14 - flank * 2.3);
      const fibre = Math.sin((x * 3 + fine * 0.53 + broad * 0.41) * Math.PI * 2);
      const fleck = random() - 0.5;
      const k = (j * side + i) * 4;
      pixels[k] = 91 + 47 * tint + 24 * broad + 13 * fibre + 19 * fleck - 104 * score + 57 * curl;
      pixels[k + 1] = 255 * clamp((0.49 * wash(u, v, 9, 15) + 0.34 * fine + 0.17 * broad + 0.12 * fleck - 0.625) * 8);
      pixels[k + 2] = 255 * (0.59 * wash(u, v, 5, 11) + 0.26 * fine + 0.15 * wash(u, v, 24, 28));
      pixels[k + 3] = 255 * curl;
    }
  }
  const texture = new T.DataTexture(new Uint8Array(pixels.buffer), side, side);
  texture.name = 'Bellwater · flaking bark';
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// The two owning materials may be created and disposed in either order.
let brush,
  users = 0;
export function bindBark(material) {
  brush ??= barkBrush();
  users++;
  material.addEventListener('dispose', function release() {
    material.removeEventListener('dispose', release);
    if (!--users) {
      brush.dispose();
      brush = null;
    }
  });
  return brush;
}

export const barkShader = /* glsl */ `
uniform sampler2D tGroveBark;
vec3 paintBark(vec3 pigment,vec4 grain,float base){
  pigment*=mix(vec3(.75,.92,1.12),vec3(1.07,1.03,.88),grain.r)*(.06+1.89*grain.r);
  pigment+=vec3(.037,.024,.009)*grain.a;
  pigment=mix(pigment,vec3(.11,.164,.04)*(.64+grain.r),grain.g*(.13+.67*base));
  return pigment*(1.-base*.27);
}
`;
