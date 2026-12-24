// WebGL sandbox. The Vale support graph owns all static pieces and rubble,
// including the parts exposed by an opening. Spells that need held pieces
// get a small visual pool, never a second set of invisible blocking boxes.
import { Vector3 } from 'three';
import { hullSphere } from './destruction-hull.js';
import { fallbackHistory } from './sandbox-fallback-history.js';
import { fallbackMotion } from './sandbox-fallback-motion.js';
import { fallbackRocks } from './sandbox-fallback-rocks.js';
import { fallbackFields } from './sandbox-fallback-fields.js';
import { fallbackBanks } from './sandbox-fallback-banks.js';
import { sector, stroke, trunk as makeTrunk } from './sandbox-fallback-cuts.js';

const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
// Doom can cover a 1,092 m square. Beyond a district, a linear pass over
// the authored pieces is cheaper than probing mostly empty 5 m grid cells.
const district = 160;
function sphere(p, c, r) {
  const x = c.x - p.x, y = c.y - p.y, z = c.z - p.z, a = p.ax;
  let outside = 0;
  for (let i = 0; i < 12; i += 4) {
    const gap = Math.abs(a[i] * x + a[i + 1] * y + a[i + 2] * z) - a[i + 3];
    if (gap > 0) outside += gap * gap;
  }
  return outside <= r * r && (!p.planes || hullSphere(p.planes, x, y, z, r));
}

