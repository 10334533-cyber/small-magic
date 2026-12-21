import { SANDBOX } from './layout.js';
import { mobileDevice, mobileAuto, savedSettings } from '../mobile-device.js';

// One decision for the frame budget, all material variants and grass.
// Only Sandbox supports this preset, including when forced for local tests.
const q = new URLSearchParams(globalThis.location?.search);
export const performanceDetail = SANDBOX && (q.get('q') === 'performance' ||
  (mobileDevice && mobileAuto(q, savedSettings().quality)));
