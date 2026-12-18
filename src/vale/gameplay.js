// Bellwater arrival and sight tests, using live building and bridge collision.
import { BOUNDS } from './layout.js';
import { Vector3 } from 'three';

export function rolls(seed) {
  let n = seed >>> 0;
  return (lo = 0, hi = 1) => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return lo + (hi - lo) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Check the actual world after roads and structures. Ground-plane checks alone
// can put a wizard under a shop, halfway up a bank or inside a broken buttress.
export function createPlacement(world) {
  const { destruction } = world.vale;
  const { x0, x1, z0, z1 } = BOUNDS;
  // A bridge counts as open ground for arrivals, even where the
  // actual terrain below is underwater. Never mistake a house roof for a road.
  function bridgeAt(x, z) {
    for (const b of world.vale.roads?.bridges ?? []) {
      const u = x - b.x,
        v = z - b.z;
      if (Math.abs(u * b.dx + v * b.dz) < b.length / 2 && Math.abs(-u * b.dz + v * b.dx) < b.width / 2 - 0.48) return b;
    }
    return null;
  }
  function surface(x, z) {
    const p = new Vector3(x, world.ground(x, z), z);
    const bridge = bridgeAt(x, z);
    if (bridge && destruction?.floor) p.y = destruction.floor(x, z, bridge.deckY + 1, p.y);
    return p;
  }
  function sight(a, b, h = 1.66) {
    const eye = new Vector3(a.x, a.y + h, a.z);
    const dir = new Vector3(b.x, b.y + 1.12, b.z).sub(eye);
    const len = dir.length();
    if (len <= 0.01) return true;
    dir.multiplyScalar(1 / len);
    if (world.stoneRay?.(eye, dir, len) != null) return false;
    if (world.aim && !world.aim(eye, dir, len).none) return false;
    return true;
  }
  function legal(p, outdoor = true, radius = 0.52) {
    const { x, y, z } = p;
    if (!Number.isFinite(x + y + z) || x < x0 + 3 || z < z0 + 3 || x > x1 - 3 || z > z1 - 3) return false;
    if (y < (world.waterAt?.(x, z) ?? world.water) + 0.06) return false;
    for (const c of world.nearColliders?.(x, z, radius + 3) ?? world.colliders) {
      if (!c.tree?.down && (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + radius) ** 2) return false;
    }
    if (destruction?.canStand && !destruction.canStand(x, z, y, radius)) return false;
    if (outdoor) {
      const deck = bridgeAt(x, z);
      if (
        !deck &&
        Math.max(
          Math.abs(world.ground(x - 1, z) - y),
          Math.abs(world.ground(x + 1, z) - y),
          Math.abs(world.ground(x, z - 1) - y),
          Math.abs(world.ground(x, z + 1) - y),
        ) > 0.66
      )
        return false;
      if (world.stoneRay?.(new Vector3(x, y + 0.25, z), UP, 10) != null) return false;
    }
    const probe = p.clone();
    world.blockers?.(probe);
    return flat(probe, p) < 0.025;
  }
  const UP = new Vector3(0, 1, 0);
  return { legal, surface, sight };
}
