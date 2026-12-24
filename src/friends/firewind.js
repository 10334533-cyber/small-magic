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
export function createFirewind({ host, local, caster, camera, fx, fire, ruin, send, ready }) {
  // Label the storm by its owner's seat, not the source of the Fire shot.
  const kits = host ? [local, caster] : [caster, local];
  const eyes = host ? [camera, caster.eye] : [caster.eye, camera];
  const storms = kits.map(blank), delta = new Vector3();
  let count = 0, doused = 0;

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
    const { cast } = kits[1 - i].spells, s = storms[i];
    if (cast.pour !== 'frost' || !s.vortex) return false;
    const eye = eyes[1 - i], p = kits[i].twister.base;
    // The stream can hit the funnel above ground. Stop at the actual
    // spell's wall / wizard contact, or at its native 17 m reach.
    if (cast.target) {
      if (Math.abs(cast.target.y - p.y) < 2 &&
          Math.hypot(cast.target.x - p.x, cast.target.z - p.z) <= s.vortex.r0 + cast.spread) return true;
      delta.subVectors(cast.target, eye.position);
    } else eye.getWorldDirection(delta).multiplyScalar(17);
    return entry(s.vortex, eye.position, delta, .3) !== null;
  }

  function bolt(i, b, dt) {
    const s = storms[i];
    if (!s.vortex || !kits[i].twister.down || !ready()) return false;
    delta.copy(b.v);
    delta.y -= 3.2 * dt;
    delta.multiplyScalar(dt);
    const t = entry(s.vortex, b.p, delta, .3 + .3 * b.big);
    if (t === null) return false;
    const far = delta.length() * t;
    if (far > 0 && ruin?.ray(b.p, delta.normalize(), far) != null) return false;
    // Both simulations can swallow a bolt immediately. Only the host
    // changes the fire level, including when a storm crosses wild fire.
    if (host) { s.cold = 0; s.surge = .42; }
    return true;
  }

  kits.forEach((kit, i) => {
    kit.spells.firewind = (b, dt) => bolt(1 - i, b, dt);
    kit.twister.temper = (native, vortex, dt) => {
      if (!ready()) return native;
      const s = storms[i];
      s.vortex = vortex;
      if (!host) return s.heat;
      if (s.cold > 0) return 0;
      if (s.surge > 0) return Math.min(1, Math.max(.34, native + dt * 2.8));
      return native;
    };
  });

  function tick(dt) {
    if (!ready()) return;
    for (let i = 0; i < 2; ++i) {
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
    if (host || (i !== 0 && i !== 1) || !Number.isFinite(heat) || heat < 0 || heat > 1 ||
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
    reset();
    for (const kit of kits) {
      delete kit.spells.firewind;
      delete kit.twister.temper;
    }
  }
  return { tick, receive, reset, dispose, get count() { return count; }, get doused() { return doused; } };
}
