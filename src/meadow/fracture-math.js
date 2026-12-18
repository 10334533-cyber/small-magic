import { noise } from '../noise.js';
import { sstep } from '../shape.js';
import { DataUtils } from 'three';

export function along(line) {
  const seg = line.slice(1).map(([x1, z1], i) => {
    const [x0, z0] = line[i],
      dx = x1 - x0,
      dz = z1 - z0;
    return { x0, z0, dx, dz, l2: dx * dx + dz * dz };
  });
  // (asked a few hundred thousand times as the ground is made: squares compared, and one root taken at the end)
  return (x, z) => {
    let best = 1e18;
    for (let i = 0; i < seg.length; i++) {
      const s = seg[i];
      let t = ((x - s.x0) * s.dx + (z - s.z0) * s.dz) / s.l2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = x - s.x0 - s.dx * t,
        ez = z - s.z0 - s.dz * t,
        d2 = ex * ex + ez * ez;
      if (d2 < best) best = d2;
    }
    return Math.sqrt(best);
  };
}

// Shared exact terrain sampler. Inputs have no scene, renderer or mutable physics state.
export function landscape({ streamLine, ARENA, POND, HOME, CIRCLE, HILL, STEPS, WATER }) {
  const nearStream = along(streamLine);
  // (a fight's place has no water in it: ARENA, structures.js)
  const wet = (x, z) =>
    ARENA
      ? -30
      : Math.max(
          1.7 - nearStream(x, z),
          POND[2] - Math.hypot(x - POND[0], z - POND[1]) + 1.2 * noise(x * 0.3, z * 0.3),
        );

  function raw(x, z) {
    const w = wet(x, z),
      r = Math.hypot(x - HOME[0], z - HOME[1]);
    // (a fight's place: a highland that rolls gently, long swells and nothing steep, and rises into the hills far off)
    if (ARENA)
      return (
        2.4 +
        1.7 * noise(x * 0.011 + 2, z * 0.011) +
        0.6 * noise(x * 0.03 + 7, z * 0.03) +
        0.16 * noise(x * 0.09, z * 0.09 + 4) +
        sstep(94, 250, r) * (14 + 20 * noise(x * 0.0042 + 11, z * 0.0042) + 7 * noise(x * 0.012, z * 0.012 + 3))
      );
    // (the land lies low and level by the water, and rolls away from it)
    const roll_ = sstep(-1, -14, w);
    let h = 0.42 + (1.5 * noise(x * 0.014 + 2, z * 0.014) + 0.55 * noise(x * 0.045 + 7, z * 0.045) + 2.1) * roll_;
    h += 3.2 * sstep(26, 5, Math.hypot(x - CIRCLE[0], z - CIRCLE[1]));
    h += HILL[3] * sstep(HILL[2], 4, Math.hypot(x - HILL[0], z - HILL[1]) + 2.5 * noise(x * 0.06 + 3, z * 0.06 + 9));
    if (r > 94) h += sstep(94, 250, r) * (14 + 20 * noise(x * 0.0042 + 11, z * 0.0042) + 7 * noise(x * 0.012, z * 0.012 + 3));
    const bed = sstep(-1.5, 1.0, w) * sstep(150, 95, r);
    h = h * (1 - bed) - 0.8 * bed;
    for (const [sx, sz] of STEPS) {
      if (Math.abs(x - sx) >= 0.7 || Math.abs(z - sz) >= 0.7) continue;
      const d = Math.hypot(x - sx, z - sz);
      if (d < 0.7) h = Math.max(h, WATER + 0.1 - 0.9 * sstep(0.42, 0.7, d));
    }
    return h;
  }

  function level(x, z, PADS) {
    let h = raw(x, z);
    for (const p of PADS) {
      const dx = Math.abs(x - p.x) - p.hx;
      if (dx >= p.fall) continue;
      const dz = Math.abs(z - p.z) - p.hz;
      if (dz >= p.fall) continue;
      const d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
      if (d < p.fall) h += (p.y - h) * (1 - sstep(0, p.fall, d));
    }
    return h;
  }
  return { raw, wet, level };
}
export function offsetAt(x, z, MAP, DN, DCELL, dugMap) {
  const u = (x - MAP.x0) / DCELL - 0.5,
    v = (z - MAP.z0) / DCELL - 0.5,
    i = Math.floor(u),
    j = Math.floor(v);
  if (i < 0 || j < 0 || i >= DN - 1 || j >= DN - 1) return 0;
  const fu = u - i,
    fv = v - j,
    k = j * DN + i;
  return (
    (dugMap[k] * (1 - fu) + dugMap[k + 1] * fu) * (1 - fv) + (dugMap[k + DN] * (1 - fu) + dugMap[k + DN + 1] * fu) * fv
  );
}

