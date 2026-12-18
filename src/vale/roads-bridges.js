import { BROOK, CROSSINGS, FORDS, RIVER } from './layout.js';
import { drum } from './buildings-kit.js';
import { waterAt } from './terrain.js';
import { CAPS, CEDAR, IRON, OAK, PI, SIDES, STONES, lerp } from './roads-kit.js';
import { capstones, coping, facing } from './roads-stone.js';

// The width is the clear distance between rails. Approach heights are sampled
// after the building pads have been cut, including at Saltwind's customs gate.
const SPANS = {
  market: { half: 16, width: 5.5, rise: 1.72, arches: 2, bays: 12 },
  inn: { half: 8, width: 3.2, rise: 1.16, arches: 1, bays: 8 },
  harbour: { half: 19.5, width: 4.6, rise: 1.64, arches: 3, bays: 12 },
  sawmill: { half: 16, width: 4.1, rise: 0.53, bays: 8 },
  copper: { half: 14, width: 3.7, rise: 0.39, bays: 8 },
  south: { half: 14, width: 3.55, rise: 0.38, bays: 8 },
  moss: { half: 13, width: 3.2, rise: 0.32, bays: 8 },
};

const PAVING = ['#a19582', '#a69982', '#a1988b', '#a7967d', '#a39381'];
const LIMESTONE = ['#a18e79', '#968570', '#a69881', '#b2a18b', '#988d7f'];
const DRESSED = ['#b8a488', '#d8c7a5', '#bca885', '#cfb999', '#aa967a', '#e5cdaa'];
const WEATHERED = ['#677062', '#8d816a', '#9f8a67'];
const TIMBER = {
  copper: { post: CEDAR, rail: '#78452f', planks: ['#a46b48', '#975e42', '#a86d4b', '#b0764c'] },
  sawmill: { post: OAK, rail: '#905c39', planks: ['#b38054', '#be8d5c', '#b88b5f', '#ba8354'] },
  moss: { post: '#645041', rail: '#5d755f', planks: ['#99795f', '#9f7e5f', '#92785d', '#a07d61'] },
  south: { post: OAK, rail: '#a07144', planks: ['#b28359', '#ab7650', '#bc875b', '#be8e60'] },
};

// Follow the centreline to the same shallow stretch sculpted by terrain.js.
// Perpendicular shortcuts can land a steering hint on the far side of a bend.
function downstream({ id, x, z, dx, dz, brook }) {
  // The two towns have masonry along the river. Approach the quay steps
  // and harbour gate head-on, in the shallow part of each bend.
  if (id === 'market') return { x: 6.95, z: 5.98, dx: 1, dz: 0 };
  if (id === 'harbour') return { x: 146.05, z: 143.45, dx: 1, dz: 0 };
  const line = brook ? BROOK : RIVER;
  let start = 0,
    along = 0,
    nearest = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1],
      [bx, bz] = line[i];
    const vx = bx - ax,
      vz = bz - az,
      l = Math.hypot(vx, vz);
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (l * l)));
    const d = (ax + t * vx - x) ** 2 + (az + t * vz - z) ** 2;
    if (d < nearest) {
      nearest = d;
      start = along + t * l;
    }
    along += l;
  }
  let left = start + 11;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1],
      [bx, bz] = line[i],
      l = Math.hypot(bx - ax, bz - az);
    if (left <= l) return { x: lerp(ax, bx, left / l), z: lerp(az, bz, left / l), dx, dz };
    left -= l;
  }
  return null;
}

