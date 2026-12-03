// The Penitent, looked at in the game (headless): stood still before the eye from the front, the side, behind and at his
// face (shots/penitent-look-*.png); his coming (--summon: stills of each beat); a whole hurried fight (--fight); then
// the moves named, a few stills of each.
//   node tools/penitent-look.mjs [--summon] [--fight --per 260] [--second] [--moves lash,lashes,spear,sweep,pounce,devour,hedge,claws,thicket]     (dist/ as served: npm run serve)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('response', (r) => { if (r.status() === 404) errors.push(`404 ${r.url()}`); });
p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
await p.goto('http://127.0.0.1:5550/?nopad');
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(640, 360);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
await ev(() => window.lab.teleport(10, 40, 10, 20));
await p.waitForFunction(() => window.lab.briar?.ready, null, { timeout: 60000 });
const state = () => ev(() => { const r = window.lab.briar; return JSON.stringify({ ...r.debug, you: +window.lab.summoner.life.toFixed(0) }); });
const shot = (name) => p.screenshot({ path: `shots/penitent-${name}.png` });
const lookYou = (name, back, side, up) => ev(([back, side, up]) => { const { lab } = window, m = lab.briar.at, e = lab.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; lab.view([e.x + fx * back - fz * side, e.y + up, e.z + fz * back + fx * side], [e.x - fx * 2, e.y + 1.6, e.z - fz * 2]); }, [back, side, up]).then(() => p.waitForTimeout(120)).then(() => shot(name));
const look = (name, back, side, up, ty = 1.4) => ev(([back, side, up, ty]) => { const { lab } = window, m = lab.briar.at, e = lab.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; lab.view([m.x + fx * back - fz * side, m.y + up, m.z + fz * back + fx * side], [m.x, m.y + ty, m.z]); }, [back, side, up, ty]).then(() => p.waitForTimeout(120)).then(() => shot(name));

if (args.includes('--summon')) {
  const n = await ev(() => { const { lab } = window, i = [...document.querySelectorAll('#spells .spell')].length - 1; lab.spells.select(i); return lab.spells.selected; });
  console.log('his medallion is', n);
  const t0 = Date.now(), at = (s) => p.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0)));
  await ev(() => window.lab.spells.press());
  await at(1.6); await shot('s0-words');
  for (const [s, name] of [[3.2, 's1-creep'], [4.0, 's2-breaks'], [4.9, 's3-rising'], [5.8, 's4-risen'], [6.6, 's5-canes'], [7.4, 's6-cracked'], [8.1, 's7-word'], [8.75, 's8-slam'], [9.3, 's9-landed'], [10.2, 's10-pose']]) { await at(s); await shot(name); console.log(name, await state()); }
  await ev(() => window.lab.spells.release());
  for (let i = 0; i < 14; i++) { await p.waitForTimeout(700); console.log('fight', await state()); if (i % 3 === 2) await shot(`fight-${i}`); }
} else if (args.includes('--fight')) {
  // (the whole of it, hurried: he is hurt a little every moment, whoever plays is kept whole; what he does is printed, and stills taken)
  await ev(() => { const { lab } = window, f = lab.walker.feet; lab.briar.skip({ x: f.x + 12, y: lab.world.ground(f.x + 12, f.z), z: f.z }, f); });
  const per = Number(val('per', 260));
  for (let i = 0; i < Number(val('n', 80)); i++) {
    await p.waitForTimeout(650);
    await ev((per) => { const { lab } = window; lab.summoner.clear?.(); if (lab.briar.phase === 'fight') lab.briar.harm('slash', per); }, per);
    const st = await state(); console.log(i, st);
    if (i % 4 === 1) await lookYou(`fight-${String(i).padStart(2, '0')}`, 8, 5, 4);
    if (JSON.parse(st).phase === 'idle') break;
  }
} else {
  await ev(() => { const { lab } = window, f = lab.walker.feet; lab.briar.still = true; lab.briar.skip({ x: f.x + 7, y: lab.world.ground(f.x + 7, f.z), z: f.z }, f); });
  await p.waitForTimeout(1500);
  if (args.includes('--second')) { await ev(() => window.lab.briar.force('second')); for (let i = 0; i < 7; i++) { await p.waitForTimeout(600); await look(`second-${i}`, 5.2, 1.8, 2.1, 1.5); } await p.waitForTimeout(800); }
  await look('front', 3.2, 0.6, 1.6, 1.2); await look('side', 0.2, 3.2, 1.5, 1.2); await look('back', -3.2, 0.8, 1.8, 1.3); await look('face', 0.95, 0.25, 1.82, 1.74); await look('wide', 5.5, 2.5, 2.6, 1.6);
  const far = Number(val('far', 0));
  for (const k of (val('moves', '') ? val('moves', '').split(',') : [])) {
    await ev(() => window.lab.summoner.clear?.());
    await ev((k) => window.lab.briar.force(k), k);
    const long = ['thicket', 'hedge', 'devour'].includes(k), f = far || (long ? 16 : 9);
    for (let i = 0; i < (long ? 14 : 8); i++) { await p.waitForTimeout(long ? 560 : 300); if (k === 'thicket') await lookYou(`${k}-${i}`, 20, 12, 12); else if (['hedge', 'spear', 'devour', 'lashes', 'lash'].includes(k)) await lookYou(`${k}-${i}`, 9, 7, 5.5); else await look(`${k}-${i}`, f, f * 0.45, 2.2 + f * 0.16, 1.4); }
    console.log(k, await state());
    await p.waitForTimeout(long ? 2500 : 1500);
  }
}
console.log('errors', errors.slice(0, 12));
await b.close();
