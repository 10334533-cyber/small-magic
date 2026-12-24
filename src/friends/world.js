// Bellwater's fallback solver decides all breaks on the host. Part names are
// stable and sorted by the map, so even the entire town fits in one message.
// Digs are deterministic but additive. Keep their original double precision
// arguments in order, never their precomputed plans or GPU buffers.
import { Vector3 } from 'three';

const coords = a => Array.isArray(a) && a.length === 2 && a.every(n => Number.isFinite(n) && Math.abs(n) <= 2048);
const positive = (n, max) => Number.isFinite(n) && n > 0 && n <= max;
const quiet = { spawn() {} };
const fieldNames = ['orbit', 'moon', 'twist', 'press'];

// Within a row, scorch, ice and growth usually affect one channel.
// Use a 24-bit starting cell followed by 3 channel flags + 5 run bits.
// Omitted channels are zeroes, including marks cleared by later spells.
const maxCells = 3072;
function packCells(indices, marks, data) {
  const bytes = [];
  for (let at = 0; at < indices.length;) {
    const first = indices[at];
    let n = 0, channels = 0;
    do {
      const i = first + n++;
      marks[i] = (marks[i] & 0xffff00) | data[i * 4];
      channels |= marks[i];
    } while (n < 32 && indices[at + n] === first + n);
    const burn = channels & 255, frost = channels & 0xff00, bloom = channels & 0xff0000;
    const flags = (burn ? 32 : 0) | (frost ? 64 : 0) | (bloom ? 128 : 0);
    bytes.push(first >> 16, first >> 8 & 255, first & 255, flags | (n - 1));
    while (n--) {
      const mark = marks[indices[at++]];
      if (burn) bytes.push(mark & 255);
      if (frost) bytes.push(mark >> 8 & 255);
      if (bloom) bytes.push(mark >> 16);
    }
  }
  return btoa(String.fromCharCode(...bytes));
}

function unpackCells(cells, marks, state, changed) {
  if (typeof cells !== 'string' || cells.length > 7 * maxCells * 4 / 3) return;
  let bytes;
  try { bytes = atob(cells); } catch { return; }
  let count = 0;
  for (let p = 0; p < bytes.length;) {
    if (p + 4 > bytes.length) return;
    let i = bytes.charCodeAt(p++) * 65536 + bytes.charCodeAt(p++) * 256 + bytes.charCodeAt(p++);
    const header = bytes.charCodeAt(p++), n = (header & 31) + 1;
    const width = (header >> 5 & 1) + (header >> 6 & 1) + (header >> 7);
    count += n;
    const end = i + n;
    if (end > marks.length || count > maxCells || p + width * n > bytes.length) return;
    for (; i < end; i++) {
      const at = i * 4;
      const burn = state.data[at] = header & 32 ? bytes.charCodeAt(p++) : 0;
      const frost = state.data[at + 1] = header & 64 ? bytes.charCodeAt(p++) : 0;
      const bloom = state.data[at + 3] = header & 128 ? bytes.charCodeAt(p++) : 0;
      marks[i] = burn | (frost << 8) | (bloom << 16);
      changed?.(i);
    }
  }
  state.touch();
}

function fieldLabel(field) {
  const c = field?.centre;
  if (!c) return;
  const tag = field.channel;
  const remote = tag[1] === ':';
  const seat = remote ? Number(tag[0]) : 0;
  const kind = fieldNames.indexOf(remote ? tag.slice(2) : tag);
  if (kind >= 0) return [seat * fieldNames.length + kind, c.x, c.y, c.z];
}

