// A handful of indexed masters cover the whole valley. Each master uses a
// unit radius and unit height; very different-sized trees share geometry.
import * as T from 'three';
import { rng } from '../noise.js';

const PI = Math.PI,
  TAU = PI * 2,
  sin = Math.sin,
  cos = Math.cos;
const bark = 0,
  foliage = 1,
  rock = 2,
  produce = 3,
  stalk = 4;
const normal = (x, y, z) => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const green = new T.Color('#79b83f'),
  lime = new T.Color('#bbce48'),
  deep = new T.Color('#347c42');
const palette = {
  oak: [deep, green],
  apple: [new T.Color('#327539'), new T.Color('#699929')],
  pine: [new T.Color('#153940'), new T.Color('#457957')],
  poplar: [new T.Color('#30633c'), new T.Color('#80a83f')],
  bush: [new T.Color('#2f6b37'), new T.Color('#8db831')],
};
const wood = new T.Color('#855035'),
  heartwood = new T.Color('#d9aa72'),
  granite = new T.Color('#b2aea3'),
  leaf = new T.Color('#558a30');
const scarlet = new T.Color('#df3420'),
  gold = new T.Color('#ffc12b');

function makeBuilder(R) {
  const pos = [],
    nrm = [],
    tone = [],
    flags = [],
    uv = [],
    indices = [],
    strokes = [];
  // flags: surface, cluster seed, signed billboard offsets (in units of tree radius)
  function vertex(p, n, c, mode, detail = 0, u = 0, v = 0, dx = 0, dy = 0) {
    pos.push(...p);
    nrm.push(...n);
    tone.push(c.r, c.g, c.b);
    flags.push(mode, detail, dx, dy);
    uv.push(u, v);
    return pos.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  // Fold the paint back around the second half of each ring. This keeps
  // a continuous surface texture without duplicating seam vertices.
  function ringAcross(k, sides) {
    const peak = Math.floor(sides / 2);
    return k <= peak ? k / peak : (sides - k) / (sides - peak);
  }
  // The bark is painted along the growing limb. Keep the width constant
  // through the taper so its fibres converge at the narrow tips. Negative
  // first coordinates leave the billboard and leaf motion paths untouched.
  function branch(points, sides, colour = wood, mode = bark, joint = -1) {
    let last,
      distance = 0;
    // A stem has two independent timber bodies. Duplicate only their shared
    // ring, so a released log never drags triangles out of a standing stump.
    // Bark has no billboard offsets. Its spare z channel identifies the log.
    function endGrain(ring, top) {
      // The cross section needs its own planar UVs and normal. Copy the
      // rim positions exactly so a resting log has no visible cracks.
      const start = pos.length / 3;
      const section = flags[4 * ring + 2];
      for (let k = 0; k < sides; k++) {
        const a = (k * TAU) / sides, j = 3 * (ring + k);
        vertex(
          [pos[j], pos[j + 1], pos[j + 2]],
          [0, top ? 1 : -1, 0],
          heartwood, bark, 0.5,
          -0.5 - 0.49 * cos(a), 0.5 + 0.49 * sin(a), section, 1,
        );
      }
      for (let k = 1; k < sides - 1; k++)
        indices.push(start, start + k + (top ? 1 : 0), start + k + (top ? 0 : 1));
    }
    const width = PI * (points[0][3] * 0.39 + points[1][3] * 0.61);
    for (let j = 0; j < points.length; j++) {
      const [x, y, z, r] = points[j],
        p = pos.length / 3;
      if (j) {
        const [px, py, pz] = points[j - 1];
        distance += Math.hypot((x - px) * 0.4, y - py, (z - pz) * 0.4);
      }
      for (let k = 0; k < sides; k++) {
        const a = (k * TAU) / sides,
          dx = cos(a),
          dz = sin(a);
        const tint = colour.clone().multiplyScalar((0.83 + 0.2 * cos(a * 3) + R() * 0.14) * (j === 0 ? 0.68 : 1));
        vertex(
          [x + dx * r, y, z + dz * r],
          normal(dx, 0.09, dz),
          tint,
          mode,
          R(),
          mode === bark ? -distance : 0,
          ringAcross(k, sides) * (mode === bark ? width : 1),
          joint < 0 ? 0 : j <= joint ? 1 : 2,
        );
      }
      if (last != null)
        for (let k = 0; k < sides; k++) {
          const q = (k + 1) % sides;
          quad(last + k, p + k, p + q, last + q);
        }
      last = p;
      if (joint < 0) continue;
      if (!j) endGrain(p, false);
      if (j === joint) {
        endGrain(p, true);
        last = pos.length / 3;
        for (let k = p; k < p + sides; k++) {
          pos.push(pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]);
          nrm.push(nrm[3 * k], nrm[3 * k + 1], nrm[3 * k + 2]);
          tone.push(tone[3 * k], tone[3 * k + 1], tone[3 * k + 2]);
          flags.push(mode, flags[4 * k + 1], 2, 0);
          uv.push(uv[2 * k], uv[2 * k + 1]);
        }
        endGrain(last, false);
      }
    }
    if (joint >= 0) endGrain(last, true);
    else for (let k = 1; k < sides - 1; k++) indices.push(last, last + k + 1, last + k);
  }
  // On a broad root the ring must follow the direction of growth, even
  // when it lies flat. Work in the true aspect ratio of the tree.
  function limb(points, sides, aspect, colour) {
    const path = points.map(([x, y, z]) => new T.Vector3(x, y * aspect, z));
    const width = PI * points[1][3];
    let distance = 0;
    const direction = new T.Vector3(),
      side = new T.Vector3(),
      up = new T.Vector3(),
      n = new T.Vector3();
    for (let j = 0; j < path.length; j++) {
      const center = path[j],
        r = points[j][3],
        start = pos.length / 3;
      if (j) distance += center.distanceTo(path[j - 1]) / aspect;
      direction.subVectors(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]).normalize();
      side.set(direction.z, 0, -direction.x).normalize();
      up.crossVectors(direction, side);
      for (let k = 0; k < sides; k++) {
        const angle = (TAU * k) / sides;
        n.copy(side).multiplyScalar(cos(angle)).addScaledVector(up, sin(angle));
        const tint = colour.clone().multiplyScalar(0.69 + 0.24 * R() + 0.16 * cos(angle * 3));
        if (n.y > 0.48) tint.lerp(leaf, 0.18 + 0.36 * R());
        vertex(
          [center.x + n.x * r, (center.y + n.y * r) / aspect, center.z + n.z * r],
          n.toArray(),
          tint,
          bark,
          R(),
          -distance,
          ringAcross(k, sides) * width,
        );
        if (j > 0) {
          const next = start + ((k + 1) % sides);
          quad(start + k - sides, next - sides, next, start + k);
        }
      }
    }
  }
  function card(p, n, c, mode, tile, width, height, angle = 0, buried = false) {
    // Keep the other branches and fruit on the same random sequence.
    const k = R();
    if (buried) return;
    const i = pos.length / 3,
      ca = cos(angle),
      sa = sin(angle);
    for (const [s, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const x = s * width * 0.5,
        y = (mode === 7 ? t + 1 : t) * height * 0.5;
      vertex(
        p,
        n,
        c,
        mode,
        k,
        ((tile % 4) + 0.5 + s * 0.492) / 4,
        ((tile >> 2) + 0.5 + t * 0.492) / 4,
        x * ca - y * sa,
        x * sa + y * ca,
      );
    }
    strokes.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  // A broken skirt of boughs, with a concave dark underside. Points extend
  // down and out. The tips carry sprays of needles in the same directions.
  function tier(y, r, angle, rays, tint, needles) {
    const top = vertex([0, Math.min(1.017, y + 0.153), 0], [0, 1, 0], tint, foliage);
    const shade = tint.clone().multiplyScalar(0.48);
    const bottom = vertex([0, y - 0.022, 0], [0, -1, 0], shade, foliage);
    const start = pos.length / 3;
    for (let i = 0; i < 2 * rays; i++) {
      const a = angle + (i * PI) / rays;
      const dx = cos(a),
        dz = sin(a),
        tip = i % 2 === 0;
      const reach = r * (tip ? 0.82 + 0.14 * R() : 0.44 + 0.17 * R());
      const y1 = y + (tip ? -0.045 + 0.031 * R() : 0.034 + 0.013 * R()) * r;
      const n = normal(dx, 0.65, dz);
      const col = tip
        ? tint
            .clone()
            .lerp(green, 0.07 * R())
            .multiplyScalar(1 + 0.42 * R())
        : shade;
      vertex([dx * reach, y1, dz * reach], n, col, foliage);
      const next = start + ((i + 1) % (rays * 2));
      indices.push(top, next, start + i, bottom, start + i, next);
      if (tip) needles.push({ dx, dz, n, reach, y1, col });
    }
  }

  // Irregular rounded forms. Normals point partly out of the whole tree and
  // partly out of the local bough to catch sunlight along the canopy rim.
  function globe(center, scale, sides, rows, kind, c, sprays = 0) {
    const [cx, cy, cz] = center,
      [rx, ry, rz] = scale,
      isRock = kind === 'rock',
      broad = kind === 'oak' || kind === 'apple';
    // A bough grows up from a fork and trails down at its rim. Preserve
    // the branch tip and crown centre at both levels of detail. Opening
    // the inner skirts leaves some of those forks visible from below.
    const lift = broad ? 0.16 + 0.19 * sin(cx * 7 + cz * 5) : 0;
    function profile(x, y, z) {
      if (!broad || y >= 0) return y;
      return y * (1 - lift - 0.45 * Math.max(0, 1 - 1.44 * (x * x + z * z)));
    }
    const seed = R() * TAU;
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        angle = (t - 0.5) * PI,
        ny = isRock ? Math.sign(angle) * Math.abs(sin(angle)) ** 0.7 : sin(angle),
        ring = j === 0 || j === rows ? 0 : isRock ? cos(angle) ** 0.67 : cos(angle);
      const s = pos.length / 3;
      for (let i = 0; i < sides; i++) {
        const a = ((i + (j % 2) * 0.25) * TAU) / sides + seed;
        const k = 1 + (R() - 0.5) * (isRock ? 0.26 : 0.18);
        const dx = cos(a) * ring,
          dz = sin(a) * ring;
        const x = cx + dx * rx * k,
          z = cz + dz * rz * k,
          y = cy + profile(x, ny, z) * ry * (j === 0 || j === rows ? 1 : k);
        const light = isRock ? 0.85 + 0.15 * ny : broad ? 0.62 + 0.35 * ny : 0.66 + 0.34 * ny;
        const tint = c.clone().multiplyScalar((0.81 + 0.24 * R()) * light);
        const n = isRock ? normal(dx, ny, dz) : normal(dx + cx, ny + 0.2, dz + cz);
        // A negative U selects the curved surface. Cards use positive U.
        // Vary each clump's paint while keeping both poles continuous.
        const u = j === 0 || j === rows ? 0.5 : ringAcross(i, sides);
        vertex([x, y, z], n, tint, isRock ? rock : foliage, R(), broad ? -0.01 - u - seed * 0.2 : 0, broad ? t + seed * 0.13 : 0);
        if (j > 0) {
          const q = s + ((i + 1) % sides),
            p = s + i;
          if (j !== 1) indices.push(p - sides, p, q - sides);
          if (j !== rows) indices.push(q - sides, p, q);
        }
      }
    }
    if (!sprays) return;
    for (let k = 0; k < sprays; k++) {
      const a = k * 2.399963 + seed,
        dy = ((k + R()) / sprays) * 2 - 1;
      const rr = Math.sqrt(1 - dy * dy),
        dx = rr * cos(a),
        dz = rr * sin(a),
        scatter = 1 + (broad ? (sprays <= 32 ? 0.062 : 0.115) : 0.19) * R();
      const x = cx + dx * rx * scatter,
        z = cz + dz * rz * scatter,
        y = cy + profile(x, dy, z) * ry * scatter;
      const n = normal(dx + cx, dy + 0.24, dz + cz);
      const twig = palette[kind][0]
        .clone()
        .lerp(palette[kind][1], 0.44 + 0.35 * dy + R() * 0.2)
        .lerp(lime, Math.max(0, dy) * R() * (kind === 'apple' ? 0.1 : 0.32))
        .multiplyScalar(0.68 + 0.74 * R());
      // Smaller sunlit sprays below the canopy let sky show through the
      // edge. Keep the fruit on its own sprig when lifting a low branch.
      const edge = broad ? (sprays <= 32 ? 0.74 : 0.94) + 0.15 * Math.min(0, dy) : 1;
      if (broad) twig.lerp(lime, (0.034 + 0.116 * Math.max(0, -dy)) * (0.4 + 0.6 * Math.min(1, x * x + z * z)));
      const w = ((0.68 + 0.52 * R()) * rx * (kind === 'poplar' ? 6.4 : 5.3) * edge) / Math.sqrt(sprays);
      const needles = kind === 'pine';
      const tile = needles ? 4 + Math.floor(R() * 2) : Math.floor(R() * 3);
      // The middle ring of sprays lies entirely inside the coarse crown.
      // Keep the skirt, the visible gaps under the forks and the high tips.
      const buried = broad && x * x + z * z < 0.35 && y > 0.653 && y < 0.875;
      card([x, y, z], n, twig, foliage, tile, w * 0.95, w * (0.8 + R() * 0.5), (R() - 0.5) * (needles ? 0.69 : 2.4), buried);
      if (kind === 'apple' && dy < 0.5 && R() < 0.19) {
        const red = scarlet.clone().multiplyScalar(0.65 + R() * 0.65),
          size = (sprays < 36 ? 0.088 : 0.066) + R() * 0.031;
        card([x + dx * 0.056, y - 0.024, z + dz * 0.056], n, red, produce, 9, size, size);
      } else if (kind === 'bush' && dy > 0 && R() < 0.35) {
        const flower = new T.Color('#fff9ef').multiplyScalar(1.2 + R() * 0.83),
          size = 0.105 + R() * 0.076;
        card([x + dx * 0.05, y + 0.032, z + dz * 0.05], n, flower, 6, 10, size, size);
      }
    }
  }
  function finish() {
    const geom = new T.InstancedBufferGeometry();
    for (const [name, arr, size] of [
      ['position', pos, 3],
      ['normal', nrm, 3],
      ['pigment', tone, 3],
      ['detail', flags, 4],
      ['uv', uv, 2],
    ])
      geom.setAttribute(name, new T.Float32BufferAttribute(arr, size));
    // Keep surfaces first so the shadow pass can skip all the fine strokes.
    geom.userData.solidCount = indices.length;
    geom.setIndex(indices.concat(strokes));
    geom.instanceCount = 0;
    return geom;
  }
  return { branch, limb, globe, card, tier, finish };
}

