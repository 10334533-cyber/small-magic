// Shibuya's plan (place.js): where its streets run and what stands on each of its lots. One plan, worked out once and
// the same every time, read by all that makes the city: the ground (meadow/world.js: asphalt, kerbs, the crossings'
// stripes), what is built on it (structures.js: every tower piece by piece, the lamps, the cars), and the night about
// it (the towers far off, the lights). All in the meadow's measures: x east, z south, the scramble crossing at 0, 0.
//
// Two avenues cross at the middle; streets leave them every eighty metres, three each way, so that the city is a
// board of blocks half a kilometre across: ten times the ground it stood on at first. The four blocks at the
// crossing are built finest (a piece for every bay of every floor), the eight beside them coarser (a piece two floors
// high), and all those beyond coarser again (three floors): far more of it, and no more pieces than can be borne.

/** Its measures (m): avenues' half width (A) and to the back of their pavements (AW); streets every P, half width S, pavement to SW; where its stripes are. */
export const PLAN = { A: 15, AW: 21, P: 80, S: 5.5, SW: 9, N: 3, ZEB0: 16.5, ZEB1: 23.5, DIAG: 3.5, EDGE: 255, FLAT: 620 };
/** How far out it is built (m from the middle, each way). */
export const REACH = PLAN.P * PLAN.N + PLAN.SW;
/** A storey (m). */
export const STOREY = 3.6;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** The blocks along one way from the middle: [from, to] of each. */
export const SPANS = Array.from({ length: PLAN.N }, (_, i) => [i ? i * PLAN.P + PLAN.SW : PLAN.AW, (i + 1) * PLAN.P - PLAN.SW]);

const NEON = ['pink', 'cyan', 'green', 'yellow', 'sign', 'violet', 'orange', 'white'];

/**
 * What stands on each lot: { name, x, z (its middle), w (along x), d (along z), n (floors), tier (0 finest, 1, 2),
 * kind ('tower', 'round', 'station'), face ([fx, fz]: the way to the nearer avenue, each -1, 0 or 1), screen, roof,
 * signs, tone (0 to 1: which concrete), lit (how many of its windows are, 0 to 1) }.
 */
export const LOTS = (() => {
  const R = rng(20261203), lots = [], pick = (l) => l[Math.floor(R() * l.length)];
  for (const sx of [1, -1]) for (const sz of [1, -1]) for (let i = 0; i < PLAN.N; i++) for (let j = 0; j < PLAN.N; j++) {
    const [x0, x1] = SPANS[i], [z0, z1] = SPANS[j], tier = Math.min(2, i + j), q = (sx > 0 ? 'e' : 'w') + (sz > 0 ? 's' : 'n');
    // (a block is cut into lots: two by two; further out some are one lot the whole width, and a few are left open)
    const gap = tier === 0 ? 3 : 4, cut = (a, b, n) => Array.from({ length: n }, (_, k) => [a + ((b - a + gap) * k) / n, a + ((b - a + gap) * (k + 1)) / n - gap]);
    const wide = tier === 2 && R() < 0.4, xs = cut(x0, x1, wide ? 1 : 2), zs = cut(z0, z1, 2);
    xs.forEach(([a, b], u) => zs.forEach(([c, e], v) => {
      const corner = tier === 0 && u === 0 && v === 0, name = `${q}${i}${j}${u}${v}`;
      // (set back from its lot's edge a little, each by its own measure)
      const inset = () => 0.4 + 2.2 * R(), ia = inset(), ib = inset(), ic = inset(), ie = inset();
      let w = b - a - ia - ib, d = e - c - ic - ie, x = sx * ((a + ia + b - ib) / 2), z = sz * ((c + ic + e - ie) / 2);
      // (toward the avenues: the way its front looks)
      const face = [u === 0 && i === 0 ? -sx : 0, v === 0 && j === 0 ? -sz : 0];
      const lot = { name, x, z, w, d, tier, kind: 'tower', face, tone: R(), lit: 0.45 + 0.4 * R(), signs: [], screen: null, roof: null, n: 6 };
      if (corner) {
        // ---- the four at the crossing ----
        if (q === 'es') Object.assign(lot, { name: 'c109', kind: 'round', n: 13, w: 22, d: 22 });
        else if (q === 'en') Object.assign(lot, { name: 'qfront', n: 12, screen: 'y-' });
        else if (q === 'wn') Object.assign(lot, { name: 'corner', n: 10, roof: 'y-' });
        else Object.assign(lot, { name: 'station', kind: 'station', n: 4 });
      } else {
        if (tier === 2 && R() < 0.16) return;                       // (an open lot: cars stand there)
        lot.n = tier === 0 ? 7 + Math.floor(7 * R()) : tier === 1 ? 6 + Math.floor(10 * R()) : R() < 0.14 ? 20 + Math.floor(9 * R()) : 5 + Math.floor(11 * R());
        // (a tall one is slender: it does not fill its lot)
        if (lot.n > 18) { const k = 0.62 + 0.14 * R(); lot.w *= k; lot.d *= k; }
        if (R() < (tier === 2 ? 0.2 : 0.35)) lot.roof = R() < 0.5 ? 'y-' : 'y+';
        if (tier < 2 && (face[0] || face[1]) && R() < 0.5) lot.screen = face[0] ? (face[0] > 0 ? 'x+' : 'x-') : face[1] > 0 ? 'y-' : 'y+';
      }
      // (neon up its corners: more of it the nearer the crossing)
      const many = lot.kind === 'round' ? 0 : tier === 0 ? 2 : R() < (tier === 1 ? 0.8 : 0.45) ? 1 : 0;
      for (let k = 0; k < many; k++) { const f0 = 0.6 + Math.floor(2 * R()), f1 = Math.min(lot.n - 0.4, f0 + 2 + Math.floor((lot.n - 3) * (0.35 + 0.6 * R()))); lot.signs.push([pick(['x+y+', 'x+y-', 'x-y+', 'x-y-']), pick(NEON), f0, f1]); }
      lots.push(lot);
    }));
  }
  return lots;
})();

