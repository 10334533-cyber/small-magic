// Carmilla, filmed (headless, the clock stopped and stepped): her coming; what she does as she is first, a thing at a
// time; the Masquerade, with its own film, the dance, her lunge out of it, and her found; the Crimson Court and what
// she does as that; and her fall. One take. Whoever plays is kept whole, and goes round her at a walk.
//   node tools/carmilla-film.mjs [--url http://127.0.0.1:5553/] [--out cm-film] [--rate 30] [--size 1280x720] [--only coming|first|ball|court|fall|free|reel|reel2] [--first 26] [--second 30]
//   (--only free: she is left to herself, so long as she is first and so long as the Court, and is felled: her pace as
//   it is played, whoever plays going round her near, backing far off, and coming near again)
//   (--only reel: one take for a reel: her coming, herself left to it, her waltz stood for, the Masquerade, the Court,
//   her snare stood for, herself left to it as the Court, her bite, her end)
//   (--only reel2: the latter half of that take alone, from the Court on; she is sent up if she has not gone of herself,
//   and is left to it until she is down again)
//   (pictures in shots/<out>/f_NNNNN.jpg, what happened when in events.txt; put together with ffmpeg)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const [W, H] = val('size', '1280x720').split('x').map(Number), rate = Number(val('rate', 30)), sub = Math.max(1, Math.round(60 / rate)), dt = 1 / (rate * sub);
const only = val('only', '');
const out = `shots/${val('out', 'cm-film')}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.carmilla?.ready, null, { timeout: 400000 });
await p.evaluate(([only, t1, t2]) => {
  const { lab, lab: { THREE } } = window;
  // (nothing over the view but her own: her words, her name and her life, and a film's bars)
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view):not(#cm-say):not(#cm):not(#cm-end):not(#film) { display: none !important; }'; document.head.appendChild(hide);
  // (an open place, wide enough for the Court's floor: nothing built within five and thirty paces, no tree near its
  // middle and few on it at all, nearly level, dry)
  let C = [4, 30], best = 1e9; const o = new THREE.Vector3(), d = new THREE.Vector3();
  for (let x = -160; x <= 160; x += 8) for (let z = -160; z <= 160; z += 8) {
    const g = lab.ground(x, z); if (g < (lab.world.water ?? -9) + 0.4) continue;
    let bad = 0, rough = 0;
    for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (lab.ruin.ray(o.set(x, g + 1.5, z), d.set(cx, 0, cz), 35) !== null) bad++; for (const far of [10, 22, 32]) { const g2 = lab.ground(x + cx * far, z + cz * far); if (g2 < (lab.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); } }
    for (const c of lab.world.colliders ?? []) if (c.tree && !c.tree.down) { const far = Math.hypot(c.x - x, c.z - z); if (far < 34) bad += far < 16 ? 4 : 0.7; }
    const cost = bad * 100 + rough * 2 + 0.02 * Math.hypot(x, z);
    if (cost < best) { best = cost; C = [x, z]; }
  }
  lab.summoner.clear(); lab.third = true;
  lab.walker.place(C[0], C[1] + 6, Math.PI);
  if (only && only !== 'coming' && only !== 'reel') { lab.carmilla.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - 5), C[1] - 5), new THREE.Vector3(C[0], 0, C[1] + 6)); lab.carmilla.still = true; }
  lab.step(1 / 60, 30);
  // (the plan: one thing after another, each asked for once the one before is over and a breath has gone by. `far`: how
  // far off whoever plays keeps while it is done; `stand`: they stand still for it; `for`: it is let run so long, then
  // the next is asked whatever she is doing; `wait`: until she is doing nothing, and then so long besides)
  const first = [{ kind: 'claws', far: 3.6, gap: 0.5 }, { kind: 'waltz', far: 5, gap: 0.6, stand: true }, { kind: 'lunge', far: 8, gap: 0.6, stand: true }, { kind: 'needles', far: 12, gap: 0.5 }, { kind: 'rain', far: 9, gap: 0.6 }, { kind: 'mist', far: 5, gap: 0.5 }];
  const ball = [{ kind: 'masquerade', far: 8, gap: 0.6, stand: true, for: 26 }, { kind: 'found', gap: 0, for: 3.4 }];
  // (as the Court: among her dancers and out of them; aloft, where she is left to do as she will until she is down again; the waltz, stood for; and her bite)
  const court = [{ kind: 'second', far: 7, gap: 0.6 }, { kind: 'snare', far: 8, gap: 0.6, stand: true }, { kind: 'takeoff', far: 9, gap: 0.5, free: true, for: 17 }, { kind: 'waltz', far: 4, gap: 0.8, stand: true }, { kind: 'veil', far: 7, gap: 0.6, stand: true, for: 5.2 }, { kind: 'lash', far: 8, gap: 0.5 }, { kind: 'bite', far: 7, gap: 0.6, stand: true }];
  const fall = [{ kind: 'kill', gap: 0.8, for: 14 }];
  // (left to herself: near her, then far off, then near, then between)
  const roam = (s) => { const u = s % 24; return u < 7 ? 4 : u < 12 ? 10 : u < 18 ? 5 : 8; };
  const free = [{ kind: 'claws', far: roam, gap: 0.3, free: true, for: t1 }, { kind: 'second', far: 7, gap: 0.4 }, { kind: 'lash', far: roam, gap: 0.6, free: true, for: t2 }, { kind: 'kill', gap: 0.8, for: 14, down: true }];
  const reel = [{ kind: 'claws', far: roam, gap: 0.3, free: true, for: t1 }, { kind: 'waltz', far: 5, gap: 0.4, stand: true }, { kind: 'masquerade', far: 8, gap: 0.5, stand: true, for: 17 }, { kind: 'found', gap: 0, for: 3.4 },
    { kind: 'second', far: 7, gap: 0.6 }, { kind: 'snare', far: 8, gap: 0.4, stand: true }, { kind: 'lash', far: roam, gap: 0.3, free: true, for: t2 }, { kind: 'bite', far: 7, gap: 0.5, stand: true }, { kind: 'kill', gap: 0.8, for: 14, down: true }];
  const reel2 = [{ kind: 'second', far: 7, gap: 0.6 }, { kind: 'snare', far: 8, gap: 0.4, stand: true }, { kind: 'lash', far: roam, gap: 0.3, free: true, for: t2 }, { kind: 'takeoff', far: roam, gap: 0.2, free: true, for: 6, unless: 'flown' }, { kind: 'bite', far: 7, gap: 0.5, stand: true }, { kind: 'kill', gap: 0.8, for: 14, down: true }];
  const plan = only === 'reel2' ? reel2 : only === 'reel' ? reel : only === 'free' ? free : only === 'coming' ? [] : only === 'first' ? first : only === 'ball' ? ball : only === 'court' ? court : only === 'fall' ? fall : [...first, ...ball, ...court, ...fall];
  window.__g = { t: 0, was: '', log: [], eye: null, ey: null, ang: 2.2, C, at: 0, since: 0, begun: false, coming: !only || only === 'coming' || only === 'reel', plan };
}, [only, Number(val('first', 26)), Number(val('second', 30))]);
const most = Number(val('secs', only === 'coming' ? 11.5 : 150)), pics = Math.round(most * rate);
let n = 0, log = [], over = false;
for (let f = 0; f < pics && !over; f++) {
  const s = await p.evaluate(({ dt, sub }) => {
    const { lab } = window, g = window.__g, K = lab.carmilla, F = lab.walker.feet, P = lab.summoner;
    let done = false;
    for (let q = 0; q < sub; q++) {
      if (g.coming) {
        if (K.phase === 'idle' || K.phase === 'ritual') K.hold(true, dt, dt, F, lab.walker.yaw);
        else if (K.phase === 'fight') { g.coming = false; K.still = true; g.since = 0; if (!g.plan.length) g.end = g.t + 1.2; }
      } else if (g.plan.length) {
        if (P.life < 0.5 * P.most && !P.felled && !K.locked) { const k = P.most; P.clear(); P.most = k; }
        const A = K.at, d = Math.hypot(F.x - A.x, F.z - A.z), step = g.plan[Math.min(g.at, g.plan.length - 1)], dbg = K.debug, idle = dbg.act === '-' || /^(flinch|stumble)/.test(dbg.act);
        // (whoever plays goes round her, so far off; not while she has the eye, nor among her dancers, nor when they are to stand)
        if (!K.locked && !dbg.ball && lab.walker.grounded !== false && !(step.stand && g.begun) && K.phase === 'fight' && step.far) {
          const want = typeof step.far === 'function' ? step.far(g.begun ? g.since : 0) : step.far;
          const th = Math.atan2(F.z - A.z, F.x - A.x) + ((step.free ? 1.8 : 4.2) / Math.max(d, 4)) * dt, r = d + Math.max(-6 * dt, Math.min(6 * dt, want - d));
          F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; lab.walker.yaw = Math.atan2(A.x - F.x, A.z - F.z);
        }
        if (g.at < g.plan.length) {
          if (dbg.aloft) g.flown = true;
          if (!g.begun && step.unless && g[step.unless]) { g.at++; g.since = 0; }
          else if (!g.begun) {
            g.since += dt;
            if ((idle || g.since > 8 || step.kind === 'found' || step.kind === 'kill') && !(step.down && (dbg.aloft || !dbg.grounded || K.locked) && g.since < 20) && g.since >= (g.at ? g.plan[g.at - 1].gap ?? 0.5 : 0.8)) {
              K.still = !step.free;
              if (step.kind === 'kill') K.harm('slash', 1e6, K.at); else if (step.kind === 'found') { K.force('found'); if (K.debug.act.startsWith('masquerade')) K.harm('slash', 400, K.at); } else K.force(step.kind);
              g.begun = true; g.since = 0; g.log.push(`${g.t.toFixed(2)}:ASK ${step.kind}`);
            }
          } else {
            g.since += dt; const d2 = K.debug;
            const over2 = step.for ? g.since >= step.for && !(step.free && d2.aloft && g.since < step.for + 34) : g.since > 0.5 && (d2.act === '-' || (step.kind === 'second' && d2.two && !d2.act.startsWith('court')) || g.since > 26) && !K.locked;
            if (over2) { g.at++; g.begun = false; g.since = 0; K.still = true; }
          }
        } else { g.since += dt; if (g.since > 0.6) done = true; }
      } else if (g.end && g.t > g.end) done = true;
      lab.step(dt, 1); g.t += dt;
    }
    const dbg = K.debug, key = `${dbg.act.split(' ')[0]}${dbg.stage ? '/' + dbg.stage : ''}${dbg.two ? ' two' : ''}${dbg.ball ? ' ball' : ''}`;
    if (key !== g.was) { g.was = key; g.log.push(`${g.t.toFixed(2)}:${K.phase} ${key}`); }
    // ---- the eye: her own, as she comes and whenever she takes it; in her hall, behind whoever plays; else on the two
    // of them, from a way off, going slowly round ----
    const taken = K.view.k > 0.02 || K.phase === 'summon' || K.phase === 'ritual';
    if (taken) { lab.view(null); g.eye = null; g.ey = null; }
    else {
      const A = K.at, B = K.ball;
      if (B && dbg.act.startsWith('masquerade') && (dbg.stage === 'hidden' || dbg.stage === 'step')) {
        // (among them: over the shoulder of whoever plays, the floor before them, turning slowly to keep the hall in it)
        g.ang2 = (g.ang2 ?? Math.atan2(F.z - B.centre.z, F.x - B.centre.x)) + dt * 0.1;
        const cx = Math.cos(g.ang2), cz = Math.sin(g.ang2);
        lab.view([F.x + cx * 5.5 - cz * 2.2, F.y + 3.4, F.z + cz * 5.5 + cx * 2.2], [F.x - cx * 4, F.y + 1.3, F.z - cz * 4]); g.eye = null; g.ey = null;
      } else {
        // (on her, a third of the way to whoever plays; nearer the nearer they are to one another; from the side that
        // has them both in it, going slowly round; close and low as she falls)
        const far = Math.min(16, Math.hypot(A.x - F.x, A.z - F.z)), fell = K.phase === 'fall', fr = g.begun && g.plan[Math.min(g.at, g.plan.length - 1)]?.free, up = fr && dbg.aloft > 0, q = fell ? 0 : up ? 0.5 : fr ? 0.42 : 0.3, mx = A.x + (F.x - A.x) * q, mz = A.z + (F.z - A.z) * q, k = 3.6 * dt;
        const w = [mx, fr && dbg.aloft ? (A.y + F.y) / 2 : Math.max(lab.ground(mx, mz), Math.min(A.y, F.y)), mz, fell ? 0 : far];
        g.eye = g.eye ? g.eye.map((v, j) => v + (w[j] - v) * (j >= 3 ? k * 0.5 : k)) : w;
        // (across the line between them, so that neither hides the other)
        const base = Math.atan2(F.z - A.z, F.x - A.x) + (up ? 0.6 : 1.25); g.ang += Math.atan2(Math.sin(base - g.ang), Math.cos(base - g.ang)) * Math.min(1, dt * (fr ? 1.8 : 0.9));
        const R = up ? g.eye[3] * 0.6 + 4.6 : fr ? Math.max(4.2, g.eye[3] * 0.5 + 2.6) : Math.max(fell ? 4.6 : 5.6, g.eye[3] * 0.55 + 4.4), ex = g.eye[0] + Math.cos(g.ang) * R, ez = g.eye[2] + Math.sin(g.ang) * R, ey = Math.max(g.eye[1] + (fell ? 1.5 : 2.3), lab.ground(ex, ez) + 1.4);
        g.ey = g.ey == null ? ey : g.ey + (ey - g.ey) * 3.6 * dt;
        lab.view([ex, g.ey, ez], [g.eye[0], g.eye[1] + 1.2, g.eye[2]]);
      }
    }
    if (K.phase === 'idle' && !g.coming && g.t > 3) done = true;
    lab.step(0, 1);
    return { log: g.log, phase: K.phase, done };
  }, { dt, sub });
  await p.screenshot({ path: `${out}/f_${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  log = s.log; over = s.done;
  if (f % 300 === 299) { console.log(`${n} pictures | ${log.slice(-4).join(' > ')}`); writeFileSync(`${out}/events.txt`, log.join('\n') + '\n'); }
}
writeFileSync(`${out}/events.txt`, log.join('\n') + '\n');
console.log(`${out}: ${n} pictures at ${rate} to the second${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
await b.close();