function broadStem(r, lo) {
  return [
    [0, -0.1, 0, r * 1.48],
    [0, 0.035, 0, r * 1.13],
    [-0.038, lo * 0.6, 0.028, r],
    [0.025, lo, 0, r * 0.89],
    [0.11, 0.67, 0, r * 0.58],
    [0.13, 0.82, 0.03, 0.025],
  ];
}
export const stems = {
  oak: broadStem(0.11, 0.44),
  apple: broadStem(0.083, 0.38),
  pine: [
    [0, -0.08, 0, 0.13],
    [0, 0.05, 0, 0.104],
    [0.03, 0.51, 0, 0.072],
    [0, 1, 0, 0.01],
  ],
  poplar: [
    [0, -0.05, 0, 0.14],
    [0, 0.36, 0, 0.0975],
    [0, 0.77, 0, 0.055],
  ],
};
// The two timbers share this cross section with the rendered trunk.
export const stemJoint = { oak: 3, apple: 3, pine: 2, poplar: 1 };

// The branch points are independent of the number of leaf strokes. This
// keeps each bough in place as the camera changes detail levels.
function boughs(kind, lo, mid, count) {
  const R = rng(3738 + kind.length * 467);
  return Array.from({ length: count }, (_, i) => {
    const a = (TAU * i) / count + (R() - 0.5) * 0.38,
      d = 0.45 + R() * 0.24;
    return {
      x: cos(a) * d,
      z: sin(a) * d,
      a,
      y: mid + (R() - 0.45) * (kind === 'bush' ? 0.19 : 0.1),
      r: 0.38 + R() * 0.156,
      originY: lo + (mid - lo) * 0.43 * R(),
    };
  });
}
const branches = {
  oak: boughs('oak', 0.44, 0.67, 7),
  apple: boughs('apple', 0.38, 0.67, 7),
  bush: boughs('bush', 0.32, 0.46, 5),
};

