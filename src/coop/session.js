// The creator runs the encounter, party HP, revives and shared clock.
// Local spell controllers still perform the original collision tests. These
// cooperative, client-reported hits are never eligible for solo scores.
import { Vector3 } from 'three';
import { createLink } from '../friends/link.js';
import { createParty } from './party.js';
import { createCoopHud } from './hud.js';
import { createWizards, validWizardFrame } from './wizards.js';
import { createCoopWorld } from './world.js';
import { createNightSync } from './night-sync.js';
import { patchCoop, fightSettings } from './mode.js';
import { createCoopLink, leaveCoop } from './entry.js';
import { track } from '../events.js';

const finite = Number.isFinite;
const vector = (v, n = 3) => Array.isArray(v) && v.length === n && v.every(x => finite(x) && Math.abs(x) < 10000);
const point = a => new Vector3().fromArray(a);
const PERIOD = 1 / 20;
const seatOK = i => Number.isInteger(i) && i >= 0 && i < 4;
const hitOK = v => vector(v?.at) && finite(v.amount) && v.amount > 0 && v.amount <= 500 &&
  finite(v.light) && typeof v.kind === 'string' && v.kind.length <= 32;
const rosterOK = p => p && ['waiting','fight','lost','won'].includes(p.phase) &&
  finite(p.maxBoss) && p.maxBoss > 0 && p.maxBoss <= 10000 && finite(p.frozen) && finite(p.cooldown) &&
  (p.target === -1 || seatOK(p.target)) && Array.isArray(p.players) && p.players.length <= 4 &&
  p.players.every(m => seatOK(m?.seat) && finite(m.hp) && m.hp >= 0 && m.hp <= 100 &&
    typeof m.name === 'string' && m.name.length <= 48 && finite(m.revive));