function carriedField(a, mine) {
  if (!Array.isArray(a) || a.length !== 4 || !Number.isInteger(a[0]) || a[0] < 0 || a[0] >= 4 * fieldNames.length ||
      !a.slice(1).every(n => Number.isFinite(n) && Math.abs(n) < 2048)) return null;
  // The host is seat zero on every screen. Only the owner uses the bare
  // channel. With an unnumbered two-seat replica there is only one peer.
  const seat = Math.floor(a[0] / fieldNames.length);
  const current = typeof mine === 'function' ? mine() : mine;
  const prefix = seat === (current ?? 1) ? '' : (current == null ? 1 : seat) + ':';
  return { channel: prefix + fieldNames[a[0] % fieldNames.length], centre: new Vector3().fromArray(a, 1) };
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

export function createSharedWorld({ host, mine, vale, world, ruin, send }) {
  const { destruction: model, vegetation } = vale;
  const names = model.ids();
  const index = host && new Map(names.map((name, i) => [name, i]));
  const undo = [], journal = [], pending = [], snapshots = new Map(), edits = {};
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
    return !host || (!snapshots.size && !pending.length && !dirty.size &&
      cursor === journal.length && revision === vegetation.revision);
  }
  function terrainPacket(from, limit) {
    let end = from, bytes = 0;
    while (end < limit && bytes < 12000 && end - from < 128) {
      bytes += JSON.stringify(journal[end++]).length + 1;
    }
    return { from, terrain: journal.slice(from, end) };
  }
  // Each arrival has its own prefix of the terrain journal. Avoid moving
  // existing clients' cursors, even if a second player joins during replay.
  function replaySnapshot(to, snap) {
    if (snap.full) {
      if (send(snap.full, to) === false) return false;
      snap.full = null;
    }
    while (snap.at < snap.limit) {
      const part = terrainPacket(snap.at, snap.limit);
      if (send(part, to) === false) return false;
      snap.at += part.terrain.length;
    }
    while (snap.cell < marks.length) {
      const indices = [];
      let i = snap.cell;
      for (; i < marks.length && indices.length < maxCells; i++) {
        if (marks[i] || state.data[i * 4]) indices.push(i);
      }
      if (indices.length && send({ cells: packCells(indices, marks, state.data) }, to) === false) return false;
      snap.cell = i;
    }
    return true;
  }
  function flush(dt = Infinity) {
    if (!host || disposed || resetting) return;
    // Several gravity spells and a sustained beam can produce many fractures
    // per frame. Batch them in order without losing individual impacts.
    delay = Math.max(0, delay - dt);
    if (delay > 0 || drained()) return;
    delay = 1 / 30;
    // Send the joining seat its initial state before any more broadcasts.
    // Current players keep their pending increments, including any edits
    // that arrived during the replay. Duplicate indices are idempotent.
    for (const [to, snap] of snapshots) {
      if (!replaySnapshot(to, snap)) return;
      snapshots.delete(to);
    }
    collectTrees();
    // The link is ordered. Keep an unsent prefix until the socket accepts
    // it, or replace it with a fresh snapshot after a disconnect.
    while (pending.length) {
      let count = 1;
      let ids = pending[0].parts?.length || pending[0].trees?.length || 0;
      while (count < pending.length && count < 64) {
        ids += pending[count].parts?.length || pending[count].trees?.length || 0;
        if (ids > 2400) break;
        count++;
      }
      if (send(count === 1 ? pending[0] : { changes: pending.slice(0, count) }) === false) return;
      pending.splice(0, count);
    }
    while (cursor < journal.length) {
      const part = terrainPacket(cursor, journal.length);
      if (send(part) === false) return;
      cursor += part.terrain.length;
    }
    while (dirty.size) {
      const indices = [];
      for (const i of dirty) {
        indices.push(i);
        if (indices.length === maxCells) break;
      }
      if (send({ cells: packCells(indices, marks, state.data) }) === false) return;
      for (const i of indices) dirty.delete(i);
    }
  }

  function snapshot(to, first = to == null) {
    if (!host || disposed || resetting) return;
    const trees = vegetation.destroyedIds();
    if (first && !snapshots.size) {
      // No existing guest needs the host's pre-join backlog.
      pending.length = 0;
      dirty.clear();
      revision = vegetation.revision;
      treeCount = trees.length;
      cursor = journal.length;
    }
    const full = { full: true, parts: model.snapshot().broken.map(id => index.get(id)), trees };
    snapshots.set(to, { full, at: 0, limit: journal.length, cell: 0 });
    flush();
  }

  function applyDamage(m) {
    if (Array.isArray(m.parts) && m.parts.length <= names.length &&
        m.parts.every(i => Number.isInteger(i) && i >= 0 && i < names.length)) {
      const ids = m.parts.map(i => names[i]);
      if (m.full) model.applySnapshot({ v: 1, broken: ids });
      else {
        lifting = carriedField(m.carry, mine);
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
        const field = carriedField(m.carry, mine);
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
    if (m.cells) unpackCells(m.cells, marks, state, changed);
  }

  function reset(restore) {
    resetting = true;
    try {
      return restore?.();
    } finally {
      journal.length = pending.length = cursor = treeCount = 0;
      revision = vegetation.revision;
      dirty.clear();
      snapshots.clear();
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
  return { receive, flush, snapshot, cancel: to => snapshots.delete(to), reset, dispose, get drained() { return drained(); } };
}
