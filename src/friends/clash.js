import { Vector3 } from 'three';

const EPSILON = 1e-8;
const keys = ['purple', 'zenith'];
const finitePoint = p => Array.isArray(p) && p.length === 3 &&
  p.every(n => Number.isFinite(n) && Math.abs(n) < 2048);

// Earliest time in [0, 1] that two moving, growing spheres touch. Solve in
// relative space so shots travelling 60 m/s don't pass through each other
// between draws. A close miss at different times is still a miss.
export function sweepOrbs(a, b) {
  const x = a.prev.x - b.prev.x, y = a.prev.y - b.prev.y, z = a.prev.z - b.prev.z;
  const dx = a.p.x - b.p.x - x, dy = a.p.y - b.p.y - y, dz = a.p.z - b.p.z - z;
  const r = a.start + b.start, dr = a.r + b.r - r;
  const c = x * x + y * y + z * z - r * r;
  if (c <= 0) return 0;
  const q = dx * dx + dy * dy + dz * dz - dr * dr;
  const h = x * dx + y * dy + z * dz - r * dr;
  const disc = h * h - q * c;
  if (disc < 0) return null;
  const den = Math.sqrt(disc) - h;
  if (den < EPSILON) return null;
  const hit = c / den;
  return hit <= 1 ? hit : null;
}

function committed(key, spell) {
  return key === 'purple' ? spell.phase === 'flight' || spell.phase === 'snap'
    : spell.phase === 'flight' && !spell.merged;
}

function trace(spell) {
  return { spell, prev: new Vector3(), p: spell.centre, start: 0, r: 0 };
}

function sample(key, orb) {
  const { spell } = orb;
  if (!committed(key, spell)) { orb.start = 0; return false; }
  orb.r = Math.max(key === 'purple' ? 1.15 : .25, spell.radius);
  if (!orb.start) { orb.prev.copy(orb.p); orb.start = orb.r; }
  return true;
}

function finish(orb) {
  if (orb.start) { orb.prev.copy(orb.p); orb.start = orb.r; }
}

const point = new Vector3(), other = new Vector3(), axis = new Vector3();
function contact(key, a, b, hit) {
  const ra = a.start + hit * (a.r - a.start), rb = b.start + hit * (b.r - b.start);
  point.lerpVectors(a.prev, a.p, hit);
  other.lerpVectors(b.prev, b.p, hit);
  point.lerp(other, ra / (ra + rb));
  axis.subVectors(a.spell.heading, b.spell.heading).normalize();
  const size = key === 'purple' ? Math.min(1, .78 + (ra + rb) * .01)
    : Math.min(13, Math.hypot(a.spell.might, b.spell.might));
  return { kind: key, p: point.toArray(), axis: axis.toArray(), size };
}

function valid(m) {
  if (m?.op !== 'clash' || !Number.isSafeInteger(m.id) || !finitePoint(m.p) ||
      !finitePoint(m.axis) || Math.abs(Math.hypot(...m.axis) - 1) > .001 || !Number.isFinite(m.size)) return false;
  return m.kind === 'purple' ? m.size >= .78 && m.size <= 1 : m.kind === 'zenith' && m.size > 0 && m.size <= 13;
}

