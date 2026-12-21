// Performance has a different scene graph. Remember the decision before any
// world modules run, without changing the player's global Quality preference.
const DAY = 86400000;
const scenes = ['bellwater', 'meadow', 'hyperion', 'erebus'];
const key = scene => `small-magic.auto-performance.v1.${scene}`;

export function remembersPerformance(scene, now = Date.now()) {
  if (!scene) return false;
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      const until = Number(globalThis[store].getItem(key(scene)));
      if (until > now && until <= now + 7 * DAY) return true;
    } catch { /* Storage can be blocked in an embedded game. */ }
  }
  return false;
}

export function rememberPerformance(scene, source, now = Date.now()) {
  if (!scene) return false;
  // A cold launch is weaker evidence than sustained gameplay. Don't renew
  // these timers on a cache hit. Auto should eventually try this scene again.
  const until = String(now + (source === 'play' ? 7 : 1) * DAY);
  for (const store of ['localStorage', 'sessionStorage']) {
    try {
      globalThis[store].setItem(key(scene), until);
      if (globalThis[store].getItem(key(scene)) === until) return true;
    } catch { /* Try the tab if persistent storage is unavailable. */ }
  }
  return false;
}

export function forgetPerformance(scene) {
  for (const id of scene ? [scene] : scenes) {
    for (const store of ['localStorage', 'sessionStorage']) {
      try { globalThis[store].removeItem(key(id)); } catch { /* unavailable */ }
    }
  }
}

const frameLimit = 1000 / 40;

// A readback can stall even when drawing is fast. Check actual throughput
// twice, with a gap. Only used while the world is still under its cover.
export async function slowStartup(eligible, measure, pause) {
  if (!eligible() || !((await measure()) > frameLimit) || !eligible()) return false;
  await pause();
  return eligible() && (await measure()) > frameLimit && eligible();
}

// Four consecutive two-second windows under 40 FPS on Low. Bound the
// effect of a single expensive frame and drop interrupted windows entirely.
export function watchLow() {
  let elapsed = 0, frames = 0, slow = 0;
  function reset() { elapsed = frames = slow = 0; }
  function sample(ms) {
    if (!(ms > 0 && ms <= 500)) { reset(); return false; }
    elapsed += Math.min(ms, 80);
    frames++;
    if (elapsed < 2000) return false;
    slow = elapsed / frames > frameLimit ? slow + 1 : 0;
    frames = elapsed = 0;
    return slow >= 4;
  }
  return { reset, sample };
}
