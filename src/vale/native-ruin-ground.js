import { fitPlane } from '../meadow/fracture-math.js';

// Each 4 m fit and all sixteen 1 m descendants sample the same half-metre
// lattice. Keep one land's samples only, for the duration of a rebuild.
// No revision tracking is needed when a crater is dug or rewound.
function landSampler(meadow, cell) {
  const count = 33 * 33; // 16 m, both boundary rows included
  const flags = new Uint8Array(count), heights = new Float64Array(count);
  const changed = 1, loaded = 2;
  let left, back, stride;

  function begin(L) {
    const { x0, x1, z0, z1 } = L, size = x1 - x0, bounds = meadow.bounds;
    // Stick to the general fitter at map boundaries and on other layouts.
    if (!bounds || cell !== 4 || (size !== 4 && size !== 8 && size !== 16) ||
        size !== z1 - z0 || x0 % 4 || z0 % 4 ||
        !(x0 > bounds.x0 && x1 < bounds.x1 && z0 > bounds.z0 && z1 < bounds.z1)) return null;
    left = x0;
    back = z0;
    stride = size * 2 + 1;
    let any = 0;
    for (let z = z0, k = 0; z <= z1; z += 0.5)
      for (let x = x0; x <= x1; x += 0.5) {
        const hit = Math.abs(meadow.dugAt(x, z)) > 0.05 ? changed : 0;
        flags[k++] = hit;
        any |= hit;
      }
    return !!any;
  }

  function fit(x0, x1, z0, z1) {
    const start = 2 * ((z0 - back) * stride + x0 - left);
    const n = (x1 - x0) * 2 + 1;
    let dug = false;
    for (let j = 0, row = start; j < n && !dug; j++, row += stride)
      for (let k = row; k < row + n; k++)
        if (flags[k] & changed) { dug = true; break; }
    if (!dug) return null;

    // Preserve fitPlane's summation order and double precision. On this
    // grid the two sums of squared offsets are identical and exact.
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const moment = n * n * (n * n - 1) / 48;
    let sum = 0, sx = 0, sz = 0;
    for (let j = 0, row = start; j < n; j++, row += stride) {
      const z = z0 + j * 0.5;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * 0.5, k = row + i;
        if (!(flags[k] & loaded)) {
          heights[k] = meadow.ground(x, z);
          flags[k] |= loaded;
        }
        const h = heights[k];
        sum += h;
        sx += h * (x - cx);
        sz += h * (z - cz);
      }
    }
    const a = sum / (n * n), bx = sx / moment, bz = sz / moment;
    let off = 0;
    for (let j = 0, row = start; j < n; j++, row += stride) {
      const dz = bz * (z0 + j * 0.5 - cz);
      for (let i = 0; i < n; i++)
        off = Math.max(off, Math.abs(heights[row + i] - (a + bx * (x0 + i * 0.5 - cx) + dz)));
    }
    return { a, bx, bz, off };
  }
  return { begin, fit };
}

