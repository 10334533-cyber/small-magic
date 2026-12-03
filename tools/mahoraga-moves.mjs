// Mahoraga's blows, his strings, what he does in the air, the cut he takes and the cut he turns on the world: headless,
// with no ritual (he is put there, hunting), a frame at a time, and what happens printed; stills in shots/maho-*.png.
//   node tools/mahoraga-moves.mjs [--url http://127.0.0.1:5550/] [--only moves,string,juggle,sky,cut,world]
// Runs dist/ as served (npm run serve).
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), only = val('only', 'moves,string,juggle,sky,cut,world').split(',');
const W = 1280, H = 720;
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.ready !== false && window.lab?.mahoraga, null, { timeout: 180000 });
await p.waitForFunction(() => window.lab.mahoraga.ready, null, { timeout: 120000 });
const ev = (f, a) => p.evaluate(f, a);
const shot = (n) => p.screenshot({ path: `shots/maho-${n}.png` });
const PX = 10, PZ = 40;

/** Them at their place, whole; him put `far` before them, facing them; his mind stopped or not. Seen from beside. */
const set = (far, still = true, level = 0) => ev(({ PX, PZ, far, still, level }) => {
  const { lab } = window, m = lab.mahoraga.wild;
  lab.summoner.clear(); lab.walker.place(PX, PZ, Math.PI); lab.walker.flying = false;
  m.trial({ x: PX, z: PZ - far }, 0);
  m.adapt.teach?.('slash', level);
  m.still = still;
  lab.step(1 / 60, 2);
}, { PX, PZ, far, still, level });
const look = (side = 13, up = 4, back = 0) => ev(({ side, up, back }) => {
  const { lab } = window, m = lab.mahoraga.wild.trace, w = lab.walker.feet;
  const cx = (m.x + w.x) / 2, cy = Math.max(m.y, (m.y + w.y) / 2), cz = (m.z + w.z) / 2;
  lab.view([cx + side, cy + up, cz + back], [cx, cy + 2, cz]);
}, { side, up, back });
/** n frames; each: [his trace, their height off the ground, their life]. */
const run = (n, each) => ev(({ n, each }) => {
  const { lab } = window, m = lab.mahoraga.wild, out = [];
  // eslint-disable-next-line no-new-func
  const f = each ? new Function('lab', 'i', each) : null;
  for (let i = 0; i < n; i++) {
    f?.(lab, i);
    lab.step(1 / 60, 1);
    const t = m.trace, w = lab.walker.feet;
    out.push({ ...t, up: +(w.y - lab.ground(w.x, w.z)).toFixed(2), life: +lab.summoner.life.toFixed(1), most: lab.summoner.most, held: lab.summoner.held, px: w.x, pz: w.z });
  }
  return out;
}, { n, each });
const r1 = (x) => Math.round(x * 10) / 10;

if (only.includes('moves')) {
  console.log('\n== each blow, alone (his mind stopped) ==');
  for (const [kind, far, level] of [['swing', 3.8], ['backhand', 3.8], ['rise', 3.6], ['kick', 3.4], ['whirl', 3.8], ['lunge', 8.5], ['wave', 22, 2], ['chop', 3.8], ['punch', 3]]) {
    await set(far, true, level ?? 0);
    await ev((k) => window.lab.mahoraga.wild.force(k), kind);
    await look(kind === 'wave' ? 26 : 12);
    let frames = [], hitAt = -1, shotAt = false, bladeFar = 0, last = null, jump = 0;
    for (let i = 0; i < 26; i++) {
      const part = await run(6);
      for (const f of part) {
        if (last) { const d = Math.hypot(f.blade[0] - last.blade[0], f.blade[1] - last.blade[1], f.blade[2] - last.blade[2]); bladeFar += d; jump = Math.max(jump, d); }
        last = f;
        if (hitAt < 0 && f.life < f.most) hitAt = frames.length + part.indexOf(f);
      }
      frames = frames.concat(part);
      if (!shotAt && (hitAt >= 0 || frames.at(-1).u > 0.45)) { shotAt = true; await look(kind === 'wave' ? 26 : 12); await shot(`move-${kind}`); }
      if (!frames.at(-1).act && !frames.at(-1).waves) break;
    }
    const f = frames.at(-1), top = Math.max(...frames.map((x) => x.up)), ghosts = Math.max(...frames.map((x) => x.ghosts)), acts = [...new Set(frames.map((x) => x.act).filter(Boolean))];
    console.log(kind.padEnd(9), 'hit at', hitAt < 0 ? '  - ' : (hitAt / 60).toFixed(2), 's  life', String(f.life).padStart(5), ' thrown up', r1(top), 'm  moved', r1(Math.hypot(f.x - PX, f.z - (PZ - far))), 'm  blade', r1(bladeFar), 'm (most in a frame', r1(jump), ') ghosts', ghosts, ' acts', acts.join('>'), ' for', (frames.length / 60).toFixed(2), 's');
  }
}

