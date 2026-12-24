import { Vector3 } from 'three';
import { createPlacement } from '../vale/gameplay.js';
import { SPELLS } from '../spells.js';
import { friendKit, patchFriend } from './mode.js';
import { createLink } from './link.js';
import { createSharedWorld } from './world.js';
import { createSparring } from './sparring.js';
import { createInteractions } from './interactions.js';
import { createWeave } from './weave.js';
import { createFriendModels } from './models.js';
import { createPatchLink } from './patch-link.js';
import { soloSandbox } from './entry.js';
import { linkStars } from './stars.js';
import { gazeSlow } from './sky.js';
import { createAvatar } from './avatar.js';
import { createFriendCaster } from './caster.js';
import { createFriendHud } from './hud.js';

const PERIOD = 1 / 20;
const vector = (a, n = 3) => Array.isArray(a) && a.length === n &&
  a.every(v => Number.isFinite(v) && Math.abs(v) < 10000);
function valid(f) {
  return f && vector(f.p) && vector(f.eye) && vector(f.tip) && vector(f.v) &&
    vector(f.q, 4) && Math.abs(Math.hypot(...f.q) - 1) < .02 &&
    Number.isFinite(f.y) && Number.isFinite(f.pitch) && friendKit.includes(f.hand) &&
    ['grounded', 'dash', 'levitating', 'down'].every(k => typeof f[k] === 'boolean');
}

// Clipboard.writeText is unavailable over LAN HTTP in most browsers.
async function copyLink(text) {
  if (!text) return false;
  if (navigator.clipboard) {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* use the legacy gesture */ }
  }
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.append(field);
  try { field.select(); return document.execCommand('copy'); }
  catch { return false; }
  finally { field.remove(); }
}

const seatNumber = i => Number.isInteger(i) && i >= 0 && i < 4;
const waiting = { mine: -1, health: [], on: false, input() {}, toggle() {} };

