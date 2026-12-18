import { BRASS, CAPS, CEDAR, IRON, OAK, PI, SIDES, STONES } from './roads-kit.js';
import { capstones, coping, facing, towerMasonry } from './roads-stone.js';
import { roadmark } from './roads-marks.js';
import { dryCanvas, espalier, reef } from './roads-verge-trade.js';

// Finite, hand-set stretches rather than a fence on every metre of road.
// Breaks give players routes out into fields and leave sight lines across
// the inside of bends. The long open runs alternate sides of the carriageway.
const FENCES = [
  ['gate-east', -132.25, 124.63, -122.98, 115.93],
  ['gate-west', -136.82, 128.9, -146.08, 137.6],
  ['apple-row', -162, 106.95, -176.6, 97.24],
  ['press', -194.5, 91.72, -210.3, 91.36],
  ['ford', -43.85, 151.1, -32.66, 159.5],
  ['inn', -21.3, 115.7, -29.4, 127.5],
  ['cider-north', -208, 5.1, -204, -12.5],
  ['star', 145.7, -190.9, 150.8, -177.5],
  ['star-west', 108, -224.1, 119.2, -222.5],
  ['academician', 198.5, -36.5, 197, -23.75],
  ['west-farm', -260.3, 106.2, -249.3, 112.5],
];
const WALLS = [
  ['stile', -128.4, 124.9, -116.95, 137.1],
  ['orchard', -117.8, 146.2, -105, 151.7],
  ['orchard-west', -214.15, 126.7, -201.7, 129.25],
  ['cider-road', -156.06, 14.29, -142.74, 10.8],
  ['bend', -86.42, 12.35, -75.21, 11.8],
  ['west', -186.6, -32.16, -183.65, -45.15],
  ['copper', -183, -78.2, -183.8, -90.4],
  ['falls', -163, -96.11, -150.7, -92.32],
  ['pine', -77.1, -158.83, -65.74, -161.12],
  ['ridge', 60.17, -163.72, 74.3, -161.54],
  ['paddock', 123.33, -154.31, 133.48, -148.76],
  ['east-bank', 55.73, -38.45, 69.03, -48.82],
  ['east', 178.2, 17.1, 175.43, 28.67],
  ['port', 176.9, 87.68, 181.31, 101.64],
  ['coast-road', 96.28, 126.85, 85.79, 133.26],
  ['south', 73.82, 30.79, 87.15, 32.93],
  ['ford-east', -35.83, 178.12, -23.4, 177.55],
  ['inn-road', -35.76, 42.33, -39.18, 55.89],
];

export function waysides(kit) {
  kit.trees.push(
    { x: -135.4, z: 118.6, kind: 'apple', height: 8.1, spread: 4.65 },
    { x: -67.93, z: 152.2, kind: 'oak', height: 10.4, spread: 5.4 },
    { x: 38.8, z: 172.2, kind: 'oak', height: 8.5, spread: 4.45, leanZ: 0.42 }
  );
  for (const row of FENCES) field(kit, railFence, ...row);
  for (const row of WALLS) field(kit, lowWall, ...row);
  lookout(kit);
}

function field(kit, make, id, x, z, bx, bz) {
  const dx = bx - x,
    dz = bz - z,
    len = Math.hypot(dx, dz);
  const f = kit.fixture('field/' + id, x, z, dx / len, dz / len);
  // Short reservations allow fruit trees to grow close to either side.
  const n = Math.ceil(len / 2.5);
  for (let i = 0; i < n; i++) f.reserve((len * (i + 0.5)) / n, 0, len / n + 0.22, 0.68);
  make(f, len, id);
}