export function crossings(kit) {
  const bridges = CROSSINGS.map((c) => {
    const { id, x, z, dx, dz } = c;
    const span = SPANS[id],
      { half, width, rise, arches, bays } = span;
    const f = kit.fixture('bridge/' + id, x, z, dx, dz);
    const lip = width / 2 - 0.3;
    const ends = SIDES.map((s) => 0.12 + Math.min(...[-lip, 0, lip].map((v) => f.level(s * half, v))));
    const top = (u) => lerp(ends[0], ends[1], 0.5 + u / (2 * half)) + rise * (1 - (u / half) ** 2);
    const water = waterAt(x, z),
      rim = width * 0.5 + (arches ? 0.21 : 0.14);
    f.reserve(0, 0, 2 * half + 0.7, width + 1.4);
    f.clearGrass(0, 0, 2 * half, 2 * rim + 0.4);
    const roadbed = [];
    for (let i = 0; i < bays; i++) {
      const a = half * ((2 * i) / bays - 1),
        b = half * ((2 * (i + 1)) / bays - 1);
      const p = f.beam(
        'deck-' + i,
        'bridge',
        a,
        top(a),
        b,
        top(b),
        0,
        arches ? 0.33 : 0.24,
        2 * rim + (arches ? 0.44 : 0.32),
        arches ? PAVING[(i + 3) % 5] : TIMBER[id].planks[i % 4],
        arches ? 'cobble' : 'plank',
        { visualMat: arches ? 'bridgeSetts' : 'bridgePlanks' },
        true
      );
      roadbed.push({ a, b, p });
    }
    const spec = { ...span, id, water, rim, top, roadbed };
    if (arches) masonry(kit, f, spec);
    else timber(kit, f, spec);
    return { ...c, length: half * 2, width, deckY: top(0), deckIds: roadbed.map(({ p }) => p), ford: downstream(c) };
  });
  steppingStones(kit);
  return bridges;
}

