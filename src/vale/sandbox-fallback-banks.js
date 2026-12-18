import { bankForces } from '../rift-jobs.js';

// Rift's planner expects the native solver's X, -Z, Y coordinates. Preserve
// its immutable impact bins, worker and catch-up schedule. Broken structures
// are excluded at snapshot time and checked again as each strip arrives.
export function fallbackBanks({ model, rocks, motion, detach, fell }) {
  const permanent = [...model.parts.values()].filter(p => p.solid && !p.fixed);
  const count = permanent.length + rocks.limit;
  let sizes, positions;
  function bankSizes() {
    if (!sizes) {
      sizes = new Float64Array(count * 3);
      for (let i = 0; i < count; i++) {
        const p = permanent[i];
        sizes[i * 3] = p?.w ?? 2.1;
        sizes[i * 3 + 1] = p?.d ?? 2.1;
        sizes[i * 3 + 2] = p?.h ?? 2.5;
      }
    }
    return sizes;
  }
  function bankSnapshot(origin, forward, planner) {
    positions ??= new Float32Array(count * 3);
    const handles = [];
    for (let i = 0; i < count; i++) {
      const p = permanent[i] ?? rocks.active.get(i - permanent.length);
      if (!p || p.broken || (p.rock != null && rocks.loose(p.rock))) {
        // Behind the first strip in every direction. Keep the worker's
        // entire typed array finite even when only a few pillars exist.
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = -origin.z;
        positions[i * 3 + 2] = origin.y;
        continue;
      }
      positions[i * 3] = p.x;
      positions[i * 3 + 1] = -p.z;
      positions[i * 3 + 2] = p.y;
      if (p.rock != null) handles[i - permanent.length] = p.rock;
    }
    let read;
    if (planner?.banks) read = planner.banks(positions, origin, forward);
    else {
      const bins = bankForces(positions, bankSizes(), origin, forward);
      read = i => bins[i];
    }
    return Object.assign(i => read(i), { rocks: handles });
  }
  function crushStrip(origin, forward, lo, hi, energy, forces, handles) {
    const close = { x: origin.x + forward.x * (lo + hi) / 2, z: origin.z + forward.z * (lo + hi) / 2 };
    fell(close, 56, tree => {
      const x = tree.x - origin.x, z = tree.z - origin.z;
      const d = x * forward.x + z * forward.z;
      const side = z * forward.x - x * forward.z;
      return d >= lo && d < hi && Math.abs(side) <= Math.min(54, 12 + d);
    });
    if (!forces?.length) return 0;
    const parts = [], impulses = new Map();
    for (let i = 0; i < forces.length; i += 8) {
      const k = forces[i], slot = k - permanent.length;
      const p = permanent[k] ?? rocks.active.get(slot);
      if (!p || p.broken || (handles && p.rock != null && p.rock !== handles[slot])) continue;
      parts.push(p);
      impulses.set(p, i);
    }
    return detach(parts, null, p => {
      const b = motion.take(p, '');
      if (!b) return;
      const i = impulses.get(p);
      if (i == null) return; // The supports failed after direct contact.
      const across = forces[i + 1] * energy * forces[i + 2];
      const along = 2.8 + (b.factor - 0.5) * 6 * forces[i + 4];
      const lift = (forces[i + 3] + b.factor * 9 * forces[i + 4] - forces[i + 5]) * forces[i + 6];
      b.v.set(-forward.z * across + forward.x * along, lift, forward.x * across + forward.z * along);
      b.spin *= forces[i + 7];
    });
  }
  return {
    bankGrid: () => ({ cell: 4, near: 0.05 }),
    bankSizes, bankSnapshot, crushStrip,
    wakeBank() {
      // Nothing sleeps in the static solver. Preallocate the single cast's
      // transfer buffer while the banks are rising, before the impact.
      positions ??= new Float32Array(count * 3);
    },
    crushBank(origin, forward, lo, hi, snapshot, energy, strip) {
      const read = snapshot ?? bankSnapshot(origin, forward);
      return crushStrip(origin, forward, lo, hi, energy, read(strip), read.rocks);
    },
  };
}