// Small Magic fire and aim use spheres for leaves. Follow the actual boughs
// instead of a single enormous sphere that can intercept shots under a tree.
export function crownSpheres(m) {
  const { x, y, z, r, h, kind, width } = m;
  if (kind === 'pine' || kind === 'poplar')
    return [0.35, 0.55, 0.72, 0.86].map((t, k) => [x, y + h * t, z, r * (kind === 'pine' ? 1 - k * 0.2 : 0.83), 0]);
  const cs = cos(m.yaw),
    sn = sin(m.yaw);
  const clumps = [[x + r * 0.11 * cs, y + h * 0.807, z - r * 0.11 * sn, 0.31 * r + 0.102 * h, 0]];
  for (const p of branches[kind]) {
    clumps.push([
      x + r * (p.x * cs + p.z * width * sn),
      y + h * p.y,
      z + r * (p.z * width * cs - p.x * sn),
      p.r * (0.52 * r + 0.18 * h),
      0,
    ]);
  }
  return clumps;
}

function oak(b, kind, tier, R) {
  const bush = kind === 'bush';
  if (!bush) b.branch(stems[kind], tier ? 7 : 11, wood, bark, stemJoint[kind]);
  const col = palette[kind][0].clone().lerp(palette[kind][1], 0.43);
  const leafCount = tier === 0 ? (bush ? 20 : 68) : bush ? 7 : 16;
  const stemHeight = bush ? 0.57 : 0.807;
  b.globe([0.11, stemHeight, 0], [0.62, bush ? 0.47 : 0.204, 0.6], tier ? 7 : 9, tier ? 4 : 6, kind, col, leafCount * 2);
  for (const [i, { a, x, y, z, r, originY }] of branches[kind].entries()) {
    if (!bush) {
      b.branch(
        [
          [0.036, originY, 0.0, 0.061],
          [x * 0.54, originY + (y - originY) * 0.38, z * 0.54, 0.043],
          [x, y, z, 0.021],
        ],
        tier === 0 ? 6 : 4,
      );
      if (!tier) {
        const tx = x + 0.108 * cos(a + 1.2),
          tz = z + 0.108 * sin(a + 1.2);
        b.branch(
          [
            [x * 0.54, originY + (y - originY) * 0.38, z * 0.54, 0.034],
            [tx, y + 0.05, tz, 0.008],
          ],
          4,
        );
      }
    }
    const tint = col.clone().lerp(palette[kind][1], R() * 0.44);
    const sparse = bush && tier > 0;
    // Keep the clump centres at the physical branch tips but break up the
    // scalloped outline. An airy shoulder faces a denser, trailing one.
    const breadth = bush ? 1 : 1 + 0.14 * sin(a * 2 + 1.7);
    const rise = bush ? 0.87 : 0.352 + 0.076 * cos(a * 3 + 0.92);
    b.globe(
      [x, y, z],
      [r * breadth, r * rise, r * (2 - breadth)],
      tier ? 5 : 8,
      sparse ? 3 : tier ? 4 : 5,
      kind,
      tint,
      leafCount,
    );
    if (!bush && i % 2 === 0)
      b.globe(
        [x * 0.85, y + 0.135, z * 0.85],
        [r * 0.78, 0.15, r * 0.78],
        tier ? 5 : 7,
        tier ? 3 : 4,
        kind,
        tint,
        Math.ceil(leafCount * 0.55),
      );
  }
}

