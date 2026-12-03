// The sandbox's dash, measured (headless, the clock stepped by hand): one alone (how far, how long, how fast at most);
// the key struck again and again (how many are answered in two seconds, how far he gets, the greatest change of speed
// from one frame to the next); and a turn made between two (how sharply his way changes in a frame at most).
//   node tools/dash-check.mjs          (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&noruin&shot');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
const out = await p.evaluate(() => {
  const L = window.lab, w = L.walker;
  document.body.classList.remove('titled', 'blurred');
  const none = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, resetHold: 0, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false, view: false, duel: null, lock: false };
  let frame = 0, plan = () => ({});
  L.setInput(() => ({ ...none, look: { x: 0, y: 0 }, ...plan(frame), move: { x: 0, y: 0, ...(plan(frame).move ?? {}) } }));
  /** Runs `secs` of a plan; says how far he went, how fast at most, and the greatest change of speed and of way in a frame. */
  const run = (secs, fn) => {
    L.teleport(10, 40, 10, 20); plan = () => ({}); for (frame = 0; frame < 40; frame++) L.step(1 / 60, 1);
    plan = fn; const x0 = w.feet.x, z0 = w.feet.z; let px = x0, pz = z0, sp0 = 0, top = 0, jolt = 0, turn = 0, wx = 0, wz = 1, path = 0, air = 0;
    for (frame = 0; frame < Math.round(secs * 60); frame++) {
      L.step(1 / 60, 1);
      const dx = w.feet.x - px, dz = w.feet.z - pz, sp = Math.hypot(dx, dz) * 60;
      if (sp > 3 && sp0 > 3) { const c = (dx * wx + dz * wz) / (Math.hypot(dx, dz) * Math.hypot(wx, wz) || 1); turn = Math.max(turn, Math.acos(Math.max(-1, Math.min(1, c))) * 57.3); }
      if (frame > 0) jolt = Math.max(jolt, Math.abs(sp - sp0)); top = Math.max(top, sp); path += sp / 60; if (!w.grounded) air++;
      sp0 = sp; px = w.feet.x; pz = w.feet.z; if (sp > 0.5) { wx = dx; wz = dz; }
    }
    return { far: +Math.hypot(px - x0, pz - z0).toFixed(1), path: +path.toFixed(1), top: Math.round(top), jolt: Math.round(jolt), turn: Math.round(turn), air: +(air / 60).toFixed(2) };
  };
  return {
    'one, forward': run(1.2, (f) => ({ move: { y: 1 }, dash: f === 20 })),
    'struck every 0.1 s for 2 s, forward': run(2.6, (f) => ({ move: { y: 1 }, dash: f >= 20 && f < 140 && f % 6 === 0 })),
    'struck every 0.2 s for 2 s, forward': run(2.6, (f) => ({ move: { y: 1 }, dash: f >= 20 && f < 140 && f % 12 === 0 })),
    'two, the second to the side': run(1.2, (f) => ({ move: f < 32 ? { y: 1 } : { x: 1 }, dash: f === 20 || f === 32 })),
    'three, zigzag': run(1.6, (f) => ({ move: f < 32 ? { x: 1, y: 1 } : f < 44 ? { x: -1, y: 1 } : { x: 1, y: 1 }, dash: f === 20 || f === 32 || f === 44 })),
    'one, up (jump held)': run(1.6, (f) => ({ jumpHeld: f < 20, dash: f === 0 })),
  };
});
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(38), JSON.stringify(v));
console.log('far: m from where he began; path: m gone; top: m/s at most; jolt: greatest change of speed in a frame, m/s; turn: greatest change of way in a frame, degrees; air: s off the ground');
console.log('errors', errors);
await b.close();
