// Fortified port, a long way from Bellbridge's stepped gables.
// A slim stair on the town side takes defenders onto the western gate.
import { canvas, staysail } from './buildings-sailcloth.js';
import {
  arch,
  barrel,
  door,
  drum,
  gold,
  iron,
  kit,
  lantern,
  oak,
  pennant,
  PI,
  spot,
  stairs,
  stone,
  trim,
  warm,
  wood,
  cap,
  TAU,
  wedge,
} from './buildings-kit.js';
import {
  piling,
  mooring,
  craneGear,
  sling,
  shipment,
  hullBand,
  gunwale,
  shrouds,
  sternLamps,
  bowPaint,
  landingNet,
  helm,
  logBook,
  bowsprit,
  hatch,
  mastFittings,
} from './buildings-maritime.js';
import {
  crest,
  upperStone,
  turretCourses,
  beaconGallery,
  sideLoop,
  gateGreenery,
  passage,
  treadEdge,
} from './buildings-customs.js';
import { standard } from './buildings-heraldry.js';
import { cooperage, lampPost, ropewalk, wheelHouse } from './buildings-quayside.js';
import { place, vault, walk } from './buildings-place.js';
const rock = 0x988c7b,
  lime = 0xccbd9d;
export function gate(q) {
  const { add, beam } = q;
  q.room(3.14, 4.04, 5.75);
  add(0, -0.25, 0, 15, 0.5, 8, stone, 'stone', 'floor', { foundation: true, name: 'foundation', visualMat: 'streetSetts' });
  for (const x of [-5.3, 5.3]) {
    for (const z of [-2, 2]) {
      const body = add(x, 3.84, z, 4.4, 7.68, 4, rock, 'stone');
      const s = Math.sign(x),
        f = Math.sign(z),
        host = trim(body),
        face = f * 4.31;
      add(x, 0.386, z, 4.79, 1.19, 4.21, 0xa29480, 'wetstone', 'trim', host);
      add(x, 1.013, z, 4.86, 0.182, 4.27, lime, 'stone', 'trim', host);
      add(x, 7.58, z, 4.58, 0.264, 4.21, lime, 'stone', 'trim', host);
      add(x, 7.32, z, 4.5, 0.121, 4.14, 0x75675a, 'stone', 'trim', host);
      if (f > 0) sideLoop(q, body, s);
      passage(q, body, s, f);
      gateGreenery(q, body, s, f);
      // The upper landing cuts across one banner position on the town side.
      if (!(f > 0 && s < 0)) standard(q, body, x + s * 0.13, 7.152, face, 1.71, 5.39, f, 0xcb721d, true);
      for (const u of [-1, 1]) {
        const edge = x + u * 1.953;
        add(edge, 4.21, 4.055 * f, 0.371, 6.32, 0.175, 0xb7a990, 'stone', 'trim', host);
        add(edge, 3.992, 4.16 * f, 0.584, 0.26, 0.291, lime, 'stone', 'trim', host);
      }
      // Iron lamp brackets are cantilevered from the arch jambs.
      const u = x - 1.542 * s;
      add(u, 3.476, 4.374 * f, 0.092, 0.105, 0.838, iron, 'metal', 'trim', host);
      beam([u, 3.067, 4.03 * f], [u, 3.476, 4.58 * f], 0.076, iron, 'metal', 'trim', trim(body, { detail: 2 }));
      add(u, 3.356, 4.688 * f, 0.053, 0.274, 0.053, iron, 'metal', 'trim', host);
      lantern(q, u, 2.794, 4.688 * f, body);
      // Stone reveals taper into the tunnel without narrowing its playable gap.
      add(s * 3.07, 4.022, z, 0.24, 0.27, 3.96, lime, 'stone', 'trim', host);
      add(s * 3.045, 2.42, z, 0.14, 0.152, 3.98, 0xb9a386, 'stone', 'trim', trim(body, { detail: 2 }));
    }
  }
  const beamId = add(0, 6.79, 0, 6.24, 1.92, 7.82, lime, 'stone');
  vault(q, 0, 4.06, 0, 6.32, 1.81, 7.82, lime, beamId);
  for (const f of [-1, 1]) {
    crest(q, beamId, f);
    arch(q, 0, 4, 4 * f, 3.23, 2, 0.64, 0.66, lime, beamId);
    arch(q, 0, 4, 4.218 * f, 3.469, 2.292, 0.184, 0.298, 0xc4b095, beamId, 13);
    arch(q, 0, 4, 1.928 * f, 3.063, 1.854, 0.157, 0.239, 0xab987d, beamId, 11);
    add(0, 6.109, 4.293 * f, 0.716, 1.055, 0.426, 0xdfccaa, 'stone', 'trim', trim(beamId, { geometry: wedge, roll: PI }));
    add(0, 7.177, 3.99 * f, 6.29, 0.167, 0.38, 0x948472, 'stone', 'trim', trim(beamId));
    for (let j = -3; j <= 3; j++) add(j * 0.72, 5.69, 3.41 * f, 0.14, 1.25, 0.13, iron, 'metal', 'trim', trim(beamId));
    add(0, 5.39, 3.41 * f, 5.45, 0.15, 0.2, iron, 'metal', 'trim', trim(beamId));
    door(q, 0, f * 4, 0, f > 0 ? 0 : PI);
  }
  add(0, 5.56, 0, 0.048, 0.68, 0.048, iron, 'metal', 'trim', trim(beamId));
  lantern(q, 0, 4.817, 0, beamId);
  const walk = add(0, 7.91, 0, 15.76, 0.42, 8.54, 0xb8a799, 'stone', 'floor');
  for (const f of [-1, 1]) {
    add(0, 7.901, 4.161 * f, 6.216, 0.398, 1.037, 0xbfad94, 'stone', 'trim', trim(walk));
    add(0, 8.067, 4.198 * f, 6.376, 0.113, 1.063, 0xe4d0af, 'stone', 'trim', trim(walk));
    for (let i = -4; i <= 4; i++) {
      const x = 1.81 * i;
      add(x, 7.49, 4.08 * f, 0.42, 1.02, 0.72, rock, 'stone', 'trim', trim(walk));
      if (!(f > 0 && i === -3)) {
        const merlon = add(x, 8.85, 3.73 * f, 1.06, 1.5, 0.71, lime, 'stone');
        upperStone(q, merlon, x, f);
      }
    }
    for (let i = -1; i <= 1; i++) add(f * 7.35, 8.85, i * 1.78, 0.72, 1.5, 1.08, rock, 'stone');
  }
  const pole = add(6.04, 10.79, 2.64, 0.13, 5.35, 0.13, iron, 'metal', 'pillar');
  add(
    4.43,
    12.73,
    2.64,
    3.23,
    1.48,
    0.05,
    0xd17224,
    'ensign',
    'trim',
    trim(pole, { geometry: pennant, trim: true, yaw: PI, roll: -0.08 }),
  );
  add(6.04, 13.574, 2.64, 0.22, 0.333, 0.22, gold, 'metal', 'trim', trim(pole, { geometry: drum }));
  // Two flights around the inner left buttress.
  add(-5.41, 7.89, 4.86, 2.29, 0.46, 1.52, 0x93704a, 'plank', 'floor', { visualHeight: 0.48 });
  add(-5.41, 3.92, 12.54, 2.29, 0.3, 2.12, 0x93704a, 'plank', 'floor');
  add(-5.41, 1.92, 12.54, 0.9, 3.92, 0.89, rock, 'stone', 'pillar');
  stairs(q, { x: 2.14, z: 12.54, dx: -1, dz: 0, n: 19, run: 6.46, height: 4.07, base: -0.16, dress: treadEdge(true) });
  stairs(q, { x: -5.41, z: 11.47, dz: -1, n: 19, run: 6.27, height: 4.21, base: 3.91, dress: treadEdge(false) });
  for (const sign of [-1, 1]) {
    const z = 12.54 + 1.07 * sign;
    const x = -5.41 + 1.07 * sign;
    const low = beam([2.14, -0.19, z], [-4.32, 3.77, z], 0.25, oak, 'wood', 'pillar');
    const high = beam([x, 3.74, 11.47], [x, 7.95, 5.2], 0.25, oak, 'wood', 'pillar');
    beam([2.14, 0.99, z], [-4.32, 4.95, z], 0.15, wood, 'wood', 'trim', trim(low));
    beam([x, 4.92, 11.47], [x, 9.13, 5.2], 0.15, wood, 'wood', 'trim', trim(high));
    for (let i = 0; i <= 4; i++) {
      const t = i * 0.25;
      add(2.14 - t * 6.46, 0.46 + 3.96 * t, z, 0.14, 1.31, 0.14, oak, 'wood', 'trim', trim(low));
      add(x, 4.33 + 4.21 * t, 11.47 - t * 6.27, 0.14, 1.3, 0.14, oak, 'wood', 'trim', trim(high));
    }
  }
  for (const [x, z, y] of [
    [-0.74, 13.61, 1.62],
    [-6.48, 10.18, 4.88],
    [-6.48, 6.69, 7.12],
  ]) {
    const p = add(x, y / 2 - 0.15, z, 0.35, y + 0.3, 0.35, oak, 'wood', 'pillar');
    add(x, 0.23, z, 0.69, 0.54, 0.69, lime, 'stone', 'trim', trim(p));
  }
  // Twin sentry turrets carry the gate outline beyond the bridge rails.
  for (const side of [-1, 1]) {
    const x = side > 0 ? 9.27 : -8.95,
      z = side > 0 ? -1.43 : -2.44,
      height = side > 0 ? 10.32 : 9.54;
    const tower = add(x, height / 2 - 0.19, z, 4.35, height + 0.38, 4.35, lime, 'stone', 'pillar', { geometry: drum });
    turretCourses(q, tower, x, z, side, height);
    add(x, 0.49, z, 4.69, 1.81, 4.69, 0xb3a289, 'wetstone', 'trim', trim(tower, { geometry: drum }));
    for (const h of [1.45, 5.48, height - 0.6])
      add(x, h, z, 4.69, 0.39, 4.69, rock, 'stone', 'trim', trim(tower, { geometry: drum }));
    for (let n = 0; n < 6; n++) {
      const a = (n * PI) / 3;
      const reveal = trim(tower, { yaw: a, detail: 2 });
      for (const v of [-0.81, 0.81])
        add(
          x + 2.155 * Math.sin(a),
          height - 2.67 + v,
          z + 2.155 * Math.cos(a),
          0.68,
          0.192,
          0.284,
          0xb0a086,
          'stone',
          'trim',
          reveal,
        );
      add(x + 2.144 * Math.sin(a), height - 2.67, z + 2.144 * Math.cos(a), 0.584, 1.54, 0.122, 0x897666, 'stone', 'trim', reveal);
      add(
        x + 2.169 * Math.sin(a),
        height - 2.67,
        z + 2.169 * Math.cos(a),
        0.36,
        1.45,
        0.13,
        0x332923,
        'plain',
        'trim',
        trim(tower, { yaw: a }),
      );
    }
    const edge = add(x, height + 0.11, z, 4.93, 0.55, 4.93, rock, 'stone', 'floor', { geometry: drum });
    add(x, height + 0.274, z, 5.066, 0.133, 5.066, 0xdac7a5, 'stone', 'trim', trim(edge, { geometry: drum }));
    for (let n = 0; n < 9; n++) {
      const a = (n * TAU) / 9;
      add(
        x + 2.214 * Math.sin(a),
        height - 0.379,
        z + 2.214 * Math.cos(a),
        0.32,
        0.48,
        0.29,
        0xb5a083,
        'stone',
        'trim',
        trim(edge, { yaw: a, detail: 2 }),
      );
      add(
        x + 2.07 * Math.sin(a),
        height + 0.94,
        z + 2.07 * Math.cos(a),
        0.87,
        1.2,
        0.61,
        lime,
        'stone',
        'trim',
        trim(edge, { yaw: a }),
      );
    }
  }
  spot(q, 3.15, -0.82, 8.12);
}

