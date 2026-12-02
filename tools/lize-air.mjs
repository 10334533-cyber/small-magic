// Lize in the air, watched (headless): the moves named, one after another, from an eye set back and to one side of
// whoever called her; what she is at written out, and stills kept (shots/lize-air-<move>-NN.png).
//   node tools/lize-air.mjs skystep,vault        (as she is first)
//   node tools/lize-air.mjs plunge,skythrow 2    (with her bident)          (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
const moves = (process.argv[2] ?? 'skystep,vault').split(','), two = process.argv[3] === '2';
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
await ev(() => { const { lab } = window, f = lab.walker.feet; lab.lize.skip({ x: f.x + 6, y: lab.world.ground(f.x + 6, f.z), z: f.z }, f); });
await p.waitForTimeout(800);
if (two) {
  await ev(() => { const l = window.lab.lize, d = l.debug; l.harm('blow', d.life * 0.55); });
  await p.waitForFunction(() => window.lab.lize.debug.two && !window.lab.lize.debug.act.startsWith('ascend'), null, { timeout: 30000 });
}
await ev(() => { window.lab.lize.still = true; });
await p.waitForTimeout(1200);
for (const k of moves) {
  await ev(() => { const { lab } = window, f = lab.walker.feet; lab.view([f.x + 15, f.y + 7, f.z + 13], [f.x, f.y + 4, f.z]); });
  await ev((k) => { window.lab.lize.still = false; window.lab.lize.force(k); }, k);
  let was = '', life0 = await ev(() => Math.round(window.lab.summoner.life));
  for (let i = 0; i < 70; i++) {
    await p.waitForTimeout(25);
    const d = await ev(() => { const { lab } = window, d = lab.lize.debug, m = lab.lize.at; return { act: d.act.split(' ')[0], stage: d.stage, up: +(m.y - lab.world.ground(m.x, m.z)).toFixed(1), life: Math.round(lab.summoner.life) }; });
    const key = `${d.act}/${d.stage}`;
    if (key !== was) { was = key; console.log(k, i, JSON.stringify(d)); }
    await p.screenshot({ path: `shots/lize-air-${k}-${String(i).padStart(2, '0')}.png` });
    if (d.act !== k && i > 6) { await ev(() => { window.lab.lize.still = true; }); break; }
  }
  console.log(k, 'took', life0 - await ev(() => Math.round(window.lab.summoner.life)));
  await ev(() => { window.lab.lize.still = true; });
  await p.waitForTimeout(2500);
}
console.log('errors', errors);
await b.close();
