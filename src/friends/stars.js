import { Quaternion, Vector3 } from 'three';
import { createConstellation } from '../constellation.js';
import { createEarth } from '../earth.js';
import { gravityInRoom } from './weave.js';

export function createStars(env) {
  return {
    constellation: createConstellation({ ...env, brushDot: false, replica: true }),
    earth: createEarth({ ...env, camera: env.viewer, dragons: true, size: .45, lit: true, replica: true }),
  };
}

// The wizard's view stands still while the brush moves. Relay only the
// committed circles and the release, not raw pointer deltas or particle paths.
const seedOk = n => Number.isInteger(n) && n >= 0 && n < 2 ** 32;
const unit = (a, n) => Array.isArray(a) && a.length === n && a.every(Number.isFinite) &&
  Math.abs(Math.hypot(...a) - 1) < .005;
const point = (a, n) => Array.isArray(a) && a.length === n && a.every(x => Number.isFinite(x) && Math.abs(x) < 1024);

// Keep the original broadcast hook when peers enter during a drawing.
// Only the receiving brush state varies by seat.
const broadcasters = new WeakSet();
function broadcast(local, ready, send) {
  if (broadcasters.has(local)) return;
  broadcasters.add(local);
  const tell = (kind, data) => { if (ready()) send({ op: 'stars', kind, ...data }); };
  local.constellation.sketch = {
    begin: (q, seed) => tell('begin', { q: q.toArray(), seed }),
    circle: (x, y) => tell('circle', { x, y }),
    fire: () => tell('fire'),
    drop: () => tell('drop'),
    great: () => tell('great'),
  };
  local.constellation.loosed = (p, v) => tell('beam', { p: p.toArray(), v: v.toArray() });
  local.earth.wrote = p => tell('stone', { x: p.x, z: p.z });
  local.earth.sketch = { loose: (p, seed) => tell('rise', { p: p.toArray(), seed }) };
  local.earth.dropped = () => tell('forget');
}

export function linkStars({ local, caster, ready, send }) {
  broadcast(local, ready, send);
  const { constellation: stars, earth } = caster;
  const pos = new Vector3(), bearing = new Quaternion(), forward = new Vector3(0, 0, -1);
  // The drawing follows the caster, including while they move behind the
  // circles. Great Constellation instead commits the exact firing ray.
  const frame = {
    get eye() { const f = caster.spells.cast.from; return pos.set(f.x, f.y + 1.66, f.z); },
    get quat() { return caster.eye.quaternion; },
  };
  const p = new Vector3(), dir = new Vector3();
  let stones = 0;
  function receive(m) {
    if (!ready()) return;
    switch (m.kind) {
      case 'begin':
        if (stars.phase !== 'idle' || !unit(m.q, 4) || !seedOk(m.seed)) return;
        bearing.fromArray(m.q).normalize();
        stars.hold(true, 0, { get eye() { return frame.eye; }, quat: bearing }, null, m.seed);
        break;
      case 'circle':
        if (Number.isFinite(m.x) && Number.isFinite(m.y) && Math.max(Math.abs(m.x), Math.abs(m.y)) <= Math.PI / 2)
          stars.writeAt(m.x, m.y);
        break;
      case 'fire':
        if (stars.phase === 'draw') stars.hold(false, 0, frame, null, 0);
        break;
      case 'great':
        stars.great(frame, true);
        break;
      case 'beam':
        if (stars.phase !== 'great' || !point(m.p, 3) || !unit(m.v, 3)) return;
        p.fromArray(m.p);
        if (p.distanceTo(frame.eye) > 18) return stars.cancel();
        dir.fromArray(m.v).normalize();
        stars.looseGreat({ eye: p.clone(), quat: new Quaternion().setFromUnitVectors(forward, dir) });
        break;
      case 'drop':
        if (stars.phase === 'great') stars.cancel();
        else stars.drop();
        break;
      case 'stone': {
        if (!earth.drawing) stones = 0;
        const eye = caster.eye.position;
        if (stones >= 8 || !Number.isFinite(m.x) || !Number.isFinite(m.z) ||
            Math.hypot(m.x - eye.x, m.z - eye.z) > 68) return;
        earth.circleAt(m);
        stones++;
        break;
      }
      case 'rise':
        if (!stones || !point(m.p, 3) || !seedOk(m.seed)) return;
        stones = 0;
        earth.loose(p.fromArray(m.p), m.seed);
        break;
      case 'forget':
        earth.drop();
        stones = 0;
        break;
    }
  }
  return { receive, reset() { stones = 0; } };
}

// The host uses the actual flight segments and dragon landings. Neither a
// shot's second pass at its goal nor a dragon with both a bite and an area
// impact can hurt the wizard twice.
export function watchStars({ kit, from, targets, camera, host, eye, seats, active, by }) {
  const { constellation, earth } = kit;
  const fwd = new Vector3(), diff = new Vector3(), nearest = new Vector3();
  function aimed(radius) {
    let best = null, reach = 140;
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const origin = eye();
    for (const t of targets) if (t.live()) {
      const f = t.target.feet;
      diff.set(f.x, f.y + 1.1, f.z).sub(origin);
      const along = diff.dot(fwd);
      if (along > 0 && along < reach && diff.addScaledVector(fwd, -along).lengthSq() < radius * radius) {
        best = t;
        reach = along;
      }
    }
    return best;
  }
  constellation.target = () => aimed(1.25)?.chest() ?? null;
  const well = {};
  constellation.sink = p => gravityInRoom(seats, active, by, p, well);
  constellation.passed = (a, b, great, shot) => {
    if (!host || shot?.hit) return;
    fwd.subVectors(b, a);
    const lengthSq = Math.max(1e-7, fwd.lengthSq());
    let first = null, at = Infinity;
    for (const t of targets) if (t.live()) {
      const f = t.target.feet;
      diff.set(f.x - a.x, f.y + 1.05 - a.y, f.z - a.z);
      const along = Math.max(0, Math.min(1, diff.dot(fwd) / lengthSq));
      nearest.copy(a).addScaledVector(fwd, along);
      const dy = Math.max(0, Math.abs(nearest.y - f.y - 1.05) - .6);
      if (Math.hypot(nearest.x - f.x, dy, nearest.z - f.z) > (great ? 1.45 : .8)) continue;
      if (great) t.deal(58, 6, a, false, 'great');
      else if (along < at) { at = along; first = t; }
    }
    if (first) {
      if (shot) shot.hit = true;
      first.deal(4, 0, a, false, 'constellation');
    }
  };

  let chasing = null, generation = -1;
  earth.loosed = () => {
    chasing = aimed(1.5);
    generation = chasing?.generation;
  };
  const present = () => chasing?.generation === generation && !!chasing?.live();
  earth.rival = {
    get present() { return present(); },
    get feet() { return chasing.target.feet; },
    knock() {}, // the landing hook also includes near misses
  };
  earth.landed = (p, v) => {
    if (!host) return;
    const origin = Math.hypot(v.x, v.z) > .22 ? nearest.copy(p).addScaledVector(v, -6) : from.feet;
    for (const t of targets) if (t.live()) {
      const f = t.target.feet;
      const d = Math.hypot(p.x - f.x, p.y - f.y - 1.1, p.z - f.z);
      if (d > 4) continue;
      t.deal(d < 2.5 ? 12 : 6, d < 2.5 ? 2 : 1, origin, false, 'earth', 3);
    }
  };
  return {
    tick() { if (chasing && !present()) chasing = null; },
    reset() { chasing = null; },
  };
}