export function createSession(options) {
  const { host, camera, world, vale, walker, spells, restore } = options;
  const seats = Array(4).fill(null), cache = seats.slice(), models = seats.slice();
  const metersBySeat = [0, 0, 0, 0], previous = [0, 0, 0, 0];
  const rigs = createFriendModels(options);
  const placement = createPlacement(world);
  const local = createAvatar({ ...options, model: null });
  const live = new Set(), joining = new Map();
  let mine = -1, epoch = 1, sequence = 0, ticket = 0, syncing = null;
  let pendingFire = false;
  let players = [], ready = false, ended = false, suspended = false, statusText = '';
  let link, shared, weave, magic, spar = waiting, disposed = false;
  let down = false, hand = '', elapsed = 0, warp = false, cancel = false, guarding = false, shrine = null;
  let budget = 28, lastSend = performance.now(), lastHello = 0;
  const active = i => live.has(i);
  const here = i => players.some(p => p.seat === i);
  const send = (m, to) => link?.send({ ...m, epoch }, to) ?? false;
  const hud = createFriendHud({
    host, models, camera, onToggle: () => spar.toggle(),
    onCopy: () => link?.copyInvite ? link.copyInvite() : copyLink(link?.invite),
    onLeave: () => { dispose(); soloSandbox(); },
  });
  function read() {
    const f = local.read();
    f.down = !!spells.triggerHeld;
    f.guard = !!spar.guard;
    f.counter = !!spar.counter;
    if (warp) f.warp = true;
    return f;
  }
  function sendWorld(data, to) {
    const now = performance.now();
    budget = Math.min(28, budget + (now - lastSend) * .095);
    lastSend = now;
    if (budget < 1 || !send({ op: 'world', data }, to)) return false;
    budget--;
    return true;
  }

  // The room assigns seats. Only the host has a known seat before opening
  // the link. Install local spell hooks once, after that decision.
  function setup(i) {
    mine = i;
    live.add(i);
    rigs.local(i);
    models[i] = options.me;
    seats[i] = { walker, model: options.me, kit: options.local };
    const room = { ...options, mine, seats, active, send, ready: () => ready };
    shared = createSharedWorld({ ...room, send: sendWorld });
    weave = createWeave(room);
    spar = createSparring({ ...room,
      cut: (by, c) => weave.cut(by, c),
      spawn() {
        const peer = seats.find((s, j) => j !== mine && s && !spar.deadAt(j))?.walker;
        if (peer) arrive({ p: peer.feet.toArray(), y: peer.yaw }, true);
        else vale.travel('bellbridge');
        warp = cancel = true;
      },
      cancel() { cancel = true; },
    });
    magic = createInteractions({ ...room, spar, impact: spar.impact });
  }
  if (host) setup(0);

  function attach(i, present) {
    if (i === mine || live.has(i) === present) return;
    // Cache by seat, not identity. A returning guest starts with fresh
    // controls, cooldowns, health and aim but reuses the same GPU resources.
    if (present && !cache[i]) {
      const model = models[i] = rigs.get(i);
      const avatar = createAvatar({ ...options, model });
      const kit = createFriendCaster({ ...options, model, walker: avatar.remote, seat: i });
      const stars = linkStars({ ...options, caster: kit, send, ready: () => ready });
      cache[i] = { model, avatar, walker: avatar.remote, kit, stars };
    }
    const peer = cache[i];
    if (present) {
      live.add(i);
      seats[i] = peer;
    } else {
      live.delete(i);
      seats[i] = null;
      peer.kit.reset();
      peer.stars.reset();
    }
    previous[i] = 0;
    peer.avatar.show(present);
    rigs.show(i, peer.walker, present);
    weave.attach(i);
    spar.attach(i);
    magic.attach(i);
  }

  // The guest arrives in sight of the host, on the current ground rather
  // than the original terrain. Prefer a nearby clear spot over a fixed spawn.
  function arrive(frame, respawn = false) {
    const feet = new Vector3().fromArray(frame.p);
    for (const r of respawn ? [16, 13, 10, 7, 5, 3, 22, 32, 44] : [6, 4, 8, 11, 3]) {
      const flank = mine === 2 ? .62 : mine === 3 ? -.62 : 0;
      for (const turn of [flank || -.24, .24, 0, -.65, .65, -1.3, 1.3, Math.PI]) {
        const a = frame.y + turn;
        const p = placement.surface(feet.x + r * Math.sin(a), feet.z + r * Math.cos(a));
        p.y = world.walk(p.x, p.z, Math.max(p.y, feet.y + .35));
        if (seats.some((s, i) => s && i !== mine && s.walker.feet.distanceToSquared(p) < 3)) continue;
        if (!placement.legal(p, false) || (world.ceiling(p.x, p.z, p.y) ?? Infinity) < p.y + 1.92) continue;
        if (r < 10 && !placement.sight(feet, p)) continue;
        walker.place(p.x, p.z, Math.atan2(feet.x - p.x, feet.z - p.z));
        walker.feet.y = p.y;
        walker.pitch = .08;
        vale.resetCamera();
        warp = true;
        return;
      }
    }
    // After a large crater the immediate area may be entirely underwater.
    if (respawn) vale.travel('bellbridge');
  }
  function resetLocal() {
    hand = ''; down = cancel = guarding = false;
    shrine = null;
    weave.reset();
    magic.reset();
    for (const peer of cache) if (peer) { peer.stars.reset(); peer.kit.reset(); }
    shared.reset(restore);
  }
  function reset() {
    if (!host || ended) return false;
    resetLocal();
    epoch++;
    if (link?.paired) send({ op: 'reset' });
    spar.reset(spar.on);
    joining.clear();
    for (const p of players) if (!active(p.seat)) begin(p.seat);
    return true;
  }
  // Choosing friendly fire in the host panel can precede the first
  // guest. Apply the preference only once a second seat is playable.
  function setFriendlyFire(on) {
    if (!host) return;
    pendingFire = !ready && on;
    if (ready && spar.on !== on) spar.toggle();
  }
  function roster() {
    ready = live.size > 1;
    if (ready) send({ op: 'party', seats: [...live] });
    if (ready && pendingFire) setFriendlyFire(true);
    else spar.sync();
  }
  // Each new seat has a separate replay. A fourth player must not rewind
  // the spells or epoch of the three wizards who are already playing.
  function begin(i) {
    if (active(i) || joining.has(i)) return;
    const id = ++ticket;
    if (!send({ op: 'begin', id, frame: read(), paused: document.hidden }, i)) return;
    const first = live.size === 1 && !joining.size;
    joining.set(i, { id, sent: false });
    shared.snapshot(i, first);
  }
  function finishJoins() {
    if (!joining.size || !shared.drained) return;
    for (const [i, j] of joining) if (!j.sent)
      j.sent = send({ op: 'end', id: j.id, seats: [...live, i] }, i);
  }
  function status(s) {
    if (disposed || ended) return;
    ended = !!s.ended;
    statusText = s.reason === 'reconnecting' ? 'Reconnecting…' : s.reason || '';
    if (ended) {
      document.exitPointerLock?.();
      spells.release(true);
    }
    if (mine < 0 && seatNumber(s.seat)) setup(s.seat);
    if (mine < 0) return;
    if (s.connected && seatNumber(s.seat) && mine !== s.seat) {
      options.events?.end('seat_changed');
      ended = true;
      statusText = 'Your place in the room changed. Open the invite again to rejoin.';
      document.exitPointerLock?.();
    }
    const old = players;
    players = ended || !s.connected ? [] : s.players;
    const replaced = i => old.some(p => p.seat === i && p.id && players.some(n => n.seat === i && n.id !== p.id));
    let changed = false;
    for (let i = 0; i < 4; i++) if (i !== mine && (!here(i) || replaced(i) || !s.paired)) {
      if (host && joining.delete(i)) shared.cancel(i);
      if (active(i)) { attach(i, false); changed = true; }
    }
    if (!s.paired || ended) {
      ready = suspended = down = cancel = guarding = false;
      hand = ''; shrine = syncing = null;
      weave.reset();
      magic.reset();
      spar.reset();
      lastHello = 0;
      return;
    }
    if (host) {
      if (changed) roster();
      for (const p of players) begin(p.seat);
      finishJoins();
    }
  }
  function applyRoster(ids) {
    if (!Array.isArray(ids) || ids.length > 4 || !ids.includes(0) || !ids.includes(mine) || !ids.every(seatNumber)) return false;
    for (let i = 0; i < 4; i++) attach(i, ids.includes(i) && here(i));
    return true;
  }
  function receive(m, from) {
    if (disposed || ended || !m || !seatNumber(from) || from === mine || !here(from) ||
        !Number.isSafeInteger(m.epoch) || m.epoch < 1) return;
    if (host && m.op === 'hello') { begin(from); return; }
    if (from === 0 && m.op === 'begin' && valid(m.frame) && Number.isSafeInteger(m.id)) {
      epoch = m.epoch;
      ready = false;
      suspended = !!m.paused;
      syncing = m;
      for (let i = 0; i < 4; i++) attach(i, false);
      spar.reset();
      resetLocal();
      return;
    }
    if (from === 0 && m.op === 'reset' && m.epoch === epoch + 1) {
      epoch = m.epoch;
      spar.reset();
      resetLocal();
      return;
    }
    if (m.epoch !== epoch) return;
    if (from === 0) {
      if (m.op === 'away') { suspended = m.paused === true; if (suspended) spells.release(true); return; }
      if (m.op === 'world' && (syncing || ready)) return shared.receive(m.data);
      if (m.op === 'end' && syncing && m.id === syncing.id && applyRoster(m.seats)) {
        seats[0].avatar.receive(syncing.frame);
        arrive(syncing.frame);
        syncing = null;
        ready = send({ op: 'joined', id: m.id, frame: read() }, 0);
        return;
      }
      if (m.op === 'party' && ready) { applyRoster(m.seats); return; }
    }
    if (host && m.op === 'joined' && joining.get(from)?.sent && joining.get(from).id === m.id && valid(m.frame)) {
      joining.delete(from);
      attach(from, true);
      seats[from].avatar.receive(m.frame);
      roster();
      return;
    }
    if (!ready || !active(from)) return;
    if (from === 0) {
      if (m.op === 'spar') return spar.receive(m);
      if (m.op === 'weave') return weave.receive(m);
      if (['clash','fusion','firewind'].includes(m.op)) return magic.receive(m);
    }
    const { avatar, kit: caster, stars } = seats[from];
    const locked = spar.deadAt(from) || spar.boundAt(from);
    if (m.op === 'stars') {
      if (!locked) stars.receive(m);
      return;
    }
    if (m.op === 'cut' && !locked && vector(m.p) && vector(m.a) && vector(m.b)) {
      const p = new Vector3().fromArray(m.p), a = new Vector3().fromArray(m.a), b = new Vector3().fromArray(m.b);
      if (p.distanceTo(avatar.remote.feet) < 18 && Math.abs(a.length()-1) < .01 && Math.abs(b.length()-1) < .01 &&
          a.angleTo(b) > .001 && a.angleTo(b) < Math.PI - .01) caster.cut(p, a, b);
      return;
    }
    if (m.op === 'shrine' && !locked && vector(m.p) && ['classic','shrine'].includes(m.kind)) {
      const p = new Vector3().fromArray(m.p);
      if (p.distanceTo(avatar.remote.feet) < 12) caster.domain.cast(m.kind, p);
      return;
    }
    if (m.op !== 'player' || !valid(m.frame) || !Number.isSafeInteger(m.n)) return;
    // Fast movement may overtake a reliable cast. Still replay the cast at
    // its original aim, but never interpolate backwards to an older pose.
    if (m.n > previous[from]) {
      previous[from] = m.n;
      avatar.receive(m.frame);
    } else if (!m.edge) return;
    if (m.edge) spar.peerGuard(from, m.frame.guard === true && !m.frame.down, m.frame.counter === true);
    if (locked || m.frame.guard) {
      if (caster.spells.triggerHeld) caster.event('cancel');
      return;
    }
    if (['select','press','release','cancel'].includes(m.edge)) caster.event(m.edge, m.frame.hand, m.frame);
  }
  function before(dt, blocked) {
    if (!link) {
      const callbacks = { onStatus: status, onMessage: receive, events: options.events };
      link = options.welcome?.connection ?? (patchFriend ? createPatchLink : createLink)(callbacks);
      options.welcome?.attach(callbacks);
    }
    if (!host && !ready && link.paired && !syncing && performance.now() - lastHello > 1200) {
      lastHello = performance.now();
      send({ op: 'hello' }, 0);
    }
    if (ended || suspended || (!host && !ready)) spells.release(true);
    if (!ready || suspended) return;
    spar.before(dt);
    elapsed += dt;
    const key = SPELLS[spells.selected].key;
    const next = !blocked && spells.triggerHeld;
    if (!warp && !cancel && guarding === spar.guard && key === hand && down === next && elapsed < PERIOD) return;
    const frame = read();
    frame.down = !!next;
    if (key !== hand) {
      if (!send({ op: 'player', n: ++sequence, edge: 'select', frame })) return;
      hand = key;
      down = false;
    }
    const edge = cancel ? 'cancel' : down === next ? (guarding !== spar.guard ? 'guard' : '') : next ? 'press' : 'release';
    if (!send({ op: 'player', n: ++sequence, edge, frame })) return;
    guarding = spar.guard;
    down = next && !cancel;
    cancel = warp = false;
    elapsed %= PERIOD;
  }
  function cast(dt) {
    if (!ready || suspended) return;
    const domain = options.local.domain;
    if (!domain.kind) shrine = null;
    else if (shrine !== domain.kind && send({ op: 'shrine', kind: domain.kind, p: domain.centre.toArray() })) shrine = domain.kind;
    for (const [i, peer] of seats.entries()) {
      if (!peer || i === mine) continue;
      const { avatar, kit } = peer;
      const frame = avatar.update(dt);
      if (!frame) continue;
      kit.tick(dt, frame);
      avatar.remote.feet.fromArray(frame.p);
      kit.pose.dead = spar.deadAt(i);
      kit.pose.ward = spar.health[i].guard;
      kit.pose.hurl = kit.smite.hurl;
      kit.pose.lean = Math.abs(kit.smite.tilt) > .002 ? [kit.smite.tilt, 0] : undefined;
      kit.pose.reach = kit.gaze.phase === 'open';
      kit.pose.crouch = kit.rift?.brace || kit.nadir.crouch;
      kit.pose.charge = kit.nadir.glow;
      avatar.drive(dt, kit.pose);
      kit.rift?.dress();
    }
    magic.tick(dt);
    weave.tick(dt);
  }
  function after(dt, view) {
    options.events?.sample(ready ? live.size : 0, spar.on, view.visible && !suspended && !document.hidden);
    if (!suspended) spar.tick?.(dt);
    if (host && link?.paired) {
      shared.flush(dt);
      finishJoins();
    }
    for (let i = 0; i < 4; i++) if (active(i)) metersBySeat[i] = walker.feet.distanceTo(seats[i].walker.feet);
    hud.update({ ...view, spar, hand: SPELLS[spells.selected].key, connected: !!link?.connected, paired: !!link?.paired,
      ready: ready && !suspended, players, metersBySeat, ended, invite: link?.invite,
      statusText: suspended ? 'Waiting for the host to return…' : statusText });
    hud.tick(dt);
  }
  function light(post, local) {
    let strongest = Math.max(local.purple.dark, local.red.dark, local.blast.dark);
    for (let i = 0; i < 4; i++) {
      if (!active(i) || i === mine) continue;
      const caster = seats[i].kit;
      for (const spell of [caster.purple, caster.red, caster.blast]) {
        if (!(spell.dark > strongest)) continue;
        const distance = camera.position.distanceTo(spell.centre);
        const power = spell.dark * .72 * Math.max(0, Math.min(1, (72 - distance) / 46));
        if (power <= strongest) continue;
        strongest = power;
        post.doom = power;
        post.doomWarm = spell === caster.blast ? 1 : 0;
        if (spell === caster.purple) post.doomTint(.08, .008, .19, .075);
        else if (spell === caster.red) post.doomTint(.22, .001, .014, .075);
        else post.doomTint(.5, .06, .05);
      }
    }
  }
  // There is one camera and one postprocessing stack per browser. Prefer
  // the nearest active spell for a lens or shock effect. Every wizard and
  // every physical impact is simulated, regardless of this selection.
  function primary() {
    let chosen = null, best = Infinity;
    for (let i = 0; i < 4; i++) {
      if (!active(i) || i === mine) continue;
      const s = seats[i], d = metersBySeat[i] + (s.kit.active ? 0 : 2000);
      if (d < best) { chosen = s; best = d; }
    }
    return chosen;
  }
  function visibility() {
    if (host && link?.paired) send({ op: 'away', paused: document.hidden });
    if (document.hidden) {
      spells.release(true);
      if (ready) send({ op: 'player', edge: 'cancel', n: ++sequence,
        frame: { ...read(), guard: false, counter: false, down: false } });
      link?.flush?.();
      down = guarding = false;
    }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    options.events?.end('left');
    removeEventListener('pagehide', hide);
    document.removeEventListener('visibilitychange', visibility);
    (link ?? options.welcome?.connection)?.close();
    spar.dispose?.();
    magic?.dispose();
    weave?.dispose();
    shared?.dispose();
    hud.dispose();
    for (const s of cache) s?.kit.dispose();
    rigs.dispose();
  }
  function hide(e) { if (!e.persisted) dispose(); }
  document.addEventListener('visibilitychange', visibility);
  addEventListener('pagehide', hide);
  return {
    host, seats, active, before, cast, after, reset, light, dispose, setFriendlyFire,
    get mine() { return mine; }, get players() { return players; }, get spar() { return spar; },
    get avatar() { return primary()?.avatar; }, get caster() { return primary()?.kit; },
    get clashes() { return magic?.clashes; }, get fusion() { return magic?.fusion; },
    get weave() { return weave; }, get firewind() { return magic?.firewind; },
    get slow() {
      if (!ready || !spar.on || spar.dead) return 1;
      let slow = spar.slow;
      for (let i = 0; i < 4; i++) if (i !== mine && active(i)) slow = Math.min(slow, gazeSlow(seats[i].kit.gaze, walker));
      return slow;
    },
    get ended() { return ended; },
    get blocked() { return suspended || ended || (!host && !ready); },
    get ready() { return ready; }, get down() { return down; },
    select(key) {
      const i = SPELLS.findIndex(s => s.key === key);
      if (i >= 0) spells.select(i);
    },
    travel() { warp = cancel = true; },
    cancel() { cancel = true; },
  };
}
