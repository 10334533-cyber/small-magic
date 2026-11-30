// Uro's domain, Cloth of the Sky (cloth.js): raised (the Domain held, and 3), looked at from within; a way drawn
// through the rival (carried along it and thrown); the space looked at folded (the rival brought before her); the
// rival's fire taken and kept turning about her, then thrown back. Prints what it does, stills to shots/cloth-*.jpg.
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/cloth-look.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const shot = (name) => p.screenshot({ path: `shots/cloth-${name}.jpg`, quality: 85 });
const st = () => p.evaluate(() => { const { lab } = window, c = lab.spells.cloth, d = lab.spells.domain, f = lab.rival.feet; return { phase: d.phase, kind: d.kind, on: +c.on.toFixed(2), live: c.live, kept: c.kept, ways: c.ways, carrying: c.carrying, rival: f.toArray().map((v) => +v.toFixed(1)), me: lab.walker.feet.toArray().map((v) => +v.toFixed(1)) }; });
try {
  await step(60);
  // before the rival, twelve metres off
  await p.evaluate(() => { const { lab } = window, f = lab.rival.feet; lab.teleport(f.x, f.z - 12, f.x, f.z); lab.walker.pitch = 0.05; lab.spells.select(3); });
  await step(20);
  await p.evaluate(() => window.lab.spells.press()); await step(20); console.log('held', JSON.stringify(await st()));
  await p.evaluate(() => window.lab.spells.select(2)); await step(2); console.log('chosen', JSON.stringify(await st()));
  await p.evaluate(() => window.lab.spells.release());
  await step(30); await shot('1-rise');
  await step(60); console.log('live', JSON.stringify(await st())); await shot('2-live');
  // looked up and about: its wall
  await p.evaluate(() => { const w = window.lab.walker; w.pitch = -0.35; w.yaw += 1.2; }); await step(2); await shot('3-wall');
  await p.evaluate(() => { const w = window.lab.walker; w.pitch = 0.1; w.yaw -= 1.2; }); await step(2);
  // a way drawn across, from the left of the rival through it to the right and beyond
  const face = () => p.evaluate(() => { const { lab } = window, r = lab.rival.feet, f = lab.walker.feet, d = Math.hypot(r.x - f.x, r.z - f.z); lab.walker.yaw = Math.atan2(r.x - f.x, r.z - f.z); lab.walker.pitch = Math.atan2(f.y + 1.7 - (r.y + 1.1), d); });
  await face(); await p.evaluate(() => { const w = window.lab.walker; w.yaw += 0.4; window.lab.spells.press(); }); await step(2);
  for (let i = 0; i < 30; i++) { await face(); await p.evaluate((i) => { window.lab.walker.yaw += 0.4 - (i + 1) * 0.027; }, i); await step(1); }
  console.log('drawing w', await p.evaluate(() => Array.from(window.lab.spells.cloth.pathW).map((x) => +x.toFixed(2)).join(','))); await shot('4-drawing');
  await p.evaluate(() => window.lab.spells.release()); await step(2); console.log('drawn', JSON.stringify(await st())); await shot('5-way');
  for (let i = 0; i < 8; i++) { await step(6); console.log('  carried', JSON.stringify(await st())); if (i === 1) await shot('6-carried'); }
  await step(60);
  // the space looked at folded: the rival brought before her
  await face(); await step(2);
  console.log('before fold', JSON.stringify(await st()));
  await p.keyboard.down('f'); await step(2); await p.keyboard.up('f'); await step(4); console.log('folded', JSON.stringify(await st())); await shot('7-folded');
  await step(30);
  // it wakes and fights: its fire, at her, taken and kept
  await p.evaluate(() => { window.lab.rival.dummy = false; }); await step(30);
  await p.evaluate(() => { const r = window.lab.rival; r.castNow('fire'); }); await step(40);
  await p.evaluate(() => { const r = window.lab.rival; r.castNow('fire'); }); await step(40);
  console.log('fire', JSON.stringify(await st()), 'bolts', await p.evaluate(() => window.lab.rival.bolts.length)); await shot('8-kept');
  await p.keyboard.down('f'); await step(2); await p.keyboard.up('f'); await step(10); console.log('thrown', JSON.stringify(await st()), 'ours', await p.evaluate(() => window.lab.spells.bolts.length)); await shot('9-thrown');
  await step(600); console.log('end', JSON.stringify(await st())); await shot('10-end');
} finally { await b.close(); }
