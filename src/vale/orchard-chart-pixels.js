// The brass pins and compass mark above the inner doorway of Star Orchard.
// In the sky the fifth light falls on the optical axis of the roof telescope.
// Pin coordinates are in the same local metres as buildings-star.js.

const pins = [
  [-1.17, 0.173], [-0.887, -0.085], [-0.656, 0.064],
  [-0.423, -0.274], [-0.076, 0.138], [0.239, 0.287],
  [0.581, -0.173], [0.82, 0.155], [1.134, 0.067],
];
export const CHART_WIDTH = 576, CHART_HEIGHT = 224;
const width = CHART_WIDTH, height = CHART_HEIGHT, scale = 158;
const { sin, cos, floor, ceil, abs, min, max } = Math;

const plume = (x) => {
  const a = 1 / (1 + x * x);
  return a * a;
};

function strand(data, x, noise) {
  // The two spectral washes have one sharp, fraying hem and a broad halo.
  // Prepainting the fine fluting avoids evaluating it across the sky.
  const t = (x + 0.5) / width;
  const tail = sin(t * Math.PI);
  const edge = tail * tail;
  const a = 85 + 38 * cos(t * 6.12 + 1.03) + 29 * sin(11.97 * t + 0.25);
  const b = 121 - 36 * sin(t * 6.66 + 1.93) + 17 * sin(15.2 * t + 3.12);
  const fold = 0.73 + 0.16 * cos(t * 43.2) + 0.08 * sin(t * 127) + 0.06 * noise;
  const depth = 18 + 16 * cos(t * 20.57 + 0.77);
  const near = 1 / (27 + depth), far = 1 / (32 - 0.5 * depth);
  for (let y = 0; y < height; y++) {
    const j = 2 * (y * width + x);
    const u = y + 0.5 - a, v = y + 0.5 - b;
    const fade = edge * min(1, y / 21, (height - 1 - y) / 21);
    const satin = plume(u * (u < 0 ? 0.125 : near)) * fold;
    const silk = plume(v * (v < 0 ? far : 0.1));
    const hair = plume((u - 0.53 * depth) * 0.64) + plume((u + 5.5) * 0.39);
    const rose = 164 * silk + 63 * plume(v * 0.38) + 43 * plume((v - 7) * 0.42);
    const jade = 184 * satin + 67 * hair + 47 * plume((u + 17) / 46);
    data[j + 1] = min(255, 0.5 + 0.61 * fade * (rose + jade));
  }
}

function fleck(data, x, y, radius, light, falloff) {
  for (let j = floor(y - radius); j < y + radius; j++) {
    const dy = j + 0.5 - y;
    for (let i = floor(x - radius); i < x + radius; i++) {
      const dx = i + 0.5 - x;
      const k = 2 * (j * width + i);
      data[k] = max(data[k], 0.5 + light / (1 + falloff * (dx * dx + dy * dy)));
    }
  }
}

// All nine points have space for the full halo, even at the largest size.
function glint(data, x, y, size) {
  const radius = 20 * size;
  for (let v = floor(y - radius); v < y + radius; v++) {
    const b = abs(v + 0.5 - y) / size;
    for (let u = floor(x - radius); u < x + radius; u++) {
      const a = abs(u + 0.5 - x) / size, r2 = a * a + b * b;
      if (r2 > 400) continue;
      const j = 2 * (v * width + u);
      const feather = min(1, (400 - r2) / 250);
      const star = plume(a * 0.78) * plume(b * 0.78);
      const ray = plume(a * 1.67) * plume(b * 0.105) + plume(b * 1.83) * plume(a * 0.165);
      const flare = min(207, feather * (310 * star + 137 * ray + 58 / (1 + r2 * 0.22)));
      const halo = 44 * feather / (1 + 0.041 * r2);
      data[j] = min(255, 0.5 + flare + max(data[j], halo));
    }
  }
}

// RG8. Gold thread and stars share red. Two atmospheric washes share green,
// recovering the cool and warm sides of their crossing in the sky shader.
export function chartPixels() {
  const data = new Uint8Array(width * height * 2);
  let seed = 190713;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
  const project = ([x, y]) => [
    width / 2 + (x - pins[4][0]) * scale,
    height / 2 + (y - pins[4][1]) * scale,
  ];
  for (let x = 0; x < width; x++) strand(data, x, random());

  // Small travelling highlight on a fixed, softly weathered thread.
  const stars = pins.map(project);
  for (let i = 1; i < stars.length; i++) {
    const [x, y] = stars[i - 1], [u, v] = stars[i];
    const n = ceil(Math.hypot(u - x, v - y) * 1.5);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const light = 17.5 + 7.1 * sin(8 * t + i * 2.63);
      fleck(data, x + (u - x) * t, y + (v - y) * t, 2.5, light, 3);
    }
  }
  const [cx, cy] = project([-0.807, 0.024]);
  for (let j = 0; j < 550; j++) {
    const t = 2 * Math.PI * j / 550;
    const a = max(0, 7 + 10 * sin(t * 2.0 - 0.47));
    const r = scale * 0.4095;
    fleck(data, cx + r * cos(t), cy + r * sin(t), 2, a, 3.2);
  }
  for (let i = 0; i < 98; i++) {
    const x = 32 + random() * (width - 64);
    const y = 0.48 * height + (random() + random() - 1) * 82;
    const light = 14.5 + 74.5 * random() ** 3;
    fleck(data, x, y, 2, light, 6);
  }

  for (const [i, [x, y]] of stars.entries()) {
    const size = i === 4 ? 1.52 : i % 3 === 1 ? 1.19 : 0.73 + 0.21 * random();
    glint(data, x, y, size);
  }
  return data;
}
