import { Vector3 } from 'three';
import { watchSky } from './sky.js';
import { watchStars } from './stars.js';
import { watchFields } from './fields.js';

// One set of hooks per staff. An area cast can reach every other seat,
// but each projectile stops on just the nearest wizard or piece of cover.
// Only the host applies player damage. All seats draw the same contacts.
export function watchCasts(options) {
  const { kit, from, seats, active, by, state, host, hit, sendCut, world, ruin, heard, eye, cut } = options;
  const { spells, blast, red, purple, zenith, nadir, lodestar, rift, cleave, domain, vermilion } = kit;
  const offset = new Vector3(), dir = new Vector3(), point = new Vector3();
  const targets = [];
  for (let index = 0; index < seats.length; index++) {
    if (index === by) continue;
    const centre = new Vector3();
    const actor = () => state().seats[index];
    const live = () => state().on && active(by) && active(index) && !!seats[index] &&
      state().seats[by].hp > 0 && actor().hp > 0;
    const target = { get feet() { return seats[index].walker.feet; } };
    const chest = () => centre.copy(target.feet).setY(target.feet.y + 1);
    const deal = (amount, shove = 0, origin = from.feet, bind = false, key, lift) =>
      host && live() && hit(index, amount, shove, origin, bind, key, lift, by);
    const fields = watchFields({ kit, target, live, deal, host });
    const t = { index, live, actor, target, chest, deal, fields, struck: false, slice: 0, pull: 0, generation: 0 };
    t.victim = { p: new Vector3(), hurt() {
      if (t.slice <= 0) { deal(9, 0, domain.centre, false, 'domain'); t.slice = .27; }
    }};
    targets.push(t);
  }
  const hooks = { ...options, targets };
  const observers = [watchSky(hooks), watchStars(hooks)];

  function area(key, p, radius, damage, shove) {
    if (!host) return;
    for (const t of targets) if (t.live()) {
      const d = Math.max(0, t.chest().distanceTo(p) - 1);
      if (d < radius) t.deal(damage * (1 - .65 * d / radius), shove * (1 - d / radius), p, false, key);
    }
  }

  // A swept staff bolt against a vertical capsule. Keep the first body
  // along the ray, irrespective of the order in which the players joined.
  let nearest = null;
  function aim(p, v, limit) {
    nearest = null;
    let first = null;
    for (const t of targets) if (t.live()) {
      for (const y of [.38, .98, 1.53]) {
        offset.copy(t.target.feet).sub(p);
        offset.y += y;
        const along = offset.dot(v);
        if (along < 0 || along > limit || (first !== null && along >= first)) continue;
        if (offset.addScaledVector(v, -along).lengthSq() < .46) {
          first = along;
          nearest = t;
        }
      }
    }
    return first;
  }
  function segment(a, b, shot) {
    dir.subVectors(b, a);
    const length = dir.length();
    if (length < 1e-6) return null;
    const d = aim(a, dir.divideScalar(length), length);
    if (d === null) return null;
    if (shot) shot.contact = nearest;
    return point.copy(a).addScaledVector(dir, d);
  }

  // Prefer the first wizard under the crosshair. For a near miss within
  // the spell's aim assist, prefer a central target. Only Chains require
  // a clear sightline here. Moving bolts check cover as they fly.
  function sight(p, v, bind) {
    let best = -1, close = Infinity, pick = null;
    for (const t of targets) if (t.live()) {
      if (bind && (t.actor().bound || t.actor().safe)) continue;
      offset.subVectors(t.chest(), p);
      const d = offset.length();
      if (d < .1 || (bind && d > 80)) continue;
      const dot = offset.normalize().dot(v);
      if (dot <= 0 || (bind && dot < .92)) continue;
      const score = d * d * (1 - dot * dot) < .46 ? 1 : dot;
      if (score < best || (score === best && d >= close)) continue;
      if (bind && (world.aim(p, offset, d).dist < d - 1 || ruin?.ray(p, offset, d - .6) != null)) continue;
      best = score;
      close = d;
      pick = t;
    }
    return pick;
  }

  let pouring = null;
  red.sparring = { aim, impact: p => area('red', p, 11, 62, 7) };
  spells.sparring = {
    aim(p, v, limit) {
      const d = aim(p, v, limit);
      pouring = nearest;
      return d;
    },
    stops(b, a) {
      const p = segment(a, b.p);
      if (p) b.p.copy(p);
      return !!p;
    },
    burst(p, big) { area('fire', p, 2.8 + big * 2, 23 + 22 * big, 2 + 2 * big); },
    gust(g) {
      if (!host) return;
      for (const t of targets) if (t.live()) {
        const walker = seats[t.index].walker;
        if (g.hit.has(walker)) continue;
        const p = walker.feet;
        if (Math.hypot(p.x - g.x, p.z - g.z) > g.wide * .61 || p.y - world.ground(g.x, g.z) > 5) continue;
        g.hit.add(walker);
        t.deal(12, 8, from.feet, false, 'wind');
      }
    },
  };
  // Successive shots can be tracking different players at the same time.
  // A disconnected target's seat may be reused before the bolt lands.
  vermilion.target = shot => {
    if (!shot.tracking) {
      const t = sight(shot.p, shot.v, false);
      if (!t) return null;
      shot.tracking = t;
      shot.generation = t.generation;
    }
    const t = shot.tracking;
    return t.generation === shot.generation && t.live() ? t.chest() : null;
  };
  vermilion.hits = segment;
  vermilion.impact = (p, direct, shot) => {
    if (direct) shot.contact?.deal(shot.last ? 26 : 13, shot.last ? 3 : .7, from.feet, false, 'vermilion');
    else area('vermilion', p, 2.6, 10, 1);
  };
  blast.onImpact = p => { heard?.(p); area('explosion', p, 18, 106, 9); };
  zenith.onLand = ({ at, reach }) => area('zenith', at, Math.max(12, reach * 1.7), 142, 10);
  if (rift) rift.onContact = (p, front) => {
    for (const t of targets) if (t.live()) {
      const v = offset.subVectors(t.target.feet, p), d = v.dot(front);
      if (d > 3 && d < 108 && Math.abs(v.x * front.z - v.z * front.x) < 12 && v.y < 15)
        t.deal(100, 6, p, false, 'rift');
    }
  };
  let chainCooldown = 0;
  spells.chains = look => {
    if (chainCooldown > 0) return false;
    const t = sight(eye(), look, true);
    if (!t) return false;
    chainCooldown = 9;
    t.deal(12, 0, from.feet, true, 'chains');
    return true;
  };
  cleave.onCut = c => {
    cut?.(c);
    const end = dir.copy(c.e1).multiplyScalar(Math.cos(c.theta)).addScaledVector(c.e2, Math.sin(c.theta));
    if (!c.shrine) sendCut?.(c.eye, c.e1, end);
    if (!host) return;
    const arc = c.e1.angleTo(end);
    for (const t of targets) if (t.live()) {
      for (let k = 0; k <= 8; k++) {
        offset.copy(t.target.feet).sub(c.eye);
        offset.y += .2 + k * .19;
        const distance = offset.dot(c.n);
        if (Math.abs(distance) > .41 || offset.length() > c.reach) continue;
        offset.addScaledVector(c.n, -distance).normalize();
        if (offset.angleTo(c.e1) + offset.angleTo(end) <= arc + .065) {
          t.deal(c.shrine ? 12 : 43, c.shrine ? 1 : 3, c.eye, false, c.shrine ? 'domain' : 'cleave');
          break;
        }
      }
    }
  };

  let cold = 0, bloom = 0, blue = false, landed = false;
  // Purple pierces a whole line of people, once each over the whole cast.
  purple.onPass = (p, radius, first) => {
    if (!host) return;
    for (const t of targets) {
      if (first) t.struck = false;
      if (t.struck || !t.live() || t.chest().distanceTo(p) > radius + .45) continue;
      t.struck = true;
      t.deal(110, 8, from.feet, false, 'purple');
    }
  };
  const victims = [];
  domain.victims = () => {
    victims.length = 0;
    for (const t of targets) if (t.live() && t.chest().distanceTo(domain.centre) <= domain.radius) {
      t.victim.p.copy(t.chest());
      victims.push(t.victim);
    }
    return victims;
  };
  function clearTarget(t) {
    t.generation++;
    t.fields.reset();
    t.slice = t.pull = 0;
    t.struck = false;
    if (pouring === t) pouring = null;
  }
  return {
    reset() {
      for (const observer of observers) observer.reset();
      for (const t of targets) clearTarget(t);
      chainCooldown = cold = bloom = 0;
      blue = landed = false;
    },
    forget(i) {
      for (const t of targets) if (t.index === i) clearTarget(t);
    },
    tick(dt) {
      for (const observer of observers) observer.tick(dt);
      chainCooldown -= dt;
      if (!host) return;
      cold -= dt; bloom -= dt;
      const dive = nadir.phase === 'after', burst = lodestar.phase === 'after';
      if (dive && !landed) area('nadir', nadir.ground, 18 + nadir.might, 125, 9);
      if (burst && !blue) area('lodestar', lodestar.centre, 13, 58, 5);
      landed = dive; blue = burst;
      const { cast } = spells;
      if (cast.pour === 'growth' && cast.onFriend && bloom <= 0 && pouring?.live()) {
        options.mend(pouring.index, by);
        bloom = .25;
      }
      const freeze = cast.pour === 'frost' && cast.target && cold <= 0;
      let chilled = false;
      for (const t of targets) {
        t.fields.tick(dt);
        t.slice -= dt;
        t.pull -= dt;
        if (!t.live()) continue;
        if (lodestar.phase === 'out' && t.pull <= 0 && t.chest().distanceTo(lodestar.centre) < 9) {
          t.deal(5, -1.6, lodestar.centre, false, 'lodestar');
          t.pull = .2;
        }
        if (freeze && t.chest().distanceTo(cast.target) < 2.7) {
          t.deal(7, 0, from.feet, false, 'frost');
          chilled = true;
        }
      }
      if (chilled) cold = .23;
    },
  };
}
