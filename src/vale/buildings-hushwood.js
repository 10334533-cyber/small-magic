import { BufferGeometry, Float32BufferAttribute } from 'three';
import { cap, drum, gold, hoop, iron, oak, orb, PI, stairs, trim, wood } from './buildings-kit.js';
import { place, walk } from './buildings-place.js';
import { cabinRoom } from './buildings-cabin-rooms.js';

// Timber brackets keep the glow below the cross-arm and out over the water.
// One attachment owns the complete fitting, including its baked local light.
function bridgeLamp(q, parent, x, y, z) {
  const { add, beam } = q;
  const sign = -Math.sign(x) * Math.sign(z),
    end = x + sign * 0.98,
    round = z < 0,
    centre = y - 0.568 - (round ? 0.145 : 0);
  const frame = trim(parent);
  add(x, y + 0.184, z, 0.246, 0.53, 0.249, 0x765139, 'wood', 'trim', frame);
  add(x + sign * 0.43, y + 0.21, z, 1.58, 0.174, 0.249, 0xb57840, 'wood', 'trim', frame);
  beam([x, y - 0.42, z], [x + sign * 0.52, y + 0.2, z], 0.126, 0x7c4c2d, 'wood', 'trim', frame);
  add(end, (y + centre) / 2 + 0.23, z, 0.038, y - centre - 0.189, 0.038, iron, 'metal', 'trim', frame);
  // The downstream lights hang in copper hoods. The upstream pair uses
  // a lighter, rounded cage. All four keep their original light centres.
  const shape = round ? { geometry: orb } : {};
  const width = round ? 0.434 : 0.387;
  add(
    end,
    centre,
    z,
    width,
    round ? 0.582 : 0.53,
    width,
    round ? 0xe8a362 : 0xffac45,
    round ? 'paperlamp' : 'lantern',
    'trim',
    trim(parent, { ...shape, light: true }),
  );
  for (const r of [-1, 1]) {
    const flange = round ? (r > 0 ? 0.284 : 0.198) : (r > 0 ? 0.114 : 0.048) + width;
    add(end, centre + 0.268 * r, z, flange, 0.074, Math.min(flange, 0.438), 0x643622, 'metal', 'trim', frame);
    add(end + sign * 0.039 * r, y + 0.214, z, 0.048, 0.188, 0.26, 0x634330, 'metal', 'trim', trim(parent, { detail: 2 }));
    if (!round)
      add(
        end + 0.178 * r,
        centre,
        z + Math.sign(z) * 0.191,
        0.034,
        0.498,
        0.042,
        0x624637,
        'metal',
        'trim',
        trim(parent, { detail: 2 }),
      );
  }
  // A broad front with a shallower hood keeps the walking lane clear.
  const roof = round ? 0.504 : 0.637;
  add(
    end,
    centre + 0.356,
    z,
    roof,
    0.18,
    0.459,
    round ? 0x724435 : 0x97522b,
    round ? 'metal' : 'copper',
    'trim',
    trim(parent, { geometry: cap }),
  );
  add(
    end,
    centre - 0.321,
    z,
    0.129,
    0.116,
    0.129,
    0xc58334,
    'metal',
    'trim',
    trim(parent, { detail: 2, geometry: cap, pitch: PI }),
  );
}

