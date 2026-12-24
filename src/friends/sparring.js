import { Vector3 } from 'three';
import { createGreatShield } from '../great-shield.js';
import { createBind } from '../bind.js';
import { createDuo, DIAL, LIFE, WARD, RECHARGE, RETURN_MAX, RECOVERY } from './duo.js';
import { watchCasts } from './contacts.js';

const finite = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
const signed = n => Math.max(-12, Math.min(12, n));
const ARC = Math.cos(1.4), REACH = 32;
const locked = kit => kit.nadir.locked || kit.zenith.locked || kit.rift?.locked ||
  kit.smite?.lifts || kit.gaze?.phase === 'open';
function valid(m) {
  if (typeof m.on !== 'boolean' || m.seats?.length !== 2 || !Array.isArray(m.seats) ||
      !m.seats.every(s => s && finite(s.hp, LIFE) && finite(s.ward, WARD) && typeof s.guard === 'boolean' &&
        finite(s.safe, 2) && finite(s.down, 2.4) && finite(s.bound, 5) && finite(s.charge, RECHARGE) &&
        finite(s.stored, RETURN_MAX * 2) && finite(s.recovery, RECOVERY) && finite(s.chill, .75))) return false;
  const e = m.event;
  if (!e || e.reset === true) return true;
  if (e.i !== 0 && e.i !== 1) return false;
  if (e.spawn === true) return true;
  if (e.healed != null) return finite(e.healed, 6);
  if (e.back != null) return e.back > 0 && finite(e.back, RETURN_MAX);
  return finite(e.loss, LIFE) && finite(e.absorbed, 2 * WARD) &&
    (!e.push || (Array.isArray(e.push) && e.push.length === 3 && e.push.every(n => Number.isFinite(n) && Math.abs(n) <= 12)));
}