function masonry(kit, f, { id, half, width, rim, arches, top, water, roadbed }) {
  const small = id === 'inn';
  for (const s of SIDES) {
    const end = s < 0 ? roadbed[0] : roadbed[roadbed.length - 1];
    threshold(f, end.p, s * half, top(s * half), 2 * rim + 0.42);
  }
  const pierToPier = ((half - (small ? 1.35 : 2.4)) * 2) / arches;
  const body = width + 0.74;
  const ashlar = id === 'harbour' ? ['#887f74', '#998f80', '#a09583', '#928879', '#978a7e'] : LIMESTONE;
  let prev;
  for (let i = 0; i <= arches; i++) {
    const end = i === 0 || i === arches;
    const u = pierToPier * (i - arches * 0.5);
    const w = end ? (small ? 2.66 : 4.68) : 1.46;
    const a = u - w * 0.5,
      b = u + w * 0.5;
    const foot = Math.min(water - 0.5, f.level(u) - 0.75),
      head = Math.min(top(a), top(b)) - 0.21;
    const p = f.box('pier-' + i, 'pillar', u, (foot + head) / 2, 0, w, head - foot, body, ashlar[(i + 3) % 5], 'stone', {
      anchor: true,
    });
    if (end)
      f.beam(
        'haunch-' + i,
        'bridge',
        a,
        top(a) - 0.26,
        b,
        top(b) - 0.26,
        0,
        Math.abs(top(b) - top(a)) + 0.11,
        body - 0.06,
        ashlar[(i + 3) % 5],
        'stone',
        { parent: p },
        true
      );
    // Chamfered cutwaters divert the current. Their top cap and shifted
    // foundation blocks vanish with the pier when it breaks.
    for (const s of SIDES) {
      const v = rim * s;
      if (!end) {
        const { x, z } = f.point(u, 0, v);
        kit.pilings.push({ x, z, r: w / 2, id: p });
        f.trim(p, u, (head + foot) / 2 - 0.21, v, 1.15, head - foot - 0.44, 1.15, ashlar[2], 'stone', { yaw: PI / 4 });
        f.trim(p, u, head - 0.4, v, 1.22, 0.22, 1.22, CAPS[1], 'stone', { yaw: PI / 4 });
        // A wet base, a discoloured high-water line and small clumps of
        // moss on the cutwater lip. These go with the pier if it fails.
        f.trim(p, u, water - 0.07, v, 1.22, 0.72, 1.22, '#625e54', 'stone', { yaw: PI / 4 });
        f.trim(p, u, water + 0.277, v, 1.25, 0.095, 1.25, '#75725d', 'stone', { yaw: PI / 4 });
        for (const k of [-1, 0, 1]) {
          const t = 0.33 * k + 0.05 * s;
          const z = v + s * (0.75 - Math.abs(t));
          const green = k === 0 ? '#687532' : '#758343';
          f.trim(p, u + t, water + 0.302 + 0.015 * k, z, 0.414, 0.11, 0.232, green, 'grass', {
            geometry: drum,
            yaw: (k * s * PI) / 4,
          });
          if (k === s)
            f.trim(p, u + t + 0.042, water + 0.215, z, 0.17, 0.2, 0.083, '#596735', 'grass', { yaw: (k * s * PI) / 4 });
        }
      }
      f.trim(p, u, water + 0.01, s * (body * 0.5), w + 0.12, 0.59, 0.27, '#696553', 'stone');
    }
    if (i) arch(f, i, prev, a, water, body, top, ashlar, small);
    prev = b;
  }
  for (const s of SIDES) {
    const v = s * rim;
    for (const [i, { a, b, p }] of roadbed.entries()) {
      const y = small ? 0.51 : 0.68;
      // Stop inside the end posts. A full-length sloped cap would poke
      // through their outer faces at the approach.
      const lo = Math.max(a, -half + 0.32),
        hi = Math.min(b, half - 0.32);
      const ya = lerp(top(a), top(b), (lo - a) / (b - a));
      const yb = lerp(top(a), top(b), (hi - a) / (b - a));
      const base = f.beam(
        'rail-' + s + '-' + i,
        'wall',
        lo,
        ya + y * 0.5,
        hi,
        yb + y * 0.5,
        v,
        y + 0.035,
        0.4,
        ashlar[(i + 2) % 5],
        'stone',
        { parent: p }
      );
      if (small) {
        const color = coping[(i + 3) % 6];
        f.detail(base, lo, ya + y + 0.051, hi, yb + y + 0.051, v, 0.146, 0.457, color, 'stone');
        capstones(f, base, lo, ya + y + 0.048, hi, yb + y + 0.048, v, 0.225, 0.516, s, i + 1);
      } else {
        f.detail(base, lo, ya + y + 0.058, hi, yb + y + 0.058, v, 0.147, 0.47, DRESSED[(i + 3) % 6], 'stone');
        f.detail(base, lo, ya + y - 0.045, hi, yb + y - 0.045, v, 0.065, 0.435, '#81705d', 'stone');
        f.detail(base, lo, ya - 0.16, hi, yb - 0.16, v, 0.13, 0.53, '#796d5e', 'stone');
      }
      f.detail(p, a, top(a) + 0.012, b, top(b) + 0.012, v - s * 0.31, 0.075, 0.286, '#746b5e', 'stone');
      if (small && i === (s > 0 ? 1 : roadbed.length - 2)) {
        const middle = (lo + hi) * 0.5,
          crest = (ya + yb) * 0.5 + y + 0.131;
        f.trim(base, middle, crest, v + s * 0.167, 0.789, 0.064, 0.189, '#8f9646', 'grass', {
          roll: Math.atan2(yb - ya, hi - lo),
        });
        f.ivy(base, middle, crest + 0.042, v + s * 0.305, 0.964, 0.764, s > 0 ? 0 : PI, '#66833f');
      }
    }
    // Squared piers mark the corners and springing points. Keep the lower
    // parapet readable between them so casters can see and shoot across.
    for (let i = 0; i <= arches; i++) {
      const end = i === 0 || i === arches;
      const u = end ? (i ? 1 : -1) * (half - 0.44) : pierToPier * (i - arches * 0.5);
      const depth = small ? 0.56 : 0.67,
        h = small ? 0.65 : end ? 1.14 : 1.02;
      const y = top(u),
        floor = roadbed[Math.min(roadbed.length - 1, Math.floor(((half + u) * roadbed.length) / (half * 2)))].p;
      const p = f.box('post-' + s + '-' + i, 'pillar', u, y + h * 0.5 - 0.12, v, depth, h + 0.24, depth, ashlar[0], 'stone', {
        parent: floor,
      });
      f.trim(p, u, y + h + 0.05, v, depth + 0.09, 0.16, depth + 0.09, CAPS[1], 'stone');
      if (small) {
        facing(f, p, u, y + h + 0.061, v, depth + 0.127, 0.233, depth + 0.125, coping[i + 1], {
          yaw: (Math.sign(u) * PI) / 2,
          roll: 0.037 * s,
        });
        facing(f, p, u, y + 0.268, v, depth + 0.048, 0.344, depth + 0.036, '#b19a79', { yaw: (Math.sign(u) * PI) / 2 });
      }
      f.trim(p, u, y + 0.09, v, depth + 0.06, 0.19, depth + 0.06, '#837867', 'stone');
      f.trim(p, u, y + h - 0.071, v, depth + 0.046, 0.079, depth + 0.046, '#706350', 'stone');
      if (end) {
        // Each retaining stone bonds to its post, including the lower
        // part where the bank drops away under the edge of the road.
        f.trim(
          p,
          u + Math.sign(u) * 0.081,
          y - 0.156,
          v + s * 0.032,
          depth + 0.151,
          0.481,
          depth + 0.147,
          small ? '#958973' : '#877968',
          'wetstone'
        );
        if (!small) {
          f.lamp(p, u, y + h + 0.13, v);
          if (id === 'market' || u < 0) guildSeal(f, p, id, u, y + 0.582, v, depth);
        }
      }
      if (!end) {
        // River-facing guild colours, visible from the low fords as well
        // as the docks. Saltwind gold repeats on the customs house.
        const edge = v + s * (depth / 2 + 0.057),
          gold = '#e1a340';
        const hue = id === 'market' ? '#b44633' : gold;
        f.trim(p, u, y + 0.355, edge, 0.56, 1.04, 0.051, hue, 'cloth');
        f.trim(p, u, y - 0.155, edge, 0.397, 0.397, 0.05, hue, 'cloth', { roll: PI / 4 });
        f.trim(p, u, y + 0.884, edge, 0.78, 0.07, 0.096, OAK, 'wood');
        f.trim(p, u, y + 0.234, edge + s * 0.036, 0.18, 0.18, 0.025, '#f0e1ab', 'metal', { roll: PI / 4 });
        for (const k of SIDES) f.trim(p, u + k * 0.248, y + 0.368, edge + s * 0.028, 0.025, 0.98, 0.02, '#e4c083', 'cloth');
      }
    }
  }
}

