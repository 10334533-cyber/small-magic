// Mahoraga and Brother Ansel in the one place, each against the other (headless, a frame at a time), whoever plays
// standing far off. What is counted: what each did and for how long, what each took from the other, how often and for
// how long Mahoraga was off the ground (and thrown how high), how often he was held, cut or bound by the briar, what
// of Ansel's he has learned; and stills of it now and again (shots/pv-NN.jpg) and a line of what both were doing,
// every half second, to read through (shots/pv-log.txt).
//   node tools/penitent-versus.mjs [--url http://127.0.0.1:5550/] [--secs 60] [--two] [--map vale] [--stills 12]
// (--two: the briar is out of him as it will from the first.)                              (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '60')), map = val('map', ''), two = args.includes('--two'), stills = Number(val('stills', '12'));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound&shot${map ? `&map=${map}` : ''}`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready && window.lab?.briar?.ready, null, { timeout: 400000 });
await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
await p.evaluate(({ two }) => {
  const { lab, lab: { THREE } } = window;
  lab.summoner.clear(); lab.walker.place(10, 120, Math.PI);
  lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0);
  lab.briar.skip(new THREE.Vector3(18, lab.ground(18, 30), 30), new THREE.Vector3(4, 0, 30));
  lab.step(1 / 60, 5);
  if (two) { lab.briar.force('second'); }
  window.__f = { apart: 0, aparts: 0, pieces: 0, wasApart: false, t: 0, up: 0, ups: 0, wasUp: false, upFor: 0, upMost: 0, highest: 0, his: {}, hers: {}, log: [], m0: null, a0: null, ang: 0.4, eye: null };
}, { two });
const dt = 1 / 60, frames = Math.round(secs * 60), every = Math.max(1, Math.floor(frames / Math.max(1, stills)));
let shot = 0;
for (let f = 0; f < frames; f++) {
  await p.evaluate(({ dt }) => {
    const { lab } = window, g = window.__f, M = lab.mahoraga.wild, A = lab.briar, mt = M.trace, ad = A.debug;
    lab.step(dt, 1); g.t += dt;
    const me = lab.mahoraga.entity, he = A.entity;
    g.m0 ??= M.life; g.a0 ??= ad.life;
    const high = me.pos.y - lab.ground(me.pos.x, me.pos.z), up = high > 0.6;
    if (up) { g.up += dt; g.upFor += dt; g.highest = Math.max(g.highest, high); if (!g.wasUp) g.ups++; } else { g.upMost = Math.max(g.upMost, g.upFor); g.upFor = 0; }
    g.wasUp = up;
    if (M.sundered) { g.apart += dt; g.pieces = Math.max(g.pieces, M.pieces); if (!g.wasApart) g.aparts++; } g.wasApart = M.sundered;
    const ha = mt.act || '-', aa = String(ad.act).split(' ')[0] || '-';
    g.his[ha] = (g.his[ha] ?? 0) + dt; g.hers[aa] = (g.hers[aa] ?? 0) + dt;
    if (Math.round(g.t * 60) % 30 === 0) g.log.push(`${g.t.toFixed(1)}  M ${ha.padEnd(10)} ${up ? `up ${high.toFixed(1)}` : 'down   '} life ${(M.life * 100).toFixed(0)}%  |  A ${aa.padEnd(10)} ${ad.stage ?? ''} foe ${ad.foe} life ${ad.life} canes ${ad.canes}${ad.two ? ' two' : ''}${ad.garden ? ' garden' : ''}  far ${Math.hypot(me.pos.x - he.pos.x, me.pos.z - he.pos.z).toFixed(1)}`);
    // (the eye: on the two of them, from a way off, going slowly round)
    const mx = (me.pos.x + he.pos.x) / 2, mz = (me.pos.z + he.pos.z) / 2, far = Math.hypot(me.pos.x - he.pos.x, me.pos.z - he.pos.z), w = [mx, Math.min(me.pos.y, he.pos.y), mz, far];
    g.eye = g.eye ? g.eye.map((v, j) => v + (w[j] - v) * 3 * dt) : w; g.ang += dt * 0.1;
    const R = Math.max(13, g.eye[3] * 0.7 + 9), ex = g.eye[0] + Math.cos(g.ang) * R, ez = g.eye[2] + Math.sin(g.ang) * R;
    lab.view([ex, Math.max(g.eye[1] + 5, lab.ground(ex, ez) + 2.5), ez], [g.eye[0], g.eye[1] + 3, g.eye[2]]);
  }, { dt });
  if (stills && f % every === every - 1) await p.screenshot({ path: `shots/pv-${String(shot++).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 80 });
}
const r = await p.evaluate(() => {
  const { lab } = window, g = window.__f, M = lab.mahoraga.wild, A = lab.briar;
  const top = (o) => Object.entries(o).sort((a, c) => c[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ');
  return { secs: +g.t.toFixed(1), mahoraga: { tookPct: +((g.m0 - M.life) * 100).toFixed(1), offGround: `${g.up.toFixed(1)} s in ${g.ups} times, longest ${Math.max(g.upMost, g.upFor).toFixed(1)} s, highest ${g.highest.toFixed(1)} m`, cutApart: `${g.aparts} times, ${g.apart.toFixed(1)} s in all, ${g.pieces} pieces at most`, did: top(g.his), learned: lab.mahoraga.adapt?.debug ?? null }, ansel: { took: g.a0 - A.debug.life, did: top(g.hers), foe: A.debug.foe, versus: A.versus ?? null }, log: g.log };
});
writeFileSync('shots/pv-log.txt', r.log.join('\n') + '\n'); delete r.log;
console.log(JSON.stringify(r, null, 1), errors.length ? `\nERRORS: ${[...new Set(errors)].join(' ; ')}` : '\nno errors');
await b.close();
