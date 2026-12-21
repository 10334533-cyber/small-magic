// Resolution and cosmetic FX only. Frame times never affect simulation or input.
// Both a pixel ceiling and a density ceiling matter on narrow phone viewports.
const pixels = [576 * 320, 720 * 400, 960 * 540, 1152 * 648];
const density = [.8, 1, 1.25, 1.55];

export function createFrameBudget({ boss = false, favorMotion = boss } = {}) {
  let fastDisplay = false, fastFight = false;
  let level = 2, warm = 2200, elapsed = 0, count = 0, slow = 0, misses = 0, good = 0;
  let recover = 0;
  function settle(ms) {
    warm = ms;
    elapsed = count = slow = misses = good = 0;
  }
  return {
    get level() { return level; },
    ratio(w, h, dpr) {
      const area = Math.max(1, w * h);
      return Math.min(dpr, density[level], Math.sqrt(pixels[level] / area));
    },
    sample(ms, active) {
      if (!active || ms > 500 || !Number.isFinite(ms) || ms <= 0) {
        settle(1500);
        return false;
      }
      if (warm > 0) { warm -= ms; return false; }
      recover = Math.max(0, recover - ms);
      // A single shader compile or browser pause shouldn't cost a resolution tier.
      elapsed += Math.min(ms, 80);
      count++;
      if (ms > 36) slow++;
      if (elapsed < 1200) return false;
      const avg = elapsed / count;
      const fraction = slow / count;
      elapsed = count = slow = 0;
      // Cut quickly through a sustained sub-22 FPS stall.
      // On touch, give movement some headroom once a full sample window
      // proves the display can sustain over 40 FPS. A browser capped at
      // 30 FPS gains nothing from lowering resolution to chase that rate.
      if (favorMotion && avg < 24) fastDisplay = true;
      // The arrival sequence is much cheaper than dodging a volley. Keep
      // room for the next attack on displays that actually reached 50 FPS.
      if (boss && avg < 20) fastFight = true;
      const pressure = fastDisplay && ((level === 2 && avg > (fastFight ? 22 : 26)) ||
        (level === 1 && avg > 32) || (fastFight && level === 3 && avg > 20));
      const severe = avg > 45 && fraction > .65;
      // Phone GPUs can briefly sustain 60 FPS at spawn before heating up.
      // Give the first walk time to settle before allocating 44% more pixels.
      const promoteAfter = favorMotion && level === 2 ? (boss ? 36 : 18) : 7;
      const late = pressure || (avg > 36 && fraction > .25) || (level === 3 && avg > 24);
      misses = late ? misses + 1 : 0;
      const promoteBelow = level === 2 ? 18 : fastFight && level === 1 ? 19 : 23;
      good = avg < promoteBelow && fraction < .05 ? good + 1 : 0;
      if (level > 0 && (severe || misses >= 2 || (favorMotion && level === 3 && avg > 30))) {
        level--;
        recover = 15000;
        settle(severe ? 550 : 1400);
      } else if (level < 3 && !recover && good >= promoteAfter) {
        level++;
        settle(favorMotion && level === 3 ? 500 : 1900);
      } else return false;
      return true;
    },
  };
}
