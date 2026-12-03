// A film of the whole of Gilgamesh's fight, hurried (headless, a frame at a time, 30 pictures a second of the game's
// own time): his coming; his treasury; four arms, and his blade; his hand on them, and the seal; his kingdom; six arms,
// eight; the Parting; and his end. Whoever plays runs round him and is kept whole. Kept as stills
// (shots/film-gilgamesh/f_NNNN.jpg) and made into shots/film-gilgamesh.mp4 with ffmpeg.
//   node tools/king-film.mjs [--size 1280x720] [--rate 30] [--secs 90] [--url http://127.0.0.1:5550/]     (dist/ as served)
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), [W, H] = val('size', '1280x720').split('x').map(Number), rate = Number(val('rate', '30')), each = rate >= 60 ? 1 : 2, dt = 1 / Math.max(60, rate), most = Number(val('secs', '92'));
const out = 'shots/film-gilgamesh'; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.king?.ready, null, { timeout: 400000 });
await p.evaluate(() => {
  const { lab } = window;
  lab.summoner.clear(); lab.walker.place(10, 40, Math.PI); lab.third = true;
  // (all that is over the view is put away but what is his: his name and his life, his words)
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view):not(#kg):not(#kg-say):not(#kg-end) { display: none !important; }'; document.head.appendChild(hide);
  lab.step(1 / 60, 30);
  window.__g = { t: 0, tf: -1, was: '', log: [], done: {}, eye: null, ey: null, ang: 0.6, over: 0 };
});
// (what is made to happen, and when: seconds after the eye is let go)
const pics = Math.round(most * rate);
let n = 0;
for (let f = 0; f < pics; f++) {
  const s = await p.evaluate(({ each, dt }) => {
    const { lab } = window, g = window.__g, K = lab.king, F = lab.walker.feet;
    const lower = (to) => { for (let i = 0; i < 40 && K.phase === 'fight' && K.life > to; i++) K.harm('slash', 160); };
    const once = (key, at, fn) => { if (g.tf >= at && !g.done[key]) { g.done[key] = true; fn(); } };
    for (let i = 0; i < each; i++) {
      // (he is called: the button held through the words)
      if (K.phase === 'idle' || K.phase === 'ritual') { if (!g.done.gone) K.hold(true, dt, dt, F, lab.walker.yaw, null); }
      else if (K.phase === 'fight') {
        if (g.tf < 0) g.tf = 0; g.tf += dt;
        lab.summoner.clear();
        const A = K.at, d = Math.hypot(F.x - A.x, F.z - A.z);
        // (whoever plays runs round him, a way off, unless he has hold of them or his chains have)
        if (!K.locked && !K.chained) {
          const want = g.tf < 9 ? 13 : g.tf > 27 && g.tf < 36 ? 15 : 8.5, th = Math.atan2(F.z - A.z, F.x - A.x) + (6.5 / Math.max(d, 4)) * dt, r = d + Math.max(-7 * dt, Math.min(7 * dt, want - d));
          F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; lab.walker.yaw = Math.atan2(A.x - F.x, A.z - F.z);
        }
        once('four', 9, () => lower(0.745));
        once('seize', 20, () => K.force('gatestep', { to: 'grab', then: 'seize' }));
        once('realm', 27, () => K.force('realm'));
        once('six', 37, () => lower(0.5));
        once('eight', 45, () => { K.force('seen'); lower(0.63); });
        once('part', 57, () => K.force('parting'));
        once('end', 65.5, () => { for (let k = 0; k < 400 && K.phase === 'fight'; k++) K.harm('slash', 200); });
      } else if (K.phase === 'fall' || (g.done.end && K.phase === 'idle')) { g.done.gone = true; g.over += dt; }
      lab.step(dt, 1); g.t += dt;
      const dbg = K.debug, key = `${K.phase}:${dbg.act.split(' ')[0]}/${dbg.arms}`;
      if (key !== g.was) { g.was = key; g.log.push(`${g.t.toFixed(1)} ${key}`); }
      // ---- the eye: his own, while he comes; then on the two of them, from a way off, going slowly round ----
      if (K.phase === 'fight' || K.phase === 'fall' || g.done.gone) {
        const A = K.at, mx = (A.x + F.x) / 2, mz = (A.z + F.z) / 2, far = Math.hypot(A.x - F.x, A.z - F.z), k = 0.06;
        const w = [mx, Math.max(lab.ground(mx, mz), Math.min(A.y, F.y)), mz, far];
        g.eye = g.eye ? g.eye.map((v, j) => v + (w[j] - v) * (j === 3 ? k * 0.5 : k)) : w;
        g.ang += dt * 0.11;
        const realm = Boolean(dbg.realm), R = Math.max(realm ? 13 : 10.5, g.eye[3] * 0.62 + 8);
        const ex = g.eye[0] + Math.cos(g.ang) * R, ez = g.eye[2] + Math.sin(g.ang) * R, ey = Math.max(g.eye[1] + (realm ? 3.2 : 4.4), lab.ground(ex, ez) + 2.6);
        g.ey = g.ey == null ? ey : g.ey + (ey - g.ey) * 0.06;
        lab.view([ex, g.ey, ez], [g.eye[0], g.eye[1] + (realm ? 4.2 : 2.4), g.eye[2]]);
      }
    }
    return { log: g.log, over: g.over };
  }, { each, dt });
  await p.screenshot({ path: `${out}/f_${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 88 });
  if (f % 300 === 299) console.log(`${n} pictures | ${s.log.slice(-6).join(' > ')}`);
  if (s.over > 7.5 || f + 1 >= pics) { console.log(`${n} pictures | ${s.log.join(' > ')}${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ''}`); break; }
}
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(rate), '-i', `${out}/f_%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', 'shots/film-gilgamesh.mp4']);
console.log('shots/film-gilgamesh.mp4');
