// Shibuya by night (?map=shibuya), headless: how long it takes to be ready, how many pieces it is built of, stills
// from the crossing, from above it, down an avenue, from a block far out and from over the whole of it
// (shots/city-*.png), and the frame rate standing at the crossing and far out; then a Red into a tower, and what
// that does to the frames. Runs dist/ as served (npm run serve).
//   node tools/city-look.mjs [--url http://127.0.0.1:5550/] [--wreck] [--blue] [--only stills]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { LOTS } from '../src/city.js';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const W = 1600, H = 900, only = val('only', '');
const lot = (name) => LOTS.find((l) => l.name === name);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !t.includes('404')) || /Shader Error|not compiled|program not valid/.test(t)) errors.push(t.slice(0, 700)); });
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  const f = { t: [], last: 0, on: false }; window.__frames = f;
  const tick = (now) => { if (f.on && f.last) f.t.push(now - f.last); f.last = now; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
});
const t0 = Date.now();
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?nopad&nosound&map=shibuya`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 400000 });
const ev = (f, a) => p.evaluate(f, a);
console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1), 's;', JSON.stringify(await ev(() => { const s = window.lab.ruin.structure, g = {}; for (const q of s.pieces) { const k = q.fixed ? 'fixed' : q.group === 'street' ? 'street' : q.group === 'earth' || q.group === 'ground' ? 'earth' : 'towers'; g[k] = (g[k] || 0) + 1; } return { pieces: s.pieces.length, drawn: window.lab.ruin.count, welds: s.welds.length, ...g }; })));
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const shot = (n) => p.screenshot({ path: `shots/city-${n}.png` });
const fps = async (label, ms = 3000) => { await ev(() => { window.__frames.t = []; window.__frames.on = true; }); await p.waitForTimeout(ms); const t = await ev(() => { window.__frames.on = false; return window.__frames.t; }); const s = [...t].sort((a, c) => a - c); console.log(label, (t.length / (ms / 1000)).toFixed(0), 'fps, median', s[s.length >> 1]?.toFixed(1), 'p95', s[Math.floor(s.length * 0.95)]?.toFixed(1), 'worst', s[s.length - 1]?.toFixed(1)); };
const view = async (eye, to, name) => { await ev(([e, t]) => window.lab.view(e, t), [eye, to]); await p.waitForTimeout(700); await shot(name); };
await ev(() => window.lab.teleport(0, -4, 26, 22));
await p.waitForTimeout(1500); await shot('crossing'); if (!only) await fps('at the crossing');
await view([-46, 60, -70], [8, 4, 12], 'above');
await view([40, 3.2, 4], [-60, 16, -10], 'street');
await view([8, 2.4, 60], [2, 9, -40], 'avenue');
await view([-150, 2.6, 118], [-80, 14, 150], 'block');
await view([120, 9, 80], [200, 30, 150], 'outer');
await view([-330, 190, -330], [0, 0, 0], 'whole');
await view([0, 230, 2], [0, 0, 0], 'plan');
await view([6, 38, 4], [-300, 34, -220], 'skyline');
await ev(() => window.lab.view(null));
if (!only) {
  await ev(() => window.lab.teleport(150, -4, 160, 22)); await p.waitForTimeout(1200); await shot('far'); await fps('far out');
  // a Red into the screen tower
  const q = lot('qfront');
  await ev(([x, z]) => { const { lab } = window; lab.teleport(0, -4, 0, 22); const e = lab.camera.position, d = new lab.THREE.Vector3(x, 14, z).sub(e); lab.walker.yaw = Math.atan2(d.x, d.z); lab.walker.pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)); lab.spells.select(6); }, [q.x, q.z]);
  await p.waitForTimeout(400); await ev(() => window.lab.spells.press()); await p.waitForTimeout(150); await ev(() => window.lab.spells.release());
  await fps('as it comes down', 3000); await shot('red');
}
const float = async (label) => console.log(label, JSON.stringify(await ev(() => window.lab.ruin.floating())), 'asleep', await ev(() => window.lab.ruin.asleep));
const aim = (x, y, z) => ev(([x, y, z]) => { const { lab } = window, e = lab.camera.position, d = new lab.THREE.Vector3(x, y, z).sub(e); lab.walker.yaw = Math.atan2(d.x, d.z); lab.walker.pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)); }, [x, y, z]);
if (args.includes('--wreck')) {
  // what is left hanging: a Hollow Purple through the screen tower, a Cleave across the corner one, Red into the station, and then the world at rest
  const q = lot('qfront'), c = lot('corner'), s = lot('station');
  await ev(() => window.lab.view(null)); await ev(() => window.lab.teleport(0, 0, 0, 22)); await p.waitForTimeout(400);
  await aim(q.x, 12, q.z); await ev(() => window.lab.spells.select(9)); await p.waitForTimeout(300); await ev(() => window.lab.spells.press()); await p.waitForTimeout(2300); await aim(q.x, 12, q.z); await ev(() => window.lab.spells.release()); await p.waitForTimeout(3000);
  await float('after purple');
  await ev(([x, z]) => { const { lab, lab: { THREE } } = window, eye = lab.camera.position.clone(), to = new THREE.Vector3(x, 10, z).sub(eye), far = to.length(); to.normalize(); const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, 0.35); lab.spells.cleave.strike(eye, to.clone().addScaledVector(side, -12 / far).normalize(), to.clone().addScaledVector(side, 12 / far).normalize(), {}); }, [c.x, c.z]);
  await p.waitForTimeout(4000); await float('after cleave');
  await aim(s.x, 4, s.z); await ev(() => window.lab.spells.select(6)); await p.waitForTimeout(200); await ev(() => window.lab.spells.press()); await p.waitForTimeout(150); await ev(() => window.lab.spells.release());
  for (let i = 0; i < 6; i++) { await p.waitForTimeout(3000); await float(`rest ${(i + 1) * 3}s`); }
  await view([-14, 34, 52], [0, 5, -10], 'wreck');
}
if (args.includes('--outer')) {
  // a Hollow Purple through the foot of a tower far out, one built four floors to a piece: how it comes down
  const t = LOTS.filter((l) => l.tier === 2 && l.n > 9 && l.n < 16).sort((a, c) => Math.hypot(a.x - 190, a.z - 40) - Math.hypot(c.x - 190, c.z - 40))[0], k = 1 - 40 / Math.hypot(t.x, t.z);
  await ev(() => window.lab.view(null)); await ev(([x, z]) => window.lab.teleport(x, 0, z, 22), [t.x * k, t.z * k]); await p.waitForTimeout(600);
  await aim(t.x, 5, t.z); await shot('outer-before');
  await ev(() => window.lab.spells.select(9)); await p.waitForTimeout(300); await ev(() => window.lab.spells.press()); await p.waitForTimeout(2300); await aim(t.x, 5, t.z); await ev(() => window.lab.spells.release());
  await p.waitForTimeout(1500); await shot('outer-1'); await fps('as the far one comes down', 3000); await shot('outer-2');
  await p.waitForTimeout(5000); await view([t.x * k - 10, 30, t.z * k + 30], [t.x, 8, t.z], 'outer-3');
  await float('far tower, after');
  console.log('of that tower:', JSON.stringify(await ev((name) => { const s = window.lab.ruin.structure, out = { bored: window.lab.ruin.bores, gone: {}, moved: {} }; s.pieces.forEach((q, i) => { if (q.group !== name || q.fixed) return; const b = s.bodies[i]?.position; if (!b) return; if (b[2] < -100) out.gone[q.role] = (out.gone[q.role] || 0) + 1; else if (Math.hypot(b[0] - q.pos[0], b[1] - q.pos[1], b[2] - q.pos[2]) > 0.5) out.moved[q.role] = (out.moved[q.role] || 0) + 1; }); return out; }, t.name)));
}
if (args.includes('--blue')) {
  // Blue held by the screen tower, let go, and the world at rest: what is left in the air
  const q = lot('qfront');
  await ev(() => window.lab.view(null)); await float('before');
  await ev(([x, z]) => window.lab.teleport(x * 0.45, 10, z * 0.45, 22), [q.x, q.z]); await p.waitForTimeout(300); await aim(q.x, 12, q.z);
  await ev(() => { const { lab } = window; lab.spells.select(5); lab.spells.press(); }); await p.waitForTimeout(4000); await ev(() => window.lab.spells.release());
  for (let i = 0; i < 7; i++) { await p.waitForTimeout(3000); await float(`after blue ${(i + 1) * 3}s`); }
  await view([q.x * 0.2, 35, q.z * 0.2], [q.x, 10, q.z], 'blue');
}
console.log('errors', errors.slice(0, 8));
await b.close();
