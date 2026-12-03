// Sister Lize's taking of whoever plays in the air, watched from close by (headless, a frame at a time): one hand on
// them, three times round on a slant, faster and faster, and let go at the ground. Stills are kept
// (shots/lize-grab-<n>-NN.png), and what is written out is how it went: the slant, how far from her they were and
// how fast they went each turn, how fast they were let go, and how long until they struck.
//   node tools/lize-grab.mjs [--times 3] [--two] [--url http://127.0.0.1:5550/]      (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), times = Number(val('times', '3')), two = args.includes('--two');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.lize?.ready, null, { timeout: 400000 });
await p.evaluate((two) => {
  const { lab, lab: { THREE } } = window;
  lab.summoner.clear(); lab.walker.place(10, 40, Math.PI); lab.third = true;
  lab.lize.skip(new THREE.Vector3(16, lab.ground(16, 40), 40), new THREE.Vector3(10, 0, 40));
  lab.step(1 / 60, 5);
  if (two) { lab.lize.harm('blast', 1900); lab.step(1 / 60, 420); }
  lab.lize.still = true; lab.step(1 / 60, 30);
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
}, two);
for (let n = 0; n < times; n++) {
  await p.evaluate(() => { const { lab } = window; lab.summoner.clear(); lab.lize.still = false; lab.lize.force('grab'); window.__g = { f: 0, rows: [], was: null, let: null, struck: null }; });
  let shot = 0, done = false;
  for (let f = 0; f < 420 && !done; f += 6) {
    const s = await p.evaluate(() => {
      const { lab } = window, g = window.__g, L = lab.lize.at, F = lab.walker.feet;
      for (let i = 0; i < 6; i++) {
        lab.step(1 / 60, 1); g.f++;
        const d = lab.lize.debug, v = g.was ? Math.hypot(F.x - g.was[0], F.y - g.was[1], F.z - g.was[2]) * 60 : 0;
        g.was = [F.x, F.y, F.z];
        if (d.stage === 'hold') g.rows.push({ f: g.f, far: +Math.hypot(F.x - L.x, F.y + 1 - L.y - 1.05, F.z - L.z).toFixed(2), v: +v.toFixed(1), up: +(F.y - lab.world.ground(F.x, F.z)).toFixed(1) });
        if (d.stage === 'thrown' && g.let == null) g.let = { f: g.f, v: +Math.hypot(lab.walker.vel.x, lab.walker.vel.y, lab.walker.vel.z).toFixed(1), up: +(F.y - lab.world.ground(F.x, F.z)).toFixed(1) };
        if (g.let != null && g.struck == null && lab.walker.grounded) g.struck = g.f - g.let.f;
        // (the eye: close by, a little over them, turning slowly)
        const a = g.f * 0.004 + 0.6; lab.view([L.x + Math.cos(a) * 6.5, L.y + 2.4, L.z + Math.sin(a) * 6.5], [L.x, L.y + 0.9, L.z]);
      }
      const d = lab.lize.debug;
      return { act: d.act.split(' ')[0], stage: d.stage, done: g.let != null && g.f - g.let.f > 50 };
    });
    if (s.stage === 'hold' || s.stage === 'thrown') await p.screenshot({ path: `shots/lize-grab-${n}-${String(shot++).padStart(2, '0')}.png` });
    done = s.done || (s.act !== 'grab' && f > 60);
  }
  const g = await p.evaluate(() => { window.lab.lize.still = true; window.lab.step(1 / 60, 150); return window.__g; });
  const q = (i) => g.rows[Math.min(g.rows.length - 1, Math.floor(g.rows.length * i))];
  console.log(`take ${n}: held ${g.rows.length} frames | at the first, the middle, the last of it: ${[0.05, 0.5, 0.98].map((i) => { const r = q(i); return r ? `${r.far} m from her, ${r.v} m/s, ${r.up} m up` : '-'; }).join(' | ')} | let go ${JSON.stringify(g.let)} | struck after ${g.struck} frames | life ${Math.round(await p.evaluate(() => window.lab.summoner.life))}`);
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
