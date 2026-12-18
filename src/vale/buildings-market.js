// Bellbridge landmarks. The cross-street room links two independent, climbable shops.
import {
  arch,
  barrel,
  beamRoof,
  crate,
  door,
  drum,
  fenestration,
  gold,
  iron,
  kit,
  lantern,
  linen,
  oak,
  orb,
  pennant,
  PI,
  spot,
  stairs,
  stone,
  trim,
  wedge,
  wood,
} from './buildings-kit.js';
import { place, walk } from './buildings-place.js';
import { bollard, quayWall, stoneTread } from './buildings-waterside.js';

import { walkFloor, walkRail, walkStud, walkFrame, walkRoof, walkStandard } from './buildings-gallery.js';
import { clock, clockPassage, clockArch, vaultedCeiling, bellFrame, bellProfile } from './buildings-clock.js';

export function belfry(q) {
  const { add } = q,
    plaster = 0xf2c56a;
  add(0, -.25, 0, q.l.w, .5, q.l.d, stone, 'stone', 'floor', { foundation:true, name:'foundation', visualMat:'flagstone' });
  for (const x of [-2.53, 2.53]) {
    const lower = add(x, 2.25, 0, 0.83, 4.5, 6, stone, 'stone');
    clockPassage(q, lower, Math.sign(x));
    const wall = add(x, 6.5, 0, 0.83, 4, 6, plaster, 'plaster');
    clock(q, wall, Math.sign(x), true);
    for (const z of [-2.5, 2.5]) {
      add(x, 9.97, z, 0.6, 3.1, 0.6, 0xb98551, 'brick', 'pillar', { parent: wall });
      add(x, 12.18, z, 0.85, 1.16, 0.85, 0xc29872, 'stone', 'pillar');
    }
  }
  for (const f of [-1, 1]) {
    const z = f * 2.57;
    const cap = add(0, 3.89, z, 4.4, 1.22, 0.7, stone, 'stone');
    arch(q, 0, 2.62, z + f * 0.26, 2.17, 0.7, 0.32, 0.48, 0xd6c6a1, cap, 9);
    clockArch(q, cap, f);
    const b = add(0, 6.46, z, 4.4, 4, 0.78, plaster, 'plaster');
    clock(q, b, f);
    for (const x of [-2.2, 2.2]) {
      add(x, 6.4, z + f * 0.39, 0.16, 4.14, 0.19, oak, 'wood', 'trim', trim(b));
    }
    door(q, 0, f * 3, 0, f === 1 ? 0 : PI);
  }
  for (const y of [4.34, 8.48]) {
    const floor = add(0, y, 0, 6.42, 0.38, 6.42, 0xb79872, 'stone', 'floor');
    if(y<6) vaultedCeiling(q, floor);
  }
  const top = add(0, 11.46, 0, 6.42, 0.38, 6.42, 0xb79872, 'stone', 'floor');
  const yoke = add(0, 10.89, 0, 0.37, 1.28, 0.37, oak, 'wood', 'prop', { parent: top });
  const bell = add(0, 9.96, 0, 1.55, 1.6, 1.55, 0xbe8637, 'metal', 'prop',
    { geometry: drum, parent: yoke, visualGeometry: q.ctx.headless ? undefined : bellProfile() });
  bellFrame(q, top, yoke, bell);
  beamRoof(q, 0, 0, 7.4, 7.05, 11.76, 3.58, 0x934436, 'tile');
  for (const sign of [-1, 1]) {
    const face = add(0, 13.36, sign * 2.83, 6.64, 3.44, 0.48, plaster, 'plaster', 'wall', { geometry: wedge });
    add(0, 12.98, sign * 3.09, 1.44, 0.17, 1.44, 0x8b4932, 'emblem', 'trim', trim(face, { geometry: drum, pitch: PI / 2 }));
  }
  const pole = add(0, 16.23, -0.81, 0.14, 4.48, 0.14, oak, 'wood', 'pillar');
  add(1.21, 17.61, -0.81, 2.4, 1.17, 0.08, 0xb52a45, 'flag', 'trim', trim(pole, { geometry: pennant, roll: -0.08 }));
  add(0, 18.54, -0.81, 0.31, 0.38, 0.31, gold, 'metal', 'trim', trim(pole, { geometry: orb }));
  spot(q, 0, 0);
}

