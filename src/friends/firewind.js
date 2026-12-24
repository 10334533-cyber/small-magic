import { Vector3 } from 'three';

// Use the same taper and lean as Twister's volume shader. A bolt crossing
// between two frames should still be caught, even on a slow guest.
function entry(v, p, d, width) {
  const steps = Math.max(1, Math.min(24, Math.ceil(d.length())));
  for (let j = 0; j <= steps; j++) {
    const t = j / steps, y = p.y + d.y * t - v.y;
    if (y < -.45 || y > v.H) continue;
    const h = Math.max(0, y / v.H), tilt = h ** 1.6;
    const x = p.x + d.x * t - v.x - tilt * v.lx, z = p.z + d.z * t - v.z - tilt * v.lz;
    const r = v.r0 + (v.r1 - v.r0) * h ** 1.8 + width;
    if (x * x + z * z <= r * r) return t;
  }
  return null;
}

// The burning funnel, its glow, embers, ground and tree ignition all come
// from the existing Tornado. Only the change of element gets a short burst.
function burst(fx, p, steam) {
  for (let j = 0; j < 30; j++) {
    const a = j * 2.4, x = Math.cos(a), z = Math.sin(a), r = 2 + j / 18;
    fx.spawn({
      kind: steam ? 2 : j % 3 ? 1 : 0, x: p.x + x * r, y: p.y + .35 + .11 * j, z: p.z + z * r,
      vx: -z * 11, vz: x * 11, vy: 6 + j % 8, drag: .6, life: .56 + j / 50,
      size: steam ? [.65, 2.2] : j % 3 ? [.14, .015] : [.82, .12],
      colour: steam ? [.74, .91, 1] : [1, .61, .14], alpha: steam ? .42 : .9,
    });
  }
}

const blank = () => ({ vortex: null, heat: 0, cold: 0, surge: 0, burning: false, last: 0, pending: '' });
export function createFirewind({ host, local, caster, camera, fx, fire, ruin, send, ready = () => true,
  kits = host ? [local, caster] : [caster, local], active = () => true, mine = host ? 0 : 1 }) {
  // Every storm belongs to the caster of Tornado, regardless of who
  // supplies the fire or frost. Heat remains independent across storms.
  const storms = kits.map(blank), delta = new Vector3();
  let count = 0, doused = 0, disposed = false;

  function transition(i, hot) {
    const s = storms[i], p = kits[i].twister.base;
    s.burning = hot;
    if (hot) count++;
    else {
      doused++;
      s.cold = 1.5;
      s.surge = 0;
      fire.quench(p.x, p.z, 5.5);
    }
    burst(fx, p, !hot);
  }

  function frost(i) {
    const s = storms[i], p = kits[i].twister.base;
    for (let j = 0; j < kits.length; ++j) {
      if (i === j || !kits[j] || !active(j)) continue;
      const { cast } = kits[j].spells;
      if (cast.pour !== 'frost') continue;
      const eye = j === mine ? camera : kits[j].eye;
      // The stream can hit the funnel above ground. Stop at the actual
      // spell's wall / wizard contact, or at its native 17 m reach.
      if (cast.target) {
        if (Math.abs(cast.target.y - p.y) < 2 &&
            Math.hypot(cast.target.x - p.x, cast.target.z - p.z) <= s.vortex.r0 + cast.spread) return true;
        delta.subVectors(cast.target, eye.position);
      } else eye.getWorldDirection(delta).multiplyScalar(17);
      if (entry(s.vortex, eye.position, delta, .3) !== null) return true;
    }
    return false;
  }

  function bolt(by, b, dt) {
    if (disposed || !ready() || !active(by)) return false;
    delta.copy(b.v);
    delta.y -= 3.2 * dt;
    delta.multiplyScalar(dt);
    let first = Infinity, owner = -1;
    for (let i = 0; i < kits.length; ++i) {
      const s = storms[i];
      if (i === by || !s.vortex || !kits[i]?.twister.down || !active(i)) continue;
      const t = entry(s.vortex, b.p, delta, .3 + .3 * b.big);
      if (t !== null && t < first) { first = t; owner = i; }
    }
    if (owner < 0) return false;
    const far = delta.length() * first;
    if (far > 0 && ruin?.ray(b.p, delta.normalize(), far) != null) return false;
    // A bolt can light only the first funnel along the unobstructed path.
    // Every client predicts its removal, but only the host can set heat.
    if (host) { storms[owner].cold = 0; storms[owner].surge = .42; }
    return true;
  }

  const bound = kits.map(() => null);
  function attach(i) {
    const old = bound[i];
    if (old) {
      delete old.spells.firewind;
      delete old.twister.temper;
    }
    const kit = bound[i] = disposed ? null : kits[i];
    const s = storms[i] = blank();
    if (!kit) return;
    kit.spells.firewind = (b, dt) => bolt(i, b, dt);
    kit.twister.temper = (native, vortex, dt) => {
      if (!ready() || !active(i)) return native;
      s.vortex = vortex;
      if (!host) return s.heat;
      if (s.cold > 0) return 0;
      if (s.surge > 0) return Math.min(1, Math.max(.34, native + dt * 2.8));
      return native;
    };
  }
  for (let i = 0; i < kits.length; ++i) attach(i);

  function tick(dt) {
    if (disposed || !ready()) return;
    for (let i = 0; i < kits.length; ++i) {
      if (!kits[i] || !active(i)) continue;
      const s = storms[i], tw = kits[i].twister;
      if (tw.phase === 'idle' || tw.phase === 'lift') {
        if (s.vortex || s.heat) Object.assign(s, blank());
        continue;
      }
      if (!host || !s.vortex) continue;
      s.surge = Math.max(0, s.surge - dt);
      s.cold = Math.max(0, s.cold - dt);
      const chill = frost(i);
      if (chill) s.cold = 1.5;
      s.heat = chill ? 0 : tw.fire;
      if (s.heat >= .3 && !s.burning) {
        transition(i, true);
        s.pending = 'lit';
      } else if (chill && s.burning) {
        transition(i, false);
        s.pending = 'cold';
      } else if (s.heat <= .02 && s.burning) {
        s.pending = 'out';
        s.burning = false;
      }
      // Sync only material changes in heat, never a particle or a mesh.
      if (s.pending || Math.abs(s.last - s.heat) >= .08 || (s.last && !s.heat)) {
        if (send({ op: 'firewind', i, heat: s.heat, change: s.pending }) !== false) {
          s.last = s.heat;
          s.pending = '';
        }
      }
    }
  }
  function receive({ i, heat, change }) {
    if (host || disposed || !Number.isInteger(i) || !kits[i] || !active(i) || !Number.isFinite(heat) || heat < 0 || heat > 1 ||
        !['', 'lit', 'cold', 'out'].includes(change)) return;
    const s = storms[i];
    s.heat = heat;
    if (change === 'lit' && !s.burning) transition(i, true);
    else if (change === 'cold' && s.burning) transition(i, false);
    if (heat <= .02 || change === 'out') s.burning = false;
  }
  function reset() {
    count = doused = 0;
    for (const s of storms) Object.assign(s, blank());
  }
  function dispose() {
    disposed = true;
    reset();
    for (let i = 0; i < kits.length; i++) attach(i);
  }
  return { attach, tick, receive, reset, dispose, get count() { return count; }, get doused() { return doused; } };
}
