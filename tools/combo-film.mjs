// Mahoraga's strings once he has learned two things to their end, filmed: he is put before whoever plays (no ritual),
// two spells taught him to the end, and left to fight; every frame is kept as a still, seen from beside the two of them.
//   node tools/combo-film.mjs [--url http://127.0.0.1:5550/] [--iris each|last] [--secs 7] [--out shots/combo] [--plain] [--acts swing,flip,blink] [--third] [--cuts 2..5]
// (--cuts: how many cuts he throws as he goes over, before the cut itself; left out, as it falls.)
// (--third: seen as whoever plays sees it, from behind them, turned to him; else from beside the two of them.)
// (--acts: what he is made to begin each time he has nothing in hand, in turn: a string from a cut, going over in the air, being elsewhere of a sudden.)
// (--plain: nothing taught him, for comparing.) Runs dist/ as served (npm run serve). The stills are made into a film with ffmpeg,
// or cut into a clip by tools/clip.py; what he began and when is written beside them (events.txt: #n how far into a string, ! its last blow, CUT the cut's instant).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), iris = val('iris', 'last'), secs = Number(val('secs', '7')), out = val('out', `shots/combo-${iris}`);
const W = Number(val('w', '1280')), H = Number(val('h', '720')), acts = val('acts', 'swing').split(','), third = args.includes('--third');
// (--rate: stills to the second of the game's time: 120 is half speed when shown at 60. --jpg: stills as JPEG, quicker to take.)
// (--still: his mind stopped: he does only what he is made to. --stay: whoever plays is left where they are thrown, not put before him again.)
const rate = Number(val('rate', '60')), jpg = args.includes('--jpg'), far0 = Number(val('far', '0')), still = args.includes('--still'), stay = args.includes('--stay'), cuts = Number(val('cuts', '0'));
// (--free: he is left to fight as he will, nothing begun for him. --round: whoever plays goes round him at a run, turning back now and then.
//  --orbit: seen by an eye that goes slowly round the two of them, nearer or further as they are. --wake s: he is taught his two spells only
//  after so many seconds; before that he knows the Cleave to its end, and no more.)
// (--shrine 4,16: at those seconds whoever plays opens the Shrine with no wall over him, its black cuts: the third of the Domain's.)
// (--close k: the orbiting eye so many times as far as it would be, 0.6 for near; and it looks the more at him.)
const close = Number(val('close', '1'));
// (--back: whoever plays backs from him at less than his walk, so that he must come after them: his dashes.)
const back = args.includes('--back');
const shrine = val('shrine', '').split(',').filter(Boolean).map(Number);
const free = args.includes('--free'), round = args.includes('--round'), orbit = args.includes('--orbit'), wake = Number(val('wake', '-1'));
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { const t = m.text(); if (/Shader Error|not compiled|program not valid/.test(t)) errors.push(t.slice(0, 600)); });
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
// (--clean: nothing of the game's own writing over the picture, its bars and its spells' row among it, for a clip.
//  --map shibuya|vale: in that place and not the meadow.)
await p.goto(`${url}?capture&nopad&nosound${args.includes('--clean') ? '&shot' : ''}${val('map', '') ? `&map=${val('map', '')}` : ''}`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 180000 });
// (and the dummy's count of blows, which the game leaves written in a still: not in a clean film)
if (args.includes('--clean')) await p.addStyleTag({ content: '#life .stats, #life .pop { display: none !important; }' });
let PX = Number(val('x', '10')), PZ = Number(val('z', '40'));
// (--open: the nearest open ground to there: nothing built within thirty metres, no tree within fourteen, dry, and not steep)
if (args.includes('--open')) {
  const at = await p.evaluate(({ PX, PZ }) => {
    const { lab, lab: { THREE } } = window, v = new THREE.Vector3();
    for (let r = 0; r < 260; r += 8) for (let a = 0; a < 6.28; a += Math.max(0.2, 8 / (r + 4))) {
      const x = PX + Math.sin(a) * r, z = PZ + Math.cos(a) * r, g = lab.ground(x, z);
      if (Math.hypot(x - lab.world.home[0], z - lab.world.home[1]) > lab.world.edge - 45 || g < lab.world.water + 0.6) continue;
      if (lab.ruin?.touches(v.set(x, g + 3, z), 30)) continue;
      if (lab.world.trees.some((t) => t && Math.hypot(t.x - x, t.z - z) < 14)) continue;
      let steep = 0; for (const [dx, dz] of [[12, 0], [-12, 0], [0, 12], [0, -12]]) steep = Math.max(steep, Math.abs(lab.ground(x + dx, z + dz) - g));
      if (steep > 2.2) continue;
      return [x, z];
    }
    return null;
  }, { PX, PZ });
  if (at) { [PX, PZ] = at; console.log(`open ground at ${PX.toFixed(0)}, ${PZ.toFixed(0)}`); } else console.log('no open ground found: where it was');
}
await p.evaluate((w) => { window.__wake = w; }, wake);
await p.evaluate(({ PX, PZ, iris, plain, still, far0 }) => {
  const { lab } = window, m = lab.mahoraga.wild;
  lab.summoner.clear(); lab.walker.place(PX, PZ, Math.PI);
  m.trial({ x: PX, z: PZ - (far0 || 5) }, 0);
  if (!plain && !(window.__wake >= 0)) { m.adapt.teach('fire', 4); m.adapt.teach('cold', 4); }
  if (window.__wake >= 0) m.adapt.teach('slash', 4);
  m.iris = iris; m.still = still;
  window.__eye = null;
}, { PX, PZ, iris, plain: args.includes('--plain'), still, far0 });
const seen = [];
for (let i = 0; i < Math.round(secs * rate); i++) {
  const t = await p.evaluate(({ acts, third, rate, far0, stay, cuts, free, round, orbit, i, shrine, close, back }) => {
    const { lab } = window, m = lab.mahoraga.wild, P = lab.summoner, w = lab.walker.feet;
    // (made whole again when low, unless he has them; and they stay about: brought back if thrown far)
    if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; }
    // (as soon as he has nothing in hand they are before him again, and he begins another string: a cut, and what it runs on into)
    const now = i / rate;
    if (window.__wake >= 0 && now >= window.__wake && !window.__woke) { window.__woke = true; m.adapt.teach('fire', 4); m.adapt.teach('cold', 4); }
    // (round him at a run, eight or nine metres off, turning back every few seconds; unless they are held, thrown or down)
    if (round && lab.walker.grounded && !P.locked) {
      const b = m.trace, dx = w.x - b.x, dz = w.z - b.z, r = Math.hypot(dx, dz) || 1, way = Math.sin(now * 0.55) > 0 ? 1 : -1, pull = (8.5 - r) * 1.2 / rate;
      w.x += ((-dz / r) * way * 5.2) / rate + (dx / r) * pull; w.z += ((dx / r) * way * 5.2) / rate + (dz / r) * pull; lab.walker.yaw = Math.atan2(b.x - w.x, b.z - w.z);
    }
    if (back && lab.walker.grounded && !P.locked) {
      const b = m.trace, dx = w.x - b.x, dz = w.z - b.z, r = Math.hypot(dx, dz) || 1, far = Math.hypot(w.x - lab.world.home[0], w.z - lab.world.home[1]), ex = far > 70 ? (lab.world.home[0] - w.x) / far : dx / r, ez = far > 70 ? (lab.world.home[1] - w.z) / far : dz / r;
      w.x += (ex * 2.2) / rate; w.z += (ez * 2.2) / rate; lab.walker.yaw = Math.atan2(b.x - w.x, b.z - w.z);
    }
    { const t0 = m.trace; window.__idle = t0.act ? 0 : (window.__idle ?? 0) + 1;
      if (!free && window.__idle > 0.37 * rate && !P.held && !P.felled && lab.walker.grounded) {
        const what = acts[(window.__turn = (window.__turn ?? -1) + 1) % acts.length], far = far0 || (what === 'blink' ? 16 : what === 'flip' ? 8 : 4);
        if (!stay) lab.walker.place(t0.x + Math.sin(t0.yaw) * far, t0.z + Math.cos(t0.yaw) * far, t0.yaw + Math.PI);
        m.force(what, what === 'flip' && cuts ? { N: cuts } : {}); window.__idle = 0;
      } }
    let opened = false;
    { const D = lab.spells.domain, due = window.__sh ??= shrine.slice(); if (D && due.length && now >= due[0] && D.phase === 'idle' && !P.locked) { due.shift(); D.cast('open', w); opened = true; } }
    lab.step(1 / rate, 1);
    const tr = m.trace, mid = [(tr.x + w.x) / 2, Math.max(tr.y, lab.ground(w.x, w.z)) + 2.6, (tr.z + w.z) / 2];
    // (seen from beside them, the eye coming after them smoothly)
    const dx = w.x - tr.x, dz = w.z - tr.z, l = Math.hypot(dx, dz) || 1, want = [mid[0] - (dz / l) * 13 + (dx / l) * 2, mid[1] + 2.2, mid[2] + (dx / l) * 13 + (dz / l) * 2];
    const e = window.__eye ??= { at: want.slice(), to: mid.slice() };
    for (let k = 0; k < 3; k++) { e.at[k] += (want[k] - e.at[k]) * 0.06 * 60 / rate; e.to[k] += (mid[k] - e.to[k]) * 0.12 * 60 / rate; }
    if (orbit) {
      // (an eye that goes slowly round the two of them: further off the further apart they are, looking between them, a little toward him, and up after him)
      const far = Math.hypot(dx, dz), R = Math.max(12, Math.min(27, far * 0.85 + 10)) * close, gy = lab.ground(w.x, w.z), v3 = window.__v3 ??= new lab.THREE.Vector3();
      const lean = close < 1 ? 0.8 : 0.58, to = [w.x - dx * lean, (w.y + 1.6) * (1 - lean + 0.03) + (tr.y + 3.2) * (lean - 0.03), w.z - dz * lean];
      // (not from inside what is built, nor from behind it: round a little further until it is clear)
      let at = null;
      for (let k = 0; k < 10 && !at; k++) {
        const a = 0.9 + now * 0.22 + (window.__turned ?? 0) + k * 0.5, x = to[0] + Math.sin(a) * R, z = to[2] + Math.cos(a) * R, y = Math.max(gy, lab.ground(x, z)) + 3.2 + 0.14 * R;
        let clear = !lab.ruin?.touches(v3.set(x, y, z), 2.6);
        for (let q = 1; q < 5 && clear; q++) clear = !lab.ruin?.touches(v3.set(x + (to[0] - x) * q / 5, y + (to[1] - y) * q / 5, z + (to[2] - z) * q / 5), 0.9);
        if (clear) { at = [x, y, z]; if (k) window.__turned = (window.__turned ?? 0) + k * 0.5; }
      }
      at ??= [to[0], to[1] + 18, to[2] + 6];
      const o = window.__orb ??= { at: at.slice(), to: to.slice() }, k1 = 1 - Math.exp(-3.2 / rate), k2 = 1 - Math.exp(-5.5 / rate);
      for (let k = 0; k < 3; k++) { o.at[k] += (at[k] - o.at[k]) * k1; o.to[k] += (to[k] - o.to[k]) * k2; }
      lab.view(o.at, o.to);
    } else if (third) { lab.third = true; lab.view(); if (!P.locked) lab.walker.yaw = Math.atan2(tr.x - w.x, tr.z - w.z); } else lab.view(e.at, e.to);
    return { opened, apart: Boolean(m.sundered), act: tr.act, n: tr.n, iris: tr.iris, fin: tr.finisher, marks: tr.marks, awake: tr.awake, life: P.life, cut: m.post.on && m.post.mode > 0, waves: tr.waves, air: tr.aloft || tr.y - lab.ground(tr.x, tr.z) > 1.5 };
  }, { acts, third, rate, far0, stay, cuts, free, round, orbit, i, shrine, close, back });
  if (t.opened) seen.push({ act: 'SHRINE', n: 0, at: i });
  if (t.apart && !seen.apart) seen.push({ act: 'APART', n: 0, at: i }); seen.apart = t.apart;
  if (t.act && (!seen.length || seen[seen.length - 1].act !== t.act || seen[seen.length - 1].n !== t.n)) seen.push({ act: t.act, n: t.n, iris: t.iris, fin: t.fin, at: i });
  if (t.marks) seen.marked = (seen.marked ?? 0) + 1;
  // (the cut: when its instant begins on the picture; and how many of his thrown cuts are in the air at most, each time he goes over)
  if (t.cut && !seen.cutting) seen.push({ act: 'CUT', n: 0, at: i }); seen.cutting = t.cut;
  if (t.awake && !seen.woke) { seen.woke = true; seen.push({ act: 'AWAKE', n: 0, at: i }); }
  await p.screenshot(jpg ? { path: `${out}/f_${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 94 } : { path: `${out}/f_${String(i).padStart(4, '0')}.png` });
}
console.log(`${Math.round(secs * rate)} stills in ${out} (iris ${iris}, ${rate} to the second)`);
const told = seen.map((s) => `${(s.at / rate).toFixed(2)}:${s.act}${s.n ? `#${s.n}` : ''}${s.fin ? '!' : ''}${s.iris ? '*' : ''}`);
console.log(told.join(' '), `| frames with a stroke in the air: ${seen.marked ?? 0}`);
// (what he began and when, kept beside the stills: what tools/clip.py's shots are chosen from)
writeFileSync(`${out}/events.txt`, `${told.join('\n')}\n`);
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