export function marketStall(q, hue) {
  const {
    add,
    l: { w, d, trade },
  } = q;
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const u = x * (w / 2 - 0.21),
        v = z * (d / 2 - 0.18),
        top = 2.96 - v * Math.tan(0.18),
        bottom = q.floor(u, v) - 0.08;
      add(u, (top + bottom) / 2, v, 0.155, top - bottom, 0.155, oak, 'wood', 'pillar');
    }
  const table = add(0, 0.49, 0.38, w - 0.25, 0.98, 1.15, wood, 'plank', 'prop');
  add(0, 1, 0.38, w, 0.1, 1.32, oak, 'wood', 'trim', trim(table));
  for (let k = 0; k < 4; k++) {
    const x = w * (k - 1.5) * 0.217;
    add(x, 1.1, 0.4, w * 0.19, 0.16, 0.88, 0xad7e42, 'wood', 'trim', trim(table));
    const pigment = [0xca4822, 0xeebf43, 0x76a72c, 0x9d4c78][k];
    if (trade === 'fabrics') {
      for (let j = 0; j < 3; j++) {
        const u = x + (j === 2 ? 0 : j ? 0.196 : -0.196),
          v = j === 2 ? 1.67 : 1.36;
        const roll = trim(table, { geometry: drum, pitch: PI / 2 });
        add(u, v, 0.4, 0.37, 1.04, 0.37, j === 2 ? linen : pigment, 'cloth', 'trim', roll);
        add(u, v, 0.921, 0.16, 0.05, 0.16, 0x8f7046, 'wood', 'trim', roll);
      }
      continue;
    }
    if (trade === 'lanterns') {
      lantern(q, x, 1.51, 0.4, table);
      continue;
    }
    if (trade === 'herbs') {
      add(x, 1.34, 0.4, 0.57, 0.41, 0.57, 0x995536, 'plain', 'trim', trim(table, { geometry: drum }));
      for (let i = -1; i <= 1; i++)
        add(
          x + i * 0.17,
          1.69,
          0.41,
          0.26,
          0.65,
          0.47,
          k % 2 ? 0x408442 : 0x69993e,
          'grass',
          'trim',
          trim(table, { geometry: orb, roll: -i * 0.45 }),
        );
      add(x, 1.98, 0.47, 0.21, 0.23, 0.21, k % 2 ? 0xe4b148 : 0x9c538f, 'plain', 'trim', trim(table, { geometry: orb }));
      continue;
    }
    add(x, 1.21, 0.4, w * 0.163, 0.15, 0.69, pigment, 'plain', 'trim', trim(table));
    for (let j = 0; j < 6; j++) {
      const h = j === 4 ? 0.14 : 0;
      add(
        x + ((j % 3) - 1) * 0.206,
        1.28 + h,
        0.23 + Math.floor(j / 3) * 0.29,
        0.26,
        0.24,
        0.28,
        pigment,
        'plain',
        'trim',
        trim(table, { geometry: orb }),
      );
    }
  }
  const roof = add(0, 2.96, 0, w + 0.1, 0.1, d + 0.3, linen, 'cloth', 'roof', { pitch: 0.18 });
  for (let i = 0; i < 9; i++) {
    const x = ((i - 4) * (w + 0.1)) / 9,
      y = 2.5 + 0.02 * Math.cos(i * PI);
    add(x, y, d / 2 + 0.1, (w + 0.1) / 9, 0.36, 0.08, i % 2 ? linen : hue, 'cloth', 'trim', trim(roof));
    if (!(i % 2)) add(x, 3.028, 0, (w + 0.1) / 9, 0.05, d + 0.29, hue, 'cloth', 'trim', trim(roof, { pitch: 0.18 }));
  }
}

