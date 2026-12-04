// Stills of each of the four to be fought, for the way in (launch.js: the picture behind it changes with whoever is
// pointed at) and for covers: each standing at the right of the picture with what is his rising behind him, seen
// from low in the grass, nothing drawn over it, as the cover with Sister Lize on it is (tools/lize-cover.mjs).
//   Gilgamesh under his own sky, his treasury open behind him; Brother Ansel under the Enclosed Garden, the briar
//   out of him as it will; Mahoraga come, the wheel over his head; Sister Lize before her Vigil of Cinders.
//   node tools/boss-stills.mjs <king|briar|mahoraga|lize> [--size 2560x1440] [--url http://127.0.0.1:5550/] [--eye back,side,up,ty,ts[,least]] [--at seconds] [--do act] [--two] [--summon seconds: stopped so long into his coming] [--own: through the eye the game itself takes then] [--name suffix]
// Written to shots/boss-<who>[-suffix].png. Runs dist/ as served, headless and muted, with the clock stepped by hand.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const args = process.argv.slice(2), who = args[0];
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const [W, H] = val('size', '2560x1440').split('x').map(Number), url = val('url', 'http://127.0.0.1:5550/');
// (each: what he is made to do, how long after, whether brought to half first, and the eye: so far back toward
// whoever called him, so far aside, so high; looking so high over the ground under him, and so far aside)
const SET = {
  lize: { act: 'vigil', at: 4.2, two: true, far: 9, eye: [2.7, 1.65, 0.8, 1.95, 1.35] },
  king: { act: 'realm', at: 4.4, two: false, far: 9, eye: [3.4, 2.0, 0.7, 2.3, 1.6] },
  briar: { act: 'garden', at: 5.2, two: true, far: 9, eye: [3.6, 2.2, 0.7, 2.5, 1.8] },
  mahoraga: { act: '', at: 1.2, two: false, far: 10, eye: [5.2, 3.0, 0.7, 3.6, 2.6] },
}[who];
if (!SET) { console.log('who: king, briar, mahoraga or lize'); process.exit(1); }
const act = val('do', SET.act), at = Number(val('at', SET.at)), two = args.includes('--two') ? true : args.includes('--one') ? false : SET.two, eye = val('eye', '') ? val('eye', '').split(',').map(Number) : SET.eye;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
try {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&shot&noruin&map=meadow`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready && window.lab.king?.ready && window.lab.briar?.ready && window.lab.mahoraga?.ready, null, { timeout: 240000 });
  await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
  const said = await p.evaluate(async ({ who, act, at, two, eye, far, summon, own }) => {
    const L = window.lab, B = who === 'mahoraga' ? L.mahoraga.wild : L[who], step = (s) => L.step(1 / 60, Math.max(1, Math.round(s * 60)));
    document.body.classList.remove('titled', 'blurred');
    L.teleport(10, 40, 10, 20); step(0.5);
    const f = L.walker.feet;
    if (B.skip) { B.skip({ x: f.x + far, y: L.world.ground(f.x + far, f.z), z: f.z }, f); B.still = true; step(0.9); }
    // (he has no way straight in: he is called, his words said through; what he is made of is made ready between the frames, so they are let come round)
    else { let i = 0, came = 0; while (B.phase !== 'fight' && i++ < 3000 && !(summon > 0 && came >= summon)) { if (B.phase === 'idle' || B.phase === 'ritual') B.hold(true, 1 / 60, 1 / 60, f, L.walker.yaw); else came += 1 / 60; L.step(1 / 60, 1); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0)); } B.still = true; if (!summon) step(0.6); }
    if (two) { let i = 0; if (B.force && who !== 'lize') B.force('second'); else B.harm?.('blow', B.debug.life * 0.55); while (!(B.debug.two && !String(B.debug.act).startsWith('ascend')) && i++ < 900) L.step(1 / 60, 1); B.still = true; step(1); }
    if (act) { B.still = false; B.force(act); L.step(1 / 60, 1); B.still = true; }
    step(at);
    const m = B.at ?? L.mahoraga.at, dx = f.x - m.x, dz = f.z - m.z, l = Math.hypot(dx, dz) || 1, fw = [dx / l, dz / l], r = [-dz / l, dx / l], g = L.world.ground(m.x, m.z);
    // (never lower over the ground it stands on than its sixth number says, if there is one: out of the grass there)
    const ex = m.x + fw[0] * eye[0] + r[0] * eye[1], ez = m.z + fw[1] * eye[0] + r[1] * eye[1];
    if (!own) L.view([ex, Math.max(g + eye[2], L.world.ground(ex, ez) + (eye[5] ?? 0)), ez], [m.x + r[0] * eye[4], g + eye[3], m.z + r[1] * eye[4]]);
    if (!own) L.step(1 / 600, 1);
    return { phase: B.phase, debug: JSON.stringify(B.debug).slice(0, 200), far: +l.toFixed(1) };
  }, { who, act, at, two, eye, far: SET.far, summon: Number(val('summon', 0)), own: args.includes('--own') });
  const out = `shots/boss-${who}${val('name', '') ? '-' + val('name', '') : ''}.png`;
  await p.screenshot({ path: out }); console.log(out, JSON.stringify(said));
  await p.close();
} finally { await b.close(); }
