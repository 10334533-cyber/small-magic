// Stills of Blue (to shots/blue-*.png): held, the bead where it is aimed and the meadow going up to it; let go, the
// ball falling, and where it lands. Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/blue-look.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep' + (process.env.Q ?? ''));
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const shot = (name) => p.screenshot({ path: `shots/blue-${name}.jpg`, quality: 85 });
const state = () => p.evaluate(() => { const m = window.lab.blueMoon; return m ? { phase: m.phase, R: +m.radius.toFixed(2), counts: m.counts } : null; });
try {
  await step(120);
  await p.evaluate(() => { window.lab.spells.select(5); window.lab.walker.pitch = 0.05; });
  await step(5);
  await p.evaluate(() => window.lab.spells.press());
  for (const [n, tag] of [[60, 'rise'], [180, 'gather'], [300, 'grown']]) { await step(n); await shot(tag); console.log(tag, JSON.stringify(await state())); }
  await p.evaluate(() => window.lab.spells.release());
  for (const [n, tag] of [[40, 'hush'], [60, 'fall'], [40, 'land'], [120, 'after']]) { await step(n); await shot(tag); console.log(tag, JSON.stringify(await state())); }
} finally { await b.close(); }
