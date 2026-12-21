import { SANDBOX, VALE } from './layout.js';
import { CHOICES, GRADES } from '../quality.js';
import { remembersPerformance } from '../auto-performance.js';
import { mobileDevice, singleBossRoute, touchBoss, mobileAuto, savedSettings } from '../mobile-device.js';

// One decision for the frame budget, all material variants and grass.
// Read the desktop preference before constructing the world. Touch controls
// are independent of the rendering preset, including on touchscreen laptops.
const q = new URLSearchParams(globalThis.location?.search);
const saved = savedSettings().quality;
const boss = singleBossRoute(q);
const desktopScene = !mobileDevice && (!q.has('touch') || q.get('touch') === '0') &&
  !['capture', 'patch-test', 'nowizard', 'moves'].some(k => q.has(k)) && (SANDBOX || boss);
// Bellwater's legacy ?quality= setting takes priority over ?q=. An empty
// parameter isn't a preset and mustn't hide the player's saved preference.
const alias = VALE && CHOICES.includes(q.get('quality'));
const explicit = !alias && q.get('q') === 'performance';
export const desktopPreference = desktopScene && !alias && !explicit && !GRADES.includes(q.get('q')) && !q.has('qv');
export const autoScene = !desktopPreference ? null : SANDBOX ? (VALE ? 'bellwater' : 'meadow') :
  q.get('boss') === 'night' ? 'erebus' : 'hyperion';
export const autoPerformance = (!saved || saved === 'auto') && remembersPerformance(autoScene);
export const desktopPerformance = autoPerformance || (desktopScene && explicit) || (desktopPreference && saved === 'performance');
export const performanceDetail = desktopPerformance || (SANDBOX || touchBoss) &&
  (explicit || (mobileDevice && mobileAuto(q, saved)));
export const performanceBoss = performanceDetail && (touchBoss || boss);
export const performanceMeadow = performanceBoss || (desktopPerformance && SANDBOX && !VALE);