export function beacon(q) {
  const { add } = q;
  q.base();
  for (let i = 0; i < 3; i++) {
    const w = 5.84 - 0.55 * i;
    const a = add(0, 2.2 + i * 4.4, 0, w, 4.4, w, i === 1 ? 0xc57854 : 0xe9d7ad, 'stone', 'pillar', { geometry: drum });
    if (i === 0) add(0, 0.97, 0, w + 0.148, 2.32, w + 0.148, 0xb9a385, 'wetstone', 'trim', trim(a, { geometry: drum }));
    add(0, 4.273 + i * 4.4, 0, w + 0.27, 0.33, w + 0.27, 0x987759, 'stone', 'trim', trim(a, { geometry: drum }));
    for (let n = 0; n < 4; n++)
      add(
        0 + w * 0.47 * Math.sin((PI * n) / 2),
        2 + i * 4.4,
        w * 0.47 * Math.cos((PI * n) / 2),
        0.53,
        1.11,
        0.34,
        iron,
        'metal',
        'trim',
        trim(a, { yaw: (PI * n) / 2 }),
      );
  }
  const deck = add(0, 13.31, 0, 6.04, 0.4, 6.04, rock, 'stone', 'floor', { geometry: drum });
  beaconGallery(q, deck);
  add(0, 14.84, 0, 3.22, 2.74, 3.22, warm, 'glow', 'trim', trim(deck, { geometry: drum }));
  for (let n = 0; n < 8; n++)
    add(Math.sin((n * PI) / 4) * 1.69, 14.84, Math.cos((n * PI) / 4) * 1.69, 0.15, 2.85, 0.15, iron, 'metal', 'pillar');
  const roof = add(0, 17.07, 0, 4.81, 2.19, 4.81, 0x5f4541, 'metal', 'roof', { geometry: cap, visualMat: 'copper' });
  add(0, 18.38, 0, 0.156, 1.079, 0.162, iron, 'metal', 'trim', trim(roof));
  add(0, 18.988, 0, 0.313, 0.4, 0.308, gold, 'metal', 'trim', trim(roof, { geometry: drum }));
}

