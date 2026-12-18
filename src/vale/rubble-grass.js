
// Bellwater only. A visual contact layer, never a bare/dig transaction.
// It must not change fuel, spell journals, walking or Time.

// tHeight.a normally contains a positive ride ID or negative baked shade
// (at most .52 * (1 + .15 * 1.4), rounded to 8 bits). -.72 holds down
// the lawn and gives a soft contact shadow with the existing terrain shader.
export const PRESSED = -.72;
const { abs, min, max, sqrt, ceil, floor } = Math;
const MARGIN = .24, BELOW = .30, ABOVE = .50;
const RADIUS = 72, RECENTRE = 12; // furthest grass fade is 52 + 7 metres

// Intersect the upright stalk with the current solid, allowing a handspan
// for wind and for carved trim standing proud of the collision surface.
// Test the cut or sloping hull itself, not the whole source panel.
function contact(p, x, z, land, margin) {
  let lo = land - p.y - BELOW, hi = land - p.y + ABOVE;
  const a = p.planes ?? p.ax;
  for (let k = 0; k < a.length; k += 4) {
    const dy = a[k + 1];
    const d = a[k] * x + a[k + 2] * z;
    const r = a[k + 3] + margin * sqrt(max(0, 1 - dy * dy));
    if (p.planes) {
      if (dy > 1e-7) hi = min(hi, (r - d) / dy);
      else if (dy < -1e-7) lo = max(lo, (r - d) / dy);
      else if (d > r) return false;
    } else if (abs(dy) < 1e-7) {
      if (abs(d) > r) return false;
    } else {
      const mid = -d / dy, span = r / abs(dy);
      lo = max(lo, mid - span);
      hi = min(hi, mid + span);
    }
    if (lo > hi) return false;
  }
  return true;
}

