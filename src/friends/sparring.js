import { Vector3 } from 'three';
import { createGreatShield } from '../great-shield.js';
import { createBind } from '../bind.js';
import { createDuo, DIAL, LIFE, WARD } from './duo.js';
import { watchCasts } from './contacts.js';

const finite = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
function valid(m) {
  if (typeof m.on !== 'boolean' || m.seats?.length !== 2 || !Array.isArray(m.seats) ||
      !m.seats.every(s => s && finite(s.hp, LIFE) && finite(s.ward, WARD) && typeof s.guard === 'boolean' &&
        finite(s.safe, 2) && finite(s.down, 2.4) && finite(s.bound, 5) && finite(s.charge, 3))) return false;
  const e = m.event;
  return !e || e.reset === true || ((e.i === 0 || e.i === 1) &&
    (e.spawn === true || (finite(e.loss, LIFE) && finite(e.absorbed, WARD) &&
      (!e.push || (Array.isArray(e.push) && e.push.length === 3 && e.push.every(n => finite(Math.abs(n), 12)))))));
}

// Seat zero is always the host, including in messages and damage callbacks.
export function createSparring(options) {
  const { host, local, caster, avatar, model, me, camera, scene, world, sound, fx,
    walker, ready, send, spawn, cancel, ruin } = options;
  const mine = host ? 0 : 1, theirs = 1 - mine;
  const order = (a, b) => host ? [a, b] : [b, a];
  const players = order(walker, avatar.remote), models = order(me, model), kits = order(local, caster);
  const face = new Vector3(), impulse = new Vector3(), otherEye = new Vector3();
  const duo = createDuo(packet => {
    apply(packet);
    if (ready()) send({ op: 'spar', ...packet });
  });
  let state = { on: false, seats: duo.seats.map(s => ({...s})) };
  let shields, binds, y0 = 0, notice = '', noticeTime = 0, guard = false;
  const watch = kits.map((kit, by) => watchCasts({
    kit, from: players[by], target: players[1 - by], index: 1 - by, state: () => state,
    host, world, ruin, hit, eye: () => by === mine ? camera.position : caster.eye.position,
    heard: by === mine ? null : caster.explosionCue,
    sendCut: by !== mine ? null : (eye, a, b) => {
      if (ready()) send({ op: 'cut', p: eye.toArray(), a: a.toArray(), b: b.toArray() });
    },
  }));
  function prepare() {
    if (shields) return;
    shields = players.map(() => createGreatShield({ scene, camera }));
    binds = models.map(wizard => wizard && createBind({ scene, fx, camera, world, wizard,
      heard: (what, data) => sound?.cue(what, data) }));
  }
  function hit(i, amount, shove, origin, bind) {
    const p = players[i], a = players[1 - i].feet;
    // A dive or a planted Rift already has control of the character rig.
    if (bind && (kits[i].nadir.locked || kits[i].zenith.locked || kits[i].rift.locked)) return;
    const yaw = p.yaw;
    let x = p.feet.x - origin.x, z = p.feet.z - origin.z;
    if (x*x + z*z < 1) { x = p.feet.x - a.x; z = p.feet.z - a.z; }
    const d = Math.hypot(x, z) || 1;
    const faces = (x * Math.sin(yaw) + z * Math.cos(yaw)) / d <= -.05;
    const push = shove ? [x / d * shove, Math.min(6, .8 * Math.abs(shove)), z / d * shove] : null;
    duo.strike(i, amount, faces, push, bind);
  }
  function stop(i) {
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
      guard = false;
      impulse.set(0, 0, 0);
      noticeTime = 0;
      for (const w of watch) w.reset();
      if (shields) for (const b of binds) b?.clear();
    }
    for (let i = 0; i < 2; i++) {
      const before = prev.seats[i], now = state.seats[i], shield = shields?.[i];
      if (e?.i === i && e.absorbed && before.guard) {
        const lost = Math.ceil(before.ward / DIAL) - Math.ceil(now.ward / DIAL);
        if (lost) shield.take(lost, 0, .12);
        else shield.strain(1 - (now.ward % DIAL) / DIAL, 0, .12);
      }
      if (before.guard && !now.guard && now.ward) shield.lower();
      if (!before.guard && now.guard) shield.raise(Math.ceil(now.ward / DIAL));
      if (!before.hp && now.hp && i === mine) spawn();
      if (before.hp && !now.hp) { binds[i]?.clear(); stop(i); }
    }
    if (!e || e.reset || e.spawn) return;
    const { i, bind, loss, absorbed, push } = e;
    const s = state.seats[i];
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
      walker.vel.y = Math.max(walker.vel.y, push[1]);
      walker.grounded = false;
    }
    noticeTime = s.hp ? .72 : 2;
    notice = !s.hp ? (i === mine ? 'Fallen' : 'Friend down') :
      absorbed && !s.ward ? 'Shield broken' : !loss ? 'Blocked' :
      bind ? 'Chained' : i === mine ? '−' + loss + ' HP' : loss + ' damage';
  }
  function reset(on = false) {
    if (host) duo.set(on);
    else apply({ on: false, seats: duo.seats.map(s => ({...s})), event: { reset: true } });
  }
  function input(inp, blocked) {
    const s = state.seats[mine];
    guard = !!(state.on && !blocked && inp.strafe && s.hp && s.ward && !s.bound &&
      !local.rift.locked && !local.nadir.locked && !local.zenith.locked);
    if (host) duo.protect(0, guard);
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
    if (host) duo.tick(dt);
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
      shields[i].update(dt, p.feet, null, p.feet.y, face);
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
    reset, input, before, tick, mine,
    toggle() {
      if (!host || !ready()) return false;
      reset(!state.on);
      return true;
    },
    receive(m) { if (!host && valid(m)) apply(m); },
    peerGuard(requested) { if (host) duo.protect(1, requested); },
    get on() { return state.on; }, get guard() { return guard; },
    get dead() { return !state.seats[mine].hp; },
    get bound() { return state.seats[mine].bound > 0; },
    get remoteDead() { return !state.seats[theirs].hp; },
    get remoteBound() { return state.seats[theirs].bound > 0; },
    get health() { return state.seats; },
    get notice() { return noticeTime > 0 ? notice : ''; },
  };
}
