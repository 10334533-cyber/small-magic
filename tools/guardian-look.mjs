// Stills of the guardian (to shots/guardian-*.jpg): at rest beside them, seen from before it and from the side, and
// striking. Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/guardian-look.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' || /Guardian/.test(m.text())) console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
try {
  await step(60);
  // the spell of time in hand; it comes out at their shoulder. Its look is held still so a fixed eye can see it.
  await p.evaluate(() => {
    const { lab } = window, s = lab.spells, i = (window.SPELLS ?? []).findIndex?.((x) => x.key === 'time');
    for (let k = 0; k < 30 && s.current?.key !== 'time' && s.spell?.key !== 'time'; k++) s.select(k);
    const fwd = new lab.THREE.Vector3(); lab.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const u = lab.guardian.update.bind(lab.guardian);
    lab.guardian.update = (dt, o) => u(dt, { ...o, show: true, look: fwd });
    window.__fwd = fwd;
  });
  await step(90);
  const at = (back, side, up, tUp = 1.6) => p.evaluate(([back, side, up, tUp]) => {
    const { lab } = window, f = window.__fwd, r = new lab.THREE.Vector3(-f.z, 0, f.x), feet = lab.walker.feet;
    const c = feet.clone().addScaledVector(r, 1.5);
    const eye = c.clone().addScaledVector(f, back).addScaledVector(r, side); eye.y += up;
    lab.view([eye.x, eye.y, eye.z], [c.x, c.y + tUp, c.z]);
  }, [back, side, up, tUp]);
  await at(4.2, 0, 1.9); await step(2); await p.screenshot({ path: 'shots/guardian-front.jpg', quality: 88 });
  await at(2.6, 2.6, 1.6); await step(2); await p.screenshot({ path: 'shots/guardian-quarter.jpg', quality: 88 });
  await at(-3.6, 1.2, 2.2); await step(2); await p.screenshot({ path: 'shots/guardian-back.jpg', quality: 88 });
  await at(1.6, 0, 2.6, 2.4); await step(2); await p.screenshot({ path: 'shots/guardian-head.jpg', quality: 88 });
} finally { await b.close(); }