function railFence(f, len, id) {
  const gate = id.startsWith('gate');
  const side = id === 'gate-west' ? -1 : 1;
  const n = Math.round(len / 3.1),
    step = len / n;
  for (let i = 0; i <= n; i++) {
    const x = i * step,
      y = f.level(x),
      jamb = gate && i === 0;
    const h = jamb ? 1.27 : 1.01 + 0.033 * (i % 3),
      w = jamb ? 0.32 : 0.205;
    const timber = gate ? (jamb ? '#62412f' : '#73513a') : '#815332';
    const p = f.box('stake-' + i, 'pillar', x, y + (h - 0.3) / 2, 0, w, h + 0.3, w, timber, 'wood', {
      anchor: true,
    });
    // Rough end grain on the cut posts. Pitch the cap alone so the
    // rail sockets, height and shape of cover stay exactly as built.
    if (gate || id === 'ford' || id === 'inn') {
      const cut = Math.cos(i * 2.31 + side * 0.91 + len);
      const height = jamb ? 0.06 : 0.071 + 0.035 * cut;
      const tint = cut < -0.2 ? '#9e704a' : cut < 0.45 ? '#ac7a52' : '#be925f';
      f.trim(p, x, y + h + height * 0.34, 0, w * 0.86, height, w * 0.83, tint, 'wood', {
        roll: cut * (jamb ? 0.048 : 0.115),
        yaw: 0.075 * Math.sin(x + side),
      });
    } else f.trim(p, x, y + h + 0.022, 0, w * 0.83, 0.06, w * 0.83, '#bf8e5d', 'wood');
    if (jamb) {
      for (const t of [0.24, 0.93]) f.trim(p, x, y + t, 0, w + 0.035, 0.085, w + 0.035, IRON, 'metal');
      for (const s of SIDES) f.trim(p, x, y + 0.92, s * (w / 2 + 0.03), 0.057, 0.057, 0.03, BRASS, 'metal', { roll: PI / 4 });
      f.trim(p, x, y + h + 0.063, 0, w * 0.6, 0.045, w * 0.6, '#be8a59', 'wood', { roll: 0.062 * side });
      // An old red orchard marker, where rain has worn through the paint.
      f.trim(p, x, y + 1.08, 0, w + 0.012, 0.126, w + 0.012, side > 0 ? '#a64d34' : '#93513b', 'wood', { roll: -0.037 * side });
      f.trim(p, x - 0.069, y + 1.029, -side * 0.167, 0.087, 0.056, 0.009, '#905538', 'wood', { roll: -0.18, detail: 2 });
      f.trim(p, x + 0.088, y + 1.136, -side * 0.167, 0.023, 0.076, 0.011, '#aa754b', 'wood', { roll: 0.12, detail: 3 });
    }
    if (i === n) break;
    const next = f.level(x + step);
    for (const [j, rise] of [0.34, 0.76].entries()) {
      const rail = f.beam(
        'rail-' + i + '-' + j,
        'wall',
        x,
        y + rise,
        x + step,
        next + rise,
        0.128 * side,
        0.149,
        0.103,
        gate ? (j ? '#775336' : '#684732') : j ? CEDAR : '#895735',
        'wood'
      );
      if (id === 'west-farm' && j === 1 && !f.headless) espalier(f, rail, i, x, step, y + rise, next + rise);
      if (gate) {
        for (const k of [0, 1])
          f.trim(rail, x + step * k, y + (next - y) * k + rise, side * 0.187, 0.038, 0.038, 0.022, IRON, 'metal');
        if (i === 0) gateLeaf(f, rail, side, y, next, step, rise, j);
      }
    }
  }
}

// The inner leaves fold back flush against the fence. Strap irons and
// bleached paint go with their own rail when a spell shears the hinge.
function gateLeaf(f, rail, side, y, next, step, rise, upper) {
  const at = (x) => y + (next - y) * (x / step) + rise;
  f.trim(rail, 0.204, at(0.204), side * 0.038, 0.084, 0.196, 0.093, IRON, 'metal');
  f.detail(rail, 0.21, at(0.21), 0.756, at(0.756), side * 0.062, 0.073, 0.041, '#4a413a', 'metal');
  for (const x of [0.32, 0.67]) {
    f.trim(rail, x, at(x), side * 0.032, 0.036, 0.036, 0.025, '#be915d', 'metal', { roll: PI / 4, detail: 2 });
  }
  if (!upper) return;
  const end = step - (side > 0 ? 0.21 : 0.41);
  const start = side > 0 ? 0.265 : 0.5;
  f.detail(rail, start, at(start) - 0.42, end, at(end), side * 0.218, 0.117, 0.09, side > 0 ? '#89603c' : '#735039', 'wood');
  f.trim(rail, end, at(end) - 0.214, side * 0.033, 0.145, 0.562, 0.118, '#735237', 'wood');
  for (const [a, b] of [
    [0.35, 1.32],
    [1.4, 1.6],
    [1.8, 2.58],
  ]) {
    f.detail(rail, a, at(a) + 0.072, b, at(b) + 0.072, side * 0.115, 0.018, 0.081, '#b28b5e', 'wood', { detail: 2 });
  }
}

