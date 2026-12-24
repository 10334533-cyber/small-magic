import { Vector3 } from 'three';

// Attach to the Sandbox controllers, not duel rules. Both clients may stop a
// projectile on the other wizard for visuals. Only the host's impacts deal HP.
export function watchCasts({ kit, from, target, index, state, host, hit, sendCut, world, ruin, heard, eye }) {
  const { spells, blast, red, purple, zenith, nadir, lodestar, rift, cleave, domain, vermilion } = kit;
  const centre = new Vector3(), offset = new Vector3(), dir = new Vector3(), point = new Vector3();
  const actor = () => state().seats[index];
  const live = () => state().on && actor().hp > 0 && state().seats[1-index].hp > 0;
  const chest = () => centre.copy(target.feet).setY(target.feet.y + 1);
  const deal = (amount, shove = 0, origin = from.feet, bind = false) =>
    host && live() && hit(index, amount, shove, origin, bind);
  function area(p, radius, damage, shove) {
    if (!host || !live()) return;
    const d = Math.max(0, chest().distanceTo(p) - 1);
    if (d < radius) deal(damage * (1 - .65 * d / radius), shove * (1 - d / radius), p);
  }
  // A swept staff bolt against a vertical capsule. Reject anything beyond the
  // wall / end of this step, even if a shield or body is close to that point.
  function aim(p, v, limit) {
    if (!live()) return null;
    let first = null;
    for (const y of [.38, .98, 1.53]) {
      offset.copy(target.feet).sub(p);
      offset.y += y;
      const along = offset.dot(v);
      if (along < 0 || along > limit) continue;
      if (offset.addScaledVector(v, -along).lengthSq() < .46 && (first === null || along < first)) first = along;
    }
    return first;
  }
  function segment(a, b) {
    dir.subVectors(b, a);
    const length = dir.length();
    if (length < 1e-6) return null;
    const t = aim(a, dir.divideScalar(length), length);
    return t == null ? null : point.copy(a).addScaledVector(dir, t);
  }
  red.sparring = { aim, impact: p => area(p, 11, 62, 7) };
  spells.sparring = {
    aim, stops(b, a) {
      const p = segment(a, b.p);
      if (p) b.p.copy(p);
      return !!p;
    },
    burst(p, big) { area(p, 2.8 + big * 2, 23 + 22 * big, 2 + 2 * big); },
    gust(g) {
      if (!host || !live() || g.hit.has(target)) return;
      const p = target.feet;
      if (Math.hypot(p.x - g.x, p.z - g.z) > g.wide * .61 || p.y - world.ground(g.x, g.z) > 5) return;
      g.hit.add(target);
      deal(12, 8);
    },
  };
  vermilion.target = () => live() ? chest() : null;
  vermilion.hits = segment;
  vermilion.impact = (p, direct, shot) => {
    if (direct) deal(shot.last ? 26 : 13, shot.last ? 3 : .7);
    else area(p, 2.6, 10, 1);
  };
  blast.onImpact = p => { heard?.(p); area(p, 18, 106, 9); };
  zenith.onLand = ({ at, reach }) => area(at, Math.max(12, reach * 1.7), 142, 10);
  rift.onContact = (p, front) => {
    const v = offset.subVectors(target.feet, p), d = v.dot(front);
    if (d > 3 && d < 108 && Math.abs(v.x * front.z - v.z * front.x) < 12 && v.y < 15) deal(100, 6);
  };
  let chainCooldown = 0;
  spells.chains = look => {
    if (!live() || actor().bound || actor().safe || chainCooldown > 0) return false;
    const p = eye();
    offset.subVectors(chest(), p);
    const d = offset.length();
    if (d < .1 || d > 80 || offset.normalize().dot(look) < .92 ||
        world.aim(p, offset, d).dist < d - 1 || ruin?.ray(p, offset, d - .6) != null) return false;
    chainCooldown = 9;
    deal(12, 0, from.feet, true);
    return true;
  };
  cleave.onCut = c => {
    const end = dir.copy(c.e1).multiplyScalar(Math.cos(c.theta)).addScaledVector(c.e2, Math.sin(c.theta));
    if (!c.shrine) sendCut?.(c.eye, c.e1, end);
    if (!host || !live()) return;
    const arc = c.e1.angleTo(end);
    for (let k = 0; k <= 8; k++) {
      offset.copy(target.feet).sub(c.eye);
      offset.y += .2 + k * .19;
      const distance = offset.dot(c.n);
      if (Math.abs(distance) > .41 || offset.length() > c.reach) continue;
      offset.addScaledVector(c.n, -distance).normalize();
      if (offset.angleTo(c.e1) + offset.angleTo(end) <= arc + .065) {
        deal(c.shrine ? 12 : 43, c.shrine ? 1 : 3);
        break;
      }
    }
  };
  let slice = 0, cold = 0, pull = 0, blue = false, landed = false, struck = false;
  // Use Purple's real four-metre destruction samples. Its small bright core
  // is much narrower than its trail, especially just after launch.
  purple.onPass = (p, radius, first) => {
    if (first) struck = false;
    if (!host || struck || !live() || chest().distanceTo(p) > radius + .45) return;
    struck = true;
    deal(110, 8);
  };
  const victim = { p: new Vector3(), hurt() {
    if (slice <= 0) { deal(9); slice = .27; }
  }};
  domain.victims = () => {
    if (!live() || chest().distanceTo(domain.centre) > domain.radius) return [];
    victim.p.copy(centre);
    return [victim];
  };
  return {
    reset() { chainCooldown = slice = cold = pull = 0; blue = landed = struck = false; },
    tick(dt) {
      chainCooldown -= dt;
      if (!host) return;
      slice -= dt; cold -= dt; pull -= dt;
      const dive = nadir.phase === 'after', burst = lodestar.phase === 'after';
      if (dive && !landed) area(nadir.ground, 18 + nadir.might, 125, 9);
      if (burst && !blue) area(lodestar.centre, 13, 58, 5);
      landed = dive; blue = burst;
      if (lodestar.phase === 'out' && pull <= 0 && chest().distanceTo(lodestar.centre) < 9) {
        deal(5, -1.6, lodestar.centre);
        pull = .2;
      }
      const { cast } = spells;
      if (cast.pour === 'frost' && cast.target && cold <= 0 && chest().distanceTo(cast.target) < 2.7) {
        deal(7); cold = .23;
      }
    },
  };
}
