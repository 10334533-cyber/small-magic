// Whether whoever plays is ever somewhere else of a sudden while they fight Mahoraga or Sister Lize: each fight run
// headless a frame at a time, the player walking round the foe, and every frame in which their feet moved further
// than anything could carry them is written out, with what the foe was doing and what held them.
//   node tools/tp-check.mjs [--url http://127.0.0.1:5550/] [--secs 60] [--only mahoraga,awake,lize] [--map shibuya] [--far 2.2]
// Runs dist/ as served (npm run serve).
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '60')), only = val('only', 'awake,lize').split(','), map = val('map', ''), far = Number(val('far', '2.2'));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
for (const who of only) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => errors.push(`${who}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
  await p.waitForFunction(() => window.lab?.mahoraga?.ready && window.lab?.lize?.ready !== false, null, { timeout: 400000 });
  await p.evaluate(({ who }) => {
    const { lab, lab: { THREE } } = window; window.__turns = [];
    lab.summoner.clear(); lab.walker.place(10, 40, Math.PI);
    if (who === 'lize') lab.lize.skip(new THREE.Vector3(10, lab.ground(10, 30), 30), new THREE.Vector3(10, 0, 40));
    else { lab.mahoraga.wild.trial({ x: 10, z: 30 }, 0); if (who === 'awake') { lab.mahoraga.wild.adapt.teach('fire', 4); lab.mahoraga.wild.adapt.teach('cold', 4); } }
    lab.step(1 / 60, 5);
    lab.third = true; if (lab.input) lab.input.lock = true;
    window.__tp = { t: 0, was: null, list: [], eyes: [], foes: [] };
  }, { who });
  // (--lock: the eye held on the foe, as the middle button of the mouse does)
  if (args.includes('--lock')) { await p.mouse.move(320, 180); await p.mouse.down({ button: 'middle' }); await p.evaluate(() => window.lab.step(1 / 60, 2)); await p.mouse.up({ button: 'middle' }); }
  let out = { list: [], eyes: [], foes: [] };
  for (let done = 0; done < secs * 60; done += 120) {
    out = await p.evaluate(({ who, far }) => {
      const { lab } = window, P = lab.summoner, w = lab.walker, d = window.__tp, maho = who !== 'lize', boss = () => (maho ? lab.mahoraga.wild.trace : lab.lize.at);
      for (let i = 0; i < 120; i++) {
        if (P.life < 0.4 * P.most && !P.held && !P.felled) { const m = P.most; P.clear(); P.most = m; }
        // (round them at a run, unless held, thrown or down)
        const at = boss();
        if (w.grounded && !P.locked && at) { const dx = w.feet.x - at.x, dz = w.feet.z - at.z, r = Math.hypot(dx, dz) || 1, pull = (8 - r) * 0.02; w.feet.x += ((-dz / r) * 6) / 60 + (dx / r) * pull; w.feet.z += ((dx / r) * 6) / 60 + (dz / r) * pull; }
        const b0 = [w.feet.x, w.feet.y, w.feet.z], g0 = w.grounded, c0 = lab.camera.position.clone(), v0 = lab.camera.getWorldDirection(new lab.THREE.Vector3()), f0 = at ? [at.x, at.z] : null;
        lab.step(1 / 60, 1); d.t += 1 / 60;
        const moved = Math.hypot(w.feet.x - b0[0], w.feet.y - b0[1], w.feet.z - b0[2]);
        // (and the eye: where it is, and which way it looks; and the foe, elsewhere of a sudden)
        const eye = lab.camera.position.distanceTo(c0), turn = (Math.acos(Math.min(1, lab.camera.getWorldDirection(new lab.THREE.Vector3()).dot(v0))) * 180) / Math.PI, at1 = boss(), foe = f0 && at1 ? Math.hypot(at1.x - f0[0], at1.z - f0[1]) : 0;
        window.__turns.push(turn);
        if (eye > far + 1.5 || turn > 30) d.eyes.push({ t: +d.t.toFixed(2), eye: +eye.toFixed(1), turn: +turn.toFixed(0), feet: +moved.toFixed(1), foe: +foe.toFixed(1), held: Boolean(P.held), locked: Boolean(P.locked), act: maho ? lab.mahoraga.wild.trace.act : lab.lize.debug?.act ?? lab.lize.debug?.phase });
        if (foe > 4) d.foes.push({ t: +d.t.toFixed(2), foe: +foe.toFixed(1), to: [at1.x, at1.z].map((v) => +v.toFixed(0)), inWall: Boolean(lab.ruin?.touches(new lab.THREE.Vector3(at1.x, lab.world.ground(at1.x, at1.z) + 2, at1.z), 0.8)), fromPlayer: +Math.hypot(at1.x - w.feet.x, at1.z - w.feet.z).toFixed(1), act: maho ? lab.mahoraga.wild.trace.act : lab.lize.debug?.act ?? lab.lize.debug?.phase });
        // (and under the ground: thrown into a hill and through it)
        { const under = lab.world.ground(w.feet.x, w.feet.z) - w.feet.y; if (under > 0.3 && !P.held) d.under = Math.max(d.under ?? 0, under); }
        if (moved > far) d.list.push({ t: +d.t.toFixed(2), moved: +moved.toFixed(1), from: b0.map((v) => +v.toFixed(1)), to: [w.feet.x, w.feet.y, w.feet.z].map((v) => +v.toFixed(1)), ground: +lab.world.ground(w.feet.x, w.feet.z).toFixed(1), was: g0 ? 'ground' : 'air', now: w.grounded ? 'ground' : 'air', held: Boolean(P.held), locked: Boolean(P.locked), act: maho ? lab.mahoraga.wild.trace.act : lab.lize.debug?.act ?? lab.lize.debug?.phase });
      }
      const tt = window.__turns.slice().sort((a, c) => a - c);
      return { under: +(d.under ?? 0).toFixed(1), list: d.list, eyes: d.eyes, foes: d.foes, locked: document.getElementById('lockon')?.classList.contains('on') ?? false, turn: { p50: +tt[Math.floor(tt.length * 0.5)].toFixed(1), p95: +tt[Math.floor(tt.length * 0.95)].toFixed(1), p99: +tt[Math.floor(tt.length * 0.99)].toFixed(1), most: +tt[tt.length - 1].toFixed(1), over3: tt.filter((v) => v > 3).length } };
    }, { who, far });
  }
  console.log(`${who}${map ? ` in ${map}` : ''}, ${secs} s: the player elsewhere of a sudden ${out.list.length} times; the eye ${out.eyes.length}; the foe ${out.foes.length} (${out.foes.filter((f) => f.inWall).length} of them into something built)`);
  console.log('   the deepest whoever plays was under the ground (m):', out.under);
  console.log('   the eye held on the foe:', out.locked, '| how far it turns in a frame (degrees):', JSON.stringify(out.turn));
  { const by = {}; for (const f of out.foes) { const k = String(f.act).split(' ')[0]; by[k] = (by[k] || 0) + 1; } console.log('   the foe elsewhere of a sudden, by what it was doing:', JSON.stringify(by)); }
  for (const j of out.list.slice(0, 12)) console.log('   player', JSON.stringify(j));
  for (const j of out.eyes.slice(0, 14)) console.log('   eye', JSON.stringify(j));
  for (const j of out.foes.slice(0, 14)) console.log('   foe', JSON.stringify(j));
  await p.close();
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
