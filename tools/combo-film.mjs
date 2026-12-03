// Mahoraga's strings once he has learned two things to their end, filmed: he is put before whoever plays (no ritual),
// two spells taught him to the end, and left to fight; every frame is kept as a still, seen from beside the two of them.
//   node tools/combo-film.mjs [--url http://127.0.0.1:5550/] [--iris each|last] [--secs 7] [--out shots/combo] [--plain] [--acts swing,flip,blink] [--third] [--cuts 2..5]
// (--cuts: how many cuts he throws as he goes over, before the cut itself; left out, as it falls.)
// (--third: seen as whoever plays sees it, from behind them, turned to him; else from beside the two of them.)
// (--acts: what he is made to begin each time he has nothing in hand, in turn: a string from a cut, going over in the air, being elsewhere of a sudden.)
// (--plain: nothing taught him, for comparing.) Runs dist/ as served (npm run serve). The stills are made into a film with ffmpeg.
import { mkdirSync, rmSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), iris = val('iris', 'last'), secs = Number(val('secs', '7')), out = val('out', `shots/combo-${iris}`);
const W = Number(val('w', '1280')), H = Number(val('h', '720')), acts = val('acts', 'swing').split(','), third = args.includes('--third');
// (--rate: stills to the second of the game's time: 120 is half speed when shown at 60. --jpg: stills as JPEG, quicker to take.)
// (--still: his mind stopped: he does only what he is made to. --stay: whoever plays is left where they are thrown, not put before him again.)
const rate = Number(val('rate', '60')), jpg = args.includes('--jpg'), far0 = Number(val('far', '0')), still = args.includes('--still'), stay = args.includes('--stay'), cuts = Number(val('cuts', '0'));
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { const t = m.text(); if (/Shader Error|not compiled|program not valid/.test(t)) errors.push(t.slice(0, 600)); });
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 180000 });
const PX = Number(val('x', '10')), PZ = Number(val('z', '40'));
await p.evaluate(({ PX, PZ, iris, plain, still, far0 }) => {
  const { lab } = window, m = lab.mahoraga.wild;
  lab.summoner.clear(); lab.walker.place(PX, PZ, Math.PI);
  m.trial({ x: PX, z: PZ - (far0 || 5) }, 0);
  if (!plain) { m.adapt.teach('fire', 4); m.adapt.teach('cold', 4); }
  m.iris = iris; m.still = still;
  window.__eye = null;
}, { PX, PZ, iris, plain: args.includes('--plain'), still, far0 });
const seen = [];
for (let i = 0; i < Math.round(secs * rate); i++) {
  const t = await p.evaluate(({ acts, third, rate, far0, stay, cuts }) => {
    const { lab } = window, m = lab.mahoraga.wild, P = lab.summoner, w = lab.walker.feet;
    // (made whole again when low, unless he has them; and they stay about: brought back if thrown far)
    if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; }
    // (as soon as he has nothing in hand they are before him again, and he begins another string: a cut, and what it runs on into)
    { const t0 = m.trace; window.__idle = t0.act ? 0 : (window.__idle ?? 0) + 1;
      if (window.__idle > 0.37 * rate && !P.held && !P.felled && lab.walker.grounded) {
        const what = acts[(window.__turn = (window.__turn ?? -1) + 1) % acts.length], far = far0 || (what === 'blink' ? 16 : what === 'flip' ? 8 : 4);
        if (!stay) lab.walker.place(t0.x + Math.sin(t0.yaw) * far, t0.z + Math.cos(t0.yaw) * far, t0.yaw + Math.PI);
        m.force(what, what === 'flip' && cuts ? { N: cuts } : {}); window.__idle = 0;
      } }
    lab.step(1 / rate, 1);
    const tr = m.trace, mid = [(tr.x + w.x) / 2, Math.max(tr.y, lab.ground(w.x, w.z)) + 2.6, (tr.z + w.z) / 2];
    // (seen from beside them, the eye coming after them smoothly)
    const dx = w.x - tr.x, dz = w.z - tr.z, l = Math.hypot(dx, dz) || 1, want = [mid[0] - (dz / l) * 13 + (dx / l) * 2, mid[1] + 2.2, mid[2] + (dx / l) * 13 + (dz / l) * 2];
    const e = window.__eye ??= { at: want.slice(), to: mid.slice() };
    for (let k = 0; k < 3; k++) { e.at[k] += (want[k] - e.at[k]) * 0.06 * 60 / rate; e.to[k] += (mid[k] - e.to[k]) * 0.12 * 60 / rate; }
    if (third) { lab.third = true; lab.view(); if (!P.locked) lab.walker.yaw = Math.atan2(tr.x - w.x, tr.z - w.z); } else lab.view(e.at, e.to);
    return { act: tr.act, n: tr.n, iris: tr.iris, fin: tr.finisher, marks: tr.marks, awake: tr.awake, life: P.life };
  }, { acts, third, rate, far0, stay, cuts });
  if (t.act && (!seen.length || seen[seen.length - 1].act !== t.act || seen[seen.length - 1].n !== t.n)) seen.push({ act: t.act, n: t.n, iris: t.iris, fin: t.fin, at: i });
  if (t.marks) seen.marked = (seen.marked ?? 0) + 1;
  await p.screenshot(jpg ? { path: `${out}/f_${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 94 } : { path: `${out}/f_${String(i).padStart(4, '0')}.png` });
}
console.log(`${Math.round(secs * rate)} stills in ${out} (iris ${iris}, ${rate} to the second)`);
console.log(seen.map((s) => `${(s.at / rate).toFixed(2)}:${s.act}${s.n ? `#${s.n}` : ''}${s.fin ? '!' : ''}${s.iris ? '*' : ''}`).join(' '), `| frames with a stroke in the air: ${seen.marked ?? 0}`);
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