export function gallery(ctx, lots) {
  const a = lots.find((l) => l.id === 'bellbridge/tallow');
  const b = lots.find((l) => l.id === 'bellbridge/dyer');
  if (!a || !b) return;
  const l = { id: 'bellbridge/gallery', x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2, yaw: a.yaw };
  const q = kit(ctx, l),
    { add, beam } = q;
  const len = Math.hypot(a.x - b.x, a.z - b.z) - 10;
  const deck = add(0, 3.45, 0, 2.85, 0.3, len + 0.38, oak, 'wood', 'floor', {
    anchor: true,
    visualMat:'decking',
    visualHeight: 0.316,
    supports: ['bellbridge/tallow/upper-1', 'bellbridge/dyer/upper-1'],
  });
  walkFloor(q, deck, len);
  for (const side of [-1, 1]) {
    const x = 1.38 * side;
    // The wooden rail stays intact under its teal limewash. Uprights marry
    // to the existing four bays without covering either open firing window.
    const rail = add(x, 4.09, 0, 0.14, 1.02, len, 0x52837b, 'plank', 'wall', { visualMat: 'plaster' });
    add(x + side * 0.08, 3.58, 0, 0.12, 0.26, len, oak, 'wood', 'trim', trim(rail));
    add(x + side * 0.08, 4.54, 0, 0.17, 0.13, len, oak, 'wood', 'trim', trim(rail));
    const outer = x + side * 0.111;
    const bay = (len - 0.32) / 4;
    walkRail(q, rail, side, bay);
    for (let i = -2; i <= 2; i++) {
      add(outer, 4.084, i * bay, 0.115, 0.929, 0.156, oak, 'wood', 'trim', trim(rail));
      if (i === 2) continue;
      const a = i * bay,
        b = (i + 1) * bay;
      for (const sign of [-1, 1]) {
        const z0 = a + (sign === 1 ? 0 : bay),
          z1 = b - (sign === 1 ? 0 : bay);
        beam([outer, 3.675, z0], [outer, 4.472, z1], 0.123, oak, 'wood', 'trim', trim(rail));
      }
      add(
        outer + side * 0.067,
        4.074,
        (a + b) / 2,
        0.072,
        0.111,
        0.115,
        0xad7840,
        'metal',
        'trim',
        trim(rail, { detail: 2, pitch: PI / 4 }),
      );
    }
    const frame=add(x, 6.19, 0, 0.22, 0.35, len, oak, 'wood');
    walkFrame(q, frame, side, len);
    for (const u of [-1, 0, 1]) {
      const post=add(x, 5.2, (len / 2 - 0.16) * u, 0.22, 2.88, 0.16, oak, 'wood', 'pillar');
      if(u)walkStandard(q,post,side,u);
    }
    for (const u of [-1, 1]) {
      const stud = add(x, 5.24, u * 2.02, 0.21, 2.04, 0.18, oak, 'wood', 'pillar');
      fenestration(q, x, u * 3, 5.29, 1.86, 1.35, 0xd98949, stud, (side * PI) / 2);
      walkStud(q, stud, side, u);
    }
    for (const z of [-1, 1]) {
      beam(
        [x - 0.11 * side, 2.12, z * (len / 2 - 0.1)],
        [x - 0.11 * side, 3.36, z * (len / 2 - 1.65)],
        0.22,
        oak,
        'wood',
        'trim',
        trim(deck),
      );
      lantern(q, x + side * 0.19, 3.04, z * (len / 2 - 1.55), deck);
    }
    const edge = add(0.78 * side, 6.59, 0, 1.74, 0.18, len + 0.27, 0xa34b39, 'tile', 'roof', { roll: -side * 0.38 });
    walkRoof(q, edge, side);
    add(side * 1.562, 6.185, 0, 0.142, 0.146, len + 0.176, oak, 'wood', 'trim', trim(edge));
    for (let i = -4; i <= 4; i++) {
      add(
        side * 1.516,
        6.121,
        i * bay * 0.5,
        0.378,
        0.145,
        0.137,
        wood,
        'wood',
        'trim',
        trim(edge, { detail: 2, roll: -side * 0.294 }),
      );
    }
  }
  // Warm lamps tracing a shallow catenary over the lane, fixed to the two opposing shops.
  for (const x of [-3.574, 3.574]) {
    for (let i = 0; i < 8; i++) {
      const z0 = (i / 8 - 0.5) * len,
        z1 = ((i + 1) / 8 - 0.5) * len;
      // Both strands land on the outer piers of the gallery houses.
      // At the midpoint the lowest lantern clears the street by 2.8 m.
      const y0 = 3.334 + 0.056 * z0 * z0,
        y1 = 3.334 + 0.056 * z1 * z1;
      beam([x, y0, z0], [x, y1, z1], 0.041, 0xa67843, 'wood', 'trim', trim(deck));
      if (i % 2 === 1) {
        // The existing ball primitive shares a draw with market fruit.
        add(x, y0 - 0.082, z0, 0.038, 0.173, 0.038, iron, 'metal', 'trim', trim(deck));
        add(x, y0 - 0.358, z0, 0.514, 0.546, 0.514, 0xffbb56, 'paperlamp', 'trim', trim(deck, { geometry: orb, light: true }));
        add(x, y0 - 0.613, z0, 0.146, 0.081, 0.146, oak, 'wood', 'trim', trim(deck, { detail: 2 }));
      }
    }
  }
  return { id: l.id, deck };
}