function cog(q, waterline) {
  const { add, beam } = q;
  // Saltwind's sea plane is 1.85 m below the main deck. Water contact
  // follows each individual piece, including the raked sides of the prow.
  const tide = (id, x, z, u, v) => {
    if (!q.ctx.headless) waterline.push({ a: q.point(x, -1.85, z), b: q.point(u, -1.85, v), id });
  };
  for (const z of [-6, 0, 6]) {
    const deck = add(0, -0.2, z, z === 0 ? 5.6 : 5.22, 0.42, 6, 0xb7854f, 'plank', 'floor');
    const keel = add(0, -1.42, z, 5.17, 2.08, 5.96, oak, 'plank', 'wall', { anchor: true });
    hullBand(q, keel, z);
    if (z) hatch(q, deck, z);
    // The low dark rubbing strake projects 4 cm past the 5.17 m hull.
    if (z === 6) tide(keel, -2.585, 8.98, 2.585, 8.98);
    add(0, -1.29, z, 5.32, 0.2, 6, 0xa75b34, 'wood', 'trim', trim(keel));
    for (const f of [-1, 1]) {
      tide(keel, f * 2.625, z - 3, f * 2.625, z + 3);
      if (!(z === 0 && f === -1)) {
        const rail = add(f * 2.76, 0.44, z, 0.29, 0.88, 5.95, 0x764229, 'plank');
        gunwale(q, rail, f, z);
      }
      add(f * 2.76, -0.28, z, 0.42, 0.2, 5.97, 0xde9b48, 'wood', 'trim', trim(deck));
    }
  }
  const mast = add(0, 7, 1, 0.42, 14, 0.42, 0x7c4927, 'wood', 'pillar', { geometry: drum });
  shrouds(q, mast);
  mastFittings(q, mast);
  for (const y of [3, 11.63]) add(0, y, 0.78, 8, 0.25, 0.27, oak, 'wood', 'trim', trim(mast));
  for (const f of [-1, 1])
    for (const z of [-8.6, 8.6]) beam([0, 12, 1], [2.65 * f, 0.78, z], 0.063, 0x3a2b21, 'wood', 'trim', trim(mast));
  add(1.72, 13.48, 1, 3.46, 1.18, 0.05, 0xc76323, 'ensign', 'trim', trim(mast, { geometry: pennant, trim: true, roll: -0.08 }));
  staysail(q, mast);
  add(0, 12.07, 1, 1.4, 0.74, 1.4, wood, 'plank', 'trim', trim(mast, { geometry: drum }));
  add(0, 7.32, 0.237, 7.48, 8.64, 1.15, 0xf7e0b3, 'sail', 'trim', trim(mast, { geometry: canvas, yaw: PI }));
  for (const sign of [-1, 1]) {
    beam([0, 13.12, 1], [sign * 3.9, 11.65, 0.78], 0.046, 0x6a4021, 'wood', 'trim', trim(mast));
    beam([0, 11.87, 1.08], [sign * 2.65, 0.76, 4.58], 0.074, 0x614124, 'wood', 'trim', trim(mast));
    beam([sign * 3.78, 3, 0.78], [sign * 2.65, 0.78, 4.31], 0.066, 0x654322, 'wood', 'trim', trim(mast, { detail: 2 }));
    for (const h of [3, 11.63]) add(sign * 3.71, h, 0.78, 0.23, 0.34, 0.34, 0xf0b66c, 'wood', 'trim', trim(mast, { detail: 2 }));
  }
  for (const y of [11.7, 12.41]) add(0, y, 1, 1.579, 0.178, 1.579, oak, 'wood', 'trim', trim(mast, { geometry: drum }));
  const prow = add(0, 0.53, -9, 5.52, 1.06, 0.32, oak, 'plank');
  for (const f of [-1, 1]) tide(prow, f * 2.735, -8.99, 0, -12.69);
  add(0, -0.57, -10.84, 5.47, 3.7, 3.21, oak, 'plank', 'trim', trim(prow, { geometry: wedge, pitch: -PI / 2 }));
  for (const side of [-1, 1]) beam([side * 2.81, 1.02, -9], [0, 1.28, -12.71], 0.28, 0xbd7842, 'wood', 'trim', trim(prow));
  bowPaint(q, prow);
  const stern = add(0, 0.58, 9, 5.52, 1.16, 0.3, oak, 'plank');
  sternLamps(q, stern);
  helm(q, stern);
  bowsprit(q, beam([0, 0, -7], [0, 2.47, -13], 0.21, wood, 'wood'));
  logBook(q, shipment(q, -1.75, 6.5), -1.75, 6.5);
  barrel(q, 1.61, 6.61);
  barrel(q, 1.7, -6.1);
  spot(q, 0.44, -4.6);
}

