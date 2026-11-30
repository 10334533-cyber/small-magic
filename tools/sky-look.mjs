// Sky Manipulation, driven by hand: the dummy grabbed, the strand let go, and where it goes: it has no end to its range,
// carries the one it holds, and breaks on the first thing it strikes. Prints the strand's tip and the dummy as it goes,
// and stills to shots/sky-*.jpg. Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/sky-look.mjs [aim: rival|sky]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const aim = process.argv[2] ?? 'rival';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const shot = (name) => p.screenshot({ path: `shots/sky-${aim}-${name}.jpg`, quality: 85 });
const state = () => p.evaluate(() => { const { lab } = window, s = lab.spells.sky ?? lab.sky, f = lab.rival.feet; const tip = s?.flightPath?.[s.flightPath.length - 1]; return { flying: s?.flying, by: s?.struckBy, tip: tip ? tip.toArray().map((v) => Math.round(v)) : null, dummy: f.toArray().map((v) => +v.toFixed(1)) }; });
try {
  await step(120);
  await p.evaluate((aim) => { const { lab } = window, f = lab.rival.feet; lab.teleport(f.x, f.z - 8, f.x, f.z); lab.spells.select(2); if (aim === 'sky') lab.walker.pitch = -0.6; if (aim === 'level') lab.walker.pitch = -0.05; if (aim === 'ground') lab.walker.pitch = 0.18; }, aim);
  await step(10);
  const was = (await state()).dummy;
  await p.evaluate(() => window.lab.spells.press()); await step(40); await shot('held');
  await p.evaluate(() => window.lab.spells.release());
  for (let i = 0; i < 40; i++) { await step(15); const s = await state(); console.log(i * 15, JSON.stringify(s)); if (i === 2) await shot('flying'); if (i === 8) await shot('flying2'); if (!s.flying) { await step(14); await shot('end'); break; } }
  await step(60); await shot('after');
  const now = (await state()).dummy;
  console.log('dummy carried', +Math.hypot(now[0] - was[0], now[2] - was[2]).toFixed(1), 'm');
} finally { await b.close(); }
