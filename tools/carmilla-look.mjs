// Carmilla, looked at in the game (headless): stood still before the eye from the front, the side, behind and at her
// face (shots/carmilla-*.png); her coming (--summon: stills of each beat); a whole hurried fight (--fight); the moves
// named, a few stills of each (--moves); and the Masquerade (--ball: the floor, the dancers, her among them, found).
//   node tools/carmilla-look.mjs [--url http://127.0.0.1:5553/] [--summon] [--fight --per 260] [--second] [--ball] [--moves claws,lunge,needles,rain,mist,flurry,crescent,bite]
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
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?nopad`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(640, 360);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
await ev(() => window.lab.teleport(10, 40, 10, 20));
await p.waitForFunction(() => window.lab.carmilla?.ready, null, { timeout: 60000 });
const state = () => ev(() => { const r = window.lab.carmilla; return JSON.stringify({ ...r.debug, you: +window.lab.summoner.life.toFixed(0) }); });
const shot = (name) => p.screenshot({ path: `shots/carmilla-${name}.png` });
// (the eye by whoever plays, looking at her; and the eye by her, looking at her)
const lookYou = (name, back, side, up) => ev(([back, side, up]) => { const { lab } = window, m = lab.carmilla.at, e = lab.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; lab.view([e.x + fx * back - fz * side, e.y + up, e.z + fz * back + fx * side], [(m.x + e.x) / 2, e.y + 1.2, (m.z + e.z) / 2]); }, [back, side, up]).then(() => p.waitForTimeout(120)).then(() => shot(name));
const look = (name, back, side, up, ty = 1.4) => ev(([back, side, up, ty]) => { const { lab } = window, m = lab.carmilla.at, e = lab.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l; lab.view([m.x + fx * back - fz * side, m.y + up, m.z + fz * back + fx * side], [m.x, m.y + ty, m.z]); }, [back, side, up, ty]).then(() => p.waitForTimeout(120)).then(() => shot(name));
const skip = (far = 7, still = true) => ev(([far, still]) => { const { lab } = window, f = lab.walker.feet; lab.carmilla.still = still; lab.carmilla.skip({ x: f.x + far, y: lab.world.ground(f.x + far, f.z), z: f.z }, f); }, [far, still]);

if (args.includes('--summon')) {
  await ev(() => { const { lab } = window, i = [...document.querySelectorAll('#spells .spell')].findIndex((e) => /Carmilla/.test(e.textContent ?? '') || e.dataset.key === 'carmilla'); lab.spells.select(lab.SPELLS ? lab.SPELLS.findIndex((s) => s.key === 'carmilla') : i); });
  const t0 = Date.now(), at = (s) => p.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - t0)));
  await ev(() => window.lab.spells.press());
  await at(1.6); await shot('s0-words');
  for (const [s, name] of [[3.2, 's1-pool'], [4.4, 's2-rising'], [5.6, 's3-risen'], [6.5, 's4-eyes'], [7.7, 's5-word'], [8.4, 's6-burst'], [9.0, 's7-pose'], [10.2, 's8-free']]) { await at(s); await shot(name); console.log(name, await state()); }
  await ev(() => window.lab.spells.release());
  for (let i = 0; i < 8; i++) { await p.waitForTimeout(700); console.log('fight', await state()); if (i % 3 === 2) await shot(`fight-${i}`); }
} else if (args.includes('--fight')) {
  // (the whole of it, hurried: she is hurt a little every moment, whoever plays is kept whole; what she does is printed, and stills taken)
  await skip(12, false);
  const per = Number(val('per', 260));
  for (let i = 0; i < Number(val('n', 90)); i++) {
    await p.waitForTimeout(650);
    await ev((per) => { const { lab } = window; lab.summoner.clear?.(); if (lab.carmilla.phase === 'fight') lab.carmilla.harm('slash', per, lab.carmilla.at); }, per);
    const st = await state(); console.log(i, st);
    if (i % 4 === 1) await lookYou(`fight-${String(i).padStart(2, '0')}`, 8, 5, 4);
    if (JSON.parse(st).phase === 'idle') break;
  }
} else if (args.includes('--ball')) {
  await skip(9, false);
  if (args.includes('--second')) { await ev(() => window.lab.carmilla.force('second')); await p.waitForTimeout(3600); }
  await ev(() => window.lab.carmilla.force('masquerade'));
  const wide = (name) => ev(() => { const { lab } = window, c = lab.carmilla.ball?.centre ?? lab.walker.feet, e = lab.walker.feet; lab.view([c.x - 20, c.y + 15, c.z - 24], [c.x, c.y + 1, c.z]); void e; }).then(() => p.waitForTimeout(120)).then(() => shot(name));
  const near = (name) => ev(() => { const { lab } = window, e = lab.walker.feet; lab.view([e.x - 5, e.y + 2.6, e.z - 6], [e.x + 3, e.y + 1.3, e.z + 3]); }).then(() => p.waitForTimeout(120)).then(() => shot(name));
  for (let i = 0; i < 22; i++) {
    await p.waitForTimeout(900);
    await ev(() => window.lab.summoner.clear?.());
    console.log(i, await state(), await ev(() => JSON.stringify(window.lab.carmilla.ball)));
    if (i === 1) await look('ball-call', 4.5, 1.5, 1.9, 1.4);
    if (i === 4) await wide('ball-floor');
    if (i === 6) await near('ball-near');
    if (i === 8) { await ev(() => { const { lab } = window, d = lab.carmilla.dancers.find((x) => x.her), e = lab.walker.feet; lab.view([d.at[0] - 3.2, d.at[1] + 1.9, d.at[2] - 2.4], [d.at[0], d.at[1] + 1.3, d.at[2]]); void e; }); await p.waitForTimeout(150); await shot('ball-her'); }
    if (i === 10 || i === 12 || i === 14) await lookYou(`ball-strike-${i}`, 7, 5, 4);
    if (i === 16) { await ev(() => window.lab.carmilla.force('found')); await p.waitForTimeout(350); await look('ball-found', 4.6, 1.6, 1.9, 1.2); }
    if (i === 18) await look('ball-after', 5.5, 2, 2.2, 1.3);
  }
} else {
  await skip(Number(val("far", -8)), true);
  await p.waitForTimeout(1500);
  if (args.includes('--second')) { await ev(() => window.lab.carmilla.force('second')); for (let i = 0; i < 6; i++) { await p.waitForTimeout(600); await look(`second-${i}`, 5.2, 1.8, 2.1, 1.5); } await p.waitForTimeout(800); }
  await look('front', 3.2, 0.6, 1.6, 1.2); await look('side', 0.2, 3.2, 1.5, 1.2); await look('back', -3.2, 0.8, 1.8, 1.3); await look('face', 0.9, 0.22, 1.86, 1.78); await look('wide', 5.5, 2.5, 2.6, 1.6);
  console.log('stood', await state());
  for (const k of (val('moves', '') ? val('moves', '').split(',') : [])) {
    await ev(() => window.lab.summoner.clear?.());
    // (each from the same place: she is stood there again, as she was left by the last)
    const two = await ev(() => window.lab.carmilla.debug.two);
    await skip(Number(val('far', -8)), true); if (two) { await ev(() => window.lab.carmilla.force('second')); await p.waitForTimeout(3200); } else await p.waitForTimeout(700);
    await ev((k) => window.lab.carmilla.force(k), k);
    for (let i = 0; i < Number(val('n', 9)); i++) { await p.waitForTimeout(Number(val('gap', 200))); await look(`${k}-${i}`, 3.4, 5.2, 2.3, 1.2); }
    console.log(k, await state());
    await p.waitForTimeout(1600);
  }
}
console.log('errors', errors.slice(0, 12));
await b.close();