export function harbour(ctx, waterline = []) {
  const pier = {
    id: 'saltwind/wharf',
    site: 'saltwind',
    style: 'pier',
    x: 187,
    y: 1.71,
    z: 188,
    w: 5,
    d: 40,
    yaw: 0,
    loot: [],
    doors: [],
    stairs: [],
  };
  pier.extensions = [
    { x: 187, z: 170, w: 26, d: 5.6, yaw: 0 },
    { x: 190.73, z: 198, w: 3, d: 2, yaw: 0 },
  ];
  const q = kit(ctx, pier),
    { add, beam } = q;
  for (let i = 0; i < 8; i++) {
    const z = -17.5 + i * 5;
    const deck = add(0, -0.19, z, 5, 0.38, 5, [0xa17954, 0x9d7451, 0x947051, 0xa37852][i % 4], 'plank', 'floor', {
      visualMat: 'decking',
    });
    add(0, -0.512, z, 5.19, 0.294, 0.51, oak, 'wood', 'trim', trim(deck, { detail: 2 }));
    for (const x of [-2.18, 2.18]) {
      const pin = add(x, -2.01, z, 0.44, 5.54, 0.44, oak, 'wood', 'pillar', { fixed: true, geometry: drum });
      piling(q, pin, x, z);
      const side = Math.sign(x);
      // A tarred rubbing strake is let into the fascia below the boards.
      // Each length breaks with its deck, independently of the pile.
      add(2.493 * side, -0.221, z, 0.145, 0.123, 4.988, 0x593725, 'wood', 'trim', trim(deck));
      if (i > 0 && i < 7 && (x < 0 || i < 4)) mooring(q, pin, [x, 0.51, z], [x, 0.511, z + 5], 0.34, 0.066);
    }
  }
  const apron = add(0, -0.26, -18, 26, 0.55, 5.6, stone, 'stone', 'floor', { fixed: true, visualMat: 'cobble' });
  for (const side of [-1, 1]) {
    add(side * 7.73, -1.048, -15.476, 10.48, 1.91, 0.53, 0x887b63, 'wetstone', 'trim', trim(apron));
    add(side * 7.73, -0.13, -15.44, 10.568, 0.324, 0.7, 0xc6ad86, 'stone', 'trim', trim(apron));
  }
  for (const x of [-11, -8, 7, 11]) {
    const pin = add(x, -2, -18, 0.47, 5, 0.47, oak, 'wood', 'pillar', { geometry: drum, fixed: true });
    piling(q, pin, x, -18, 0.5, 0.47);
  }
  // Crane
  const mast = add(-9, 3.89, -18, 0.64, 7.78, 0.65, wood, 'wood', 'pillar');
  add(-9, 1.18, -18, 1.47, 2.36, 1.47, 0x89562f, 'plank', 'trim', trim(mast));
  craneGear(q, mast);
  wheelHouse(q, mast, apron);
  beam([-9, 6.8, -18], [-9, 7.64, -11], 0.49, oak, 'wood', 'trim', trim(mast));
  beam([-9, 2, -18], [-9, 7, -13], 0.34, wood, 'wood', 'trim', trim(mast));
  add(-9, 7.41, -11, 0.91, 0.35, 0.91, iron, 'metal', 'trim', trim(mast, { geometry: drum, roll: PI / 2 }));
  for (const z of [-14.71, 18.07]) {
    const x = -2.17;
    const p = add(x, 1.7, z, 0.31, 3.41, 0.31, oak, 'wood', 'pillar');
    add(x + 0.25, 3.39, z, 1.08, 0.21, 0.21, wood, 'wood', 'trim', trim(p));
    lantern(q, x + 0.62, 2.95, z, p);
    lampPost(q, p, x, z);
  }
  // Wet steps at the end of the quay give swimmers a way back onto the deck.
  const steps = kit(ctx, { id: 'saltwind/wet-steps', x: pier.x, y: pier.y, z: 208, yaw: 0, stairs: [] });
  stairs(steps, { x: 0, z: 4.9, dz: -1, width: 3.12, height: 2.92, base: -2.92, n: 14, run: 4.9, mat: 'plank' });
  for (const x of [-1.35, 1.35]) {
    steps.add(x, -2.44, 1.43, 0.25, 3.36, 0.26, oak, 'wood', 'pillar', { anchor: true, geometry: drum });
    steps.beam([x, -0.17, 0], [x, -3.06, 4.9], 0.24, oak, 'wood', 'pillar');
  }
  for (let i = 0; i < 5; i++) shipment(q, 7.6 + (i % 3) * 1.14, -17.1, i > 2 ? 1 : 0.02);
  for (let i = 0; i < 3; i++) {
    const z = -1.9 + i * 1.04;
    cooperage(q, barrel(q, -1.43, z), -1.43, z, i);
  }
  spot(q, -5, -18);
  spot(q, 0, 17);
  const ship = {
    id: 'saltwind/cog',
    site: 'saltwind',
    style: 'ship',
    x: 194.5,
    y: 1.71,
    z: 198,
    w: 5.7,
    d: 18,
    yaw: 0,
    loot: [],
    doors: [],
    stairs: [],
  };
  cog(kit(ctx, ship), waterline);
  // The boat's planks sit 1 cm above the pier. Clear both at the joint.
  add(3.73, -0.11, 10, 3, 0.22, 2, wood, 'plank', 'bridge', { visualHeight: 0.26 });
  door(q, 0, -20, 0, PI);
  door(q, 2.5, 10, 0, PI / 2);
  door(kit(ctx, ship), -2.72, 0, 0, -PI / 2);
  return [pier, ship];
}

