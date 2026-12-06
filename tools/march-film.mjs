// A film of Mahoraga and the Shrine, for a clip (headless, a still to every frame: shots/<out>/f_NNNNN.jpg, and
// events.txt beside them, when each thing begins, in the film's own seconds). Two Shrines: the first on one who knows
// nothing of it, who is cut to pieces in it and put together; the second on one who has taken three steps toward it,
// who walks through it. Whoever plays stands where they are and is seen from outside themselves.
//   node tools/march-film.mjs [--url http://127.0.0.1:5550/] [--rate 120] [--out march] [--w 1920 --h 1080] [--kind shrine|classic]
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), rate = Number(val('rate', '120')), W = Number(val('w', '1920')), H = Number(val('h', '1080')), kind = val('kind', 'shrine');
const out = `shots/${val('out', 'march')}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
// (--map shibuya|vale: in that place and not the meadow. --at x,z: where whoever plays stands, he 25 m before them toward -z; 10,70 left out.)
await p.goto(`${url}?capture&nopad&nosound&shot${val('map', '') ? `&map=${val('map', '')}` : ''}`);
await p.waitForFunction(() => window.lab?.ready && window.lab.mahoraga?.ready, null, { timeout: 400000 });
// (nothing written over the view but the film's own black bars)
await p.addStyleTag({ content: 'body > *:not(#view):not(#film) { display: none !important; }' });
await p.evaluate(({ rate, kind, AX, AZ }) => {
  const L = window.lab, THREE = L.THREE, W = L.mahoraga.wild, D = L.spells.domain, dt = 1 / rate;
  const S = { t: 0, scene: 'meet', at: 0, log: [], eye: null, tgt: null, liveAt: -1, marchAt: -1, endAt: -1, done: false };
  window.__S = S;
  const say = (what) => S.log.push(`${S.t.toFixed(2)}:${what}`);
  const you = () => L.walker.feet, him = () => L.mahoraga.entity.pos;
  const set = (scene) => { S.scene = scene; S.at = S.t; S.eye = null; say(scene); };
  L.summoner?.clear?.(); L.walker.place(AX, AZ, Math.PI);
  W.trial({ x: AX, z: AZ - 25 }, 0); W.still = true; L.step(dt, 20);
  say('meet');
  /** The eye, eased to where the scene wants it (`hard`: put there at once, as a cut is). */
  const look = (ex, ey, ez, tx, ty, tz, ease = 4) => {
    const e = new THREE.Vector3(ex, Math.max(ey, L.ground(ex, ez) + 0.5), ez), g = new THREE.Vector3(tx, ty, tz);
    if (!S.eye) { S.eye = e; S.tgt = g; } else { S.eye.lerp(e, Math.min(1, dt * ease)); S.tgt.lerp(g, Math.min(1, dt * ease)); }
    L.view(S.eye.toArray(), S.tgt.toArray());
  };
  window.__frame = () => {
    const u = S.t - S.at, y = you(), m = him(), dx = y.x - m.x, dz = y.z - m.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, sx = -fz, sz = fx;
    if (S.scene === 'meet') {
      // (over their shoulder, he a way off and coming)
      if (u > 0.3) W.still = false;
      look(y.x + sx * 1.3 + fx * 3.4, y.y + 2.2, y.z + sz * 1.3 + fz * 3.4, m.x, m.y + 3.6, m.z, 3);
      if (u > 2.4) { D.cast(kind, y); set('cast1'); }
    } else if (S.scene === 'cast1') {
      // (from the side and high, the two of them and the Shrine closing over both)
      const cx = (y.x + m.x) / 2, cz = (y.z + m.z) / 2;
      look(cx + sx * (24 - 2 * u), y.y + 7, cz + sz * (24 - 2 * u), cx, y.y + 4, cz, 3);
      if (D.phase === 'live') set('shred');
    } else if (S.scene === 'shred') {
      // (before him, near, going slowly round: he is cut to pieces, and put together)
      const a = 0.5 + 0.22 * u, r = 10.5;
      look(m.x + (fx * Math.cos(a) + sx * Math.sin(a)) * r, m.y + 2.6, m.z + (fz * Math.cos(a) + sz * Math.sin(a)) * r, m.x, m.y + 2.9, m.z, 5);
      if (u > 6.2) { D.clear?.(); L.walker.place(AX, AZ, Math.PI); W.trial({ x: AX, z: AZ - 23 }, 0); W.still = true; L.mahoraga.entity.adaptation.teach('shrine', 3); L.step(dt, 30); set('again'); }
    } else if (S.scene === 'again') {
      // (the second: low before whoever plays, he beyond them)
      if (u > 0.2 && D.phase === 'idle' && S.liveAt < 0) { D.cast(kind, y); S.liveAt = 0; }
      look(y.x - sx * 2.2 + fx * 4.5, y.y + 0.9, y.z - sz * 2.2 + fz * 4.5, m.x, m.y + 4.2, m.z, 3);
      if (D.phase === 'live') { W.still = false; set('live2'); }
    } else if (S.scene === 'live2') {
      look(y.x - sx * 2.2 + fx * 4.5, y.y + 0.9, y.z - sz * 2.2 + fz * 4.5, m.x, m.y + 4.2, m.z, 3);
      if (W.marching > 0.05) { S.marchAt = S.t; set('walk-front'); }
      else if (u > 6) set('walk-front');
    } else if (S.scene === 'walk-front') {
      // (before him and low, going back as he comes on: all of him over the eye)
      look(m.x + fx * 7.2 + sx * 1.4, m.y + 1.25, m.z + fz * 7.2 + sz * 1.4, m.x, m.y + 4.1, m.z, 6);
      if (u > 2.3) set('walk-side');
    } else if (S.scene === 'walk-side') {
      // (beside him, level with his chest, going with him)
      look(m.x + sx * 8.5 + fx * 2.5, m.y + 3.3, m.z + sz * 8.5 + fz * 2.5, m.x + fx * 1.2, m.y + 3.4, m.z + fz * 1.2, 6);
      if (u > 2.0) set('walk-face');
    } else if (S.scene === 'walk-face') {
      // (his face, close)
      look(m.x + fx * 5.4 - sx * 1.1, m.y + 4.0, m.z + fz * 5.4 - sz * 1.1, m.x, m.y + 4.45, m.z, 7);
      if (W.marching < 0.9 || u > 2.2) set('rush');
    } else if (S.scene === 'rush') {
      // (behind whoever plays: he comes the rest of the way at once)
      // (far enough back and to one side that both are in it when he arrives)
      look(y.x + fx * 8.5 + sx * 4.2, y.y + 2.6, y.z + fz * 8.5 + sz * 4.2, (y.x + m.x) / 2, y.y + 2.6, (y.z + m.z) / 2, 5);
      if (u > 3.2) { S.done = true; say('end'); }
    }
    L.step(dt, 1); S.t += dt;
  };
}, { rate, kind, AX: Number(val('at', '10,70').split(',')[0]), AZ: Number(val('at', '10,70').split(',')[1]) });
let n = 0;
for (;;) {
  const s = await p.evaluate(() => { window.__frame(); const S = window.__S; return { done: S.done, t: S.t, scene: S.scene, log: S.log }; });
  await p.screenshot({ path: `${out}/f_${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  if (n % 300 === 0) { console.log(`${n} pictures | ${s.t.toFixed(1)} s | ${s.scene}`); writeFileSync(`${out}/events.txt`, s.log.join('\n') + '\n'); }
  if (s.done || s.t > 45) { writeFileSync(`${out}/events.txt`, s.log.join('\n') + '\n'); break; }
}
console.log(`${out}: ${n} pictures at ${rate} to the second${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
await b.close();