const LANE_FACE = { stile: 1, orchard: -1, 'orchard-west': 1, 'ford-east': -1, 'coast-road': -1, port: 1, 'inn-road': -1 };

function lowWall(f, len, id) {
  const face = LANE_FACE[id];
  const dressed = id === 'stile' || id === 'orchard' || id === 'ford-east' || id === 'coast-road';
  const n = Math.ceil(len / 2.3),
    step = len / n;
  let sill;
  for (let i = 0; i < n; i++) {
    const x = i * step,
      y = f.level(x),
      end = f.level(x + step);
    const height = (id === 'stile' ? 0.75 : 1.03) + 0.13 * Math.sin(i * 1.77 + len) + 0.055 * Math.cos(len + i * 2.31);
    const p = f.beam(
      'wall-' + i,
      'wall',
      x,
      y + height,
      x + step,
      end + height,
      0,
      height + 0.42,
      0.57,
      face ? ['#a0896c', '#97856f', '#a99a81', '#b09b7c', '#9c927e'][i % 5] : STONES[(i + 3) % 5],
      'stone',
      { anchor: true, visualDepth: i % 2 ? 0.586 : 0.57 },
      true
    );
    if (i === 0) sill = (y + end) * 0.5 + height;
    if (id === 'east' && !f.headless) dryCanvas(f, p, i, x, step, y + height, end + height);
    if (face) {
      // Mismatched coping stones on the field side of the farm lanes.
      const t = 0.5 + 0.089 * Math.sin(i * 1.74 + len);
      const joint = x + step * t,
        top = y + height,
        rise = end - y;
      f.detail(p, x, top + 0.021, joint, top + rise * t + 0.052, 0, 0.136, 0.612, coping[(i + 2) % 6], 'stone');
      f.detail(p, joint, top + rise * t + 0.027, x + step, top + rise + 0.047, 0, 0.132, 0.621, STONES[(i + 3) % 5], 'stone');
      if (dressed) capstones(f, p, x, top + 0.033, x + step, top + rise + 0.033, 0, 0.215, 0.68, face, i + 1);
      if (i === 1 || (id === 'stile' && i === n - 2)) {
        const crest = top + rise * t + 0.111;
        f.trim(p, joint, crest, face * 0.243, 0.87, 0.067, 0.207, '#859047', 'grass', { roll: Math.atan2(rise, step) });
        f.ivy(p, joint, crest + 0.032, face * 0.378, 1.02, 0.793, face > 0 ? 0 : PI, '#638138');
      }
    } else {
      f.detail(p, x, y + height + 0.037, x + step, end + height + 0.037, 0, 0.13, 0.63, CAPS[i % 5], 'stone');
    }
    if (i === 0 || i === n - 1) {
      const t = i === 0 ? x : x + step,
        ground = f.level(t);
      const post = f.box(
        'boundary-' + i,
        'pillar',
        t,
        ground + height * 0.5,
        0,
        0.68,
        height + 0.39,
        0.68,
        STONES[i % 5],
        'stone',
        { anchor: true }
      );
      const capY = ground + height + 0.23;
      f.trim(post, t, capY, 0, 0.74, 0.125, 0.74, CAPS[(i + 2) % 5], 'stone');
      if (id === 'east' && !f.headless) reef(f, post, i, t, capY);
      if (dressed) {
        facing(f, post, t, ground + height + 0.231, 0, 0.779, 0.185, 0.777, coping[(i + 2) % 6], {
          yaw: i === 0 ? -PI / 2 : PI / 2,
          roll: 0.032 * face,
        });
        facing(f, post, t, ground + 0.344, face * 0.341, 0.641, 0.368, 0.091, '#8f8a65', {
          yaw: face < 0 ? PI : 0,
          mat: 'grass',
        });
      }
      if (i === n - 1) roadmark(f, post, t, capY + 0.0625, id);
    }
  }
  if (id === 'stile') {
    // The field is lower on one side. Fit each tread halfway between
    // the approach and the wall, so both directions work without a jump.
    const u = step * 0.5,
      y = f.level(u);
    f.clearGrass(u, 0, 1.55, 2.18);
    for (const s of SIDES) {
      const x = u + 0.65 * s;
      f.box('handpost-' + s, 'pillar', x, y + 0.7, 0, 0.13, 1.78, 0.13, OAK, 'wood', { anchor: true });
      const top = (f.level(u, s * 1.18) + sill) * 0.5;
      const t = f.box('tread-' + s, 'stair', u, top - 0.079, s * 0.59, 1.04, 0.158, 0.57, CEDAR, 'plank', { anchor: true });
      for (const k of SIDES) {
        const leg = u + 0.38 * k,
          foot = f.level(leg, s * 0.65) - 0.12;
        f.trim(t, leg, (top + foot - 0.084) / 2, s * 0.65, 0.11, top - foot - 0.084, 0.11, OAK, 'wood');
      }
    }
  }
}

