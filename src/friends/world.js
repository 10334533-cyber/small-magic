// Bellwater's fallback solver decides all breaks on the host. Part names are
// stable and sorted by the map, so even the entire town fits in one message.
// Digs are deterministic but additive. Keep their original double precision
// arguments in order, never their precomputed plans or GPU buffers.
import { Vector3 } from 'three';

const coords = a => Array.isArray(a) && a.length === 2 && a.every(n => Number.isFinite(n) && Math.abs(n) <= 2048);
const positive = (n, max) => Number.isFinite(n) && n > 0 && n <= max;
const quiet = { spawn() {} };
const fieldNames = ['orbit', 'moon', 'twist', 'press'];

function fieldLabel(field) {
  const c = field?.centre;
  return c && [field.channel, c.x, c.y, c.z];
}

function carriedField(a) {
  if (!Array.isArray(a) || a.length !== 4 || typeof a[0] !== 'string' ||
      !a.slice(1).every(n => Number.isFinite(n) && Math.abs(n) < 2048)) return null;
  // The host's local field is the guest's replica, and vice versa.
  const peer = a[0].startsWith('peer:'), kind = peer ? a[0].slice(5) : a[0];
  return fieldNames.includes(kind) ? { channel: peer ? kind : 'peer:' + kind, centre: new Vector3().fromArray(a, 1) } : null;
}

function terrainCommand(key, args) {
  if (key === 'cap') {
    // A high cut can lift the entire top of a hill. In particular Shrine
    // makes randomized cuts, so replay the host's actual plane and sector.
    const [{ eye, n, e1, e2, slide, theta, reach }] = args;
    return [key, theta, reach, ...[eye, n, e1, e2, slide].flatMap(v => v.toArray())];
  }
  if (key === 'fault') {
    const [plan, p, dir] = args;
    return [key, p.x, p.z, dir.x, dir.z, plan.spring];
  }
  if (key === 'dig') {
    const [x, z, r, depth, { lip = .17 * depth, rays = 1, spread = 2.4 } = {}] = args;
    return [key, x, z, r, depth, lip, rays, spread];
  }
  if (key === 'gash') {
    const [points, width, depth, { lip = .16 * depth, relay = true } = {}] = args;
    return [key, points.map(([x, z]) => [x, z]), width, depth, lip, relay];
  }
  if (key === 'sweep') {
    const [p, radius, dir] = args;
    // The skyline layer only exists outside the playable area.
    if (Math.abs(p.x) + radius < 320 && Math.abs(p.z) + radius < 288) return;
    return [key, p.x, p.y, p.z, radius, dir.x, dir.z];
  }
  if (key === 'carve' && Math.max(Math.abs(args[0] - .25), Math.abs(args[1] - .25)) + args[2] <= 320) return;
  return [key, ...args];
}

function replay(command, edits) {
  if (!Array.isArray(command)) return;
  const [key, ...args] = command;
  if (key === 'gash') {
    const [points, width, depth, lip, relay] = args;
    if (Array.isArray(points) && points.length >= 2 && points.length <= 128 && points.every(coords) &&
        positive(width, 24) && positive(depth, 20) && Number.isFinite(lip) && Math.abs(lip) < 20)
      edits.gash(points, width, depth, { lip, relay: relay !== false });
    return;
  }
  if (!args.every(n => Number.isFinite(n) && Math.abs(n) <= 2048)) return;
  if (key === 'cap') {
    const [theta, reach] = args;
    if (args.length !== 17 || !positive(reach, 128) || Math.abs(theta) > Math.PI) return;
    const [eye, n, e1, e2, slide] = [2,5,8,11,14].map(i => new Vector3().fromArray(args, i));
    if ([n, e1, e2].every(v => Math.abs(v.length() - 1) < .01)) edits.cap?.({ eye, n, e1, e2, slide, theta, reach });
    return;
  }
  if (key === 'fault') {
    const [x, z, dx, dz, spring] = args;
    if (args.length === 5 && Math.abs(Math.hypot(dx, dz) - 1) < .001) edits.trench(x, z, dx, dz, spring);
    return;
  }
  if (key === 'sweep') {
    const [x, y, z, radius, dx, dz] = args;
    if (args.length === 6 && positive(radius, 128)) edits.sweep?.({ x, y, z }, radius, { x: dx, z: dz }, quiet);
    return;
  }
  if (key === 'scour') {
    const [x, z, inner, outer, far] = args;
    if (args.length === 5 && inner >= 0 && inner < outer && positive(outer, 128) && positive(far, 128))
      edits.scour?.(x, z, inner, outer, far);
    return;
  }
  const [x, z, r, depth, lip, rays, spread] = args;
  if (!positive(r, 128)) return;
  if (key === 'dig' && args.length === 7 && r <= 48 && positive(depth, 20) && positive(spread, 3)) {
    edits.dig(x, z, r, depth, { lip, rays, spread });
  } else if (key === 'carve' && positive(depth, 20)) edits.carve?.(x, z, r, depth);
  else if (key === 'bare' || key === 'boil' || key === 'unboil') edits[key](x, z, r);
}

