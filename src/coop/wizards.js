import { Vector3 } from 'three';
import { BOSS_SPELLS } from '../spells.js';
import { createAvatar } from '../friends/avatar.js';
import { createFriendModels } from '../friends/models.js';
import { createFriendCaster } from '../friends/caster.js';
import { createClashes } from '../friends/clash.js';
import { createWeave, gravityInRoom } from '../friends/weave.js';
import { linkStars } from '../friends/stars.js';

const vec = (p, n = 3) => Array.isArray(p) && p.length === n &&
  p.every(x => Number.isFinite(x) && Math.abs(x) < 10000);
const flag = x => x === undefined || typeof x === 'boolean';
const count = x => x === undefined || (Number.isSafeInteger(x) && x >= 0);
export const validWizardFrame = f => !!f && vec(f.p) && vec(f.eye) && vec(f.tip) && vec(f.v) &&
  vec(f.q, 4) && Math.abs(Math.hypot(...f.q) - 1) < .02 &&
  Number.isFinite(f.y) && Number.isFinite(f.pitch) && BOSS_SPELLS.includes(f.hand) &&
  typeof f.down === 'boolean' && typeof f.grounded === 'boolean' &&
  (f.fov === undefined || Number.isFinite(f.fov)) && (f.aspect === undefined || Number.isFinite(f.aspect)) &&
  flag(f.guard) && flag(f.parry) && flag(f.revive) && flag(f.dash) && flag(f.levitating) &&
  (f.layers === undefined || (count(f.layers) && f.layers <= 7)) && count(f.parries) && count(f.returns);
const edges = ['press', 'release', 'cancel', 'select'];
const ink = ['begin', 'circle', 'fire', 'drop'];
const stones = ['stone', 'rise', 'forget'];

// Match the real wizard's homing rules. No replica gets a damage callback.
// The boss handles the actual binding, so Chains only flicks the staff here.
function aimAtNight(kit, fight) {
  const { vermilion, constellation, earth, eye, spells } = kit;
  const aim = new Vector3(), delta = new Vector3(), near = new Vector3(), forward = new Vector3();
  const tall = () => fight.rules.tall * fight.size;
  const chest = () => aim.set(fight.me.x, fight.me.y + 1.15 * tall(), fight.me.z);
  const visible = () => fight.me.shown && fight.met && fight.ending < 0 && fight.state !== 'dead' && fight.state !== 'final';
  spells.chains = visible;
  vermilion.target = chest;
  vermilion.hits = (a, b) => {
    if (!visible() && !fight.last?.on) return null;
    delta.subVectors(b, a);
    const t = near.copy(chest()).sub(a).dot(delta) / Math.max(1e-6, delta.lengthSq());
    near.copy(a).addScaledVector(delta, Math.max(0, Math.min(1, t)));
    return near.distanceTo(aim) < .95 * tall() ? near : null;
  };
  const cosine = p => forward.dot(delta.copy(p).sub(eye.position).normalize());
  constellation.target = () => {
    chest();
    const fig = fight.fig;
    if (!fig.on || !fig.set) return aim;
    eye.getWorldDirection(forward);
    let best = cosine(aim);
    for (let i = 0; i < fig.set; i++) if (!fig.gone[i]) {
      const d = cosine(fig.pts[i]);
      if (d > best) { best = d; aim.copy(fig.pts[i]); }
    }
    return aim;
  };
  earth.rival = {
    get present() { return visible(); },
    get feet() { chest(); aim.y -= 1.1; return aim; },
    knock() {}, warded() {},
  };
}