// Cross-section of an old coastal signal tower. The standing wall faces
// the path. Its open southern quadrant lets a player walk in and shoot
// through the lancet or jump the fallen blocks on the landward side.
function lookout(kit) {
  const f = kit.fixture('watch', 31.1, 172.25, 0.6, 0.8);
  const y = f.level(),
    r = 2.31,
    thickness = 0.63,
    angle = PI / 6;
  const width = 2 * (r + thickness / 2) * Math.tan(angle / 2);
  f.reserve(0, 0, 5.45, 5.45);
  f.clearGrass(0, 0, 3.65, 3.65, 0.72);
  const ridge = [1.15, 1.62, 2.19, 3.48, 4.26, 4.95, 4.57, 3.38, 1.54, 0, 0, 0.57];
  for (const [j, h] of ridge.entries()) {
    if (!h) continue;
    const index = j - 6,
      yaw = index * angle;
    const x = r * Math.sin(yaw),
      z = r * Math.cos(yaw);
    const base = Math.min(f.level(x, z) - 0.38, y - 0.31);
    const colors = ['#9c978b', '#8b887d', '#979487', '#88887e', '#a09e94'];
    if (index === 0) {
      lancet(f, y, r, width, thickness, base, h, colors);
      continue;
    }
    const count = Math.max(1, Math.round(h / 1.03));
    let bottom = base;
    for (let k = 0; k < count; k++) {
      const top = y + (h * (k + 1)) / count;
      const depth = thickness + 0.012 * ((j + k) % 3);
      const p = f.box(
        'arc-' + j + '-' + k,
        'wall',
        x,
        (top + bottom) / 2,
        z,
        width,
        top - bottom,
        depth,
        colors[(k + j) % 5],
        'stone',
        { yaw, anchor: k === 0 }
      );
      towerMasonry(f, p, x, z, bottom, top, width, depth, yaw, j, k);
      if (k === 0 && j >= 3 && j <= 8) {
        const tide = 0.664 + 0.147 * Math.sin(j * 2.063);
        f.trim(p, x, bottom + tide * 0.5, z, width + 0.033, tide, thickness + 0.062, '#8a856c', 'wetstone', { yaw });
        const relief = 0.405,
          t = Math.sin(j * 0.839) * 0.31;
        const ax = x + Math.cos(yaw) * t + Math.sin(yaw) * relief;
        const az = z - Math.sin(yaw) * t + Math.cos(yaw) * relief;
        facing(f, p, ax, f.level(ax, az) + 0.235, az, 0.62 + (j % 3) * 0.125, 0.423, 0.17, '#817e57', {
          yaw,
          roll: 0.072 * t,
          mat: 'grass',
        });
      }
      bottom = top;
      if (k !== count - 1) continue;
      // Leftover pieces of the crown and a few grass-caught joints.
      const offset = (j % 2 ? 1 : -1) * 0.29;
      if (index !== -4) {
        const ax = x + Math.cos(yaw) * offset,
          az = z - Math.sin(yaw) * offset;
        const fractured = { yaw: yaw + 0.052, roll: 0.069 * ((j % 3) - 1) };
        f.trim(p, ax, top + 0.1, az, 0.51 + 0.1 * (j % 3), 0.205, 0.585, colors[j % 5], 'stone', fractured);
        facing(f, p, ax, top + 0.118, az, 0.64 + 0.1 * (j % 3), 0.31 + 0.086 * (j % 2), 0.724, coping[j % 6], fractured);
      }
      if (j === 4 || j === 5 || j === 7 || j === 8) {
        // A few split courses overhang the surviving arch. The small
        // pockets on the exposed shoulders have rooted in the mortar.
        const sx = Math.sin(yaw),
          cz = Math.cos(yaw);
        const sign = Math.sign(index);
        facing(f, p, x + cz * sign * 0.22, top - 0.121, z - sx * sign * 0.22, 0.971, 0.28, 0.856, colors[(j + 2) % 5], {
          yaw,
          roll: sign * -0.044,
        });
        const faceX = x - cz * offset,
          faceZ = z + sx * offset;
        facing(f, p, faceX, top + 0.059, faceZ, 0.58, 0.168, 0.711, '#908775', {
          yaw: yaw + 0.08 * sign,
          roll: -0.094 * sign,
        });
        if (j === 5 || j === 8) {
          facing(f, p, faceX + sx * 0.217, top + 0.143, faceZ + cz * 0.217, 0.52, 0.083, 0.357, '#87954c', {
            yaw,
            roll: -0.099 * sign,
            mat: 'grass',
          });
          f.ivy(p, faceX + sx * 0.443, top + 0.176, faceZ + cz * 0.443, 0.635, j === 5 ? 1.36 : 0.751, yaw, '#6a7d36');
        }
      }
    }
  }
  // A broken heel and a handful of heavy, climbable fallen blocks.
  for (const [i, [x, z, w, h, d, yaw]] of [
    [-2.9, 0.45, 0.82, 0.31, 0.68, 0.44],
    [-2.85, 1.84, 0.51, 0.37, 0.72, -0.35],
    [-2, 2.5, 0.71, 0.39, 0.68, 0.16],
    [1.2, 2.95, 0.87, 0.42, 0.6, 0.39],
    [2.4, 2.44, 0.56, 0.26, 0.56, -0.4],
    [1.5, -2.14, 0.79, 0.32, 0.5, -0.85],
  ].entries()) {
    const p = f.box(
      'rubble-' + i,
      'wall',
      x,
      f.level(x, z) + h * 0.5 - 0.124,
      z,
      w,
      h + 0.248,
      d,
      STONES[(i + 1) % 5],
      'stone',
      {
        yaw,
        roll: 0.155 * ((i % 3) - 1),
        anchor: true,
      }
    );
    const high = f.level(x, z) + h;
    facing(f, p, x, high - 0.033, z, w + 0.047, 0.22, d + 0.063, coping[(i + 3) % 6], {
      yaw,
      roll: 0.155 * ((i % 3) - 1),
      pitch: -0.074,
    });
    f.reserve(x, z, w, d);
    if (i === 2 || i === 3) {
      f.clearGrass(x, z, w * 0.5, d * 0.5, 0.37);
      const sx = x + (i === 2 ? 1 : -1) * w * 0.54,
        sz = z + 0.316;
      facing(f, p, sx, f.level(sx, sz) + 0.036, sz, 0.404, 0.273, 0.318, '#a19881', {
        yaw: -yaw,
        pitch: -0.143,
        roll: -0.194,
      });
    }
  }
}

