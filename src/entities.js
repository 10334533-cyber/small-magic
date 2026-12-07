// Whoever is in the meadow and can be struck: the one who plays, and whatever is called into it.
//
// The meadow was a place with nobody in it but whoever walks there. This is what lets others in: each is an entity,
// one shape for all of them, so that a spell strikes whatever it reaches, a creature hunts whoever it is against, and
// two creatures can fight one another as readily as either fights a player.
//
// An entity is { name, faction, alive, pos (its feet), radius, height, takes(hit), update?(dt, realDt), status? }.
// It is a capsule standing on `pos`, `height` tall and `radius` round: that is what is struck and what is in the way.
//
// Factions: 'player' (whoever plays), 'ally' (on the player's side: what they summon and is theirs), 'wild' (against
// everyone, its own kind too). Whatever strikes says who it is (`from`): nothing strikes its own side.
//
// A hit: { kind (what it is: the phenomena of adaptation.js, or 'blow' and 'shock' for what is done with a body),
// amount, at (where it comes from), dir (which way it drives), push (m/s it drives with), from (who did it) }.
import * as THREE from 'three';

const V = () => new THREE.Vector3();
const side = (f) => (f === 'ally' ? 'player' : f);

/** Whether a would fight b: the wild fight everything; the rest fight whoever is on another side. */
export function hostile(a, b) {
  if (!a || !b || a === b || !a.alive || !b.alive) return false;
  return a.faction === 'wild' || b.faction === 'wild' || side(a.faction) !== side(b.faction);
}

/** How far a point is from an entity's capsule (m; less than nothing: inside it). */
export function reachOf(e, p) {
  const y = Math.min(Math.max(p.y, e.pos.y + e.radius), e.pos.y + e.height - e.radius);
  return Math.hypot(p.x - e.pos.x, p.y - y, p.z - e.pos.z) - e.radius;
}
/** How far a segment (a to b) passes from an entity's capsule. */
export function segReachOf(e, a, b) {
  // (a few points along it, and the nearest of them looked at more closely)
  let best = Infinity, bt = 0;
  const p = V();
  for (let i = 0; i <= 8; i++) { const t = i / 8; p.copy(a).lerp(b, t); const d = reachOf(e, p); if (d < best) { best = d; bt = t; } }
  for (let i = -4; i <= 4; i++) { const t = Math.min(1, Math.max(0, bt + i / 64)); p.copy(a).lerp(b, t); best = Math.min(best, reachOf(e, p)); }
  return best;
}

/**
 * What is done to an entity over time, beside what is done to it at once: chilled (slower, 0 to 1), burning (so much
 * a second), staggered (seconds left). Any entity may have one.
 */
export function createStatus() {
  return {
    chill: 0, burning: 0, stagger: 0,
    /** How fast it can go, for what is done to it (1 as it is). */
    get pace() { return 1 - 0.6 * this.chill; },
    update(dt) { this.chill = Math.max(0, this.chill - dt * 0.35); this.burning = Math.max(0, this.burning - dt * 6); this.stagger = Math.max(0, this.stagger - dt); },
  };
}

