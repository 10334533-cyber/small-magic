// Sister Lize, with her bident, taking whoever plays up into the air on it (headless, a frame at a time): up through
// them as she goes over backward; two to five times through them from one side and another, over backward between;
// then put through them again and again, each sooner than the last; and the long one, that sends them at the ground.
// Stills are kept (shots/lize-aerial-<n>-NN.png); what is written out is each part of it, when, and what it took.
//   node tools/lize-aerial.mjs [--times 2] [--game] [--url http://127.0.0.1:5550/]      (dist/ as served: npm run serve)
// (--game: seen as whoever plays sees it, the eye where the game puts it: taken back from the two of them for as long
// as they are hers; and how far back it was, and for how long, is written out.)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), times = Number(val('times', '2')), every = Number(val('every', '4')), game = args.includes('--game');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.lize?.ready, null, { timeout: 400000 });
await p.evaluate(() => {
  const { lab, lab: { THREE } } = window;
  lab.summoner.clear(); lab.walker.place(10, 40, Math.PI); lab.third = true;
  lab.lize.skip(new THREE.Vector3(16, lab.ground(16, 40), 40), new THREE.Vector3(10, 0, 40));
  lab.step(1 / 60, 5);
  lab.lize.harm('blast', 1900); lab.step(1 / 60, 420);
  lab.lize.still = true; lab.step(1 / 60, 30);
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
});
for (let n = 0; n < times; n++) {
  await p.evaluate(() => { const { lab } = window; lab.summoner.clear(); lab.lize.still = false; lab.lize.force('aerial'); window.__g = { f: 0, log: [], was: '', life: lab.summoner.life, most: lab.summoner.most, top: 0, taken: 0, far: 0, near: 99 }; });
  let shot = 0, done = false;
  for (let f = 0; f < 720 && !done; f += every) {
    const s = await p.evaluate(({ every, game }) => {
      const { lab } = window, g = window.__g, L = lab.lize.at, F = lab.walker.feet;
      for (let i = 0; i < every; i++) {
        lab.step(1 / 60, 1); g.f++;
        const d = lab.lize.debug, key = `${d.act.split(' ')[0]}/${d.stage}/${d.ph}`;
        g.top = Math.max(g.top, F.y - lab.world.ground(F.x, F.z));
        if (key !== g.was) { g.was = key; g.log.push(`${g.f}:${key} (${Math.round(100 * lab.summoner.life / g.most)}%${lab.summoner.held ? ', held' : ''})`); }
        const mx = (L.x + F.x) / 2, mz = (L.z + F.z) / 2, my = (L.y + F.y) / 2, a = g.f * 0.003 + 0.9;
        if (!game) lab.view([mx + Math.cos(a) * 8.5, my + 2.6, mz + Math.sin(a) * 8.5], [mx, my + 1.1, mz]);
        else if (lab.lize.view.k > 0.5) { g.taken++; const e = lab.camera.position, far = Math.hypot(e.x - mx, e.y - my, e.z - mz); g.far = Math.max(g.far, far); g.near = Math.min(g.near, far); }
      }
      const d = lab.lize.debug;
      return { act: d.act.split(' ')[0], stage: d.stage };
    }, { every, game });
    if (s.act === 'aerial' && s.stage) await p.screenshot({ path: `shots/lize-aerial-${n}-${String(shot++).padStart(3, '0')}.png` });
    done = s.act !== 'aerial' && s.act !== 'land' && f > 40;
  }
  const g = await p.evaluate(() => { const { lab } = window; lab.lize.still = true; lab.step(1 / 60, 120); const g = window.__g; g.took = Math.round(100 * (g.life - lab.summoner.life) / g.most); return g; });
  console.log(`take ${n}: ${g.f} frames | took ${g.took}% of their life | they were ${g.top.toFixed(1)} m up at most${game ? ` | the eye was taken ${(g.taken / 60).toFixed(1)} s, ${g.near.toFixed(1)} to ${g.far.toFixed(1)} m from the two of them` : ''}\n  ${g.log.join(' > ')}`);
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
