// Impact frames for a blow that lands: the page's ink (black on white, then turned about), with rays from where it
// landed, for a few hundredths of a second. A greater blow already being drawn is not cut short by a lesser one.
import * as THREE from 'three';

export function createImpact() {
  let ink = 0, left = 0, flip = 0, asked = 0, sure = false, certain = false;
  const struck = new THREE.Vector3(), way = new THREE.Vector3(); let hasWay = false, wide = null;
  return {
    /** A blow lands at p: so long (s), turned about after `f` of it. `dir`: the way it went, if whoever struck knows (its lines are drawn that way). */
    hit(p, long = 0.07, f = 0.5, always = false, dir = null, broad = null) { if (left > 0 && long <= left) return; wide = broad; hasWay = Boolean(dir); if (dir) way.copy(dir).normalize(); struck.copy(p); left = long; asked = long; sure = Boolean(always); flip = long * (1 - f); ink = 1; },
    /** Whether the blow now being drawn is one that is always drawn (one of the four's, the rival's), not one drawn now and again. */
    get sure() { return sure; },
    /** For tools and films: every blow is drawn, whatever the chances are (main.js `inkFrames`). */
    get certain() { return certain; }, set certain(v) { certain = Boolean(v); },
    /** How long the blow now being drawn was asked to be drawn for (s): how great it is. */
    get long() { return asked; },
    get ink() { return ink; }, get struck() { return struck; }, get dir() { return hasWay ? way : null; },
    /** How much ground the blow took in, 0 (a point, a line) to 1 (all about), if whoever struck said: its lines open out by it. */
    get wide() { return wide; },
    update(realDt) { if (left > 0) { left -= realDt; ink = left > flip ? 1 : left > 0 ? -1 : 0; } else ink = 0; },
  };
}
