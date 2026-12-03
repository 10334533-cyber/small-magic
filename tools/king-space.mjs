// Gilgamesh, and what he does to the place (headless, a frame at a time): hung over the ground; the slits his blade
// leaves in the air; the ring of bent space where a great seal throws; the Parting, held up (the instant held, in
// lapis and gold) and brought down (the day turned about, the place broken like glass along the lane, a slit of his
// night over it). Stills are kept (shots/king-space-<scene>-NN.png), and what is written out is how high he hung
// and what of it was seen.
//   node tools/king-space.mjs [float,slash,lance,parting] [--url http://127.0.0.1:5550/]     (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), want = (args[0] && !args[0].startsWith('--') ? args[0] : 'float,slash,lance,parting').split(',');
const SC = {
  float: { secs: 5, every: 30, far: 7.5, up: 2.2 },
  slash: { go: 'slash3', arms: 1, secs: 2.4, every: 5, far: 8, up: 2.4 },
  lance: { go: 'lance', secs: 3.2, every: 8, far: 13, up: 4 },
  parting: { go: 'parting', arms: 1, secs: 7.5, every: 6, far: 26, up: 9, side: 16 },
};
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
for (const name of want) {
  const sc = SC[name]; if (!sc) { console.log('no such scene:', name); continue; }
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  await p.goto(`${url}?capture&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.king?.ready && window.lab?.lize?.ready, null, { timeout: 400000 });
  await p.evaluate(() => {
    const { lab, lab: { THREE } } = window;
    lab.summoner.clear(); lab.walker.place(10, 46, Math.PI); lab.third = true;
    const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
    lab.king.skip(new THREE.Vector3(10, lab.ground(10, 33), 33), new THREE.Vector3(10, 0, 46));
    lab.step(1 / 60, 10);
    window.__k = { f: 0, top: 0, low: 99, seen: { frame: 0, crack: 0, neg: 0, ring: 0 }, log: [], was: '' };
  });
  if (sc.arms) for (let i = 0; i < 20; i++) await p.evaluate((n) => { const { lab } = window; if (window.__k.f === 0) { lab.king.still = true; lab.king.force('sprout', { n }); } window.__k.f++; lab.step(1 / 60, 8); }, sc.arms);
  await p.evaluate((sc) => { const { lab } = window, k = window.__k; k.f = 0; lab.summoner.clear(); lab.king.still = false; lab.step(1 / 60, 90); if (sc.go) lab.king.force(sc.go); }, sc);
  let n = 0;
  for (let f = 0; f < sc.secs * 60; f += sc.every) {
    const s = await p.evaluate((sc) => {
      const { lab } = window, k = window.__k, K = lab.king, M = K.at, F = lab.walker.feet;
      for (let i = 0; i < sc.every; i++) {
        lab.step(1 / 60, 1); k.f++;
        const up = M.y - lab.world.ground(M.x, M.z); k.top = Math.max(k.top, up); k.low = Math.min(k.low, up);
        if (K.frame) k.seen.frame++; if (K.crack) k.seen.crack++; if (K.neg > 0.3) k.seen.neg++; if (K.shockP > 0.05) k.seen.ring++;
        const d = K.debug, key = `${d.act.split(' ')[0]}/${d.stage}`; if (key !== k.was) { k.was = key; k.log.push(`${k.f}:${key}`); }
        // (the eye: off to one side of the two of them, turned a little toward him)
        const dx = F.x - M.x, dz = F.z - M.z, l = Math.hypot(dx, dz) || 1, mx = M.x + dx * 0.35, mz = M.z + dz * 0.35, sd = sc.side ?? sc.far;
        const ex = mx - (dz / l) * sd + (dx / l) * (sc.side ? sc.far * 0.4 : 0), ez = mz + (dx / l) * sd + (dz / l) * (sc.side ? sc.far * 0.4 : 0);
        lab.view([ex, Math.max(M.y, lab.world.ground(ex, ez)) + sc.up, ez], [mx, M.y + 1.6, mz]);
      }
      return { top: k.top, low: k.low, seen: k.seen, log: k.log };
    }, sc);
    await p.screenshot({ path: `shots/king-space-${name}-${String(n++).padStart(2, '0')}.png` });
    if (f + sc.every >= sc.secs * 60) console.log(`${name}: ${n} stills | he hung between ${s.low.toFixed(1)} and ${s.top.toFixed(1)} m over the ground | frames with: the instant held ${s.seen.frame}, the place broken ${s.seen.crack}, the day turned about ${s.seen.neg}, a ring of bent space ${s.seen.ring} | ${s.log.join(' > ')}${errors.length ? ` | ERRORS ${[...new Set(errors)].join(' ; ')}` : ''}`);
  }
  await p.close();
}
await b.close();