// Seat zero is always the host, including in messages and damage callbacks.
export function createSparring(options) {
  const { host, local, caster, avatar, model, me, camera, scene, world, sound, fx,
    walker, ready, send, spawn, cancel, ruin } = options;
  const mine = host ? 0 : 1, theirs = 1 - mine;
  const order = (a, b) => host ? [a, b] : [b, a];
  const players = order(walker, avatar.remote), models = order(me, model), kits = order(local, caster);
  const face = new Vector3(), impulse = new Vector3(), otherEye = new Vector3(), tip = new Vector3();
  const returns = [null, null], ray = new Vector3();
  const duo = createDuo(packet => {
    apply(packet);
    if (ready()) send({ op: 'spar', ...packet });
  });
  let state = { on: false, seats: duo.seats.map(s => ({...s})) };
  let shields, binds, y0 = 0, notice = '', noticeTime = 0, guard = false, counter = false;
  const watch = kits.map((kit, by) => watchCasts({
    kit, other: kits[1 - by], from: players[by], target: players[1 - by], index: 1 - by, state: () => state,
    cut: c => options.weave?.cut(by === mine, c), model: models[by], remote: by !== mine,
    camera: by === mine ? camera : caster.eye, fx, scene, send,
    host, world, ruin, hit, mend: duo.mend, eye: () => by === mine ? camera.position : caster.eye.position,
    heard: by === mine ? null : caster.explosionCue,
    sendCut: by !== mine ? null : (eye, a, b) => {
      if (ready()) send({ op: 'cut', p: eye.toArray(), a: a.toArray(), b: b.toArray() });
    },
  }));
  function cue(i, what, details) {
    // Erebus's shield cues are first-person mixes, including seven layer
    // sounds. Only play a friend's impacts within earshot.
    if (i === mine || (what !== 'shieldLayer' && players[i].feet.distanceToSquared(walker.feet) < 20 ** 2))
      sound?.cue('night', { what, ...details });
  }
  function prepare() {
    if (shields) return;
    shields = players.map((_, i) => {
      const shield = createGreatShield({ scene, camera });
      shield.onLayer = j => cue(i, 'shieldLayer', { i: j, n: Math.ceil(state.seats[i].ward / DIAL) });
      return shield;
    });
    binds = models.map(wizard => wizard && createBind({ scene, fx, camera, world, wizard,
      heard: (what, data) => sound?.cue(what, data) }));
  }
  function hit(i, amount, shove, origin, bind, key, lift) {
    const p = players[i], a = players[1 - i].feet;
    // A dive or a planted Rift already has control of the character rig.
    if (bind && locked(kits[i])) return false;
    const yaw = p.yaw;
    let x = p.feet.x - origin.x, z = p.feet.z - origin.z;
    if (x*x + z*z < 1) { x = p.feet.x - a.x; z = p.feet.z - a.z; }
    const d = Math.hypot(x, z) || 1;
    const faces = (x * Math.sin(yaw) + z * Math.cos(yaw)) / d <= -ARC;
    const push = shove || lift ? [x / d * signed(shove), signed(lift ?? Math.min(6, .8 * Math.abs(shove))), z / d * signed(shove)] : null;
    return duo.strike(i, amount, faces, push, bind, key);
  }
  function impact(p, radius, amount, key) {
    if (!host || !state.on || !ready() || !(radius > 0)) return;
    // A clash belongs to neither caster. Resolve both victims even if the
    // first one falls, using the collision point for facing and knockback.
    for (const [i, player] of players.entries()) {
      const d = Math.max(0, ray.copy(player.feet).setY(player.feet.y + 1).distanceTo(p) - 1);
      if (d < radius) hit(i, amount * (1 - .65 * d / radius), 8 * (1 - d / radius), p, false, key + 'Clash');
    }
  }
  // Follow the same accelerating wave as Great Shield's thrown dials.
  // The host fixes the launch angle on release. Sidestepping, hiding behind
  // a wall, or raising another shield all work after the counter leaves.
  function advanceCounter(i, dt) {
    const shot = returns[i];
    if (!shot || shot.spent) return;
    const feet = players[1 - i].feet;
    ray.copy(feet).setY(feet.y + 1.12).sub(shot.origin);
    const d = ray.length();
    shot.t += dt;
    const reach = 1.4 + 110 * shot.t ** 2 + 16 * shot.t;
    if (d > reach && reach < REACH) return;
    shot.spent = true;
    if (d < .01 || d > REACH) return;
    const dot = ray.normalize().dot(shot.direction);
    // Cap the angle at close quarters and the width at a distance. A dash
    // sideways can clear even a fully charged throw.
    const width = .6 + shot.radius * (1 + .6 * shot.t);
    if (dot < .92 || d * d * (1 - dot * dot) > width * width) return;
    const limit = d - .4;
    if (limit > 0 && (!world.aim(shot.origin, ray, limit).none || ruin?.ray(shot.origin, ray, limit) != null)) return;
    hit(1 - i, shot.amount, 2.5, shot.origin, false, 'counter');
  }
  function stop(i) {
    returns.fill(null);
    if (i === mine) {
      cancel();
      local.spells.reset();
      local.spells.rested();
      walker.vel.set(0, 0, 0);
      walker.ghost = false;
      walker.aloft = null;
      walker.hang = false;
      impulse.set(0, 0, 0);
    } else caster.reset();
  }
  function apply(packet) {
    const prev = state, e = packet.event;
    state = packet;
    if (state.on) prepare();
    if (e?.reset) {
      guard = counter = false;
      returns.fill(null);
      impulse.set(0, 0, 0);
      noticeTime = 0;
      for (const w of watch) w.reset();
      if (shields) for (const b of binds) b?.clear();
    }
    for (let i = 0; i < 2; i++) {
      const before = prev.seats[i], now = state.seats[i], shield = shields?.[i];
      if (before.guard && before.ward > now.ward) {
        const lost = Math.ceil(before.ward / DIAL) - Math.ceil(now.ward / DIAL);
        if (lost) {
          shield.take(lost, 0, .12);
          cue(i, 'shieldBreak', { n: lost, last: !now.ward });
        } else {
          shield.strain(1 - (now.ward % DIAL) / DIAL, 0, .12);
          cue(i, 'shieldHit');
        }
      }
      if (before.guard && !now.guard && now.ward) {
        const thrown = e?.i === i && !!e.back;
        shield.lower(thrown);
        if (!e?.reset) cue(i, thrown ? 'shieldBack' : 'shieldOut', { n: Math.ceil(now.ward / DIAL) });
      }
      if (!before.guard && now.guard) {
        shield.raise(Math.ceil(now.ward / DIAL));
        cue(i, 'shieldUp');
      }
      if (!before.hp && now.hp && i === mine) spawn();
      if (before.hp && !now.hp) { binds[i]?.clear(); stop(i); }
    }
    if (!e || e.reset || e.spawn) return;
    const { i, bind, loss, push } = e;
    const s = state.seats[i];
    if (e.healed != null) {
      noticeTime = .55;
      notice = e.healed ? (i === mine ? '+' + e.healed + ' HP' : 'Healed · +' + e.healed + ' HP') : 'Thawed';
      return;
    }
    if (e.back) {
      const { feet, yaw, pitch } = players[i];
      const direction = new Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      returns[i] = { origin: feet.clone().setY(feet.y + 1.25), feet: feet.clone(), direction,
        radius: .55 + .36 * Math.ceil(s.ward / DIAL), amount: e.back, t: 0, visual: .8, spent: false };
      return;
    }
    if (e.counterHit && loss) cue(i, 'shieldLands');
    if (bind && s.hp) {
      const b = binds[i];
      if (i === mine) {
        impulse.set(0, 0, 0);
        y0 = players[i].feet.y;
        local.spells.release(true);
        cancel();
      }
      if (b) {
        if (!models[i].body.visible) models[i].body.position.copy(players[i].feet);
        b.take(null, otherEye.copy(players[1-i].feet).setY(players[1-i].feet.y + 1.6), true);
      }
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
      bind ? 'Chained' : i === mine ? '−' + loss + ' HP' : loss + ' damage';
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
    if (host) duo.protect(0, guard, counter);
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
      duo.tick(dt);
      advanceCounter(0, dt);
      advanceCounter(1, dt);
    }
    if (impulse.lengthSq() > .0001) {
      const k = 1 - Math.exp(-dt * 9);
      walker.shove(impulse.x * k, impulse.z * k);
      impulse.multiplyScalar(1-k);
    }
  }
  function tick(dt) {
    noticeTime = Math.max(0, noticeTime - dt);
    if (state.on) for (const w of watch) w.tick(dt);
    if (!shields) return;
    for (let i = 0; i < 2; i++) {
      const p = players[i], b = binds[i];
      face.set(Math.sin(p.yaw) * Math.cos(p.pitch), -Math.sin(p.pitch), Math.cos(p.yaw) * Math.cos(p.pitch));
      const shield = shields[i];
      let crystal = null;
      if (shield.up) {
        if (models[i]?.body.visible) crystal = models[i].held.heart(tip);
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
      // take() breaks the seven mesh layers in succession. Lowering them in
      // the impact frame would cancel the break animation on all seven.
      if (shield.up && !state.seats[i].guard && !shield.n) shield.lower();
      if (!b) continue;
      b.update(dt, dt);
      if (b.holding && i === mine) {
        p.feet.y = Math.min(y0 + b.lift, (world.ceiling(p.feet.x, p.feet.z, y0) ?? Infinity) - 1.85);
        p.vel.set(0, 0, 0);
        p.grounded = false;
      }
      b.pose();
    }
  }
  return {
    reset, input, before, tick, mine, impact,
    toggle() {
      if (!host || !ready()) return false;
      reset(!state.on);
      return true;
    },
    receive(m) { if (!host && valid(m)) apply(m); },
    peerGuard(requested, released) {
      if (host) {
        const busy = locked(caster);
        duo.protect(1, requested && !busy, released && !busy);
      }
    },
    get slow() { return state.seats[mine].chill > 0 ? .75 : 1; },
    get counter() { return counter; },
    get on() { return state.on; }, get guard() { return guard; },
    get dead() { return !state.seats[mine].hp; },
    get bound() { return state.seats[mine].bound > 0; },
    get remoteDead() { return !state.seats[theirs].hp; },
    get remoteBound() { return state.seats[theirs].bound > 0; },
    get health() { return state.seats; },
    get notice() { return noticeTime > 0 ? notice : ''; },
  };
}
