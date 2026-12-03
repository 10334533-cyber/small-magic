// Films of what Sister Lize does, one scene at a time (headless, a frame at a time, 30 pictures a second of the game's
// own time): each is kept as stills (shots/film-<scene>/f_NNNN.jpg) and made into shots/film-<scene>.mp4 with ffmpeg.
//   node tools/lize-film.mjs grab,grab2,aerial,arrow,arrowhim,clutch,clash [--size 1280x720] [--url http://127.0.0.1:5550/]
// Scenes: grab (her taking of them in the air, one hand); grab2 (the same on her bident's points); aerial (taken up on
// her bident); arrow (Compline, at whoever plays); arrowhim (Compline, at Mahoraga, who is ash); clutch (he has her in
// his hand, and it costs him the arm); clash (her bident met by his blade).            (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), [W, H] = val('size', '1280x720').split('x').map(Number);
const want = (args[0] && !args[0].startsWith('--') ? args[0] : 'grab,grab2,aerial,arrow,arrowhim,clutch,clash').split(',');
// (each scene: whether Mahoraga is in it, whether she has her bident, how long at most (s), and what she is made to do)
const SCENES = {
  grab: { secs: 6.5, eye: 'pair', far: 7.5, go: 'grab' },
  grab2: { two: true, secs: 6.5, eye: 'pair', far: 8.5, go: 'grab' },
  aerial: { two: true, secs: 7.5, eye: 'pair', far: 9, go: 'aerial' },
  arrow: { two: true, secs: 9.5, eye: 'arrow', go: 'compline' },
  arrowhim: { him: true, secs: 11, eye: 'him', go: 'compline' },
  clutch: { him: true, secs: 7, eye: 'him', go: 'clutched', near: true },
  clash: { him: true, two: true, secs: 4.5, eye: 'him', go: 'clash', near: true },
};
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
for (const name of want) {
  const sc = SCENES[name]; if (!sc) { console.log('no such scene:', name); continue; }
  const out = `shots/film-${name}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.lize?.ready && window.lab?.mahoraga?.ready, null, { timeout: 400000 });
  await p.evaluate((sc) => {
    const { lab, lab: { THREE } } = window;
    lab.summoner.clear(); lab.walker.place(10, 46, Math.PI); lab.third = true;
    const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
    if (sc.him) { lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0); lab.step(1 / 60, 3); lab.mahoraga.wild.still = true; }
    const at = sc.near ? [9, 30] : sc.him ? [22, 30] : [16, 46];
    lab.lize.skip(new THREE.Vector3(at[0], lab.ground(at[0], at[1]), at[1]), new THREE.Vector3(sc.him ? 4 : 10, 0, sc.him ? 30 : 46));
    lab.lize.still = true; lab.step(1 / 60, 5);
    if (sc.two) { lab.lize.still = false; }
    if (sc.two) { lab.lize.harm('blast', 1900); lab.step(1 / 60, 420); }
    lab.lize.still = true; lab.step(1 / 60, 40);
    if (sc.him) { lab.lize.versus(true); if (sc.near) { const M = lab.mahoraga.entity.pos, L = lab.lize.at; L.x = M.x + 4.6; L.z = M.z; L.y = lab.ground(L.x, L.z); } lab.walker.place(lab.mahoraga.entity.pos.x + 9, lab.mahoraga.entity.pos.z + 22, Math.PI); }
    lab.summoner.clear(); lab.step(1 / 60, 20);
    window.__g = { f: 0, was: '', log: [], started: false, eye: null, pyre: null };
  }, sc);
  let n = 0;
  for (let f = 0; f < sc.secs * 60; f += 2) {
    const s = await p.evaluate((sc) => {
      const { lab } = window, g = window.__g, L = lab.lize.at, F = lab.walker.feet, M = sc.him ? lab.mahoraga.entity.pos : null;
      for (let i = 0; i < 2; i++) {
        // (a breath of her standing, then it begins)
        if (!g.started && g.f >= 24) {
          g.started = true; lab.lize.still = false;
          if (sc.go === 'clash') { lab.mahoraga.wild.still = false; lab.mahoraga.wild.force('swing'); }
          else lab.lize.force(sc.go);
        }
        // (her stroke a moment after his has begun, so that the two meet)
        if (sc.go === 'clash' && g.f === 32) lab.lize.force('slashes');
        lab.step(1 / 60, 1); g.f++;
        const d = lab.lize.debug, key = `${d.act.split(' ')[0]}/${d.stage}`;
        if (key !== g.was) { g.was = key; g.log.push(`${g.f}:${key}`); }
        if (d.pyre && !g.pyre) g.pyre = d.pyre;
        // (once what she was made to do is over, she stands again)
        if (g.started && g.f > 60 && d.act === '-') lab.lize.still = true;
        const a = g.f * 0.0035 + 0.8;
        if (sc.eye === 'pair') { const mx = (L.x + F.x) / 2, mz = (L.z + F.z) / 2, my = (L.y + F.y) / 2; lab.view([mx + Math.cos(a) * sc.far, my + 2.4, mz + Math.sin(a) * sc.far], [mx, my + 1.0, mz]); }
        else if (sc.eye === 'arrow') {
          const dx = F.x - L.x, dz = F.z - L.z, l = Math.hypot(dx, dz) || 1;
          if (!g.pyre) lab.view([L.x - (dz / l) * 5.6 + (dx / l) * 2.2, L.y + 2.0, L.z + (dx / l) * 5.6 + (dz / l) * 2.2], [L.x + (dx / l) * 1.2, L.y + 1.3, L.z + (dz / l) * 1.2]);
          else lab.view([g.pyre[0] - (dz / l) * 20 - (dx / l) * 8, g.pyre[1] + 9, g.pyre[2] + (dx / l) * 20 - (dz / l) * 8], [g.pyre[0], g.pyre[1] + 3, g.pyre[2]]);
        } else {
          g.eye = g.pyre ? g.eye : [(L.x + M.x) / 2, Math.min(L.y, M.y), (L.z + M.z) / 2, Math.hypot(L.x - M.x, L.z - M.z)];
          const R = Math.max(9.5, g.eye[3] * 0.62 + 7), dx = L.x - M.x, dz = L.z - M.z, l = Math.hypot(dx, dz) || 1;
          g.side = g.side ?? [-dz / l, dx / l];
          lab.view([g.eye[0] + g.side[0] * R, g.eye[1] + 4.2, g.eye[2] + g.side[1] * R], [g.eye[0], g.eye[1] + 2.6, g.eye[2]]);
        }
      }
      return { log: g.log };
    }, sc);
    await p.screenshot({ path: `${out}/f_${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
    if (f + 2 >= sc.secs * 60) console.log(`${name}: ${n} pictures | ${s.log.join(' > ')}${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ''}`);
  }
  await p.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${out}/f_%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', `shots/film-${name}.mp4`]);
}
await b.close();
