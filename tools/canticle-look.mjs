// Sister Lize's Canticle of Ash, looked at (headless, the clock stepped by hand): she is made to do it, and stills are
// kept as it goes, from behind whoever called her and from off to one side (shots/canticle-*.png).
//   node tools/canticle-look.mjs [width]      (dist/ as served: npm run serve)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const W = Number(process.argv[2] ?? 1280), H = Math.round(W * 9 / 16);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&noruin&shot');
await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready, null, { timeout: 180000 });
await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
const ev = (f, a) => p.evaluate(f, a);
await ev(() => {
  const L = window.lab;
  document.body.classList.remove('titled', 'blurred');
  L.teleport(10, 40, 10, 20);
  window.T = {
    step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
    /** An eye `back` behind them, `side` across, `up` over their feet, looking at her, `ty` over her feet. */
    eye(back, side, up, ty) { const e = L.walker.feet, m = L.lize.at, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1; L.view([e.x + dx / l * back - dz / l * side, e.y + up, e.z + dz / l * back + dx / l * side], [m.x, L.world.ground(m.x, m.z) + ty, m.z]); L.step(1 / 600, 1); },
  };
  const f = L.walker.feet; L.lize.skip({ x: f.x + 12, y: L.world.ground(f.x + 12, f.z), z: f.z + 3 }, f); L.lize.still = true; L.step(1 / 60, 40);
  L.summoner.most = 2000; L.lize.still = false; L.lize.force('fireworks'); L.step(1 / 60, 1); L.lize.still = true;
});
const shot = async (name) => { await p.screenshot({ path: `shots/canticle-${name}.png` }); console.log(name, JSON.stringify(await ev(() => ({ act: window.lab.lize.debug.act, life: Math.round(window.lab.summoner.life) })))); };
await ev(() => { window.T.step(0.9); window.T.eye(9, 3, 2.2, 7); }); await shot('1-rises');
await ev(() => { window.T.step(1.0); window.T.eye(9, 3, 2.2, 7); }); await shot('2-first');
await ev(() => { window.T.step(1.4); window.T.eye(9, 3, 2.2, 7); }); await shot('3-storm');
await ev(() => { window.T.step(0.5); window.T.eye(18, 14, 9, 5); }); await shot('4-storm-wide');
for (let i = 0; i < 4; i++) { await ev(() => { window.T.step(0.09); window.T.eye(7, 3, 1.7, 5); }); await shot(`4b-blades-${i}`); }
await ev(() => { window.T.step(1.2); window.T.eye(5, 2, 1.6, 9); }); await shot('5-storm-near');
await ev(() => { window.T.step(1.5); window.T.eye(12, 6, 3, 6); }); await shot('6-great');
await ev(() => { window.T.step(0.75); window.T.eye(14, 8, 4, 4); }); await shot('7-ends');
await ev(() => { window.T.step(2.2); window.T.eye(16, 10, 12, 0); }); await shot('8-ground-after');
console.log('errors', errors);
await b.close();
