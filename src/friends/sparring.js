import { Group, Vector3 } from 'three';
import { createGreatShield } from '../great-shield.js';
import { createBind } from '../bind.js';
import { createDuo, DIAL, LIFE, WARD, RECHARGE, RETURN_MAX, RECOVERY, SEATS } from './duo.js';
import { watchCasts } from './contacts.js';

const finite = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
const seat = i => Number.isInteger(i) && i >= 0 && i < SEATS;
const signed = n => Math.max(-12, Math.min(12, n));
const ARC = Math.cos(1.4), REACH = 32;
const locked = kit => kit.nadir.locked || kit.zenith.locked || kit.rift?.locked ||
  kit.smite?.lifts || kit.gaze?.phase === 'open';
function valid(m) {
  if (typeof m.on !== 'boolean' || !Array.isArray(m.seats) || m.seats.length !== SEATS ||
      !m.seats.every(s => s && finite(s.hp, LIFE) && finite(s.ward, WARD) && typeof s.guard === 'boolean' &&
        finite(s.safe, 2) && finite(s.down, 2.4) && finite(s.bound, 5) && finite(s.charge, RECHARGE) &&
        finite(s.stored, RETURN_MAX * 2) && finite(s.recovery, RECOVERY) && finite(s.chill, .75))) return false;
  const e = m.event;
  if (!e || e.reset === true) return true;
  if (!seat(e.i) || (e.by !== undefined && !seat(e.by))) return false;
  if (e.spawn === true) return true;
  if (e.healed != null) return finite(e.healed, 6);
  if (e.back != null) return e.back > 0 && finite(e.back, RETURN_MAX);
  return finite(e.loss, LIFE) && finite(e.absorbed, 2 * WARD) &&
    (!e.push || (Array.isArray(e.push) && e.push.length === 3 && e.push.every(n => Number.isFinite(n) && Math.abs(n) <= 12)));
}

