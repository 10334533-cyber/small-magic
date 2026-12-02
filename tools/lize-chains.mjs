// Sister Lize's chains, watched (headless, the clock stepped by hand): whoever called her is thrown up into the air,
// she puts them in her chains, and what happens is written out and kept as stills (shots/lize-chains-*.png): the ring
// showing, the chains coming up, on them, bringing them down, staying on them; then her bident, close to.
//   node tools/lize-chains.mjs [width]          (dist/ as served: npm run serve)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const W = Number(process.argv[2] ?? 1280), H = Math.round(W * 9 / 16);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&shot&noruin');
await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready, null, { timeout: 180000 });
await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
const ev = (f, a) => p.evaluate(f, a);
await ev(() => {
  const L = window.lab;
  document.body.classList.remove('titled', 'blurred');
  L.teleport(10, 40, 10, 20); L.step(1 / 60, 30);
  window.T = {
    step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
    until(pred, max = 900) { let i = 0; while (!pred(L.lize.debug) && i++ < max) L.step(1 / 60, 1); return i; },
    /** An eye off to one side of whoever called her, `far` off and `up`, looking at them, `ty` up. */
    eye(far, up, ty = 1.5, along = 3) { const e = L.walker.feet, m = L.lize.at, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1; L.view([e.x - dz / l * far + dx / l * along, L.world.ground(e.x, e.z) + up, e.z + dx / l * far + dz / l * along], [e.x, L.world.ground(e.x, e.z) + ty, e.z]); L.step(1 / 600, 1); },
    say() { const d = L.lize.debug, f = L.walker.feet; return { act: d.act.split(' ')[0], chained: d.chained, up: +(f.y - L.world.ground(f.x, f.z)).toFixed(1), life: Math.round(L.summoner.life) }; },
  };
  const f = L.walker.feet, l = L.lize; l.skip({ x: f.x + 9, y: L.world.ground(f.x + 9, f.z), z: f.z }, f); l.still = true; L.step(1 / 60, 50);
  l.harm('blow', l.debug.life * 0.55); window.T.until((d) => d.two && !d.act.startsWith('ascend'), 600); l.still = true; L.step(1 / 60, 30);
});
const shot = async (name) => { await p.screenshot({ path: `shots/lize-chains-${name}.png` }); console.log(name, JSON.stringify(await ev(() => window.T.say()))); };
// (thrown up, and put in her chains while they are in the air)
await ev(() => { const L = window.lab, T = window.T; L.walker.vel.y = 30; L.walker.grounded = false; T.step(0.5); L.lize.still = false; L.lize.force('chains'); L.step(1 / 60, 1); L.lize.still = true; T.step(0.4); T.eye(13, 5, 4); }); await shot('1-ring');
await ev(() => { const T = window.T; T.step(0.28); T.eye(13, 5, 4); }); await shot('2-up');
await ev(() => { const T = window.T; T.step(0.08); T.eye(13, 5, 4); }); await shot('3-reach');
await ev(() => { const T = window.T; T.step(0.1); T.eye(13, 5, 4); }); await shot('4-on');
await ev(() => { const T = window.T; T.step(0.12); T.eye(11, 3, 3); }); await shot('5-down');
await ev(() => { const T = window.T; T.step(0.5); T.eye(6, 1.6, 1.1); }); await shot('6-held');
await ev(() => { const T = window.T; T.step(1.0); T.eye(3.6, 1.3, 1.0, 1); }); await shot('7-held-near');
// (a jump: they are let go so high, and no higher)
await ev(() => { const L = window.lab, T = window.T; L.walker.vel.y = 22; L.walker.grounded = false; T.step(0.25); T.eye(7, 2, 2); }); await shot('8-jump');
await ev(() => { const T = window.T; T.step(0.5); T.eye(7, 2, 2); }); await shot('9-jump-after');
// (her bident, close to)
for (const k of ['rush', 'slashes']) {
  await ev((k) => { const L = window.lab, T = window.T; T.step(1.2); L.lize.still = false; L.lize.force(k); L.step(1 / 60, 1); L.lize.still = true; }, k);
  for (let i = 0; i < 5; i++) { await ev(() => { const T = window.T; T.step(0.3); T.eye(7, 1.8, 1.2, -2); }); await shot(`${k}-${i}`); }
}
// (left on them: how long they stay)
console.log('after', JSON.stringify(await ev(() => { const T = window.T; let n = 0; while (window.lab.lize.debug.chained > 0 && n++ < 2400) window.lab.step(1 / 60, 1); return { frames: n, ...T.say() }; })));
console.log('errors', errors);
await b.close();
