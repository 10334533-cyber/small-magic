import { trench, landscape, offsetAt, fitPlane } from './meadow/fracture-math.js';
import { bankForces } from './rift-jobs.js';

let config, level, sizes;
const base = new Map();
// Only half-metre grid locations are sampled by the 4m and 2m collision tiles.
function collisionFits(dugMap, box) {
  const { MAP, DN, DCELL, PADS, cell, near } = config;
  const dugAt = (x, z) => offsetAt(x, z, MAP, DN, DCELL, dugMap);
  const meadow = {
    dugAt,
    ground(x, z) {
      const key = x * 65536 + z;
      let h = base.get(key);
      if (h === undefined) {
        h = level(x, z, PADS);
        base.set(key, h);
      }
      return h + dugAt(x, z);
    },
  };
  // A fitted parent remains necessary near the live solver's tile limit.
  function fit(x, z, w) {
    const p = fitPlane(meadow, x, x + w, z, z + w);
    if (p && p.off > near && w > 2) {
      const r = w / 2;
      p.children = [fit(x, z, r), fit(x + r, z, r), fit(x, z + r, r), fit(x + r, z + r, r)];
    }
    return p;
  }
  const keys = new Set();
  const i0 = Math.max(0, Math.floor((box[0] - cell - MAP.x0) / DCELL));
  const j0 = Math.max(0, Math.floor((box[1] - cell - MAP.z0) / DCELL));
  const i1 = Math.min(DN-1, Math.floor((box[2] + cell - MAP.x0) / DCELL));
  const j1 = Math.min(DN-1, Math.floor((box[3] + cell - MAP.z0) / DCELL));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j*DN+i;
    if (Math.abs(dugMap[k]) <= 0.05) continue;
    const x = MAP.x0 + ((k % DN) + 0.5) * DCELL,
      z = MAP.z0 + (Math.floor(k / DN) + 0.5) * DCELL;
    if (x < box[0] - cell || x > box[2] + cell || z < box[1] - cell || z > box[3] + cell) continue;
    // Include the interpolation halo on both sides of a tile boundary.
    for (let j = Math.floor((z - DCELL) / cell); j <= Math.floor((z + DCELL) / cell); j++)
      for (let i = Math.floor((x - DCELL) / cell); i <= Math.floor((x + DCELL) / cell); i++) keys.add(i + ',' + j);
  }
  const fits = new Map();
  for (const key of keys) {
    const [i, j] = key.split(',').map(Number);
    // A tile straddling the texture rim uses analytic ground outside
    // the atlas. Leave those few fits to the authoritative live solver.
    if (config.vale && (i * cell < MAP.x0 + DCELL / 2 || j * cell < MAP.z0 + DCELL / 2 ||
      (i + 1) * cell > MAP.x0 + MAP.size - DCELL / 2 || (j + 1) * cell > MAP.z0 + MAP.size - DCELL / 2)) continue;
    fits.set(key, fit(i * cell, j * cell, cell));
  }
  return fits;
}
self.onmessage = ({ data: m }) => {
  const { id, type } = m;
  if (type === 'init') {
    config = m.config;
    sizes = m.sizes;
    base.clear();
    // Bellwater levels the actual half-metre atlas under each footprint.
    // Fit the same texel centres as the walker, not classic Meadow hills.
    level = config.vale
      ? (x, z) => offsetAt(x, z, config.MAP, config.DN, config.DCELL, config.madeAt)
      : landscape(config.landscapeData).level;
    return;
  }
  if (type === 'banks') {
    const bins = bankForces(m.positions, sizes, m.origin, m.forward).map((b) => new Float64Array(b));
    self.postMessage(
      { type, id, bins },
      bins.map((b) => b.buffer),
    );
    return;
  }
  const { dugMap, args } = m;
  const plan = trench(args, config, dugMap);
  plan.work(Infinity);
  const payload = {},
    transfer = [];
  for (const [key, Type] of Object.entries({
    cells: Uint32Array,
    heights: Float64Array,
    before: Float32Array,
    surface: Uint16Array,
    depth: Uint16Array,
  })) {
    payload[key] = new Type(plan[key]);
    transfer.push(payload[key].buffer);
  }
  self.postMessage({ type, id, payload }, transfer);
  for (let k = 0; k < plan.cells.length; k++) {
    const c = plan.cells[k];
    dugMap[c] = Math.max(-17, Math.min(16, dugMap[c] + plan.heights[k]));
  }
  if (config.cell > 0) self.postMessage({ type: 'fits', id, fits: collisionFits(dugMap, args.box) });
};
