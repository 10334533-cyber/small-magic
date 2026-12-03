// The world-cutting slash, filmed: Mahoraga put before whoever plays (no ritual), the Cleave learned to its end, and
// the slash begun; every frame from a little before the cut is kept as a still, as whoever plays would see it.
//   node tools/worldslash-film.mjs [--url http://127.0.0.1:5550/] [--out shots/worldslash] [--far 18] [--before 1.1] [--after 2.6] [--side]
// Runs dist/ as served (npm run serve). The stills are made into a film with ffmpeg (see the end of the file).
import { mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), out = val('out', 'shots/worldslash'), far = Number(val('far', '18'));
// (--rate: stills to the second of the game's time: 120 is half speed when shown at 60. --jpg: stills as JPEG, quicker to take.)
const rate = Number(val('rate', '60')), jpg = args.includes('--jpg');
const before = Number(val('before', '1.1')), after = Number(val('after', '2.6')), W = Number(val('w', '1280')), H = Number(val('h', '720'));
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
// (a shader that does not compile is said on the console, not thrown: a black picture is not to be taken for a dark frame)
p.on('console', (m) => { const t = m.text(); if (/Shader Error|not compiled|program not valid/.test(t)) errors.push(t.slice(0, 600)); });
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 180000 });
const PX = Number(val('x', '10')), PZ = Number(val('z', '40'));
await p.evaluate(({ PX, PZ, far, side }) => {
  const { lab } = window, m = lab.mahoraga.wild;
  lab.summoner.clear(); lab.walker.place(PX, PZ, Math.PI);
  lab.third = true;
  m.trial({ x: PX, z: PZ - far }, 0); m.adapt.teach('slash', 4); m.still = true;
  lab.step(1 / 60, 20);
  if (side) lab.view([PX + 16, lab.ground(PX, PZ) + 5, PZ - far / 2 + 6], [PX, lab.ground(PX, PZ) + 2.4, PZ - far / 2]);
  m.force('worldcut');
}, { PX, PZ, far, side: args.includes('--side') });
// (he makes ready for 1.56 s: what of that is not wanted is gone through unseen)
const READY = 1.56, skip = Math.max(0, Math.round((READY - before) * 60));
await p.evaluate((n) => window.lab.step(1 / 60, n), skip);
const n = Math.round((before + after) * rate);
let cutAt = -1;
for (let i = 0; i < n; i++) {
  const post = await p.evaluate((rate) => { window.lab.step(1 / rate, 1); const o = window.lab.mahoraga.post; return o.on && o.mode > 0; }, rate);
  if (post && cutAt < 0) cutAt = i;
  await p.screenshot(jpg ? { path: `${out}/f_${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 94 } : { path: `${out}/f_${String(i).padStart(4, '0')}.png` });
}
console.log(`${n} stills in ${out}; the cut at still ${cutAt}`);
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
// ffmpeg -framerate 60 -i shots/worldslash/f_%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p worldslash.mp4
