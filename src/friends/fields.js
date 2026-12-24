import { Vector3 } from 'three';
import { createHole } from '../hole.js';
import { createTwister } from '../twister.js';
import { createGather } from '../gather.js';

export function createFields(env) {
  return { hole: createHole(env), twister: createTwister(env), gather: createGather(env) };
}

const { min, max, hypot } = Math;

// Sample the real spell bodies. Forces travel with the hit, so facing a
// field with a shield can stop the pull as well as the damage. Neither
// client writes the other wizard's position or overrides their controls.
export function watchFields({ kit, target, host, live, deal }) {
  const { hole, twister, gather } = kit;
  const spin = new Vector3();
  let pull = 0, wind = 0, draw = 0, peak = 0;
  let burst = false, tossed = false, standing = false, smashed = false;

  function singularity(p, dt) {
    if (hole.phase === 'idle') { pull = peak = 0; burst = false; return; }
    const c = hole.centre, g = hole.ground;
    const d = hypot(p.x - g.x, p.z - g.z);
    const height = c.y - p.y - 1;
    if (hole.phase !== 'burst') {
      burst = false;
      peak = max(peak, hole.radius);
      pull -= dt;
      // The opening widens as the caster holds it, then the whole last
      // shell rushes in. Cap the inward impulse near the vertical axis.
      const reach = hole.closing ? 40 : 9 + 22 * min(1, hole.radius / 2.7);
      const f = 1 - hypot(d, height) / reach;
      if (pull > 0 || f <= 0 || hole.grip < .15) return;
      const k = min(1.5, hole.grip) * (.45 + .55 * f);
      const lift = min(7 * k, max(-4, 1.5 + height));
      deal(2 + 3 * k, d < 1 ? 0 : -min(d, 2.6 * k), c, false, 'singularity', lift);
      pull = .22;
    } else if (!burst) {
      const dist = hypot(d, max(0, Math.abs(p.y - g.y) - 13));
      // The shock front can travel several metres in a single update.
      if (dist > max(4, hole.shockR)) return;
      burst = true;
      const f = 1 - dist / 31;
      if (f > 0) deal((38 + 12 * peak) * f, 9 * f, g, false, 'singularity', 7 * f);
    }
  }

  function tornado(p, dt) {
    const down = twister.phase === 'live';
    if (!down && twister.phase !== 'lift') { standing = tossed = false; wind = 0; return; }
    const c = twister.base, x = p.x - c.x, z = p.z - c.z, d = hypot(x, z);
    const y = p.y - c.y;
    if (!down) {
      // Letting go before touchdown should never launch a bystander.
      if (standing && !tossed && d < 9 && y > -3 && y < 20)
        deal(13, 7, c, false, 'tornado', 8);
      tossed = true;
      return;
    }
    const landed = !standing;
    standing = true;
    wind -= dt;
    if (wind > 0 || d >= 16 || y < -3 || y > 20) return;
    const f = 1 - d / 16;
    // A little tangential motion keeps the wizard circulating near the
    // spout instead of being pinned precisely on the axis.
    spin.set(c.x - z * .55, c.y, c.z + x * .55);
    const lift = min(2 + 6 * f, max(0, 13 - y));
    deal((landed ? 12 : 3) + 5 * twister.fire, -(.9 + 1.2 * f), spin, false, 'tornado', lift);
    wind = .23;
  }

  function moon(p, dt) {
    // The cooldown can end while the last crater is still smoking, so
    // a second cast can transition straight from 'after' to 'rise'.
    if (gather.phase === 'idle' || gather.phase === 'rise') { draw = 0; smashed = false; return; }
    const c = gather.centre, g = gather.ground, r = gather.radius;
    const d = hypot(p.x - g.x, p.z - g.z);
    if (gather.drawing) {
      draw -= dt;
      const f = 1 - hypot(d, p.y - g.y) / (13 + 3 * r);
      if (f <= 0 || draw > 0) return;
      deal(2 + 3 * f, d < 1 ? 0 : -min(d, 2.1 * f), g, false, 'gather', 3 + 4 * f);
      draw = .32;
    } else if (!smashed && gather.phase === 'fall') {
      // Catch airborne wizards before impact and consume their ground hit.
      if (hypot(d, c.y - p.y - 1) > r + .8) return;
      smashed = true;
      deal(65 + 6 * r, 2, c, false, 'gather', -12);
    } else if (!smashed && gather.phase === 'after') {
      const dist = hypot(d, max(0, Math.abs(p.y - g.y) - 3));
      if (dist > max(r, gather.shockR)) return;
      smashed = true;
      const f = 1 - max(0, dist - r) / (15 + 3 * r);
      if (f > 0) deal((65 + 6 * r) * f, 11 * f, g, false, 'gather', 8 * f);
    }
  }

  function reset() {
    pull = wind = draw = peak = 0;
    burst = tossed = standing = smashed = false;
  }
  return {
    reset,
    tick(dt) {
      if (!host || !live()) return;
      if (hole) singularity(target.feet, dt);
      if (twister) tornado(target.feet, dt);
      if (gather) moon(target.feet, dt);
    },
  };
}