// A hand-cut row of darker stones covers the ends of the cobbled ramps.
// Set the toes below walking height and tie them to the last deck slab.
function threshold(f, floor, x, y, width) {
  const n = Math.ceil(width / 0.74),
    span = width / n;
  for (let i = 0; i < n; i++) {
    const edge = x - 0.032 * Math.sign(x),
      z = (i + 0.5) * span - width / 2;
    const wear = Math.sin(i * 2.19 + x);
    f.trim(
      floor,
      edge,
      y - 0.194 + 0.009 * wear,
      z,
      0.243 + 0.045 * wear,
      0.332,
      span - 0.008,
      LIMESTONE[(i * 3) % LIMESTONE.length],
      'stone'
    );
  }
}

// Guild marks repeat the signs in town. Saltwind has an anchor in blue
// enamel. Bellbridge has a cast brass bell on a faded red field.
function guildSeal(f, post, id, u, y, v, depth) {
  const side = Math.sign(u),
    face = u + (side * depth) / 2;
  const disc = (offset, dy, size, ink, mat) =>
    f.trim(post, face + offset * side, y + dy, v, size, 0.032, size, ink, mat, { roll: PI / 2, geometry: drum });
  disc(0.006, 0, 0.432, '#946335', 'metal');
  if (id === 'harbour') {
    disc(0.03, 0, 0.397, '#39576a', 'anchor');
    return;
  }
  disc(0.031, 0, 0.381, '#55302f', 'metal');
  const brass = '#c88a48';
  f.trim(post, face + side * 0.053, y + 0.116, v, 0.036, 0.038, 0.045, brass, 'metal');
  disc(0.057, 0.025, 0.162, brass, 'metal');
  f.trim(post, face + side * 0.06, y - 0.011, v, 0.036, 0.089, 0.166, brass, 'metal');
  f.trim(post, face + side * 0.064, y - 0.068, v, 0.042, 0.037, 0.227, brass, 'metal');
  f.trim(post, face + side * 0.056, y - 0.103, v, 0.042, 0.044, 0.044, brass, 'metal', { pitch: PI / 4 });
}

