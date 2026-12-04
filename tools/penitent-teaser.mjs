// Clean stills of the Penitent for showing him off (shots/teaser-penitent-*.png, 2560 x 1440, nothing drawn over the
// picture): as he stands, his hands joined and the briar over him; his face; a cane thrown; with the briar out of him
// as it will; and the Thicket coming up.
//   node tools/penitent-teaser.mjs [stands,two,garden,hero,melee,post,thicket] [width] [aspect, as 16:9 or 4:5] [a word put in the files' names]
// Runs dist/ as served at http://127.0.0.1:5550/, headless and muted, with the clock stepped by hand.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const parts = (process.argv[2] ?? 'stands,two,garden,thicket').split(',');
const [aw, ah] = (process.argv[4] ?? '16:9').split(':').map(Number), tag = process.argv[5] ? `${process.argv[5]}-` : '';
const W = Number(process.argv[3] ?? 2560), H = Math.round(W * ah / aw), tall = ah > aw;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const open = async (x = 10, z = 40) => {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto('http://127.0.0.1:5550/?capture&nopad&shot&noruin');
  await p.waitForFunction(() => window.lab?.ready && window.lab.briar?.ready, null, { timeout: 180000 });
  await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
  await p.evaluate(([x, z]) => {
    const L = window.lab;
    document.body.classList.remove('titled', 'blurred');
    L.teleport(x, z, x, z - 20); L.step(1 / 60, 30);
    window.T = {
      step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
      until(pred, max = 900) { let i = 0; while (!pred(L.briar.debug) && i++ < max) L.step(1 / 60, 1); return i; },
      lay() { const m = L.briar.at, e = L.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1; return { m, e, f: [dx / l, dz / l], r: [-dz / l, dx / l], l }; },
      /** An eye by him: `back` toward them, `side` across, `up` over his feet; looking at him, `ty` up, `ts` across. */
      him(back, side, up, ty = 1.3, ts = 0) { const { m, f, r } = this.lay(); L.view([m.x + f[0] * back + r[0] * side, m.y + up, m.z + f[1] * back + r[1] * side], [m.x + r[0] * ts, m.y + ty, m.z + r[1] * ts]); L.step(1 / 600, 1); },
      /** An eye by them: `back` behind them (away from him), `side` across, `up` over their feet; looking at him, `ty` up. */
      you(back, side, up, ty = 1.3, mix = 0) { const { m, e, f, r } = this.lay(); L.view([e.x + f[0] * back + r[0] * side, e.y + up, e.z + f[1] * back + r[1] * side], [m.x + (e.x - m.x) * mix, m.y + ty + (e.y - m.y) * mix, m.z + (e.z - m.z) * mix]); L.step(1 / 600, 1); },
      /** He is before them, `far` off, and does nothing till he is told. */
      set(far = 6) { const f = L.walker.feet; L.briar.skip({ x: f.x + far, y: L.world.ground(f.x + far, f.z), z: f.z }, f); L.briar.still = true; L.step(1 / 60, 90); },
      two() { L.briar.force('second'); this.until((d) => d.two && !d.act.startsWith('ascend'), 600); L.briar.still = true; L.step(1 / 60, 60); },
      go(kind, o = {}) { L.briar.still = false; L.briar.force(kind, o); L.step(1 / 60, 1); L.briar.still = true; },
      /** Whoever plays, put `far` before him (the change throws them back). */
      near(far) { const m = L.briar.at; L.teleport(m.x - far, m.z, m.x, m.z); L.summoner.clear(); L.step(1 / 60, 12); },
    };
  }, [x, z]);
  return p;
};
const shot = async (p, name) => { await p.screenshot({ path: `shots/teaser-penitent-${tag}${name}.png` }); console.log(`teaser-penitent-${tag}${name}`); };
const ev = (p, f, a) => p.evaluate(f, a);