// The A-frame is lashed to the west bank pier on the downstream side.
// A short, long, short set of chimes echoes the shape of the cabin ridges.
function chimes(q, p, x, y, z) {
  const { add, beam } = q;
  const woodFrame = trim(p);
  const cylinder = trim(p, { geometry: drum });
  for (const side of [-1, 1]) {
    const px = x + 0.57 * side;
    add(px, y + 0.74, z, 0.137, 1.54, 0.137, wood, 'wood', 'trim', woodFrame);
    const foot = q.floor(px, z);
    add(px, foot + 0.079, z, 0.321, 0.227, 0.318, 0x534f42, 'limestone', 'trim', trim(p, { geometry: drum, yaw: side * 0.451 }));
    add(px, foot + 0.211, z, 0.166, 0.081, 0.166, 0x603e2d, 'metal', 'trim', woodFrame);
    if (side > 0)
      add(
        px + 0.14,
        foot + 0.253,
        z,
        0.876,
        0.611,
        0.842,
        0x759036,
        'bouquet',
        'trim',
        trim(p, { geometry: turf().bracken, detail: 2, yaw: 0.316 }),
      );
    beam([x + side * 0.77, y + 1.29, z], [x - side * 0.204, y + 2.53, z], 0.18, 0xc58952, 'wood', 'trim', woodFrame);
    beam([px, y + 1.44, z], [x, y + 1.44, z - 0.46], 0.094, oak, 'wood', 'trim', woodFrame);
    for (const offset of [-0.033, 0.033]) {
      add(px, y + 1.42 + offset, z, 0.233, 0.051, 0.233, 0xdfad69, 'wood', 'trim', trim(p, { geometry: drum, detail: 2 }));
    }
  }
  add(
    x,
    y + 2.27,
    z + 0.104,
    0.105,
    0.088,
    0.105,
    0x855330,
    'metal',
    'trim',
    trim(p, { geometry: drum, pitch: PI / 2, detail: 2 }),
  );
  add(x, y + 1.604, z, 1.14, 0.083, 0.083, 0x643624, 'wood', 'trim', woodFrame);
  for (let i = -1; i <= 1; i++) {
    const px = x + 0.23 * i,
      h = [0.637, 0.937, 0.742][i + 1];
    add(px, y + 1.604, z, 0.114, 0.05, 0.114, 0xd99b58, 'wood', 'trim', trim(p, { geometry: drum, roll: PI / 2, detail: 2 }));
    add(px, y + 1.45, z, 0.016, 0.355, 0.016, iron, 'metal', 'trim', woodFrame);
    add(px, y + 1.295 - h / 2, z, 0.126, h, 0.126, gold, 'metal', 'trim', cylinder);
    for (const a of [0.04, h - 0.062]) {
      add(px, y + 1.295 - a, z, 0.139, 0.041, 0.139, 0xb97531, 'metal', 'trim', trim(p, { geometry: drum, detail: 2 }));
    }
  }
  add(x, y + 0.31, z, 0.021, 0.25, 0.021, iron, 'metal', 'trim', woodFrame);
  add(x, y + 0.21, z, 0.105, 0.136, 0.105, gold, 'metal', 'trim', trim(p, { geometry: orb }));
}

function boards(q, parent, x, y, span) {
  for (let j = 0; j < 12; j++) {
    const offset = span * ((j + 0.5) / 12 - 0.5);
    q.add(
      x + offset,
      y - 0.061 + 0.004 * Math.sin(8.272 * j + x),
      0.013 * Math.cos(5.433 * j - x),
      2.764 + 0.074 * Math.sin(j * 4.55 + x),
      0.16,
      span / 12 - 0.011,
      [0x9b6948, 0x855c43, 0xa7744c, 0xac8058][(j + (x > 0 ? 2 : 0)) % 4],
      'wood',
      'trim',
      trim(parent, { yaw: PI / 2, detail: 2 }),
    );
    if (j % 2) continue;
    for (const k of [-1, 1]) {
      q.add(
        x + offset,
        y + 0.023,
        k * 1.045,
        0.052,
        0.025,
        0.052,
        iron,
        'metal',
        'trim',
        trim(parent, { detail: 3, yaw: PI / 4 }),
      );
    }
  }
}

function firewood(q) {
  const { add } = q;
  for (let y = 0; y < 3; y++)
    for (let i = 0; i < 6 - y; i++) {
      const x = (i + 0.5 * y - 2.5) * 0.44,
        h = 0.225 + 0.385 * y;
      const log = add(x, h, 0, 0.44, 1.13, 0.44, 0x69422c, 'log', 'prop', { geometry: drum, pitch: PI / 2 });
      add(
        x,
        h,
        0.568,
        0.37,
        0.057,
        0.37,
        [0xe4a96c, 0xd69c5b, 0xefbb72][(i + y) % 3],
        'wood',
        'trim',
        trim(log, { geometry: drum, pitch: PI / 2 }),
      );
      if (y === 0 && (i === 0 || i === 5)) {
        add(x * 1.234, 0.601, 0.18, 0.145, 1.24, 0.164, 0xc68c56, 'wood', 'trim', trim(log, { roll: x * 0.04 }));
      }
    }
  q.reserve(0, 0, 2.84, 1.34);
}