if (only.includes('string')) {
  console.log('\n== his strings (his mind his own; they stand before him, unhurt between) ==');
  for (const [learned, hurt] of [[0, 0], [12, 0.5]]) {
    await set(4.2, false, 0);
    await ev(({ learned }) => { const m = window.lab.mahoraga.wild; for (let i = 0; i < learned; i++) m.adapt.teach?.('blast', 1 + (i % 4)); }, { learned });
    await look(14, 5);
    const seq = []; let cur = null, most = 0;
    for (let i = 0; i < 60; i++) {
      const part = await run(10, 'if (lab.summoner.life < 120 && !lab.summoner.held) { const m = lab.summoner.most; lab.summoner.clear(); lab.summoner.most = m; }');
      for (const f of part) {
        if (f.act && (!cur || cur.act !== f.act || cur.n !== f.n)) { cur = { act: f.act, n: f.n, tempo: f.tempo }; seq.push(cur); }
        if (!f.act) cur = null;
        most = Math.max(most, f.n);
      }
      if (i === 30) await shot(`string-${learned}`);
    }
    console.log(`learned ${learned}:`, seq.map((s) => `${s.act}${s.n ? `#${s.n}x${s.tempo.toFixed(2)}` : ''}`).join(' '), '| longest string', most + 1);
  }
}

if (only.includes('juggle')) {
  console.log('\n== cut up off the ground, and what he does with them there ==');
  for (const bold of [0, 1]) {
    await set(3.6, true, 0);
    await ev((bold) => { const m = window.lab.mahoraga.wild; if (bold) for (let i = 0; i < 14; i++) m.adapt.teach?.('blast', 1 + (i % 4)); m.force('rise'); }, bold);
    let frames = [], shots = 0;
    for (let i = 0; i < 90; i++) {
      const part = await run(4);
      frames = frames.concat(part);
      const f = part.at(-1);
      if (f.st === 'cut' && shots < 3 && frames.length % 12 < 4) { await look(15, 3); await shot(`juggle${bold}-${shots++}`); }
      if (f.st === 'spike' && shots < 4) { shots = 4; await look(15, 3); await shot(`juggle${bold}-spike`); }
      if (!f.act && frames.length > 60) break;
    }
    const stages = []; let was = '';
    frames.forEach((f, i) => { const s = f.act === 'aerial' ? `${f.st}${f.st === 'cut' ? f.k : ''}` : f.act; if (s !== was) { stages.push(`${(i / 60).toFixed(2)}:${s || '-'}`); was = s; } });
    const top = Math.max(...frames.map((x) => x.up)), his = Math.max(...frames.map((x) => x.y)) - frames[0].y, f = frames.at(-1);
    console.log(`bold ${bold}:`, stages.join(' '));
    console.log('   they went up', r1(top), 'm; he', r1(his), 'm; life left', f.life, '; held at the end', f.held, '; aloft at the end', f.aloft, '; ghosts most', Math.max(...frames.map((x) => x.ghosts)), '; for', (frames.length / 60).toFixed(2), 's');
  }
  console.log('\n== his hand: had, and thrown up ==');
  await set(3.2, true, 0);
  await ev(() => window.lab.mahoraga.wild.force('grab', { low: false }));
  let frames = [];
  for (let i = 0; i < 110; i++) { const part = await run(4); frames = frames.concat(part); if (!part.at(-1).act && frames.length > 80) break; }
  const acts = []; let was = '';
  frames.forEach((f, i) => { const s = f.act === 'aerial' ? `aerial.${f.st}` : f.act; if (s !== was) { acts.push(`${(i / 60).toFixed(2)}:${s || '-'}`); was = s; } });
  console.log(acts.join(' '), '| they went up', r1(Math.max(...frames.map((x) => x.up))), 'm; life left', frames.at(-1).life);
}

if (only.includes('sky')) {
  console.log('\n== whoever is in the air of themselves: he goes up to them ==');
  await set(14, true, 0);
  // (held up there, 12 m, unless he has them)
  const hover = 'if (!lab.summoner.held && !window.__fell) { const w = lab.walker; w.feet.y = lab.ground(w.feet.x, w.feet.z) + 12; w.vel.set(0, 0, 0); w.grounded = false; } if (lab.summoner.held) window.__fell = true;';
  await ev(() => { window.__fell = false; });
  await run(2, hover);
  await ev(() => window.lab.mahoraga.wild.force('skyrush'));
  let frames = [], shots = 0;
  for (let i = 0; i < 100; i++) {
    const part = await run(4, hover);
    frames = frames.concat(part);
    const f = part.at(-1);
    if ((f.st === 'cut' || f.st === 'spike') && shots < 3 && frames.length % 16 < 4) { await look(16, 2); await shot(`sky-${shots++}`); }
    if (!f.act && frames.length > 60) break;
  }
  const stages = []; let was = '';
  frames.forEach((f, i) => { const s = f.act === 'aerial' ? `${f.st}${f.st === 'cut' ? f.k : ''}${f.juggle ? '*' : ''}` : f.act; if (s !== was) { stages.push(`${(i / 60).toFixed(2)}:${s || '-'}`); was = s; } });
  console.log(stages.join(' '));
  console.log('   he went up', r1(Math.max(...frames.map((x) => x.y)) - frames[0].y), 'm; life left', frames.at(-1).life, '; aloft at the end', frames.at(-1).aloft);
}

if (only.includes('cut')) {
  console.log('\n== cut through: what is thrown, what of him goes on, and how long until he is whole ==');
  // (a Cleave through him: `cy` of the way up him, leaning `tilt`, drawn from where they stand or from his side)
  const cleave = (cy, tilt, fromSide) => ev(({ cy, tilt, fromSide }) => {
    const { lab, lab: { THREE } } = window, m = lab.mahoraga.wild, t = m.trace, at = new THREE.Vector3(t.x, t.y + 5.9 * cy, t.z);
    const w = lab.walker.feet, eye = fromSide ? new THREE.Vector3(t.x + 12, t.y + 2, t.z) : new THREE.Vector3(w.x, w.y + 1.6, w.z), to = at.clone().sub(eye), far = to.length(); to.normalize();
    const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, tilt);
    const d0 = to.clone().addScaledVector(side, -4 / far).normalize(), d1 = to.clone().addScaledVector(side, 4 / far).normalize();
    const n = new THREE.Vector3().crossVectors(d0, d1).normalize(), e2 = new THREE.Vector3().crossVectors(n, d0).normalize();
    window.__way = [to.x, to.z];
    return m.sunder({ eye, n, e1: d0, e2, theta: Math.atan2(d1.dot(e2), d1.dot(d0)), reach: far + 6 }, 'slash', 480);
  }, { cy, tilt, fromSide });
  for (const [name, cy, tilt, prep, again] of [['at the waist', 0.5, 0.2], ['across the chest', 0.72, 0.5], ['down between his feet', 0.5, 1.5708], ['at the waist, running', 0.5, 0.2, 'run'], ['in a leap', 0.5, 0.2, 'leap'], ['in the air after them', 0.5, 0.2, 'air'], ['from his side', 0.5, 0.2, 'side'], ['at the knees', 0.2, 0.05], ['at the chest, and again at the knees', 0.72, 0.3, null, 0.22]]) {
    await set(prep === 'run' ? 24 : prep ? 9 : 7, false, 0);
    let pre = [];
    const hover = prep === 'air' ? 'if (!lab.summoner.held) { const w = lab.walker; w.feet.y = lab.ground(w.feet.x, w.feet.z) + 12; w.vel.set(0, 0, 0); w.grounded = false; }' : null;
    if (prep === 'run') pre = await run(50);
    if (prep === 'leap') { await ev(() => window.lab.mahoraga.wild.force('burst')); pre = await run(26); }
    if (prep === 'air') { await run(2, hover); await ev(() => window.lab.mahoraga.wild.force('skyrush')); pre = await run(26, hover); }
    const before = pre.at(-1) ?? (await run(1))[0];
    const cutOk = await cleave(cy, tilt, prep === 'side');
    let frames = [], whole = -1;
    const tag = name.replace(/[^a-z]+/g, '-');
    for (let i = 0; i < 70; i++) {
      const part = await run(3, hover);
      frames = frames.concat(part);
      if (again && i === 6) await cleave(again, 0.1, false);
      if (i === 3 || i === 12 || i === 24) { await look(15, 4); frames = frames.concat(await run(1, hover)); await shot(`cut-${tag}-${i === 3 ? 'a' : i === 12 ? 'b' : 'c'}`); }
      if (whole < 0 && frames.at(-1).cut < 0) { whole = frames.length; break; }
    }
    // (a piece that hangs: off the ground, and not moving, before he is whole)
    const hung = frames.filter((f) => f.cut > 0.6 && f.cut < 1.25).flatMap((f) => f.pieces).filter((q) => !q.live && q.up > 3 && q.v < 0.4).length;
    const f6 = frames[Math.min(frames.length - 1, 24)], way = await ev(() => window.__way), far = f6 ? f6.pieces.filter((q) => !q.live).map((q) => `${q.far}m (${r1(q.x * way[0] + q.z * way[1])} along the cut)`) : [];
    const acts = [...new Set(frames.map((x) => x.act).filter(Boolean))], limbs = [...new Set(frames.filter((x) => x.live).map((x) => x.limbs || 'none'))];
    const went = frames.reduce((a, f, i) => a + (i ? Math.hypot(f.x - frames[i - 1].x, f.z - frames[i - 1].z) : 0), 0), end = (await run(40)).at(-1);
    console.log(name.padEnd(36), 'cut', cutOk, '| going', r1(before.going), 'm/s | thrown, after 0.4 s:', far.join(', '), '| hanging', hung, '| he has:', limbs.join(' then '), '| he went', r1(went), 'm and did:', acts.join(', ') || 'nothing', '| took', r1(frames[0].life - frames.at(-1).life), '| whole after', whole < 0 ? 'never' : (whole / 60).toFixed(2), 's | pieces left', end.pieces.length);
  }
}

if (only.includes('world')) {
  console.log('\n== the world-cutting slash ==');
  await set(30, true, 4);
  const count = () => ev(() => { const { lab } = window; const r = lab.ruin; return { loose: r?.count?.loose ?? r?.debug?.loose ?? null, trees: lab.world.trees.filter(Boolean).length, dug: lab.world.digCount ?? null }; });
  const g0 = await ev(() => { const { lab } = window, t = lab.mahoraga.wild.trace, out = []; for (let s = 6; s < 120; s += 6) out.push(lab.ground(t.x, t.z + s)); return out; });
  console.log('before', JSON.stringify(await count()));
  await ev(() => window.lab.mahoraga.wild.force('worldcut'));
  let frames = [];
  for (const n of [40, 50, 5, 6]) { frames = frames.concat(await run(n)); await ev(() => { const { lab } = window, t = lab.mahoraga.wild.trace; lab.view([t.x + 9, t.y + 4, t.z + 9], [t.x, t.y + 2.6, t.z]); }); frames = frames.concat(await run(1)); await shot(`world-ready-${frames.length}`); }
  for (let i = 0; i < 60; i++) {
    const part = await run(4); frames = frames.concat(part);
    const f = part.at(-1);
    if (i === 9 || i === 20 || i === 24 || i === 30 || i === 58) { await ev(() => { const { lab } = window, t = lab.mahoraga.wild.trace; lab.view([t.x + 30, t.y + 34, t.z - 22], [t.x, t.y, t.z + 44]); }); frames = frames.concat(await run(1)); await shot(`world-${i}`); }
    if (!f.act && frames.length > 340) break;
  }
  const g1 = await ev(() => { const { lab } = window, t = lab.mahoraga.wild.trace, out = []; for (let s = 6; s < 120; s += 6) out.push(lab.ground(t.x, t.z + s)); return out; });
  console.log('after ', JSON.stringify(await count()), '| life left', frames.at(-1).life, '| cut at', (frames.findIndex((x) => x.life < x.most) / 60).toFixed(2), 's');
  console.log('ground along his way, lower by (m):', g0.map((y, i) => r1(y - g1[i])).join(' '));
}

console.log(errors.length ? `\nERRORS:\n${[...new Set(errors)].join('\n')}` : '\nno errors on the page');
await b.close();
