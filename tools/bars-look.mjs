// The bars, looked at (headless): Mahoraga called to their side, then Sister Lize and Gilgamesh both against them, and
// the wild Mahoraga as well if asked. What should be seen: their own Mahoraga's name, life and what he has learned
// under their own life at the top left; and at the foot of the view one bar for each that is against them, one over
// another, none on another. Stills are kept (shots/bars-N.png), and where each bar is is written out.
//   node tools/bars-look.mjs [--wild] [--url http://127.0.0.1:5550/]                 (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), wild = args.includes('--wild');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { try { localStorage.setItem('small-magic.mahoraga', JSON.stringify({ tamed: true, ritual: false })); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.lize?.ready && window.lab?.mahoraga?.ready && window.lab?.king?.ready, null, { timeout: 400000 });
await p.evaluate(() => { const { lab } = window; lab.summoner.clear(); lab.walker.place(10, 46, Math.PI); lab.third = true; lab.step(1 / 60, 5); });
// (he is called to their side: a few frames at a time)
let got = false;
for (let i = 0; i < 220 && !got; i++) got = await p.evaluate(() => { const { lab } = window, him = lab.mahoraga.ally; for (let k = 0; k < 6 && him.phase !== 'ally'; k++) { him.hold(him.phase === 'idle' || him.phase === 'ritual', 1 / 60, 1 / 60, lab.walker.feet, lab.walker.yaw, null); lab.step(1 / 60, 1); } return him.phase === 'ally'; });
await p.evaluate(() => { const { lab } = window, him = lab.mahoraga.ally; him.hold(false, 1 / 60, 1 / 60, lab.walker.feet, lab.walker.yaw, null); lab.step(1 / 60, 30); });
const where = () => p.evaluate(() => ['mylife', 'ma', 'mh', 'lz', 'kg'].map((id) => { const el = document.getElementById(id); if (!el) return `${id}: none`; const r = el.getBoundingClientRect(), on = el.classList.contains('on'); return `${id}${on ? '' : ' (off)'}: ${Math.round(r.top)}..${Math.round(r.bottom)}`; }).join(' | '));
const over = () => p.evaluate(() => { const els = ['mh', 'lz', 'kg'].map((id) => document.getElementById(id)).filter((el) => el?.classList.contains('on')).map((el) => el.getBoundingClientRect()); let n = 0; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) if (els[i].top < els[j].bottom - 1 && els[j].top < els[i].bottom - 1) n++; return n; });
console.log(got ? 'he came' : 'he did not come', '|', await where());
await p.screenshot({ path: 'shots/bars-0.png' });
// (she is there; then he is; and theirs has been shown some of what she does)
await p.evaluate(() => { const { lab, lab: { THREE } } = window, f = lab.walker.feet; lab.lize.skip(new THREE.Vector3(f.x + 6, lab.ground(f.x + 6, f.z - 16), f.z - 16), f); const a = lab.mahoraga.ally.adapt; a.teach('ember', 4); a.teach('bident', 2); a.teach('ash', 1); });
for (let i = 0; i < 12; i++) await p.evaluate(() => { const { lab } = window; lab.summoner.clear(); lab.step(1 / 60, 10); });
console.log('Lize:', await where(), '| bars on one another:', await over());
await p.screenshot({ path: 'shots/bars-1.png' });
await p.evaluate(() => { const { lab, lab: { THREE } } = window, f = lab.walker.feet; lab.king.skip(new THREE.Vector3(f.x - 8, lab.ground(f.x - 8, f.z - 14), f.z - 14), f); });
for (let i = 0; i < 12; i++) await p.evaluate(() => { const { lab } = window; lab.summoner.clear(); lab.step(1 / 60, 10); });
console.log('Lize and Gilgamesh:', await where(), '| bars on one another:', await over());
await p.screenshot({ path: 'shots/bars-2.png' });
if (wild) {
  await p.evaluate(() => { const { lab } = window, f = lab.walker.feet; lab.mahoraga.wild.trial({ x: f.x + 2, z: f.z - 22 }, 0); });
  for (let i = 0; i < 14; i++) await p.evaluate(() => { const { lab } = window; lab.summoner.clear(); lab.step(1 / 60, 10); });
  console.log('and the wild one:', await where(), '| bars on one another:', await over());
  await p.screenshot({ path: 'shots/bars-3.png' });
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
