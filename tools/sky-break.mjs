// Sky Manipulation drawn until it breaks: space taken over the village, the look turned away until the strand is too
// tight and breaks; what was torn down, before and after, and a still of the path it broke along (shots/sky-break-*.jpg).
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/sky-break.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const torn = () => p.evaluate(() => { const r = window.lab.ruin; return { broken: r.broken, fallen: r.fallen, treesDown: r.treesDown }; });
try {
  await step(120);
  // before the village, the look on its houses; then turned away and walked off until it breaks
  await p.evaluate(() => { const { lab } = window; lab.teleport(-6, 40, -2, 12); lab.walker.pitch = 0.05; lab.spells.select(2); });
  await step(20);
  const before = await torn();
  await p.evaluate(() => window.lab.spells.press()); await step(10);
  let broke = false;
  for (let i = 0; i < 260 && !broke; i++) { await p.evaluate((i) => { const w = window.lab.walker; if (i < 50) w.yaw += 0.03; else { const d = Math.atan2(-Math.sin(w.yaw), -Math.cos(w.yaw)); w.feet.x += Math.sin(w.yaw) * 0.25; w.feet.z += Math.cos(w.yaw) * 0.25; } }, i); await step(1); broke = await p.evaluate(() => !window.lab.spells.sky.grabbing); if (i === 30) await p.screenshot({ path: 'shots/sky-break-1-drawn.jpg', quality: 85 }); }
  console.log('broke:', broke);
  await step(6); await p.screenshot({ path: 'shots/sky-break-2-broken.jpg', quality: 85 });
  await step(16); await p.evaluate(() => { const w = window.lab.walker; w.yaw += Math.PI; }); await step(1); await p.screenshot({ path: 'shots/sky-break-2b-cracks.jpg', quality: 85 });
  await p.evaluate(() => window.lab.spells.release()); await step(90);
  await p.evaluate(() => { window.lab.walker.yaw -= 1.2; }); await step(2); await p.screenshot({ path: 'shots/sky-break-3-after.jpg', quality: 85 });
  console.log('torn before', JSON.stringify(before), 'after', JSON.stringify(await torn()));
} finally { await b.close(); }
