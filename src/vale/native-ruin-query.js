// Broad phase for the original solver's tree segments, loose earth and
// pillars. Bellwater structures have a separate hull index. Use raw
// simulation coordinates (x, -z), just like ruin.ray and ruin.touches.
// A center belongs to one 12 m cell, even while falling or parked off-map.
// Clamping to the outer cells can only add candidates.
export function createExtraIndex(ids, pieces, pos, extras) {
  const cell = (v) => Math.max(0, Math.min(127, Math.floor(v / 12) + 64)) | 0;
  const next = new Int32Array(ids.length).fill(-1);
  const prev = new Int32Array(ids.length).fill(-1);
  const cells = new Int16Array(ids.length).fill(-1);
  const heads = new Int32Array(128 * 128).fill(-1);
  const hits = new Int32Array(extras.length);
  const selected = new Uint32Array((ids.length + 31) >>> 5);
  let reach = 0;

  function move(k) {
    const to = cell(pos[k * 3]) * 128 + cell(pos[k * 3 + 1]);
    const from = cells[k];
    if (from === to) return;
    if (from >= 0) {
      if (prev[k] < 0) heads[from] = next[k];
      else next[prev[k]] = next[k];
      if (next[k] >= 0) prev[next[k]] = prev[k];
    }
    cells[k] = to;
    next[k] = heads[to];
    prev[k] = -1;
    if (next[k] >= 0) prev[next[k]] = k;
    heads[to] = k;
  }
  function refresh() {
    for (const k of extras) move(k);
  }
  for (const k of extras) {
    const h = pieces[ids[k]].size;
    reach = Math.max(reach, 0.5 * Math.hypot(...h));
  }
  refresh();

  // The ray test shortens its search as it goes. Emit candidates in
  // exactly the original ascending pose order, without sorting or making
  // arrays on a camera query. Each set bit corresponds to one pose.
  function box(x0, y0, x1, y1, r) {
    const xa = cell(x0 - r),
      xb = cell(x1 + r),
      ya = cell(y0 - r),
      yb = cell(y1 + r);
    let first = selected.length,
      last = -1,
      n = 0;
    for (let x = xa; x <= xb; x++)
      for (let i = x * 128 + ya, end = x * 128 + yb; i <= end; i++)
        for (let k = heads[i]; k >= 0; k = next[k]) {
          const word = k >>> 5;
          selected[word] |= 1 << (k & 31);
          if (word < first) first = word;
          if (word > last) last = word;
        }
    for (let i = first; i <= last; i++) {
      let bits = selected[i];
      if (!bits) continue;
      selected[i] = 0;
      while (bits) {
        hits[n++] = (i << 5) + 31 - Math.clz32(bits & -bits);
        bits &= bits - 1;
      }
    }
    return n;
  }

  function ray(o, d, len) {
    // The existing sphere rejection accepts centers one radius sideways
    // and one past either end. Allow for rounding in a unit direction.
    // For other scales the dot product isn't a distance. The old rejection
    // still bounds the center by |len| + 2 * reach from the origin.
    const l2 = d.x * d.x + d.y * d.y + d.z * d.z;
    if (!(len >= 0 && Number.isFinite(len) && Math.abs(l2 - 1) < 1e-6)) {
      const r = Number.isFinite(len) ? Math.abs(len) + reach * 2 : Infinity;
      return box(o.x, -o.z, o.x, -o.z, r);
    }
    const x = o.x + d.x * len,
      y = -o.z - d.z * len;
    return box(Math.min(x, o.x), Math.min(y, -o.z), Math.max(x, o.x), Math.max(y, -o.z), reach * 2.01 + 0.002 * len);
  }
  function sphere(p, r) {
    return box(p.x, -p.z, p.x, -p.z, 2 * (reach + Math.abs(r)));
  }
  function pillars(p) {
    // Only skip the whole pass on a definite miss. Resolving one overlap
    // may move the walker into another pillar, in the original order.
    const n = sphere(p, 0.4);
    for (let i = 0; i < n; i++) if (pieces[ids[hits[i]]].role === 'pillar') return true;
    return false;
  }
  return { hits, move, refresh, ray, sphere, pillars };
}
