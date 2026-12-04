// The Penitent's blows, against one who stands still and against one who moves only when what is coming is settled:
// how often each is still struck. What is coming is read as it is marked (lab.briar.aims: each mark on the ground, whether
// it is settled, how long until what it tells of falls); the one who moves runs (6.6 m a second, from a stand, as walker.js has it)
// the way that takes them furthest out of all that is settled, and jumps the ring that goes along the ground.
// Headless, the clock stepped by hand.
//   node tools/penitent-dodge.mjs [lash,lashes,spear,sweep,devour,pounce,vine] [--n 10] [--far 7] [--react 0.1] [--url http://127.0.0.1:5550/]
//   node tools/penitent-dodge.mjs claws,maul,batter,skyward,grab,rush,greatmaul --two        (as he is with the briar out as it will)
//   node tools/penitent-dodge.mjs --fight 60 [--two]      (the whole fight, he choosing what he does: blows a minute, and which of them)
//   node tools/penitent-dodge.mjs pounce --n 1 --trace [--who late]      (each frame of it: what is coming, and how far outside it they are)
// --react: how long after a thing is settled the one who moves sees it (s). (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2), val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const two = args.includes('--two'), fight = Number(val('fight', 0)), n = Number(val('n', 10)), react = Number(val('react', 0));
const moves = (args[0] && !args[0].startsWith('--') ? args[0] : two ? 'claws,maul,batter,skyward,grab,rush,greatmaul,lashes,sweep' : 'lash,lashes,spear,sweep,devour,pounce,vine,sprout,thicket').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = []; p.on('pageerror', (e) => errors.push((e.stack || e.message).slice(0, 500)));
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?capture&nopad&shot&noruin&nosound`);
await p.waitForFunction(() => window.lab?.ready && window.lab.briar?.ready, null, { timeout: 180000 });
await p.evaluate(() => {
  const L = window.lab, w = L.walker, P = L.summoner, B = L.briar, RUN = 6.6, TC = 1 / 11;
  const none = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, resetHold: 0, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false, view: false, duel: null, lock: false };
  let dir = null, jump = false, policy = 'still', react = 0;
  L.setInput(() => {
    const o = { ...none, move: { x: 0, y: 0 }, look: { x: 0, y: 0 } };
    if (dir) { const sy = Math.sin(w.yaw), cy = Math.cos(w.yaw); o.move = { x: -dir[0] * cy + dir[1] * sy, y: dir[0] * sy + dir[1] * cy }; o.sprint = true; }
    if (jump) { o.jump = true; o.jumpHeld = true; jump = false; }
    return o;
  });
  // how far outside what will be struck a place is (m; less than nothing: within it)
  const clearOf = (th, x, z) => {
    if (th.kind === 'line') {
      const ax = th.a[0] + (th.b[0] - th.a[0]) * th.from, az = th.a[2] + (th.b[2] - th.a[2]) * th.from, ex = th.b[0] - ax, ez = th.b[2] - az, l2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
      return Math.hypot(x - ax - ex * t, z - az - ez * t) - th.w - 0.38;
    }
    const d = Math.hypot(x - th.c[0], z - th.c[1]);
    return th.kind === 'ring' ? Math.max(d - th.r, th.inner - d) : d - th.r;
  };
  // where they would be after t seconds, going that way from now (their speed goes to what is asked as 1 - exp(-11 t))
  const at = (u, t) => { const tx = u ? u[0] * RUN : 0, tz = u ? u[1] * RUN : 0, e = TC * (1 - Math.exp(-t / TC)); return [w.feet.x + tx * t + (w.vel.x - tx) * e, w.feet.z + tz * t + (w.vel.z - tz) * e]; };
  function think() {
    if (policy === 'still' || P.held || P.felled) { dir = null; return; }
    const all = B.aims;
    // (the ring along the ground: over it, a third of a second before it is there)
    for (const th of all) if (th.kind === 'wave') { const d = Math.hypot(w.feet.x - th.c[0], w.feet.z - th.c[1]), eta = (d - th.r) / th.speed; if (d < th.far + 0.6 && eta > 0 && eta < 0.3 && w.grounded) jump = true; }
    const ths = all.filter((th) => th.kind !== 'wave' && th.set && th.since >= react && th.left > -0.03);
    if (!ths.length) { dir = null; return; }
    // (of two ways as good, the one that does not go at him)
    const bx = B.at.x - w.feet.x, bz = B.at.z - w.feet.z, bl = Math.hypot(bx, bz) || 1;
    const score = (u) => Math.min(...ths.map((th) => clearOf(th, ...at(u, Math.max(0, th.left))))) - (u ? 0.25 * Math.max(0, (u[0] * bx + u[1] * bz) / bl) : 0);
    if (dir && score(dir) > 0.3) return;
    let best = null, bs = score(null);
    if (bs > 0.3) { dir = null; return; }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, u = [Math.sin(a), Math.cos(a)], sc = score(u); if (sc > bs) { bs = sc; best = u; } }
    dir = best;
  }
  const bot = { set(pl, r) { policy = pl; react = r; dir = null; jump = false; }, think, get dir() { return dir; } };
  const grows = () => B.vines.some((v) => v.state === 'tell' || v.state === 'grow');
  /** He is put before them, `far` off, as he is first or with the briar out as it will, doing nothing of himself. */
  const place = (two, far) => {
    L.spells.reset?.(); B.clear(); P.clear(); L.teleport(10, 40, 10, 20); L.step(1 / 60, 20);
    const f = w.feet; B.skip({ x: f.x + far, y: L.world.ground(f.x + far, f.z), z: f.z }, f); B.still = true; L.step(1 / 60, 90);
    if (two) { B.force('second'); let i = 0; while (!(B.debug.two && !B.debug.act.startsWith('ascend')) && i++ < 600) L.step(1 / 60, 1); L.step(1 / 60, 30); L.teleport(B.at.x - far, B.at.z, B.at.x, B.at.z); L.step(1 / 60, 20); }
    P.clear(); if (two) P.most = 300;
  };
  /** One of his moves, once: how often they were struck, taken hold of, and how much of their life it cost. */
  window.__trial = (k, two, far, policy, react) => {
    place(two, far); bot.set(policy, react);
    const [kind, then] = k.split(':'), f = w.feet, hits0 = P.hits; let grabbed = 0, had = false, lost = 0, was = P.life, i = 0; const by = {};
    if (kind === 'vine') { const a = Math.random() * Math.PI * 2; B.vine(f.x + Math.sin(a) * 12, f.z + Math.cos(a) * 12, {}); }
    else if (kind === 'sprout') B.sprout(f.x, f.z);
    else B.force(kind, then ? { then } : {});
    for (; i < 60 * (kind === 'garden' ? 26 : 16); i++) {
      bot.think(); const h0 = P.hits; L.step(1 / 60, 1);
      if (P.life < was) lost += was - P.life; was = P.life;
      const d = B.debug; if (d.has && !had) { grabbed++; by[B.lastBlow] = (by[B.lastBlow] ?? 0) + 1; } had = d.has;
      if (P.hits > h0 && !d.has) by[B.lastBlow] = (by[B.lastBlow] ?? 0) + 1;
      if (window.__trace && (B.aims.length || P.hits > h0)) window.__trace.push(`${(i / 60).toFixed(2)} ${d.act} ${d.stage} going ${bot.dir ? bot.dir.map((q) => q.toFixed(1)) : '-'} at ${w.feet.x.toFixed(2)},${w.feet.z.toFixed(2)} ${w.grounded ? '' : 'in the air '}${B.aims.map((t) => `${t.kind}${t.set ? '*' : ''} ${t.left.toFixed(2)}s ${t.since !== undefined ? 'since ' + t.since.toFixed(2) : ''} clear ${t.kind === 'wave' ? '' : clearOf(t, w.feet.x, w.feet.z).toFixed(2)}`).join(' | ')}${P.hits > h0 ? ' STRUCK by ' + B.lastBlow : ''}`);
      if (kind !== 'garden' && d.act === '-' && i > 40 && !grows() && !B.aims.length) break;
    }
    bot.set('still', 0);
    return { hits: P.hits - hits0, grabbed, lost, by, secs: i / 60 };
  };
  /** The whole fight, he choosing what he does, for so long: they are made whole again whenever they are low. */
  window.__fight = (two, secs, policy, react) => {
    place(two, 12); B.still = false; bot.set(policy, react);
    let hits = 0, grabbed = 0, had = false, lost = 0, was = P.life, kept = 0; const by = {}, did = {}; let last = '';
    for (let i = 0; i < secs * 60; i++) {
      if (P.life < 0.4 * P.most && !P.held && !P.felled) { const m = P.most; P.clear(); P.most = m; was = P.life; }
      bot.think(); const h0 = P.hits; L.step(1 / 60, 1);
      if (P.life < was) lost += was - P.life; was = P.life;
      const d = B.debug, act = d.act.split(' ')[0]; if (act !== last && act !== '-') did[act] = (did[act] ?? 0) + 1; last = act;
      if (d.has && !had) { grabbed++; by[B.lastBlow] = (by[B.lastBlow] ?? 0) + 1; } had = d.has; if (d.has) kept++;
      if (P.hits > h0) { hits++; if (!d.has) by[B.lastBlow] = (by[B.lastBlow] ?? 0) + 1; }
      if (P.felled) was = P.life;
    }
    bot.set('still', 0); B.still = true;
    return { hits, grabbed, lost, most: P.most, kept: kept / 60, by, did, life: B.debug.life };
  };
});
const pols = [['still', 0], ['moves', 0], ...(react > 0 ? [['late', react]] : [])];
if (fight > 0) {
  for (const [name, r] of pols) {
    const o = await p.evaluate(([two, secs, pol, r]) => window.__fight(two, secs, pol, r), [two, fight, name === 'still' ? 'still' : 'lock', r]);
    console.log(`${two ? 'briar  ' : 'first  '} ${name.padEnd(6)} ${(o.hits * 60 / fight).toFixed(1)} blows a minute, taken hold of ${(o.grabbed * 60 / fight).toFixed(1)} a minute (held ${o.kept.toFixed(1)} s), ${(100 * o.lost / fight / o.most).toFixed(2)}% of their life a second | struck by ${JSON.stringify(o.by)} | he did ${JSON.stringify(o.did)}`);
  }
} else {
  for (const k of moves) {
    const line = [k.padEnd(10)];
    for (const [name, r] of pols) {
      let hit = 0, blows = 0, grabs = 0, lost = 0; const by = {};
      for (let i = 0; i < n; i++) {
        if (args.includes('--trace')) await p.evaluate(() => { window.__trace = []; });
        const o = await p.evaluate(([k, two, far, pol, r]) => window.__trial(k, two, far, pol, r), [k, two, Number(val('far', 7)), name === 'still' ? 'still' : 'lock', r]);
        if (args.includes('--trace') && name === val('who', 'moves')) console.log((await p.evaluate(() => window.__trace)).join('\n'));
        if (o.hits || o.grabbed) hit++; blows += o.hits; grabs += o.grabbed; lost += o.lost; for (const q in o.by) by[q] = (by[q] ?? 0) + o.by[q];
      }
      line.push(`${name}: struck in ${hit}/${n} (blows ${blows}, held ${grabs}, life ${(lost / n).toFixed(1)})${Object.keys(by).length ? ' ' + JSON.stringify(by) : ''}`);
    }
    console.log(line.join(' | '));
  }
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