// The water laps at a different point on each pier. Use the local footing
// as the datum: the old sill is shaded, the cap catches moss and the fronds
// spill away from the walkway. None of these accents can become cover.
function dressPier(q, parent, x, sill, z, deck, arm) {
  const { add } = q;
  const side = Math.sign(z),
    bank = Math.abs(x) > 3,
    facing = side > 0 ? 0 : PI;
  const { bracken, fringe } = turf();
  const cut = trim(parent, { detail: 2 });
  const wet = bank ? 0x634e3a : 0x4e4835;
  add(x, sill + 1.043, z, 0.306, 0.365, 0.306, wet, 'wood', 'trim', cut);
  // Aged cheeks, iron straps and ochre hemp bind the scarf joints.
  add(x, deck - 0.47, z, 0.34, 0.355, 0.34, 0x483836, 'wood', 'trim', cut);
  for (const k of [0, 1]) {
    add(x, arm - 0.093 - 0.046 * k, z, 0.315, 0.031, 0.315, k ? 0x93613b : 0xc28e55, 'wood', 'trim', cut);
  }
  const green = bank ? 0x778d37 : 0x506f38;
  const inset = Math.sign(x) * side;
  add(
    x + inset * 0.064,
    sill + 0.889,
    z + side * 0.054,
    0.691,
    bank ? 0.248 : 0.204,
    0.684,
    green,
    'grass',
    'trim',
    trim(parent, { geometry: orb, detail: 2 }),
  );
  add(
    x,
    sill + 0.844,
    z + side * 0.258,
    0.614,
    0.446,
    0.317,
    green,
    'baked',
    'trim',
    trim(parent, { geometry: fringe, detail: 2, yaw: facing }),
  );
  add(
    x + inset * 0.212,
    sill + 1.063,
    z + side * 0.176,
    1.061,
    0.782,
    1.034,
    green,
    'bouquet',
    'trim',
    trim(parent, { geometry: bracken, detail: 2, yaw: facing + x * 0.318 }),
  );
  if (bank) {
    add(
      x - inset * 0.21,
      sill + 0.543,
      z + side * 0.304,
      1.232,
      0.862,
      1.264,
      green,
      'bouquet',
      'trim',
      trim(parent, { geometry: bracken, detail: 2, yaw: facing - x * 0.399 }),
    );
  }
  // The bedstones stay within the bank and around the existing foot.
  // Bias them away from the stair line so the stream remains navigable.
  if (bank) {
    const foot = x + inset * 0.126;
    add(
      foot,
      sill + 0.427,
      z + side * 0.184,
      0.937,
      0.601,
      0.846,
      side > 0 ? 0x706954 : 0x786951,
      'limestone',
      'trim',
      trim(parent, { geometry: orb, roll: 0.187 * inset, yaw: x }),
    );
    add(
      foot,
      sill + 0.579,
      z + side * 0.201,
      0.852,
      0.324,
      0.738,
      0x627831,
      'grass',
      'trim',
      trim(parent, { geometry: orb, detail: 2, roll: inset * 0.146 }),
    );
    add(
      x - inset * 0.145,
      sill + 0.576,
      z + side * 0.426,
      0.678,
      0.636,
      0.493,
      0x7f923a,
      'baked',
      'trim',
      trim(parent, { geometry: fringe, yaw: facing + x * 0.029, detail: 2 }),
    );
  }
  // Little outcrops of the bank growth creep over the beam ends.
  if (side * Math.sign(x) > 0) {
    const dx = bank ? -0.148 : 0.047,
      width = bank ? 0.859 : 0.664;
    add(
      x + dx,
      deck - 0.138,
      z + side * 0.223,
      width,
      bank ? 0.538 : 0.723,
      0.412,
      0x678635,
      'baked',
      'trim',
      trim(parent, { geometry: fringe, detail: 2, yaw: facing, roll: bank ? 0.13 : -0.12 }),
    );
    add(
      x + dx * 0.52,
      deck + 0.044,
      z + side * 0.153,
      width,
      0.27,
      0.407,
      0x748a2f,
      'bouquet',
      'trim',
      trim(parent, { geometry: bracken, detail: 2, yaw: facing + x * 0.2 }),
    );
  }
}

// Recessed ends, dark shoulders and lichen follow the deck or the handrail
// independently. No projecting piece crosses the walking surface.
function spanTimbers(q, deck, rail, x, side, top, span) {
  const { add } = q;
  const yaw = side > 0 ? 0 : PI;
  const { fringe, bracken } = turf();
  const near = trim(deck, { detail: 2 });
  const outside = side * 1.35;
  add(x, top - 0.209, side * 1.327, span - 0.038, 0.135, 0.091, 0x624029, 'wood', 'trim', trim(deck));
  add(x, top - 0.413, side * 1.317, span - 0.047, 0.066, 0.086, 0x46362a, 'wood', 'trim', near);
  // A housed joint, a wood peg and a little reflected light along the cap.
  add(x, top - 0.299, outside, 0.294, 0.208, 0.225, 0x805537, 'wood', 'trim', near);
  add(x, top - 0.298, side * 1.469, 0.097, 0.083, 0.069, 0x513420, 'wood', 'trim', near);
  add(
    x,
    top + 0.977,
    side * 1.259,
    span - 0.075,
    0.036,
    0.057,
    0x956039,
    'wood',
    'trim',
    trim(rail, { detail: 2, roll: 0.004 * (x > 0 ? side : -side) }),
  );
  // Growth is heaviest at the shaded end grain, near the bank.
  const offset = x === 0 ? -0.61 * side : Math.sign(x) * 1.34;
  const width = x === 0 ? 0.887 : 1.126;
  add(
    x + offset,
    top - 0.236,
    outside,
    width,
    0.536,
    0.444,
    0x778937,
    'baked',
    'trim',
    trim(deck, { geometry: fringe, yaw, roll: 0.104 * Math.sign(offset), detail: x === 0 ? 2 : 1 }),
  );
  add(
    x + offset * 0.811,
    top - 0.06,
    outside,
    0.677,
    0.441,
    0.629,
    0x73903b,
    'bouquet',
    'trim',
    trim(deck, { geometry: bracken, yaw: yaw + 0.31 * x, detail: 2, pitch: 0.463 }),
  );
}

