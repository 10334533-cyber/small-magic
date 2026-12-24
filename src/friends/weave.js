import { Vector3 } from 'three';
import { rng } from '../noise.js';

// Small moving spells use the same wells, irrespective of friendly fire.
// Return the live centre, not a snapshot. Blue can move during a volley.
export function gravityAt(other, p, out) {
  const spells = other.spells ?? other;
  const hole = spells.hole, blue = spells.lodestar;
  if (hole && (hole.phase === 'open' || hole.phase === 'shut') && hole.grip > .04) {
    const reach = 18 + 10 * Math.min(1, hole.grip);
    if (p.distanceToSquared(hole.centre) < reach * reach) {
      out ??= {};
      out.kind = 'hole';
      out.at = hole.centre;
      out.r = Math.max(.55, hole.radius * 1.15);
      out.reach = reach;
      return out;
    }
  }
  if (blue && (blue.phase === 'out' || blue.phase === 'crush')) {
    const reach = 10 + blue.radius;
    if (p.distanceToSquared(blue.centre) < reach * reach) {
      out ??= {};
      out.kind = 'blue';
      out.at = blue.centre;
      out.r = Math.max(.8, blue.radius * 1.05);
      out.reach = reach;
      return out;
    }
  }
  return null;
}

const starWell = {};
// A star or bolt can have up to three competing wells. Give a core already
// in contact priority, then prefer the strongest pull, with ties in seat order.
// For bolts, keep every well for the sweep after the velocity has turned.
export function gravityInRoom(seats, active, by, p, out = {}, fields = null) {
  let best = null, power = -1;
  for (let i = 0; i < seats.length; i++) {
    const kit = seats[i]?.kit;
    const well = i !== by && kit && active(i) ? gravityAt(kit, p, fields?.[i] ?? starWell) : null;
    if (fields && !well) fields[i].kind = null;
    if (!well) continue;
    const d = p.distanceTo(well.at);
    const force = d < well.r ? 1 : (1 - d / well.reach) * (well.kind === 'hole' ? .26 : .2);
    if (force > power) {
      best = fields ? well : Object.assign(out, well);
      power = force;
    }
  }
  return best;
}

const v = () => new Vector3();
const colours = { cleave: [1, .83, .42], blue: [.12, .72, 1], hole: [.65, .25, 1] };
const slots = ['fire', 'vermilion', 'constellation'];
const kinds = Object.keys(colours);
const validPoint = p => Array.isArray(p) && p.length === 3 && p.every(x => Number.isFinite(x) && Math.abs(x) < 2048);

// The first entry into a sphere along p + t * step, with p relative to the centre.
function entry(p, step, radius) {
  const c = p.lengthSq() - radius * radius;
  if (c <= 0) return 0;
  const b = p.dot(step), d = step.lengthSq();
  if (b >= 0 || b * b < c * d) return Infinity;
  return (-b - Math.sqrt(b * b - c * d)) / d;
}

// Clip the whole step against a finite fan, including its edges. At 20 FPS,
// Vermilion can travel five metres between draws and skip the entire blade.
function crossing(s, p, step) {
  let lo = entry(p, step, s.reach), hi = 1;
  if (lo > 1) return Infinity;
  for (const side of s.planes) {
    const a = p.dot(side) + s.width, d = step.dot(side);
    if (a < 0 && d <= 0) return Infinity;
    if (a < 0) lo = Math.max(lo, -a / d);
    else if (d < 0) hi = Math.min(hi, -a / d);
    if (lo > hi) return Infinity;
  }
  return p.lengthSq() + lo * (2 * p.dot(step) + lo * step.lengthSq()) <= s.reach ** 2 + .0001 ? lo : Infinity;
}

// Fragments of a severed bolt fly apart along the blade. At a well, the
// sparks spiral in from the rim. These share the existing particle budget.
function flash(fx, kind, p, axis) {
  const blade = kind === 'cleave', colour = colours[kind];
  fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, size: [2.2, .08], life: .2, colour });
  const side = v().set(Math.abs(axis.x) < .8 ? 1 : 0, 1, 0).cross(axis);
  if (side.lengthSq() < .001) side.set(0, 0, 1).cross(axis);
  side.normalize();
  const arm = v(), speed = v();
  for (let j = 0; j < 18; ++j) {
    arm.copy(side).applyAxisAngle(axis, j * 2.4);
    if (blade) {
      speed.copy(axis).multiplyScalar((j % 2 ? -1 : 1) * (11 + j * .6)).addScaledVector(arm, 1 + j * .24);
      arm.multiplyScalar(.04);
    } else {
      speed.crossVectors(axis, arm).multiplyScalar(4.5).addScaledVector(arm, -7).addScaledVector(axis, 6);
      arm.multiplyScalar(1.1 + .09 * j);
    }
    fx.spawn({ kind: j % 5 ? 1 : 3, x: p.x + arm.x, y: p.y + arm.y, z: p.z + arm.z,
      vx: speed.x, vy: speed.y, vz: speed.z, size: [.105, .016], life: .19 + j * .01,
      colour: j % 4 ? colour : [1, .95, .8], drag: blade ? 3.5 : 1 });
  }
}