export function trench({ ox, oz, a, b, box, spring }, { MAP, DN, DCELL, madeAt }, dugMap) {
  const cells = [],
    heights = [],
    before = [],
    surface = [],
    depth = [];
  let j = Math.max(0, Math.floor((box[1] - MAP.z0) / DCELL));
  const end = Math.min(DN, Math.ceil((box[3] - MAP.z0) / DCELL));
  function work(rows = 6) {
    const stop = Math.min(end, j + rows);
    for (; j < stop; j++) {
      const z = MAP.z0 + (j + 0.5) * DCELL;

      for (let i = Math.max(0, Math.floor((box[0] - MAP.x0) / DCELL)); i < DN; i++) {
        const x = MAP.x0 + (i + 0.5) * DCELL;
        if (x > box[2]) break;
        const d = (x - ox) * a + (z - oz) * b;
        if (d < 4 || d > 108) continue;
        const side = (z - oz) * a - (x - ox) * b;
        const u = Math.abs(side - 1.5 * Math.sin(d * 0.14) - 0.74 * Math.sin(d * 0.63));
        if (u > 31) continue;
        const c = j * DN + i,
          n = noise(x * 0.53, z * 0.53),
          ramp = sstep(4, 13, d) * sstep(108, 87, d);
        const w = 7.6 + 2 * noise(x * 0.13, z * 0.13) + 0.6 * n;
        const cut = -16.5 * sstep(w + 1, w - 2.5, u) * (0.88 + 0.18 * n);
        // Compressed layers of earth. Broad fractured lips remain on the heightfield.
        const offset = u - w;
        const bed = noise(x * 0.087 + 11, z * 0.087);
        const reach = 9 + 7 * bed + 3 * Math.sin(0.22 * d + side * 0.16);
        const lip = sstep(-1, 1.8, offset) * sstep(reach, 2, offset);
        const shelf = (side > 0 ? 6.3 : 5.2) * (0.41 + 0.71 * bed + 0.17 * Math.sin(0.28 * d + side * 0.17));
        const stepRock = Math.floor(2.3 * lip + 0.45 * bed) * 0.52;
        const ridge = sstep(7, 27, d) * (0.62 * lip * shelf + stepRock + 0.54 * n * lip);
        const spill = side < 0 ? sstep(9, 3, Math.abs(d - 32)) * sstep(18, 11, u) * sstep(6, 9, u) : 0;
        const slip =
          sstep(30, 17, u) *
          sstep(9, 21, d) *
          (0.6 + 2.1 * n + 2.4 * bed) *
          sstep(0.25, 0.8, noise(x * 0.14, z * 0.14 + 8));
        let h =
          ramp *
          (cut + ridge - slip + 1.42 * (n - 0.4) * sstep(23, 8, u) + spill * (2.6 - ridge + slip + 0.28 * noise(x, z)));
        if (side < -7 && side > -27 && Math.abs(d - 32) < 9) {
          const bend = 0.64 * Math.sin((side + 11) * 0.53);
          const r = Math.hypot(Math.max(0, -side - 15) * 0.65, d - 32 - bend);
          const width = 3.05 + 1.05 * sstep(-11, -16, side);
          const edge = r - width + 0.35 * (n - 0.5);
          const rim = 1.35 + 1.95 * bed + 1.7 * sstep(-19, -23, side);
          const profile = -1.18 + 0.52 * n + (rim + 1) * sstep(-0.87, 1.28, edge);
          const bank = spring + profile - madeAt[c] - dugMap[c];
          const blend = sstep(3.35, 1.35, edge) * sstep(-7.3, -10.6, side);
          h += (bank - h) * blend;
          // Open the notch under the crest, even on a raised bank.
          if (side > -11 && edge < 0) h = Math.min(h, bank - 0.65 * (side + 11));
        }
        if (Math.abs(h) < 0.05) continue;
        cells.push(c);
        heights.push(h);
        before.push(dugMap[c]);
        const delta = Math.fround(Math.max(-17, Math.min(16, dugMap[c] + h)));
        surface.push(DataUtils.toHalfFloat(madeAt[c] + delta));
        depth.push(DataUtils.toHalfFloat(delta));
      }
    }
  }
  return { box, cells, heights, work, spring, before, surface, depth };
}
export function fitPlane(meadow, x0, x1, z0, z1) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.5) + 1),
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    hs = [];
  let dug = false,
    sum = 0,
    sx = 0,
    sz = 0,
    sxx = 0,
    szz = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i / (n - 1)),
        z = z0 + (z1 - z0) * (j / (n - 1)),
        h = meadow.ground(x, z);
      if (Math.abs(meadow.dugAt(x, z)) > 0.05) dug = true;
      hs.push(h);
      sum += h;
      sx += h * (x - cx);
      sz += h * (z - cz);
      sxx += (x - cx) ** 2;
      szz += (z - cz) ** 2;
    }
  if (!dug) return null;
  const a = sum / hs.length,
    bx = sx / sxx,
    bz = sz / szz;
  let off = 0;
  for (let j = 0, q = 0; j < n; j++)
    for (let i = 0; i < n; i++, q++)
      off = Math.max(
        off,
        Math.abs(hs[q] - (a + bx * (x0 + (x1 - x0) * (i / (n - 1)) - cx) + bz * (z0 + (z1 - z0) * (j / (n - 1)) - cz))),
      );

  return { a, bx, bz, off };
}