// Layer counts belong to the defender. A guest guarding on a slow frame
// can lose several at once, or parry and release between network samples.
function copyGuard(peer, before, next, cue) {
  const { kit } = peer;
  const raised = next.guard && next.layers > 0;
  const advanced = k => before && next[k] > before[k];
  const parried = advanced('parries'), thrown = advanced('returns');
  if (!kit.shield && !raised && !parried && !next.parry) return;
  const shield = kit.shieldForGuard();
  if (next.parry && !before?.parry) {
    peer.shot = null;
    shield.parry();
  }
  if (parried) shield.parried();
  if (raised && (!shield.up || !before?.guard || next.layers > before.layers)) {
    shield.raise(next.layers);
    peer.shot = null;
    cue('shieldUp');
  } else if (shield.up && before?.guard) {
    const lost = before.layers - next.layers;
    if (lost > 0 && lost <= shield.layers) {
      shield.take(lost, 0, .12);
      cue('shieldBreak', { n: lost, last: !next.layers });
    }
    // Let the last layers shatter in sequence. An ordinary release folds
    // the remaining dials away, or flings them toward the boss.
    if (!raised && (!lost || next.layers || thrown)) {
      shield.lower(thrown);
      if (thrown) peer.shot = { feet: peer.walker.feet.clone(), dir: kit.eye.getWorldDirection(new Vector3()) };
      cue(thrown ? 'shieldBack' : 'shieldOut', { n: before.layers });
    }
  }
  // Seven breaks can cascade over .45 s. Keep ticking through the final
  // shard's 1.4 s fade so an idle wizard never carries frozen fragments.
  if (raised || next.parry || parried || before?.guard) peer.guardTime = 2;
}

