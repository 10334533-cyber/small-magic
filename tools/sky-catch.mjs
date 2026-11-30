// Sky Manipulation catching what is thrown: the rival awake, casting at them; space taken between them and held a
// while; what the strand holds (shots, Hollow Purples, the rival) as it is held, sent off and spent.
//   node tools/sky-catch.mjs
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
await p.goto('http://127.0.0.1:5550/?capture&nopad');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const hold = () => p.evaluate(() => { const s = window.lab.spells.sky; return { ...s.holding, grabbing: s.grabbing, flying: s.flying, rivalCast: window.lab.rival.casting ?? null }; });
try {
  await step(60);
  await p.evaluate(() => { const { lab } = window; lab.rival.dummy = false; const f = lab.rival.feet; lab.teleport(f.x - 22, f.z, f.x, f.z); lab.walker.pitch = -0.05; lab.spells.select(2); });
  await step(120);
  let most = { shots: 0, purples: 0, rival: false };
  for (let round = 0; round < 3; round++) {
    await p.evaluate(() => { const { lab } = window, f = lab.rival.feet; const me = lab.walker.feet; lab.walker.yaw = Math.atan2(f.x - me.x, f.z - me.z) + Math.PI; lab.spells.press(); });
    for (let i = 0; i < 24; i++) { await step(10); const h = await hold(); if (h.shots > most.shots) most = { ...most, shots: h.shots }; if (h.purples > most.purples) most = { ...most, purples: h.purples }; if (h.rival) most.rival = true; }
    console.log('round', round, 'held at most', JSON.stringify(most), 'now', JSON.stringify(await hold()));
    await p.evaluate(() => window.lab.spells.release());
    for (let i = 0; i < 8; i++) { await step(15); console.log('  sent off:', JSON.stringify(await hold())); }
    if (most.shots || most.purples) break;
  }
} finally { await b.close(); }
