// Earth's pillars struck down on their way (parried): one sent at the dummy and left alone must reach it whole; one
// struck mid-way by a burst (as Red, a Cleave, a blow would) must come down there, and go no further.
//   node tools/earth-parry.mjs
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const pillars = () => p.evaluate(() => window.lab.earth.pillars.map((q) => ({ head: q.head.toArray().map(Math.round), segs: q.segs, done: q.done, broken: q.broken })));
// (a circle written on the ground a few metres before them, toward the dummy, as the rival writes its own, and let go)
const send = async () => {
  await p.evaluate(() => { const { lab } = window, f = lab.rival.feet; lab.teleport(f.x - 28, f.z, f.x, f.z); const x = f.x - 22, z = f.z; lab.earth.circleAt(new lab.THREE.Vector3(x, lab.world.ground(x, z), z)); });
  await step(4); await p.evaluate(() => window.lab.earth.loose());
};
try {
  await step(120);
  // left alone
  await send();
  for (let i = 0; i < 8; i++) { await step(10); const q = await pillars(); if (q.length && q[0].done) break; }
  console.log('alone:', JSON.stringify(await pillars()));
  await p.evaluate(() => window.lab.earth.clear()); await step(30);
  // struck mid-way
  await send();
  await step(28);
  const before = await pillars();
  await p.evaluate(() => { const q = window.lab.earth.pillars[0]; if (q?.mid) window.lab.ruin.blast(q.mid, 2.5, 6); });
  await step(4);
  console.log('struck at', JSON.stringify(before), '-> after', JSON.stringify(await pillars()));
  await step(40);
  console.log('later', JSON.stringify(await pillars()));
} finally { await b.close(); }