export function createWeave({ host, seats, mine, active, fx, send, world, ruin, ready = () => true }) {
  const hooks = Array(seats.length).fill(null);
  const cuts = Array.from(seats, () => []);
  const fields = Array.from(seats, () => ({}));
  const point = v(), step = v(), relative = v(), axis = v(), aim = v();
  const occupied = i => Number.isInteger(i) && i >= 0 && i < seats.length && !!seats[i] && active(i);
  const counts = { blue: 0, hole: 0, cleave: 0, bent: 0 };
  const pending = [];
  let serial = 0;

  function consume(by, spell, shot, kind, p, direction) {
    counts[kind]++;
    flash(fx, kind, p, direction);
    send({ op: 'weave', serial: ++serial, by, spell, kind, p: p.toArray(), axis: direction.toArray(),
      age: shot.life ?? shot.t, n: shot.n });
  }

  function turn(shot, field, distance) {
    aim.subVectors(field.at, shot.p);
    const d = aim.length();
    if (d <= field.r || shot.v.dot(aim) < 0) return;
    const strength = (1 - d / field.reach) * (field.kind === 'blue' ? .20 : .26);
    axis.crossVectors(shot.v, aim);
    if (axis.lengthSq() < 1e-9) return;
    // Turn per metre, preserving the bolt's launch speed and gravity. A
    // homing shot that has been caught cannot immediately snap back.
    const amount = Math.min(strength * distance, shot.v.angleTo(aim));
    if (amount <= .0001) return;
    shot.v.applyAxisAngle(axis.normalize(), amount);
    if (strength > .035 && shot.lock) shot.lock = false;
    if (!shot.curved) { counts.bent++; shot.curved = true; }
    fx.spawn({ kind: 3, x: shot.p.x, y: shot.p.y, z: shot.p.z, life: .18,
      size: [.105, .006], colour: colours[field.kind], alpha: .85 });
  }

  function intercept(by, shot, spell) {
    let t = Infinity, blade = null, field = null;
    for (let i = 0; i < seats.length; i++) {
      if (i === by || !occupied(i)) continue;
      // Constellation has its own gravity handler and supplies a clipped
      // path. For every other bolt decide the first actual contact.
      const well = fields[i];
      if (spell !== 'constellation' && well.kind) {
        const at = entry(relative.subVectors(shot.p, well.at), step, well.r);
        if (at < t) { t = at; field = well; blade = null; }
      }
      for (const s of cuts[i]) {
        const at = crossing(s, relative.subVectors(shot.p, s.eye), step);
        if (at < t) { t = at; blade = s; }
      }
    }
    if (t > 1) return false;
    point.copy(shot.p).addScaledVector(step, t);
    // Check the path only for an actual interception. Regular stars already
    // supply a segment clipped at the first wall or terrain hit.
    if (t > 0 && spell !== 'constellation') {
      const d = step.length() * t;
      axis.copy(step).normalize();
      const hit = world?.aim?.(shot.p, axis, d);
      if ((hit && !hit.none && hit.dist < d) || ruin?.ray(shot.p, axis, d) != null) return false;
    }
    if (blade) axis.copy(blade.along);
    else axis.subVectors(field.at, point).normalize();
    if (axis.lengthSq() < .01) axis.set(0, 1, 0);
    consume(by, spell, shot, blade ? 'cleave' : field.kind, point, axis);
    return true;
  }

  function fly(by, shot, dt, speed) {
    if (!ready() || !occupied(by)) return false;
    const field = gravityInRoom(seats, active, by, shot.p, null, fields);
    if (!field && !cuts.some(nonempty)) return false;
    if (field) turn(shot, field, dt * (speed ?? shot.v.length()));
    if (!host) return false;
    step.copy(shot.v).multiplyScalar((speed ?? 1) * dt);
    if (!speed) step.y -= 3.2 * dt * dt;
    return intercept(by, shot, speed ? 'vermilion' : 'fire');
  }

  const nonempty = list => list.length > 0;

  function detach(by) {
    cuts[by].length = 0;
    for (let i = pending.length - 1; i >= 0; i--) if (pending[i].by === by) pending.splice(i, 1);
    const hook = hooks[by];
    if (!hook) return;
    const { kit } = hook;
    if (kit.spells.weave === hook.fire) delete kit.spells.weave;
    if (kit.vermilion.weave === hook.vermilion) delete kit.vermilion.weave;
    if (kit.vermilion.scatter === hook.scatter) delete kit.vermilion.scatter;
    if (host && kit.constellation) kit.constellation.cut = null;
    hooks[by] = null;
  }

  function attach(by) {
    detach(by);
    const kit = seats[by]?.kit;
    if (!kit) return;
    const fire = (b, dt) => fly(by, b, dt) || kit.spells.firewind?.(b, dt);
    const vermilion = (s, dt, speed) => fly(by, s, dt, speed);
    // Both views use the same arc for a given wizard and clip slot. Matching
    // by slot also avoids drift if only one machine locks onto an earlier shot.
    const scatter = n => rng(Math.imul(4 * n + by, 0x9e3779b1));
    kit.spells.weave = fire;
    kit.vermilion.weave = vermilion;
    kit.vermilion.scatter = scatter;
    if (host && kit.constellation) kit.constellation.cut = (shot, end) => {
      if (!cuts.some(nonempty) || !ready() || !occupied(by)) return false;
      step.subVectors(end, shot.p);
      return intercept(by, shot, 'constellation');
    };
    hooks[by] = { kit, fire, vermilion, scatter };
  }
  for (let i = 0; i < seats.length; i++) attach(i);

  function cut(by, c) {
    if (!host || !ready() || !occupied(by)) return;
    const end = c.e1.clone().multiplyScalar(Math.sin(c.theta)).addScaledVector(c.e2, -Math.cos(c.theta));
    const along = c.e2.clone().applyAxisAngle(c.n, c.theta / 2);
    cuts[by].push({ eye: c.eye.clone(), planes: [c.n.clone(), c.n.clone().negate(), c.e2.clone(), end],
      reach: c.reach, width: c.shrine ? .54 : .85, life: c.shrine ? .09 : .16, along });
  }

  // Only the host cancels a projectile. Resolve the matching visual on the
  // peer, allowing for the different age of its replica. Never call burst.
  function retire(m) {
    if (!occupied(m.by)) return false;
    const kit = seats[m.by].kit, at = point.fromArray(m.p);
    if (m.spell === 'constellation') {
      // Stars launch in close volleys. Retire only the nearest replica.
      let nearest = null, best = 36;
      kit.constellation?.take(p => {
        const d = at.distanceToSquared(p);
        if (d < best) { nearest = p; best = d; }
        return false;
      });
      if (nearest) kit.constellation.take(p => p === nearest);
      return !!nearest;
    }
    const fire = m.spell === 'fire';
    const shots = fire ? kit.spells.bolts : kit.vermilion.shots;
    let best = -1, error = Infinity;
    for (let i = 0; i < shots.length; i++) {
      const b = shots[i], age = fire ? b.life : b.t;
      if (!fire && b.n !== m.n) continue;
      const offset = Math.abs(age - m.age);
      const d = at.distanceToSquared(b.p);
      if (offset > .22 || d > (fire ? 10 : 24) ** 2) continue;
      const cost = offset * 50 + Math.sqrt(d);
      if (cost < error) { best = i; error = cost; }
    }
    if (best < 0) return false;
    shots.splice(best, 1);
    return true;
  }

  function receive(m) {
    if (host || m?.op !== 'weave' || !Number.isSafeInteger(m.serial) || m.serial <= serial ||
        !occupied(m.by) || !slots.includes(m.spell) || !kinds.includes(m.kind) ||
        !validPoint(m.p) || !validPoint(m.axis) || Math.abs(Math.hypot(...m.axis) - 1) > .01 ||
        !Number.isFinite(m.age) || m.age < 0 || m.age > 5) return;
    serial = m.serial;
    counts[m.kind]++;
    flash(fx, m.kind, point.fromArray(m.p), axis.fromArray(m.axis).normalize());
    // A release edge and an instant interception can share a socket batch.
    if (!retire(m) && m.age < .12 && m.by !== mine && pending.length < 36) pending.push({ ...m, wait: .12 });
  }

  function tick(dt) {
    for (let i = pending.length - 1; i >= 0; i--) {
      const m = pending[i];
      if (retire(m) || (m.wait -= dt) <= 0) pending.splice(i, 1);
    }
    for (const blades of cuts) {
      for (let i = blades.length - 1; i >= 0; i--) {
        if ((blades[i].life -= dt) <= 0) blades.splice(i, 1);
      }
    }
  }
  function reset() {
    pending.length = serial = 0;
    for (const blades of cuts) blades.length = 0;
    for (const k of Object.keys(counts)) counts[k] = 0;
  }
  function dispose() {
    reset();
    for (let i = 0; i < seats.length; i++) detach(i);
  }
  return { attach, tick, cut, receive, reset, dispose, counts };
}
