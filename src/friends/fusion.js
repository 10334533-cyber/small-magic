import { Vector3 } from 'three';

const valid = a => Array.isArray(a) && a.length === 3 && a.every(v => Number.isFinite(v) && Math.abs(v) <= 2048);
const red = [2, .06, .14], blue = [.08, .68, 2], violet = [1.3, .46, 2];

// Two opposed arcs fall into the centre as the first violet ring flies
// out. All marks use the existing bounded particle pool.
function flash(fx, p, d) {
  const x = new Vector3(0, 1, 0);
  if (Math.abs(d.y) > .99) x.set(0, 0, 1);
  x.crossVectors(d, x).normalize();
  const y = new Vector3().crossVectors(d, x);
  const normal = new Vector3();
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24;
    normal.copy(x).multiplyScalar(Math.cos(angle)).addScaledVector(y, Math.sin(angle));
    const span = 3 + 1.4 * Math.sin(2 * angle);
    fx.spawn({ kind: 5, x: p.x + normal.x * span, y: p.y + normal.y * span, z: p.z + normal.z * span,
      vx: -normal.x * span * 5, vy: -normal.y * span * 5, vz: -normal.z * span * 5,
      life: .21, size: [.075, .02], colour: i < 24 ? red : blue });
    fx.spawn({ kind: i % 4 ? 1 : 3, x: p.x, y: p.y, z: p.z,
      vx: normal.x * 17, vy: normal.y * 17, vz: normal.z * 17,
      life: .47, size: [.15, .025], colour: violet, drag: 2 });
  }
  fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: .33, size: [4, 12], colour: violet });
}

// Only the host intercepts a moving Red. The guest consumes the same two
// spells at the authoritative position, regardless of its prediction.
export function createFusion({ host, local, caster, send, ready, fx }) {
  const kits = host ? [local, caster] : [caster, local];
  const prior = [null, null], previous = [new Vector3(), new Vector3()];
  const relative = new Vector3(), gap = new Vector3(), point = new Vector3();
  let count = 0, last = null, pending = null;

  function commit(m) {
    const shot = kits[m.by], source = kits[1 - m.by], star = source.lodestar;
    const origin = new Vector3().fromArray(m.p), direction = new Vector3().fromArray(m.d).normalize();
    if (!shot.purple.fuse(origin, direction)) return false;
    if (!host && shot.red.phase !== 'idle') shot.red.clear();
    const held = star.phase === 'out' || star.phase === 'wind';
    star.absorb();
    // Release the blue caster's input latch too, so continuing to hold
    // the button cannot create another Blue after it has been consumed.
    if (held) source.spells.broken(3);
    count = m.seq;
    last = m;
    flash(fx, origin, direction);
    return true;
  }

  function sweep(by, p, direction, distance, blocked) {
    const shot = kits[by], source = kits[1 - by], star = source.lodestar;
    if (!ready() || star.phase !== 'out' || shot.purple.phase !== 'idle' || source.purple.phase !== 'idle') {
      prior[by] = null;
      return false;
    }
    // In the core's moving frame, the distance to the swept segment
    // accounts for movement of both spells even if they cross in one tick.
    const start = prior[by] ?? star.centre;
    gap.subVectors(start, p);
    relative.copy(direction).multiplyScalar(distance).add(start).sub(star.centre);
    const f = Math.max(0, Math.min(1, gap.dot(relative) / (relative.lengthSq() || 1)));
    point.lerpVectors(start, star.centre, f);
    prior[by] = previous[by].copy(star.centre);
    if (!(distance > 0)) return false;
    // A wide debris cloud isn't the core. Do not merge on the far side
    // of a wall, wizard or the bolt's range just because an edge overlaps.
    const radius = Math.min(2.1, 1.25 + .2 * star.radius);
    if (gap.addScaledVector(relative, -f).lengthSq() > radius * radius) return false;
    const along = gap.subVectors(point, p).dot(direction);
    if (along < -radius || (blocked && along > distance + .001)) return false;
    const packet = { op: 'fusion', seq: count + 1, by, p: point.toArray(), d: direction.toArray() };
    if (!commit(packet)) return false;
    if (send(packet) === false) pending = packet;
    return true;
  }

  const interceptors = kits.map((_, i) => (...args) => sweep(i, ...args));
  if (host) kits.forEach((kit, i) => { kit.red.intercept = interceptors[i]; });

  function reset() {
    count = 0;
    last = pending = null;
    prior.fill(null);
  }
  return {
    get count() { return count; },
    get last() { return last; },
    tick() {
      if (!host) return;
      if (pending && send(pending) !== false) pending = null;
      for (let i = 0; i < 2; i++) if (kits[i].red.phase !== 'fly') prior[i] = null;
    },
    receive(m) {
      if (host || !ready() || m.op !== 'fusion' || !Number.isSafeInteger(m.seq) || m.seq <= count ||
          (m.by !== 0 && m.by !== 1) || !valid(m.p) || !valid(m.d) || Math.abs(Math.hypot(...m.d) - 1) > .01) return;
      commit(m);
    },
    reset,
    dispose() {
      reset();
      if (host) kits.forEach((kit, i) => {
        if (kit.red.intercept === interceptors[i]) delete kit.red.intercept;
      });
    },
  };
}
