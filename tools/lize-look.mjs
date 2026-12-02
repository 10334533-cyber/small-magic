// Lize, looked at closely in the game (headless): stood still before the eye from the front, the side, behind and at
// her face (shots/lize-look-*.png), then the moves named, a few stills of each.
//   node tools/lize-look.mjs [ashstep,kick,lance]     (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
await p.goto('http://127.0.0.1:5550/?nopad');
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(640, 360);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
await ev(() => window.lab.teleport(10, 40, 10, 20));
await p.waitForFunction(() => window.lab.lize?.ready, null, { timeout: 60000 });
const look = (name, back, side, up, ty = 1.35) => ev(([back, side, up, ty]) => { const { lab } = window, m = lab.lize.at, e = lab.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; lab.view([m.x + fx * back - fz * side, m.y + up, m.z + fz * back + fx * side], [m.x, m.y + ty, m.z]); }, [back, side, up, ty]).then(() => p.waitForTimeout(120)).then(() => p.screenshot({ path: `shots/lize-look-${name}.png` }));
await ev(() => { const { lab } = window, f = lab.walker.feet; lab.lize.still = true; lab.lize.skip({ x: f.x + 5, y: lab.world.ground(f.x + 5, f.z), z: f.z }, f); });
await p.waitForTimeout(1500);
await look('front', 2.3, 0.5, 1.5); await look('side', 0.2, 2.4, 1.4); await look('back', -2.4, 0.6, 1.6); await look('face', 1.0, 0.25, 1.75, 1.72);
for (const k of (process.argv[2] ?? 'ashstep,kick,lance').split(',')) {
  await ev((k) => window.lab.lize.force(k), k);
  const far = k === 'vigil' ? 9 : k === 'stations' || k === 'cleave' ? 7 : 4.2;
  for (let i = 0; i < (k === 'vigil' ? 9 : 6); i++) { await p.waitForTimeout(k === 'vigil' ? 500 : 190); await look(`${k}-${i}`, far, far * 0.5, 1.9 + far * 0.12, 1.2); }
  await p.waitForTimeout(1200);
}
console.log('errors', errors);
await b.close();
