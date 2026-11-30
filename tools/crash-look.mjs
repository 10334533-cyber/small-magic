// Stills of a crash (to shots/crash-*.jpg): the stand's great blow (8, then 2) sent at the dummy, and the moment the
// dummy, thrown 30 m, strikes the ground or what is in its way: the frame it strikes, and a few after (the negative,
// the bent air going out, the burst). Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/crash-look.mjs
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
const shot = (name) => p.screenshot({ path: `shots/crash-${name}.jpg`, quality: 85 });
try {
  await step(120);
  await p.keyboard.press('Digit8');
  await p.evaluate(() => { const u = window.lab.guardian.update.bind(window.lab.guardian); window.lab.guardian.update = (dt, o) => u(dt, { ...o, down: Boolean(window.__down) }); });
  await p.evaluate(() => { const { lab } = window, d = lab.rival.feet; lab.teleport(d.x - 7.5, d.z, d.x, d.z); });
  await step(30);
  await p.keyboard.press('Digit2');
  // the mark out on the dummy, and a press and let go there: straight to it
  await p.evaluate(() => { window.__down = true; }); await step(2); await p.evaluate(() => { window.__down = false; }); await step(2);
  await p.evaluate(() => { window.__down = true; }); await step(2); await p.evaluate(() => { window.__down = false; });
  let n = 0;
  for (; n < 400; n++) { await step(1); if (await p.evaluate(() => window.lab.guardian.crashes > 0 && window.lab.guardian.blows > 0)) break; }
  console.log('crashed after', n, 'frames; at', await p.evaluate(() => window.lab.guardian.shockAt.toArray().map((v) => +v.toFixed(1))));
  // the eye turned to where it struck, from where they stand
  await p.evaluate(() => { const { lab } = window, a = lab.guardian.shockAt, f = lab.walker.feet; lab.view([f.x, f.y + 2.2, f.z], [a.x, a.y, a.z]); });
  await step(1); await shot('1');
  await step(2); await shot('2');
  await step(4); await shot('3');
  await step(10); await shot('4');
} finally { await b.close(); }
