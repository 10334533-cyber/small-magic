// Carmilla, a move at a time and frame by frame (headless, the clock stopped and stepped): she is stood in an open
// place before whoever plays, the move is asked for, and a still is taken every so many sixtieths of a second, from
// the side, on the two of them. With what she is doing printed at each.
//   node tools/carmilla-try.mjs --move lunge [--second] [--far 6] [--pics 14] [--every 6] [--url http://127.0.0.1:5553/] [--eye side|high|her|you|own|top] [--walk] [--hit N] [--then move@N]
//   (the stills: shots/cm-try/<move>-NN.png)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const move = val('move', 'claws'), pics = Number(val('pics', 14)), every = Number(val('every', 6)), far = Number(val('far', 6)), eye = val('eye', 'side');
mkdirSync('shots/cm-try', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.carmilla?.ready, null, { timeout: 400000 });
await p.evaluate(([far, second]) => {
  const { lab, lab: { THREE } } = window;
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view):not(#cm-say):not(#cm):not(#cm-end):not(#film) { display: none !important; }'; document.head.appendChild(hide);
  // (an open place: nothing built within twenty paces, few trees, nearly level, dry)
  let C = [4, 30], best = 1e9; const o = new THREE.Vector3(), d = new THREE.Vector3();
  for (let x = -70; x <= 70; x += 7) for (let z = -70; z <= 70; z += 7) {
    const g = lab.ground(x, z); if (g < (lab.world.water ?? -9) + 0.4) continue;
    let bad = 0, rough = 0;
    for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (lab.ruin.ray(o.set(x, g + 1.5, z), d.set(cx, 0, cz), 30) !== null) bad++; const g2 = lab.ground(x + cx * 16, z + cz * 16); if (g2 < (lab.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); }
    for (const c of lab.world.colliders ?? []) if (c.tree && !c.tree.down && Math.hypot(c.x - x, c.z - z) < 22) bad += 0.6;
    const cost = bad * 100 + rough + 0.02 * Math.hypot(x, z);
    if (cost < best) { best = cost; C = [x, z]; }
  }
  lab.summoner.clear(); lab.third = true;
  lab.walker.place(C[0], C[1] + far / 2, Math.PI);
  lab.carmilla.still = true;
  lab.carmilla.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - far / 2), C[1] - far / 2), new THREE.Vector3(C[0], 0, C[1] + far / 2));
  lab.step(1 / 60, 40);
  if (second) { lab.carmilla.force('second'); lab.step(1 / 60, 190); lab.summoner.clear(); }
  window.__c = { C, t: 0 };
}, [far, args.includes('--second')]);
await p.evaluate(([move, free]) => { const { lab } = window; if (move === 'kill') lab.carmilla.harm('slash', 1e6, lab.carmilla.at); else if (move !== 'none') lab.carmilla.force(move); if (free) lab.carmilla.still = false; }, [move, args.includes('--free')]);
const walk = args.includes('--walk');
for (let i = 0; i < pics; i++) {
  // (--then move@N: at the Nth still that move is asked for, whatever she is doing: a thing she does only aloft, after 'takeoff')
  { const [m2, at2] = val('then', '@-1').split('@'); if (i === Number(at2)) await p.evaluate((m) => window.lab.carmilla.force(m), m2); }
  // (--hit N: at the Nth still she is struck, from where whoever plays stands: to see what a blow does to her then)
  if (i === Number(val('hit', -1))) await p.evaluate(() => { const { lab } = window, F = lab.walker.feet; lab.carmilla.entity.takes({ kind: 'blow', amount: 40, at: new lab.THREE.Vector3(F.x, F.y + 1.2, F.z), from: lab.summoner }); });
  const s = await p.evaluate(([every, eye, walk, keep]) => {
    const { lab } = window, K = lab.carmilla, F = lab.walker.feet, g = window.__c, P = lab.summoner;
    for (let k = 0; k < every; k++) {
      if (keep && P.life < 0.4 * P.most && !P.felled) { const m = P.most; P.clear(); P.most = m; }
      // (whoever plays walks to one side, if asked: what is aimed at them must lead, and what is marked can be left)
      if (walk) { const A = K.at, th = Math.atan2(F.z - A.z, F.x - A.x) + 0.012, r = Math.hypot(F.x - A.x, F.z - A.z); if (lab.walker.grounded !== false) { F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; } }
      lab.step(1 / 60, 1); g.t += 1 / 60;
    }
    const A = K.at, B = K.ball, mx = (A.x + F.x) / 2, mz = (A.z + F.z) / 2, dx = F.x - A.x, dz = F.z - A.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, back = Math.max(6, l * 0.75 + 4.5);
    const gy = Math.max(lab.ground(mx, mz), Math.min(A.y, F.y));
    if (eye === 'own') { /* (the game's own eye: what whoever plays would see) */ }
    else if (eye === 'high' && B) lab.view([B.centre.x - 18, B.centre.y + 17, B.centre.z - 20], [B.centre.x, B.centre.y + 1, B.centre.z]);
    else if (eye === 'top') lab.view([A.x + 0.02, A.y + 4.4, A.z + 0.02], [A.x, A.y + 1.4, A.z]);
    else if (eye === 'her') lab.view([A.x + (dx / l) * 3.4 + nx * 1.6, A.y + 1.9, A.z + (dz / l) * 3.4 + nz * 1.6], [A.x, A.y + 1.25, A.z]);
    else if (eye === 'you') lab.view([F.x + (dx / l) * 5 + nx * 2.5, F.y + 3.2, F.z + (dz / l) * 5 + nz * 2.5], [mx, gy + 1.2, mz]);
    else lab.view([mx + nx * back, gy + 2.4 + back * 0.12, mz + nz * back], [mx, gy + 1.2, mz]);
    lab.step(0, 1);
    const d = K.debug;
    return `${g.t.toFixed(2)} ${d.act} ${d.stage} life ${d.life} you ${P.life.toFixed(0)} gone ${d.gone} marks ${d.marks}${d.aloft ? ` aloft ${d.aloft} left ${d.left}` : ''}${d.orb ? ` orb ${d.orb}` : ''}${d.homers ? ` homers ${d.homers}` : ''}${d.held ? ' HELD' : ''}${B ? ` ball ${d.ball} dancers ${d.dancers}` : ''}`;
  }, [every, eye, walk, !args.includes('--mortal')]);
  await p.screenshot({ path: `shots/cm-try/${move}-${String(i).padStart(2, '0')}.png` });
  console.log(i, s);
}
console.log('errors', errors.slice(0, 8));
await b.close();