// A continuous merchant quay gives the bridge a destination and leaves a
// second way up from the shallow ford. Only the masonry touches the bank.
function merchantQuay(q) {
  const { add } = q,
    rock = 0x9e907b;
  const length = 20.4,
    count = 6,
    depth = length / count;
  q.reserve(-0.4, 0, 5.98, length + 1);
  for (let i = 0; i < count; i++) {
    const z = (i + 0.5) * depth - length / 2;
    const block = add(0, -1.56, z, 4.9, 3.11, depth, rock, 'stone', 'floor', { anchor: true, visualMat: 'quayStone' });
    quayWall(q, block, z, i);
    add(-2.47, -0.65, z, 0.18, 0.24, depth, 0xbcab94, 'stone', 'trim', trim(block));
    add(-2.41, -0.054, z, 0.57, 0.25, depth, 0xd5c3a5, 'stone', 'trim', trim(block));
    for (const sign of [-1, 1])
      add(-2.43, -1.11, z + depth * 0.45 * sign, 0.39, 2.18, 0.24, 0xb9a489, 'quayStone', 'trim', trim(block));
  }
  // Nine rises from the river. Approach those steps head-on from the ford.
  stairs(q, {
    x: -5.69,
    z: 0.41,
    dx: 1,
    dz: 0,
    width: 3.14,
    base: -1.98,
    height: 1.98,
    run: 3.24,
    n: 9,
    dress: stoneTread,
    color: stone,
    mat: 'stone',
  });
  const stairWidth = 2.83;
  for (const sign of [-1, 1]) {
    const z = 0.41 + sign * 1.73;
    for (let n = 0; n < 3; n++) {
      const h = (n + 1) * 0.66 + 0.27;
      add(-5.15 + 1.08 * n, -2 + h / 2, z, 1.08, h, 0.31, rock, 'stone', 'wall', {visualMat: 'quayStone'});
    }
    stairs(q, {
      x: 0.91,
      z: 11.76 * sign,
      dz: -sign,
      width: stairWidth,
      base: -0.82,
      height: 0.82,
      run: 1.56,
      n: 4,
      color: stone,
      mat: 'stone',
      // A small return under each tread follows the canal bank down to
      // the sand. It leaves with its own step if the landing is broken.
      dress(q, tread, x, y, z, i, step) {
        const top = y - 0.28;
        const bottom = Math.min(top - 0.1, q.floor(x - stairWidth / 2, z) - 0.14);
        const width = stairWidth - (i % 2 ? 0.15 : 0.12);
        add(x, (top + bottom) / 2, z, width, top - bottom, step + 0.004, rock, 'stone', 'trim',
          trim(tread, { name: 'step-bed-' + sign + '-' + i, visualMat: 'quayStone', debris: false }));
      },
    });
    // Cast-iron moorings double as visual warning along the canal edge.
    for (const u of [3.13, 6.17, 9.08]) {
      const p = add(-2.07, 0.39, u * sign, 0.39, 0.81, 0.39, iron, 'metal', 'pillar', { geometry: drum });
      bollard(q,p,u*sign,u===6.17 || sign===1 && u===9.08);
      add(-2.07, 0.74, u * sign, 0.55, 0.18, 0.55, 0x635141, 'metal', 'trim', trim(p, { geometry: drum }));
    }
    const pole = add(-1.95, 1.83, 7.99 * sign, 0.18, 3.66, 0.18, oak, 'wood', 'pillar');
    add(-1.59, 3.48, 7.99 * sign, 1.17, 0.14, 0.15, oak, 'wood', 'trim', trim(pole));
    lantern(q, -1.12, 3.07, 7.99 * sign, pole);
  }
  crate(q, -1.44, -6.78);
  barrel(q, -1.61, -5.67);
  barrel(q, -1.66, 5.15);
}

