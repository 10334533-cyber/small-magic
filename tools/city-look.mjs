// Shibuya (?map=shibuya), headless: how long it takes to be ready, how many pieces it is built of, stills from the
// crossing and from above it (shots/city-*.png), and the frame rate standing in it; then a Red into a tower, and what
// that does to the frames. Runs dist/ as served (npm run serve).
//   node tools/city-look.mjs [--url http://127.0.0.1:5550/]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const W = 1600, H = 900;
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
p.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text().slice(0, 300)); });
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  const f = { t: [], last: 0, on: false }; window.__frames = f;
  const tick = (now) => { if (f.on && f.last) f.t.push(now - f.last); f.last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
});
const t0 = Date.now();
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?nopad&map=shibuya`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 240000 });
console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's; pieces', await p.evaluate(() => window.lab.ruin?.counts?.pieces ?? window.lab.ruin?.stats?.pieces ?? JSON.stringify(Object.keys(window.lab.ruin ?? {})).slice(0, 300)));
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
const shot = (n) => p.screenshot({ path: `shots/city-${n}.png` });
const fps = async (label, ms = 3000) => { await ev(() => { window.__frames.t = []; window.__frames.on = true; }); await p.waitForTimeout(ms); const t = await ev(() => { window.__frames.on = false; return window.__frames.t; }); const s = [...t].sort((a, c) => a - c); console.log(label, (t.length / (ms / 1000)).toFixed(0), 'fps, median', s[s.length >> 1]?.toFixed(1), 'p95', s[Math.floor(s.length * 0.95)]?.toFixed(1), 'worst', s[s.length - 1]?.toFixed(1)); };
await ev(() => window.lab.teleport(0, -4, 20, 22));
await p.waitForTimeout(1500); await shot('crossing'); await fps('at the crossing');
await ev(() => window.lab.view([-40, 55, -60], [10, 5, 15])); await p.waitForTimeout(800); await shot('above');
await ev(() => window.lab.view([45, 4, -2], [20, 14, 25])); await p.waitForTimeout(800); await shot('109');
await ev(() => window.lab.view(null)); await ev(() => window.lab.teleport(0, -4, -20, 22));
await p.waitForTimeout(500); await shot('qfront');
// a Red into the screen tower
await ev(() => { window.lab.spells.select(6); window.lab.walker.pitch = -0.15; });
await p.waitForTimeout(300); await ev(() => window.lab.spells.press()); await p.waitForTimeout(150); await ev(() => window.lab.spells.release());
await fps('as it comes down', 3000); await shot('red');
if (args.includes('--wreck')) {
  // what is left hanging: a Hollow Purple through the screen tower, a Cleave across the corner one, Red into the station, and then the world at rest
  const float = async (label) => console.log(label, JSON.stringify(await ev(() => window.lab.ruin.floating())), 'asleep', await ev(() => window.lab.ruin.asleep));
  const aim = (x, y, z) => ev(([x, y, z]) => { const { lab } = window, e = lab.camera.position, d = new lab.THREE.Vector3(x, y, z).sub(e); lab.walker.yaw = Math.atan2(d.x, d.z); lab.walker.pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)); }, [x, y, z]);
  await ev(() => window.lab.view(null)); await ev(() => window.lab.teleport(0, 0, -20, 22)); await p.waitForTimeout(400);
  await aim(-29, 12, 29); await ev(() => window.lab.spells.select(9)); await p.waitForTimeout(300); await ev(() => window.lab.spells.press()); await p.waitForTimeout(2300); await aim(-29, 12, 29); await ev(() => window.lab.spells.release()); await p.waitForTimeout(3000);
  await float('after purple');
  await ev(() => { const { lab, lab: { THREE } } = window, eye = lab.camera.position.clone(), to = new THREE.Vector3(29, 10, -29).sub(eye), far = to.length(); to.normalize(); const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, 0.35); lab.spells.cleave.strike(eye, to.clone().addScaledVector(side, -12 / far).normalize(), to.clone().addScaledVector(side, 12 / far).normalize(), {}); });
  await p.waitForTimeout(4000); await float('after cleave');
  await aim(-31, 4, -29); await ev(() => window.lab.spells.select(6)); await p.waitForTimeout(200); await ev(() => window.lab.spells.press()); await p.waitForTimeout(150); await ev(() => window.lab.spells.release());
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(3000); await float(`rest ${(i + 1) * 3}s`); }
  await ev(() => window.lab.view([-10, 30, -45], [0, 5, 10])); await p.waitForTimeout(600); await shot('wreck');
}
if (args.includes('--blue')) {
  // Blue held by the screen tower and the station, let go, and the world at rest: what is left in the air
  const float = async (label) => console.log(label, JSON.stringify(await ev(() => window.lab.ruin.floating())), 'asleep', await ev(() => window.lab.ruin.asleep));
  await ev(() => window.lab.view(null)); await float('before');
  await ev(() => window.lab.teleport(-10, 10, -29, 29)); await p.waitForTimeout(300);
  await ev(() => { const { lab } = window; lab.walker.pitch = -0.1; lab.spells.select(5); lab.spells.press(); }); await p.waitForTimeout(4000); await ev(() => window.lab.spells.release());
  for (let i = 0; i < 7; i++) { await p.waitForTimeout(3000); await float(`after blue ${(i + 1) * 3}s`); }
  await ev(() => window.lab.view([-5, 35, 5], [-29, 10, 29])); await p.waitForTimeout(600); await shot('blue');
}
console.log('errors', errors.slice(0, 8));
await b.close();
