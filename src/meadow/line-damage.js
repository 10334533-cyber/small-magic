import { noise } from '../noise.js';
import { sstep } from '../shape.js';

// A straight gash visits each texel once in row order. No merged polyline map
// is needed. Only the unchanging shape travels through the worker. The live
// water, earlier cuts, plants and Time journal stay in the main world.
export function lineDamage(grid, a, b, width, depth, lip) {
  const { x0, z0, size, n } = grid, step = size / n;
  const [ax, az] = a, [bx, bz] = b, dx = bx - ax, dz = bz - az;
  const length2 = dx * dx + dz * dz, far = width * 2.4;
  const at = (v, o) => Math.floor(((v - o) / size) * n);
  const i0 = Math.max(0, at(Math.min(ax, bx) - far, x0)), i1 = Math.min(n - 1, at(Math.max(ax, bx) + far, x0));
  const j0 = Math.max(0, at(Math.min(az, bz) - far, z0)), j1 = Math.min(n - 1, at(Math.max(az, bz) + far, z0));
  const capacity = length2 > 49 || length2 < 1e-6 ? 0 : Math.max(0, i1 - i0 + 1) * Math.max(0, j1 - j0 + 1);
  const cells = new Uint32Array(capacity), delta = new Float64Array(capacity), bare = new Float64Array(capacity);
  let count = 0;
  if (capacity) for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + .5) * step, z = z0 + (j + .5) * step;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / length2));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d >= far) continue;
      const u = d / (width * (.85 + .3 * noise(x * .35 + 3, z * .35 + 8)));
      let amount = 0;
      if (u < 1) amount -= depth * (1 - u) ** 1.2 * (.8 + .4 * noise(x * .8, z * .8 + 5));
      amount += lip * Math.exp(-(((u - 1.3) / .3) ** 2)) * (.4 + 1.2 * noise(x * 1.3 + 9, z * 1.3));
      cells[count] = j * n + i;
      delta[count] = amount;
      bare[count] = sstep(2, 1.45, u + .4 * (noise(x * 1.1 + 11, z * 1.1) - .5));
      count++;
    }
  }
  return { grid, ax, az, bx, bz, width, depth, lip, count, cells, delta, bare };
}

export function matchesLine(plan, grid, a, b, w, depth, lip) {
  return plan && plan.grid.n === grid.n && plan.grid.x0 === grid.x0 && plan.grid.z0 === grid.z0 &&
    plan.grid.size === grid.size && plan.ax === a[0] && plan.az === a[1] &&
    plan.bx === b[0] && plan.bz === b[1] && plan.width === w && plan.depth === depth && plan.lip === lip;
}