/** Lamps: one every so often along the kerb of every street, { x, z, ux, uz (the way its arm reaches: over the road) }. */
export const LAMPS = (() => {
  const out = [], { A, S, P, N } = PLAN, far = P * N - 6;
  // (the avenues: both kerbs)
  for (const s of [1, -1]) for (let t = 30; t < far; t += 27) for (const e of [1, -1]) { out.push({ x: e * t, z: s * (A + 0.9), ux: 0, uz: -s }); out.push({ x: s * (A + 0.9), z: e * t, ux: -s, uz: 0 }); }
  // (the streets: one kerb, now one side and now the other)
  for (let k = 1; k < N; k++) for (const s of [1, -1]) { let n = 0; for (let t = -far + 14; t < far; t += 40) { if (Math.abs(t) < A + 12) continue; const e = n++ % 2 ? 1 : -1; out.push({ x: t, z: s * k * P + e * (S + 0.8), ux: 0, uz: -e }); out.push({ x: s * k * P + e * (S + 0.8), z: t, ux: -e, uz: 0 }); } }
  return out;
})();

/** Cars, standing: { x, z, along ('x' or 'z'), l, w, h, tone (0 to 1), kind (0 a car, 1 a van, 2 a bus) }. */
export const CARS = (() => {
  const R = rng(77), out = [], { A, S, P, N } = PLAN, far = P * N - 10;
  const put = (x, z, along) => { const r = R(), kind = r < 0.72 ? 0 : r < 0.92 ? 1 : 2; out.push({ x, z, along, kind, l: [4.3, 5.2, 10.5][kind], w: [1.8, 2.0, 2.5][kind], h: [1.35, 2.1, 3.0][kind], tone: R() }); };
  // (stopped at the crossing's lines, in their lanes; and here and there down the avenues)
  for (const s of [1, -1]) for (const lane of [3.7, 10.5]) for (let t = PLAN.ZEB1 + 6 + 3 * R(); t < far; t += 9 + 60 * R() * R()) { if (R() < 0.35) continue; put(s * t, s * lane, 'x'); put(-s * lane, s * t, 'z'); }
  // (and at the kerb of the streets)
  for (let k = 1; k < N; k++) for (const s of [1, -1]) for (let t = -far; t < far; t += 14 + 50 * R()) { if (Math.abs(t) < A + 14 || Math.abs(Math.abs(t) - P) < S + 8 || Math.abs(Math.abs(t) - 2 * P) < S + 8) continue; if (R() < 0.5) put(t, s * k * P + (R() < 0.5 ? 1 : -1) * (S - 1.4), 'x'); else put(s * k * P + (R() < 0.5 ? 1 : -1) * (S - 1.4), t, 'z'); }
  return out;
})();

/** The towers far off, beyond where anyone can go: only seen. { x, z, w, d, h, seed }. */
export const SKYLINE = (() => {
  const R = rng(4096), out = [];
  for (let k = 0; k < 420; k++) {
    const a = R() * Math.PI * 2, r = REACH + 26 + 330 * R() ** 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
    // (none in the way of an avenue: they run on out of sight between them)
    if (Math.abs(x) < PLAN.AW + 14 || Math.abs(z) < PLAN.AW + 14) continue;
    const tall = R() < 0.08, w = 18 + 26 * R(), d = 18 + 26 * R();
    out.push({ x, z, w, d, h: tall ? 110 + 110 * R() : 22 + 70 * R() * (0.5 + 0.5 * R()) + r * 0.03, seed: R() });
  }
  return out;
})();