export function forestWalk(ctx, footprints) {
  const q = place(ctx, footprints, 'hushwood/footwalk', -19.64, -182.17, 0.34);
  const { add, floor, beam } = q;
  const span = 3.72,
    top = 3.21;
  for (let i = -1; i <= 1; i++) {
    const x = i * span;
    const deck = add(x, top - 0.16, 0, span, 0.32, 2.68, 0x8a5e46, 'plank', 'floor');
    if (!ctx.headless) boards(q, deck, x, top, span);
    for (const side of [-1, 1]) {
      add(x, top - 0.38, 1.14 * side, span, 0.31, 0.33, 0x503c35, 'wood', 'trim', trim(deck));
      const rail = add(x, top + 0.94, 1.17 * side, span, 0.14, 0.2, 0xc59561, 'wood');
      add(x, top + 0.47, side * 1.17, span, 0.089, 0.107, 0x765237, 'wood', 'trim', trim(deck, { roll: 0.019 * (i || -side) }));
      add(x, top + 0.43, side * 1.23, 0.173, 1.33, 0.184, 0x835738, 'wood', 'trim', trim(deck));
      if (!ctx.headless) spanTimbers(q, deck, rail, x, side, top, span);
      add(
        x,
        top + 0.946,
        side * 1.299,
        0.097,
        0.074,
        0.097,
        iron,
        'metal',
        'trim',
        trim(rail, { geometry: drum, pitch: PI / 2, detail: 2 }),
      );
    }
  }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const x = i * span;
    for (const sign of [-1, 1]) {
      const z = sign * 1.16;
      const y = floor(x, z) - 0.28,
        h = top + (i === 1.5 || i === -1.5 ? 2.21 : 1.11);
      const bank = Math.abs(i) > 1;
      const timber = bank ? 0x745544 : 0x5b493b;
      const p = add(x, (h + y) * 0.5, z, 0.29, h - y, 0.29, timber, 'wood', 'pillar');
      add(x, y + 0.49, z, 0.527, 0.87, 0.527, bank ? 0x776d59 : 0x646154, 'wetstone', 'trim', trim(p, { yaw: 0.08 * sign }));
      if (!ctx.headless) dressPier(q, p, x, y, z, top, h);
      add(x, h, z, 0.39, 0.13, 0.39, wood, 'wood', 'trim', trim(p));
      if (!ctx.headless && h > top + 2) bridgeLamp(q, p, x, h, z);
      if (!ctx.headless && i === -1.5 && sign === 1) chimes(q, p, x, y + 0.243, z + 0.476);
      add(x, top - 0.31, z + sign * 0.039, 0.33, 0.141, 0.335, 0x4b3d36, 'metal', 'trim', trim(p, { detail: 2 }));
      for (const k of [-1, 1])
        add(
          x,
          top + 0.94,
          z + k * 0.158,
          0.091,
          0.048,
          0.091,
          iron,
          'metal',
          'trim',
          trim(p, { geometry: drum, pitch: PI / 2, detail: 2 }),
        );
      for (const side of [-1, 1]) beam([x, 1.89, z], [x + side * 1.02, top - 0.36, z], 0.21, 0x76543e, 'wood', 'trim', trim(p));
    }
  }
  const start = 10.99,
    run = start - 1.5 * span;
  for (const sign of [-1, 1]) {
    const base = floor(start * sign, 0);
    stairs(q, { x: sign * start, z: 0, dx: -sign, dz: 0, width: 2.67, base, height: top - base, n: 16, run });
    for (const s of [-1, 1]) {
      const z = s * 1.18,
        x = sign * 1.5 * span;
      const brace = beam([sign * start, base - 0.12, z], [x, top - 0.19, z], 0.22, oak, 'wood', 'pillar');
      beam([sign * start, base + 1.01, z], [x, top + 1.01, z], 0.14, 0xc59a68, 'wood', 'trim', trim(brace));
      beam([sign * start, base + 0.53, z], [x, top + 0.53, z], 0.078, 0x946546, 'wood', 'trim', trim(brace));
      for (let i = 0; i < 4; i++) {
        const u = i / 4;
        add(
          sign * (start - u * run),
          base + u * (top - base) + 1.009,
          z + s * 0.091,
          0.092,
          0.08,
          0.092,
          iron,
          'metal',
          'trim',
          trim(brace, { geometry: drum, pitch: PI / 2, detail: 2 }),
        );
        add(sign * (start - u * run), base + u * (top - base) + 0.46, z, 0.16, 1.17, 0.17, oak, 'wood', 'trim', trim(brace));
      }
    }
  }
  q.reserve(0, 0, start * 2 + 0.3, 3.28);
  q.pave(-start, 0, 5.11, 3.66);
  q.pave(start, 0, 6.84, 3.62, 0.19);
  firewood(place(ctx, footprints, 'hushwood/split-logs', -30, -182.69, 0.17));
  firewood(place(ctx, footprints, 'hushwood/log-store', -11.09, -190.33, 0.31));
  walk(ctx, footprints, 'hushwood/lumber-trail', [-26.84, -183.83], [-22.21, -174.11], 2.21);
  walk(ctx, footprints, 'hushwood/north-trail', [-6.42, -192.03], [-8.94, -179.32], 2.37);
  walk(ctx, footprints, 'hushwood/south-trail', [-18.16, -163.82], [-10.58, -178.06], 2.56);
}

