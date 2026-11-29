// Clean stills of the stand for the covers (shots/cover-stand-*.png, 2560 x 1440, nothing drawn over the picture):
// the stand before the dial of stopped time, seen from before it; the rush, its arms and fists of light, from the side;
// and the stand at rest beside its wizard in the meadow.
//   node tools/cover-stills.mjs is the duel's; this is the stand's:  node tools/stand-cover-stills.mjs [width]
// Runs dist/ as served at http://127.0.0.1:5550/, headless and muted, with the clock stepped by hand.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const W = Number(process.argv[2] ?? 2560), H = Math.round(W * 9 / 16);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
// nothing over the picture: every element of the page but what it is drawn on (and what holds that)
const bare = () => p.evaluate(() => { for (const e of document.body.querySelectorAll('body > *')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.setProperty('display', 'none', 'important'); document.body.classList.remove('titled', 'blurred'); });
const shot = async (name) => { await bare(); await step(1); await p.screenshot({ path: `shots/cover-stand-${name}.png` }); };
// a fixed eye about the stand: so far before it (back < 0: behind), so far to its right, so far up; looking at it so high
const at = (back, side, up, tUp = 1.6) => p.evaluate(([back, side, up, tUp]) => {
  const { lab } = window, f = window.__fwd, r = new lab.THREE.Vector3(-f.z, 0, f.x), c = lab.guardian.at.clone();
  const eye = c.clone().addScaledVector(f, back).addScaledVector(r, side); eye.y += up;
  lab.view([eye.x, eye.y, eye.z], [c.x, c.y + tUp, c.z]);
}, [back, side, up, tUp]);
try {
  await step(120);
  await p.evaluate(() => {
    const { lab } = window;
    lab.spells.select(7);
    const fwd = new lab.THREE.Vector3(); lab.camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); window.__fwd = fwd;
    const u = lab.guardian.update.bind(lab.guardian);
    lab.guardian.update = (dt, o) => u(dt, { ...o, look: fwd, alt: Boolean(window.__alt) });
  });
  await step(90);
  // at rest beside its wizard, from low before them both
  await at(4.4, -1.2, 1.2, 1.7); await step(2); await shot('rest');
  // the rush, from the side and a little before it
  await at(2.2, 4.2, 1.5, 1.6);
  await p.evaluate(() => { window.__alt = true; }); await step(36); await shot('rush');
  await at(4.2, 1.6, 1.4, 1.8); await step(4); await shot('rush-front');
  await p.evaluate(() => { window.__alt = false; }); await step(70);
  // time stopped: its hand to the sky, the dial behind it; then still, the world gone grey
  await at(4.8, 0.9, 1.3, 2.1);
  await p.evaluate(() => window.lab.spells.press()); await step(2); await p.evaluate(() => window.lab.spells.release());
  await step(26); await shot('stop-raise');
  await step(70); await shot('stop-still');
} finally { await b.close(); }
