// The rival's Sky Manipulation, made to cast at them: taken and thrown (skythrow), Thin Ice Breaker (ice), and what
// they throw at it caught and sent back (skycatch). Where they are as it goes, and stills to shots/rival-sky-*.jpg.
//   node tools/rival-sky.mjs [skythrow|ice|skycatch]
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const what = process.argv[2] ?? 'skythrow';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
await p.goto('http://127.0.0.1:5550/?capture&nopad');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const me = () => p.evaluate(() => { const { lab } = window, s = lab.rival.sky; return { me: lab.walker.feet.toArray().map((v) => +v.toFixed(1)), rv: lab.rival.feet.toArray().map((v) => +v.toFixed(1)), grab: s.grabbing, fly: s.flying, hold: s.holding, by: s.struckBy, quake: +s.quakeT.toFixed(2), cast: lab.rival.casting ?? null }; });
try {
  await step(60);
  await p.evaluate(() => { const { lab } = window; lab.rival.dummy = false; });
  await step(30);
  // them put eleven metres from the rival, facing it
  await p.evaluate(() => { const { lab } = window, r = lab.rival.feet; lab.teleport(r.x - 11, r.z + 2, r.x, r.z); });
  await step(10);
  if (what === 'skycatch') {
    // Hollow Purple thrown at it, a few times, until it takes one in the sky
    for (let t = 0; t < 4; t++) {
      await p.evaluate(() => { const { lab } = window, r = lab.rival.feet, f = lab.walker.feet; lab.walker.yaw = Math.atan2(r.x - f.x, r.z - f.z) + Math.PI; lab.walker.pitch = 0.02; lab.spells.select(9); lab.spells.press(); });
      await step(90); await p.evaluate(() => window.lab.spells.release());
      let caught = false;
      for (let i = 0; i < 30 && !caught; i++) { await step(4); caught = await p.evaluate(() => window.lab.rival.casting === 'skycatch'); }
      console.log('try', t, 'caught in the sky:', caught, JSON.stringify(await me()));
      if (caught) break;
      await step(400);
    }
  } else await p.evaluate((k) => window.lab.rival.castNow(k), what);
  const was = (await me()).me;
  for (let i = 0; i < 16; i++) { await step(10); const s = await me(); console.log(i * 10, JSON.stringify(s)); if (i === 4) await p.screenshot({ path: `shots/rival-sky-${what}-1.jpg`, quality: 85 }); if (i === 9) await p.screenshot({ path: `shots/rival-sky-${what}-2.jpg`, quality: 85 }); }
  const now = (await me()).me;
  console.log(what, 'they were moved', +Math.hypot(now[0] - was[0], now[2] - was[2]).toFixed(1), 'm');
} finally { await b.close(); }