// The roof meadows and spring ferns share a seeded set of meshes. Each
// cluster originates on the slab or stone to which it is attached,
// so a roof can still fall away one quarter at a time.
// Keep the same planted shape and colour variation at a distance. Each
// quality level indexes a subset of the original fronds. The position, UV
// and normal arrays are shared, and changing quality never reseeds the bed.
function thinFoliage(full, reduced, middle) {
  function select(pick) {
    const g = new BufferGeometry(),
      ids = [];
    for (const [key, attr] of Object.entries(full.attributes)) g.setAttribute(key, attr);
    for (let vertex = 0; vertex < full.attributes.position.count; vertex += 3) {
      const selected = pick(vertex / 3);
      if (Array.isArray(selected)) {
        for (const corner of selected) ids.push(vertex + corner);
      } else if (selected) ids.push(vertex, vertex + 1, vertex + 2);
    }
    g.setIndex(ids);
    return g;
  }
  full.qualityVariants = { low: select(reduced), medium: select(middle) };
}

let meadow;
function turf() {
  if (meadow) return meadow;
  let seed = 370;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function make(populate, flowers = false) {
    const positions = [],
      normals = [],
      pigment = [];
    const point = (x, y, z, part = 0, tint = 0.6) => {
      positions.push(x, y, z);
      if (flowers) pigment.push(part, tint);
      // Bias towards the sky, keeping individual stems legible from either bank.
      normals.push(x * 0.46, 1, z * 0.46);
    };
    populate(point);
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    if (flowers) g.setAttribute('uv', new Float32BufferAttribute(pigment, 2));
    return g;
  }
  const blades = (point) => {
    // Small fans split into yellow-lit tips and darker, lower leaves. Their
    // irregular heights carry the silhouette instead of a flat strip of turf.
    for (let j = 0; j < 10; j++) {
      const cx = ((j % 3) - 1) * 0.31 + (rand() - 0.5) * 0.146;
      const cz = (Math.floor(j / 3) - 1) * 0.3 + (rand() - 0.5) * 0.162;
      const root = j === 9 ? 0.073 : cx,
        depth = j === 9 ? -0.19 : cz;
      const rise = 0.66 + rand() * 0.329;
      for (let i = 0; i < 8; i++) {
        const a = rand() * PI * 2,
          dx = Math.cos(a),
          dz = Math.sin(a),
          k = 0.02 + rand() * 0.055;
        const x = root + dx * k,
          z = depth + dz * k,
          half = 0.019 + rand() * 0.018;
        const reach = rand(),
          h = rise * (1 - 0.45 * reach),
          lean = 0.035 + reach * 0.057;
        const tint = 0.24 + 0.94 * h;
        point(x + half * dz, -0.5, z - half * dx, 0, tint);
        point(x - half * dz, -0.5, z + half * dx, 0, tint);
        point(x + dx * lean, h - 0.5, z + dz * lean, 0, tint);
      }
    }
  };
  const fringe = make((point) => {
    // Curve across the eave with roots hidden below the meadow surface.
    for (let i = 0; i < 36; i++) {
      const x = (i + 0.89 * rand()) / 36 - 0.5,
        lean = rand() * 0.207 - 0.1035,
        bend = rand() * 0.191;
      const tip = 0.026 - 0.395 * rand() + 0.156 * Math.cos(13.27 * x),
        half = 0.021 + 0.021 * rand(),
        root = 0.31 + 0.15 * rand();
      if (i % 3 === 1) continue;
      const a = [x - half, root, -0.29],
        b = [x + half, root, -0.29];
      const c = [x + lean - half * 0.63, root - 0.11, 0.09 + bend],
        d = [x + lean + half * 0.63, root - 0.11, 0.09 + bend];
      // Root, folded blade and bright dry tip. The 'baked' surface reads
      // the tint and straw fraction from the two texture channels.
      const shade = 0.641 + 0.267 * Math.sin(i * 4.73);
      point(...a, 0.384, 0);
      point(...c, shade, 0.012);
      point(...b, 0.395, 0);
      point(...c, shade, 0.012);
      point(...d, shade * 1.1, 0.014);
      point(...b, 0.395, 0);
      point(...c, shade, 0.012);
      point(x + 1.73 * lean, tip, 0.172 + bend, shade * 0.898, 0.023);
      point(...d, shade * 1.1, 0.014);
    }
    // A rolled cushion of shaded roots links the blades into a single
    // irregular seam. Low connects the two outside edges with a single fold.
    let prev;
    for (let i = 0; i <= 9; i++) {
      const x = i / 9 - 0.5;
      const taper = Math.abs(2 * x) ** 4;
      const crest = 0.073 * Math.sin(i * 2.65) + 0.043 * Math.cos(i * 6.71);
      const next = [
        [x, 0.423 + crest * 0.37, -0.348, 0.529, 0],
        [x, 0.307 + crest - 0.112 * taper, 0.19 + crest - 0.08 * taper, 0.815 + crest, 0.013],
        [x, 0.073 + crest + 0.114 * taper, 0.143 + crest - 0.062 * taper, 0.368 + crest, 0.004],
      ];
      if (prev)
        for (let row = 0; row < 2; row++) {
          point(...prev[row]);
          point(...prev[row + 1]);
          point(...next[row]);
          point(...prev[row + 1]);
          point(...next[row + 1]);
          point(...next[row]);
        }
      prev = next;
    }
  }, true);
  const grass = make((point) => {
    blades(point);
    for (let i = 0; i < 8; i++) {
      const x = rand() * 0.9 - 0.45,
        z = rand() * 0.9 - 0.45;
      const y = 0.212 + rand() * 0.218,
        size = 0.028 + rand() * 0.019;
      // Share the florist material's pigment channels. Green stems, individually
      // shaded petals and pollen all occupy a single instance.
      const shade = 0.4 + 0.6 * rand();
      const rim = (angle, r) =>
        point(x + Math.cos(angle) * r, y + Math.cos(angle) * 0.041 + 0.035, z + Math.sin(angle) * r, 1, shade);
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * PI) / 5;
        point(x, y, z, 1, shade);
        rim(a + 1.09, size);
        rim(a, size);
      }
      point(x - 0.009, y + 0.02, z - 0.006, 2);
      point(x, y + 0.023, z + 0.01, 2);
      point(x + 0.009, y + 0.02, z - 0.006, 2);
      point(x - 0.005, -0.49, z);
      point(x + 0.005, -0.49, z);
      point(x, y, z);
    }
  }, true);
  const bracken = make((point) => {
    // Ferns unroll over the stone. A central spine and paired, folded
    // leaflets share the same pigment channels as the wildflower crowns.
    for (let i = 0; i < 6; i++) {
      const angle = i * 2.4,
        reach = 0.249 + rand() * 0.185,
        rise = 0.69 + rand() * 0.26;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const at = (t, w = 0, dy = 0) => {
        const advance = reach * t * t;
        return [c * advance - s * w, -0.48 + rise * t * (1.72 - 0.89 * t) + dy, s * advance + c * w];
      };
      for (let j = 0; j < 5; j++) {
        const t = j / 5,
          u = t + 0.2,
          tint = 0.25 + 0.82 * t;
        const w = 0.021 * (1 - t);
        const p = (t, w = 0, dy = 0, v = tint) => point(...at(t, w, dy), 0, v);
        p(t, w);
        p(u, w * 0.55);
        p(t, -w);
        p(t, -w);
        p(u, w * 0.55);
        p(u, -w * 0.55);
        if (!j) continue;
        for (const sign of [-1, 1]) {
          const wing = sign * (0.082 + 0.037 * Math.cos(t * PI));
          const a = at(t + 0.17, wing, -0.04),
            b = at(t + 0.046, wing * 0.64, 0.024);
          const edge = (k) => point(...k, 0, tint + 0.21);
          if (sign === 1) {
            p(t);
            edge(a);
            p(u);
            p(t);
            edge(b);
            edge(a);
          } else {
            p(t);
            p(u);
            edge(a);
            p(t);
            edge(a);
            edge(b);
          }
        }
      }
    }
  }, true);
  // 24 folded blades above the seam, 80 leaves and eight complete blooms,
  // and six fern fronds. Drop entire groups, never single petals or stems.
  const blade = (i) => Math.floor(i / 3);
  const flower = (i) => Math.floor((i - 80) / 7);
  // The rolled seam contains two quads per segment. Join the two top
  // corners of the first to the bottom corners of the second so the moss
  // reads from below the bridge as well as on the roof.
  const topLeft = 0,
    topRight = 2,
    bottomLeft = 7,
    bottomRight = 10;
  const fold = [topLeft, bottomLeft, topRight, bottomLeft, bottomRight, topRight];
  const bladesEnd = 24 * 3;
  thinFoliage(
    fringe,
    (i) => (i < bladesEnd ? blade(i) % 3 === 0 : (i - bladesEnd) % 4 === 0 && fold),
    (i) => i >= bladesEnd || blade(i) % 3 !== 1,
  );
  thinFoliage(
    grass,
    (i) => (i < 80 ? i % 8 < 3 : flower(i) % 3 === 0),
    (i) => (i < 80 ? i % 8 < 5 : flower(i) % 4 !== 1),
  );
  thinFoliage(
    bracken,
    (i) => Math.floor(i / 26) % 2 === 0,
    (i) => Math.floor(i / 26) % 3 !== 1,
  );
  meadow = { grass, fringe, bracken };
  return meadow;
}