// Seat zero is always the host. The same indices are used for targeting,
// rendering, and the host's health snapshots even while a seat is empty.
export function createSparring(options) {
  const { host, seats, mine, camera, scene, world, sound, fx,
    ready, send, spawn, cancel, ruin } = options;
  const { kit: local, walker } = seats[mine];
  const active = i => seat(i) && !!seats[i] && (i === mine || options.active(i));
  const together = () => seats.some((s, i) => i !== mine && active(i));
  const face = new Vector3(), impulse = new Vector3(), otherEye = new Vector3(), tip = new Vector3();
  const returns = Array(SEATS).fill(null), ray = new Vector3();
  const watch = Array(SEATS).fill(null), effects = Array(SEATS).fill(null);
  let retry = false;
  const duo = createDuo(packet => {
    apply(packet);
    retry = ready() && send({ op: 'spar', ...packet }) === false;
  });
  let state = { on: false, seats: duo.seats.map(s => ({...s})) };
  let y0 = 0, notice = '', noticeTime = 0, guard = false, counter = false;

  // The underlying wizard and spell controllers may be cached by the room.
  // Reset just this seat's hooks, counters and targeting history on reuse.
  function attach(by) {
    returns[by] = null;
    watch[by] = null;
    for (const observer of watch) observer?.forget(by);
    releaseEffects(by);
    duo.clear(by);
    // A previous packet may still be waiting to leave the relay queue.
    const health = state.seats.slice();
    health[by] = { ...duo.seats[by] };
    state = { on: state.on, seats: health };
    if (!active(by)) return;
    const { kit, model, walker: from } = seats[by];
    const eye = by === mine ? camera : kit.eye;
    watch[by] = watchCasts({
      kit, seats, active, mine, by, from, state: () => state,
      cut: c => options.cut?.(by, c), model, remote: by !== mine,
      camera: eye, fx, scene, send, host, world, ruin, hit, mend: duo.mend,
      eye: () => eye.position, heard: by === mine ? null : kit.explosionCue,
      sendCut: by !== mine ? null : (eye, a, b) => {
        if (ready()) send({ op: 'cut', p: eye.toArray(), a: a.toArray(), b: b.toArray() });
      },
    });
  }
  function cue(i, what, details) {
    if (i === mine || (what !== 'shieldLayer' && active(i) &&
        seats[i].walker.feet.distanceToSquared(walker.feet) < 20 ** 2))
      sound?.cue('night', { what, ...details });
  }
  // Guards and chains are expensive. Allocate them only for a wizard who
  // actually uses them, then retire their meshes when that wizard leaves.
  function group(i) {
    if (!effects[i]) {
      const node = new Group();
      scene.add(node);
      effects[i] = { node };
    }
    return effects[i];
  }
  function guardFor(i) {
    const body = group(i);
    if (!body.shield) {
      body.shield = createGreatShield({ scene: body.node, camera });
      body.shield.onLayer = j => cue(i, 'shieldLayer', { i: j, n: Math.ceil(state.seats[i].ward / DIAL) });
    }
    return body.shield;
  }
  function releaseEffects(i) {
    const body = effects[i];
    if (!body) return;
    body.node.removeFromParent();
    const resources = new Set();
    body.node.traverse(o => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      if (o.material) for (const m of [].concat(o.material)) resources.add(m);
    });
    for (const resource of resources) resource.dispose();
    effects[i] = null;
  }
  function hit(i, amount, shove, origin, bind, key, lift, by) {
    if (!host || !active(i) || (by != null && (!active(by) || by === i))) return false;
    const { walker: p, kit } = seats[i];
    if (bind && locked(kit)) return false;
    let x = p.feet.x - origin.x, z = p.feet.z - origin.z;
    if (x*x + z*z < 1 && by != null) {
      const a = seats[by].walker.feet;
      x = p.feet.x - a.x;
      z = p.feet.z - a.z;
    }
    const d = Math.hypot(x, z) || 1;
    const faces = (x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / d <= -ARC;
    const push = shove || lift ? [x / d * signed(shove), signed(lift ?? Math.min(6, .8 * Math.abs(shove))), z / d * signed(shove)] : null;
    return duo.strike(i, amount, faces, push, bind, key, by);
  }
  function impact(p, radius, amount, key) {
    if (!host || !state.on || !ready() || !(radius > 0)) return;
    // A clash belongs to neither caster. Keep resolving everyone in range
    // even if one of the wizards who started it falls.
    for (let i = 0; i < SEATS; i++) {
      if (!active(i)) continue;
      const feet = seats[i].walker.feet;
      const d = Math.max(0, ray.copy(feet).setY(feet.y + 1).distanceTo(p) - 1);
      if (d < radius) hit(i, amount * (1 - .65 * d / radius), 8 * (1 - d / radius), p, false, key + 'Clash');
    }
  }
  // Sweep only this frame's distance. A dodging wizard behind the wave
  // cannot be struck when it reaches the next wizard down the line.
  function advanceCounter(i, dt) {
    const shot = returns[i];
    if (!shot || shot.spent || !active(i)) return;
    shot.t += dt;
    const reach = Math.min(REACH, 1.4 + 110 * shot.t ** 2 + 16 * shot.t);
    const width = .6 + shot.radius * (1 + .6 * shot.t);
    let closest = Infinity, target = -1;
    for (let j = 0; j < SEATS; j++) {
      if (j === i || !active(j) || !state.seats[j].hp || state.seats[j].safe) continue;
      const feet = seats[j].walker.feet;
      ray.copy(feet).setY(feet.y + 1.12).sub(shot.origin);
      const d = ray.length();
      if (d < Math.max(.01, shot.travelled) || d > reach || d >= closest) continue;
      const dot = ray.normalize().dot(shot.direction);
      if (dot < .92 || d * d * (1 - dot * dot) > width * width) continue;
      const limit = d - .4;
      if (limit > 0 && (!world.aim(shot.origin, ray, limit).none || ruin?.ray(shot.origin, ray, limit) != null)) continue;
      closest = d;
      target = j;
    }
    shot.travelled = reach;
    shot.spent = target !== -1 || reach === REACH;
    if (target !== -1) hit(target, shot.amount, 2.5, shot.origin, false, 'counter', undefined, i);
  }
  function stop(i) {
    returns[i] = null;
    if (i === mine) {
      cancel();
      local.spells.reset();
      local.spells.rested();
      walker.vel.set(0, 0, 0);
      walker.ghost = false;
      walker.aloft = null;
      walker.hang = false;
      impulse.set(0, 0, 0);
    } else seats[i].kit.reset();
  }
  function bind(i, by) {
    const { walker: p, model } = seats[i];
    if (i === mine) {
      impulse.set(0, 0, 0);
      y0 = p.feet.y;
      local.spells.release(true);
      cancel();
    }
    if (!model) return;
    const body = group(i);
    body.bind ??= createBind({ scene: body.node, fx, camera, world, wizard: model,
      heard: (what, data) => sound?.cue(what, data) });
    // Another player can land fresh Chains as the previous ones release.
    if (body.bind.holding) body.bind.clear();
    if (!model.body.visible) model.body.position.copy(p.feet);
    const from = active(by) ? seats[by].walker.feet : camera.position;
    body.bind.take(null, otherEye.copy(from).setY(from.y + 1.6), true);
  }
  function apply(packet) {
    const prev = state, e = packet.event;
    state = packet;
    if (e?.reset || prev.on !== state.on) {
      guard = counter = false;
      returns.fill(null);
      impulse.set(0, 0, 0);
      noticeTime = 0;
      for (const w of watch) w?.reset();
      for (const body of effects) body?.bind?.clear();
    }
    for (let i = 0; i < SEATS; i++) {
      if (!active(i)) continue;
      const before = prev.seats[i], now = state.seats[i], shield = effects[i]?.shield;
      if (shield?.up && before.ward > now.ward) {
        const lost = Math.ceil(before.ward / DIAL) - Math.ceil(now.ward / DIAL);
        if (lost) {
          shield.take(lost, 0, .12);
          cue(i, 'shieldBreak', { n: lost, last: !now.ward });
        } else {
          shield.strain(1 - (now.ward % DIAL) / DIAL, 0, .12);
          cue(i, 'shieldHit');
        }
      }
      if (shield?.up && !now.guard && now.ward) {
        const thrown = e?.i === i && !!e.back;
        shield.lower(thrown);
        if (!e?.reset) cue(i, thrown ? 'shieldBack' : 'shieldOut', { n: Math.ceil(now.ward / DIAL) });
      }
      if (!shield?.up && now.guard) {
        guardFor(i).raise(Math.ceil(now.ward / DIAL));
        cue(i, 'shieldUp');
      }
      if (!before.hp && now.hp && i === mine && state.on && !e?.reset) spawn();
      if (before.hp && !now.hp) { effects[i]?.bind?.clear(); stop(i); }
      if (!before.bound && now.bound) bind(i, e?.by);
      if (before.bound && !now.bound && effects[i]?.bind?.on) effects[i].bind.clear();
    }
    if (!e || e.reset || e.spawn || !active(e.i)) return;
    const { i, loss, push } = e;
    const s = state.seats[i];
    if (e.back) {
      const { feet, yaw, pitch } = seats[i].walker;
      const direction = new Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      returns[i] = { origin: feet.clone().setY(feet.y + 1.25), feet: feet.clone(), direction,
        radius: .55 + .36 * Math.ceil(s.ward / DIAL), amount: e.back, t: 0, travelled: 0, visual: .8, spent: false };
      return;
    }
    if (e.counterHit && loss) cue(i, 'shieldLands');
    // A fight between two friends mustn't cover a bystander's reticle.
    if (i !== mine && e.by !== mine) return;
    if (e.healed != null) {
      noticeTime = .55;
      notice = e.healed ? (i === mine ? '+' + e.healed + ' HP' : 'Healed · +' + e.healed + ' HP') : 'Thawed';
      return;
    }
    if (i === mine && push && s.hp) {
      impulse.x = push[0]; impulse.z = push[2];
      if (push[1]) {
        walker.vel.y = push[1] > 0 ? Math.max(walker.vel.y, push[1]) : Math.min(walker.vel.y, push[1]);
        walker.grounded = false;
      }
    }
    noticeTime = s.hp ? .72 : 2;
    notice = !s.hp ? (i === mine ? 'Fallen' : 'Friend down') :
      prev.seats[i].guard && !s.ward ? (loss ? 'Shattered · ' + loss + ' damage' : 'Shield broken') :
      !loss ? 'Blocked' : e.counterHit ? 'Returned · ' + loss + ' damage' :
      e.bind ? 'Chained' : i === mine ? '−' + loss + ' HP' : loss + ' damage';
  }
  function reset(on = false) {
    if (host) duo.set(on);
    else apply({ on: false, seats: duo.seats.map(s => ({...s})), event: { reset: true } });
  }
  function input(inp, blocked) {
    const s = state.seats[mine];
    const canGuard = state.on && !blocked && s.hp && s.ward && !s.bound && !s.recovery && !locked(local);
    guard = Boolean(canGuard && inp.strafe);
    counter = Boolean(canGuard && !inp.strafe);
    if (host) duo.protect(mine, guard, counter);
    if (s.hp && !s.bound) return;
    inp.move.x = inp.move.y = 0;
    inp.jump = inp.jumpHeld = inp.dash = inp.sprint = inp.drop = false;
    inp.cast = null;
    walker.vel.x = walker.vel.z = 0;
    walker.hang = false;
  }
  function before(dt) {
    const s = state.seats[mine];
    if (guard || !s.hp || s.bound) {
      if (local.spells.triggerHeld) cancel();
      local.spells.release(true);
      local.cleave.cancel();
      local.domain.cancel();
    }
    if (host) {
      // A full queue can reject the very last truce packet. Retry the
      // latest state only, never a stale hit, impulse or counter.
      if (retry && ready()) duo.sync();
      duo.tick(dt);
      for (let i = 0; i < SEATS; i++) advanceCounter(i, dt);
    }
    if (impulse.lengthSq() > .0001) {
      const k = 1 - Math.exp(-dt * 9);
      walker.shove(impulse.x * k, impulse.z * k);
      impulse.multiplyScalar(1-k);
    }
  }
  function drawShield(i, shield, dt) {
    const { walker: p, model } = seats[i];
    face.set(Math.sin(p.yaw) * Math.cos(p.pitch), -Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch));
    let crystal = null;
    if (shield.up) {
      if (model?.body.visible) crystal = model.held.heart(tip);
      else if (i === mine && options.staff) crystal = options.staff.tip(camera, tip);
    }
    // Once released, keep the flying glass on its original course even
    // when the caster has already turned or dashed away.
    const shot = returns[i];
    if (shot && !shield.up) {
      shield.update(dt, shot.feet, null, shot.feet.y, shot.direction);
      shot.visual -= dt;
      if (shot.visual <= 0) returns[i] = null;
    } else {
      returns[i] = null;
      shield.update(dt, p.feet, crystal, p.feet.y, face);
    }
    // Don't cancel the seven sequential breaks in the impact frame.
    if (shield.up && !state.seats[i].guard && !shield.n) shield.lower();
  }
  function tick(dt) {
    noticeTime = Math.max(0, noticeTime - dt);
    if (state.on) for (const w of watch) w?.tick(dt);
    for (let i = 0; i < SEATS; i++) {
      if (!effects[i] || !active(i)) continue;
      const { shield, bind: b } = effects[i];
      if (shield) drawShield(i, shield, dt);
      if (!b) continue;
      b.update(dt, dt);
      if (b.holding && i === mine) {
        const p = walker.feet;
        p.y = Math.min(y0 + b.lift, (world.ceiling(p.x, p.z, y0) ?? Infinity) - 1.85);
        walker.vel.set(0, 0, 0);
        walker.grounded = false;
      }
      b.pose();
    }
  }
  for (let i = 0; i < SEATS; i++) if (active(i)) attach(i);
  return {
    reset, input, before, tick, mine, impact, attach,
    dispose() {
      watch.fill(null);
      returns.fill(null);
      for (let i = 0; i < SEATS; i++) releaseEffects(i);
    },
    sync() {
      if (!host) return;
      if (state.on && !together()) reset();
      else duo.sync();
    },
    toggle() {
      if (!host || !ready() || !together()) return false;
      reset(!state.on);
      return true;
    },
    receive(m) { if (!host && valid(m)) apply(m); },
    peerGuard(i, requested, released) {
      if (!host || i === mine || !active(i)) return;
      const busy = locked(seats[i].kit);
      duo.protect(i, requested && !busy, released && !busy);
    },
    get slow() { return state.seats[mine].chill > 0 ? .75 : 1; },
    get counter() { return counter; },
    get on() { return state.on; }, get guard() { return guard; },
    get dead() { return !state.seats[mine].hp; },
    get bound() { return state.seats[mine].bound > 0; },
    deadAt(i) { return !state.seats[i].hp; },
    boundAt(i) { return state.seats[i].bound > 0; },
    get health() { return state.seats; },
    get layers() { return Math.ceil(state.seats[mine].ward / DIAL); },
    get notice() { return noticeTime > 0 ? notice : ''; },
  };
}
