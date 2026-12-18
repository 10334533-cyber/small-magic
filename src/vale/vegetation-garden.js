import { rng } from '../noise.js';
import { FALLS, SPRING } from './terrain.js';

// The river rises in a cleft beyond the editable hills. Lay the two sides
// of that cleft at different angles, then interrupt the banks with smaller
// shelves. All stones sit in the bed, outside both play and spell terrain.
function headwater(wet, object) {
  const R = rng(403721);
  for (const [x, z, r, h, lift, width, yaw] of [
    [-175.86, -370.75, 3.58, 3.08, 0.21, 0.72, 0.56],
    [-178.47, -368.77, 2.17, 1.67, -0.22, 0.84, 1.24],
    [-174.4, -368.4, 1.65, 0.99, -0.21, 0.8, 0.17],
    [-171.0, -371.32, 2.6, 1.4, 0.05, 0.93, -0.65],
    [-169.33, -369.04, 2.31, 1.94, -0.18, 0.84, -0.86],
    [-168.43, -366.93, 1.37, 0.94, -0.37, 0.71, -1.19],
    [-177.91, -365.3, 0.89, 0.83, -0.38, 0.92, 0.45],
    [-166.36, -358.28, 2.73, 1.36, -0.18, 0.64, 0.95],
    [-167.96, -356.42, 1.51, 0.91, -0.37, 0.72, 0.54],
    [-178.75, -345.73, 2.58, 1.81, -0.31, 0.87, 1.45],
    [-177.24, -347.42, 1.31, 0.84, -0.44, 0.7, -0.26],
    [-178.38, -342.77, 1.16, 1.13, -0.39, 0.73, 1.31],
    [-166.61, -333.34, 1.48, 0.92, -0.56, 0.72, -0.22],
    [-164.95, -332.06, 2.01, 1.24, -0.13, 0.79, 0.67],
    [-165.63, -329.73, 0.92, 0.74, -0.41, 0.76, -1.14],
    [-177.84, -326.68, 1.52, 0.87, -0.19, 0.69, 1.51],
  ]) {
    const slab = object('rock', x, wet(x, z) + lift, z, h, r, R);
    slab.anchor = slab.shoreline = true;
    slab.width = width;
    slab.yaw = yaw;
    slab.tone *= 0.38;
  }
}

// Outcrops at the sides of each curtain. The nearby cliff is the solid
// ground. The overhangs are only a wet stone finish behind the spray.
function waterfallEdges(object) {
  const R = rng(986176);
  for (const [level, along, across, y, r, h] of [
    [0, 1.4, -5.96, 32.41, 1.44, 1.73],
    [0, 2.36, 5.47, 29.08, 1.46, 1.91],
    [0, 5.9, 5.3, 19.94, 1.33, 1.02],
    [1, 1, -5.3, 41.98, 1.41, 1.46],
    [1, 3.7, 6, 37.14, 1.48, 1.47],
    [0, 0.19, 6.72, 34.51, 1.12, 0.81],
    [0, 1.3, 6.46, 31.7, 0.94, 1.65],
    [1, 0.14, -6.82, 42.82, 0.89, 0.66],
  ]) {
    const f = FALLS[level];
    const x = f.x + along * f.dx + across * f.dz;
    const z = f.z + along * f.dz - across * f.dx;
    const shelf = object('rock', x, y, z, h, r, R);
    shelf.anchor = true;
    shelf.tone = 0.17 + 0.16 * R();
    if (h > 1.35 || along > 4) continue;
    const side = Math.sign(across);
    for (let i = 0; i < 3; i++) {
      const d = (0.18 + i * 0.19) * side;
      const size = 0.54 + R() * 0.32;
      const tuft = object('fern', x + f.dz * d, y + h * 0.92, z - f.dx * d, size, size, R);
      tuft.anchor = true;
      if (i) tuft.tone += 2;
    }
  }
}

