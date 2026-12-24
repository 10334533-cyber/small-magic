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
export function createFusion({ host, local, caster, send, ready = () => true, fx,
  kits = host ? [local, caster] : [caster, local], active = () => true }) {
  const history = kits.map(() => kits.map(() => ({ previous: new Vector3(), live: false })));
  const relative = new Vector3(), gap = new Vector3(), point = new Vector3(), nearest = new Vector3();
  const pending = [];
  let count = 0, last = null, disposed = false;

  function commit(m) {
    const shot = kits[m.by], source = kits[m.blue], star = source.lodestar;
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
  function flush() {
    while (pending.length && send(pending[0]) !== false) pending.shift();
  }
  function sweep(by, p, direction, distance, blocked) {
    if (disposed || !ready() || !active(by) || kits[by].purple.phase !== 'idle') return false;
    let best = Infinity, owner = -1;
    for (let i = 0; i < kits.length; ++i) {
      if (i === by) continue;
      const source = kits[i], star = source?.lodestar, trail = history[by][i];
      if (!star || !active(i) || star.phase !== 'out' || source.purple.phase !== 'idle') {
        trail.live = false;
        continue;
      }
      // Each possible Red/Blue pair tracks its own prior position. Test in
      // the moving core's frame so a crossing between draws still counts.
      const start = trail.live ? trail.previous : star.centre;
      gap.subVectors(start, p);
      relative.copy(direction).multiplyScalar(distance).add(start).sub(star.centre);
      const f = Math.max(0, Math.min(1, gap.dot(relative) / (relative.lengthSq() || 1)));
      point.lerpVectors(start, star.centre, f);
      trail.previous.copy(star.centre);
      trail.live = true;
      if (!(distance > 0) || f >= best) continue;
      // The core must be in front of the first wall or wizard.
      const radius = Math.min(2.1, 1.25 + .2 * star.radius);
      if (gap.addScaledVector(relative, -f).lengthSq() > radius * radius) continue;
      const along = gap.subVectors(point, p).dot(direction);
      if (along < -radius || (blocked && along > distance + .001)) continue;
      best = f;
      owner = i;
      nearest.copy(point);
    }
    if (owner < 0) return false;
    const packet = { op: 'fusion', seq: count + 1, by, blue: owner, p: nearest.toArray(), d: direction.toArray() };
    if (!commit(packet)) return false;
    pending.push(packet);
    flush();
    return true;
  }

  const hooks = kits.map((_, i) => ({ red: null, intercept: (...args) => sweep(i, ...args) }));
  function attach(i) {
    if (!host) return;
    const hook = hooks[i];
    if (hook.red?.intercept === hook.intercept) delete hook.red.intercept;
    hook.red = !disposed && kits[i]?.red;
    if (hook.red) hook.red.intercept = hook.intercept;
    for (let j = 0; j < kits.length; j++) history[i][j].live = history[j][i].live = false;
    for (let k = pending.length - 1; k >= 0; --k)
      if (pending[k].by === i || pending[k].blue === i) pending.splice(k, 1);
  }
  for (let i = 0; i < kits.length; i++) attach(i);

  function reset() {
    count = pending.length = 0;
    last = null;
    for (const row of history) for (const trail of row) trail.live = false;
  }
  return {
    attach,
    get count() { return count; },
    get last() { return last; },
    tick() {
      if (!host || disposed) return;
      flush();
      for (let i = 0; i < kits.length; i++)
        if (kits[i]?.red.phase !== 'fly') for (const trail of history[i]) trail.live = false;
    },
    receive(m) {
      if (host || disposed || !ready() || m.op !== 'fusion' || !Number.isSafeInteger(m.seq) || m.seq <= count ||
          !Number.isInteger(m.by) || !Number.isInteger(m.blue) || m.by === m.blue || !kits[m.by] || !kits[m.blue] ||
          !active(m.by) || !active(m.blue) || !valid(m.p) || !valid(m.d) || Math.abs(Math.hypot(...m.d) - 1) > .01) return;
      commit(m);
    },
    reset,
    dispose() {
      disposed = true;
      reset();
      for (let i = 0; i < kits.length; ++i) attach(i);
    },
  };
}
