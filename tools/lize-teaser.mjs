// Clean stills of Sister Lize for showing her off (shots/teaser-*.png, 2560 x 1440, nothing drawn over the picture):
// her coming, through the game's own eye; then moments of the fight, each from an eye put where it looks best: her
// cleaves, her in the air, her Vigil of Cinders standing and breaking, her bident, and what she does with it.
//   node tools/lize-teaser.mjs [summon,one,vigil,two,air] [width]
// Runs dist/ as served at http://127.0.0.1:5550/, headless and muted, with the clock stepped by hand.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const parts = (process.argv[2] ?? 'summon,one,vigil,two,air').split(',');
const W = Number(process.argv[3] ?? 2560), H = Math.round(W * 9 / 16);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const open = async () => {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto('http://127.0.0.1:5550/?capture&nopad&shot&noruin');
  await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready, null, { timeout: 180000 });
  await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
  await p.evaluate(() => {
    const L = window.lab;
    document.body.classList.remove('titled', 'blurred');
    L.teleport(10, 40, 10, 20); L.step(1 / 60, 30);
    window.T = {
      step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
      /** Steps until what she is at answers, or `max` frames; how many it took. */
      until(pred, max = 900) { let i = 0; while (!pred(L.lize.debug) && i++ < max) L.step(1 / 60, 1); return i; },
      /** Where things are: her (m), whoever called her (e), from her toward them (f), and across (r). */
      lay() { const m = L.lize.at, e = L.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1; return { m, e, f: [dx / l, dz / l], r: [-dz / l, dx / l], l }; },
      /** An eye by her: `back` toward them, `side` across, `up` over her feet; looking at her, `ty` up, `ts` across. */
      her(back, side, up, ty = 1.3, ts = 0) { const { m, f, r } = this.lay(); L.view([m.x + f[0] * back + r[0] * side, m.y + up, m.z + f[1] * back + r[1] * side], [m.x + r[0] * ts, m.y + ty, m.z + r[1] * ts]); L.step(1 / 600, 1); },
      /** An eye by them: `back` behind them (away from her), `side` across, `up` over their feet; looking at her, `ty` up. */
      you(back, side, up, ty = 1.3, mix = 0) { const { m, e, f, r } = this.lay(); L.view([e.x + f[0] * back + r[0] * side, e.y + up, e.z + f[1] * back + r[1] * side], [m.x + (e.x - m.x) * mix, m.y + ty + (e.y - m.y) * mix, m.z + (e.z - m.z) * mix]); L.step(1 / 600, 1); },
      /** An eye off to one side of the two of them, `far` off, looking at the middle of them. */
      both(far, up, along = 0, ty = 1.2) { const { m, e, f, r } = this.lay(), cx = (m.x + e.x) / 2, cy = (m.y + e.y) / 2, cz = (m.z + e.z) / 2; L.view([cx + r[0] * far + f[0] * along, cy + up, cz + r[1] * far + f[1] * along], [cx, cy + ty, cz]); L.step(1 / 600, 1); },
      /** She is before them, `far` off, and does nothing till she is told. */
      set(far = 6) { const f = L.walker.feet; L.lize.skip({ x: f.x + far, y: L.world.ground(f.x + far, f.z), z: f.z }, f); L.lize.still = true; L.step(1 / 60, 50); },
      /** Brought to half, and through taking up her bident. */
      two() { const l = L.lize; l.harm('blow', l.debug.life * 0.55); this.until((d) => d.two && !d.act.startsWith('ascend'), 600); l.still = true; L.step(1 / 60, 40); },
      go(kind) { L.lize.still = false; L.lize.force(kind); L.step(1 / 60, 1); L.lize.still = true; },
    };
  });
  return p;
};
const shot = async (p, name) => { await p.screenshot({ path: `shots/teaser-${name}.png` }); console.log('teaser-' + name); };
const ev = (p, f, a) => p.evaluate(f, a);

