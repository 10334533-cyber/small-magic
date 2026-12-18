// Earth can opt into real pillars instead of dragons. The small, independent
// collision grid uses the same hull and query routines as the static town.
// Keep ephemeral IDs out of the town manifest and its damage history.
import { Color, CylinderGeometry, Quaternion, Vector3 } from 'three';
import { createStructureModel } from './destruction-model.js';

const limit = 420, up = new Vector3(0, 1, 0);
const size = new Vector3(2.1, 2.5, 2.1);

export function fallbackRocks(ctx, motion) {
  const { world } = ctx;
  const model = createStructureModel(ctx), { index, place } = model.collisionGrid;
  const active = new Map(), pending = new Set(), direction = new Vector3(), q = new Quaternion();
  let next = 0, dirty = false, changed = true, geometry, batch;
  const walk = world.walk, ceiling = world.ceiling;
  function onRock(x, z, y) {
    const ground = walk ? walk.call(world, x, z, y) : world.ground(x, z);
    return active.size ? model.floor(x, z, y, ground) : ground;
  }
  function underRock(x, z, y) {
    const roof = ceiling?.call(world, x, z, y) ?? Infinity;
    return active.size ? Math.min(roof, model.ceiling(x, z, y)) : roof;
  }
  function insert(k, x, y, z, angle) {
    const slot = k % limit;
    const id = 'rock/' + slot;
    let p = model.parts.get(id);
    if (!p) {
      geometry ??= new CylinderGeometry(0.5, 0.5, 1, 7);
      model.add({ id, x, y, z, w: size.x, h: size.y, d: size.z, geometry,
        role: 'pillar', mat: 'stone', quaternion: angle });
      p = model.parts.get(id);
      p.color = new Color(0x927d68).multiplyScalar(0.82 + (slot * 43 % 19) * 0.021);
    } else {
      pending.delete(p);
      place(p, x, y, z, angle, p.hull);
    }
    p.rock = k;
    active.set(slot, p);
    dirty = changed = true;
  }
  function rock(p, d) {
    if (!Number.isFinite(p.x + p.y + p.z + d.x + d.y + d.z)) return -1;
    direction.copy(d);
    if (direction.lengthSq() < 1e-9) direction.copy(up);
    q.setFromUnitVectors(up, direction.normalize());
    insert(next, p.x, p.y, p.z, q);
    return next++;
  }
  function lookup(k) {
    const p = active.get(k % limit);
    return p && p.rock === k ? p : null;
  }
  // Earth calls keep immediately after hitting a wall. Remove contact now
  // and defer the fall until the end of the simulation tick.
  function drop(k, carried = false) {
    const p = lookup(k);
    if (!p || pending.has(p)) return;
    index(p, false);
    p.carried = carried;
    pending.add(p);
    dirty = changed = true;
  }
  function keep(k) {
    const p = lookup(k);
    if (p && pending.delete(p)) {
      index(p);
      dirty = changed = true;
    }
  }
  function loose(k) {
    const p = lookup(k);
    return !p || pending.has(p);
  }
  function update() {
    if (!dirty) return;
    dirty = false;
    for (const p of pending) {
      active.delete(p.rock % limit);
      if (p.carried) continue;
      const b = motion.take(p, '');
      if (b) b.v.set(Math.cos(b.angle) * 3, 2, Math.sin(b.angle) * 3);
    }
    pending.clear();
    if (active.size) batch ??= motion.batch(geometry, limit, 'Earth pillars');
    if (!batch) return;
    let i = 0;
    for (const p of active.values()) {
      batch.put(i++, p, q.fromArray(p.quaternion), size, p.color, 'stone');
    }
    batch.show(i);
  }
  let saved;
  function record() {
    if (!changed) return saved;
    const data = new Float32Array((active.size - pending.size) * 8);
    let i = 0;
    for (const p of active.values()) {
      if (pending.has(p)) continue;
      data[i++] = p.rock;
      data[i++] = p.x;
      data[i++] = p.y;
      data[i++] = p.z;
      data.set(p.quaternion, i);
      i += 4;
    }
    changed = false;
    return saved = { next, data };
  }
  function seek(state) {
    if (!changed && saved === state) return;
    reset();
    const { data } = state;
    next = state.next;
    for (let i = 0; i < data.length; i += 8)
      insert(data[i], data[i + 1], data[i + 2], data[i + 3], q.fromArray(data, i + 4).normalize());
    update();
    saved = state;
    changed = false;
  }
  function reset() {
    for (const p of active.values()) index(p, false);
    active.clear();
    pending.clear();
    next = 0;
    dirty = false;
    changed = true;
    batch?.show(0);
  }
  world.walk = onRock;
  world.ceiling = underRock;
  return {
    model, active, limit, rock, drop, keep, loose, record, seek, update, reset,
    get next() { return next; },
    dispose() {
      reset();
      if (world.walk === onRock) world.walk = walk;
      if (world.ceiling === underRock) world.ceiling = ceiling;
      if (batch) batch.dispose();
      else geometry?.dispose();
    },
  };
}
