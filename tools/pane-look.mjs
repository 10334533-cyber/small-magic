// Sky Manipulation's cracked pane: grabbed and drawn tight (the cracks running out over the pane, unevenly, the
// pieces coming loose and shining in turn), the eye turned after (the pane stays as it was taken), broken (glass all
// over it, floating down slowly), then Thin Ice Breaker gathered and struck. Stills to shots/pane-*.jpg.
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/pane-look.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const shot = (name) => p.screenshot({ path: `shots/pane-${name}.jpg`, quality: 85 });
const st = () => p.evaluate(() => { const s = window.lab.spells.sky; return { t: +s.tension.toFixed(2), grow: +s.crackGrow.toFixed(2), r: +s.crackR.toFixed(1), amt: +s.crackAmt.toFixed(2), glass: s.glassCount, charging: s.charging }; });
try {
  await step(120);
  await p.evaluate(() => { const { lab } = window; lab.teleport(-6, 40, -2, 12); lab.walker.pitch = -0.15; lab.spells.select(2); });
  await step(20);
  await p.evaluate(() => window.lab.spells.press()); await step(10);
  // turned away, slowly: drawn tighter and tighter
  for (let i = 0; i < 70; i++) {
    await p.evaluate(() => { window.lab.walker.yaw += 0.018; }); await step(1);
    if (i === 25) { console.log('drawn a', JSON.stringify(await st())); await shot('1-drawn'); }
    if (i === 50) { console.log('drawn b', JSON.stringify(await st())); await shot('2-tighter'); }
  }
  await step(20); console.log('drawn c', JSON.stringify(await st())); await shot('3-tight');
  // the eye turned back a little and up: the pane is where it was, turned as it was
  await p.evaluate(() => { const w = window.lab.walker; w.yaw -= 0.5; w.pitch -= 0.25; }); await step(2); await shot('4-turned');
  await p.evaluate(() => { const w = window.lab.walker; w.yaw += 0.5; w.pitch += 0.25; });
  // on until it breaks
  let broke = false;
  for (let i = 0; i < 300 && !broke; i++) { await p.evaluate(() => { const w = window.lab.walker; w.yaw += 0.012; w.feet.x += Math.sin(w.yaw) * 0.25; w.feet.z += Math.cos(w.yaw) * 0.25; }); await step(1); broke = await p.evaluate(() => !window.lab.spells.sky.grabbing); }
  console.log('broke', broke, JSON.stringify(await st()));
  await step(4); await shot('5-broken');
  await p.evaluate(() => { window.lab.walker.yaw -= 1.4; }); await step(30); await shot('6-glass-0.5s');
  await step(60); console.log('glass', JSON.stringify(await st())); await shot('7-glass-1.5s');
  await step(120); await shot('8-glass-3.5s');
  await p.evaluate(() => window.lab.spells.release()); await step(200);
  // Thin Ice Breaker, at the hill
  await p.keyboard.down('f'); await step(50); console.log('ice', JSON.stringify(await st())); await shot('9-ice-gather');
  await step(50); await shot('10-ice-full');
  await p.keyboard.up('f'); await step(3); await shot('11-ice-struck'); await step(30); console.log('ice struck', JSON.stringify(await st())); await shot('11b-ice-0.5s');
  await step(40); await shot('12-ice-after');
  await step(120); await shot('13-ice-glass');
} finally { await b.close(); }