// Sample all the orbs before testing any pairs. One of them can cross two
// others on a slow frame. The first contact owns it, and disjoint pairs
// can still detonate independently in that frame.
export function createClashes({ host, local, caster, send, impact, kits = [local, caster], mine = 0, active = () => true }) {
  const rows = kits.map(() => null);
  const hits = [], passes = [], landings = [], unsent = [], candidates = [];
  let count = 0, last = null, disposed = false, generation = 0;

  function play(m, a, b) {
    const key = m.kind;
    count = m.id;
    last = m;
    const p = new Vector3().fromArray(m.p);
    // Keep the local camera and lift when involved. A bystander retires
    // one replica and plays the impact on the other, leaving their own
    // projectile (or their own simultaneous clash) untouched.
    const keep = kits[mine === b ? b : a][key];
    kits[mine === b ? a : b][key].clear();
    // A lethal hit can reset the defeated player's cast synchronously,
    // so apply radial damage after the native spell update.
    const launched = generation, left = rows[a], right = rows[b];
    const blast = host && impact ? (at, radius) => {
      if (generation === launched && rows[a] === left && rows[b] === right)
        hits.push({ key, p: at.clone(), radius });
    } : null;
    if (key === 'purple') keep.collide(p, new Vector3().fromArray(m.axis).normalize(), m.size, blast);
    else keep.collide(p, m.size, blast);
  }

  function another(i, key) {
    if (!active(i)) return false;
    for (let j = 0; j < rows.length; ++j) {
      if (!rows[j] || i === j || !active(j)) continue;
      const s = rows[j][key].spell;
      if (committed(key, s) || (key === 'zenith' && s.aiming)) return true;
    }
    return false;
  }
  function detach(i) {
    const old = rows[i];
    if (!old) return;
    if (host) {
      old.purple.spell.deferPass = null;
      old.zenith.spell.deferLand = null;
    }
    rows[i] = null;
    for (let k = unsent.length - 1; k >= 0; --k)
      if (unsent[k].a === i || unsent[k].b === i) unsent.splice(k, 1);
  }
  function attach(i) {
    detach(i);
    const kit = kits[i];
    if (!kit || disposed) return;
    const row = rows[i] = { purple: trace(kit.purple), zenith: trace(kit.zenith) };
    if (!host) return;
    // Account for a collision before allowing either spell to hit a
    // wizard or land on terrain in the same step.
    kit.purple.deferPass = (p, r, first) => {
      if (!another(i, 'purple')) return false;
      passes.push({ i, row, p: p.clone(), r, first });
      return true;
    };
    kit.zenith.deferLand = land => {
      if (!another(i, 'zenith')) return false;
      landings.push({ i, row, land });
      return true;
    };
  }
  for (let i = 0; i < kits.length; ++i) attach(i);

  function resolve(key) {
    for (let i = 0; i < rows.length; i++) {
      const orb = rows[i]?.[key];
      if (!orb) continue;
      orb.consumed = false;
      if (!active(i)) { orb.start = 0; continue; }
      if (!sample(key, orb)) continue;
      for (let j = 0; j < i; j++) {
        const peer = rows[j]?.[key];
        if (!peer?.start) continue;
        // Gathering side by side and firing in parallel are both safe.
        if (orb.spell.phase !== 'flight' && peer.spell.phase !== 'flight') continue;
        if (orb.spell.heading.dot(peer.spell.heading) >= .92) continue;
        const t = sweepOrbs(peer, orb);
        if (t !== null) candidates.push({ a: j, b: i, t });
      }
    }
    if (candidates.length > 1) candidates.sort((x, y) => x.t - y.t);
    for (const { a, b, t } of candidates) {
      const left = rows[a][key], right = rows[b][key];
      if (left.consumed || right.consumed) continue;
      const packet = { op: 'clash', id: count + 1, a, b, ...contact(key, left, right, t) };
      left.consumed = right.consumed = true;
      left.start = right.start = 0;
      play(packet, a, b);
      unsent.push(packet);
    }
    candidates.length = 0;
    for (const row of rows) if (row) finish(row[key]);
  }
  function tick() {
    if (disposed || !host) return;
    for (const key of keys) resolve(key);
    while (unsent.length && send(unsent[0]) !== false) unsent.shift();
    for (const { i, row, p, r, first } of passes)
      if (rows[i] === row && !row.purple.consumed) row.purple.spell.onPass?.(p, r, first);
    for (const { i, row, land } of landings)
      if (rows[i] === row && !row.zenith.consumed && row.zenith.spell.phase === 'flight') land();
    for (const { key, p, radius } of hits) impact(p, radius, key === 'purple' ? 110 : 142, key);
    passes.length = landings.length = hits.length = 0;
  }
  function receive(m) {
    if (disposed || host || !valid(m) || m.id <= count) return false;
    const { a = kits.length === 2 ? 0 : -1, b = kits.length === 2 ? 1 : -1 } = m;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a >= b || !rows[a] || !rows[b] || !active(a) || !active(b)) return false;
    play(m, a, b);
    return true;
  }
  function reset() {
    generation++;
    count = 0;
    last = null;
    for (const row of rows) if (row) row.purple.start = row.zenith.start = 0;
    passes.length = landings.length = hits.length = unsent.length = candidates.length = 0;
  }
  function dispose() {
    disposed = true;
    reset();
    for (let i = 0; i < rows.length; ++i) detach(i);
  }
  return { attach, tick, receive, reset, dispose, get count() { return count; }, get last() { return last; } };
}