export function createRubbleGrass(map, n, landAt, grade, write, upload) {
  const step = map.size / n, x0 = map.x0 + step * .5, z0 = map.z0 + step * .5;
  // Two bits per cell (old, next), allocated only after destruction.
  // Rebuild the local union from cached footprints so that removing one
  // stone cannot clear another. Upload only changed cells, never a rectangle
  // spanning the old and new towns after travel.
  let mask, cells = [], next = [];
  const boxes = [], touched = [], across = ceil(n / 128);
  const bodies = new Map();
  let cx, cz, epoch = 0, changed = false, moving = false, pending = false;
  let replay = false, immediate = false, delay = 0, halves = 0, terrain, groundChanged, revision;

  function occupied(k) {
    return !!(mask && (mask[k >> 4] & (1 << ((k & 15) * 2))));
  }
  function touch(k) {
    const i = k % n, j = (k - i) / n, x = x0 + i * step, z = z0 + j * step;
    const tile = (i >> 7) + (j >> 7) * across, b = boxes[tile];
    if (b) {
      b[0] = min(b[0], x); b[1] = min(b[1], z);
      b[2] = max(b[2], x); b[3] = max(b[3], z);
    } else {
      boxes[tile] = [x, z, x, z];
      touched.push(tile);
    }
    write(k);
  }
  function compose() {
    for (const s of bodies.values()) for (let i = 0; i < s.cells.length; i++) {
      const k = s.cells[i], slot = k >> 4, bit = 2 << ((k & 15) * 2);
      if (mask[slot] & bit) continue;
      mask[slot] |= bit;
      next.push(k);
    }
    for (let i = 0; i < cells.length; i++) {
      const k = cells[i], slot = k >> 4, bit = 1 << ((k & 15) * 2);
      if (mask[slot] & (bit << 1)) continue;
      mask[slot] &= ~bit;
      touch(k);
    }
    for (let i = 0; i < next.length; i++) {
      const k = next[i], slot = k >> 4, bit = 1 << ((k & 15) * 2);
      const fresh = !(mask[slot] & bit);
      mask[slot] = (mask[slot] & ~(bit << 1)) | bit;
      if (fresh) touch(k);
    }
    for (const tile of touched) {
      upload(boxes[tile]);
      boxes[tile] = null;
    }
    touched.length = 0;
    const old = cells;
    cells = next;
    next = old;
    next.length = 0;
  }

  function visit(p) {
    if (p.sourcePart.hidden || p.ix0 == null) return;
    const a = p.ax;
    // Small chips and upright posts settle naturally into the grass.
    const area = abs(a[1]) * p.h * p.d + abs(a[5]) * p.w * p.d + abs(a[9]) * p.w * p.h;
    if (area < .7) return;
    // Linear filtering almost erases a single row of footprints. Allow
    // a second row under a long, narrow beam on the half-metre grid.
    const margin = area < .52 * max(p.w, p.h, p.d) ? .40 : MARGIN;
    const i0 = max(0, ceil((p.x - p.px - margin - x0) / step));
    const i1 = min(n - 1, floor((p.x + p.px + margin - x0) / step));
    const j0 = max(0, ceil((p.z - p.pz - margin - z0) / step));
    const j1 = min(n - 1, floor((p.z + p.pz + margin - z0) / step));
    if (i0 > i1 || j0 > j1) return;
    let s = bodies.get(p);
    if (!s) {
      s = { cells: [], x: Infinity, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, ready: false };
      bodies.set(p, s);
    }
    s.seen = epoch;
    const q = p.quaternion, cut = p.planes, end = cut ? cut.length - 4 : 0;
    const distance = abs(s.x - p.x) + abs(s.y - p.y) + abs(s.z - p.z);
    const spin = 1 - abs(s.qx * q[0] + s.qy * q[1] + s.qz * q[2] + s.qw * q[3]);
    // The last plane can change in place on a stationary, freshly cut body.
    if (s.ready && !groundChanged && distance <= .0003 && spin <= 1e-9 &&
        s.cut === !!cut && (!cut || (s.nx === cut[end] && s.ny === cut[end + 1] &&
        s.nz === cut[end + 2] && s.offset === cut[end + 3]))) return;
    if (s.cells.length) changed = true;
    s.cells.length = 0;
    s.x = p.x; s.y = p.y; s.z = p.z;
    s.qx = q[0]; s.qy = q[1]; s.qz = q[2]; s.qw = q[3];
    s.cut = !!cut;
    if (cut) {
      s.nx = cut[end]; s.ny = cut[end + 1]; s.nz = cut[end + 2]; s.offset = cut[end + 3];
    }
    // Don't draw a trail behind fast sliding masonry. After a final pose,
    // schedule one more sample even if the solver goes to sleep.
    if (!immediate && (distance > .03 || spin > .000012)) {
      s.ready = false;
      pending = true;
      return;
    }
    s.ready = true;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * n + i, h = landAt(k);
      if (p.top < h - BELOW || p.bottom > h + ABOVE) continue;
      if (contact(p, x0 + i * step - p.x, z0 + j * step - p.z, h, margin)) s.cells.push(k);
    }
    if (s.cells.length) changed = true;
  }

  function reset() {
    bodies.clear();
    if (cells.length) compose();
    cx = cz = undefined;
    replay = moving = pending = immediate = false;
    delay = halves = 0;
  }
  function pose(binding) {
    if (binding.reset) reset();
    if (replay !== !!binding.replay) {
      replay = !!binding.replay;
      immediate = true;
    }
    // A spell can update the simulated earth without disturbing even a
    // single wall. Follow the same dirty set as the collision grid.
    const n = binding.halves?.length ?? 0;
    if (binding.count || !binding.dirty || binding.first || binding.clipsChanged || halves !== n) moving = true;
    halves = n;
  }
  function update(dt, position, model, count) {
    if (!count) {
      if (cx !== undefined) reset();
      return;
    }
    if (!position) return;
    const jump = cx === undefined || abs(position.x - cx) > RECENTRE || abs(position.z - cz) > RECENTRE;
    delay -= abs(dt);
    if (!jump && !immediate && (delay > 0 || (!pending && !moving &&
        terrain === grade() && revision === model.revision))) return;
    delay = .10;
    if (jump) {
      cx = position.x;
      cz = position.z;
      immediate = true;
    }
    if (!mask) mask = new Uint32Array(ceil(n * n / 16));
    groundChanged = terrain !== grade();
    terrain = grade();
    revision = model.revision;
    epoch++;
    changed = moving = pending = false;
    model.collisionGrid.visitProxies(cx, cz, RADIUS, visit);
    for (const [p, s] of bodies) if (s.seen !== epoch) {
      if (s.cells.length) changed = true;
      bodies.delete(p);
    }
    if (changed) compose();
    immediate = false;
  }
  return { occupied, update, pose, reset };
}
