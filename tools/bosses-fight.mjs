// Mahoraga and Sister Lize in the one place, each against the other and against whoever plays: headless, a frame at a
// time. What is counted: what each took from the other, whom she was against and for how long, how often she had him
// in her hold and for how long, what of hers he has learned, and whether anything was thrown that should not be.
//   node tools/bosses-fight.mjs [--url http://127.0.0.1:5550/] [--secs 90] [--map shibuya] [--away]
// (--away: whoever plays stands far off, so that the two have only one another.) Runs dist/ as served (npm run serve).
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '90')), map = val('map', ''), away = args.includes('--away');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready && window.lab?.lize?.ready !== false, null, { timeout: 400000 });
await p.evaluate(({ away, shots }) => {
  const { lab, lab: { THREE } } = window;
  lab.summoner.clear(); lab.walker.place(away ? 10 : 10, away ? 110 : 46, Math.PI);
  lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0);
  lab.lize.skip(new THREE.Vector3(18, lab.ground(18, 30), 30), new THREE.Vector3(4, 0, 30));
  lab.step(1 / 60, 5);
  const L = lab.lize.entity, M = lab.mahoraga.entity;
  window.__f = { t: 0, lizeLife0: null, held: 0, holds: 0, wasHeld: false, onHim: 0, onYou: 0, hisLife0: null, far: 0, maxUp: 0 };
  window.__f.L = L; window.__f.M = M; window.__eye = shots;
  if (shots) { const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide); }
}, { away, shots: args.includes('--shots') });
let out = null, shots = 0;
for (let done = 0; done < secs * 60; done += 120) {
  out = await p.evaluate(() => {
    const { lab } = window, f = window.__f, P = lab.summoner, m = lab.mahoraga.wild, z = lab.lize;
    for (let i = 0; i < 120; i++) {
      if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; }
      lab.step(1 / 60, 1); f.t += 1 / 60;
      const prey = f.M.prey, held = prey.held;
      if (held) f.held += 1 / 60; if (held && !f.wasHeld) f.holds++; f.wasHeld = held;
      const d = z.debug ?? {};
      if (d.foe === 'Mahoraga') f.onHim += 1 / 60; else f.onYou += 1 / 60;
      if (window.__eye) { const a = f.M.pos, c = f.L.pos, mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1, R = Math.max(11, l * 0.9 + 7); lab.view([mx - (dz / l) * R, Math.max(a.y, c.y) + 4, mz + (dx / l) * R], [mx, (a.y + c.y) / 2 + 2.5, mz]); if (held && !f.snap) { f.snap = true; break; } if (!held) f.snap = false; }
      f.far = Math.max(f.far, Math.hypot(f.M.pos.x, f.M.pos.z)); f.maxUp = Math.max(f.maxUp, f.M.pos.y - lab.world.ground(f.M.pos.x, f.M.pos.z));
    }
    const known = m.adapt?.known?.map((k) => `${k.kind}:${k.level}`) ?? [];
    return { held: f.M.prey.held, t: Math.round(f.t), lizeAlive: f.L.alive, mahoAlive: f.M.alive, lize: lab.lize.debug, mahoLife: Math.round(f.M.prey.life), holds: f.holds, heldFor: +f.held.toFixed(1), sheOnHim: Math.round(f.onHim), sheOnYou: Math.round(f.onYou), heLearned: known, hisFarthest: Math.round(f.far), hisHighest: +f.maxUp.toFixed(1), his: m.trace.act };
  });
  // (a still whenever she has him: seen from beside the two of them)
  if (args.includes('--shots') && out.held && shots < 6) { await p.screenshot({ path: `shots/bosses-${shots++}.png` }); }
  if (!out.lizeAlive || !out.mahoAlive) break;
}
console.log(JSON.stringify(out, null, 1));
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
