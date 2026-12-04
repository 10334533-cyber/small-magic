// Films of the Penitent, Brother Ansel, for clips (headless, a frame at a time; stills only, as tools/clip.py wants
// them: shots/<out>/f_NNNNN.jpg, and events.txt beside them: when each thing he does begins, in the film's own seconds).
//   node tools/penitent-clip-film.mjs coming [--rate 60]    his coming, through the eye he takes
//   node tools/penitent-clip-film.mjs fight  [--rate 120]   the whole of him against whoever plays, one thing after
//        another: his canes thrown, the one that comes up under them, his hunger, the Thicket, his garden; then the
//        briar out of him as it will: his hand, a cane from far off and what it does with them, his club, the great one
//   [--secs N] [--size 1920x1080] [--out shots-folder-name] [--url http://127.0.0.1:5550/]        (dist/ as served)
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2), scene = args[0];
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), [W, H] = val('size', '1920x1080').split('x').map(Number);
const rate = Number(val('rate', scene === 'coming' ? '60' : '120')), dt = 1 / rate, most = Number(val('secs', { coming: 14, fight: 75 }[scene] ?? 20));
const out = `shots/${val('out', `pen-${scene}`)}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.briar?.ready && window.lab?.mahoraga?.ready, null, { timeout: 400000 });
await p.evaluate((scene) => {
  const { lab, lab: { THREE } } = window;
  // (nothing over the view but his own words)
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view):not(#pn-say) { display: none !important; }'; document.head.appendChild(hide);
  // (an open place: nothing built within twenty paces, few trees, nearly level, dry)
  let C = [4, 30], best = 1e9; const o = new THREE.Vector3(), d = new THREE.Vector3();
  for (let x = -70; x <= 70; x += 7) for (let z = -70; z <= 70; z += 7) {
    const g = lab.ground(x, z); if (g < (lab.world.water ?? -9) + 0.4) continue;
    let bad = 0, rough = 0;
    for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (lab.ruin.ray(o.set(x, g + 1.5, z), d.set(cx, 0, cz), 24) !== null) bad++; const g2 = lab.ground(x + cx * 16, z + cz * 16); if (g2 < (lab.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); }
    for (const c of lab.world.colliders ?? []) if (c.tree && !c.tree.down && Math.hypot(c.x - x, c.z - z) < 22) bad += 0.6;
    const cost = bad * 100 + rough + 0.02 * Math.hypot(x, z);
    if (cost < best) { best = cost; C = [x, z]; }
  }
  lab.summoner.clear(); lab.third = true;
  lab.walker.place(C[0], C[1] + 8, Math.PI);
  if (scene === 'fight') { lab.briar.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - 6), C[1] - 6), new THREE.Vector3(C[0], 0, C[1] + 8)); lab.briar.still = true; }
  lab.step(1 / 60, 30);
  // (the fight: one thing after another, each begun once the one before is over and a breath has gone by. `gap`: that breath;
  // `far`: how far off whoever plays keeps while it is done; `stand`: they stand where they are for it (a cane sent for
  // them finds them); `free`: after it he does as he will for so long)
  window.__g = { t: 0, was: '', log: [], eye: null, ey: null, ang: 0.9, C, at: 0, since: 0, begun: false,
    plan: [
      { kind: 'lashes', far: 10, gap: 0.6 }, { kind: 'spear', far: 11, gap: 0.5 }, { kind: 'devour', far: 9, gap: 0.8 },
      { kind: 'thicket', far: 9, gap: 0.6 }, { kind: 'garden', far: 9, gap: 0.4, free: 7 },
      { kind: 'second', far: 12, gap: 0.8 }, { kind: 'claws', far: 5, gap: 0.5 }, { kind: 'grab', o: { then: 'hoist' }, far: 12, gap: 0.6, stand: true },
      { kind: 'maul', far: 5, gap: 0.5 }, { kind: 'grab', o: { then: 'flail' }, far: 12, gap: 0.6, stand: true }, { kind: 'batter', far: 5, gap: 0.5 }, { kind: 'greatmaul', far: 12, gap: 2.5 },
    ] };
}, scene);
const pics = Math.round(most * rate);
let n = 0, log = [], over = false;
for (let f = 0; f < pics && !over; f++) {
  const s = await p.evaluate(({ scene, dt }) => {
    const { lab } = window, g = window.__g, K = lab.briar, F = lab.walker.feet, P = lab.summoner;
    let done = false;
    if (scene === 'coming') { if (K.phase === 'idle' || K.phase === 'ritual') K.hold(true, dt, dt, F, lab.walker.yaw); }
    else {
      // (whoever plays is kept whole; and goes round him, so far off, unless he has hold of them)
      if (P.life < 0.5 * P.most && !P.held && !P.felled && !K.locked) { const k = P.most; P.clear(); P.most = k; }
      const A = K.at, d = Math.hypot(F.x - A.x, F.z - A.z), step = g.plan[Math.min(g.at, g.plan.length - 1)], idle = K.debug.act === '-' || /^(flinch|reel)/.test(K.debug.act);
      if (!K.locked && !P.held && lab.walker.grounded !== false && !(step.stand && g.begun)) {
        const want = step.far ?? 9, th = Math.atan2(F.z - A.z, F.x - A.x) + (5.5 / Math.max(d, 4)) * dt, r = d + Math.max(-7 * dt, Math.min(7 * dt, want - d));
        F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; lab.walker.yaw = Math.atan2(A.x - F.x, A.z - F.z);
      }
      // (his own mind is stopped between the things asked of him: only what is asked is done)
      if (g.at < g.plan.length) {
        if (!g.begun) { if (idle || g.since > 6) { g.since += dt; if (g.since >= (g.at ? g.plan[g.at - 1].gap : 0.8)) { K.still = false; K.force(step.kind, step.o ?? {}); g.begun = true; g.since = 0; g.log.push(`${g.t.toFixed(2)}:ASK ${step.kind}${step.o?.then ? ':' + step.o.then : ''}`); } } }
        else { g.since += dt; const d2 = K.debug; if (g.since > 0.5 && (d2.act === '-' || (step.kind === 'second' && d2.two && !d2.act.startsWith('ascend')) || g.since > 26) && !K.locked) { if (step.free && !g.freed) { g.freed = true; g.until = g.t + step.free; K.still = false; g.log.push(`${g.t.toFixed(2)}:FREE`); } if (!step.free || g.t >= g.until) { K.still = true; g.begun = false; g.since = 0; g.freed = false; g.at++; } } }
      } else { g.since += dt; if (g.since > g.plan[g.plan.length - 1].gap) done = true; }
    }
    lab.step(dt, 1); g.t += dt;
    const dbg = K.debug, key = `${dbg.act.split(' ')[0]}${dbg.stage ? '/' + dbg.stage : ''} canes${dbg.canes}${dbg.two ? ' two' : ''}${dbg.garden ? ' garden' : ''}${dbg.has ? ' has' : ''}`;
    if (key !== g.was) { g.was = key; g.log.push(`${g.t.toFixed(2)}:${K.phase} ${key}`); }
    // ---- the eye: his own, as he comes and whenever he takes it; else on the two of them, from a way off, going slowly round ----
    if (scene !== 'coming') {
      const A = K.at, mx = (A.x + F.x) / 2, mz = (A.z + F.z) / 2, far = Math.hypot(A.x - F.x, A.z - F.z), k = 3.6 * dt;
      const w = [mx, Math.max(lab.ground(mx, mz), Math.min(A.y, F.y)), mz, far, Math.max(A.y, F.y) - lab.ground(mx, mz)];
      g.eye = g.eye ? g.eye.map((v, j) => v + (w[j] - v) * (j >= 3 ? k * 0.5 : k)) : w;
      g.ang += dt * 0.12;
      const garden = Boolean(dbg.garden), R = Math.max(garden ? 12.5 : 9.5, g.eye[3] * 0.62 + 7.5 + 0.5 * g.eye[4]);
      const ex = g.eye[0] + Math.cos(g.ang) * R, ez = g.eye[2] + Math.sin(g.ang) * R, ey = Math.max(g.eye[1] + (garden ? 3.0 : 4.0) + 0.25 * g.eye[4], lab.ground(ex, ez) + 2.4);
      g.ey = g.ey == null ? ey : g.ey + (ey - g.ey) * 3.6 * dt;
      lab.view([ex, g.ey, ez], [g.eye[0], g.eye[1] + 2.6 + 0.45 * g.eye[4], g.eye[2]]);
    }
    return { log: g.log, phase: K.phase, done };
  }, { scene, dt });
  await p.screenshot({ path: `${out}/f_${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  log = s.log; over = s.done;
  if (f % 600 === 599) { console.log(`${n} pictures | ${log.slice(-4).join(' > ')}`); writeFileSync(`${out}/events.txt`, log.join('\n') + '\n'); }
}
writeFileSync(`${out}/events.txt`, log.join('\n') + '\n');
console.log(`${out}: ${n} pictures at ${rate} to the second${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
await b.close();
