import { Ray, Vector3 } from 'three';
import { createGaze } from '../gaze.js';
import { createSmite } from '../smite.js';

export function createSky(env) {
  return { smite: createSmite({ ...env, replica: true }), gaze: createGaze(env) };
}

// The footprint is the cross-section on the ground, not the radius of the
// glowing sphere. It grows while held and stops pressing as the eyes close.
function under(gaze, target) {
  const p = target.feet, c = gaze.ground;
  return gaze.foot > 0 && Math.hypot(p.x - c.x, p.z - c.z) <= gaze.foot;
}

export function gazeSlow(gaze, target) {
  return gaze?.phase === 'open' && under(gaze, target) ? 1 - .3 * Math.min(1, gaze.strength * 1.15) : 1;
}

// Match the Spear's existing foeBody contract. A continuous ray against the
// wizard's capsule also works when looking almost straight down from a leap.
// The caster already clipped far to the first building, tree or terrain.
function wizardBody(target, live) {
  const ray = new Ray(), low = new Vector3(), high = new Vector3();
  const hit = { point: new Vector3(), dist: 0 };
  let generation = 0;
  const body = {
    tall: 1.85,
    ray(origin, dir, far = 160, margin = 0) {
      if (!live()) return null;
      const p = target.feet;
      low.set(p.x, p.y + .25, p.z);
      high.set(p.x, p.y + 1.65, p.z);
      ray.set(origin, dir);
      if (ray.distanceSqToSegment(low, high, hit.point) > (.5 + Math.max(.3, margin)) ** 2) return null;
      hit.dist = origin.distanceTo(hit.point);
      return hit.dist > 0 && hit.dist <= far ? hit : null;
    },
    // Smite draws its own reticle. No additional boss hit-part highlighting.
    mark() {},
    pin({ point }) {
      // Copy the offset per throw. Several planted spears can coexist.
      const offset = point.clone().sub(target.feet);
      offset.y = Math.min(1.75, Math.max(.15, offset.y));
      const r = Math.hypot(offset.x, offset.z);
      if (r > .25) { offset.x *= .25 / r; offset.z *= .25 / r; }
      const last = target.feet.clone(), id = generation;
      return {
        part: 'body',
        detached() {
          return id !== generation || !live() || target.feet.distanceToSquared(last) > 12 ** 2;
        },
        at(out) { return out.copy(last.copy(target.feet)).add(offset); },
        keep() {},
        way(out) { return out; },
        ray(origin, dir, far) { return body.ray(origin, dir, far)?.dist ?? null; },
      };
    },
    reset() { generation++; },
  };
  return body;
}

export function watchSky({ kit, from, target, live, deal, host }) {
  const { spells, smite, gaze } = kit;
  const body = wizardBody(target, live);
  spells.foeBody = body;
  const look = new Vector3();
  if (host) {
    smite.onImpact = ({ what, p, might, onHim }) => {
      if (!live()) return;
      const k = Math.max(0, Math.min(1, (might - .2) / .8));
      if (onHim) {
        // Guard against the thrower's direction while the lightning is
        // anchored in the victim. A lateral shove would move both impacts.
        if (what === 'plant') deal(14 + 12 * k, 0, from.feet, false, 'smite');
        else deal(23 + 31 * k, 1.5, from.feet, false, 'smite', 6);
      } else if (what === 'strike') {
        const f = target.feet, height = Math.max(0, p.y - f.y - 1.85, f.y - p.y);
        const d = Math.hypot(f.x - p.x, f.z - p.z, height);
        const wide = 3 + 6 * k;
        if (d > wide) return;
        const falloff = 1 - .65 * d / wide;
        deal((16 + 28 * k) * falloff, 5 * falloff, p, false, 'smite');
      }
    };
    gaze.onBeat = n => {
      if (!live() || !under(gaze, target)) return;
      const damage = 9 + Math.min(5, 2 * n);
      deal(damage, 0, from.feet, false, 'gaze', -4 - Math.min(n, 3));
    };
  }
  return {
    reset: body.reset,
    tick() {
      if (gaze.phase !== 'open') return;
      const pitch = from.pitch, yaw = from.yaw, h = Math.cos(pitch);
      gaze.aim(look.set(h * Math.sin(yaw), -Math.sin(pitch), h * Math.cos(yaw)));
    },
  };
}