// Each arch has a real hollow soffit. The individual wedges are short
// tangential boxes shared by the renderer, spell rays and movement queries.
function arch(f, index, left, right, water, body, top, stone, small) {
  const n = small ? 13 : 15;
  const r = small ? 0.18 : 0.23,
    spring = water - 0.1;
  function point(i) {
    const a = (PI * i) / n,
      x = lerp(left, right, 0.5 - 0.5 * Math.cos(a));
    const crown = top(x) - r - 0.32;
    return { x, y: lerp(spring, crown, Math.sin(a)) };
  }
  for (let i = 0; i < n; i++) {
    const a = point(i),
      b = point(i + 1),
      key = i === (n - 1) / 2;
    const label = index + '-' + i;
    const rise = Math.min(i, n - 1 - i);
    const p = f.beam(
      'arch-' + label,
      'bridge',
      a.x,
      a.y,
      b.x,
      b.y,
      0,
      key ? r * 2 + 0.1 : r * 2,
      body + (key ? 0.31 : 0.16 + 0.028 * (i % 3)),
      key ? '#ecd2a3' : (WEATHERED[rise] ?? DRESSED[(i + index) % 6]),
      'stone',
      { w: Math.hypot(b.x - a.x, b.y - a.y) + 0.08 }
    );
    const x = (a.x + b.x) / 2;
    const high = Math.min(Math.min(top(a.x), top(b.x)) - 0.075, Math.max(top(a.x), top(b.x)) - 0.175);
    const low = (a.y + b.y) * 0.5;
    if (small) {
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const cap = key ? '#d8bc8c' : (WEATHERED[rise] ?? coping[(i + index) % 6]);
      const edge = (body + (key ? 0.31 : 0.16 + 0.028 * (i % 3))) / 2;
      for (const side of SIDES) {
        facing(f, p, x, low, side * (edge + 0.026), length - 0.009, key ? 0.483 : 0.387, 0.125, cap, {
          yaw: side < 0 ? PI : 0,
          roll: side * angle,
        });
      }
    }
    // Hide the seams behind the springing stones while keeping the entire
    // intrados clear. These blocks bear on the voussoirs below each deck.
    if (high - low > 0.047) {
      f.box(
        'fill-' + label,
        'wall',
        x,
        (high + low) / 2,
        0,
        b.x - a.x + 0.012,
        high - low + 0.04,
        body - 0.025,
        stone[(i + 1) % 5],
        'stone',
        { parent: p, visualDepth: body - (i % 2 ? 0.009 : 0.025) }
      );
    }
  }
}

