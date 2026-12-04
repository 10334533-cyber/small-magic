// A short film of one of the four being fought, for a reel that shows them one after another (stills only, as
// tools/clip.py wants them: shots/reel-<who>/f_NNNNN.jpg, 60 to the second of the game's time): he is set down before
// whoever plays, made to begin what is most his own, and the two are seen from a way off, the eye going slowly round;
// whoever plays is kept whole and goes round him. Nothing is drawn over the picture.
//   node tools/reel-film.mjs <king|lize|briar|mahoraga> [--map meadow|vale|shibuya] [--do act] [--two] [--secs 8] [--at x,z] [--url http://127.0.0.1:5550/]
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync } from 'node:fs';

const args = process.argv.slice(2), who = args[0];
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), map = val('map', 'meadow'), secs = Number(val('secs', 8)), rate = 60, dt = 1 / rate;
const SET = { king: { act: 'volley', two: false }, lize: { act: 'vigil', two: true }, briar: { act: 'garden', two: true }, mahoraga: { act: '', two: false } }[who];
if (!SET) { console.log('who: king, lize, briar or mahoraga'); process.exit(1); }
const act = val('do', SET.act), two = args.includes('--two') || (SET.two && !args.includes('--one')), at = val('at', '') ? val('at', '').split(',').map(Number) : null;
const out = `shots/reel-${who}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound&shot&map=${map}`);
await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready && window.lab.king?.ready && window.lab.briar?.ready && window.lab.mahoraga?.ready, null, { timeout: 400000 });
await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
await p.evaluate(async ({ who, act, two, at }) => {
  const L = window.lab, B = who === 'mahoraga' ? L.mahoraga.wild : L[who], step = (s) => L.step(1 / 60, Math.max(1, Math.round(s * 60)));
  document.body.classList.remove('titled', 'blurred');
  L.summoner?.clear?.(); L.third = true;
  if (at) L.walker.place(at[0], at[1], Math.PI); else L.teleport(10, 40, 10, 20);
  step(0.5);
  const f = L.walker.feet;
  if (B.skip) { B.skip({ x: f.x, y: L.world.ground(f.x, f.z - 12), z: f.z - 12 }, f); B.still = true; step(0.8); }
  else { let i = 0; while (B.phase !== 'fight' && i++ < 3000) { if (B.phase === 'idle' || B.phase === 'ritual') B.hold(true, 1 / 60, 1 / 60, f, L.walker.yaw); L.step(1 / 60, 1); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0)); } step(0.3); }
  if (two) { let i = 0; if (who !== 'lize') B.force('second'); else B.harm?.('blow', B.debug.life * 0.55); while (!(B.debug.two && !String(B.debug.act).startsWith('ascend')) && i++ < 900) L.step(1 / 60, 1); B.still = true; step(0.6); }
  if (act) { B.still = false; B.force(act); L.step(1 / 60, 1); }
  B.still = false;
  window.__r = { t: 0, eye: null, ey: null, ang: 0.6 };
}, { who, act, two, at });
const pics = Math.round(secs * rate);
for (let n = 0; n < pics; n++) {
  await p.evaluate(({ who, dt }) => {
    const L = window.lab, B = who === 'mahoraga' ? L.mahoraga : L[who], g = window.__r, F = L.walker.feet, P = L.summoner, A = B.at;
    // (whoever plays is kept whole, and goes round him, some way off, unless he has hold of them)
    if (P && P.life < 0.55 * P.most && !P.held && !P.felled && !B.locked) { const k = P.most; P.clear(); P.most = k; }
    const d = Math.hypot(F.x - A.x, F.z - A.z);
    if (!B.locked && !P?.held && L.walker.grounded !== false) {
      const want = who === 'mahoraga' ? 12 : 10, th = Math.atan2(F.z - A.z, F.x - A.x) + (5 / Math.max(d, 4)) * dt, r = d + Math.max(-7 * dt, Math.min(7 * dt, want - d));
      F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; L.walker.yaw = Math.atan2(A.x - F.x, A.z - F.z);
    }
    L.step(dt, 1); g.t += dt;
    const mx = (A.x + F.x) / 2, mz = (A.z + F.z) / 2, far = Math.hypot(A.x - F.x, A.z - F.z), k = 3.6 * dt;
    const w = [mx, Math.max(L.world.ground(mx, mz), Math.min(A.y, F.y)), mz, far, Math.max(A.y, F.y) - L.world.ground(mx, mz)];
    g.eye = g.eye ? g.eye.map((v, j) => v + (w[j] - v) * (j >= 3 ? k * 0.5 : k)) : w;
    g.ang += dt * 0.16;
    const R = Math.max(who === 'mahoraga' ? 12 : 9.5, g.eye[3] * 0.62 + 7.5 + 0.5 * g.eye[4]);
    const ex = g.eye[0] + Math.cos(g.ang) * R, ez = g.eye[2] + Math.sin(g.ang) * R, ey = Math.max(g.eye[1] + 3.4 + 0.25 * g.eye[4], L.world.ground(ex, ez) + 2.4);
    g.ey = g.ey == null ? ey : g.ey + (ey - g.ey) * 3.6 * dt;
    L.view([ex, g.ey, ez], [g.eye[0], g.eye[1] + 2.4 + 0.45 * g.eye[4], g.eye[2]]);
  }, { who, dt });
  await p.screenshot({ path: `${out}/f_${String(n).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
}
console.log(`${out}: ${pics} pictures at ${rate} to the second${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
await b.close();