function sod(kit, parent, side, end) {
  const { peak, slength, roofDepth, angle, thickness, run, slope } = kit.roof;
  const { grass, fringe } = turf();
  const ds = slength / 3,
    dz = roofDepth / 6;
  const s = Math.sin(angle),
    c = Math.cos(angle);
  const green = [0x5b8526, 0x87af3a, 0x6e9c2c, 0x7da737, 0x71912a];
  const petals = [0xffeb9b, 0xc8a5ff, 0xfff2d1, 0xfdd776, 0x8a9dec];
  const roll = -side * angle;
  const row = (distance, z, w, h, color, detail, flip) => {
    const n = thickness / 2 + h / 2 - 0.05;
    kit.trim(parent, side * (distance * c + n * s), peak - distance * s + n * c, z, w, h, dz, color, 'bouquet', {
      geometry: grass,
      yaw: flip ? PI : 0,
      roll: flip ? -roll : roll,
      detail,
    });
  };
  for (let j = 0; j < 3; j++) {
    const z = end * (j + 0.5) * dz;
    for (let i = 0; i < 3; i++) {
      const index = kit.variant + j * 5 + i * 3 + side + end + 2;
      const a = (i + 0.5) * ds,
        size = 0.437 + (index % 5) * 0.056;
      // Keep a flowering silhouette even on low. The reverse pass follows
      // the same pitch and doubles the density only near a high-tier camera.
      const flip = index % 2 === 0;
      row(a, z, ds, size, petals[(index + 2 * j) % 5], i === 1 ? 2 : 1, flip);
      if (i === 2 || j === 2) row(a + 0.092, z + end * 0.056, ds * 0.92, size * 0.91, petals[(index + 2 * j + 2) % 5], 3, !flip);
    }
    const eave = peak - run * slope;
    kit.trim(parent, side * (run + 0.118), eave - 0.046, z, dz, 0.731 + 0.138 * Math.cos(j * 4.3), 0.562, green[2 + j], 'baked', {
      geometry: fringe,
      yaw: (side * PI) / 2,
    });
    // Fringe over the barge boards. Leave the crossed ridge carvings visible.
    const a = (j + 0.56) * ds;
    kit.trim(
      parent,
      side * a * c,
      peak - a * s - 0.024,
      end * (roofDepth / 2 + 0.091),
      ds,
      0.628 + 0.091 * Math.sin(j * 2.42 + end),
      0.482,
      green[3 - j],
      'baked',
      { geometry: fringe, roll: end * roll, yaw: end > 0 ? 0 : PI, detail: j === 2 && end > 0 ? 1 : 2 },
    );
  }
}

