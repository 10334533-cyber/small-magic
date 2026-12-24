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
function contact(key, a, b) {
  const left = sample(key, a), right = sample(key, b);
  let hit = null;
  // Two staves can gather beside each other. Require a released projectile
  // and distinct trajectories, so parallel casts from friends can travel.
  if (left && right && (a.spell.phase === 'flight' || b.spell.phase === 'flight') &&
      a.spell.heading.dot(b.spell.heading) < .92) hit = sweepOrbs(a, b);
  if (hit === null) {
    finish(a);
    finish(b);
    return null;
  }
  const ra = a.start + hit * (a.r - a.start), rb = b.start + hit * (b.r - b.start);
  point.lerpVectors(a.prev, a.p, hit);
  other.lerpVectors(b.prev, b.p, hit);
  point.lerp(other, ra / (ra + rb));
  axis.subVectors(a.spell.heading, b.spell.heading).normalize();
  a.start = b.start = 0;
  const size = key === 'purple' ? Math.min(1, .78 + (ra + rb) * .01)
    : Math.min(13, Math.hypot(a.spell.might, b.spell.might));
  return { kind: key, p: point.toArray(), axis: axis.toArray(), size };
}

function valid(m) {
  if (m?.op !== 'clash' || !Number.isSafeInteger(m.id) || !finitePoint(m.p) ||
      !finitePoint(m.axis) || Math.abs(Math.hypot(...m.axis) - 1) > .001 || !Number.isFinite(m.size)) return false;
  return m.kind === 'purple' ? m.size >= .78 && m.size <= 1 : m.kind === 'zenith' && m.size > 0 && m.size <= 13;
}

// One decision on the host, one native detonation on each screen. The local
// controller keeps each player's own camera and post effects. The second
// controller is retired before it can land at its original destination.
export function createClashes({ host, local, caster, send, impact }) {
  const pairs = keys.map(key => [key, trace(local[key]), trace(caster[key])]);
  const hits = [], passes = [], landings = [], unsent = [];
  let count = 0, last = null, active = true, generation = 0;
  function play(m) {
    const key = m.kind;
    count = m.id;
    last = m;
    const p = new Vector3().fromArray(m.p);
    caster[key].clear();
    // Wait until spell updates finish before applying damage. A lethal hit
    // can reset the defeated player's cast synchronously.
    const launched = generation;
    const blast = host && impact ? (at, radius) => {
      // A disconnect can leave a spell playing through its visual tail.
      if (generation === launched) hits.push({ key, p: at.clone(), radius });
    } : null;
    if (key === 'purple') local.purple.collide(p, new Vector3().fromArray(m.axis).normalize(), m.size, blast);
    else local.zenith.collide(p, m.size, blast);
  }

  // Resolve potentially simultaneous player hits and terrain landings after
  // the other caster's simulation has also supplied a sample for this frame.
  if (host) for (const [kit, peer] of [[local, caster], [caster, local]]) {
    kit.purple.deferPass = (p, r, first) => {
      if (!committed('purple', peer.purple)) return false;
      passes.push({ spell: kit.purple, p: p.clone(), r, first });
      return true;
    };
    kit.zenith.deferLand = land => {
      if (!committed('zenith', peer.zenith) && !peer.zenith.aiming) return false;
      landings.push({ spell: kit.zenith, land });
      return true;
    };
  }
  function tick() {
    if (!active || !host) return;
    for (const [key, a, b] of pairs) {
      const collision = contact(key, a, b);
      if (!collision) continue;
      const packet = { op: 'clash', id: count + 1, ...collision };
      play(packet);
      unsent.push(packet);
      if (key === 'purple') passes.length = 0;
      else landings.length = 0;
    }
    while (unsent.length && send(unsent[0]) !== false) unsent.shift();
    for (const { spell, p, r, first } of passes) spell.onPass?.(p, r, first);
    for (const { spell, land } of landings) if (spell.phase === 'flight') land();
    for (const { key, p, radius } of hits) impact(p, radius, key === 'purple' ? 110 : 142, key);
    passes.length = landings.length = hits.length = 0;
  }
  function receive(m) {
    if (!active || host || !valid(m) || m.id <= count) return false;
    play(m);
    return true;
  }
  function reset() {
    generation++;
    count = 0;
    last = null;
    for (const [, a, b] of pairs) a.start = b.start = 0;
    passes.length = landings.length = hits.length = unsent.length = 0;
  }
  function dispose() {
    active = false;
    reset();
    if (host) for (const kit of [local, caster]) {
      kit.purple.deferPass = null;
      kit.zenith.deferLand = null;
    }
  }
  return { tick, receive, reset, dispose, get count() { return count; }, get last() { return last; } };
}
