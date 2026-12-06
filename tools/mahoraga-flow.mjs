// How Mahoraga's going and his blows run into one another: "does he dash, stop, and only then strike?" He is put
// before whoever plays with no ritual and left to fight for so many of the game's seconds (headless, the clock stopped
// and stepped); each frame what he is doing, how fast he goes and whether he is in a dash are read, and it is told:
//   after a dash   how long from the dash's end to the next blow's instant (s: mean, least, most), and how many dashes
//   at the blow    how fast he is going at the instant each first blow lands (m/s, mean), and how many of them land
//                  with him going over 1.5 m/s ("in motion")
//   before a blow  how fast he went, on the mean, while he drew back for each first blow that was not a lunge and was
//                  not begun in a dash (m/s): his walk kept, or stopped
//   standing       what part of the time he has nothing in hand and stands (under 0.3 m/s)
//   blows a minute, and what whoever plays lost a minute (of 100) and how many blows reached them
//   node tools/mahoraga-flow.mjs [--url http://127.0.0.1:5550/] [--secs 60] [--how still,round,flee] [--awake] [--map shibuya]
// A blow's instant is taken from what each needs (mahoraga-mind.js MOVES `at`, over its length); a first blow is one
// not run on into from another (his strings come on by a step of their own). Whoever plays is kept whole.
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '60')), hows = val('how', 'still,round,flee').split(','), map = val('map', ''), awake = args.includes('--awake');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
for (const how of hows) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => errors.push(`${how}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
  await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 400000 });
  await p.evaluate(({ awake }) => {
    const { lab } = window;
    lab.summoner.clear(); lab.walker.place(10, 40, Math.PI);
    lab.mahoraga.wild.trial({ x: 10, z: 30 }, 0);
    if (awake) { lab.mahoraga.wild.adapt.teach('fire', 4); lab.mahoraga.wild.adapt.teach('cold', 4); }
    lab.step(1 / 60, 5);
    // (when each lands, as a part of its length: mahoraga-mind.js MOVES.at over mahoraga.js ACTS.dur)
    window.__fl = { t: 0, was: '', at: 0, slide: false, slideEnd: -1, gaps: [], dashes: 0, speeds: [], came: [], from: null, still: 0, blows: 0, lost: 0, lifeWas: lab.summoner.life / lab.summoner.most, hits0: lab.summoner.hits, landed: new Set(),
      AT: { swing: 0.68 / 1.5, chop: 1.0 / 1.9, punch: 0.53 / 1.15, backhand: 0.45, whirl: 0.5, lunge: 0.5, rise: 0.5, kick: 0.5 } };
  }, { awake });
  let out = null;
  for (let done = 0; done < secs * 60; done += 120) {
    out = await p.evaluate(({ how }) => {
      const { lab } = window, P = lab.summoner, w = lab.walker, M = lab.mahoraga.wild, d = window.__fl;
      for (let i = 0; i < 120; i++) {
        if (P.life < 0.5 * P.most && !P.held && !P.felled) { const m = P.most; P.clear(); P.most = m; d.lifeWas = P.life / P.most; }
        const boss = M.at, free = !P.locked;
        if (how === 'round' && w.grounded && free) {
          const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1, pull = (8 - r) * 0.02;
          w.feet.x += ((-dz / r) * 6) / 60 + (dx / r) * pull; w.feet.z += ((dx / r) * 6) / 60 + (dz / r) * pull;
        } else if (how === 'back' && w.grounded && free) {
          // (backing from him at less than his walk, turned back toward the middle before the meadow's edge)
          const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1, far = Math.hypot(w.feet.x, w.feet.z), ex = far > 60 ? -w.feet.x / far : dx / r, ez = far > 60 ? -w.feet.z / far : dz / r;
          w.feet.x += (ex * 2.2) / 60; w.feet.z += (ez * 2.2) / 60;
        } else if (how === 'flee' && w.grounded && free) {
          const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1, far = Math.hypot(w.feet.x, w.feet.z), ex = far > 60 ? -w.feet.x / far : dx / r, ez = far > 60 ? -w.feet.z / far : dz / r;
          w.feet.x += (ex * 6) / 60; w.feet.z += (ez * 6) / 60;
        }
        const x0 = boss.x, z0 = boss.z;
        lab.step(1 / 60, 1);
        d.t += 1 / 60;
        const g = M.debug, parts = String(g.act).split(' '), kind = parts[0], at = Number(parts[1] ?? 0), sp = Math.hypot(M.at.x - x0, M.at.z - z0) * 60, sliding = Boolean(g.slide);
        const k = P.life / P.most; if (k < d.lifeWas) d.lost += (d.lifeWas - k) * 100; d.lifeWas = k;
        // (a dash: the long slide of a burst, not the short step of a string)
        if (d.slide && !sliding && d.dashing) { d.slideEnd = d.t; d.dashes++; }
        if (sliding && !d.slide) d.dashing = d.was === 'burst' || kind === 'burst';
        d.slide = sliding;
        const begun = kind !== d.was || at < d.at - 0.15;
        // (and his being elsewhere of a sudden is a dash as well: from the instant he is there)
        if (begun) d.blinked = false;
        if (kind === 'blink' && at >= 0.45 && !d.blinked) { d.blinked = true; d.slideEnd = d.t; d.dashes++; }
        if (begun) { d.first = kind in d.AT && !['swing', 'chop', 'punch', 'backhand', 'whirl', 'lunge', 'rise', 'kick', 'blink'].includes(d.was); d.from = { x: M.at.x, z: M.at.z, t: d.t, plain: kind !== 'lunge' && !sliding }; d.hit = false; }
        if (kind in d.AT && !d.hit && at >= d.AT[kind]) {
          d.hit = true; d.blows++;
          if (d.slideEnd >= 0) { d.gaps.push(d.t - d.slideEnd); d.slideEnd = -1; }
          if (d.first) { d.speeds.push(sp); if (d.from.plain && d.t - d.from.t > 0.1) d.came.push(Math.hypot(M.at.x - d.from.x, M.at.z - d.from.z) / (d.t - d.from.t)); }
        }
        if (kind === '-' && sp < 0.3) d.still++;
        d.was = kind; d.at = at;
      }
      const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
      return { t: d.t, dashes: d.dashes, gap: [mean(d.gaps), Math.min(...d.gaps, 99), Math.max(...d.gaps, 0)], gaps: d.gaps.length, speed: mean(d.speeds), moving: d.speeds.filter((s) => s > 1.5).length, firsts: d.speeds.length, came: mean(d.came), plain: d.came.length, still: d.still / 60, blows: d.blows, lost: d.lost, hits: P.hits - d.hits0, phase: M.phase };
    }, { how });
  }
  const f = (x) => x.toFixed(2), m = 60 / out.t;
  console.log(how.padEnd(6), `after a dash ${out.gaps ? `${f(out.gap[0])} s to the blow (${f(out.gap[1])} to ${f(out.gap[2])}; ${out.gaps} of ${out.dashes} dashes)` : `no blow (${out.dashes} dashes)`}`,
    `| at the blow ${f(out.speed)} m/s, ${out.moving} of ${out.firsts} first blows in motion`, `| drawing back for a blow he went ${f(out.came)} m/s (${out.plain} blows)`, `| standing ${((100 * out.still) / out.t).toFixed(0)}% of the time`,
    `| ${(out.blows * m).toFixed(0)} blows a minute`, `| whoever plays lost ${(out.lost * m).toFixed(0)} a minute, ${(out.hits * m).toFixed(0)} blows reached them`, `| ${out.phase}`);
  await p.close();
}
console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no errors');
await b.close();
process.exit(errors.length ? 1 : 0);
