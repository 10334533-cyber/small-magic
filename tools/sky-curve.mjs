// Sky Manipulation drawn out by turning, then let go: the strand sent off should be one smooth curve, and where it
// was taken should stay as it was while held (cracked, the cracks running on). Stills to shots/curve-*.jpg.
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/sky-curve.mjs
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
const shot = (name) => p.screenshot({ path: `shots/curve-${name}.jpg`, quality: 85 });
const st = () => p.evaluate(() => { const s = window.lab.spells.sky; return { t: +s.tension.toFixed(2), fly: s.flying, amt: +s.crackAmt.toFixed(2), grow: +s.crackGrow.toFixed(2), by: s.struckBy }; });
try {
  await step(120);
  await p.evaluate(() => { const { lab } = window; lab.teleport(24, -20, 24, 10); lab.walker.pitch = -0.5; lab.spells.select(2); });
  await step(20);
  await p.evaluate(() => window.lab.spells.press()); await step(5);
  for (let i = 0; i < 60; i++) { await p.evaluate(() => { window.lab.walker.yaw -= 0.034; }); await step(1); }
  console.log('held', JSON.stringify(await st())); await shot('1-held');
  await p.evaluate(() => window.lab.spells.release());
  for (const n of [8, 20, 30, 40]) { await step(n === 8 ? 8 : 12); console.log(n, JSON.stringify(await st())); await shot(`2-sent-${n}`); }
} finally { await b.close(); }