function timber(kit, f, { id, half, rim, water, top, roadbed }) {
  const { post: timber, rail: paint } = TIMBER[id];
  for (const s of SIDES) {
    const v = s * rim;
    for (let i = 0; i <= roadbed.length; i++) {
      const u = half * ((2 * i) / roadbed.length - 1),
        y = top(u);
      const bearing = i % 2 === 0 && i !== roadbed.length / 2;
      const foot = bearing ? Math.min(f.level(u, v) - 0.4, y - 0.45) : y - 0.29;
      const h = 1.13;
      const parent = roadbed[Math.min(i, roadbed.length - 1)].p;
      const p = f.box(
        'post-' + s + '-' + i,
        'pillar',
        u,
        (foot + y + h) / 2,
        v,
        0.26,
        y + h - foot,
        0.26,
        timber,
        'wood',
        bearing ? { anchor: true } : { parent }
      );
      if (bearing) {
        if (foot < water) kit.pilings.push({ ...f.point(u, 0, v), r: 0.16, id: p });
        if (foot < water - 0.4) {
          f.trim(p, u, water - 0.02, v, 0.295, 0.37, 0.295, '#574534', 'wood');
          f.trim(p, u, water + 0.32, v, 0.295, 0.09, 0.295, IRON, 'metal');
        }
      }
      if (id === 'south') {
        for (let k = 0; k < 3; k++) f.trim(p, u, y + 0.91 + k * 0.046, v, 0.295, 0.039, 0.295, '#c8a773', 'wood');
      } else f.trim(p, u, y + 0.92, v, 0.285, 0.095, 0.285, IRON, 'metal');
      f.trim(p, u, y + 1.14, v, 0.24, 0.065, 0.24, id === 'moss' ? paint : '#bc885b', 'wood');
      if (i === 0 || i === roadbed.length) {
        if (id === 'copper') f.lamp(p, u, y + 1.17, v);
        if (id === 'moss') {
          const end = Math.sign(u);
          f.trim(p, u, y + 0.683, v, 0.274, 0.339, 0.274, paint, 'wood');
          f.trim(p, u + 0.144 * end, y + 0.683, v, 0.032, 0.119, 0.119, '#e6bd62', 'metal', { pitch: PI / 4 });
        }
      }
    }
    for (const [i, { a, b, p }] of roadbed.entries()) {
      const edge = v + s * 0.12;
      const rail = f.beam('rail-' + s + '-' + i, 'wall', a, top(a) + 0.8, b, top(b) + 0.8, edge, 0.15, 0.12, paint, 'wood', {
        parent: p,
      });
      // The industrial route has crossed braces and the sawmill road has
      // two sacrificial boards for wagon wheels. The southern footbridge
      // retains its low rope. Upper rails stay solid on every route.
      if (id === 'copper') {
        for (const k of SIDES)
          f.detail(
            rail,
            a,
            top(a) + 0.45 + k * 0.306,
            b,
            top(b) + 0.45 - k * 0.306,
            edge + k * 0.041,
            0.084,
            0.07,
            '#85502d',
            'metal'
          );
      } else if (id === 'south') {
        const middle = (a + b) * 0.5,
          low = (top(a) + top(b)) * 0.5 + 0.295;
        f.detail(rail, a, top(a) + 0.519, middle, low, edge, 0.056, 0.056, '#c4a069', 'wood');
        f.detail(rail, middle, low, b, top(b) + 0.519, edge, 0.056, 0.056, '#c4a069', 'wood');
      } else f.detail(rail, a, top(a) + 0.41, b, top(b) + 0.41, edge, 0.105, 0.105, timber, 'wood');
      if (id === 'sawmill') f.detail(p, a, top(a) + 0.013, b, top(b) + 0.013, s * 0.824, 0.055, 0.278, '#946740', 'wood');
      f.detail(p, a, top(a) - 0.32, b, top(b) - 0.32, v, 0.25, 0.23, timber, 'wood');
      // Which way the diagonal knee brace slopes depends on the pile.
      const fromLeft = i % 2 === 0;
      const u0 = fromLeft ? a : b,
        u1 = lerp(u0, fromLeft ? b : a, 0.5);
      if (Math.abs(u0) === half * 0.5) f.detail(p, u0, top(u0) - 1.78, u1, top(u1) - 0.32, v, 0.19, 0.19, '#75452e', 'wood');
    }
  }
}

// A shallow bypass always remains after a bridge blast. These ford stones
// sit low enough to step up onto from the bed without jumping or dashing.
function steppingStones(kit) {
  const dirs = [
    [0.65, -0.76],
    [1, 0.03],
    [1, -0.025],
  ];
  for (const [i, p] of FORDS.entries()) {
    const [a, b] = dirs[i],
      l = Math.hypot(a, b);
    const f = kit.fixture('ford/' + i, p.x, p.z, a / l, b / l);
    const n = p.brook ? 5 : 13;
    for (let k = 0; k < n; k++) {
      const u = (k - (n - 1) / 2) * 0.98,
        v = 0.09 * Math.sin(k * 2.19 + i);
      const { x, z } = f.point(u, 0, v),
        y = waterAt(x, z) + 0.112 + 0.017 * (k % 3);
      const bed = f.level(u, v);
      if (y - bed < 0.06 || y - bed > 0.41) continue;
      // Rounded shoulders meet along the walking line. Even slow steps
      // on the exact cylinder hulls won't bob between the water and stone.
      const w = 1.12 + 0.03 * Math.cos(k * 2.08),
        d = 1.26 + 0.14 * Math.sin(k * 1.31);
      const base = bed - 0.24;
      const id = f.box('stone-' + k, 'floor', u, (base + y) / 2, v, w, y - base, d, STONES[(k + i) % 5], 'stone', {
        anchor: true,
        geometry: drum,
        yaw: 0.061 * Math.sin(k * 5),
      });
      kit.pilings.push({ x, z, r: w * 0.45, id });
      f.reserve(u, v, 1.2, 1.2);
    }
  }
}