export function createEntities() {
  const list = [];
  const p = V();
  const api = {
    list,
    add(e) { if (!list.includes(e)) list.push(e); return e; },
    remove(e) { const i = list.indexOf(e); if (i >= 0) list.splice(i, 1); },
    hostile,
    /** The nearest that `e` is against, within `range` of `from` (its own feet if not given). */
    nearest(e, range = Infinity, from = e.pos) {
      let best = null, bd = range;
      for (const o of list) { if (!hostile(e, o)) continue; const d = Math.hypot(o.pos.x - from.x, o.pos.z - from.z); if (d < bd) { bd = d; best = o; } }
      return best;
    },
    /** What, not on `from`'s side, a ball of radius r at p touches (the first found), or null. */
    touches(at, r, from = null, solid = true) {
      for (const o of list) { if (!o.alive || o === from || (from && !hostile(from, o)) || (solid && !o.solid)) continue; if (reachOf(o, at) < r) return o; }
      return null;
    },
    /**
     * Something strikes, from a place outward (`r`, m) or along a line (`to`: from `at` to there, `r` wide): every entity
     * it reaches that is against whoever did it (`from`: an entity, or a faction's name) takes it, the less the further
     * from its middle (`falloff`). Says what it reached.
     */
    harm({ kind, at, r, amount, to = null, dir = null, push = 0, from = 'player', falloff = true, lift = 0, exclude = null, phenomenon = null }) {
      const by = typeof from === 'string' ? { faction: from, alive: true } : from, hit = [];
      for (const o of list) {
        if (!o.alive || exclude?.has(o) || o === by || !hostile(by, o) || !o.takes) continue;
        const d = to ? segReachOf(o, at, to) : reachOf(o, at);
        if (d > r) continue;
        const k = falloff ? Math.max(0.15, 1 - Math.max(0, d) / Math.max(r, 1e-3)) : 1;
        const way = dir ? dir.clone() : p.set(o.pos.x - at.x, 0, o.pos.z - at.z).normalize().clone();
        o.takes({ kind, phenomenon, amount: amount * k, at, dir: way, push: push * k, lift: lift * k, from: by, near: k });
        hit.push(o);
      }
      return hit;
    },
    /** How far along a ray (from o, along the unit way d) the first solid entity against `from` is, within max; or null. */
    ray(o, d, max, from = null) {
      let best = null;
      for (const e of list) {
        if (!e.alive || !e.solid || e === from || (from && !hostile(from, e))) continue;
        // (a capsule: looked for in steps of half a metre, then closely)
        const far = Math.hypot(e.pos.x - o.x, e.pos.z - o.z);
        if (far - e.radius - e.height > max) continue;
        for (let s = 0; s <= Math.min(max, far + e.height + 4); s += 0.5) {
          p.copy(d).multiplyScalar(s).add(o);
          if (reachOf(e, p) < 0) { let lo = Math.max(0, s - 0.5), hi = s; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2; p.copy(d).multiplyScalar(m).add(o); if (reachOf(e, p) < 0) hi = m; else lo = m; } if (best === null || hi < best) best = hi; break; }
        }
      }
      return best;
    },
    /** Whoever walks is kept out of every solid entity, as out of a trunk. */
    block(f, who = null) {
      for (const o of list) {
        if (!o.alive || !o.solid || o === who) continue;
        if (f.y > o.pos.y + o.height || f.y + 1.8 < o.pos.y) continue;
        const dx = f.x - o.pos.x, dz = f.z - o.pos.z, d = Math.hypot(dx, dz), min = o.radius + 0.35;
        if (d < min && d > 1e-4) { f.x = o.pos.x + (dx / d) * min; f.z = o.pos.z + (dz / d) * min; }
      }
    },
    update(dt, realDt) { for (const o of list.slice()) { o.status?.update(dt); o.update?.(dt, realDt); } },
  };
  return api;
}

/**
 * The one who plays, as an entity, with a life (`most` of it, 100): whatever strikes them takes some of it and throws
 * them, and for a moment after a hit nothing takes more (`GUARD`), so that one blow is not counted twice. Out of harm's
 * way a while (`MEND_AFTER`), it comes back. At nothing they are felled: they lie where they were thrown a while
 * (`down`, and `locked`: nothing they press does anything), and then get up whole, and for a moment nothing can strike
 * them again.
 */