// Hand-hewn crossed verges above the doorway, pierced with a diamond mark.
function finial(kit, parent, side, end) {
  const { peak, angle, roofDepth } = kit.roof,
    roll = -side * angle;
  const z = end * (roofDepth / 2 + 0.146 + side * 0.041);
  const towardPeak = -side * Math.cos(angle),
    rise = Math.sin(angle);
  const board = (t, y, h, w, d, depth, color, offset = 0) =>
    kit.trim(
      parent,
      towardPeak * t + side * rise * y,
      peak - 0.065 + t * rise + y * Math.cos(angle),
      z + end * d,
      w,
      h,
      depth,
      color,
      'wood',
      { roll: roll + offset },
    );
  board(0.1, 0, 0.32, 1.59, 0, 0.19, side === 1 ? 0xce905a : 0xb87847);
  // A much shallower cut in the face lets the warm end grain show through.
  for (const sign of [-1, 1]) {
    board(0.556 + 0.058 * sign, 0.047, 0.026, 0.15, 0.101, 0.018, 0x6f4127, sign * side * 0.69);
    board(0.556 + 0.058 * sign, -0.047, 0.026, 0.15, 0.101, 0.018, 0x6f4127, -sign * side * 0.69);
  }
  if (side === 1)
    kit.trim(parent, 0, peak - 0.065, z + end * 0.119, 0.13, 0.112, 0.13, 0x683c24, 'wood', {
      pitch: PI / 2,
      geometry: drum,
    });
}

