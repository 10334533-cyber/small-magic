// Road fixtures use the same batches, cover tests, hit ids and support graph as houses.
// Local +X runs along a span, +Z across it. Heights in metres above the world datum.
import { createArchitecture } from './architecture.js';
import { trailIvy } from './architecture-ivy.js';

export const IRON = '#524441',
  BRASS = '#c89246',
  CEDAR = '#955939',
  OAK = '#704831';
export const STONES = ['#bbaa91', '#b9ac9b', '#bcac93', '#c2b7a0', '#b6a58f'];
export const CAPS = ['#d9c59e', '#d5c6ab', '#ccb89a', '#deceb1', '#c8b59c'];
export const SIDES = [-1, 1];
export const PI = Math.PI;
export const lerp = (lo, hi, t) => lo + (hi - lo) * t;
export function roadKit(ctx) {
  const { group } = createArchitecture(ctx);
  const { ground } = ctx.world;
  const footprints = [],
    trees = [],
    pilings = [],
    labels = [];
  let count = 0;
  function fixture(id, x, z, dx = 1, dz = 0) {
    count++;
    const f = group({ id: 'road/' + id, x, z, yaw: -Math.atan2(dz, dx) });
    function level(u = 0, v = 0) {
      const p = f.point(u, 0, v);
      return ground(p.x, p.z);
    }
    // Reserve only the footprint of each actual segment, rather than a large
    // square around every turning road. This leaves room for woodland nearby.
    function reserve(u, v, w, d) {
      const p = f.point(u, 0, v);
      footprints.push({
        x: p.x,
        z: p.z,
        hx: (Math.abs(dx * w) + Math.abs(dz * d)) * 0.5,
        hz: (Math.abs(dz * w) + Math.abs(dx * d)) * 0.5,
      });
    }
    function clearGrass(u, v, w, d, blend = 0.5) {
      const { x, z } = f.point(u, 0, v);
      ctx.world.clearGrass?.({ x, z, w, d, yaw: f.yaw, blend });
    }
    function box(name, role, x, y, z, w, h, d, color, mat, options) {
      return f.box({ name, role, x, y, z, w, h, d, color, mat, ...options });
    }
    let n = 0;
    function trim(parent, x, y, z, w, h, d, color, mat, options) {
      return box('detail-' + n++, 'trim', x, y, z, w, h, d, color, mat, { parent, solid: false, ...options });
    }
    function leaf(parent, x, y, z, w, h, d, color, mat, options) {
      return trim(parent, x, y, z, w, h, d, color, mat, { detail: 2, ...options });
    }
    function ivy(parent, x, top, z, w, h, yaw, color) {
      trailIvy(leaf, parent, x, top, z, w, h, yaw, color);
    }
    // Coordinates are the CENTRE line of a beam unless top=true. For a
    // sloped bridge that option places the walkable face exactly through
    // the two endpoints, instead of leaving a lip at each seam.
    function beam(name, role, x1, y1, x2, y2, z, h, d, color, mat, options = {}, top = false) {
      const dx = x2 - x1,
        dy = y2 - y1,
        length = Math.hypot(dx, dy),
        k = top ? h / (2 * length) : 0;
      return box(name, role, (x1 + x2) * 0.5 + k * dy, (y1 + y2) * 0.5 - k * dx, z, length + 0.01, h, d, color, mat, {
        roll: Math.atan2(dy, dx),
        ...options,
      });
    }
    function detail(parent, x1, y1, x2, y2, z, h, d, color, mat, options) {
      return beam('detail-' + n++, 'trim', x1, y1, x2, y2, z, h, d, color, mat, { solid: false, parent, ...options });
    }
    function lamp(parent, u, y, v) {
      trim(parent, u, y + 0.04, v, 0.33, 0.1, 0.33, IRON, 'metal');
      trim(parent, u, y + 0.25, v, 0.18, 0.34, 0.18, '#ffd58f', 'glow');
      for (const s of SIDES)
        for (const t of SIDES) trim(parent, u + 0.108 * s, y + 0.25, v + 0.108 * t, 0.035, 0.36, 0.035, IRON, 'metal');
      trim(parent, u, y + 0.46, v, 0.36, 0.08, 0.36, IRON, 'metal');
      trim(parent, u, y + 0.54, v, 0.245, 0.09, 0.245, '#876644', 'metal');
      trim(parent, u, y + 0.62, v, 0.1, 0.1, 0.1, BRASS, 'metal');
    }
    return { ...f, headless: ctx.headless, box, level, reserve, clearGrass, trim, beam, detail, lamp, ivy };
  }
  return {
    fixture,
    footprints,
    trees,
    pilings,
    labels,
    get count() {
      return count;
    },
  };
}