try {
  if (parts.includes('summon')) {
    // ---- her coming, as the game shows it ----
    const p = await open();
    await ev(p, () => {
      const L = window.lab;
      for (let i = 0; i < 14; i++) { L.spells.select(i); if (L.spells.selected === i && document.querySelectorAll('#spells .spell')[i]?.textContent === '=') break; }
      L.spells.press(); window.T.at = 0;
      window.T.to = (s) => { window.T.step(s - window.T.at); window.T.at = s; };
    });
    for (const [s, name] of [[4.5, 'summon-1-ash'], [5.2, 'summon-2-walk'], [7.2, 'summon-3-flame'], [7.75, 'summon-4-flame'], [8.35, 'summon-5-prayer'], [8.8, 'summon-6-alight'], [9.1, 'summon-7-fire'], [9.6, 'summon-8-fire'], [10.3, 'summon-9-open'], [11.3, 'summon-10-pose']]) { await ev(p, (s) => window.T.to(s), s); await shot(p, name); }
    await p.close();
  }
  if (parts.includes('one')) {
    // ---- as she is first: standing; a cleave traced through them; over them in the air ----
    const p = await open();
    await ev(p, () => { window.T.set(5.5); window.T.step(1.2); window.T.her(2.1, 0.9, 0.75, 1.42); }); await shot(p, 'one-1-stands');
    await ev(p, () => { window.T.her(1.25, -0.5, 1.5, 1.66); }); await shot(p, 'one-2-face');
    await ev(p, () => { const T = window.T; T.go('cleave'); T.step(0.42); T.you(3.2, 1.5, 1.7, 1.25); }); await shot(p, 'one-3-cleave-drawn');
    await ev(p, () => { const T = window.T; T.step(0.22); T.both(6.5, 1.4, 0.5); }); await shot(p, 'one-4-cleave-seam');
    await ev(p, () => { const T = window.T; T.step(0.2); T.both(6.5, 1.4, 0.5); }); await shot(p, 'one-5-cleave-cut');
    await ev(p, () => { const T = window.T; T.step(2.5); T.set(6); T.go('stations'); T.until((d) => d.stage === 'draw', 200); T.step(0.26); T.her(2.6, 1.3, 0.8, 1.35); }); await shot(p, 'one-6-station');
    await ev(p, () => { const T = window.T; T.step(0.14); T.you(3.4, -1.6, 1.8, 1.2); }); await shot(p, 'one-7-station-seam');
    await ev(p, () => { const T = window.T; T.step(3.5); T.set(7); T.go('skystep'); T.until((d) => d.stage === 'hang', 200); T.step(0.22); T.her(3.2, 1.6, -1.6, 1.3); }); await shot(p, 'one-8-sky');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'cut', 60); T.step(0.1); T.you(3.6, 1.8, 1.1, 1.2); }); await shot(p, 'one-9-sky-cleave');
    await ev(p, () => { const T = window.T; T.step(4); T.set(6); T.go('vault'); T.until((d) => d.stage === 'over', 200); T.step(0.36); T.you(4.5, 2.6, 0.9, 1.2); }); await shot(p, 'one-10-vault');
    await p.close();
  }
  if (parts.includes('vigil')) {
    // ---- her Vigil of Cinders: rising, standing, giving, gone ----
    const p = await open();
    await ev(p, () => { const T = window.T; T.set(7); T.go('vigil'); T.step(1.5); T.you(5, 2.2, 1.5, 6); }); await shot(p, 'vigil-1-rising');
    await ev(p, () => { const T = window.T; T.step(1.6); T.you(4.5, 2.4, 1.3, 4.5); }); await shot(p, 'vigil-2-stands');
    await ev(p, () => { const T = window.T; T.step(1.5); T.her(3.4, 1.6, 0.7, 3.4); }); await shot(p, 'vigil-3-her');
    await ev(p, () => { const T = window.T; T.you(1, 0.5, 1.6, 30); }); await shot(p, 'vigil-4-rose');
    await ev(p, () => { const T = window.T; T.you(9, 4, 2.2, 9); }); await shot(p, 'vigil-5-wide');
    await ev(p, () => { const T = window.T; T.step(7.5); T.you(6, 3, 1.6, 8); }); await shot(p, 'vigil-6-cracks');
    await ev(p, () => { const T = window.T; T.until((d) => d.vigil < 0.02, 900); T.step(0.25); T.you(6, 3, 1.6, 8); }); await shot(p, 'vigil-7-breaks');
    await ev(p, () => { const T = window.T; T.step(0.5); T.you(6, 3, 1.6, 8); }); await shot(p, 'vigil-8-glass');
    await ev(p, () => { const T = window.T; T.step(0.6); T.her(4, 2, 0.8, 3.5); }); await shot(p, 'vigil-9-glass-her');
    await p.close();
  }
  if (parts.includes('two')) {
    // ---- her bident: taken up; how she holds it; its point, its sweep, one after another ----
    const p = await open();
    await ev(p, () => { const T = window.T, l = window.lab.lize; T.set(5.5); l.harm('blow', l.debug.life * 0.55); T.step(1.5); T.her(3, 1.2, 0.6, 1.0); }); await shot(p, 'two-1-kneels');
    await ev(p, () => { const T = window.T; T.step(0.9); T.her(2.8, -1.1, 0.7, 1.2); }); await shot(p, 'two-2-draws');
    await ev(p, () => { const T = window.T; T.step(0.7); T.her(3.2, 1.3, 0.5, 1.3); }); await shot(p, 'two-3-drawn');
    await ev(p, () => { const T = window.T; T.until((d) => d.two && !d.act.startsWith('ascend'), 600); window.lab.lize.still = true; T.step(1.4); T.her(2.9, 1.5, 0.55, 1.15); }); await shot(p, 'two-4-holds');
    await ev(p, () => { const T = window.T; T.her(2.4, -1.6, 1.2, 1.2); }); await shot(p, 'two-5-holds');
    await ev(p, () => { const T = window.T; T.go('flurry'); T.step(0.37); T.both(4.6, 1.2, -0.6); }); await shot(p, 'two-6-flurry');
    await ev(p, () => { const T = window.T; T.step(0.75); T.her(3, 1.6, 0.7, 1.1); }); await shot(p, 'two-7-drawn-back');
    await ev(p, () => { const T = window.T; T.step(0.42); T.both(5, 1.2, 0); }); await shot(p, 'two-8-lunge');
    await ev(p, () => { const T = window.T; T.step(3); T.set(4); T.two(); T.go('sweep'); T.step(0.42); T.her(4.2, 1.2, 2.6, 0.9); }); await shot(p, 'two-9-sweep');
    await ev(p, () => { const T = window.T; T.step(3); T.set(8); T.two(); T.go('barrage'); T.step(1.3); T.you(3.4, 1.7, 1.7, 1.2); }); await shot(p, 'two-10-barrage');
    await ev(p, () => { const T = window.T; T.step(0.5); T.both(7, 1.6, 0); }); await shot(p, 'two-11-barrage');
    await p.close();
  }
  if (parts.includes('air')) {
    // ---- what she does with it in the air ----
    let p = await open();
    await ev(p, () => { const T = window.T; T.set(8); T.two(); T.go('plunge'); T.until((d) => d.stage === 'hang', 200); T.step(0.3); T.her(3.4, 1.5, -2.2, 1.3); }); await shot(p, 'air-1-plunge-hangs');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'fall', 60); T.step(0.07); T.you(4.2, 2.2, 0.8, 1.2); }); await shot(p, 'air-2-plunge-falls');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'out', 60); T.step(0.12); T.you(6, 3, 1.6, 1.0); }); await shot(p, 'air-3-plunge-lands');
    await ev(p, () => { const T = window.T; T.step(0.5); T.you(9, 4, 3.2, 0.6); }); await shot(p, 'air-4-plunge-ring');
    await ev(p, () => { const T = window.T; T.step(3); T.set(8); T.two(); T.go('skythrow'); T.until((d) => d.stage === 'draw', 200); T.step(0.3); T.her(3.2, -1.5, -1.4, 1.3); }); await shot(p, 'air-5-throw-drawn');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'fly', 60); T.step(0.07); T.you(4.5, 2.4, 1.0, 4, 0.3); }); await shot(p, 'air-6-throw-flies');
    await p.close();
    // (the taking of them on it: lifted; and borne across the sky)
    p = await open();
    await ev(p, () => { const T = window.T; T.set(6); T.two(); T.go('impale'); T.until((d) => d.stage === 'hold', 200); T.step(0.5); T.both(4.6, 0.9, 0, 1.6); }); await shot(p, 'air-7-taken');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'combo' && d.ph === 'carry', 200); T.step(0.1); T.both(8, 0.5, 0, 1.2); }); await shot(p, 'air-8-borne');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'combo' && d.ph === 'carry' && d.n === 1, 200); T.step(0.12); T.both(8, -0.5, 0, 1.2); }); await shot(p, 'air-9-borne-back');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'combo' && d.ph === 'carry' && d.n === 2, 200); T.step(0.1); T.both(7, -1.5, 0, 1.2); }); await shot(p, 'air-10-borne-up');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'combo' && d.ph === 'carry' && d.n === 4, 300); T.step(0.2); T.both(9, -3, 0, 1.2); }); await shot(p, 'air-11-down');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'after', 200); T.step(0.1); T.both(9, 2, 0, 1.2); }); await shot(p, 'air-12-ground');
    await p.close();
  }
} finally { await b.close(); }