// Each wizard owns movement and their real spell controllers. The same
// spell controllers on the other three screens supply visuals and terrain
// effects only. Boss damage never comes from a replica.
export function createWizards(options) {
  const { local, spells, host, send, night, fight } = options;
  const reader = createAvatar({ ...options, model: null });
  // The meadow has no Bellwater actor registry. Keep a private model pool
  // for reconnections so the three extra skeletons are only built once.
  const rigs = createFriendModels({ wizards: options.wizards, me: options.me, vale: { players: [] } });
  const seats = Array(4).fill(null), cache = seats.slice(), orbs = seats.slice();
  const starsKit = { constellation: local.constellation, earth: night ? local.earth : {} };
  const active = i => !!seats[i];
  const ready = () => phase === 'fight' && mine >= 0 && !seats[mine]?.dead;
  const fighting = () => phase === 'fight';
  let mine = -1, phase = 'waiting', hand = '', held = false, shrine = null, disposed = false;
  const guardTip = new Vector3();
  let weave, clashes;

  function read() {
    const frame = reader.read();
    frame.down = !!spells.triggerHeld;
    if (night) {
      const guard = fight.guard;
      frame.guard = guard.up;
      frame.layers = guard.n;
      frame.parry = guard.win > 0;
      frame.parries = guard.parries;
      frame.returns = guard.returns;
    }
    return frame;
  }

  // Both boss bars include Zenith. Keep the Sandbox collision sampler
  // without allocating a Purple spell for every wizard.
  function bindOrbs(i) {
    orbs[i] = seats[i] ? { purple: { phase: 'idle' }, zenith: seats[i].kit.zenith } : null;
    clashes?.attach(i);
    if (night && seats[i]) {
      const well = {};
      seats[i].kit.constellation.sink = p => gravityInRoom(seats, active, i, p, well);
    }
  }

  function setup(seat) {
    mine = seat;
    rigs.local(mine);
    seats[mine] = { kit: local, walker: options.walker, model: options.me };
    bindOrbs(mine);
    weave = createWeave({ ...options, seats, mine, active, ready: fighting });
    clashes = createClashes({
      host, kits: orbs, mine, active, send,
      impact(at, reach) {
        options.mergedSun?.({ at, reach, might: (reach - 2.5) / 2.9 });
      },
    });
  }

  function attach(i, on) {
    if (i === mine || active(i) === on) return;
    if (on && !cache[i]) {
      const model = rigs.get(i);
      const avatar = createAvatar({ ...options, model });
      const kit = createFriendCaster({ ...options, model, seat: i, walker: avatar.remote, encounter: night ? 'night' : 'sun' });
      if (night) aimAtNight(kit, fight);
      kit.cleave.onCut = c => weave.cut(i, c);
      const stars = linkStars({ local: starsKit, caster: kit, ready: fighting, send });
      const cue = (what, data) => {
        if (avatar.remote.feet.distanceToSquared(options.walker.feet) < 20 ** 2)
          options.sound?.cue?.('night', { what, ...data });
      };
      cache[i] = { model, avatar, walker: avatar.remote, kit, stars, cue };
    }
    const peer = cache[i];
    if (!on) {
      peer.kit.reset();
      peer.stars.reset();
    }
    peer.last = null;
    peer.shot = null;
    peer.guardTime = 0;
    peer.dead = false;
    seats[i] = on ? peer : null;
    peer.avatar.show(on);
    rigs.show(i, peer.walker, on);
    weave.attach(i);
    bindOrbs(i);
  }

  // Movement snapshots are sampled at 20 Hz, but a press and release can
  // fit entirely between them. Send changes with their own aim and tip.
  function before() {
    if (!ready()) return;
    const frame = read();
    if (frame.hand !== hand) {
      if (send({ op: 'cast', edge: 'select', frame }) === false) return;
      hand = frame.hand;
      held = false;
    }
    if (held !== frame.down && send({ op: 'cast', edge: frame.down ? 'press' : 'release', frame }) !== false)
      held = frame.down;
  }

  function cancel() {
    if (ready()) send({ op: 'cast', edge: 'cancel', frame: read() });
    held = false;
  }

  function cut(c) {
    if (!ready()) return;
    weave.cut(mine, c);
    if (c.shrine) return;
    const end = c.e1.clone().multiplyScalar(Math.cos(c.theta)).addScaledVector(c.e2, Math.sin(c.theta));
    send({ op: 'cut', p: c.eye.toArray(), a: c.e1.toArray(), b: end.toArray() });
  }

  function receive(m, from) {
    if (disposed || !fighting() || !m || !Number.isInteger(from) || from === mine || !active(from)) return;
    if (from === 0 && m.op === 'weave') return weave.receive(m);
    if (from === 0 && m.op === 'clash' && m.kind === 'zenith') return clashes.receive(m);
    const { kit, stars, walker, dead } = seats[from];
    if (dead) return;
    if (m.op === 'cast' && edges.includes(m.edge) && validWizardFrame(m.frame)) {
      kit.event(m.edge, m.frame.hand, m.frame);
    } else if (m.op === 'stars' && (ink.includes(m.kind) || (night && stones.includes(m.kind)))) {
      stars.receive(m);
    } else if (m.op === 'cut' && vec(m.p) && vec(m.a) && vec(m.b)) {
      const p = new Vector3().fromArray(m.p), a = new Vector3().fromArray(m.a), b = new Vector3().fromArray(m.b);
      if (p.distanceTo(walker.feet) < 18 && Math.abs(a.length()-1) < .01 && Math.abs(b.length()-1) < .01 &&
          a.angleTo(b) > .001 && a.angleTo(b) < Math.PI - .01) kit.cut(p, a, b);
    } else if (m.op === 'shrine' && kit.domain && vec(m.p) && ['classic', 'shrine'].includes(m.kind)) {
      const p = new Vector3().fromArray(m.p);
      if (p.distanceTo(walker.feet) < 12) kit.domain.cast(m.kind, p);
    }
  }

  // Reuse the level's existing particle budget. The glow stays in the
  // world, above the fallen wizard, even when the name marker is hidden.
  function beacon(actor, progress, dt) {
    actor.nextGlow = (actor.nextGlow ?? 0) - dt;
    if (actor.nextGlow > 0) return;
    actor.nextGlow = .1;
    const p = actor.walker.feet, angle = Math.random() * Math.PI * 2;
    const colour = progress > 0 ? [.48, 1, .76] : [1, .69, .28];
    options.fx.spawn({ kind: 6, x: p.x, y: p.y + .44, z: p.z, life: .44,
      size: [.63, 1.16], alpha: .32, colour });
    options.fx.spawn({ kind: 3, x: p.x + Math.cos(angle)*.32, y: p.y + .28,
      z: p.z + Math.sin(angle)*.32, vy: 1.38, life: 1.08, size: [.19, .04], colour });
  }

  function update(dt, seat, frames, party) {
    if (disposed || !Number.isInteger(seat) || seat < 0 || seat >= 4 || !party?.players) return;
    if (mine < 0) setup(seat);
    const ended = fighting() && party.phase !== 'fight';
    phase = party.phase;
    for (let i = 0; i < seats.length; i++) {
      const player = party.players.find(p => p.seat === i);
      if (i === mine) {
        seats[i].dead = !player || player.hp <= 0;
        if (!ready()) { hand = ''; held = false; }
        if (player?.hp <= 0 && fighting()) beacon(seats[i], player.revive, dt);
        continue;
      }
      const snapshot = frames[i];
      attach(i, !!player && (!!seats[i] || validWizardFrame(snapshot)));
      const peer = seats[i];
      if (!peer) continue;
      const { avatar, kit } = peer;
      if (snapshot !== peer.last && validWizardFrame(snapshot)) {
        avatar.receive(snapshot);
        if (night && fighting() && player.hp > 0) copyGuard(peer, peer.last, snapshot, peer.cue);
        peer.last = snapshot;
      }
      const frame = avatar.update(dt);
      if (!frame) continue;
      if (ended || (player.hp <= 0 && !peer.dead)) {
        kit.event('cancel');
        if (kit.shield?.up) kit.shield.lower();
      }
      peer.dead = player.hp <= 0;
      kit.tick(dt, frame);
      peer.walker.feet.fromArray(frame.p);
      kit.pose.dead = peer.dead;
      kit.pose.hurl = kit.smite?.hurl;
      kit.pose.lean = Math.abs(kit.smite?.tilt) > .002 ? [kit.smite.tilt, 0] : undefined;
      kit.pose.reach = kit.gaze?.phase === 'open';
      if (night && peer.guardTime > 0) {
        const feet = peer.shot?.feet ?? peer.walker.feet;
        const tip = kit.shield.up && peer.model.body.visible ? peer.model.held.heart(guardTip) : null;
        kit.shield.update(dt, feet, tip, options.world.ground(feet.x, feet.z), peer.shot?.dir);
        if (kit.shield.up && !peer.last?.guard && !kit.shield.n) kit.shield.lower();
        peer.guardTime -= dt;
        if (peer.guardTime <= 0) peer.shot = null;
      }
      avatar.drive(dt, kit.pose);
      if (peer.dead && fighting()) beacon(peer, player.revive, dt);
    }
    if (!night && ready() && local.domain?.kind && shrine !== local.domain.kind) {
      const kind = local.domain.kind;
      if (send({ op: 'shrine', kind, p: local.domain.centre.toArray() }) !== false) shrine = kind;
    } else if (!local.domain?.kind) shrine = null;
    if (fighting()) {
      clashes.tick();
      weave.tick(dt);
    }
  }

  function reset() {
    if (disposed) return;
    phase = 'waiting';
    hand = '';
    held = false;
    shrine = null;
    clashes?.reset();
    weave?.reset();
    // Detach clears pending spells, drawn circles, interpolated poses and
    // shield animations. Keep the rig and GPU allocations for the rematch.
    for (let i = 0; i < seats.length; i++) if (i !== mine) attach(i, false);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    phase = 'closed';
    weave?.dispose();
    clashes?.dispose();
    local.constellation.sketch = null;
    local.constellation.loosed = null;
    if (night) {
      local.constellation.sink = null;
      local.earth.sketch = local.earth.wrote = local.earth.dropped = null;
    }
    for (const peer of cache) peer?.kit.dispose();
    rigs.dispose();
  }

  return { read, update, receive, before, cancel, cut, reset, dispose, seats };
}
