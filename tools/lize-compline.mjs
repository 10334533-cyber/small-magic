// Sister Lize's arrow (Compline), watched (headless, a frame at a time): the bow drawn, the arrow grown, loosed; where
// it comes down, how deep the ground is opened there, and what it took. Stills are kept (shots/lize-compline-NNN.png).
//   node tools/lize-compline.mjs            against whoever plays, who stands where they are
//   node tools/lize-compline.mjs --flee     ... who goes from there when it is set on them
//   node tools/lize-compline.mjs --him      Mahoraga is there, and has learned two of her things through: it is for him
//   [--close: the eye by her until it comes down] [--map shibuya] [--url http://127.0.0.1:5550/]                              (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), map = val('map', ''), him = args.includes('--him'), flee = args.includes('--flee'), close = args.includes('--close');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
await p.waitForFunction(() => window.lab?.lize?.ready && (window.lab?.mahoraga?.ready ?? true), null, { timeout: 400000 });
await p.evaluate((him) => {
  const { lab, lab: { THREE } } = window;
  lab.summoner.clear(); lab.walker.place(10, 46, Math.PI); lab.third = true;
  if (him) lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0);
  lab.lize.skip(new THREE.Vector3(18, lab.ground(18, 30), 30), new THREE.Vector3(him ? 4 : 10, 0, him ? 30 : 46));
  lab.step(1 / 60, 5);
  if (him) { const a = lab.mahoraga.wild.adapt; a.teach('ember', 4); a.teach('ash', 4); }
  else { lab.lize.harm('blast', 1900); lab.step(1 / 60, 420); lab.lize.still = true; lab.step(1 / 60, 30); lab.lize.still = false; lab.lize.force('compline'); }
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
  window.__g = { f: 0, log: [], was: '', life0: lab.summoner.life, most: lab.summoner.most, at: null, g0: null, lockedYou: 0, after: 0 };
}, him);
let shot = 0, out = null;
for (let f = 0; f < 60 * (him ? 70 : 9); f += 5) {
  out = await p.evaluate(({ him, flee, close }) => {
    const { lab } = window, g = window.__g, L = lab.lize.at, F = lab.walker.feet, M = him ? lab.mahoraga.entity : null;
    for (let i = 0; i < 5; i++) {
      // (gone from there as fast as they can go, when it is set on them)
      if (flee && lab.lize.debug.act.startsWith('compline') && g.f % 2 === 0) { const d = lab.lize.debug; if (d.set) lab.walker.place(F.x + 0.5, F.z + 0.5, 0); }
      lab.step(1 / 60, 1); g.f++;
      const d = lab.lize.debug, key = `${d.act.split(' ')[0]}/${d.stage}${him ? `/${d.foe}/${M.alive ? 'he lives' : 'he is gone'}` : ''}`;
      if (key !== g.was) { g.was = key; g.log.push(`${g.f}:${key}`); }
      if (d.pyre && !g.at) { g.at = d.pyre; g.g0 = d.pyre[3]; }
      if (g.at) g.after++;
      if (lab.mahoraga?.locked || lab.lize.locked) g.lockedYou++;
      // (the eye: off to one side of her and of where it is aimed, far enough back to have both)
      const tx = g.at ? g.at[0] : (him ? M.pos.x : F.x), tz = g.at ? g.at[2] : (him ? M.pos.z : F.z), mx = (L.x + tx) / 2, mz = (L.z + tz) / 2, dx = tx - L.x, dz = tz - L.z, l = Math.hypot(dx, dz) || 1, R = Math.max(13, l * 0.75 + 8);
      if (him) { g.eye = g.eye ?? [M.pos.x, M.pos.y, M.pos.z]; if (!g.at) g.eye = [M.pos.x, M.pos.y, M.pos.z]; lab.view([g.eye[0] + 12, g.eye[1] + 5.5, g.eye[2] + 10], [g.eye[0], g.eye[1] + 2.6, g.eye[2]]); }
      else if (close && !g.at) lab.view([L.x - (dz / l) * 5.2 + (dx / l) * 3.2, L.y + 1.9, L.z + (dx / l) * 5.2 + (dz / l) * 3.2], [L.x + (dx / l) * 0.9, L.y + 1.25, L.z + (dz / l) * 0.9]);
      else lab.view([mx - (dz / l) * R, L.y + 5, mz + (dx / l) * R], [mx, L.y + 1.5, mz]);
    }
    const d = lab.lize.debug;
    return { act: d.act.split(' ')[0], stage: d.stage, after: g.after, show: d.act.startsWith('compline') || g.at != null };
  }, { him, flee, close });
  if (out.show && shot < 90) await p.screenshot({ path: `shots/lize-compline-${String(shot++).padStart(3, '0')}.png` });
  if (out.after > 60 * (him ? 5 : 3)) break;
}
const g = await p.evaluate((him) => {
  const { lab } = window, g = window.__g;
  g.took = Math.round(100 * (g.life0 - lab.summoner.life) / g.most);
  if (g.at) g.dug = +(g.g0 - lab.world.ground(g.at[0], g.at[2])).toFixed(2);
  if (him) { g.he = { alive: lab.mahoraga.entity.alive, phase: lab.mahoraga.wild.phase }; g.kept = localStorage.getItem('small-magic.mahoraga'); }
  return g;
}, him);
console.log(g.log.join(' > '));
console.log(`it came down at ${g.at ? g.at.slice(0, 3).map((x) => x.toFixed(1)).join(', ') : 'nowhere'} | the ground is ${g.dug ?? '?'} m lower there | whoever plays took ${g.took}% | frames their feet were kept: ${g.lockedYou}${him ? ` | he: ${JSON.stringify(g.he)} | kept: ${g.kept}` : ''}`);
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