// A crooked supporting limb and two smaller shoots. The low master retains
// their tips and real canopy depth so patches of sunlight fall on the same
// ground. Branching points and leaf centres stay fixed across both levels.
function overhang(b, tier) {
  const trunk = [
    [0, 0.389, 0, 0.036],
    [0.163, 0.466, 0.023, 0.043],
    [0.32, 0.487, 0.037, 0.033],
    [0.512, 0.539, -0.022, 0.027],
    [0.733, 0.548, -0.03, 0.018],
    [1, 0.613, 0.03, 0.006],
  ];
  const sprays = [
    [trunk[2], [0.484, 0.564, 0.193, 0.019], [0.68, 0.626, 0.306, 0.008]],
    [trunk[3], [0.613, 0.602, -0.201, 0.015], [0.79, 0.642, -0.281, 0.007]],
    [trunk[4], [0.886, 0.589, -0.17, 0.006]],
  ];
  b.limb(trunk, tier ? 3 : 6, 1.85, wood);
  for (const [start, ...points] of sprays) {
    b.limb([[...start.slice(0, 3), 0.021], ...points], tier ? 3 : 4, 1.85, wood);
  }
  for (const [i, tip] of [trunk.at(-1), ...sprays.map((p) => p.at(-1))].entries()) {
    const r = [0.206, 0.237, 0.221, 0.151][i];
    const col = green.clone().lerp(lime, [0.23, 0.034, 0.14, 0.11][i]);
    b.globe(tip, [r, r * 0.366, r * 0.91], tier ? 5 : 7, tier ? 2 : 4, 'oak', col, tier ? 7 : 29);
  }
}

