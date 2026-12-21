import { SANDBOX } from './layout.js';
import { mobileDevice, touchBoss, mobileAuto, savedSettings } from '../mobile-device.js';

// One decision for the frame budget, all material variants and grass.
// A desktop boss fight keeps its original renderer and quality selection.
const q = new URLSearchParams(globalThis.location?.search);
export const performanceDetail = (SANDBOX || touchBoss) && (q.get('q') === 'performance' ||
  (mobileDevice && mobileAuto(q, savedSettings().quality)));