function slip(q) {
  const { add, beam } = q;
  q.reserve(0, 0, 3.98, 18);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const z = (i - 2) * 3.6;
    const deck = add(0, -0.14, z, 3.53, 0.28, 3.6, 0x926343, 'plank', 'floor', { visualMat: 'decking' });
    add(0, -0.43, z + 1.57, 3.86, 0.32, 0.45, oak, 'wood', 'trim', trim(deck));
    if (i === 1) landingNet(q, deck, -1.889, -0.125, z, false);
    for (const x of [-1.7, 1.7]) {
      add(1.761 * Math.sign(x), -0.169, z, 0.137, 0.096, 3.588, 0x563523, 'wood', 'trim', trim(deck, { name: 'strake-' + i + '-' + x }));
      const post = add(x, -1.8, z + 1.53, 0.37, 4.81, 0.37, oak, 'wood', 'pillar', { anchor: true, geometry: drum });
      piling(q, post, x, z + 1.53, 0.606, 0.37);
    }
  }
  barrel(q, -0.88, 4.11);
  shipment(q, -0.91, 5.28);
  // A short wooden derrick and striped fishing lines above the open water.
  const pole = add(1.43, 2.04, 3.84, 0.27, 4.08, 0.27, wood, 'wood', 'pillar');
  beam([1.43, 3.44, 3.84], [2.68, 3.84, 6.31], 0.22, wood, 'wood', 'trim', trim(pole));
  add(2.61, 2.49, 6.31, 0.06, 2.6, 0.06, oak, 'wood', 'trim', trim(pole));
  sling(q, pole, 2.61, 1.09, 6.31, 0.424);
}

