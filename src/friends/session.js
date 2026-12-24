import { Vector3 } from 'three';
import { createPlacement } from '../vale/gameplay.js';
import { SPELLS } from '../spells.js';
import { friendKit } from './mode.js';
import { createLink } from './link.js';
import { createSharedWorld } from './world.js';
import { createSparring } from './sparring.js';
import { createClashes } from './clash.js';
import { createFusion } from './fusion.js';
import { createWeave } from './weave.js';
import { createFirewind } from './firewind.js';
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

export function createSession(options) {
  const { host, model, camera, world, vale, walker, spells, restore } = options;
  const avatar = createAvatar(options);
  const caster = createFriendCaster({ ...options, walker: avatar.remote });
  const hud = createFriendHud({ host, model, camera, onToggle: () => spar.toggle(), onCopy: () => copyLink(link?.invite) });
  const placement = createPlacement(world);
  let link, epoch = 0, ready = false, sync = false, arrival = null;
  let down = false, hand = '', elapsed = 0, warp = false, cancel = false;
  const send = m => link?.send({ ...m, epoch }) ?? false;
  // Reserve space for input, effects and hits during a large terrain replay.
  // Unsent edits stay on the shared world's ordered queue.
  let budget = 28, lastSend = performance.now(), joining = false;
  const shared = createSharedWorld({ ...options, send(data) {
    const now = performance.now();
    budget = Math.min(28, budget + (now - lastSend) * .095);
    lastSend = now;
    if (budget < 1 || !send({ op: 'world', data })) return false;
    budget--;
    return true;
  } });
  const room = { ...options, avatar, caster, send, ready: () => ready };
  const stars = linkStars(room);
  const weave = createWeave(room);

  let guarding = false, shrine = null;
  const spar = createSparring({ ...room, weave,
    spawn() {
      const peer = avatar.remote;
      arrive({ p: peer.feet.toArray(), y: peer.yaw }, true);
      warp = cancel = true;
    },
    cancel() { cancel = true; },
  });

  const impacts = { ...room, spar, impact: (...args) => spar.impact(...args) };
  const clashes = createClashes(impacts);
  const fusion = createFusion(impacts);
  const firewind = createFirewind(impacts);
  const interactions = [stars, weave, clashes, fusion, firewind];

  // The guest arrives in sight of the host, on the current ground rather
  // than the original terrain. Prefer a nearby clear spot over a fixed spawn.
  function arrive(frame, respawn = false) {
    const feet = new Vector3().fromArray(frame.p);
    for (const r of respawn ? [16, 13, 10, 7, 5, 3, 22, 32, 44] : [6, 4, 8, 11, 3]) {
      for (const turn of [-.24, .24, 0, -.65, .65, -1.3, 1.3, Math.PI]) {
        const a = frame.y + turn;
        const p = placement.surface(feet.x + r * Math.sin(a), feet.z + r * Math.cos(a));
        p.y = world.walk(p.x, p.z, Math.max(p.y, feet.y + .35));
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
    for (const interaction of interactions) interaction.reset();
    caster.reset();
    shared.reset(restore);
  }
  function reset() {
    if (!host) return false;
    resetLocal();
    if (link?.paired) {
      if (!ready) { status({ paired: true }); return true; }
      epoch++;
      send({ op: 'reset' });
      spar.reset(spar.on);
    }
    return true;
  }

  // Each epoch begins on an ordered socket. Discard casts in transit from
  // before an R reset or a reconnect. Only the host can change the world.
  function status({ paired }) {
    ready = false;
    sync = joining = false;
    for (const interaction of interactions) interaction.reset();
    arrival = null;
    hand = ''; down = cancel = false;
    guarding = false;
    shrine = null;
    spar.reset();
    avatar.show(paired);
    if (!paired) { caster.reset(); return; }
    if (host) {
      epoch++;
      send({ op: 'begin', frame: read() });
      joining = true;
      shared.snapshot();
      finishJoin();
    }
  }
  function finishJoin() {
    if (joining && shared.drained && send({ op: 'end' })) joining = false;
  }
  function receive(m) {
    if (!Number.isSafeInteger(m.epoch) || m.epoch < 1) return;
    if (!host && m.op === 'begin' && valid(m.frame)) {
      epoch = m.epoch;
      ready = false;
      sync = true;
      arrival = m.frame;
      resetLocal();
      avatar.receive(m.frame);
      return;
    }
    if (!host && m.op === 'reset' && m.epoch === epoch + 1) {
      epoch = m.epoch;
      spar.reset();
      resetLocal();
      return;
    }
    if (m.epoch !== epoch) return;
    if (!host && m.op === 'world' && (sync || ready)) return shared.receive(m.data);
    if (!host && m.op === 'end' && sync) {
      sync = false;
      arrive(arrival);
      arrival = null;
      ready = send({ op: 'joined' });
      return;
    }
    if (host && !joining && m.op === 'joined') { ready = true; return; }
    if (!ready) return;
    if (m.op === 'spar') return spar.receive(m);
    if (m.op === 'stars') {
      if (!spar.remoteDead && !spar.remoteBound) stars.receive(m);
      return;
    }
    if (m.op === 'clash') return clashes.receive(m);
    if (m.op === 'fusion') return fusion.receive(m);
    if (m.op === 'weave') return weave.receive(m);
    if (m.op === 'firewind') return firewind.receive(m);
    if (m.op === 'cut' && !spar.remoteDead && !spar.remoteBound && vector(m.p) && vector(m.a) && vector(m.b)) {
      const p = new Vector3().fromArray(m.p), a = new Vector3().fromArray(m.a), b = new Vector3().fromArray(m.b);
      if (p.distanceTo(avatar.remote.feet) < 18 && Math.abs(a.length()-1) < .01 && Math.abs(b.length()-1) < .01 &&
          a.angleTo(b) > .001 && a.angleTo(b) < Math.PI - .01) caster.cut(p, a, b);
      return;
    }
    if (m.op === 'shrine' && !spar.remoteDead && !spar.remoteBound && vector(m.p) && ['classic','shrine'].includes(m.kind)) {
      const p = new Vector3().fromArray(m.p);
      if (p.distanceTo(avatar.remote.feet) < 12) caster.domain.cast(m.kind, p);
      return;
    }
    if (m.op !== 'player' || !valid(m.frame)) return;
    avatar.receive(m.frame);
    spar.peerGuard(m.frame.guard === true && !m.frame.down, m.frame.counter === true);
    if (spar.remoteDead || spar.remoteBound || m.frame.guard) {
      if (caster.spells.triggerHeld) caster.event('cancel');
      return;
    }
    if (['select','press','release','cancel'].includes(m.edge)) {
      caster.event(m.edge, m.frame.hand, m.frame);
    }
  }
  function read() {
    const frame = avatar.read();
    frame.down = !!spells.triggerHeld;
    frame.guard = spar.guard;
    frame.counter = spar.counter;
    if (warp) frame.warp = true;
    return frame;
  }
  function before(dt, blocked) {
    // Defer joining until the actual click to play, so a loading page
    // can't take a seat while its wizard and spell controllers are absent.
    link ??= createLink({ onStatus: status, onMessage: receive });
    if (!host && !ready) spells.release(true);
    if (!ready) return;
    spar.before(dt);
    elapsed += dt;
    const key = SPELLS[spells.selected].key;
    const next = !blocked && spells.triggerHeld;
    if (!warp && !cancel && guarding === spar.guard && key === hand && down === next && elapsed < PERIOD) return;
    const frame = read();
    frame.down = !!next;
    if (key !== hand) {
      if (!send({ op: 'player', edge: 'select', frame })) return;
      hand = key;
      down = false;
    }
    const edge = cancel ? 'cancel' : down === next ? '' : next ? 'press' : 'release';
    if (!send({ op: 'player', edge, frame })) return;
    guarding = spar.guard;
    down = next && !cancel;
    cancel = warp = false;
    elapsed %= PERIOD;
  }
  function cast(dt) {
    if (!ready) return;
    const domain = options.local.domain;
    if (!domain.kind) shrine = null;
    else if (shrine !== domain.kind && send({ op: 'shrine', kind: domain.kind, p: domain.centre.toArray() })) shrine = domain.kind;
    const frame = avatar.update(dt);
    if (!frame) return;
    caster.tick(dt, frame);
    // A replica of a lifting spell can also move its private Walker. Restore
    // the network position for the marker, hits and the next interpolation.
    avatar.remote.feet.fromArray(frame.p);
    fusion.tick(dt);
    clashes.tick(dt);
    weave.tick(dt);
    firewind.tick(dt);
    caster.pose.dead = spar.remoteDead;
    caster.pose.hurl = caster.smite.hurl;
    caster.pose.lean = Math.abs(caster.smite.tilt) > .002 ? [caster.smite.tilt, 0] : undefined;
    caster.pose.reach = caster.gaze.phase === 'open';
    caster.pose.crouch = caster.rift?.brace || caster.nadir.crouch;
    caster.pose.charge = caster.nadir.glow;
    avatar.drive(dt, caster.pose);
    caster.rift?.dress();
  }
  function after(dt, view) {
    spar.tick(dt);
    if (host && link?.paired) {
      shared.flush(dt);
      finishJoin();
    }
    hud.update({ ...view, spar, hand: SPELLS[spells.selected].key, connected: !!link?.connected, paired: !!link?.paired, ready,
      meters: walker.feet.distanceTo(avatar.remote.feet), invite: link?.invite });
    hud.tick(dt);
  }
  function light(post, local) {
    let strongest = Math.max(local.purple.dark, local.red.dark, local.blast.dark);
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
  function dispose() {
    link?.close();
    for (const interaction of interactions) interaction.dispose?.();
    shared.dispose();
    caster.dispose();
    hud.dispose();
    avatar.show(false);
  }
  addEventListener('pagehide', e => { if (!e.persisted) dispose(); });
  return {
    host, avatar, caster, before, cast, after, reset, light, spar, clashes, fusion, weave, firewind,
    get slow() { return ready && spar.on && !spar.dead ? Math.min(spar.slow, gazeSlow(caster.gaze, walker)) : 1; },
    get ready() { return ready; }, get down() { return down; },
    select(key) {
      const i = SPELLS.findIndex(s => s.key === key);
      if (i >= 0) spells.select(i);
    },
    travel() { warp = cancel = true; },
    cancel() { cancel = true; },
  };
}
