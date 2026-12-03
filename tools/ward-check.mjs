// The ward (Defensive Magic) against the two great foes: whoever plays stands facing each, first with nothing up,
// then with the ward held before them (raised again whenever it can be), then with the sphere raised whenever it can
// be; what is taken from them a second in each case, and how many of the ward's cells were struck. And a still of the
// ward up (shots/ward.png). Headless, a frame at a time. Runs dist/ as served (npm run serve).
//   node tools/ward-check.mjs [--url http://127.0.0.1:5550/] [--secs 30] [--only awake,lize] [--map shibuya]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '30')), only = val('only', 'awake,lize').split(','), map = val('map', '');
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
let shot = false;
for (const who of only) for (const how of ['bare', 'ward', 'sphere']) {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on('pageerror', (e) => errors.push(`${who}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
  await p.waitForFunction(() => window.lab?.mahoraga?.ready && window.lab?.lize?.ready !== false, null, { timeout: 400000 });
  await p.evaluate(({ who }) => {
    const { lab, lab: { THREE } } = window;
    lab.summoner.clear(); lab.walker.place(10, 40, Math.PI); lab.third = true;
    if (who === 'lize') lab.lize.skip(new THREE.Vector3(10, lab.ground(10, 30), 30), new THREE.Vector3(10, 0, 40));
    else { lab.mahoraga.wild.trial({ x: 10, z: 30 }, 0); if (who === 'awake') { lab.mahoraga.wild.adapt.teach('fire', 4); lab.mahoraga.wild.adapt.teach('cold', 4); } }
    lab.spells.select(1); lab.step(1 / 60, 5);
    window.__w = { lost: 0, t: 0, was: lab.summoner.life, struck: 0, up: 0, held: 0 };
  }, { who });
  let out = null;
  for (let done = 0; done < secs * 60; done += 60) {
    out = await p.evaluate(({ who, how }) => {
      const { lab } = window, P = lab.summoner, w = lab.walker, d = window.__w, at = () => (who === 'lize' ? lab.lize.at : lab.mahoraga.wild.trace);
      for (let i = 0; i < 60; i++) {
        if (P.life < 0.4 * P.most && !P.held && !P.felled) { const m = P.most; P.clear(); P.most = m; d.was = P.life; }
        // (turned to the foe, as one who fights it is)
        const a = at(); if (a && !P.locked) { w.yaw = Math.atan2(a.x - w.feet.x, a.z - w.feet.z); w.pitch = 0; }
        if (how === 'ward') { if (lab.spells.barrier.ready) lab.spells.press(); else if (lab.spells.barrier.phase === 'idle') lab.spells.release(); }
        if (how === 'sphere' && d.t % 0.5 < 1 / 60) lab.spells.barrier.sphere(new lab.THREE.Vector3(w.feet.x, w.feet.y + 1.1, w.feet.z));
        if (how === 'sphere') lab.spells.barrier.sphereAt(new lab.THREE.Vector3(w.feet.x, w.feet.y + 1.1, w.feet.z));
        const s0 = lab.spells.barrier.standing;
        lab.step(1 / 60, 1);
        if (lab.spells.barrier.phase === 'up') d.up += 1 / 60; if (P.held) d.held += 1 / 60;
        if (P.life < d.was) d.lost += d.was - P.life; d.was = P.life; d.t += 1 / 60;
      }
      return { lost: d.lost, t: d.t, most: P.most, up: d.up, held: d.held, standing: lab.spells.barrier.standing };
    }, { who, how });
    if (how === 'ward' && !shot && out.standing > 20 && out.t > 3) { shot = true; await p.screenshot({ path: 'shots/ward.png' }); }
  }
  console.log(who.padEnd(6), how.padEnd(7), 'takes', (out.lost / out.t).toFixed(1), 'a second of', out.most, '| the ward up', out.up.toFixed(0), 's of', out.t.toFixed(0), '| held by the foe', out.held.toFixed(1), 's');
  await p.close();
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