// Open leaves fold against the front jambs. The entire 2.4 m passage and
// both firing lanes stay clear, including when a jamb has been blasted away.
function openLeaf(kit, side) {
  const parent = kit.id + (side < 0 ? '/ground-front-w-inner' : '/ground-front-e-inner');
  const yaw = -side * 0.36,
    x = side * 1.516,
    z = kit.halfD + 0.201;
  const fitting = (y, offset, w, h, d, color, mat, opts = {}) =>
    kit.trim(parent, x + offset * Math.sin(yaw), y, z + offset * Math.cos(yaw), w, h, d, color, mat, { yaw, ...opts });
  fitting(1.29, 0, 0.536, 2.464, 0.142, kit.variant % 2 ? 0xbf804b : 0xb37441, 'plank');
  for (const y of [0.38, 2.24]) fitting(y, 0.082, 0.56, 0.109, 0.063, 0x683727, 'wood', { detail: 2 });
  fitting(1.36, 0.103, 0.116, 0.23, 0.089, 0x523521, 'metal', { detail: 2 });
  fitting(1.398, 0.152, 0.11, 0.095, 0.11, 0xc58238, 'metal', { geometry: drum, pitch: PI / 2, detail: 2 });
  fitting(1.267, 0.168, 0.248, 0.287, 0.053, 0x5d3e29, 'metal', { geometry: hoop, detail: 2 });
}

// A pair of clay pots under the window that faces the spring. Its actual
// timber panel owns everything here, including plants in the damp sill.
function springWindow(kit) {
  const { trim, halfW, d, wall } = kit;
  const owner = kit.id + '/side-0-1-1',
    center = (d - 2 * wall + 1.86) / 4;
  const { bracken, fringe, grass } = turf();
  const detail = { detail: 2 };
  const piece = (u, y, dz, w, h, depth, color, mat, opts = detail) =>
    trim(owner, halfW + u, y, center + dz, w, h, depth, color, mat, opts);
  // Water-darkened stone and moss wrap only the wall bordering the pond.
  piece(0.034, 0, 0, 0.189, 0.311, 3.737, 0x81826a, 'wetstone');
  for (const [along, scale] of [
    [-1.38, 0.86],
    [0.44, 0.51],
    [1.34, 0.96],
  ]) {
    piece(0.099, 0.012, along, 0.358 * scale, 0.277, 0.76 * scale, 0x638334, 'grass', { geometry: orb, detail: 2 });
    piece(0.155, 0.087 + 0.213 * scale, along, 0.85 * scale, 0.55 * scale, 0.83 * scale, 0x839831, 'bouquet', {
      geometry: bracken,
      detail: 2,
      yaw: along * 1.3,
    });
  }
  piece(0.247, 0.948, 0, 0.398, 0.13, 1.535, 0xad7644, 'wood');
  for (const side of [-1, 1]) {
    const z = side * 0.487;
    piece(0.193, 0.744, z, 0.102, 0.415, 0.099, 0x6f4835, 'wood', { detail: 2, roll: -0.81 });
    const clay = side < 0 ? 0xa55235 : 0xb06341;
    const pot = { geometry: drum, detail: 2 };
    piece(0.288, 1.134, z, 0.255, 0.247, 0.255, clay, 'clay', pot);
    piece(0.288, 1.233, z, 0.294, 0.054, 0.294, clay, 'clay', pot);
    const fern = side < 0;
    // A fern grows from one crown. All ten herb clusters must fit the rim.
    const spread = fern ? 0.57 : 0.208;
    piece(0.291, 1.409, z, spread, 0.423, spread, fern ? 0x708832 : 0xffebba, 'bouquet', {
      detail: 2,
      geometry: fern ? bracken : grass,
      yaw: 1.41,
      pitch: fern ? 0.29 : 0,
    });
  }
  piece(0.264, 0.013, 1.324, 0.56, 0.242, 0.363, 0x6f9232, 'baked', { geometry: fringe, detail: 2, yaw: PI / 2 });
}

export function decorateHouse(kit) {
  if (!kit.id.startsWith('hushwood/')) return;
  cabinRoom(kit, turf);
  if (kit.id === 'hushwood/west') springWindow(kit);
  for (const side of [-1, 1]) {
    openLeaf(kit, side);
    for (const end of [-1, 1]) {
      const parent = kit.id + (end > 0 ? '/roof-' : '/roof-back-') + side;
      sod(kit, parent, side, end);
      finial(kit, parent, side, end);
    }
  }
}