// Produce and cloth share the same market approach as the main bridge.
// The banners stay above eye height, so there is always a clear line through.
function pennants(q, span) {
  const { add, beam, floor } = q;
  const poles = [];
  for (const side of [-1, 1]) {
    const x = (side * span) / 2,
      base = floor(x, 0) - 0.15;
    const p = add(x, (base + 5.23) / 2, 0, 0.19, 5.23 - base, 0.19, oak, 'wood', 'pillar');
    if (side < 0) {
      add(x, 5.34, 0, 0.31, 0.41, 0.31, gold, 'metal', 'trim', trim(p, { geometry: orb }));
    } else {
      // The other end of the line is tensioned from the tailor's window.
      // The winch sleeves the real upright where it meets the inner jamb.
      const fitting = (u, y, v, w, h, d, color, mat, opts) =>
        add(x + u, y, v, w, h, d, color, mat, 'trim', trim(p, opts));
      const metal = { geometry: drum, roll: PI / 2 };
      const fine = { detail: 2 };
      fitting(0.007, 4.44, -0.103, 0.218, 1.654, 0.407, oak, 'wood');
      fitting(0.041, 5.212, -0.103, 0.296, 0.149, 0.433, wood, 'plank');
      fitting(0.005, 3.726, -0.103, 0.275, 0.25, 0.446, wood, 'plank', fine);
      fitting(0.124, 4.762, -0.108, 0.056, 0.415, 0.408, iron, 'metal');
      fitting(0.181, 4.762, -0.108, 0.303, 0.084, 0.303, gold, 'metal', metal);
      fitting(0.236, 4.662, -0.108, 0.049, 0.263, 0.058, iron, 'metal', fine);
      fitting(0.293, 4.551, -0.108, 0.081, 0.119, 0.081, wood, 'wood', { ...metal, ...fine });
      fitting(0.246, 4.762, -0.108, 0.098, 0.064, 0.098, oak, 'wood', { ...metal, ...fine });
      for (const s of [-1, 1])
        fitting(0.128, 4.766 + 0.258 * s, -0.108, 0.051, 0.037, 0.409, gold, 'metal', fine);
    }
    poles.push(p);
  }
  const y = (x) => 3.96 + (3.91 * x * x) / (span * span);
  for (let j = 0; j < 12; j++) {
    const x = (j / 12 - 0.5) * span,
      next = x + span / 12,
      mid = 0.5 * (x + next),
      v = y(mid);
    const owner = poles[+(mid >= 0)];
    beam([x, y(x), 0], [next, y(next), 0], 0.037, oak, 'wood', 'trim', trim(owner));
    if (j !== 0 && j !== 11)
      add(
        mid,
        v - 0.31,
        0,
        0.47,
        0.64,
        0.034,
        [0xa93539, 0xf1bd4b, 0x478f80][j % 3],
        'cloth',
        'trim',
        trim(owner, { geometry: wedge, roll: PI + Math.atan2(y(next) - y(x), next - x) }),
      );
  }
}

export function markets(ctx, footprints) {
  const q = place(ctx, footprints, 'bellbridge/quay', 14.65, 5.39, 0, 4.711);
  merchantQuay(q);
  const square = place(ctx, footprints, 'bellbridge/square', -18, -7);
  for (const [x, z, w, d, yaw] of [
    [-17.95, -7.2, 12.1, 5.5, 0.033],
    [25.45, -11.8, 11, 5.5, 0.207],
    [-43, 1.28, 45.23, 8.5, 0.22],
    [-22.76, -2.5, 10.71, 22, 0.13],
    [-21.3, -5.42, 15.66, 13.93, -0.22],
    [21, -16.2, 26, 7.96, -0.18],
    [24.63, -8.4, 15.77, 6.92, 0.04],
    [34.4, -9.9, 8.7, 7.12, 0.38],
    [-41.6, 18.14, 16.41, 3.43, 0.1],
    [-34.6, 24.89, 3.23, 7, 0],
  ])
    square.pave(x + 18, z + 7, w, d, yaw);
  // Tallow's rear door opens onto the foot of the belfry.
  square.pave(-42.49 + 18, -16.24 + 7, 2.86, 6.28, 0.137, 0.4);
  walk(ctx, footprints, 'bellbridge/belfry-alley', [-54, -23.2], [-33, -19.4], 3.29);
  walk(ctx, footprints, 'bellbridge/book-alley', [-58.12, 17.77], [-56.51, 3.7], 2.98);
  walk(ctx, footprints, 'bellbridge/ferryman-way', [-52.8, 18.75], [-56.5, 18.7], 3.14);
  walk(ctx, footprints, 'bellbridge/canary-way', [-36.48, 24.79], [-25.6, 22.96], 3.2);
  // Between the street awnings and produce, keeping both routes free.
  pennants(place(ctx, footprints, 'bellbridge/garland', -28.11, -1.98, 1.79), 8.9);
}
