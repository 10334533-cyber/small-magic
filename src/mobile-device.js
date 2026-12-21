// Decide once per page, independently of which controller is being used.
// A touchscreen, a small window or a coarse pointer alone is not a phone.
export function isMobileDevice(nav, coarse) {
  if (!nav) return false;
  const ua = nav.userAgent || '';
  const points = nav.maxTouchPoints || 0;
  if (nav.userAgentData?.mobile === true || /iPhone|iPod|iPad/i.test(ua)) return true;
  // iPadOS may request the desktop site, including with a trackpad attached.
  if ((nav.platform === 'MacIntel' || /Macintosh/.test(ua)) && points > 1) return true;
  return /Android/i.test(ua) && (points > 0 || coarse);
}

const query = new URLSearchParams(globalThis.location?.search);
export const mobileDevice = !query.has('capture') && !query.has('patch-test') &&
  query.get('touch') !== '0' &&
  isMobileDevice(globalThis.navigator, globalThis.matchMedia?.('(pointer: coarse)').matches);

// Only the two single-player boss routes share the phone controls. Keep the
// Sandbox map, duel, webcam and capture routes independent of this decision.
export function singleBossRoute(q) {
  return q.has('sandbox') && ['', 'sun', 'night'].includes(q.get('boss')) &&
    !['versus', 'hands', 'arena', 'royale', 'drill', 'capture', 'patch-test', 'nowizard', 'moves'].some(k => q.has(k));
}
export function touchBossRoute(q, mobile) {
  return singleBossRoute(q) && q.get('touch') !== '0' && (mobile || q.has('touch'));
}
export const touchBoss = touchBossRoute(query, mobileDevice);

// Read the same preference before terrain, grass and shaders are constructed.
// An explicit quality choice (including a controller player's) takes precedence.
export function mobileAuto(q, saved) {
  if (q.has('q') || q.has('qv') || q.has('quality')) return false;
  return !['low', 'medium', 'high', 'lowest', 'lowest-small'].includes(saved);
}

export function savedSettings() {
  try { return JSON.parse(localStorage.getItem('small-magic.settings')) ?? {}; }
  catch { return {}; }
}
