// Stills for a cover with Sister Lize on it (shots/cover-lize-*.png, nothing drawn over the picture): her Vigil of
// Cinders rising behind her, the day gone dark, seen from low in the grass; as she is first, and with her bident.
//   node tools/lize-cover.mjs [width] [height] [only]
// Runs dist/ as served at http://127.0.0.1:5550/, headless and muted, with the clock stepped by hand.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const W = Number(process.argv[2] ?? 2560), H = Number(process.argv[3] ?? Math.round(W * 9 / 16)), only = process.argv[4];
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const open = async () => {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto('http://127.0.0.1:5550/?capture&nopad&shot&noruin');
  await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready, null, { timeout: 180000 });
  await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
  await p.evaluate(() => {
    const L = window.lab;
    document.body.classList.remove('titled', 'blurred');
    L.teleport(10, 40, 10, 20); L.step(1 / 60, 30);
    window.T = {
      step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
      until(pred, max = 900) { let i = 0; while (!pred(L.lize.debug) && i++ < max) L.step(1 / 60, 1); return i; },
      lay() { const m = L.lize.at, e = L.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1; return { m, e, f: [dx / l, dz / l], r: [-dz / l, dx / l], l }; },
      /** An eye by her: `back` toward whoever called her, `side` across, `up` over the ground under her; looking `ty` over that ground, `ts` across. */
      her(back, side, up, ty, ts = 0) { const { m, f, r } = this.lay(), g = L.world.ground(m.x, m.z); L.view([m.x + f[0] * back + r[0] * side, g + up, m.z + f[1] * back + r[1] * side], [m.x + r[0] * ts, g + ty, m.z + r[1] * ts]); L.step(1 / 600, 1); },
      set(far, two) {
        const f = L.walker.feet, l = L.lize; l.skip({ x: f.x + far, y: L.world.ground(f.x + far, f.z), z: f.z }, f); l.still = true; L.step(1 / 60, 50);
        if (two) { l.harm('blow', l.debug.life * 0.55); this.until((d) => d.two && !d.act.startsWith('ascend'), 600); l.still = true; L.step(1 / 60, 60); }
      },
      go(kind) { L.lize.still = false; L.lize.force(kind); L.step(1 / 60, 1); L.lize.still = true; },
    };
  });
  return p;
};
// (each: with her bident or not; how long after her Vigil is begun; the eye)
const tall = H > W;
const shots = [
  ['a', true, 4.6, tall ? [4.4, 0.4, 1.0, 2.6, 0.1] : [2.7, 1.65, 0.8, 1.95, 1.35]],
  ['b', true, 4.2, tall ? [3.9, 0.35, 0.95, 2.5, 0.1] : [2.7, 1.65, 0.8, 1.95, 1.35]],
  ['c', true, 5.0, tall ? [4.4, 0.4, 1.0, 2.6, 0.1] : [2.9, 1.8, 0.75, 1.9, 1.45]],
];
try {
  for (const [name, two, at, eye] of shots) {
    if (only && !only.split(',').includes(name)) continue;
    const p = await open();
    await p.evaluate(([two, at, eye]) => { const T = window.T; T.set(9, two); T.go('vigil'); T.step(at); T.her(...eye); }, [two, at, eye]);
    await p.screenshot({ path: `shots/cover-lize-${tall ? 'tall' : 'wide'}-${name}.png` }); console.log('cover-lize-' + (tall ? 'tall' : 'wide') + '-' + name);
    await p.close();
  }
} finally { await b.close(); }