// A shelf of evergreen branches sags at the middle, with the growing ends
// turning up. These few limbs share one small mesh across all settings.
function pineShelf(b) {
  const trunk = [
    [0, 0.5, 0, 0.015],
    [0.286, 0.478, 0.024, 0.016],
    [0.525, 0.461, -0.016, 0.014],
    [0.71, 0.456, 0, 0.012],
    [1, 0.476, 0.006, 0.005],
  ];
  const shade = new T.Color('#326346');
  b.limb(trunk, 4, 2.9, wood);
  for (const [i, x, z, r] of [
    [1, 0.64, 0.269, 0.215],
    [2, 0.73, -0.223, 0.244],
    [3, 0.886, 0.183, 0.167],
    [4, 1, 0.006, 0.195],
  ]) {
    const tip = [x, i === 4 ? 0.476 : 0.452, z, 0.005];
    if (i !== 4) b.limb([trunk[i], tip], 3, 2.9, wood);
    b.globe(tip, [r * 1.12, r * 0.219, r], 6, 3, 'pine', shade, 14);
  }
}

// Hollow Inn: the same oak grows through the roof and forks just above
// the sod. Fit its mossy surface roots to the dome in the inn's frame.
// These additional bark ridges are decoration only, never solid cover.
function innOak(b, tier, tree) {
  const R = rng(74211),
    aspect = tree.h / tree.r;
  const theta = tree.yaw + 0.52;
  function root(a, d, raise, r) {
    const x = -0.018 + d * cos(a),
      z = 0.021 + d * sin(a);
    const u = (tree.r * (cos(theta) * x + sin(theta) * z * tree.width) - 2.61) / 7.83;
    const v = (tree.r * (cos(theta) * z * tree.width - sin(theta) * x) - 1.41) / 5.97;
    const turf = Math.max(4.58, 4.14 + 1.84 * Math.sqrt(Math.max(0, 1 - u * u - v * v)));
    return [x, (turf + raise) / tree.h, z, r];
  }
  for (let i = 0; i < 9; i++) {
    const a = (i * TAU) / 9 + (R() - 0.5) * 0.43,
      reach = 0.3 + 0.13 * R();
    const tone = wood.clone().multiplyScalar(0.82 + 0.59 * R());
    b.limb(
      [
        root(a, 0.046, 1.38 + 0.31 * R(), 0.053),
        root(a, 0.081, 0.54, 0.074),
        root(a + 0.11, 0.143, 0.16, 0.071),
        root(a - 0.13, 0.205, 0.044, 0.045),
        root(a - 0.18, 0.25, 0.032, 0.03),
        root(a + 0.05, reach, -0.09, 0.008),
      ],
      tier ? 4 : 7,
      aspect,
      tone,
    );
    if (!tier && i % 2 === 0)
      b.limb(
        [root(a, 0.157, 0.09, 0.042), root(a + 0.26, 0.213, 0.05, 0.03), root(a + 0.35, 0.283, -0.05, 0.008)],
        5,
        aspect,
        tone,
      );
  }
  for (const { a, x, y, z, originY } of branches.oak) {
    // Low, ridged forks support the wide crown.
    const bend = originY + (y - originY) * 0.38;
    b.limb(
      [
        [0.021, originY - 0.045, 0.01, 0.056],
        [x * 0.22, originY + 0.017, z * 0.22, 0.061],
        [x * 0.54, bend, z * 0.54, 0.05],
        [x * 0.8 + 0.023 * sin(a), bend + 0.046, z * 0.8 - 0.023 * cos(a), 0.032],
        [x, y, z, 0.015],
      ],
      tier ? 4 : 6,
      aspect,
      wood,
    );
  }
}

