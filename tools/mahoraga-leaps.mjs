// How often Mahoraga leaves the ground, and for what: "does he leap again and again?" He is put before whoever plays
// with no ritual, and left to fight for so many of the game's seconds (headless, the clock stopped and stepped); each
// frame what he is doing is read (his own `debug.act`, whether he is in the air), and it is told: how many times he
// began each thing that takes him off the ground (leap, thrown, aerial, flip, blink), how many of those a minute, what
// part of the time he was in the air, the shortest while between two leaps, and the run of what he did.
//   node tools/mahoraga-leaps.mjs [--url http://127.0.0.1:5550/] [--secs 60] [--how still,round,flee,high,roof,strike]
//        [--map shibuya|vale] [--at x,z] [--awake] [--run]
// --how lize|king|briar|carmilla: that one is put 14 m from him and whoever plays far off, so that the two have only
// one another (what throws him then is hers or his).
// --how: whoever plays stands still; goes round him at a run; runs straight from him; hangs 9 m up in the air; stands
// 9 m up and 14 m off, kept there; stands still and strikes him every second with a blow that lifts (a gust's).
// --awake: with two spells learned to their end. --run: print the run of his acts. Whoever plays is kept whole.
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '60')), hows = val('how', 'still,round,flee,high,strike').split(','), map = val('map', ''), [ax, az] = val('at', '10,30').split(',').map(Number);
const awake = args.includes('--awake'), showRun = args.includes('--run'), FOES = ['lize', 'king', 'briar', 'carmilla'];
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
for (const how of hows) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => errors.push(`${how}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
  await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 400000 });
  await p.evaluate(({ ax, az, awake, foe }) => {
    const { lab } = window, { THREE } = lab;
    lab.summoner.clear(); lab.walker.place(ax, az + (foe ? 70 : 10), Math.PI);
    lab.mahoraga.wild.trial({ x: ax, z: az }, 0);
    if (foe) lab[foe].skip(new THREE.Vector3(ax + 14, lab.ground(ax + 14, az), az), new THREE.Vector3(ax, 0, az));
    if (awake) { lab.mahoraga.wild.adapt.teach('fire', 4); lab.mahoraga.wild.adapt.teach('cold', 4); }
    lab.step(1 / 60, 5);
    window.__lp = { t: 0, was: '', at: 0, air: 0, run: [], begun: {}, last: -99, least: 99, high: 0, y0: lab.walker.feet.y };
  }, { ax, az, awake, foe: FOES.includes(how) ? how : null });
  let out = null;
  for (let done = 0; done < secs * 60; done += 120) {
    out = await p.evaluate(({ how }) => {
      const { lab } = window, P = lab.summoner, w = lab.walker, M = lab.mahoraga.wild, d = window.__lp, OFF = ['leap', 'thrown', 'aerial', 'flip', 'blink'];
      for (let i = 0; i < 120; i++) {
        if (P.life < 0.5 * P.most && !P.held && !P.felled) { const m = P.most; P.clear(); P.most = m; }
        const boss = M.at, free = !P.locked;
        if (how === 'round' && w.grounded && free) {
          const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1, pull = (8 - r) * 0.02;
          w.feet.x += ((-dz / r) * 6) / 60 + (dx / r) * pull; w.feet.z += ((dx / r) * 6) / 60 + (dz / r) * pull;
        } else if (how === 'flee' && w.grounded && free) {
          const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1;
          // (straight from him at a run, turned back toward the middle before the meadow's edge)
          const far = Math.hypot(w.feet.x, w.feet.z), ex = far > 60 ? -w.feet.x / far : dx / r, ez = far > 60 ? -w.feet.z / far : dz / r;
          w.feet.x += (ex * 6) / 60; w.feet.z += (ez * 6) / 60;
        } else if ((how === 'high' || how === 'roof') && free) {
          w.flying = true; w.grounded = false; w.vel.set(0, 0, 0); w.feet.y = d.y0 + 9;
          if (how === 'roof') { const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1; if (r < 14) { w.feet.x += (dx / r) * 0.2; w.feet.z += (dz / r) * 0.2; } }
        } else if (how === 'strike' && Math.round(d.t * 60) % 60 === 0) {
          const dx = boss.x - w.feet.x, dz = boss.z - w.feet.z, r = Math.hypot(dx, dz) || 1;
          M.harm?.('wind', 30, null, new lab.THREE.Vector3(dx / r, 0, dz / r), 6, 4);
        }
        lab.step(1 / 60, 1);
        d.t += 1 / 60;
        const g = M.debug, kind = String(g.act).split(' ')[0], at = Number(String(g.act).split(' ')[1] ?? 0);
        if (g.air) d.air++;
        d.high = Math.max(d.high, M.at.y - lab.ground(M.at.x, M.at.z));
        // (a thing begun: another than the last, or the same begun over, its own count gone back)
        if (kind !== d.was || (OFF.includes(kind) && at < d.at - 0.15)) {
          d.run.push(`${d.t.toFixed(1)} ${kind}`);
          if (OFF.includes(kind)) { d.begun[kind] = (d.begun[kind] ?? 0) + 1; if (kind !== 'thrown') { d.least = Math.min(d.least, d.t - d.last); d.last = d.t; } }
          d.was = kind;
        }
        d.at = at;
      }
      return { t: d.t, air: d.air / 60, begun: d.begun, least: d.least, high: d.high, run: d.run, phase: M.phase, state: M.debug.state };
    }, { how });
  }
  const n = Object.values(out.begun).reduce((a, x) => a + x, 0);
  console.log(how.padEnd(6), `off the ground ${n} times in ${out.t.toFixed(0)} s (${((60 * n) / out.t).toFixed(1)} a minute)`, JSON.stringify(out.begun), `| in the air ${out.air.toFixed(1)} s (${((100 * out.air) / out.t).toFixed(0)}%)`, `| least between two ${out.least > 90 ? '-' : out.least.toFixed(1) + ' s'}`, `| highest ${out.high.toFixed(1)} m`, `| ${out.phase}`);
  if (showRun) console.log('   ', out.run.join(' > '));
  await p.close();
}
console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no errors');
await b.close();
process.exit(errors.length ? 1 : 0);
