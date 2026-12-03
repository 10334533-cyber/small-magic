// Films of Gilgamesh for clips (headless, a frame at a time; stills only, as tools/clip.py wants them: shots/<out>/
// f_NNNNN.jpg, and events.txt beside them: when each thing he does begins, in the film's own seconds).
//   node tools/king-clip-film.mjs coming [--rate 60]    his coming, through the eye he takes
//   node tools/king-clip-film.mjs fight  [--rate 120]   the whole of him against whoever plays, hurried: his treasury,
//        four arms and his blade, his hand and the seal, his kingdom, six arms, eight, the Parting
//   node tools/king-clip-film.mjs maho   [--rate 120]   him and Mahoraga, untamed: his chains, and what they do; the Parting
//   [--secs N] [--size 1920x1080] [--out shots-folder-name] [--url http://127.0.0.1:5550/]        (dist/ as served)
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2), scene = args[0];
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), [W, H] = val('size', '1920x1080').split('x').map(Number);
const rate = Number(val('rate', scene === 'coming' ? '60' : '120')), dt = 1 / rate, most = Number(val('secs', { coming: 13.5, fight: 41, maho: 16 }[scene] ?? 20));
const out = `shots/${val('out', `gil-${scene}`)}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.king?.ready && window.lab?.mahoraga?.ready, null, { timeout: 400000 });
await p.evaluate((scene) => {
  const { lab, lab: { THREE } } = window;
  // (nothing over the view but his own words)
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view):not(#kg-say) { display: none !important; }'; document.head.appendChild(hide);
  // (an open place: nothing built within twenty paces, few trees, nearly level, dry)
  let C = [4, 30], best = 1e9; const o = new THREE.Vector3(), d = new THREE.Vector3();
  for (let x = -70; x <= 70; x += 7) for (let z = -70; z <= 70; z += 7) {
    const g = lab.ground(x, z); if (g < (lab.world.water ?? -9) + 0.4) continue;
    let bad = 0, rough = 0;
    for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (lab.ruin.ray(o.set(x, g + 1.5, z), d.set(cx, 0, cz), 24) !== null) bad++; const g2 = lab.ground(x + cx * 16, z + cz * 16); if (g2 < (lab.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); }
    // (and no tree near enough to stand between the eye and them)
    for (const c of lab.world.colliders ?? []) if (c.tree && !c.tree.down && Math.hypot(c.x - x, c.z - z) < 22) bad += 0.6;
    const cost = bad * 100 + rough + 0.02 * Math.hypot(x, z);
    if (cost < best) { best = cost; C = [x, z]; }
  }
  lab.summoner.clear(); lab.third = true;
  if (scene === 'maho') {
    lab.walker.place(C[0], C[1] + 120, Math.PI);
    lab.mahoraga.wild.trial({ x: C[0] - 5, z: C[1] }, 0);
    lab.king.skip(new THREE.Vector3(C[0] + 6, lab.ground(C[0] + 6, C[1]), C[1]), new THREE.Vector3(C[0] - 5, 0, C[1]));
    lab.step(1 / 60, 5); lab.king.force('sprout', { n: 2 }); lab.step(1 / 60, 100);
  } else {
    lab.walker.place(C[0], C[1] + 8, Math.PI);
    if (scene === 'fight') { lab.king.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - 6), C[1] - 6), new THREE.Vector3(C[0], 0, C[1] + 8)); }
    lab.step(1 / 60, 30);
  }
  window.__g = { t: 0, was: '', log: [], done: {}, eye: null, ey: null, ang: 0.9, C };
}, scene);
const pics = Math.round(most * rate);
let n = 0, log = [];
for (let f = 0; f < pics; f++) {
  const s = await p.evaluate(({ scene, dt }) => {
    const { lab } = window, g = window.__g, K = lab.king, F = lab.walker.feet, P = lab.summoner;
    const lower = (to) => { for (let i = 0; i < 60 && K.phase === 'fight' && K.life > to; i++) K.harm('slash', 160); };
    const once = (key, at, fn) => { if (g.t >= at && !g.done[key]) { g.done[key] = true; fn(); } };
    if (scene === 'coming') { if (K.phase === 'idle' || K.phase === 'ritual') K.hold(true, dt, dt, F, lab.walker.yaw, null); }
    else if (scene === 'fight') {
      P.clear();
      const A = K.at, d = Math.hypot(F.x - A.x, F.z - A.z);
      // (whoever plays runs round him, a way off, unless he has hold of them or his chains have)
      if (!K.locked && !K.chained) {
        const want = g.t < 6 ? 12 : g.t > 17 && g.t < 24 ? 14 : 8.5, th = Math.atan2(F.z - A.z, F.x - A.x) + (6.5 / Math.max(d, 4)) * dt, r = d + Math.max(-7 * dt, Math.min(7 * dt, want - d));
        F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; lab.walker.yaw = Math.atan2(A.x - F.x, A.z - F.z);
      }
      once('four', 5.5, () => lower(0.745));
      once('seize', 12.5, () => K.force('gatestep', { to: 'grab', then: 'seize' }));
      once('realm', 16.5, () => K.force('realm'));
      once('six', 23.5, () => lower(0.5));
      once('eight', 28.5, () => { K.force('seen'); lower(0.63); });
      once('part', 33, () => K.force('parting'));
    } else {
      // (the two of them: whoever plays is far off, and kept whole)
      if (P.life < 0.5 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; }
      once('chains', 0.4, () => K.force('chains'));
      once('part', 5.4, () => K.force('parting'));
      once('chains2', 11.6, () => K.force('chains'));
    }
    lab.step(dt, 1); g.t += dt;
    const dbg = K.debug, key = `${dbg.act.split(' ')[0]}${dbg.stage ? '/' + dbg.stage : ''} arms${dbg.arms}${dbg.realm ? ' realm' : ''}${scene === 'maho' ? ` pieces${lab.mahoraga.wild.pieces} ${lab.mahoraga.wild.trace.act}` : ''}`;
    if (key !== g.was) { g.was = key; g.log.push(`${g.t.toFixed(2)}:${K.phase} ${key}`); }
    // ---- the eye: his own, as he comes; else on the two of them, from a way off, going slowly round ----
    if (scene !== 'coming') {
      const A = K.at, B = scene === 'maho' ? lab.mahoraga.entity.pos : F, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, far = Math.hypot(A.x - B.x, A.z - B.z), k = 3.6 * dt;
      const w = [mx, Math.max(lab.ground(mx, mz), Math.min(A.y, B.y)), mz, far];
      g.eye = g.eye ? g.eye.map((v, j) => v + (w[j] - v) * (j === 3 ? k * 0.5 : k)) : w;
      g.ang += dt * 0.12;
      const realm = Boolean(dbg.realm), R = scene === 'maho' ? Math.max(8.5, g.eye[3] * 0.5 + 6.5) : Math.max(realm ? 12 : 9.5, g.eye[3] * 0.6 + 7.5);
      const ex = g.eye[0] + Math.cos(g.ang) * R, ez = g.eye[2] + Math.sin(g.ang) * R, ey = Math.max(g.eye[1] + (realm ? 3.0 : 4.2), lab.ground(ex, ez) + 2.4);
      g.ey = g.ey == null ? ey : g.ey + (ey - g.ey) * 3.6 * dt;
      lab.view([ex, g.ey, ez], [g.eye[0], g.eye[1] + (realm ? 4.4 : scene === 'maho' ? 3.2 : 2.9), g.eye[2]]);
    }
    return { log: g.log, phase: K.phase };
  }, { scene, dt });
  await p.screenshot({ path: `${out}/f_${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  log = s.log;
  if (f % 600 === 599) { console.log(`${n} pictures | ${log.slice(-4).join(' > ')}`); writeFileSync(`${out}/events.txt`, log.join('\n') + '\n'); }
}
writeFileSync(`${out}/events.txt`, log.join('\n') + '\n');
console.log(`${out}: ${n} pictures at ${rate} to the second${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
await b.close();