function pine(b, tier, R) {
  const rings = [10, 8][tier],
    rays = [9, 6][tier];
  b.branch(stems.pine, tier === 0 ? 9 : 6, new T.Color('#69432c'), bark, stemJoint.pine);
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1),
      y = 0.275 + t * 0.693,
      // Fuller shoulders and staggered overhanging whorls. Keep the low
      // branches and the terminal shoot at the original spread and height.
      r = (1.02 + 0.085 * sin(i * 4) + 0.094 * sin(t * PI)) * (1 - t) ** 0.76 + 0.076;
    const tint = palette.pine[0].clone().lerp(palette.pine[1], 0.21 + 0.53 * t + 0.087 * sin(i * 4));
    const tips = [];
    b.tier(y, r, i * 0.947, rays, tint, tips);
    for (const { dx, dz, n, reach, y1, col } of tips) {
      for (let q = 0; q < (tier ? 2 : 3); q++) {
        const part = q / (tier ? 1 : 2);
        const d = reach * (0.52 + 0.58 * part),
          scale = (tier ? 1.02 : 0.82) * (0.18 + 0.68 * r) * (0.85 + R() * 0.34);
        b.card(
          [dx * d, y1 + (0.065 - 0.074 * part) * r, dz * d],
          n,
          col
            .clone()
            .lerp(green, 0.14 * part * R())
            .multiplyScalar(0.73 + R() * 0.54),
          foliage,
          4 + Math.floor(R() * 2),
          scale * 0.95,
          scale * 0.97,
          (R() - 0.5) * 0.75,
        );
      }
    }
  }
}