export function createFallbackRuin(ctx) {
  const { destruction: model, world, vegetation } = ctx;
  model.finalize();
  model.bindNative?.(null);
  vegetation?.useFallback?.();
  const trunks = new WeakMap();
  for (const collider of world.colliders ?? []) {
    if (collider.tree && typeof collider.tree === 'object') trunks.set(collider.tree, collider);
  }
  const trunk = tree => makeTrunk(tree, trunks.get(tree));
  const motion = fallbackMotion(ctx);
  const rocks = fallbackRocks(ctx, motion);
  const trees = (c, r) => r >= district && world.trees ? world.trees
    : world.nearTrees?.(c.x, c.z, r) ?? world.trees ?? [];
  function fell(c, r, test, animate, origin = null, field = null) {
    const ids = [], delayed = peers?.size && animate ? [] : null;
    for (const tree of trees(c, r)) {
      if (!tree || tree.down || !test(tree)) continue;
      ids.push(tree.id);
      if (delayed) delayed.push(tree);
      else animate?.(trunk(tree));
    }
    const count = ids.length ? vegetation?.applyBreaks?.(ids, origin, field) ?? 0 : 0;
    // A guest's speculative cuts are suppressed. Only animate real falls.
    if (count && delayed) for (const tree of delayed) if (tree.down) animate(trunk(tree));
    return count;
  }
  function each(c, r, visit) {
    if (!(r >= 0) || !Number.isFinite(c.x + c.z + r)) return;
    if (r < district) {
      model.forEachNear(c.x, c.z, r, visit);
      if (rocks.active.size) rocks.model.forEachNear(c.x, c.z, r, visit);
      return;
    }
    const inside = p => Math.abs(c.x - p.x) <= r + p.px && Math.abs(c.z - p.z) <= r + p.pz;
    for (const p of model.parts.values()) if (!p.broken && p.solid && inside(p)) visit(p);
    for (const p of rocks.active.values()) if (!rocks.loose(p.rock) && inside(p)) visit(p);
  }
  function select(c, r, test) {
    const parts = [];
    each(c, r, p => {
      if (!p.fixed && test(p)) parts.push(p);
    });
    return parts;
  }
  // All direct cuts are resolved in a single structural transaction. The
  // exact touched list also drives secondary collapse and Time's undo.
  function detach(parts, origin = null, animate = null, field = null) {
    if (!parts.length) return 0;
    const ids = [];
    let count = 0;
    for (const p of parts) {
      if (p.rock != null) {
        if (!rocks.loose(p.rock)) {
          rocks.drop(p.rock, !!animate);
          animate?.(p);
          count++;
        }
      } else if (!p.broken && !p.fixed) ids.push(p.id);
    }
    if (!ids.length) return count;
    const direct = animate && new Set(ids);
    const observe = animate && model.onChange(changed => {
      // Preserve the spell's nearest-first ordering, then spend remaining
      // visual slots on pieces brought down by the lost supports.
      for (const id of ids) animate(model.parts.get(id));
      for (const id of changed) if (!direct.has(id)) animate(model.parts.get(id));
    });
    try {
      return count + model.fracture(ids, origin, field);
    } finally {
      observe?.();
    }
  }
  function blast(point, radius, power = 1) {
    if (!(radius > 0 && power > 0) || !Number.isFinite(point.x + point.y + point.z + radius)) return 0;
    if (!model.update) vegetation?.blast?.(point, radius, power);
    let n = model.blast(point, radius, power);
    if (rocks.active.size) rocks.model.forEachNear(point.x, point.z, radius, p => {
      if (sphere(p, point, radius)) {
        rocks.drop(p.rock);
        n++;
      }
    });
    return n;
  }
  function flatten(c, r) {
    return fell(c, r, t => flat(c, t) <= r, null, c);
  }
  const operations = { model, world, rocks, motion, each, select, detach, fell, flatten };
  const fields = fallbackFields(operations);
  let peers;
  function peerFields(seat = 1) {
    peers ??= new Map();
    const prefix = seat + ':';
    if (peers.has(prefix)) return peers.get(prefix).proxy;
    const peer = fallbackFields(operations, prefix);
    // Inherit all other operations, including room hooks installed after
    // this point. Only stateful fields need separate ownership.
    const proxy = Object.create(this, {
      squashTall: { get: () => peer.tall },
      pressTop: { get: () => peer.top },
    });
    const { orbit, fling, moon, moonBurst, twist, squashTake, squashTo, squashEnd, press } = peer.api;
    peers.set(prefix, { proxy, peer });
    return Object.assign(proxy, { orbit, fling, moon, moonBurst, twist, squashTake, squashTo, squashEnd, press });
  }
  const owner = channel => channel[1] === ':' ? peers?.get(channel.slice(0, 2))?.peer : fields;
  function clearFields() {
    fields.clear();
    peers?.forEach(({ peer }) => peer.clear());
  }
  function carryPieces(ids, channel, centre) {
    owner(channel)?.replay(ids, channel, centre);
  }
  function carryTrees(felled, channel, centre) {
    owner(channel)?.replay(felled, channel, centre, trunk);
  }
  const banks = fallbackBanks(operations);
  const history = fallbackHistory(ctx, rocks, motion, () => {
    motion.clear();
    clearFields();
    model.clearFlying?.();
  });
  function cleave(sheet) {
    const { eye, reach, slide, n, hang = true, shove = 1 } = sheet;
    const test = sector(sheet), cut = select(eye, reach, test);
    const animate = p => {
      const b = motion.take(p, hang ? 'cut' : '');
      if (!b) return;
      b.slide = new Vector3().copy(slide).multiplyScalar(0.44);
      b.lift = new Vector3().copy(n).multiplyScalar(0.83);
      b.v.copy(slide).multiplyScalar(2.8 * shove).addScaledVector(n, 0.95);
    };
    const pieces = detach(cut, null, animate);
    const treeCount = fell(eye, reach, t => test(trunk(t)), animate, eye);
    return { pieces, trees: treeCount, welds: cut.length };
  }
  function slash(a, b, wide = 0.35, speed = 6) {
    const mid = new Vector3().addVectors(a, b).multiplyScalar(0.5);
    const r = mid.distanceTo(a) + wide;
    const test = stroke(a, b, wide);
    const parts = select(mid, r, test);
    fell(mid, r + 0.7, t => test(trunk(t)), null, a);
    return detach(parts, { point: mid, radius: r, power: speed / 5, direct: parts.length });
  }
  function ray(o, d, max) {
    const stone = model.ray(o, d, max);
    if (!rocks.active.size) return stone;
    return rocks.model.ray(o, d, stone ?? max) ?? stone;
  }
  function block(feet) {
    model.block(feet);
    if (rocks.active.size) {
      rocks.model.block(feet);
      model.block(feet);
    }
  }
  function reset() {
    const mended = model.broken;
    clearFields();
    rocks.reset();
    motion.clear();
    model.reset();
    vegetation?.restoreDestroyed?.([]);
    history.reset();
    return { mended };
  }
  return {
    fallback: true, memory: history.memory,
    ...fields.api, ...banks, peerFields, carryPieces, carryTrees, ray, block, blast, slash, cleave, flatten, reset,
    rock: rocks.rock, keep: rocks.keep, drop: rocks.drop, loose: rocks.loose,
    hang: motion.hang,
    treeFall(tree, dx, dz) {
      const origin = dx || dz ? { x: tree.x - dx, z: tree.z - dz } : null;
      return vegetation?.applyBreaks?.([tree.id], origin) ?? 0;
    },
    heave: (x, z, r, options) => model.heave?.(x, z, r, options),
    touches(p, r, noRock = false) {
      return model.touches(p, r) || (!noRock && rocks.active.size > 0 && rocks.model.touches(p, r));
    },
    someNear(c, r) {
      let count = 0, pick = null;
      each(c, r, p => {
        if (!p.fixed && flat(p, c) <= r && Math.random() * ++count < 1) pick = { x: p.x, y: p.y, z: p.z };
      });
      return pick;
    },
    near(x, z, r) {
      let yes = false;
      each({ x, z }, r, p => {
        const dx = Math.max(0, Math.abs(x - p.x) - p.px);
        const dz = Math.max(0, Math.abs(z - p.z) - p.pz);
        if (dx * dx + dz * dz <= r * r) yes = true;
      });
      return yes;
    },
    erase(c, r) { return detach(select(c, r, p => sphere(p, c, r))); },
    get count() { return model.count + rocks.active.size; },
    get broken() { return model.broken; },
    get fallen() { return model.broken; },
    get held() { return motion.held; },
    get asleep() { return !motion.live.length && (model.asleep ?? true); },
    get treesDown() { return vegetation?.destroyedIds?.().length ?? 0; },
    get squashTall() { return fields.tall; },
    get pressTop() { return fields.top; },
    get behind() { return 0; },
    stats() {
      return { ...model.stats?.(), fallback: true, carried: motion.held, moving: motion.live.length,
        capacity: motion.limit(), rocks: rocks.active.size };
    },
    update(dt, camera = ctx.camera) {
      const elapsed = history.memory.replay ? 0 : Math.min(0.1, Math.max(0, dt));
      if (history.memory.replay) history.seek();
      else if (elapsed > 0) history.moved();
      rocks.update();
      motion.update(elapsed);
      model.update?.(elapsed, camera);
    },
    dispose() {
      history.dispose();
      rocks.dispose();
      motion.dispose();
    },
  };
}
