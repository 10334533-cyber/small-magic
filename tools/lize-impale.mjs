// Lize's taking of whoever called her on her bident, watched (headless): she is brought to her second part, stood
// before them, and made to do it; what she is at is written out as it goes, and stills kept (shots/lize-impale-*.png),
// through the game's own eye.   node tools/lize-impale.mjs     (dist/ as served: npm run serve)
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
await ev(() => { const { lab } = window, f = lab.walker.feet; lab.lize.skip({ x: f.x + 6, y: lab.world.ground(f.x + 6, f.z), z: f.z }, f); });
await p.waitForTimeout(800);
await ev(() => { const l = window.lab.lize, d = l.debug; l.harm('blow', d.life * 0.55); });
await p.waitForFunction(() => window.lab.lize.debug.two && !window.lab.lize.debug.act.startsWith('ascend'), null, { timeout: 30000 });
// (how she holds it, as she stands and as she goes)
await ev(() => { window.lab.lize.still = true; });
await p.waitForTimeout(1500);
const look = (name, back, side, up, ty = 1.2) => ev(([back, side, up, ty]) => { const { lab } = window, m = lab.lize.at, e = lab.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; lab.view([m.x + fx * back - fz * side, m.y + up, m.z + fz * back + fx * side], [m.x, m.y + ty, m.z]); }, [back, side, up, ty]).then(() => p.waitForTimeout(150)).then(() => p.screenshot({ path: `shots/lize-impale-${name}.png` }));
await look('hold-front', 3.2, 0.6, 1.4); await look('hold-side', 0.3, 3.4, 1.3); await look('hold-back', -3.2, 0.8, 1.5);
await ev(() => { window.lab.view(null); window.lab.lize.still = false; });
await ev(() => window.lab.lize.force('impale'));
let was = '', shot = 0;
for (let i = 0; i < 260; i++) {
  await p.waitForTimeout(20);
  const d = await ev(() => { const { lab } = window, d = lab.lize.debug, f = lab.walker.feet; return { act: d.act, stage: d.stage, ph: d.ph, n: d.n, y: d.y, py: +(f.y - lab.world.ground(f.x, f.z)).toFixed(1), px: +f.x.toFixed(1), pz: +f.z.toFixed(1), life: Math.round(lab.summoner.life), most: lab.summoner.most }; });
  const key = `${d.stage}/${d.ph}/${d.n}`;
  if (key !== was) { was = key; console.log(i, JSON.stringify(d)); }
  if (d.stage === 'hold' || d.stage === 'toss' || d.stage === 'combo' || (d.stage === 'after' && shot < 60)) { if (i % 2 === 0 || d.ph === 'carry' || d.ph === 'fling') await p.screenshot({ path: `shots/lize-impale-${String(shot++).padStart(2, '0')}-${d.stage}-${d.ph}${d.n}.png` }); }
  if (!d.act.startsWith('impale') && i > 20) break;
}
console.log('errors', errors);
await b.close();
