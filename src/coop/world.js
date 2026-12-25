import { createSharedWorld } from '../friends/world.js';

// Both peers play the same non-WebGPU Meadow. There are no Bellwater
// building IDs or fractured logs, but the terrain journal, cap cuts and
// surface marks still need exactly one authority. Never duplicate an edit
// just because a remote wizard also replays the spell's visual effects.
function meadowIds() {
  const none = () => [];
  const ignore = () => {};
  return {
    destruction: {
      ids: none, snapshot: () => ({ broken: [] }),
      onChange: () => ignore, onBreak: () => ignore,
      fracture: ignore, applyBreaks: ignore, applySnapshot: ignore,
    },
    vegetation: { revision: 0, destroyedIds: none, applyBreaks: ignore, restoreDestroyed: ignore },
  };
}

export function createCoopWorld({ host, world, ruin, send }) {
  const shared = createSharedWorld({ host, world, vale: meadowIds(), ruin: ruin ?? {}, send });
  // Local fire can spread at different rates. Meadow's ray test stops
  // hitting a crown once >90% has burnt. Quantise away from that boundary.
  // Tree zero is an empty slot. No tree poses or per-frame shake are sent.
  const trees = world.trees;
  let delay = 0, refresh = 0, previous = '';
  function crowns() {
    const bytes = [];
    for (let i = 1; i < trees.length; ++i) {
      const t = trees[i];
      bytes.push(t.burnt > .9 ? Math.ceil(t.burnt * 255) : Math.floor(t.burnt * 255),
        Math.round(t.burning * 255));
    }
    return btoa(String.fromCharCode(...bytes));
  }
  function flush(dt) {
    if (!host) return;
    shared.flush(dt);
    refresh -= dt;
    delay -= dt;
    if (delay > 0) return;
    delay = .15;
    const current = crowns();
    if (current !== previous || refresh <= 0) {
      if (send({ crowns: current }) !== false) {
        previous = current;
        refresh = 1;
      }
    }
  }
  function receive(data) {
    if (host || !data) return;
    if (data.crowns == null) return shared.receive(data);
    if (typeof data.crowns !== 'string' || data.crowns.length > trees.length * 4) return;
    let bytes;
    try { bytes = atob(data.crowns); } catch { return; }
    if (bytes.length !== (trees.length - 1) * 2) return;
    for (let i = 1; i < trees.length; ++i) {
      const t = trees[i];
      const burnt = bytes.charCodeAt(2 * i - 2) / 255;
      const burning = bytes.charCodeAt(2 * i - 1) / 255;
      if (t.burnt === burnt && t.burning === burning) continue;
      t.burnt = burnt;
      t.burning = burning;
      world.treeChanged(t);
    }
  }
  function snapshot(to) {
    if (!host) return;
    shared.snapshot(to, false);
    send({ crowns: crowns() }, to);
  }
  function reset(restore) {
    delay = refresh = 0;
    previous = '';
    shared.reset(restore);
  }
  return { flush, receive, snapshot, reset, cancel: shared.cancel, dispose: shared.dispose };
}
