// Sister Lize's sky, looked at (headless, the clock stepped by hand): she is brought to half, takes up her bident, and
// the sky is made glass; stills as it comes (toward the sun, away from it, straight up); then she is brought down and
// it gives (shots/vespers-*.png).   node tools/vespers-look.mjs [width]      (dist/ as served: npm run serve)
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
    /** They look `round` from the way the sun stands (radians) and `up` (radians). */
    look(round, up) { L.view(); L.walker.yaw = Math.atan2(-0.5, -0.66) + round; L.walker.pitch = -up; L.step(1 / 600, 1); },
  };
  const f = L.walker.feet; L.lize.skip({ x: f.x - 7, y: L.world.ground(f.x - 7, f.z - 9), z: f.z - 9 }, f); L.lize.still = true; L.step(1 / 60, 40);
  L.lize.harm('blow', L.lize.debug.life * 0.55);
  let i = 0; while (!L.lize.debug.two && i++ < 600) L.step(1 / 60, 1);
});
const shot = async (name) => { await p.screenshot({ path: `shots/vespers-${name}.png` }); console.log(name); };
await ev(() => { window.T.step(1.0); window.T.look(0.15, 0.32); }); await shot('1-frame-traced');
await ev(() => { window.T.step(1.6); window.T.look(0.15, 0.32); }); await shot('2-glass-comes');
await ev(() => { window.T.step(1.6); window.T.look(0.15, 0.32); }); await shot('3-glass-more');
await ev(() => { window.T.step(3.5); window.lab.lize.still = true; window.T.look(0.15, 0.3); }); await shot('4-sun-through');
await ev(() => { window.T.look(2.6, 0.22); }); await shot('5-away-from-sun');
await ev(() => { window.T.look(0.4, 1.25); }); await shot('6-rose');
await ev(() => { window.T.look(1.2, 0.02); }); await shot('7-meadow-lit');
await ev(() => { window.T.look(-0.9, 0.12); }); await shot('8-shafts');
await ev(() => { const L = window.lab; L.summoner.most = 9000; L.lize.harm('blow', 1e6); window.T.step(1.1); window.T.look(0.15, 0.4); }); await shot('9-cracks');
await ev(() => { window.T.step(1.0); window.T.look(0.15, 0.4); }); await shot('10-panes-drop');
await ev(() => { window.T.step(0.75); window.T.look(0.15, 0.4); }); await shot('11-all-of-it');
await ev(() => { window.T.step(1.2); window.T.look(0.15, 0.3); }); await shot('12-glass-falls');
await ev(() => { window.T.step(3); window.T.look(1.2, 0.05); }); await shot('13-day-again');
console.log('errors', errors);
await b.close();
