// Mahoraga cut apart and put together, looked at (headless, a frame at a time). What should be seen: nothing of him
// goes to nothing; each piece that lay on the ground comes to the part that is still him, wherever he has gone, and
// is set on it; with no part of him still him (the Shrine) the pieces come to the greatest of them and it stands up.
// Stills are kept (shots/mend-<scene>-NN.png); what is written out: how many pieces, whether any was ever hidden or
// made small, and when each was set on him.
//   node tools/mahoraga-mend.mjs [--only waist,three,arm,shrine] [--still] [--url http://127.0.0.1:5550/]
// (--still: his mind stopped, so he stands where he was cut. dist/ as served: npm run serve)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), only = val('only', 'waist,three,arm,shrine').split(','), still = args.includes('--still');
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 400000 });
const ev = (f, a) => p.evaluate(f, a);
const PX = 10, PZ = 40;
await ev(() => { const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide); });

const set = (far) => ev(({ PX, PZ, far, still }) => {
  const { lab } = window, m = lab.mahoraga.wild;
  lab.summoner.clear(); lab.walker.place(PX, PZ, Math.PI); lab.walker.flying = false;
  m.trial({ x: PX, z: PZ - far }, 0); m.still = still; lab.step(1 / 60, 30);
}, { PX, PZ, far, still });
/** A Cleave through him: `cy` of the way up him, leaning `tilt`. */
const cleave = (cy, tilt) => ev(({ cy, tilt }) => {
  const { lab, lab: { THREE } } = window, m = lab.mahoraga.wild, t = m.trace, at = new THREE.Vector3(t.x, t.y + 5.9 * cy, t.z);
  const w = lab.walker.feet, eye = new THREE.Vector3(w.x, w.y + 1.6, w.z), to = at.clone().sub(eye), far = to.length(); to.normalize();
  const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, tilt);
  const d0 = to.clone().addScaledVector(side, -4 / far).normalize(), d1 = to.clone().addScaledVector(side, 4 / far).normalize();
  const n = new THREE.Vector3().crossVectors(d0, d1).normalize(), e2 = new THREE.Vector3().crossVectors(n, d0).normalize();
  return m.sunder({ eye, n, e1: d0, e2, theta: Math.atan2(d1.dot(e2), d1.dot(d0)), reach: far + 6 }, 'slash', 200);
}, { cy, tilt });
/** n frames, seen from beside him and what lies of him; what the pieces are doing. */
const run = (n, each) => ev(({ n, each }) => {
  const { lab } = window, m = lab.mahoraga.wild, out = [];
  // eslint-disable-next-line no-new-func
  const f = each ? new Function('lab', each) : null;
  for (let i = 0; i < n; i++) {
    f?.(lab); lab.summoner.clear(); lab.step(1 / 60, 1);
    const t = m.trace, off = t.pieces.filter((q) => !q.live);
    out.push({ cut: t.cut, x: t.x, y: t.y, z: t.z, n: t.pieces.length, on: off.filter((q) => q.on).length, hid: off.filter((q) => !q.seen).length, small: off.filter((q) => q.s < 0.99).length, far: Math.max(0, ...off.map((q) => q.far)), act: t.act });
  }
  return out;
}, { n, each });
const look = (wide) => ev((wide) => { const { lab } = window, t = lab.mahoraga.wild.trace; lab.view([t.x + wide, t.y + 3.2, t.z], [t.x, t.y + 2.4, t.z]); }, wide);

const scenes = {
  waist: async () => { await set(8); return [await cleave(0.5, 0.2)]; },
  arm: async () => { await set(8); return [await cleave(0.78, 1.1)]; },
  three: async () => { await set(8); const a = await cleave(0.62, 0.3); await run(14); const b2 = await cleave(0.25, -0.2); await run(12); const c = await cleave(0.8, 1.2); return [a, b2, c]; },
  shrine: async () => { await set(8); return ['the Shrine about him']; },
};
for (const name of only) {
  if (!scenes[name]) continue;
  const cut = await scenes[name]();
  const shrine = name === 'shrine' ? 'const t = lab.mahoraga.wild.trace; if ((window.__sh = (window.__sh ?? 0) + 1) < 110) lab.mahoraga.wild.shrine({ x: t.x, y: t.y, z: t.z }, 30);' : null;
  if (shrine) await ev(() => { window.__sh = 0; });
  let frames = [], shots = 0, hid = 0, small = 0, most = 0, was = 0; const set2 = [];
  for (let i = 0; i < 150; i++) {
    const part = await run(2, shrine); frames = frames.concat(part);
    const f = part.at(-1);
    hid += part.filter((q) => q.hid).length; small += part.filter((q) => q.small).length; most = Math.max(most, ...part.map((q) => q.n));
    for (const q of part) if (q.on > was) { set2.push(`${q.cut}`); was = q.on; }
    if (f.cut < 0 && frames.length > 40) break;
    // (a still now and then while he lies; every other frame or so while he is put together)
    const mending = frames.length > 4 && (was > 0 || part.some((q) => q.on > 0) || (i % 6 === 0));
    if (mending || f.far > 0) { if (i % (was > 0 || f.cut > 1.25 ? 1 : 8) === 0) { await look(Math.min(22, 9 + f.far * 0.45)); frames = frames.concat(await run(1, shrine)); await p.screenshot({ path: `shots/mend-${name}-${String(shots++).padStart(2, '0')}.png` }); } }
  }
  const end = frames.at(-1);
  console.log(`${name.padEnd(8)} cut: ${cut.join(', ')} | pieces at most ${most} | frames a piece was hidden ${hid}, made small ${small} | set on him at (his time cut): ${set2.join(', ') || 'none'} | whole after ${end.cut < 0 ? (frames.length / 60).toFixed(2) + ' s' : 'never'} | ${shots} stills`);
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
