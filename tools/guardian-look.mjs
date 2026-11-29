// Stills of the guardian (to shots/guardian-*.jpg): at rest beside them from before it, from the side and close; the
// great blow as it lands; the rush; and the casting of time (the world in its negative, its hand to the sky, then the
// dial behind it, still, the world gone grey).
// Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/guardian-look.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text()) || /Guardian/.test(m.text())) console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const shot = (name) => p.screenshot({ path: `shots/guardian-${name}.jpg`, quality: 88 });
// a fixed eye about the guardian: so far before it (back < 0: behind), so far to its right, so far up
const at = (back, side, up, tUp = 1.6) => p.evaluate(([back, side, up, tUp]) => {
  const { lab } = window, f = window.__fwd, r = new lab.THREE.Vector3(-f.z, 0, f.x), c = lab.guardian.at.clone();
  const eye = c.clone().addScaledVector(f, back).addScaledVector(r, side); eye.y += up;
  lab.view([eye.x, eye.y, eye.z], [c.x, c.y + tUp, c.z]);
}, [back, side, up, tUp]);
const alt = (v) => p.evaluate((v) => { window.__alt = v; }, v);
try {
  await step(60);
  // the spell of time in hand; its look held still, so that a fixed eye can see it
  await p.evaluate(() => {
    const { lab } = window;
    lab.spells.select(7);
    const fwd = new lab.THREE.Vector3(); lab.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); window.__fwd = fwd;
    const u = lab.guardian.update.bind(lab.guardian);
    lab.guardian.update = (dt, o) => u(dt, { ...o, look: fwd, alt: Boolean(window.__alt) });
  });
  await step(90);
  await at(4.2, 0, 1.9); await step(1); await shot('front');
  await at(2.6, 2.6, 1.6); await step(1); await shot('quarter');
  await at(-3.6, 1.2, 2.2); await step(1); await shot('back');
  await at(1.6, 0, 2.6, 2.4); await step(1); await shot('head');
  // the great blow: a tap, then the moment it lands
  await at(0.8, 4.5, 1.5, 1.5);
  await alt(true); await step(3); await alt(false); await step(9); await shot('punch-wind');
  await step(4); await shot('punch-land');
  await step(40);
  // the rush
  await alt(true); await step(40); await shot('rush'); await at(4.5, 1.5, 1.7); await step(3); await shot('rush-front'); await alt(false); await step(60);
  // the casting of time: its hand to the sky, and then the dial behind it, its hands still
  await at(4.6, 1.2, 1.6, 1.9);
  await p.evaluate(() => window.lab.spells.press()); await step(2); await p.evaluate(() => window.lab.spells.release());
  await step(10); await shot('stop-negative');
  await step(6); await shot('stop-raise');
  await step(30); await shot('stop-whirl');
  await step(80); await shot('stop-still');
  console.log(await p.evaluate(() => ({ phase: window.lab.time.phase, doing: window.lab.guardian.doing })));
} finally { await b.close(); }
