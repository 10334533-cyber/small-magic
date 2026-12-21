// Resolution and cosmetic FX only. Frame times never affect simulation or input.
// Both a pixel ceiling and a density ceiling matter on narrow phone viewports.
const mobileBudget = {
  pixels: [576 * 320, 720 * 400, 960 * 540, 1152 * 648],
  density: [.8, 1, 1.25, 1.55],
};
// Start at up to 720p on a PC. Step down even in a small laptop window.
// The HUD stays at browser resolution when the 3D drawing buffer scales.
const desktopBudget = {
  pixels: [960 * 540, 1120 * 630, 1280 * 720, 1600 * 900],
  density: [.75, .875, 1, 1.25],
};

export function createFrameBudget({ boss = false, favorMotion = boss, desktop = false } = {}) {
  const { pixels, density } = desktop ? desktopBudget : mobileBudget;
  let fastDisplay = false, fastFight = false;
  let level = 2, warm = 2200, elapsed = 0, count = 0, slow = 0, misses = 0, good = 0;
  let recover = 0, trial = 0;
  function settle(ms) {
    warm = ms;
    elapsed = count = slow = misses = good = 0;
  }
  function shift(step, delay) {
    level += step;
    // If an upgrade fails within three windows, wait a minute to retry.
    // A PC that can just hold 60 at one tier would otherwise keep bouncing.
    if (step < 0) recover = trial ? 60000 : 15000;
    trial = desktop && step > 0 ? 3 : 0;
    settle(delay);
    return true;
  }
  function desktopWindow(avg, fraction) {
    // Try one reduction at 30 FPS. If the rate still looks capped and we've
    // never seen faster play, save the last step for actual stalls.
    if (avg < 30) fastDisplay = true;
    const capped = level === 1 && !fastDisplay && avg <= 35 && fraction < .05;
    // Two windows below ~54 FPS, or one below ~37. Give the last step a
    // little more latitude to preserve distant detail near the target.
    const late = !capped && avg > (level === 1 ? 19.5 : 18.5);
    misses = late ? misses + 1 : 0;
    if (level > 0 && late && (avg > 27 || misses >= 2)) return shift(-1, 700);
    if (trial) trial--;

    // Require steady near-60 play before spending more pixels. The boss
    // entrance is particularly cheap compared with the first attacks.
    good = avg < 17.3 && fraction < .05 ? good + 1 : 0;
    const promoteAfter = level === 2 ? (boss ? 24 : 12) : 8;
    if (level < 3 && !recover && good >= promoteAfter) return shift(1, 900);
    return false;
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
      if (desktop) return desktopWindow(avg, fraction);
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
        return shift(-1, severe ? 550 : 1400);
      } else if (level < 3 && !recover && good >= promoteAfter) {
        return shift(1, favorMotion && level === 2 ? 500 : 1900);
      } else return false;
    },
  };
}