export function portDistrict(ctx, footprints) {
  const q = place(ctx, footprints, 'saltwind/fishmarket', 186, 148);
  ropewalk(ctx);
  for (const [x, z, w, d, yaw] of [
    [165, 141.55, 9, 5.2, -0.35],
    [177.66, 145.23, 22.13, 7.34, -0.269],
    [186.47, 145.21, 11.85, 42.13, 0],
    [177.43, 149.37, 21.54, 7.4, -0.14],
    [181, 147.43, 19.38, 12.61, 0],
    [193.56, 144.33, 8.47, 32.03, 0],
    [185.66, 167.72, 31.34, 6.91, 0],
    [178.1, 133.17, 8.66, 13.3, 0.4],
    [175.2, 135.93, 8.15, 4.23, -0.52],
  ])
    q.pave(x - 186, z - 148, w, d, yaw);
  q.reserve(-16, -17, 7.15, 6.65);
  q.reserve(-25, 2, 6.11, 5.53);
  q.reserve(1, 62.5, 3.3, 5.36);
  slip(place(ctx, footprints, 'saltwind/slip', 175.65, 181.27, 0, 1.69));
  walk(ctx, footprints, 'saltwind/coast-path', [196.38, 168.82], [214.72, 182.34], 3.24);
  walk(ctx, footprints, 'saltwind/beacon-way', [214.72, 182.34], [232.66, 195.8], 2.15);
  // Secondary dockside cover, kept out of the main gate and ship approach.
  for (const [x, z] of [
    [10.5, 1.38],
    [9.4, 1.38],
    [10.5, 0.28],
    [-14.09, 3.27],
    [-13.01, 3.27],
  ]) {
    shipment(q, x, z, q.floor(x, z));
    q.reserve(x, z, 1.18, 1.18);
  }
  shipment(q, 10.08, 1.31, q.floor(10.08, 1.31) + 0.97);
  for (const [x, z] of [
    [-14, 2.21],
    [7.33, 10.82],
    [7.34, 11.85],
  ])
    barrel(q, x, z, q.floor(x, z));
}