function undergrowth(b, R) {
  // World-space fronds fan out from one rosette. Only the width of each
  // blade follows the camera, so a change of viewpoint reveals the depth.
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + R() * 0.26;
    const lean = 0.2 + 0.16 * i;
    const n = [cos(a) * sin(lean), cos(lean), sin(a) * sin(lean)];
    const h = 1.04 - 0.061 * i + 0.12 * R();
    const col = new T.Color('#5d8c2a').lerp(lime, 0.12 + R() * 0.5).multiplyScalar(0.67 + R() * 0.48);
    b.card([0, -0.05, 0], n, col, 7, 3, 0.56, h);
  }
  b.card([0, 0.6, 0.02], [0, 1, 0], leaf, 8, 6, 0.79, 1.23, -0.06);
  const ivory = new T.Color('#fffbee').multiplyScalar(1.43);
  b.card([0.34, 0.44, 0.06], [0, 1, 0], ivory, 6, 10, 0.164, 0.164);
  b.card([-0.19, 0.51, -0.28], [0, 1, 0], ivory, 6, 10, 0.127, 0.127);
}

function crops(b, kind, tier, R) {
  if (kind === 'rush') {
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      b.card([0.5 * cos(a), 0.27, 0.5 * sin(a)], [0, 1, 0], leaf, stalk, 8, 1.38, 1.85 + R(), (R() - 0.5) * 0.78);
    }
    b.branch(
      [
        [0, -0.06, 0, 0.024],
        [0.15, 0.84, 0.03, 0.022],
      ],
      3,
      leaf,
      stalk,
    );
    b.branch(
      [
        [0.15, 0.83, 0.03, 0.056],
        [0.17, 0.98, 0.03, 0.05],
        [0.18, 1.02, 0.03, 0.01],
      ],
      4,
      new T.Color('#ad5d2b'),
      stalk,
    );
    return;
  }
  b.branch(
    [
      [0, -0.06, 0, 0.023],
      [0.01, 0.947, 0, 0.023],
    ],
    3,
    leaf,
    stalk,
  );
  if (tier < 2)
    for (let i = 0; i < 5; i += tier === 0 ? 1 : 2) {
      const a = (i * TAU) / 5;
      b.card(
        [0.12 * cos(a), 0.19 + i * 0.15, 0.12 * sin(a)],
        normal(cos(a), 0.73, sin(a)),
        leaf,
        stalk,
        7,
        0.25,
        0.36,
        cos(a) * 1.12,
      );
    }
  b.card([0.014, 1, 0], [0, 0.62, 0.78], gold.clone().multiplyScalar(0.83 + R() * 0.38), produce, 10, 0.43, 0.44, 0.1);
}