// A Bellwater ground collider covers one, four or sixteen 4 m worker cells.
// Replace a disturbed collider as a unit. Untouched corners retain its
// tilted plane. Old craters can give up their fine facets, never their floor.
// Actor movement, spell contact and the visible terrain keep the full map.
export function createNativeGround({ meadow, structure, lands, laid, capacity, used, groundTile, remove, cell, near }) {
  if (capacity < lands.length) throw new Error('Insufficient Bellwater ground tile reserve');
  const fine = new Map(),
    coarse = new Set();
  const sampler = landSampler(meadow, cell);
  const direct = (x0, x1, z0, z1) => fitPlane(meadow, x0, x1, z0, z1);
  let reductions = 0,
    failed = 0;

  // Original fitted slope, including when a child in a crater is unmodified.
  function surface(L, x0, x1, z0, z1, plane) {
    if (plane) return [x0, x1, z0, z1, plane.a, plane.bx, plane.bz];
    const bx = L.gx ?? 0,
      bz = L.gz ?? 0;
    const a = L.top + (bx * (x0 + x1 - L.x0 - L.x1)) / 2 + (bz * (z0 + z1 - L.z0 - L.z1)) / 2;
    return [x0, x1, z0, z1, a, bx, bz];
  }

  function collect(facets, L, x0, x1, z0, z1, small, plane, fit) {
    if (plane === undefined) plane = fit(x0, x1, z0, z1);
    if (!plane || plane.off <= near || x1 - x0 <= small + 1e-6) {
      facets.push(surface(L, x0, x1, z0, z1, plane));
      return;
    }
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      children = plane.children;
    collect(facets, L, x0, x, z0, z, small, children?.[0], fit);
    collect(facets, L, x, x1, z0, z, small, children?.[1], fit);
    collect(facets, L, x0, x, z, z1, small, children?.[2], fit);
    collect(facets, L, x, x1, z, z1, small, children?.[3], fit);
  }

  function clear(L) {
    fine.delete(L);
    coarse.delete(L);
    const old = laid.get(L);
    if (old) {
      remove(old);
      laid.delete(L);
    }
  }

  function place(L, facets, roots) {
    const list = [];
    for (const tile of facets)
      if (!groundTile(list, ...tile)) {
        // A driver can refuse an allocation even within the configured limit.
        // Keep the original collider live until a later edit can retry.
        remove(list);
        L.body.setCollisionGroups(L.group, L.mask);
        L.down = false;
        if (!failed++) console.warn('[Bellwater] Ground tile allocation refused, using original surface');
        return;
      }
    laid.set(L, list);
    if (roots && roots.length < facets.length) fine.set(L, roots);
    else if (facets.length > 1) coarse.add(L);
    if (!L.down) {
      L.body.setCollisionGroups(0, 0);
      L.down = true;
    }
  }

  function makeRoom(n) {
    while (used() + n > capacity) {
      if (fine.size) {
        const [land, roots] = fine.entries().next().value;
        clear(land);
        place(land, roots);
      } else if (coarse.size) {
        const land = coarse.values().next().value;
        clear(land);
        const { x0, x1, z0, z1 } = land;
        const plane = fitPlane(meadow, x0, x1, z0, z1);
        place(land, [surface(land, x0, x1, z0, z1, plane)]);
      } else return false;
      reductions++;
    }
    return true;
  }

  function restore(L) {
    if (!L.down) return;
    clear(L);
    L.body.setCollisionGroups(L.group, L.mask);
    L.down = false;
  }

  function altered(L) {
    for (let z = L.z0; z <= L.z1; z += 0.5)
      for (let x = L.x0; x <= L.x1; x += 0.5) if (Math.abs(meadow.dugAt(x, z)) > 0.05) return true;
    return false;
  }

  function rebuild(L, small, prepared) {
    const ready = small === 2 && prepared && prepared.revision === meadow.faultRevision();
    const sampled = ready ? null : sampler.begin(L);
    if (!ready && !(sampled ?? altered(L))) {
      restore(L);
      return 0;
    }
    const facets = [], roots = [], fit = sampled ? sampler.fit : direct;
    let moved = false;
    for (let z = L.z0; z < L.z1; z += cell)
      for (let x = L.x0; x < L.x1; x += cell) {
        let plane = ready ? prepared.fits.get(x / cell + ',' + z / cell) : undefined;
        if (plane === undefined) plane = fit(x, x + cell, z, z + cell);
        else prepared.jobs.used++;
        if (plane) moved = true;
        const root = surface(L, x, x + cell, z, z + cell, plane);
        roots.push(root);
        if (plane && plane.off > near && small < cell)
          collect(facets, L, x, x + cell, z, z + cell, Math.max(1, small), plane, fit);
        else facets.push(root);
      }
    if (!moved) {
      restore(L);
      return 0;
    }

    clear(L);
    if (makeRoom(facets.length)) place(L, facets, roots);
    else if (makeRoom(roots.length)) place(L, roots);
    else {
      // The last slot for this owner is guaranteed by the startup budget.
      const { x0, x1, z0, z1 } = L;
      place(L, [surface(L, x0, x1, z0, z1, fitPlane(meadow, x0, x1, z0, z1))]);
    }
    // A base formerly mortared to ground over a hole no longer has a footing.
    const s = structure;
    for (const i of s.weldsOf[L.i]) {
      if (!s.joints[i]) continue;
      const w = s.welds[i],
        k = w.a === L.i ? w.b : w.a,
        p = s.pieces[k];
      if (meadow.dugAt(p.pos[0], -p.pos[1]) < -0.12) s.release(k);
    }
    return roots.length;
  }

  return {
    rebuild,
    reset() {
      for (const L of laid.keys()) restore(L);
    },
    stats() {
      return { capacity, used: used(), active: laid.size, reductions, failed };
    },
  };
}
