// Mahoraga in this game, headless: called with the Ten Shadows (the spell on -), and what happens, printed as it goes,
// with stills (shots/mahoraga-*.png). Then a Cleave drawn through him, and his mending.
//   node tools/mahoraga-try.mjs [--url http://127.0.0.1:5550/] [--cut] [--domain]
// Runs dist/ as served (npm run serve).
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/');
const W = 1280, H = 720;
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?nopad`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
const state = () => ev(() => { const m = window.lab.mahoraga; return { phase: m?.phase, life: m?.life?.toFixed(3), d: m?.debug && { act: m.debug.act, state: m.debug.state, dist: m.debug.dist, out: m.debug.out } }; });
const shot = (n) => p.screenshot({ path: `shots/mahoraga-${n}.png` });
await ev(() => window.lab.teleport(10, 40, 10, 20));
await p.waitForFunction(() => window.lab.mahoraga?.ready, null, { timeout: 60000 });
const idx = await ev(() => window.lab.spells && [...Array(20).keys()].find((i) => { window.lab.spells.select(i); return window.lab.spells.selected === i && document.querySelector('#spells') && true; }));
await ev(() => { const { lab } = window; const n = 10; lab.spells.select(n); });
console.log('selected', await ev(() => window.lab.spells.selected), idx);
await ev(() => window.lab.spells.press());
for (let i = 0; i < 10; i++) { await p.waitForTimeout(500); console.log((i + 1) * 0.5, JSON.stringify(await state())); if (i === 5) await shot('words'); }
await ev(() => window.lab.spells.release());
for (let i = 0; i < 16; i++) { await p.waitForTimeout(500); const s = await state(); console.log('after', (i + 1) * 0.5, JSON.stringify(s)); if (i === 3) await shot('rise'); if (i === 9) await shot('turn'); }
await shot('fight');
if (args.includes('--cut')) {
  // a Cleave of theirs straight through him, across at his waist (or `--cutY` up his height, 0 to 1; `--tilt` radians)
  const cy = Number(val('cutY', '0.45')), tilt = Number(val('tilt', '0.25'));
  // (how far he has learned the Cleave before it: --level 0 to 4)
  await ev((n) => window.lab.mahoraga.adapt.teach('slash', n), Number(val('level', '0')));
  await ev(({ cy, tilt }) => {
    const { lab, lab: { THREE } } = window, m = lab.mahoraga, at = m.at.clone(); at.y += 5.9 * cy;
    const eye = lab.camera.position.clone(), to = at.clone().sub(eye), far = to.length(); to.normalize();
    const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, tilt);
    const d0 = to.clone().addScaledVector(side, -4 / far).normalize(), d1 = to.clone().addScaledVector(side, 4 / far).normalize();
    lab.spells.cleave.strike(eye, d0, d1, {});
  }, { cy, tilt });
  // (looked at from beside, close: --close)
  if (args.includes('--close')) await ev(() => { const { lab } = window, m = lab.mahoraga.at, e = lab.camera.position, dx = m.x - e.x, dz = m.z - e.z, l = Math.hypot(dx, dz); lab.view([m.x - dz / l * 11 - dx / l * 3, m.y + 3.2, m.z + dx / l * 11 - dz / l * 3], [m.x, m.y + 2.4, m.z]); });
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(220); if (i % 2 === 0) await shot(`cut${val('level', '0')}-${String(i).padStart(2, '0')}`); console.log('cut', i, JSON.stringify(await state()), await ev(() => window.lab.mahoraga.sundered)); }
}
if (args.includes('--domain')) {
  // the Shrine (Domain, then 2), cast over where they stand, while he comes on through it
  await ev(() => { const { lab } = window; lab.spells.select(3); lab.spells.press(); });
  await p.waitForTimeout(400);
  await p.keyboard.press(val('shrine', 'Digit2'));
  await ev(() => { const { lab } = window, m = lab.mahoraga.at, e = lab.camera.position, dx = m.x - e.x, dz = m.z - e.z, l = Math.hypot(dx, dz); lab.view([m.x - dz / l * 10 - dx / l * 4, m.y + 3.5, m.z + dx / l * 10 - dz / l * 4], [m.x, m.y + 2.6, m.z]); });
  for (let i = 0; i < 24; i++) {
    await p.waitForTimeout(400);
    await ev(() => { const { lab } = window, m = lab.mahoraga.at, e = lab.camera.position, dx = m.x - e.x, dz = m.z - e.z, l = Math.hypot(dx, dz) || 1; lab.view([m.x - dz / l * 10, m.y + 3.5, m.z + dx / l * 10], [m.x, m.y + 2.6, m.z]); });
    if (i % 3 === 0) await shot(`dom-${String(i).padStart(2, '0')}`);
    console.log('dom', i, JSON.stringify(await state()), await ev(() => window.lab.domain?.phase ?? window.lab.spells.domain?.phase));
  }
  await ev(() => window.lab.spells.release());
}
console.log('errors', errors.slice(0, 12));
await b.close();