export function createCoop(options) {
  const {host, fight, bossHud, titan, walker, world, time, camera, difficulty, boss, spells, level, night} = options;
  const id = night ? 'night' : 'sun';
  const party = createParty(boss.health);
  let seat = -1, connected = false, online = [], data = party.snapshot(), sent = 0, playing = false;
  let lastPhase = 'waiting', positioned = false, statusInfo = {}, round = 0, started = 0, partySize = 0;
  const frames = Array(4).fill(null), fresh = new Set(), pending = [], vectors = frames.map(() => new Vector3());
  const lastPose = [0,0,0,0];
  let lastBoss = 0, suspended = false;
  const player = i => data.players.find(p => p.seat === i);
  const fighting = () => connected && !suspended && data.phase === 'fight';
  const active = i => fighting() && player(i)?.hp > 0;
  const own = () => active(seat);
  const send = (kind, value, to) => link.send({ kind, value, round }, to);
  const ruling = v => fighting() && (v?.op === 'clash' || v?.op === 'weave');
  let combined = false;
  function mergedSun(impact) {
    combined = true;
    try { options.mergedSun?.(impact); } finally { combined = false; }
  }
  const wizards = createWizards({...options, mergedSun, send: v => (own() || (host && ruling(v))) && send('magic',v)});
  const landscape = createCoopWorld({host, world, ruin:options.ruin, send:(value,to) => send('land',value,to)});
  const ui = createCoopHud({
    host, camera, start, retry, boss:id, level, pad:options.pad, lock:options.lock,
    invite: () => link.invite, copyInvite: patchCoop ? () => link.copyInvite() : null,
    leave: patchCoop ? leave : null, switchBoss: host && !patchCoop ? switchBoss : null,
  });
  const link = (patchCoop ? createCoopLink : createLink)({onMessage:receive, onStatus:status});

  function leave() {
    // Leave while Patch can still acknowledge the room call. Navigation can
    // discard the message channel before a pagehide handler gets to run.
    if (!patchCoop) return;
    report('left');
    link.close();
    leaveCoop();
  }
  function switchBoss(next, difficulty) {
    if (!host || patchCoop || fighting() || !fightSettings(next,difficulty)) return;
    const url = new URL(location.href);
    url.searchParams.set('boss',next);
    url.searchParams.set('level',difficulty);
    location.replace(url);
  }
  function status(info) {
    seat = info.seat;
    statusInfo = info;
    connected = info.connected && (host || info.paired);
    if (info.ended) {
      report('left');
      options.dismiss();
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    if (!info.connected) return;
    for (const old of online) {
      if (info.players.some(p => p.seat === old.seat && p.id === old.id)) continue;
      if (host) {
        party.leave(old.seat);
        landscape.cancel(old.seat);
      }
      frames[old.seat] = null;
      fresh.delete(old.seat);
    }
    online = info.players;
    if (host) {
      for (const p of online) party.join(p.seat, p.name, p.id);
      refresh();
    }
  }
  // One observation per party attempt, no wizard, room or invitation IDs.
  function report(result) {
    if (!host || !patchCoop) return;
    if (!result) {
      started = performance.now();
      partySize = data.players.length;
      track('coop_boss_started', { boss:id, level, players:partySize });
    } else if (started) {
      track('coop_boss_ended', { boss:id, level, players:partySize, result,
        seconds:Math.round((performance.now()-started)/1000), stage:fight.reached });
      started = 0;
    }
  }
  function sync(hp) {
    boss.health = data.maxBoss;
    bossHud.syncParty(data.maxBoss, hp, player(seat)?.hp ?? 100);
    if (data.phase !== lastPhase) {
      if (data.phase === 'fight') {
        if (!night) bossHud.meet();
        report();
      } else if (lastPhase === 'fight') {
        report(data.phase === 'waiting' ? 'abandoned' : data.phase);
        options.dismiss();
        if ((host || patchCoop) && document.pointerLockElement) document.exitPointerLock?.();
      }
      lastPhase = data.phase;
    }
    time.syncFreeze(data.frozen, data.cooldown);
  }
  function refresh() {
    data = party.snapshot();
    sync(data.phase === 'waiting' ? data.maxBoss : bossHud.boss);
  }
  function start() {
    if (!host || !connected || !playing || !party.start()) return;
    refresh();
    sent = PERIOD;
  }
  // Keep the transport, seats and the invite alive. Old input cannot make
  // someone ready or land a hit in a new attempt, even on the fast lane.
  function reset(next) {
    round = next;
    positioned = false;
    fresh.clear();
    frames.fill(null);
    pending.length = 0;
    wizards.reset();
    landscape.reset(options.restore);
    fight.resetParty?.();
    sent = PERIOD;
  }
  function retry(abandon = false) {
    if (!host || !connected || !party.reset(abandon)) return;
    reset(round + 1);
    refresh();
  }
  function requestTime() {
    if (night || !own()) return false;
    return host ? freeze(0) : send('time',true,0);
  }
  function freeze(i) {
    if (night || !party.time(i)) return false;
    refresh();
    sent = PERIOD;
    return true;
  }
  if (!night) time.cooperate(requestTime, walker.feet);

  function hurt({amount,by,vx,vy,vz}) {
    bossHud.hurt(amount,walker.feet.clone().add(new Vector3(0,1.2,0)),by);
    walker.vel.x += vx;
    walker.vel.z += vz;
    walker.vel.y = Math.max(walker.vel.y,vy);
    walker.grounded = false;
    wizards.cancel();
  }
  function strike(i,amount,by,vx,vy,vz) {
    if (!host || !party.hurt(i,amount*difficulty.his)) return;
    const event = {amount,by,vx,vy,vz};
    if (i === seat) hurt(event);
    else send('hurt',event,i);
    refresh();
    sent = PERIOD;
  }
  // Erebus resolves shields, parries and knockback on the defending screen.
  // Only the remaining damage is applied to that wizard's party HP.
  function wound(i,amount) {
    if (finite(amount) && amount > 0 && amount <= 10000 && party.hurt(i,amount*difficulty.his)) {
      refresh();
      sent = PERIOD;
    }
  }
  function bodies() {
    return data.players.filter(p => p.hp > 0 && frames[p.seat]).map(({seat:i}) => ({
      seat:i, feet:i === seat ? walker.feet : vectors[i].fromArray(frames[i].p),
      grounded:i === seat ? walker.grounded : frames[i].grounded,
    }));
  }
  const velocity = new Vector3();
  const target = () => frames[data.target] ? vectors[data.target].fromArray(frames[data.target].p) : walker.feet;
  fight.cooperate({
    host, alive:fighting, localAlive:own, players:bodies, strike, target, maxBoss:() => data.maxBoss,
    createNightSync, own, frozen:() => data.frozen > 0, aimed:() => data.target === seat,
    targetSeat:() => data.target, seat:() => seat, wizard:i => active(i) ? wizards.seats[i]?.kit : null,
    velocity:() => frames[data.target] ? velocity.fromArray(frames[data.target].v) : walker.vel,
    grounded:() => frames[data.target]?.grounded ?? walker.grounded,
    yaw:() => frames[data.target]?.y ?? walker.yaw,
    wounded:amount => host ? wound(0,amount) : send('wound',amount,0),
    counter:kind => send('counter',kind,0), deal:harm,
    action:event => send('action',event,0),
    broadcast:event => host && send('night',event),
  });

  function applyHit(v) {
    titan.strike(v.light);
    return bossHud.hit(v.amount,v.kind,point(v.at));
  }
  function hit(i,v) {
    if (!active(i) || !hitOK(v)) return;
    if (data.frozen > 0) {
      if (pending.length < 512) pending.push({i,v});
      return;
    }
    commit(i,v);
  }
  function commit(i,v) {
    if (!fighting()) return;
    party.aggro(i,v.amount);
    if (night) {
      // Erebus can still stand back up. Only the end of his final sequence
      // counts as a victory, even if a single cast empties the health bar.
      const was = bossHud.boss;
      fight.applyHit(v.amount,v.kind,point(v.at));
      if (was > bossHud.boss) send('nightHit',{ at:v.at, kind:v.kind, damage:was-bossHud.boss });
      return;
    }
    const won = applyHit(v);
    send('hit',v);
    if (won) { party.win(); refresh(); sent = PERIOD; }
  }
  function harm(amount,kind,at,light=1) {
    const v = {amount,kind,at:at.toArray(),light};
    // A merged Zenith is refereed by the host even if that wizard fell.
    if (host && combined && fighting()) {
      const caster = data.players.find(p => p.hp > 0);
      if (caster) hit(caster.seat,v);
    } else if (own()) {
      if (host) hit(0,v);
      else send('deal',v,0);
    }
  }
  function cut(c) {
    if (!own()) return;
    wizards.cut(c);
    if (night) return;
    if (host) fight.cutSun(c);
    else send('cut',{eye:c.eye.toArray(),n:c.n.toArray(),e1:c.e1.toArray(),e2:c.e2.toArray(),theta:c.theta,reach:c.reach},0);
  }
  function gazeWeight() {
    let strongest = 0;
    for (const peer of wizards.seats) {
      const g = peer?.kit.gaze;
      if (g?.phase === 'open' && g.foot > 1 && Math.hypot(titan.at.x-g.ground.x,titan.at.z-g.ground.z)-.16*titan.tall < g.foot)
        strongest = Math.max(strongest,Math.min(1,g.strength*1.15));
    }
    return strongest;
  }
  function receive({kind,value:v,round:n},from) {
    if (!seatOK(from) || from === seat) return;
    if (!host && from === 0 && kind === 'snapshot') {
      // A LAN host can refresh and reopen the same link, starting at
      // attempt zero. Only that host can send this reliable lobby message.
      const reopened = !patchCoop && n === 0 && v?.party?.phase === 'waiting' &&
        (round > 0 || lastPhase !== 'waiting');
      if (!Number.isSafeInteger(n) || (!reopened && n < round) || !rosterOK(v?.party) ||
          !finite(v.hp) || v.hp < 0 || v.hp > v.party.maxBoss) return;
      if (reopened || n > round) reset(n);
      lastBoss = performance.now();
      suspended = false;
      data = v.party;
      sync(v.hp);
      if (v.fight) fight.receive(v.fight);
      return;
    }
    if (kind === 'frame' && validWizardFrame(v) && v.round === round) {
      lastPose[from] = performance.now();
      frames[from] = v;
      if (host && !fresh.has(from)) {
        fresh.add(from);
        party.ready(from,true);
        landscape.snapshot(from);
        refresh();
      }
      return;
    }
    if (n !== round) return;
    if (!host && from === 0 && kind === 'away') {
      suspended = v === true;
      lastBoss = performance.now();
      if (suspended) spells.release(true);
      return;
    }
    if (kind === 'magic' && (active(from) || (from === 0 && ruling(v)))) return wizards.receive(v,from);
    if (host) {
      if (!active(from)) return;
      if (kind === 'time') freeze(from);
      if (kind === 'deal') hit(from,v);
      if (night) {
        if (kind === 'wound') wound(from,v);
        if (kind === 'counter') fight.applyCounter(v);
        if (kind === 'action' && v && typeof v === 'object') fight.applyAction(v,from);
      } else if (kind === 'cut' && v && [v.eye,v.n,v.e1,v.e2].every(a=>vector(a)) &&
          finite(v.theta) && finite(v.reach) && v.reach > 0 && v.reach < 1000) {
        fight.cutSun({eye:point(v.eye),n:point(v.n),e1:point(v.e1),e2:point(v.e2),theta:v.theta,reach:v.reach});
      }
      return;
    }
    if (from !== 0) return;
    if (kind === 'land') landscape.receive(v);
    if (night) {
      if (kind === 'night' && v && typeof v === 'object') fight.receiveMagic(v);
      if (kind === 'nightHit' && vector(v?.at) && finite(v.damage) && typeof v.kind === 'string')
        bossHud.hud.harm({who:'foe', amount:v.damage, kind:v.kind, at:point(v.at), mine:true, slain:false});
    } else {
      if (kind === 'hit' && fighting() && hitOK(v)) applyHit(v);
      if (kind === 'hurt' && own() && [v?.amount,v?.vx,v?.vy,v?.vz].every(finite)) hurt(v);
    }
  }
  function before(dt,controls,revive) {
    playing = true;
    if (seat < 0 || !connected) {
      ui.update(data,seat,false,frames,controls,statusInfo);
      return;
    }
    const now = performance.now();
    if (!host && data.phase === 'fight' && (suspended || now-lastBoss > 1800)) {
      suspended = true;
      spells.release(true);
      ui.update(data,seat,false,frames,false,{waitingForHost:true});
      return;
    }
    if (!positioned) {
      positioned = true;
      const d = [0,2.4,-2.4,-4.8][seat], start = world.start;
      if (d) {
        const x = start.x+Math.cos(start.yaw)*d, z = start.z-Math.sin(start.yaw)*d;
        walker.feet.set(x,world.ground(x,z),z);
      }
    }
    const frame = frames[seat] = wizards.read();
    frame.round = round;
    frame.revive = !!(controls && (revive || ui.reviving));
    if (host) {
      if (!fresh.has(0)) { fresh.add(0); party.ready(0,true); }
      // A phone going to sleep must not keep reviving on its last input.
      for (let i=1; i<frames.length; i++) {
        if (frames[i]?.revive && now-lastPose[i] > 500) frames[i].revive = false;
      }
      party.update(dt,frames,night && !!fight.doing);
      refresh();
      if (!data.frozen && pending.length) {
        for (const {i,v} of pending.splice(0)) commit(i,v);
      }
    }
    if (!own()) spells.release(true);
    ui.update(data,seat,true,frames,controls,statusInfo);
  }
  function after(dt) {
    if (!connected || suspended || seat < 0 || !frames[seat]) return;
    if (host && night && fighting() && fight.ending >= 0) {
      party.win();
      refresh();
      sent = PERIOD;
    }
    wizards.update(dt,seat,frames,data);
    if (host) landscape.flush(dt);
    sent += dt;
    if (sent < PERIOD) return;
    sent %= PERIOD;
    send('frame',frames[seat]);
    if (host) send('snapshot',{party:data,hp:bossHud.boss,fight:data.phase === 'waiting' ? null : fight.snapshot()});
  }
  function visibility() {
    if (host && connected) send('away', document.hidden);
    if (document.hidden) {
      wizards.cancel();
      spells.release(true);
      link.flush?.();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  addEventListener('pagehide', () => {
    document.removeEventListener('visibilitychange', visibility);
    report('left');
    link.close();
    ui.dispose();
    wizards.dispose();
    landscape.dispose();
  }, {once:true});
  return {
    before, after, wizards, frames, harm, cut, requestTime, gazeWeight, leave,
    returnToLobby: () => retry(true),
    get inFight() { return fighting(); },
    focus:night ? target : () => fight.focus(),
    get data() { return data; }, get seat() { return seat; },
    get blocked() { return !own(); },
    get pausedBoss() { return !connected || suspended || data.phase === 'waiting' || data.phase === 'lost' || data.frozen > 0; },
  };
}