// Surface detail only. No additions to the object lists used for collisions,
// navigation or loot. Separate seed for each border so that adjusting one
// bank does not shuffle the flowers in a neighbouring town.
export function garden(ctx, object, live, approaches) {
  const { world } = ctx;
  const wet = (x, z) => world.waterAt?.(x, z) ?? world.water;
  const dry = (x, z) => world.ground(x, z) > wet(x, z) + 0.025;
  const clear = (x, z, r) => (world.pathAt?.(x, z) ?? 0) < 0.36 && !approaches.blocked(x, z, r);
  function fern(x, z, size, tint, R, bed = false) {
    if (!dry(x, z) || (bed ? approaches.blocked(x, z, size * 0.25) : !clear(x, z, size * 0.25))) return;
    const m = object('fern', x, world.ground(x, z), z, size, size, R);
    m.tone += tint;
  }
  // Paved aprons include the little stone beds against the stair plinths.
  // These have explicit positions clear of the walking routes and doors.
  function pocket(x, z, tint, stones = true) {
    const R = rng(Math.abs(Math.floor(x * 98127 + z * 7285)));
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4,
        d = Math.sqrt((i + 0.5) / 8) * 0.76;
      const u = x + Math.sin(angle) * d,
        v = z + Math.cos(angle) * d * 0.79;
      if (stones && i % 2 === 1 && !approaches.blocked(u, v, 0.16)) {
        const s = 0.22 + R() * 0.24;
        object('rock', u, world.ground(u, v), v, s * 0.53, s, R);
      }
      fern(u, v, 0.59 + R() * 0.49, i % 3 ? tint : 0, R, true);
    }
  }
  function bank(x, z, width, n, tint = 0, scale = 1) {
    const R = rng(Math.floor(Math.abs(x * 14173 + z * 577151)));
    for (let i = 0; i < n; i++) {
      const a = 6.283 * R(),
        d = width * Math.sqrt(R());
      const u = x + Math.sin(a) * d,
        v = z + Math.cos(a) * d * 0.71;
      const size = scale * (0.48 + 0.53 * R());
      fern(u, v, size, i % 3 === 0 ? 0 : tint, R);
    }
  }
  // Hushwood spring, log piles and both sides of the timber crossing.
  for (const [x, z] of [
    [-30, -182.69],
    [-11.1, -190.33],
    [-24.2, -178.33],
    [-13.68, -182.05],
    [-26, -182.15],
    [-14.68, -186.15],
    [-23.5, -181.4],
    [-7, -189.4],
    [-25.8, -174.5],
    [-26, -191],
    [-15, -193],
    [-17, -175],
    [-4.3, -178],
    [-24.5, -165],
    [-15.9, -161],
    [-11.3, -198],
    [-33, -183],
  ])
    bank(x, z, 1.87, 10, 0, 1.19);

  const stream = rng(60636);
  pocket(-24.2, -178.33, 0);
  pocket(-26, -182.15, 0);
  headwater(wet, object);
  waterfallEdges(object);
  function edge(x, z, scale, tint = 0) {
    for (let i = 0; i < 5; i++) {
      const u = x + (stream() - 0.5) * scale * 1.91,
        v = z + (stream() - 0.5) * scale * 1.91;
      const y = world.ground(u, v),
        depth = wet(u, v) - y;
      const r = Math.min(0.72, scale * (i === 0 ? 0.52 + 0.21 * stream() : 0.14 + 0.34 * stream()));
      if (!clear(u, v, 0.27) || depth > r * 0.59 || depth < -0.46) continue;
      const h = r * (0.44 + 0.34 * stream());
      const m = object('rock', u, y, v, h, r, stream);
      m.tone *= 0.61;
      m.shoreline = true;
    }
    bank(x, z, 1.18 * scale, 5, tint, scale * 0.94);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * 6.283) / 12;
    if (i === 5 || i === 6 || i === 8 || i === 10) continue;
    edge(SPRING.x + Math.cos(a) * SPRING.rx * 0.94, SPRING.z + Math.sin(a) * SPRING.rz * 0.94, 1);
  }
  // Follow the waterline up to the mill, leave the wheel race clear.
  const banks = [
    [-203, -187],
    [-203, -167],
    [-186, -151],
    [-165, -140],
  ];
  for (let i = 1; i < banks.length; i++) {
    const [x, z] = banks[i - 1],
      dx = banks[i][0] - x,
      dz = banks[i][1] - z;
    const len = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      for (let j = stream() * 4; j < len; j += 2.35 + stream() * 3.2) {
        for (let d = 2; d <= 17; d += 0.24) {
          const u = x + (dx * j + side * dz * d) / len,
            v = z + (dz * j - side * dx * d) / len;
          if (!dry(u, v)) continue;
          if ((u < -201 || v > -169 || v < -183) && clear(u, v, 0.54)) edge(u, v, 0.94 + stream() * 0.27, 2);
          break;
        }
      }
    }
  }
  for (const [x, z] of [
    [-215, -167],
    [-214, -177],
    [-212, -160],
    [-200, -152],
    [-198, -155],
    [-196, -164],
    [-181, -166],
    [-177, -169],
    [-207, -184],
    [-191, -188],
  ]) {
    bank(x, z, 1.79, 9, 2, 1.09);
  }
  // The exposed strip below Copper Falls' loading apron is mostly stone.
  const dock = rng(91460);
  for (const [x, z, r] of [
    [-197.11, -173.15, 0.57],
    [-197.29, -172.46, 0.46],
    [-196.95, -171.98, 0.69],
    [-197.09, -171.1, 0.52],
    [-196.73, -170.66, 0.38],
    [-197.15, -170.24, 0.66],
    [-196.8, -169.54, 0.54],
    [-196.15, -168.97, 0.3],
    [-196.64, -172.93, 0.5],
  ]) {
    const stone = object('rock', x, world.ground(x, z), z, r * 0.71, r, dock);
    stone.tone *= 0.71;
    stone.shoreline = true;
  }
  pocket(-196.57, -172.34, 2, false);
  pocket(-196.61, -170.92, 2, false);
  pocket(-196.26, -169.37, 0, false);
  // Foxglove drifts at the armillary and stairs.
  for (const [x, z] of [
    [136.45, -218.75],
    [138.47, -220.17],
    [140.8, -221.9],
    [147.5, -223.21],
  ])
    pocket(x, z, 1);
  for (const [x, z] of [
    [149.7, -220.55],
    [150.6, -225.4],
    [137.3, -223.1],
    [144, -214.3],
    [151.4, -216.2],
    [142, -209],
  ]) {
    bank(x, z, 1.02, 7, 1, 1.05);
  }
  // Border pockets by the Hollow Inn, Cider Hill and Academy.
  for (const [x, z] of [
    [-14, 88],
    [-11, 81],
    [-8.2, 79.7],
    [-12.7, 76],
    [-13.5, 84.4],
    [-1.8, 85],
    [2, 86],
    [-16, 91],
    [-214, 50],
    [-221, 52],
    [-199, 55],
    [-217, 63],
    [-202, 60],
    [-205, 44],
    [-199, 41],
    [-220, 43],
    [188, -86],
    [179, -94],
    [178, -71],
    [170, -67],
    [163, -52],
    [194, -94],
    [192, -89],
  ]) {
    bank(x, z, 1.63, 8, 1, 0.93);
  }
  const shade = rng(219472);
  for (const m of live) {
    if (m.anchor || m.kind === 'poplar' || (m.z > -90 && m.kind !== 'apple')) continue;
    if (m.kind !== 'apple' && m.kind !== 'pine' && shade() < 0.64) continue;
    const n = m.kind === 'pine' ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = shade() * 6.283,
        d = m.trunk + 0.19 + 1.02 * shade();
      fern(
        m.x + Math.sin(a) * d,
        m.z + Math.cos(a) * d,
        0.6 + shade() * 0.62,
        m.kind === 'apple' && shade() < 0.42 ? 1 : 0,
        shade,
      );
    }
  }
}