function lancet(f, y, z, w, d, foot, h, colors) {
  const sill = y + 1.29,
    spring = y + 3.06,
    halfGap = 0.45;
  const base = f.box('sill', 'wall', 0, (foot + sill) * 0.5, z, w, sill - foot, d, colors[1], 'stone', { anchor: true });
  facing(f, base, 0, sill - 0.438, z + d * 0.5 + 0.014, w - 0.026, 0.491, 0.11, '#a89e8a');
  facing(f, base, -0.377, sill - 0.935, z + d * 0.5 + 0.015, 0.637, 0.495, 0.121, '#938c79');
  facing(f, base, 0.315, sill - 0.935, z + d * 0.5 + 0.016, 0.719, 0.472, 0.116, '#a69b84');
  f.trim(base, 0, sill - 0.021, z, w + 0.1, 0.16, d + 0.23, CAPS[2], 'stone');
  f.trim(base, 0, sill - 0.136, z, w + 0.035, 0.102, d + 0.142, '#786b58', 'stone');
  f.trim(base, -0.42, sill + 0.049, z + 0.275, 0.47, 0.058, 0.289, '#7b8447', 'grass');
  f.ivy(base, -0.42, sill + 0.067, z + 0.472, 0.48, 0.63, 0, '#698646');
  facing(f, base, 0, sill - 0.272, z - d * 0.5 - 0.026, w - 0.222, 0.273, 0.176, '#988c72', { yaw: PI });
  f.ivy(base, 0.28, sill + 0.045, z - 0.461, 0.681, 0.802, PI, '#668341');
  for (const s of SIDES) {
    const postWidth = w * 0.5 - halfGap;
    const p = f.box(
      'jamb-' + s,
      'pillar',
      s * (halfGap + postWidth * 0.5),
      (sill + spring) / 2,
      z,
      postWidth,
      spring - sill,
      d,
      colors[0],
      'stone'
    );
    f.trim(p, s * (halfGap + 0.042), (sill + spring) / 2, z, 0.144, spring - sill + 0.04, d + 0.1, CAPS[1], 'stone');
    f.trim(p, s * (halfGap + postWidth * 0.5), spring, z, postWidth + 0.11, 0.132, d + 0.21, CAPS[4], 'stone');
    f.box('shoulder-' + s, 'wall', s * (w * 0.5 - 0.106), spring + 0.32, z, 0.212, 0.64, d - 0.035, colors[1], 'stone');
    f.box('wedge-' + s, 'wall', s * (w * 0.5 - 0.228), spring + 0.543, z, 0.41, 0.186, d, colors[2], 'stone');
  }
  const n = 7,
    r = halfGap + 0.112;
  for (let i = 0; i < n; i++) {
    const a = (i * PI) / n,
      b = ((i + 1) * PI) / n;
    const u = -r * Math.cos(a),
      v = -r * Math.cos(b);
    const v0 = spring + 0.64 * Math.sin(a),
      v1 = spring + 0.64 * Math.sin(b);
    const key = f.beam('window-' + i, 'wall', u, v0, v, v1, z, 0.21, i === 3 ? d + 0.24 : d + 0.14, coping[i % 6], 'stone');
    if (i === 3) f.trim(key, 0, spring + 0.693, z, 0.219, 0.304, d + 0.328, '#e0c796', 'stone');
  }
  const beamY = spring + 0.575;
  const p = f.box('lintel', 'wall', 0, (beamY + y + h) / 2, z, w, y + h - beamY, d, colors[2], 'stone');
  for (const side of SIDES) {
    facing(f, p, side * 0.416, y + h - 0.637, z + d * 0.5 + 0.015, 0.554, 0.42, 0.112, side > 0 ? '#a8a496' : '#999a91', {
      roll: side * 0.027,
    });
  }
  facing(f, p, -0.04, y + h - 0.237, z + d * 0.5 + 0.042, w - 0.068, 0.363, 0.117, '#a39c88');
  f.trim(p, -0.25, y + h + 0.148, z, 0.85, 0.32, d + 0.03, colors[0], 'stone', { roll: -0.08 });
  f.trim(p, 0.396, y + h + 0.064, z, 0.435, 0.196, d + 0.048, colors[2], 'stone', { yaw: -0.074, roll: -0.145 });
  f.trim(p, -0.091, y + h - 0.131, z, w - 0.072, 0.218, d + 0.129, colors[3], 'stone');
}
