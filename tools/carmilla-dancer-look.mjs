// Carmilla's dancers close, in the game's own shading (headless, the clock stopped and stepped): her hall is raised
// (or her Court, --court), and when she has gone among them a pair is framed from the height of whoever plays at
// 2, 3, 6 and 10 m, from above, as they come out of mist, one with its blade drawn, and she as one of them.
//   node tools/carmilla-dancer-look.mjs --url http://127.0.0.1:5589/ [--out shots/dancer-look] [--court] [--seed] [--only pairs,behind,top,mist,blade,her,own,watchers]
//   (behind: he who leads from straight behind at 2, 3, 6 m; watchers, with --court: three of the watchers close, their cheer, a cheer as a wave)
//   (stills: <out>/<what>.png; what each shows is printed)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const out = val('out', 'shots/dancer-look'), court = args.includes('--court'), only = val('only', 'mist,pairs,top,blade,her,own').split(',');
mkdirSync(out, { recursive: true });
guard(chromium);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
// (--seed: the page's Math.random made one and the same series each run, so that two builds can be stilled alike and compared)
if (args.includes('--seed')) await p.addInitScript(() => { let a = 12345; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 400))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?capture&nopad&nosound&sandbox=1`);
await p.waitForFunction(() => window.lab?.carmilla?.ready, null, { timeout: 400000 });
// (the dancers' file come: a dancer mesh with its points)
await p.waitForFunction(() => { let ok = false; window.lab.scene.traverse((o) => { if (o.isInstancedMesh && o.geometry.attributes.aRig) ok = true; }); return ok; }, null, { timeout: 60000 }).catch(() => console.log('(no modelled dancer found: DANCER_ROUND 0, or the file did not come)'));
await p.evaluate((court) => {
  const { lab, lab: { THREE } } = window;
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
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
  lab.walker.place(C[0], C[1] + 3, Math.PI);
  lab.carmilla.still = true;
  lab.carmilla.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - 3), C[1] - 3), new THREE.Vector3(C[0], 0, C[1] + 3));
  lab.step(1 / 60, 40);
  if (court) { lab.carmilla.force('second'); lab.step(1 / 60, 190); lab.summoner.clear(); }
  else lab.carmilla.force('masquerade');
}, court);
const stepTo = async (test, most = 1400) => {
  for (let i = 0; i < most; i += 10) {
    const r = await p.evaluate((src) => { const { lab } = window; for (let k = 0; k < 10; k++) { lab.step(1 / 60, 1); const P = lab.summoner; if (P.life < 0.5 * P.most) { const m = P.most; P.clear(); P.most = m; } } return new Function('K', 'return ' + src)(window.lab.carmilla); }, test.toString().replace(/^\(?K\)?\s*=>\s*/, ''));
    if (r) return true;
    await p.waitForTimeout(15);
  }
  return false;
};
// (a pair: the two of a couple, both dancing; the nearest to a point; framed from the side, 40 degrees round)
const framePair = (dist, high, from, which) => p.evaluate(([dist, high, from, which]) => {
  const { lab } = window, K = lab.carmilla, F = lab.walker.feet, ds = K.dancers;
  let best = null, bd = 1e9;
  for (let i = 0; i < ds.length; i += 2) {
    const a = ds[i], b2 = ds[i + 1]; if (!a.alive || !b2.alive || a.her || b2.her || a.st || b2.st) continue;
    const mx = (a.at[0] + b2.at[0]) / 2, mz = (a.at[2] + b2.at[2]) / 2, dd = Math.hypot(mx - (from?.[0] ?? F.x), mz - (from?.[1] ?? F.z));
    if (which != null ? i === which : dd < bd) { bd = dd; best = i; }
  }
  if (best === null) return null;
  const a = ds[best], b2 = ds[best + 1], mx = (a.at[0] + b2.at[0]) / 2, mz = (a.at[2] + b2.at[2]) / 2, my = (a.at[1] + b2.at[1]) / 2;
  const ax = b2.at[0] - a.at[0], az = b2.at[2] - a.at[2], l = Math.hypot(ax, az) || 1, th = Math.atan2(az, ax) + Math.PI / 2 + 0.7;
  if (high) lab.view([mx + 0.02, my + dist, mz + 0.02], [mx, my + 1.0, mz]);
  else lab.view([mx + Math.cos(th) * dist, my + 1.62, mz + Math.sin(th) * dist], [mx, my + 1.15, mz]);
  lab.step(0, 1);
  return { pair: best, apart: +l.toFixed(3), at: [+mx.toFixed(2), +mz.toFixed(2)] };
}, [dist, high, from, which]);
const shoot = async (name, note) => { await p.screenshot({ path: `${out}/${name}.png` }); console.log(name, JSON.stringify(note)); };

if (only.includes('mist') && !court) {
  await stepTo((K) => K.debug.ball >= 1.9, 400);
  const n = await framePair(3, false, null, 0); await shoot('mist', { ...n, t: (await p.evaluate(() => window.lab.carmilla.debug.ball)) });
}
const there = await stepTo(court ? (K) => K.debug.ball > 4 : (K) => K.debug.stage === 'hidden', 1400);
console.log('among them:', there, await p.evaluate(() => JSON.stringify(window.lab.carmilla.debug)));
if (only.includes('pairs')) {
  const n0 = await framePair(3, false); const which = n0?.pair;
  for (const dist of [2, 3, 6, 10]) await shoot(`pair-${dist}m`, await framePair(dist, false, null, which));
}
// (behind: he who leads seen from straight behind him, at the height of whoever plays, 2, 3 and 6 m; then 35 degrees round)
const frameBehind = (dist, round, which) => p.evaluate(([dist, round, which]) => {
  const { lab } = window, ds = lab.carmilla.dancers, a = ds[which], b2 = ds[which + 1];
  if (!a || !b2) return null;
  let bx = a.at[0] - b2.at[0], bz = a.at[2] - b2.at[2]; const l = Math.hypot(bx, bz) || 1; bx /= l; bz /= l;
  // (the nearest way round to the one asked from which no other dancer stands between the eye and him)
  const clear = (ex, ez) => ds.every((d, k) => { if (k === which || k === which + 1 || !d.alive) return true; const px = d.at[0] - a.at[0], pz = d.at[2] - a.at[2], u = px * ex + pz * ez; if (u < 0.3 || u > dist + 0.5) return true; return Math.abs(px * ez - pz * ex) > 0.75; });
  let ex = bx, ez = bz;
  for (const dr of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.1, -1.1]) { const r = round + dr, c = Math.cos(r), s = Math.sin(r); ex = bx * c - bz * s; ez = bx * s + bz * c; if (clear(ex, ez)) { round = r; break; } }
  lab.view([a.at[0] + ex * dist, a.at[1] + 1.62, a.at[2] + ez * dist], [a.at[0], a.at[1] + 1.0, a.at[2]]);
  lab.step(0, 1);
  return { lead: which, at: [+a.at[0].toFixed(2), +a.at[2].toFixed(2)], round: +round.toFixed(2) };
}, [dist, round, which]);
if (only.includes('behind')) {
  const n0 = await framePair(3, false); const which = n0?.pair ?? 0;
  for (const dist of [2, 3, 6]) await shoot(`behind-${dist}m`, await frameBehind(dist, 0, which));
  for (const dist of [2, 6]) await shoot(`behind-round-${dist}m`, await frameBehind(dist, 0.6, which));
  await shoot('lead-front-3m', await frameBehind(3, 2.4, which));   // (his front, past her shoulder: his legs in the open cloak)
}
if (only.includes('top')) await shoot('top', await framePair(5.5, true));
// (watchers, with --court: three of the first row from 3 m at the height of whoever plays, before and 40 degrees round;
//  on their feet (the cheer held at 1); a cheer run round as a wave, from 7 m up over the floor; the stands from the floor's middle.
//  The cheer is held by writing its uniform and stepping no time, so that her frame does not ease it back)
const watchers = (what, o = {}) => p.evaluate(([what, o]) => {
  const { lab, lab: { THREE } } = window; let w = null;
  lab.scene.traverse((m) => { if (m.isInstancedMesh && m.geometry.attributes.aPh && m.material.uniforms?.uCheer) w = m; });
  if (!w) return null;
  const U = w.material.uniforms, mm = new THREE.Matrix4(), v = new THREE.Vector3(), C = new THREE.Vector3(), at = [];
  for (let i = 0; i < w.count; i++) { w.getMatrixAt(i, mm); v.setFromMatrixPosition(mm); at.push(v.clone()); C.add(v); }
  C.divideScalar(w.count); C.y = at[0].y - 0.6;
  const F = lab.walker.feet, a0 = Math.atan2(F.z - C.z, F.x - C.x) + (o.turn ?? 0);
  U.uCheer.value = o.cheer ?? 0; if (U.uWave) { if (o.wave) U.uWave.value.set(a0 + o.wave[0], o.wave[1], o.wave[2]); else U.uWave.value.set(0, 0, 0); }
  if (what === 'close') {
    let best = 0, bd = 1e9; at.slice(0, 110).forEach((q, i) => { const d = Math.abs(Math.atan2(q.z - C.z, q.x - C.x) - a0); if (d < bd) { bd = d; best = i; } });
    const q = at[best], dx = C.x - q.x, dz = C.z - q.z, l = Math.hypot(dx, dz), r = o.round ?? 0, ex = (dx / l) * Math.cos(r) - (dz / l) * Math.sin(r), ez = (dx / l) * Math.sin(r) + (dz / l) * Math.cos(r);
    lab.view([q.x + ex * 3, C.y + 1.62, q.z + ez * 3], [q.x, q.y + 0.75, q.z]);
  } else if (what === 'wave') lab.view([C.x + Math.cos(a0) * 8, C.y + 7, C.z + Math.sin(a0) * 8], [C.x + Math.cos(a0) * 34, C.y + 1.6, C.z + Math.sin(a0) * 34]);
  else lab.view([C.x, C.y + 1.62, C.z], [C.x + Math.cos(a0) * 33, C.y + 1.4, C.z + Math.sin(a0) * 33]);
  lab.step(0, 1);
  return { count: w.count, cheer: U.uCheer.value, a0: +a0.toFixed(2) };
}, [what, o]);
if (only.includes('watchers') && court) {
  await shoot('watchers-3m', await watchers('close'));
  await shoot('watchers-3m-round', await watchers('close', { round: 0.7 }));
  await shoot('watchers-3m-other', await watchers('close', { turn: 1.9, round: -0.5 }));
  await shoot('watchers-cheer-3m', await watchers('close', { cheer: 1 }));
  for (const [k, front] of [[0, 0.0], [1, 0.25], [2, 0.5]]) await shoot(`watchers-wave-${k}`, await watchers('wave', { cheer: 1, wave: [0, front, 0.3], turn: 0 }));
  await shoot('watchers-stands', await watchers('stands'));
  await watchers('none');
}
if (only.includes('own')) { await p.evaluate(() => { window.lab.view(); window.lab.step(0, 1); }); await shoot('own', {}); }
if (only.includes('her')) {
  for (let k = 0; k < 3; k++) {
    await stepTo((K) => K.dancers.some((d) => d.her), 200);
    const r = await p.evaluate(() => { const { lab } = window, h = lab.carmilla.dancers.find((d) => d.her); if (!h) return null; lab.view([h.at[0] + 1.6, h.at[1] + 1.65, h.at[2] + 1.6], [h.at[0], h.at[1] + 1.4, h.at[2]]); lab.step(0, 1); return h; });
    await shoot(`her-${k}`, r); await stepTo(() => false, 40);
  }
}
if (only.includes('blade')) {
  const got = await stepTo((K) => K.dancers.some((d) => d.st === 1 && !d.her), 1400);
  if (got) {
    await stepTo(() => false, 30);
    const r = await p.evaluate(() => { const { lab } = window, F = lab.walker.feet, h = lab.carmilla.dancers.find((d) => d.st === 1 && !d.her) ?? lab.carmilla.dancers.find((d) => d.st === 2); if (!h) return null; const dx = F.x - h.at[0], dz = F.z - h.at[2], l = Math.hypot(dx, dz) || 1; lab.view([h.at[0] + (dx / l) * 2.2 - (dz / l) * 1.2, h.at[1] + 1.6, h.at[2] + (dz / l) * 2.2 + (dx / l) * 1.2], [h.at[0], h.at[1] + 1.2, h.at[2]]); lab.step(0, 1); return h; });
    await shoot('blade', r);
  } else console.log('blade: no dancer drew in time');
}
console.log('errors', errors.slice(0, 8));
await b.close();
