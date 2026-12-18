// Use Time's immutable cut snapshots for atomic destruction events. Interpolating
// a list length would briefly produce unsupported walls, or a raised pillar halfway
// between its previous position and the shelf. Static buildings and trees need
// just two cursors. Only the live local debris is copied at Time's sample rate.
import { materialID } from './architecture-materials.js';

const stride = 26;
function savePiece(a, k, b) {
  const i = k * stride;
  (b.pos ?? b.p).toArray(a, i);
  (b.vel ?? b.v).toArray(a, i + 3);
  b.q.toArray(a, i + 6);
  b.size.toArray(a, i + 10);
  b.color.toArray(a, i + 13);
  b.axis.toArray(a, i + 16);
  a[i + 19] = b.spin;
  a[i + 20] = b.age;
  a[i + 21] = b.bounces;
  a[i + 22] = b.material ?? (typeof b.mat === 'number' ? b.mat : materialID(b.mat));
  a[i + 23] = b.life ?? 5;
  a[i + 24] = b.rest ?? 0;
  a[i + 25] = b.still ? 1 : 0;
}
function loadPiece(a, k, b) {
  const i = k * stride;
  (b.pos ?? b.p).fromArray(a, i);
  (b.vel ?? b.v).fromArray(a, i + 3);
  b.q.fromArray(a, i + 6);
  b.size.fromArray(a, i + 10);
  b.color.fromArray(a, i + 13);
  b.axis.fromArray(a, i + 16);
  b.spin = a[i + 19];
  b.age = a[i + 20];
  b.bounces = a[i + 21];
  if (b.pos) {
    b.material = a[i + 22];
    b.life = a[i + 23];
    b.rest = a[i + 24];
    b.still = !!a[i + 25];
  } else b.mat = a[i + 22];
}

export function fallbackHistory(ctx, rocks, motion, clearMotion) {
  const { destruction: model, vegetation } = ctx;
  const breaks = model.snapshot().broken;
  let trees = vegetation?.destroyedIds?.() ?? [];
  let revision = vegetation?.revision, replay = false, restoring = false, pending, last;
  let tick = 0, savedTick = -1;
  const unsubscribe = model.onChange(ids => {
    if (restoring || replay) return;
    for (const id of ids) {
      if (!model.parts.get(id).broken) {
        breaks.length = 0;
        for (const key of model.snapshot().broken) breaks.push(key);
        return;
      }
      breaks.push(id);
    }
  });
  function snapshot() {
    if (revision !== vegetation?.revision) {
      revision = vegetation.revision;
      trees = vegetation.destroyedIds();
    }
    const n = breaks.length, t = trees.length, pillars = rocks.record();
    const flying = model.flying?.visit() ?? 0, moving = motion.live.length;
    // While stopped, Time still samples every frame to catch newly cast
    // spells. Reuse the previous frozen poses until simulation advances.
    if (last && n === last.n && t === last.t && pillars === last.pillars &&
        flying === last.flying && moving === last.moving && (!(flying || moving) || tick === savedTick))
      return last;
    savedTick = tick;
    const data = new Float32Array((moving + flying) * stride);
    if (flying) model.flying.visit((b, k) => savePiece(data, k, b));
    for (let i = 0; i < moving; i++) savePiece(data, i + flying, motion.live[i]);
    const bytes = 64 + data.byteLength + pillars.data.byteLength;
    return last = { n, t, pillars, flying, moving, data, bytes };
  }
  function setCuts(state) {
    // The spell calls this just before its fire log. Revive trees now,
    // otherwise world.treeChanged() would extinguish a still-fallen tree
    // when restoring a flame from before the collapse.
    const prior = pending ?? last;
    if (vegetation && state.t !== prior.t) vegetation.restoreDestroyed(trees.slice(0, state.t));
    pending = state;
  }
  function seek() {
    if (!pending) return;
    const { n, pillars, flying, moving, data } = pending;
    restoring = true;
    try {
      if (last.n !== n) model.applySnapshot({ v: 1, broken: breaks.slice(0, n) });
      rocks.seek(pillars);
      model.flying?.restore(flying, (b, k) => loadPiece(data, k, b));
      motion.restore(moving, (b, k) => loadPiece(data, k + flying, b));
      last = pending;
      pending = null;
    } finally {
      restoring = false;
    }
  }
  function reset() {
    replay = false;
    last = pending = null;
    breaks.length = 0;
    trees = [];
    revision = vegetation?.revision;
  }
  const memory = {
    // There are no continuously simulated native bodies. Time still tracks
    // the full static, tree and airborne state through cuts()/setCuts().
    count: 0, pos: new Float32Array(0), rot: new Float32Array(0), breaks,
    get replay() { return replay; },
    set replay(on) {
      if (on && !replay) {
        pending = last ?? snapshot();
        clearMotion();
      }
      replay = on;
    },
    cuts: snapshot,
    setCuts,
    trees: () => [],
    setTree() {},
    restore(_velocity, _spin, kept) {
      const before = breaks.length;
      if (!last) snapshot();
      if (kept !== undefined && kept !== (pending ?? last).n)
        pending = { ...(pending ?? last), n: Math.min(before, Math.max(0, kept)) };
      seek();
      breaks.length = last.n;
      trees.length = last.t;
      revision = vegetation?.revision;
      replay = false;
      return { set: last.moving + last.flying, mended: before - breaks.length };
    },
  };
  return { memory, seek, reset, moved() { tick++; }, dispose: unsubscribe };
}
