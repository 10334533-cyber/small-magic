// Lize in this game, headless: called with the spell on =, her coming (stills of each beat: shots/lize-*.png), and
// the fight, printed as it goes; then a Cleave through her (--cut), the Shrine (--domain), each of her moves (--moves).
//   node tools/lize-try.mjs [--url http://127.0.0.1:5550/] [--cut] [--domain] [--moves] [--close]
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
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
await p.goto(`${url}?nopad${val('map', '') ? '&map=' + val('map', '') : ''}`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
const state = () => ev(() => { const r = window.lab.lize; return { phase: r?.phase, life: r?.life?.toFixed(3), d: r?.debug, you: window.lab.summoner.life.toFixed(0) }; });
const shot = (n) => p.screenshot({ path: `shots/lize-${n}.png` });
await ev(() => window.lab.teleport(10, 40, 10, 20));
await p.waitForFunction(() => window.lab.lize?.ready, null, { timeout: 60000 });
const n = await ev(() => { const { lab } = window; for (let i = 0; i < 14; i++) { lab.spells.select(i); if (lab.spells.selected === i && document.querySelectorAll('#spells .spell')[i]?.textContent === '=') return i; } return -1; });
await ev((i) => window.lab.spells.select(i), n);
console.log('selected', n);
const t0 = Date.now(), at = (s) => p.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0)));
await ev(() => window.lab.spells.press());
await at(1.5); await shot('0-words');
await at(2.9); console.log(JSON.stringify(await state()));
// (the beats after the last word, at 2.4 s: the embers, her walking out of the ash, stopped, the flame, her hands closed, alight, her arms open, the pose)
for (const [s, name] of [[3.0, '1-embers'], [4.4, '2-walk'], [5.4, '3-stops'], [7.6, '4-flame'], [8.35, '5-closed'], [8.95, '6-alight'], [10.4, '7-open'], [11.6, '8-pose']]) { await at(s); await shot(name); console.log(name, JSON.stringify(await state())); }
await ev(() => window.lab.spells.release());
for (let i = 0; i < 12; i++) { await p.waitForTimeout(500); console.log('fight', (i + 1) * 0.5, JSON.stringify(await state())); if (i % 4 === 3) await shot(`fight-${i}`); }
if (args.includes('--close')) {
  await ev(() => { const { lab } = window, m = lab.lize.at, e = lab.camera.position, dx = m.x - e.x, dz = m.z - e.z, l = Math.hypot(dx, dz); lab.view([m.x - dx / l * 3, m.y + 1.6, m.z - dz / l * 3], [m.x, m.y + 1.2, m.z]); });
  await p.waitForTimeout(300); await shot('close');
}
if (args.includes('--moves')) {
  for (const k of (val('only', '') ? val('only', '').split(',') : ['ashstep', 'cleave', 'stations', 'vigil', 'punch', 'kick', 'dash', 'throw', 'snap', 'chain', 'burst', 'dive', 'flick', 'lance', 'fireworks'])) {
    await ev((k) => window.lab.lize.force(k), k);
    await p.waitForTimeout(k === 'fireworks' || k === 'vigil' ? 2500 : k === 'dive' || k === 'stations' ? 1300 : 500); await shot(`move-${k}`);
    await p.waitForTimeout(k === 'fireworks' ? 3000 : 1200);
    console.log(k, JSON.stringify(await state()));
  }
}
if (args.includes('--grab')) {
  // they jump: she takes them in the air, spins them, throws them down, and comes after them
  await ev(() => { const { lab } = window; lab.summoner.clear?.(); lab.walker.feet.y += 4; lab.walker.vel.y = 9; lab.walker.grounded = false; });
  for (let i = 0; i < 26; i++) { await p.waitForTimeout(200); if (i % 3 === 1) await shot(`grab-${String(i).padStart(2, '0')}`); console.log('grab', i, JSON.stringify(await state()), await ev(() => window.lab.lize.holding)); }
}
if (args.includes('--cut')) {
  await ev(() => {
    const { lab, lab: { THREE } } = window, at = lab.lize.at.clone(); at.y += 1.0;
    const eye = lab.camera.position.clone(), to = at.clone().sub(eye), far = to.length(); to.normalize();
    const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, 0.25);
    lab.spells.cleave.strike(eye, to.clone().addScaledVector(side, -3 / far).normalize(), to.clone().addScaledVector(side, 3 / far).normalize(), {});
  });
  for (let i = 0; i < 12; i++) { await p.waitForTimeout(200); if (i % 3 === 0) await shot(`cut-${i}`); console.log('cut', i, JSON.stringify(await state())); }
}
if (args.includes('--domain')) {
  await ev(() => { const { lab } = window; lab.spells.select(3); lab.spells.press(); });
  await p.waitForTimeout(400); await p.keyboard.press('Digit2');
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(250); if (i % 6 === 5) await shot(`domain-${i}`); if (i % 3 === 0) console.log('domain', i, JSON.stringify(await state())); }
  await ev(() => window.lab.spells.release());
}
console.log('fps-ish', await ev(() => window.lab.timings ? JSON.stringify(window.lab.timings).slice(0, 200) : ''));
console.log('errors', errors.slice(0, 12));
await b.close();
