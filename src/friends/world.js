// Bellwater's fallback solver decides all breaks on the host. Part names are
// stable and sorted by the map, so even the entire town fits in one message.
// Digs are deterministic but additive. Keep their original double precision
// arguments in order, never their precomputed plans or GPU buffers.
import { Vector3 } from 'three';

const coords = a => Array.isArray(a) && a.length === 2 && a.every(n => Number.isFinite(n) && Math.abs(n) <= 2048);
const positive = (n, max) => Number.isFinite(n) && n > 0 && n <= max;
const quiet = { spawn() {} };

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
      const command = key === 'cap' && !result ? null : terrainCommand(key, args);
      if (command) journal.push(command);
      return result;
    });
  }
  for (const key of ['dig', 'gash', 'bare', 'boil', 'unboil']) watch(world, key);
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
  if (host) {
    // onChange carries the impact, onBreak restricts forwarding to local
    // damage. Copy the position now since spells reuse their vectors.
    let impact;
    undo.push(model.onChange((_, hit) => {
      impact = hit?.point && [hit.point.x, hit.point.y, hit.point.z, hit.radius, hit.power];
    }));
    undo.push(model.onBreak(ids => pending.push({ parts: ids.map(id => index.get(id)), impact })));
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
  }

  // Ice changes the walkable water surface. Track frost and growth through
  // Time's cell hook, including bolts that melt ice directly. Flames simulate
  // locally, but a late join also gets the charred ground under the fire.
  const state = world.state, changed = state.changed;
  const marks = new Uint16Array(state.data.length / 4), dirty = new Set();
  const cellStride = 2 ** 24;
  replace(state, 'changed', i => {
    if (!resetting && i >= 0) {
      const at = i * 4;
      if (host) {
        const mark = state.data[at + 1] | (state.data[at + 3] << 8);
        if (marks[i] !== mark) {
          marks[i] = mark;
          dirty.add(i);
        }
      } else {
        state.data[at + 1] = marks[i] & 255;
        state.data[at + 3] = marks[i] >> 8;
      }
    }
    changed?.(i);
  });

  let markDelay = 0;
  function flush(dt = Infinity) {
    if (!host || disposed || resetting) return;
    markDelay = Math.max(0, markDelay - dt);
    if (revision !== vegetation.revision) {
      revision = vegetation.revision;
      const trees = vegetation.destroyedIds();
      if (trees.length > treeCount) pending.push({ trees: trees.slice(treeCount) });
      treeCount = trees.length;
    }
    // The link is ordered. Keep an unsent prefix until the socket accepts
    // it, or replace it with a fresh snapshot after a disconnect.
    while (pending.length) {
      if (send(pending[0]) === false) return;
      pending.shift();
    }
    while (cursor < journal.length) {
      let end = cursor, bytes = 0;
      while (end < journal.length && bytes < 48000 && end - cursor < 128) {
        bytes += JSON.stringify(journal[end++]).length + 1;
      }
      if (send({ from: cursor, terrain: journal.slice(cursor, end) }) === false) return;
      cursor = end;
    }
    // A held Frost beam can update the same cells at 240 Hz. Coalesce
    // those edits before the link and the guest's state texture upload.
    if (markDelay > 0 || !dirty.size) return;
    while (dirty.size) {
      const cells = [];
      for (const i of dirty) {
        cells.push(i * cellStride + marks[i] * 256 + state.data[i * 4]);
        if (cells.length === 4096) break;
      }
      if (send({ cells }) === false) return;
      for (const word of cells) dirty.delete(Math.floor(word / cellStride));
    }
    markDelay = 1 / 30;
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

  function receive(m) {
    if (host || disposed || resetting || !m) return;
    if (Array.isArray(m.terrain) && Number.isSafeInteger(m.from) && m.from >= 0 &&
        m.from <= cursor && m.terrain.length <= 128) {
      for (let i = cursor - m.from; i < m.terrain.length; i++) {
        replay(m.terrain[i], edits);
        cursor++;
      }
    }
    if (Array.isArray(m.parts) && m.parts.length <= names.length &&
        m.parts.every(i => Number.isInteger(i) && i >= 0 && i < names.length)) {
      const ids = m.parts.map(i => names[i]);
      if (m.full) model.applySnapshot({ v: 1, broken: ids });
      else if (model.applyBreaks(ids) && Array.isArray(m.impact) && m.impact.length === 5 && m.impact.every(Number.isFinite)) {
        const [x, y, z, radius, power] = m.impact;
        if (positive(radius, 128) && positive(power, 64)) model.flying?.collapse(ids, model.parts, { point: { x, y, z }, radius, power });
      }
    }
    if (Array.isArray(m.trees) && m.trees.length <= world.trees.length && m.trees.every(Number.isInteger)) {
      if (m.full) vegetation.restoreDestroyed(m.trees);
      else fell(m.trees);
    }
    if (Array.isArray(m.cells) && m.cells.length <= 4096) {
      for (const word of m.cells) {
        if (!Number.isInteger(word) || word < 0 || word >= marks.length * cellStride) continue;
        const i = Math.floor(word / cellStride), at = i * 4;
        marks[i] = (word >>> 8) & 65535;
        state.data[at] = word & 255;
        state.data[at + 1] = marks[i] & 255;
        state.data[at + 3] = marks[i] >> 8;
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
      markDelay = 0;
      resetting = false;
    }
  }
  function dispose() {
    disposed = true;
    for (const restore of undo.splice(0)) restore();
    reset();
  }
  return { receive, flush, snapshot, reset, dispose };
}
