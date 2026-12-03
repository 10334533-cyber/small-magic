// Films of what Sister Lize does, one scene at a time (headless, a frame at a time, 30 pictures a second of the game's
// own time): each is kept as stills (shots/film-<scene>/f_NNNN.jpg) and made into shots/film-<scene>.mp4 with ffmpeg.
//   node tools/lize-film.mjs grab,grab2,aerial,arrow,arrowhim,clutch,clash [--size 1280x720] [--rate 30] [--url http://127.0.0.1:5550/]
// (--rate: pictures to the second of the game's time: 30, 60 or 120, for what is to be shown slowed.)
// Scenes: grab (her taking of them in the air, one hand); grab2 (the same on her bident's points); aerial (taken up on
// her bident); arrow (Compline, at whoever plays); arrowhim (Compline, at Mahoraga, who is ash); clutch (he has her in
// his hand, and it costs him the arm); clash (her bident met by his blade). And with Mahoraga as whoever plays' own,
// once he has been brought down: allycall (he is called to their side), ally (a long fight of the two), allyclutch,
// allyarrow (the same two things, of him).                                           (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), [W, H] = val('size', '1280x720').split('x').map(Number), rate = Number(val('rate', '30')), each = rate >= 60 ? 1 : 2, dt = 1 / Math.max(60, rate);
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
  allycall: { him: true, own: true, call: true, secs: 6.5, eye: 'call', go: 'fight' },
  ally: { him: true, own: true, secs: 20, eye: 'him', go: 'fight' },
  ally2: { him: true, own: true, secs: 20, eye: 'him', go: 'fight' },
  allyclutch: { him: true, own: true, secs: 7, eye: 'him', go: 'clutched', near: true },
  allyarrow: { him: true, own: true, secs: 11, eye: 'arrowhim', go: 'compline' },
};
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
for (const name of want) {
  const sc = SCENES[name]; if (!sc) { console.log('no such scene:', name); continue; }
  const out = `shots/film-${name}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  const p = await b.newPage({ viewport: { width: W, height: H } });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  await p.addInitScript((own) => { try { if (own) localStorage.setItem('small-magic.mahoraga', JSON.stringify({ tamed: true, ritual: false })); else localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } }, Boolean(sc.own));
  await p.goto(`${url}?capture&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.lize?.ready && window.lab?.mahoraga?.ready, null, { timeout: 400000 });
  await p.evaluate((sc) => {
    const { lab, lab: { THREE } } = window;
    lab.summoner.clear(); lab.walker.place(10, 46, Math.PI); lab.third = true;
    const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
    const him = sc.own ? lab.mahoraga.ally : lab.mahoraga.wild; window.__him = him;
    // (for those with their own Mahoraga: an open place, nothing built within twenty paces, nearly level, dry)
    let C = [4, 30];
    if (sc.own) {
      const o = new THREE.Vector3(), d = new THREE.Vector3(); let best = 1e9;
      for (let x = -70; x <= 70; x += 7) for (let z = -70; z <= 70; z += 7) {
        const g = lab.ground(x, z); if (g < (lab.world.water ?? -9) + 0.4) continue;
        let bad = 0, rough = 0;
        for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (lab.ruin.ray(o.set(x, g + 1.5, z), d.set(cx, 0, cz), 22) !== null) bad++; const g2 = lab.ground(x + cx * 14, z + cz * 14); if (g2 < (lab.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); }
        const cost = bad * 100 + rough + 0.02 * Math.hypot(x, z);
        if (cost < best) { best = cost; C = [x, z]; }
      }
    }
    window.__C = C;
    if (sc.call) { lab.walker.place(C[0], C[1] + 9, Math.PI); }
    else if (sc.own) {
      // (he is called to their side: the words said, and he comes up out of his shadow)
      lab.walker.place(C[0], C[1] + 9, Math.PI);
    } else if (sc.him) { him.trial({ x: 4, z: 30 }, 0); lab.step(1 / 60, 3); him.still = true; }
    const at = sc.own ? [C[0] + 3, C[1] - 40] : sc.near ? [9, 30] : sc.him ? [22, 30] : [16, 46];
    lab.lize.skip(new THREE.Vector3(at[0], lab.ground(at[0], at[1]), at[1]), new THREE.Vector3(sc.him ? 4 : 10, 0, sc.him ? 30 : 46));
    lab.lize.still = true; lab.step(1 / 60, 5);
  }, sc);
  // (their own Mahoraga, called to their side before it begins: the button held, a few frames at a time, for what the
  // game works out between one frame and the next cannot be hurried through in one go)
  if (sc.own && !sc.call) {
    let got = false;
    for (let i = 0; i < 200 && !got; i++) got = await p.evaluate(() => { const { lab } = window, him = window.__him; for (let k = 0; k < 6 && him.phase !== 'ally'; k++) { him.hold(him.phase === 'idle' || him.phase === 'ritual', 1 / 60, 1 / 60, lab.walker.feet, lab.walker.yaw, null); lab.step(1 / 60, 1); } return him.phase === 'ally'; });
    await p.evaluate(() => { const { lab } = window, him = window.__him; him.hold(false, 1 / 60, 1 / 60, lab.walker.feet, lab.walker.yaw, null); him.still = true; lab.step(1 / 60, 30); });
    if (!got) console.log(`${name}: he did not come`);
  }
  await p.evaluate((sc) => {
    const { lab } = window, him = window.__him, C = window.__C;
    if (sc.two) { lab.lize.still = false; }
    if (sc.two) { lab.lize.harm('blast', 1900); lab.step(1 / 60, 420); }
    lab.lize.still = true; lab.step(1 / 60, 40);
    if (sc.call) { const L = lab.lize.at; L.x = C[0] + 3; L.z = C[1] - 22; L.y = lab.ground(L.x, L.z); }
    else if (sc.him) { lab.lize.versus(true); const M = him.entity.pos, L = lab.lize.at; if (sc.near) { L.x = M.x + 4.6; L.z = M.z; L.y = lab.ground(L.x, L.z); } else if (sc.own) { L.x = M.x + 3; L.z = M.z - 15; L.y = lab.ground(L.x, L.z); } if (!sc.own) lab.walker.place(M.x + 9, M.z + 22, Math.PI); }
    lab.summoner.clear(); lab.step(1 / 60, 20);
    window.__g = { f: 0, t: 0, was: '', log: [], started: false, eye: null, pyre: null };
  }, sc);
  let n = 0;
  const pics = Math.round(sc.secs * rate);
  for (let f = 0; f < pics; f++) {
    const s = await p.evaluate(({ sc, each, dt }) => {
      const { lab } = window, g = window.__g, L = lab.lize.at, F = lab.walker.feet, M = sc.him ? window.__him.entity.pos : null;
      for (let i = 0; i < each; i++) {
        // (a breath of her standing, then it begins)
        // (called: the button held until he is at their side)
        if (sc.call) { const him = window.__him; him.hold(him.phase === 'idle' || him.phase === 'ritual', dt, dt, F, lab.walker.yaw, null); }
        if (!g.started && g.f >= (sc.call ? 330 : 24)) {
          g.started = true; lab.lize.still = false;
          if (sc.go === 'clash') { window.__him.still = false; window.__him.force('swing'); }
          else if (sc.go === 'fight') { window.__him.still = false; }
          else { lab.lize.force(sc.go); }
        }
        // (her stroke a moment after his has begun, so that the two meet)
        if (sc.go === 'clash' && g.f === 32) lab.lize.force('slashes');
        lab.step(dt, 1); g.t += dt; g.f = Math.round(g.t * 60);
        const d = lab.lize.debug, key = `${d.act.split(' ')[0]}/${d.stage}`;
        if (key !== g.was) { g.was = key; g.log.push(`${g.f}:${key}`); }
        if (d.pyre && !g.pyre) g.pyre = d.pyre;
        // (once what she was made to do is over, she stands again)
        if (g.started && g.f > 60 && d.act === '-' && sc.go !== 'fight') lab.lize.still = true;
        const a = g.f * 0.0035 + 0.8;
        if (sc.eye === 'call') lab.view([F.x + 3.4 + 1.2 * Math.sin(g.t * 0.3), F.y + 2.1, F.z + 5.6], [F.x - 0.6, F.y + 2.0, F.z - 5]);
        else if (sc.eye === 'arrowhim') {
          // (by her while she draws, the arrow going away from the eye toward him; then by him, for what it does to him)
          const dx = M.x - L.x, dz = M.z - L.z, l = Math.hypot(dx, dz) || 1, loosed = g.pyre || d.stage === 'after' || (g.started && g.f > 100 && d.act === '-');
          // (on whichever side of her no tree stands between the eye and her)
          if (g.sd == null) { const clear = (sd) => { const ex = L.x - (dz / l) * 4.6 * sd - (dx / l) * 3.4, ez = L.z + (dx / l) * 4.6 * sd - (dz / l) * 3.4; let m = 99; for (const c of lab.world.colliders ?? []) { if (c.tree?.down) continue; for (let q = 0; q <= 1.001; q += 0.1) m = Math.min(m, Math.hypot(c.x - (ex + (L.x - ex) * q), c.z - (ez + (L.z - ez) * q)) - (c.r ?? 1) - (c.tree ? 2.5 : 0)); } return m; }; g.sd = clear(1) >= clear(-1) ? 1 : -1; }
          if (!loosed) lab.view([L.x - (dz / l) * 4.6 * g.sd - (dx / l) * 3.4, Math.max(L.y + 2.3, lab.ground(L.x - (dz / l) * 4.6 * g.sd - (dx / l) * 3.4, L.z + (dx / l) * 4.6 * g.sd - (dz / l) * 3.4) + 1.6), L.z + (dx / l) * 4.6 * g.sd - (dz / l) * 3.4], [L.x + (dx / l) * 3, L.y + 1.2, L.z + (dz / l) * 3]);
          else { if (!g.eye2) { const ex = M.x - (dz / l) * 10.5 - (dx / l) * 4, ez = M.z + (dx / l) * 10.5 - (dz / l) * 4; g.eye2 = [ex, Math.max(M.y + 3.6, lab.ground(ex, ez) + 3), ez, M.x, M.y + 2.3, M.z]; } lab.view(g.eye2.slice(0, 3), g.eye2.slice(3)); }
        }
        else if (sc.eye === 'pair') { const mx = (L.x + F.x) / 2, mz = (L.z + F.z) / 2, my = (L.y + F.y) / 2; lab.view([mx + Math.cos(a) * sc.far, my + 2.4, mz + Math.sin(a) * sc.far], [mx, my + 1.0, mz]); }
        else if (sc.eye === 'arrow') {
          const dx = F.x - L.x, dz = F.z - L.z, l = Math.hypot(dx, dz) || 1;
          if (!g.pyre) lab.view([L.x - (dz / l) * 5.6 + (dx / l) * 2.2, L.y + 2.0, L.z + (dx / l) * 5.6 + (dz / l) * 2.2], [L.x + (dx / l) * 1.2, L.y + 1.3, L.z + (dz / l) * 1.2]);
          else lab.view([g.pyre[0] - (dz / l) * 20 - (dx / l) * 8, g.pyre[1] + 9, g.pyre[2] + (dx / l) * 20 - (dz / l) * 8], [g.pyre[0], g.pyre[1] + 3, g.pyre[2]]);
        } else {
          if (!g.pyre) { const ex = (L.x + M.x) / 2, ez = (L.z + M.z) / 2, far = Math.hypot(L.x - M.x, L.z - M.z), k = Math.min(1, 1 / 60 * 3); const w = [ex, Math.max(lab.ground(ex, ez), Math.min(L.y, M.y)), ez, far]; g.eye = g.eye ? g.eye.map((v, i) => v + (w[i] - v) * (i === 3 ? k * 0.5 : k)) : w; }
          const R = Math.max(9.5, g.eye[3] * 0.62 + 7), dx = L.x - M.x, dz = L.z - M.z, l = Math.hypot(dx, dz) || 1;
          g.side = g.side ?? [-dz / l, dx / l]; if (sc.own && !g.pyre) { const sx = -dz / l, sz = dx / l, sg = sx * g.side[0] + sz * g.side[1] < 0 ? -1 : 1, k2 = 0.012; g.side = [g.side[0] + (sx * sg - g.side[0]) * k2, g.side[1] + (sz * sg - g.side[1]) * k2]; const sl = Math.hypot(g.side[0], g.side[1]) || 1; g.side = [g.side[0] / sl, g.side[1] / sl]; }
          // (over the ground where it stands, however that lies: a slope beside them does not put it in the grass)
          const ex = g.eye[0] + g.side[0] * R, ez = g.eye[2] + g.side[1] * R, ey = Math.max(g.eye[1] + 4.2, lab.ground(ex, ez) + 3.2);
          g.ey = g.ey == null ? ey : g.ey + (ey - g.ey) * 0.06;
          lab.view([ex, g.ey, ez], [g.eye[0], g.eye[1] + 2.6, g.eye[2]]);
        }
      }
      return { log: g.log };
    }, { sc, each, dt });
    await p.screenshot({ path: `${out}/f_${String(n++).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
    if (f + 1 >= pics) console.log(`${name}: ${n} pictures | ${s.log.join(' > ')}${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ''}`);
  }
  await p.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(rate), '-i', `${out}/f_%04d.jpg`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', `shots/film-${name}.mp4`]);
}
await b.close();
