// Only the host advances encounter timers and resolves party health.
const LIFE = 100, BOSS_PERCENT = [100, 100, 170, 240, 310];
const REACH = 4, HOLD = 3, FREEZE = 4, COOLDOWN = 30, FOCUS = 6;
const seatOK = i => Number.isInteger(i) && i >= 0 && i < 4;
const positive = n => Number.isFinite(n) && n > 0;
const tick = (left, dt) => left - dt < 1e-9 ? 0 : left - dt;

// The HUD uses the same distance test as the host. Frames are indexed by seat,
// while players is a dense list and may have gaps in its seat numbers.
export function nearestDowned(players, frames, seat) {
  const at = frames?.[seat]?.p;
  if (!at) return -1;
  let found = -1, nearest = REACH * REACH;
  for (const p of players) {
    if (p.hp > 0 || p.seat === seat) continue;
    const there = frames[p.seat]?.p;
    if (!there) continue;
    const d = (at[0] - there[0]) ** 2 + (at[1] - there[1]) ** 2 + (at[2] - there[2]) ** 2;
    if (d < nearest || (d === nearest && (found < 0 || p.seat < found))) {
      nearest = d;
      found = p.seat;
    }
  }
  return found;
}

export function createParty(baseHealth = 1000) {
  if (!positive(baseHealth)) throw new RangeError('Expected positive boss health');
  // A LAN invitation identifies one fixed seat. Patch may put a reconnecting
  // player in another seat, or reuse a vacated seat for a new spectator.
  // Keep the original fighters' health by identity until the next attempt.
  const roster = Array(4).fill(null), seats = Array(4).fill(null);
  const fighters = new Map();
  let players = [], phase = 'waiting', maxBoss = baseHealth;
  let target = -1, focus = 0, frozen = 0, cooldown = 0;
  const connected = i => seatOK(i) && !!seats[i];
  const active = i => phase === 'fight' && connected(i) && seats[i].hp > 0;
  function refresh() {
    players = seats.filter(Boolean);
    if (phase === 'waiting') maxBoss = Math.round(baseHealth * BOSS_PERCENT[players.length] / 100);
  }
  function end(result) {
    phase = result;
    target = -1;
    frozen = cooldown = 0;
    for (const p of players) p.revive = 0;
  }
  function chooseTarget() {
    // Give each wizard time to see an attack coming. Prefer recent damage
    // dealers, but rotate through quieter allies too, even on a four-seat team.
    let next = null, best = -Infinity;
    for (const p of players) {
      if (!p.hp || p.seat === target) continue;
      const score = p.skipped + Math.min(2.5, p.threat / 40);
      if (score > best) { best = score; next = p; }
    }
    if (next) {
      target = next.seat;
      next.skipped = next.threat = 0;
      for (const p of players) if (p.hp && p !== next) p.skipped++;
    } else if (!active(target)) {
      end('lost');
    }
    focus = FOCUS;
  }
  function interrupt(seat) {
    for (const p of players) {
      if (p.helper === seat || p.seat === seat) {
        p.helper = -1;
        p.revive = 0;
      }
    }
  }
  function entrant({ seat, name }) {
    return { seat, name, hp: LIFE, ready: false, helper: -1, helping: -1, revive: 0, threat: 0, skipped: 0 };
  }
  function join(seat, name, id = seat) {
    if (!seatOK(seat)) return false;
    if (roster.some(p => p && p.id === id && p.seat !== seat)) return false;
    if (roster[seat] && roster[seat].id !== id) leave(seat);
    const label = typeof name === 'string' && name.trim() ? name.trim().slice(0, 48) : 'Player ' + (seat + 1);
    roster[seat] = { seat, id, name: label };
    const player = phase === 'waiting' ? seats[seat] ?? entrant(roster[seat]) : fighters.get(id);
    if (!player) return false; // Spectate until the next attempt.
    player.seat = seat;
    player.name = label;
    seats[seat] = player;
    refresh();
    return true;
  }
  function leave(seat) {
    if (!seatOK(seat) || !roster[seat]) return false;
    roster[seat] = null;
    if (!seats[seat]) return true; // A spectator left.
    interrupt(seat);
    seats[seat] = null;
    refresh();
    if (phase === 'fight' && seat === target) chooseTarget();
    return true;
  }
  function ready(seat, value) {
    if (phase !== 'waiting' || !connected(seat) || typeof value !== 'boolean') return false;
    seats[seat].ready = value;
    return true;
  }
  function start() {
    if (phase !== 'waiting' || !connected(0) || players.length < 2 || !players.every(p => p.ready)) return false;
    for (const p of players) fighters.set(roster[p.seat].id, p);
    phase = 'fight';
    chooseTarget();
    return true;
  }
  function reset(abandon = false) {
    if (phase !== 'won' && phase !== 'lost' && !(abandon && phase === 'fight')) return false;
    phase = 'waiting';
    target = -1;
    focus = frozen = cooldown = 0;
    fighters.clear();
    // A fresh readiness frame from each connected wizard is required before
    // the next start. Spectators are now admitted and count toward scaling.
    for (const [seat, member] of roster.entries()) seats[seat] = member && entrant(member);
    refresh();
    return true;
  }
  function hurt(seat, amount) {
    if (!active(seat) || frozen || !positive(amount)) return false;
    interrupt(seat);
    const p = seats[seat];
    p.hp = Math.max(0, p.hp - amount); // Already difficulty-adjusted.
    if (!p.hp) {
      p.threat = p.skipped = 0;
      if (target === seat) chooseTarget();
    }
    return true;
  }
  function time(seat) {
    if (!active(seat) || cooldown) return false;
    frozen = FREEZE;
    cooldown = COOLDOWN;
    return true;
  }
  function aggro(seat, damage) {
    if (!active(seat) || !positive(damage)) return false;
    seats[seat].threat = Math.min(1000, seats[seat].threat + damage);
    return true;
  }
  function win() {
    if (phase !== 'fight') return false;
    end('won');
    return true;
  }
  function rescue(dt, frames) {
    // Each helper can tend one fallen ally. Extra hands never stack speed,
    // and the same helper must stay within reach for the whole channel.
    for (const p of players) {
      p.helping = p.hp && frames?.[p.seat]?.revive === true
        ? nearestDowned(players, frames, p.seat) : -1;
    }
    for (const p of players) {
      if (p.hp) continue;
      if (seats[p.helper]?.helping !== p.seat) {
        p.revive = 0;
        p.helper = players.find(other => other.helping === p.seat)?.seat ?? -1;
      }
      if (p.helper === -1) continue;
      p.revive += dt / HOLD;
      if (p.revive >= 1 - 1e-9) {
        p.hp = LIFE * .4;
        p.revive = 0;
        p.helper = -1;
      }
    }
  }
  function update(dt, frames, holdFocus = false) {
    if (phase !== 'fight' || !positive(dt)) return;
    const moving = Math.max(0, dt - frozen);
    frozen = tick(frozen, dt);
    cooldown = tick(cooldown, dt);
    rescue(dt, frames); // Wizards can still act during Time Stop.
    if (moving > 0) {
      const decay = Math.exp(-moving / FOCUS);
      for (const p of players) p.threat *= decay;
      focus = tick(focus, moving);
      // Don't swivel a telegraphed attack halfway through its wind-up.
      // Falling or leaving still forces an immediate target change.
      if (!focus && !holdFocus) chooseTarget();
    }
  }
  function snapshot() {
    return { phase, maxBoss, frozen, cooldown, target,
      players: players.map(({ seat, name, hp, ready, revive }) => ({ seat, name, hp, ready, revive })) };
  }
  return { join, leave, ready, start, reset, update, hurt, time, aggro, win, snapshot };
}