// The last two levels still have a three-dimensional trunk. Behind that,
// a painted crown uses the exact height and spread of its parent tree.
function distantTree(b, kind, tier) {
  const pine = kind === 'pine',
    slim = kind === 'poplar',
    broad = !pine && !slim;
  const r = pine ? 0.11 : slim ? 0.14 : kind === 'apple' ? 0.083 : 0.11;
  const y = pine ? 0.59 : slim ? 0.61 : 0.741;
  // The last knot is hidden inside the painted crown at this distance.
  // Keep the foot and both bends of the full-size stem.
  if (tier === 2) b.branch(stems[kind], broad ? 4 : 5, wood, bark, stemJoint[kind]);
  else
    b.branch(
      [
        [0, -0.11, 0, r * 1.24],
        [0.034, y, 0, r * 0.57],
      ],
      3,
    );
  const tint = palette[kind][0].clone().lerp(palette[kind][1], pine ? 0.56 : 0.72);
  const w = pine ? 2.55 : slim ? 3.26 : 2.61,
    h = pine ? 0.9 : slim ? 0.92 : 0.768;
  // A V coordinate above one selects the dedicated crown atlas.
  b.card([broad ? 0.02 : 0, broad ? 0.75 : slim ? 0.617 : y, 0], [0, 1, 0], tint, 5, pine ? 12 : slim ? 17 : 16, w, h);
  if (tier === 2) {
    // Match the relief to the same boughs that resolve on approach.
    for (let i = 0; i < (broad ? branches[kind].length : 6); i++) {
      const bough = branches[kind]?.[i];
      const a = bough?.a ?? (TAU * i) / 6,
        c = cos(a),
        s = sin(a);
      const t = i % 3;
      const d = pine ? 0.73 - 0.15 * t : 0.44;
      const leader = bough && i % 2 === 0;
      const height = bough ? bough.y + (leader ? 0.164 : 0.025) : pine ? 0.39 + t * 0.152 : 0.32 + i * 0.108;
      const size = bough ? bough.r * 1.39 : pine ? 0.84 - 0.092 * t : 1.35 - 0.055 * i;
      b.card(
        [bough?.x ?? c * d, height, bough?.z ?? s * d],
        normal(c, leader ? 0.85 : bough ? -0.05 : 0.48, s),
        bough && !leader ? tint.clone().multiplyScalar(0.84) : tint,
        foliage,
        pine ? 4 + (i % 2) : i % 3,
        size,
        size,
        ((i % 2) - 0.5) * 0.7,
      );
    }
  }
}

// A short-lived close view of loose logs. No detached crowns, branches
// or leaf cards are submitted in this level, including in shadow passes.
export const timberTier = 4;
export function groveMaster(kind, tier, inn) {
  const R = rng(3137 + (kind === 'hearth' ? 3 : kind.length) * 812);
  const b = makeBuilder(R);
  if (tier === timberTier) {
    b.branch(stems[kind], 8, kind === 'pine' ? new T.Color('#69432c') : wood, bark, stemJoint[kind]);
  } else if (kind === 'bough') overhang(b, tier);
  else if (kind === 'whorl') pineShelf(b);
  else if (kind === 'hearth') {
    oak(b, 'oak', tier, R);
    innOak(b, tier, inn);
  } else if (kind === 'bush' && tier === 2) {
    b.card([0, 0.46, 0], [0, 1, 0], palette.bush[0].clone().lerp(palette.bush[1], 0.56), 5, 11, 2.38, 1.4);
  } else if (tier >= 2 && ['pine', 'oak', 'poplar', 'apple'].includes(kind)) distantTree(b, kind, tier);
  else if (kind === 'pine') pine(b, tier, R);
  else if (kind === 'poplar') {
    b.branch(stems.poplar, 5, wood, bark, stemJoint.poplar);
    for (let i = 0; i < 4; i++) {
      const r = [0.78, 0.91, 0.82, 0.56][i];
      b.globe(
        [0.09 * cos(i * 3), 0.36 + 0.163 * i, 0.12 * sin(i * 3)],
        [r, 0.175, r],
        tier ? 6 : 8,
        5,
        'poplar',
        palette.poplar[1],
        tier ? 19 : 58,
      );
    }
  } else if (kind === 'rock') {
    b.globe([0, 0.1, 0], [1, 0.98, 1], tier ? 6 : 10, tier ? 4 : 6, 'rock', granite);
  } else if (kind === 'fern') undergrowth(b, R);
  else if (kind === 'rush' || kind === 'sunflower') crops(b, kind, tier, R);
  else oak(b, kind, tier, R);
  return b.finish();
}
