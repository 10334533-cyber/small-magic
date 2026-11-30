// Broken space: Thin Ice Breaker struck a few metres before them, and stills of the cracks running and the glass
// thrown the way the break went (to shots/glass-*.jpg). Runs dist/ as served at http://127.0.0.1:5550/, headless,
// the clock stepped by hand.
//   node tools/glass-look.mjs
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
const shot = (name) => p.screenshot({ path: `shots/glass-${name}.jpg`, quality: 88 });
try {
  await step(120);
  await p.evaluate(() => { const { lab } = window; lab.spells.select(2); lab.walker.pitch = -0.05; window.__at = () => { const d = new lab.THREE.Vector3(); lab.camera.getWorldDirection(d); return lab.camera.position.clone().addScaledVector(d, 9); }; });
  await step(4);
  for (let i = 0; i < 70; i++) await p.evaluate(() => window.lab.spells.sky.charge(true, window.__at(), 1 / 60)) && await step(1);
  await shot('1-gathered');
  await p.evaluate(() => window.lab.spells.sky.charge(false, window.__at(), 1 / 60));
  for (const [n, tag] of [[3, '2-struck'], [8, '3-cracks'], [14, '4-thrown'], [30, '5-falling'], [30, '6-quake'], [40, '7-aftershocks'], [60, '8-late']]) { await step(n); await shot(tag); }
} finally { await b.close(); }