try {
  if (parts.includes('stands')) {
    // ---- as he is first: his hands joined, his head down, the briar over him ----
    const p = await open();
    await ev(p, () => { const T = window.T; T.set(6); T.step(1.5); T.him(3.3, 1.5, 0.55, 1.65); }); await shot(p, 'stands-1-low');
    await ev(p, () => { window.T.him(4.6, -2.2, 0.9, 1.7); }); await shot(p, 'stands-2-wide');
    await ev(p, () => { window.T.him(1.05, 0.42, 1.7, 1.72); }); await shot(p, 'stands-3-face');
    await ev(p, () => { window.T.him(-3.2, 1.6, 1.5, 1.6); }); await shot(p, 'stands-4-back');
    await ev(p, () => { const T = window.T; T.go('lashes'); T.step(0.52); T.you(3.4, 1.8, 1.5, 1.4); }); await shot(p, 'stands-5-lash');
    await ev(p, () => { const T = window.T; T.step(0.2); T.him(5.5, 3.4, 1.0, 1.6); }); await shot(p, 'stands-6-lash');
    await p.close();
  }
  if (parts.includes('two')) {
    // ---- with the briar out of him as it will: six canes, every rose alight ----
    const p = await open();
    await ev(p, () => { const T = window.T; T.set(6); T.go('second'); T.step(1.32); T.him(4.4, 1.8, 0.6, 1.7); }); await shot(p, 'two-1-bursts');
    await ev(p, () => { const T = window.T; T.step(0.25); T.him(4.8, -2.0, 0.7, 1.9); }); await shot(p, 'two-2-petals');
    await ev(p, () => { const T = window.T; T.until((d) => d.two && !d.act.startsWith('ascend'), 600); window.lab.briar.still = true; T.step(1.2); T.him(3.9, 1.7, 0.5, 1.8); }); await shot(p, 'two-3-stands');
    await ev(p, () => { window.T.him(5.4, -2.6, 0.8, 2.0); }); await shot(p, 'two-4-wide');
    await ev(p, () => { const T = window.T; T.go('claws'); T.step(0.42); T.him(3.0, 2.2, 1.0, 1.2); }); await shot(p, 'two-5-claws');
    await p.close();
  }
  if (parts.includes('garden')) {
    // ---- his garden, the Enclosed Garden: rising; standing; its rose; him under it ----
    const p = await open();
    await ev(p, () => { const T = window.T; T.set(9); T.go('garden'); T.step(1.7); T.him(5.5, 2.2, 0.6, 3.2); }); await shot(p, 'garden-1-rising');
    await ev(p, () => { const T = window.T; T.step(2.6); T.him(4.4, 1.9, 0.5, 2.7); }); await shot(p, 'garden-2-him');
    await ev(p, () => { const T = window.T; T.you(4.5, 2.4, 1.3, 5); }); await shot(p, 'garden-3-stands');
    await ev(p, () => { const T = window.T; T.you(1, 0.5, 1.6, 30); }); await shot(p, 'garden-4-rose');
    await ev(p, () => { const T = window.T; T.step(1.6); T.you(10, 5, 3, 7); }); await shot(p, 'garden-5-wide');
    await ev(p, () => { const T = window.T; T.him(3.4, -1.5, 0.45, 2.3); }); await shot(p, 'garden-6-low');
    await p.close();
  }
  if (parts.includes('hero')) {
    // ---- the ones to show first: him, close; and him in his garden with the briar out as it will ----
    let p = await open();
    await ev(p, () => { const T = window.T; T.set(6); T.step(2.5); T.him(2.5, 1.25, 1.3, 1.6); }); await shot(p, 'hero-1-portrait');
    await ev(p, () => { window.T.him(3.6, -1.9, 1.15, 1.75); }); await shot(p, 'hero-2-stands');
    await p.close();
    p = await open();
    await ev(p, () => { const T = window.T; T.set(8); T.two(); T.go('garden'); T.step(4.8); T.him(4.3, 2.0, 1.05, 2.35); }); await shot(p, 'hero-3-garden');
    await ev(p, () => { window.T.him(6.4, -3.0, 1.15, 3.1); }); await shot(p, 'hero-4-garden-wide');
    await ev(p, () => { window.T.him(2.7, 1.2, 1.2, 1.75); }); await shot(p, 'hero-5-garden-close');
    await ev(p, () => { const T = window.T; T.go('lashes'); T.step(0.56); T.him(5.2, 3.2, 1.3, 1.9); }); await shot(p, 'hero-6-garden-lash');
    await ev(p, () => { const T = window.T; T.step(0.5); T.you(3.4, 1.9, 1.7, 2.2); }); await shot(p, 'hero-7-garden-you');
    await p.close();
  }
  if (parts.includes('melee')) {
    // ---- with the briar out as it will: hung from his canes; his club, over him and round; a cane's taking; the air; the great blow ----
    let p = await open();
    await ev(p, () => { const T = window.T, L = window.lab; T.set(7); T.two(); T.near(14); L.briar.still = false; T.step(0.9); L.briar.still = true; T.him(6.5, 3.4, 1.4, 2.6); }); await shot(p, 'melee-1-hangs');
    await ev(p, () => { const T = window.T; T.near(5); T.go('maul'); T.step(0.5); T.him(6.2, 3.6, 1.5, 3.2); }); await shot(p, 'melee-2-maul-up');
    await ev(p, () => { const T = window.T; T.step(0.2); T.him(6.2, 3.6, 1.5, 1.6); }); await shot(p, 'melee-3-maul-down');
    await ev(p, () => { const T = window.T; T.step(2); T.near(5); T.go('batter'); T.step(0.46); T.him(7, 2, 3.5, 1.4); }); await shot(p, 'melee-4-batter-back');
    await ev(p, () => { const T = window.T; T.step(0.17); T.him(7, 2, 3.5, 1.4); }); await shot(p, 'melee-5-batter-round');
    await p.close();
    p = await open();
    await ev(p, () => { const T = window.T; T.set(7); T.two(); T.near(11); T.go('grab', { then: 'flail' }); T.until((d) => d.stage === 'flail', 200); T.step(0.75); T.him(11, 6, 3, 2); }); await shot(p, 'melee-6-flail');
    await ev(p, () => { const T = window.T; T.step(0.35); T.him(11, 6, 3, 2); }); await shot(p, 'melee-7-flail');
    await ev(p, () => { const T = window.T; T.step(4); T.near(11); T.go('grab', { then: 'hoist' }); T.until((d) => d.stage === 'jug', 300); T.step(0.2); T.him(10, 6, 2.5, 6); }); await shot(p, 'melee-8-air');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'spike', 300); T.step(0.3); T.him(10, 6, 2.5, 7); }); await shot(p, 'melee-9-air-club');
    await ev(p, () => { const T = window.T; T.step(0.14); T.him(10, 6, 2.5, 5); }); await shot(p, 'melee-10-air-down');
    await ev(p, () => { const T = window.T; T.step(4); T.near(9); T.go('greatmaul'); T.step(2.5); T.him(11, 6, 2, 7); }); await shot(p, 'melee-11-great-up');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'fall', 200); T.step(0.16); T.him(13, 8, 4, 2.5); }); await shot(p, 'melee-12-great-down');
    await p.close();
  }
  if (parts.includes('post')) {
    // ---- for a post: in his garden with the briar out as it will, hung from his canes; and his great club held up. Framed for a wide picture or a tall one ----
    const p = await open();
    await ev(p, (tall) => { const T = window.T, L = window.lab; T.set(8); T.two(); T.near(10); T.go('garden'); T.step(5.4); L.briar.aloft = true; T.step(1.4); if (tall) T.him(6.2, 1.6, 0.5, 3.3); else T.him(5.6, 2.6, 0.6, 3.3); }, tall); await shot(p, 'post-1-aloft');
    await ev(p, (tall) => { if (tall) window.T.him(4.4, -1.2, 0.45, 3.2); else window.T.him(4.7, 2.0, 0.42, 2.75); }, tall); await shot(p, 'post-2-aloft');
    await ev(p, (tall) => { if (tall) window.T.him(8.5, 0.6, 0.7, 4.2); else window.T.him(5.3, -2.3, 0.45, 2.85); }, tall); await shot(p, 'post-3-aloft');
    // (with room left for what is written on it: beside him in a wide picture, under him in a tall one)
    await ev(p, (tall) => { if (tall) window.T.him(7.8, 1.3, 0.42, 1.75); else window.T.him(5.2, 2.0, 0.42, 2.6, -2.7); }, tall); await shot(p, 'post-6-room');
    await ev(p, (tall) => { const T = window.T; T.go('greatmaul'); T.step(2.25); if (tall) T.him(9.5, 2.2, 0.6, 7.2); else T.him(11, 5.5, 0.8, 6.4); }, tall); await shot(p, 'post-4-club');
    await ev(p, (tall) => { if (tall) window.T.him(6.4, -1.6, 0.5, 6.6); else window.T.him(8, -4.2, 0.7, 6.2); }, tall); await shot(p, 'post-5-club');
    await p.close();
  }
  if (parts.includes('thicket')) {
    // ---- the Thicket: he kneels; the ground is marked; it comes up ----
    const p = await open();
    await ev(p, () => { const T = window.T; T.set(13); T.two(); T.go('thicket'); T.step(2.6); T.him(4.2, 2.0, 0.6, 1.2); }); await shot(p, 'thicket-1-kneels');
    await ev(p, () => { const T = window.T; T.you(9, 5, 7, 0.5, 0.6); }); await shot(p, 'thicket-2-marked');
    await ev(p, () => { const T = window.T; T.until((d) => d.stage === 'bloom', 200); T.step(0.5); T.you(11, 6, 5, 1.5, 0.7); }); await shot(p, 'thicket-3-rings');
    await ev(p, () => { const T = window.T; T.step(0.55); T.you(12, 7, 4, 3, 0.8); }); await shot(p, 'thicket-4-heart');
    await ev(p, () => { const T = window.T; T.step(0.3); T.him(-6, 4, 2.2, 2.4); }); await shot(p, 'thicket-5-behind');
    await p.close();
  }
} finally { await b.close(); }