export function createSharedWorld({ host, vale, world, ruin, send }) {
  const { destruction: model, vegetation } = vale;
  const names = model.ids();
  const index = host && new Map(names.map((name, i) => [name, i]));
  const undo = [], journal = [], pending = [], edits = {};
  let cursor = 0, treeCount = 0, revision = vegetation.revision, disposed = false, resetting = false;
  function replace(object, key, fn) {
    const prior = Object.getOwnPropertyDescriptor(object, key);
    object[key] = fn;
    undo.push(() => {
      if (object[key] !== fn) return;
      if (prior) Object.defineProperty(object, key, prior);
      else delete object[key];
    });
  }
  function watch(object, key) {
    if (!object?.[key]) return;
    const edit = edits[key] = object[key].bind(object);
    replace(object, key, (...args) => {
      if (resetting) return edit(...args);
      if (!host) return 0;
      const result = edit(...args);
      const command = (key === 'cap' || key === 'scour') && !result ? null : terrainCommand(key, args);
      if (command) journal.push(command);
      return result;
    });
  }
  for (const key of ['dig', 'gash', 'bare', 'boil', 'unboil', 'scour']) watch(world, key);
  watch(world, 'fault');
  watch(world, 'cap');
  edits.trench = (x, z, dx, dz, spring) => {
    if (!edits.fault) return;
    edits.fault(world.planFault({ x, z }, { x: dx, z: dz }, null, spring));
    world.tellDug(1, 2, true);
  };
  watch(world.hills, 'carve');
  watch(world.woods, 'sweep');

  const fell = vegetation.applyBreaks.bind(vegetation);
  function collectTrees(carry) {
    if (revision === vegetation.revision) return;
    revision = vegetation.revision;
    const trees = vegetation.destroyedIds();
    if (trees.length > treeCount) pending.push({ trees: trees.slice(treeCount), carry });
    treeCount = trees.length;
  }
  let lifting;
  if (host) {
    // onChange carries the impact, onBreak restricts forwarding to local
    // damage. Copy the position now since spells reuse their vectors.
    let impact, carry;
    // Gravity spells remove an exact set of structural parts every time
    // they pick up debris. Send only the field and its centre alongside
    // those IDs. Both sides animate their own bounded pool of loose pieces.
    const fracture = model.fracture.bind(model);
    replace(model, 'fracture', (ids, origin, field) => {
      const before = carry;
      carry = fieldLabel(field);
      try { return fracture(ids, origin); }
      finally { carry = before; }
    });
    // Keep trees already felled by an impact out of the next field's pull.
    replace(vegetation, 'applyBreaks', (ids, origin, field) => {
      if (field) collectTrees();
      const count = fell(ids, origin);
      if (field && count) collectTrees(fieldLabel(field));
      return count;
    });
    undo.push(model.onChange((_, hit) => {
      impact = hit?.point && [hit.point.x, hit.point.y, hit.point.z, hit.radius, hit.power];
    }));
    undo.push(model.onBreak(ids => pending.push({ parts: ids.map(id => index.get(id)), impact, carry })));
  } else {
    // Both seats cast for immediate visual feedback. Keep heave, dust,
    // aim and collision queries live, but never decide damage on a guest.
    function suppress(object, ...keys) {
      for (const key of keys) {
        const original = object[key];
        replace(object, key, (...args) => resetting ? original.apply(object, args) : 0);
      }
    }
    suppress(ruin, 'blast', 'treeFall', 'flatten', 'erase');
    suppress(model, 'blast', 'fracture');
    suppress(vegetation, 'blast', 'applyBreaks');
    // Only animate IDs that actually changed, even on duplicate delivery.
    undo.push(model.onChange(ids => {
      if (lifting) ruin.carryPieces?.(ids, lifting.channel, lifting.centre);
    }));
  }

  // Ice changes the walkable water surface. Share frost, growth and scorch
  // marks through Time's cell hook, including bolts that melt ice directly.
  // Flames still flicker locally. Only send the settled burn, not every tick.
  const state = world.state, changed = state.changed;
  const marks = new Uint32Array(state.data.length / 4), dirty = new Set();
  const cellStride = 2 ** 24;
  replace(state, 'changed', i => {
    if (!resetting && i >= 0) {
      const at = i * 4;
      if (host) {
        const mark = state.data[at] | (state.data[at + 1] << 8) | (state.data[at + 3] << 16);
        if (marks[i] !== mark && (!state.data[at + 2] || state.data[at] === 255 || (marks[i] ^ mark) >= 256)) {
          marks[i] = mark;
          dirty.add(i);
        }
      } else {
        state.data[at] = marks[i] & 255;
        state.data[at + 1] = (marks[i] >> 8) & 255;
        state.data[at + 3] = marks[i] >> 16;
      }
    }
    changed?.(i);
  });

  let delay = 0;
  function drained() {
    return !pending.length && !dirty.size && cursor === journal.length && revision === vegetation.revision;
  }
  function flush(dt = Infinity) {
    if (!host || disposed || resetting) return;
    // Two gravity spells and a sustained beam can produce many fractures
    // per frame. Batch them in order without losing individual impacts.
    delay = Math.max(0, delay - dt);
    if (delay > 0 || drained()) return;
    delay = 1 / 30;
    collectTrees();
    // The link is ordered. Keep an unsent prefix until the socket accepts
    // it, or replace it with a fresh snapshot after a disconnect.
    while (pending.length) {
      let count = 1;
      if (!pending[0].full) {
        let ids = pending[0].parts?.length || pending[0].trees?.length || 0;
        while (count < pending.length && count < 64) {
          ids += pending[count].parts?.length || pending[count].trees?.length || 0;
          if (ids > 6400) break;
          count++;
        }
      }
      if (send(count === 1 ? pending[0] : { changes: pending.slice(0, count) }) === false) return;
      pending.splice(0, count);
    }
    while (cursor < journal.length) {
      let end = cursor, bytes = 0;
      while (end < journal.length && bytes < 48000 && end - cursor < 128) {
        bytes += JSON.stringify(journal[end++]).length + 1;
      }
      if (send({ from: cursor, terrain: journal.slice(cursor, end) }) === false) return;
      cursor = end;
    }
    while (dirty.size) {
      const cells = [];
      for (const i of dirty) {
        marks[i] = (marks[i] & 0xffff00) | state.data[i * 4];
        cells.push(i * cellStride + marks[i]);
        if (cells.length === 4096) break;
      }
      if (send({ cells }) === false) return;
      for (const word of cells) dirty.delete(Math.floor(word / cellStride));
    }
  }

  function snapshot() {
    if (!host || disposed || resetting) return;
    pending.length = cursor = 0;
    revision = vegetation.revision;
    const trees = vegetation.destroyedIds();
    treeCount = trees.length;
    pending.push({ full: true, parts: model.snapshot().broken.map(id => index.get(id)), trees });
    for (let i = 0; i < marks.length; i++) if (marks[i] || state.data[i * 4]) dirty.add(i);
    flush();
  }

  function applyDamage(m) {
    if (Array.isArray(m.parts) && m.parts.length <= names.length &&
        m.parts.every(i => Number.isInteger(i) && i >= 0 && i < names.length)) {
      const ids = m.parts.map(i => names[i]);
      if (m.full) model.applySnapshot({ v: 1, broken: ids });
      else {
        lifting = carriedField(m.carry);
        let changed;
        try { changed = model.applyBreaks(ids); }
        finally { lifting = null; }
        if (changed && Array.isArray(m.impact) && m.impact.length === 5 && m.impact.every(Number.isFinite)) {
          const [x, y, z, radius, power] = m.impact;
          if (positive(radius, 128) && positive(power, 64)) model.flying?.collapse(ids, model.parts, { point: { x, y, z }, radius, power });
        }
      }
    }
    if (Array.isArray(m.trees) && m.trees.length <= world.trees.length && m.trees.every(Number.isInteger)) {
      if (m.full) vegetation.restoreDestroyed(m.trees);
      else {
        const field = carriedField(m.carry);
        const fresh = field && Array.from(new Set(m.trees), i => world.trees[i]).filter(t => t && !t.down);
        if (fell(m.trees) && field) ruin.carryTrees?.(fresh, field.channel, field.centre);
      }
    }
  }

  function receive(m) {
    if (host || disposed || resetting || !m) return;
    if (Array.isArray(m.terrain) && Number.isSafeInteger(m.from) && m.from >= 0 &&
        m.from <= cursor && m.terrain.length <= 128) {
      for (let i = cursor - m.from; i < m.terrain.length; i++) {
        replay(m.terrain[i], edits);
        cursor++;
      }
    }
    if (Array.isArray(m.changes) && m.changes.length <= 64) {
      for (const change of m.changes) if (change && !change.full) applyDamage(change);
    } else applyDamage(m);
    if (Array.isArray(m.cells) && m.cells.length <= 4096) {
      for (const word of m.cells) {
        if (!Number.isInteger(word) || word < 0 || word >= marks.length * cellStride) continue;
        const i = Math.floor(word / cellStride), at = i * 4;
        marks[i] = word & 0xffffff;
        state.data[at] = word & 255;
        state.data[at + 1] = (marks[i] >> 8) & 255;
        state.data[at + 3] = marks[i] >> 16;
        changed?.(i);
      }
      state.touch();
    }
  }

  function reset(restore) {
    resetting = true;
    try {
      return restore?.();
    } finally {
      journal.length = pending.length = cursor = treeCount = 0;
      revision = vegetation.revision;
      dirty.clear();
      marks.fill(0);
      delay = 0;
      resetting = false;
    }
  }
  function dispose() {
    disposed = true;
    for (const restore of undo.splice(0)) restore();
    reset();
  }
  return { receive, flush, snapshot, reset, dispose, get drained() { return drained(); } };
}