export function createPlayer({ walker, heard }) {
  const DOWN = 4.2, SPARED = 2.5, GUARD = 0.6, MOST = 100, MEND_AFTER = 5, MEND = 9, UNHELD = 1;
  let downFor = 0, spared = 0, struck = 0, felledAt = 0, clock = 0, life = MOST, most = MOST, hurtAt = -99, hits = 0, heldBy = null, boreAt = -99, unheld = 0;
  // (thrown up off their feet by a blow: by whom, and for how long now; until they are down again)
  const thrown = { on: false, by: null, for: 0 };
  const letGo = () => me.release(heldBy);
  const me = {
    name: 'you', faction: 'player', alive: true, solid: false, radius: 0.38, height: 1.8,
    get pos() { return walker.feet; },
    /** Lying felled (and how long since, s); how hard they were last struck (0 to 1, fading); how many times struck. */
    get felled() { return downFor > 0; }, get since() { return clock - felledAt; }, get struck() { return struck; }, get hits() { return hits; },
    get locked() { return downFor > 0 || heldBy !== null; },
    /** Taken hold of by something (an entity), which carries them until it lets go (`release`), or is not there any more. Says whether it has them. */
    get held() { return heldBy !== null; },
    /** Thrown up off their feet by a blow, and not yet down again: `{ by }`, who threw them (or null); else null. */
    get thrown() { return thrown.on ? thrown : null; },
    /**
     * One who stands for them (burden.js: Mahoraga, theirs, called before them as their protector): asked of each
     * thing that would strike, burn or take hold of them, and where it says it has taken it, nothing of it is theirs.
     */
    ward: null,
    /**
     * A hold of theirs that their protector takes in their place: asked for, « et c'est quoi les interactions avec les grabs des boss, quand on se protege avec mahoraga, faut que ça soit lui qui se prenne l'attaque et que le joueur perde la garde et que le sort par en cooldown » (2026-12-07).
     * `fend(by)` says whether he took it (a boss that binds them without taking hold of them asks it itself: the King's
     * chains); for a moment after, `UNHELD`, nothing takes hold of them (a boss tries every frame it has them in reach,
     * and he stands for them no longer), and `stood` says so to one that would carry them off all the same.
     */
    fend(by) { if (unheld > 0) return true; if (me.ward?.({ hold: true, from: by })) { unheld = UNHELD; return true; } return false; },
    get stood() { return unheld > 0; },
    hold(by) { if (downFor > 0 || heldBy || spared > GUARD) return false; if (me.fend(by)) return false; heldBy = by; walker.flying = false; return true; },
    release(by) { if (heldBy === by) { heldBy = null; walker.vel.set(0, 0, 0); walker.grounded = false; } },
    /** How much life is left, of how much; and how long since they were last hurt (s). */
    get life() { return life; }, get most() { return most; }, get hurt() { return clock - hurtAt; },
    /** How much they can take, changed (what is against them is so much more): what is left is as much of it as it was. */
    set most(v) { const k = life / most; most = Math.max(1, v); life = most * k; },
    /** Burnt: so much taken at once, without a blow of it (nothing thrown, no moment spared after); it does not fell them. */
    burn(n, by) { if (downFor > 0 || (heldBy && by !== heldBy)) return; if (me.ward?.({ burn: n, from: by })) return; life = Math.max(1, life - n); hurtAt = clock; struck = Math.max(struck, 0.25); },
    /**
     * Borne for another (burden.js: what was done to Mahoraga, theirs, while they carry his wheel): so much of their
     * life taken at once, with no blow of it; nothing thrown, no moment spared after, and none before it either, for
     * it is not they who were struck. It fells them as a blow does. Says how much of it they took.
     */
    bear(n) {
      if (downFor > 0 || n <= 0) return 0;
      const took = Math.min(life, n);
      // (what comes many times a second, a briar's bites on him, fire in a hand, is not heard nor flinched at each time:
      // by how much it is, and heard no more than twice a second unless it is great)
      life -= took; hurtAt = clock; struck = Math.max(struck, Math.min(1, (n / most) * 4));
      if (n > 0.1 * most || clock - boreAt > 0.5) { boreAt = clock; heard?.('mahoraga', { what: 'hurtYou', big: Math.min(1, (n / most) * 2.2) }); }
      if (life <= 0) { life = 0; downFor = DOWN; felledAt = clock; struck = 1; walker.flying = false; heard?.('mahoraga', { what: 'felled' }); }
      return took;
    },
    takes(h) {
      if (downFor > 0 || (heldBy && h.from !== heldBy)) return;
      if (me.ward?.(h)) return;
      const push = h.push ?? 0, lift = h.lift ?? 0;
      if (push > 0 || lift > 0) {
        walker.vel.x += h.dir.x * push; walker.vel.z += h.dir.z * push;
        if (lift > 0) { walker.vel.y = Math.max(walker.vel.y, lift); walker.grounded = false; walker.flying = false; walker.air = 0; thrown.on = true; thrown.by = h.from ?? null; thrown.for = 0; }
      }
      struck = Math.max(struck, Math.min(1, 0.3 + push / 30));
      if ((h.kind !== 'blow' && h.kind !== 'shock') || spared > 0 || h.amount <= 0) return;
      life -= h.amount; hurtAt = clock; spared = GUARD; hits++;
      heard?.('mahoraga', { what: 'hurtYou', big: Math.min(1, h.amount / 45) });
      if (life <= 0) {
        life = 0; downFor = DOWN; felledAt = clock; struck = 1;
        walker.flying = false;
        heard?.('mahoraga', { what: 'felled' });
      }
    },
    update(dt) {
      clock += dt;
      if (heldBy && !heldBy.alive) letGo();
      struck = Math.max(0, struck - dt * 1.5);
      spared = Math.max(0, spared - dt); unheld = Math.max(0, unheld - dt);
      if (thrown.on) { thrown.for += dt; if ((walker.grounded && thrown.for > 0.1) || heldBy || walker.aloft != null) { thrown.on = false; thrown.by = null; } }
      if (downFor > 0) {
        // (thrown, they skid to a stop along the ground)
        if (walker.grounded) { walker.vel.x *= Math.exp(-dt * 3); walker.vel.z *= Math.exp(-dt * 3); }
        downFor -= dt;
        if (downFor <= 0) { downFor = 0; spared = SPARED; life = most; }
      } else if (clock - hurtAt > MEND_AFTER) life = Math.min(most, life + MEND * (most / MOST) * dt);
    },
    /** Up again at once, and whole (the world is being put back). */
    clear() { unheld = 0; heldBy = null; thrown.on = false; thrown.by = null; downFor = 0; spared = 0; struck = 0; most = MOST; life = MOST; hurtAt = -99; },
  };
  return me;
}
