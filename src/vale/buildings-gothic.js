// Stone dressings for the Academy. Each arch spans an existing lintel and
// disappears with it. The opening has no new supports or collision pieces.
import * as T from 'three';
import { PI, drum, fenestration, trim, wedge } from './buildings-kit.js';
import { star } from './buildings-heraldry.js';
import { bouquet } from './architecture-ivy.js';
import { ivy } from './buildings-landscape.js';

// Cut the stone corners without widening the existing supports. The
// renderer shares one 28-triangle skin across the hall, walk and library.
export const pier = (() => {
  const corner = 0.377;
  const path = new T.Shape();
  path.moveTo(-corner, -0.5);
  path.lineTo(corner, -0.5);
  path.lineTo(0.5, -corner);
  path.lineTo(0.5, corner);
  path.lineTo(corner, 0.5);
  path.lineTo(-corner, 0.5);
  path.lineTo(-0.5, corner);
  path.lineTo(-0.5, -corner);
  path.closePath();
  return new T.ExtrudeGeometry(path, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateX(-PI / 2);
})();

const cream = 0xe7cca2,
  limestone = 0xd5b68c,
  reveal = 0x91745d,
  shadow = 0x755947;
const line = (t, k) => {
  const u = 1 - t * t;
  return [u, t * Math.sqrt(1 + k * u)];
};

// The darker course immediately behind the moulding gives the recess a
// continuous underside. Both sides meet just underneath the solid lintel.
const spandrel = (() => {
  const section = new T.Shape();
  section.moveTo(-0.5, 0.5);
  for (let i = -6; i <= 6; i++) {
    const [u, v] = line(1 - Math.abs(i) / 6, 0.37);
    section.lineTo(Math.sign(i) * u * 0.5, v * 0.671 - 0.5);
  }
  section.lineTo(0.5, 0.5);
  section.closePath();
  return new T.ExtrudeGeometry(section, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();

// Sweep the section of a cut stone rib up to the point of the arch and
// down the opposite side. A single shared unit shape fits every bay.
// The broad reveal passes behind a smaller bead on the sun-facing edge.
function moulding(n, profile) {
  const pos = [],
    indices = [];
  for (let i = -n; i <= n; i++) {
    const t = 1 - Math.abs(i) / n;
    const a = Math.sign(i);
    const ring = [];
    for (const [w, h, z, k] of profile) {
      const [u, v] = line(t, k);
      ring.push([a * u * w * 0.5, h * v - 0.5, z]);
    }
    for (let j = 1; j < ring.length; j++) {
      const k = pos.length / 3;
      pos.push(...ring[j - 1], ...ring[j]);
      if (i === -n) continue;
      const last = k - 2 * (ring.length - 1);
      indices.push(last, k, k + 1, last, k + 1, last + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const section = [
  [0.944, 0.713, -0.5, 0.34],
  [0.944, 0.713, 0.015, 0.34],
  [0.977, 0.862, 0.5, 0.2],
  [0.994, 0.967, 0.5, 0.15],
  [1, 1, 0.24, 0.14],
  [1, 1, -0.5, 0.14],
];
const rib = moulding(6, section);
rib.qualityVariants = {
  low: moulding(4, [section[0], section[1], section[3], section[5]]),
  medium: moulding(5, [section[0], section[1], section[2], section[4], section[5]]),
};

export function lancet(q, id, x, y, z, w, rise, d, color, yaw = 0, detail = 1) {
  if (q.ctx.headless) return;
  q.add(x, y + rise * 0.5, z, w, rise, d, color, 'stone', 'trim', trim(id, { geometry: rib, yaw, trim: true, detail }));
}
export function cloisterBay(q, id, x, span) {
  if (q.ctx.headless) return;
  const { add } = q;
  // Carry the dressed masonry up in front of the lintel. Its lower edge
  // and the reveal keep the original aperture across all eight spans.
  add(x, 4.467, 0, span - 0.65, 2.52, 2.128, 0xa48868, 'stone', 'trim', trim(id, { geometry: spandrel }));
  for (const f of [-1, 1]) {
    const yaw = f < 0 ? PI : 0;
    // A recessed order sits in shadow under the projecting limestone
    // hood. The crown finishes just below the first row of slate.
    lancet(q, id, x, 3.221, 1.115 * f, span - 0.164, 2.453, 0.369, 0x947053, yaw);
    lancet(q, id, x, 3.287, 1.289 * f, span - 0.068, 2.454, 0.316, cream, yaw);
  }
  add(x, 5.788, 0, span + 0.045, 0.219, 2.352, 0xd5b389, 'stone', 'trim', trim(id));
}

export function cloisterPier(q, id, x, i, last) {
  if (q.ctx.headless) return;
  const { add } = q,
    bare = trim(id),
    bevel = trim(id, { geometry: pier }),
    fine = trim(id, { detail: 2 });
  // Shallow chamfered feet, clustered shafts and a projecting capital.
  // Everything is contained in the former 1.32 m width at walking height.
  add(x, 0.335, 0, 1.241, 1.02, 2.11, 0xa89472, 'wetstone', 'trim', bevel);
  add(x, 0.827, 0, 1.29, 0.152, 2.136, 0xc3a47a, 'stone', 'trim', bare);
  add(x, 1.956, 0.89, 0.372, 2.182, 0.061, reveal, 'stone', 'trim', fine);
  add(x, 2.962, 0, 1.115, 0.175, 2.323, 0x977654, 'stone', 'trim', fine);
  add(x, 3.145, 0, 1.316, 0.297, 2.643, cream, 'stone', 'trim', bevel);
  add(x, 3.262, 0, 1.248, 0.078, 2.769, 0xb28f69, 'stone', 'trim', fine);
  for (const s of [-1, 1]) {
    // The square returns of the pier continue the paired arch orders.
    add(x + s * 0.501, 1.947, 0, 0.063, 1.787, 1.196, 0xa78a6a, 'stone', 'trim', fine);
    add(x + s * 0.539, 1.947, 0, 0.046, 1.632, 1.029, 0xd4b88e, 'stone', 'trim', fine);
    add(x + s * 0.329, 1.92, 0.842, 0.307, 2.161, 0.402, 0xe0c395, 'stone', 'trim', bare);
    add(x + s * 0.329, 1.92, -0.842, 0.307, 2.161, 0.402, 0xe0c395, 'stone', 'trim', fine);
  }
  // Paired arches share a buttress. The intermediate posts stop below
  // the ridge, with taller gables over the standards and at the corners.
  const end = i === 0 || last;
  if (end) add(x, 4.534, 0, 0.873, 2.686, 2.278, limestone, 'stone', 'trim', bevel);
  if (i % 2 || end) {
    add(x, 4.54, 0, 0.665, 2.691, 2.847, 0xd5b78c, 'stone', 'trim', bare);
    add(x, 5.814, 0, 0.916, 0.214, 2.902, 0xbc996e, 'stone', 'trim', fine);
    add(x, 6.214, 0, 0.828, 0.756, 2.787, cream, 'stone', 'trim', bare);
    add(x, 6.872, 0, 0.896, 0.592, 2.822, limestone, 'stone', 'trim', trim(id, { geometry: wedge }));
    add(x, 6.552, 0, 0.854, 0.102, 2.846, 0xebcda3, 'stone', 'trim', fine);
  } else {
    add(x, 4.683, 0, 0.665, 2.979, 2.871, 0xd6ba8d, 'stone', 'trim', bare);
    add(x, 5.826, 0, 0.733, 0.152, 2.936, 0xc8a373, 'stone', 'trim', fine);
    add(x, 6.419, 0, 0.686, 0.505, 2.894, limestone, 'stone', 'trim', trim(id, { geometry: wedge }));
  }
  if (i % 2 === 0) {
    if (end) {
      ivy(q, id, x + 0.083, 5.842, 1.496, 1.21, 1.432, 0, 0x537337);
      ivy(q, id, x - 0.348, 5.726, 1.46, 1.282, 0.76, 0, 0x79933e);
    } else {
      ivy(q, id, x + (i === 2 ? -0.182 : 0.21), 5.824, 1.488, 1.09, i === 2 ? 1.851 : 1.467, 0, 0x64853a);
    }
    add(x, 0.187, 1.119, 1.214, 0.446, 0.455, 0xb79c73, 'wetstone', 'trim', bare);
    add(x, 0.398, 1.126, 1.254, 0.101, 0.478, cream, 'stone', 'trim', fine);
    add(x, 0.442, 1.121, 1.167, 0.145, 0.425, 0x4e702b, 'grass', 'trim', bare);
    for (const u of [-0.263, 0.252]) {
      add(
        x + u,
        0.622 + 0.056 * Math.sin(i + u * 3),
        1.234,
        0.754,
        0.54,
        0.415,
        u < 0 ? 0xca9ce1 : 0xffefd0,
        'bouquet',
        'trim',
        trim(id, { geometry: bouquet, detail: 2 }),
      );
    }
    ivy(q, id, x + (end ? -0.177 : 0.213), 0.526, 1.378, 0.68, end ? 0.382 : 0.295, 0, 0x708937);
  }
}

// The outer moulding wraps a dark chamfer above the clear passage.
// Its spring is high enough to clear both landings.
export function openPortal(q, id, z, f, hall) {
  if (q.ctx.headless) return;
  const { add } = q;
  const spring = hall ? 3.531 : 3.369;
  const rise = hall ? 2.277 : 1.938;
  const w = hall ? 5.091 : 4.708;
  const d = hall ? 0.66 : 0.514;
  const yaw = f < 0 ? PI : 0;
  const bare = trim(id);
  add(0, spring + rise * 0.5, z, w, rise, d, 0xa2876e, 'stone', 'trim', trim(id, { geometry: spandrel }));
  // Set the deep back order against the rebate. The pointed outer arch
  // is wider at the sill, leaving the passage unobstructed.
  lancet(q, id, 0, spring, z + d * 0.63 * f, w, rise, 0.644, 0x986e50, yaw, 2);
  lancet(q, id, 0, spring - 0.016, z + (hall ? 0.961 : 0.604) * f, w + 0.843, rise + 0.475, 0.577, cream, yaw);
  lancet(q, id, 0, spring, z - d * 0.56 * f, w + 0.25, rise + 0.177, 0.248, limestone, yaw + PI);
  for (const s of [-1, 1]) {
    const x = s * (hall ? w * 0.5 - 0.087 : 2.495);
    add(x, spring * 0.5, z + f * (hall ? 0.721 : 0.32), 0.238, spring, 0.561, 0x8c694e, 'stone', 'trim', bare);
    add(
      x + s * 0.208,
      spring * 0.5,
      z + f * (hall ? 1.029 : 0.757),
      0.311,
      spring,
      0.352,
      cream,
      'stone',
      'trim',
      trim(id, { geometry: drum }),
    );
    add(
      x + s * 0.127,
      spring - 0.078,
      z + f * (hall ? 0.728 : 0.456),
      0.555,
      0.175,
      hall ? 1.091 : 0.946,
      limestone,
      'stone',
      'trim',
      bare,
    );
    add(
      x + s * 0.247,
      0.366,
      z + f * (hall ? 0.721 : 0.446),
      0.527,
      0.737,
      hall ? 0.934 : 0.868,
      limestone,
      'stone',
      'trim',
      bare,
    );
    add(
      x + s * 0.263,
      0.708,
      z + f * (hall ? 0.721 : 0.446),
      0.554,
      0.114,
      hall ? 0.989 : 0.891,
      cream,
      'stone',
      'trim',
      trim(id, { detail: 2 }),
    );
  }
}

// The stairwell windows are blind on the inside of an existing wall. A
// carved head and stone sill frame the glass without projecting over a step.
export function readingWindow(q, id, f, z, stair = false) {
  if (q.ctx.headless) return;
  const { add } = q;
  const x = f * 10.435;
  const yaw = (-f * PI) / 2;
  const sill = stair ? 3.913 : 4.832;
  const spring = 6.741;
  const box = (u, y, d, w, h, b, col, mat, detail = 1) => {
    add(x - f * d, y, z + u, w, h, b, col, mat, 'trim', trim(id, { yaw, detail, trim: true }));
  };
  const w = stair ? 2.439 : 2.532;
  box(0, (sill + 7.673) / 2, 0.05, w, 7.673 - sill, 0.138, 0x6e9fc7, 'leaded');
  add(
    x - f * 0.14,
    spring + 0.703,
    z,
    w + 0.042,
    1.406,
    0.113,
    0xb49369,
    'stone',
    'trim',
    trim(id, { geometry: spandrel, yaw }),
  );
  lancet(q, id, x - f * 0.18, spring, z, w + 0.154, 1.249, 0.271, cream, yaw);
  for (const side of [-1, 1]) {
    const u = side * (w * 0.5 - 0.025);
    box(u, (sill + spring) * 0.5, 0.16, 0.148, spring - sill, 0.177, 0x886848, 'stone');
    box(u, (sill + spring) * 0.5, 0.233, 0.113, spring - sill, 0.143, cream, 'stone', 2);
    box(u, spring - 0.097, 0.184, 0.241, 0.194, 0.265, limestone, 'stone');
  }
  box(0, (sill + spring - 0.332) * 0.5, 0.127, 0.105, spring - 0.332 - sill, 0.128, 0xe3bc78, 'metal');
  box(0, sill - 0.076, 0.192, w + 0.347, 0.179, 0.523, cream, 'stone');
  box(0, sill - 0.221, 0.109, w + 0.162, 0.119, 0.214, 0xa68259, 'stone', 2);
  // The two smaller arches branch out of the mullion below a circular light.
  add(
    x - f * 0.136,
    spring + 0.361,
    z,
    0.558,
    0.11,
    0.558,
    0x476aca,
    'stained',
    'trim',
    trim(id, { geometry: drum, pitch: PI / 2, yaw, detail: 2 }),
  );
  for (const s of [-1, 1]) {
    lancet(q, id, x - f * 0.193, spring - 0.379, z + s * w * 0.244, w * 0.502, 0.766, 0.151, 0xe2b675, yaw, 2);
  }
  add(
    x - f * 0.135,
    spring + 0.361,
    z,
    0.639,
    0.075,
    0.639,
    0xe0b266,
    'metal',
    'trim',
    trim(id, { geometry: drum, pitch: PI / 2, yaw, detail: 2 }),
  );
}

// The tall side lights are set between the actual supports. A single wall
// owns the glass and frame. It can go missing while a ceiling rib survives.
export function clerestory(q, wall, f, side) {
  if (q.ctx.headless) return;
  const { add } = q,
    yaw = (-f * PI) / 2;
  for (const large of [false, true]) {
    const z = (large ? 6.555 : 3.348) * side;
    const w = large ? 3.03 : 1.184;
    const sill = large ? 3.69 : 3.302;
    const spring = 8.114,
      h = spring - sill;
    const y = sill + h * 0.5;
    // A face inside and out. Both occupy exactly the same masonry bay.
    fenestration(q, 7.79 * f, z, y, w, h, 0x5776ae, wall, -yaw);
    add(
      7.793 * f,
      spring + 0.714,
      z,
      w + 0.037,
      1.495,
      0.117,
      0x6184b2,
      'leaded',
      'trim',
      trim(wall, { geometry: wedge, yaw: -yaw }),
    );
    // The central mullion divides a pair of blue quarries. Only the inner
    // face carries the college glass, in the same solid bay as before.
    if (large) {
      for (const a of [-1, 1])
        add(7.039 * f, y, z + a * w * 0.25, w * 0.5, h, 0.146, 0x729ac8, 'quarryPane', 'trim', trim(wall, { yaw }));
    } else add(7.039 * f, y, z, w, h, 0.146, 0x7391bb, 'rosePane', 'trim', trim(wall, { yaw }));
    add(
      7.026 * f,
      spring + 0.704,
      z,
      w + 0.036,
      1.46,
      0.129,
      0x759bd0,
      'quarryPane',
      'trim',
      trim(wall, { geometry: wedge, yaw }),
    );
    add(6.949 * f, sill - 0.093, z, 0.321, 0.178, w + 0.239, limestone, 'stone', 'trim', trim(wall));
    add(6.895 * f, sill - 0.217, z, 0.223, 0.093, w + 0.087, shadow, 'stone', 'trim', trim(wall, { detail: 2 }));
    if (large) {
      add(6.922 * f, y, z, 0.148, h, 0.118, cream, 'stone', 'trim', trim(wall));
      add(6.857 * f, spring + 0.61, z, 0.121, 1.347, 0.083, 0xb48348, 'metal', 'trim', trim(wall, { detail: 2 }));
    }
    for (const a of [-1, 1]) {
      add(6.947 * f, y, z + a * w * 0.5, 0.163, h + 0.113, 0.124, 0xba9772, 'stone', 'trim', trim(wall, { detail: 2 }));
      // Keep the peaked return visible and bright against the interior.
      q.beam(
        [6.947 * f, spring, z + a * (w * 0.5 + 0.03)],
        [6.947 * f, 9.557, z],
        0.131,
        cream,
        'stone',
        'trim',
        trim(wall),
      );
    }
  }
  const z = 1.841 * side;
  add(6.978 * f, 1.964, z, 0.292, 3.928, 0.267, 0xb99167, 'stone', 'trim', trim(wall));
  add(6.949 * f, 3.832, z, 0.382, 0.221, 0.431, cream, 'stone', 'trim', trim(wall));
  add(6.906 * f, 0.32, z, 0.389, 0.671, 0.414, limestone, 'stone', 'trim', trim(wall));
}

export function sideDoor(q, lintel, f) {
  if (q.ctx.headless) return;
  const { add } = q;
  const yaw = (-f * PI) / 2;
  const box = trim(lintel, { yaw });
  // The gilt tympanum sits above the opening's original 3.935 m clear height.
  add(6.994 * f, 4.024, 0, 3.693, 0.169, 0.284, 0xab855f, 'stone', 'trim', box);
  add(6.948 * f, 4.142, 0, 3.783, 0.084, 0.245, cream, 'stone', 'trim', box);
  lancet(q, lintel, 6.946 * f, 3.957, 0, 3.894, 1.979, 0.352, cream, yaw);
  add(
    6.978 * f,
    4.675,
    0,
    0.897,
    0.276,
    0.897,
    0x334464,
    'plaster',
    'trim',
    trim(lintel, { geometry: drum, pitch: PI / 2, yaw }),
  );
  star(q, lintel, 6.821 * f, 4.675, 0, 0.624, 0.683, 0.058, 0xe8ae4c, 'metal', yaw);
}

// A recessed three-sided lantern stage carries the spire. Set the glazing
// into the full-width parts of the chamfered stone, between the string courses.
export function belfryHead(q, id, x, h, z, f) {
  if (q.ctx.headless) return;
  const { add } = q;
  const bevel = trim(id, { geometry: pier });
  add(x, h - 0.737, z, 2.281, 0.246, 2.281, limestone, 'stone', 'trim', trim(id, { detail: 2 }));
  add(x, h - 0.239, z, 2.514, 0.208, 2.514, 0xb39669, 'stone', 'trim', bevel);
  add(x, h - 0.063, z, 2.949, 0.227, 2.949, cream, 'stone', 'trim', bevel);
  add(x, h - 2.807, z, 2.202, 0.179, 2.202, limestone, 'stone', 'trim', trim(id, { detail: 2 }));
  for (const yaw of [f < 0 ? PI : 0, PI / 2, -PI / 2]) {
    const sx = Math.sin(yaw),
      sz = Math.cos(yaw);
    const point = (r, y) => [x + sx * r, y, z + sz * r];
    const win = trim(id, { yaw });
    add(...point(1.041, h - 2.099), 0.697, 1.251, 0.112, 0x293b63, 'leaded', 'trim', win);
    add(...point(1.044, h - 1.239), 0.723, 0.513, 0.12, 0x36466c, 'leaded', 'trim', trim(id, { geometry: wedge, yaw }));
    add(...point(1.102, h - 2.099), 0.065, 1.261, 0.068, 0xd0af73, 'metal', 'trim', trim(id, { yaw, detail: 2 }));
  }
  for (const a of [-1, 1]) {
    add(x + 0.817 * a, 5.543, z + 1.007 * f, 0.339, 10.133, 0.353, 0xb6986c, 'stone', 'trim', trim(id, { geometry: drum }));
  }
  add(x, 0.638, z, 2.552, 1.279, 2.552, limestone, 'stone', 'trim', bevel);
  for (const v of [2.43, 9.76]) {
    add(x, v, z, 2.27, 0.227, 2.27, 0xd8b889, 'stone', 'trim', bevel);
    add(x, v - 0.166, z, 2.18, 0.106, 2.18, 0xb39268, 'stone', 'trim', trim(id, { detail: 2 }));
  }
}
