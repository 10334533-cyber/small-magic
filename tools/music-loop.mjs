// Does each boss's music go on through the end of its recording, or does a fight fall silent? (1.35.x's cousin: after
// about four minutes a fight went on in silence for all five bosses, because a server that sends no length and no ranges,
// as tools/serve.mjs did, left the page a track of `Infinity` seconds and a second element on a connection that was
// dropped; it passed a 20 s probe.) The REAL LOOP, sound on, no `capture`: the game is begun (`lab.begin()`), the boss put
// in his fight (his own `skip` or `trial`), and the page's audio elements are watched once a second through the page's own
// `window.Audio` (the game's `createBossMusic` makes them): which are playing, how far in, how loud.
//   node tools/music-loop.mjs --url http://127.0.0.1:5566/ [--boss carmilla|mahoraga|lize|king|briar|all] [--seek 12]
//        [--watch 34] [--bare shots/dist-tools [--bare-secs 270]] [--json file]
//   default --boss all (the tracks the BUILD names: read from its own script, `file: 'boss-<k>.ogg'`, `length`), each in a
//   page of its own, one after the other, ~50 s each. Each is started, heard (an element playing, loud), then its sounding
//   element is SEEKED to `--seek` (12) s before the recording's end and watched for `--watch` (34) s through the seam:
//   WRONG if for more than 1.5 s together no element was playing while the fight ran, if the sounding position did not
//   advance, if the fight ended under it, or if the track never began. The seek asks the server for a range: it is the
//   build's own server that is tried, so it must send ranges (tools/serve.mjs does since 2026-12-06; one that does not is
//   WRONG here by "could not seek").
//   --bare <build folder>: the fault's own case, no seeking: the folder is served by a server of this tool's with NO
//   Content-Length and NO ranges (chunked), one boss (--boss, default carmilla) through its whole recording and its seam
//   by the wall clock (`--bare-secs`, default the recording's length + 20: about four and a half minutes), the same
//   verdicts. Slow: for a release, not a landing.
//   --self-test <build folder>: serves that folder with the seam broken on purpose (the crossfade never starts, the
//   element does not go round by itself and is not played again at its end: it stays paused, as it was when it stopped), runs the seek check on carmilla against it, and
//   exits 1 NAMING the fault when seen ("caught"), 3 BLIND when not.
// Stops the page's own pointer lock with guard(). Wipes and sets nothing of localStorage. Exit: 0 ok, 1 WRONG (or caught),
// 2 bad flags / a boss the build does not name, 3 self-test blind. MECHANICS: not heard by ear; headless, muted speakers.
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const norm = (u) => (u.endsWith('/') ? u : `${u}/`);
const url = norm(val('url', 'http://127.0.0.1:5550/')), bossAsk = val('boss', null), seekBack = Number(val('seek', 12)), watchSecs = Number(val('watch', 34));
const bare = val('bare', null), selfTest = val('self-test', null);
const ZONE = { wild: 'mahoraga' };
guard(chromium);
const errors = [];

// ---- the tracks, as the build names them
async function tracksOf(base) {
  const html = await (await fetch(base)).text();
  const todo = [...html.matchAll(/(?:src|href)="(\.?\/?[^"]*assets\/[^"]+\.js)"/g)].map((m) => new URL(m[1], base).href), seen = new Set(), found = {};
  // (the page's script and the chunks it names, two deep: the game's own chunk is imported by name, not linked from the page)
  for (let depth = 0; depth < 3 && todo.length; depth++) {
    for (const s of todo.splice(0)) {
      if (seen.has(s)) continue; seen.add(s);
      const text = await (await fetch(s)).text();
      for (const m of text.matchAll(/(\w+):\s*\{\s*file:\s*["'](boss-[a-z]+\.ogg)["'],\s*level:\s*[\d.]+,\s*length:\s*([\d.]+)\s*\}/g)) found[m[1]] = { file: m[2], length: Number(m[3]) };
      for (const m of text.matchAll(/["'](\.\/[\w.-]+\.js)["']/g)) todo.push(new URL(m[1], s).href);
    }
  }
  return found;
}

// ---- servers of this tool's own
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
function serve(root, port, { noLength = false, patches = [], hits = new Set() } = {}) {
  const srv = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(root, path)); if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
    const ext = extname(file).toLowerCase(), type = TYPES[ext] ?? 'application/octet-stream';
    if (ext === '.js' && patches.length) { let t = readFileSync(file, 'utf8'); for (const [a, b] of patches) if (a.test(t)) { t = t.replace(a, b); hits.add(String(a).slice(0, 40)); } res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }); res.end(t); return; }
    // (no Content-Length, no Accept-Ranges, a Range ignored: chunked, as the old serve.mjs sent it)
    const size = statSync(file).size, range = noLength ? null : /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range && (range[1] !== '' || range[2] !== '')) {
      const start = range[1] === '' ? Math.max(0, size - Number(range[2])) : Number(range[1]), end = range[1] === '' || range[2] === '' ? size - 1 : Math.min(size - 1, Number(range[2]));
      res.writeHead(206, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
      createReadStream(file, { start, end }).pipe(res); return;
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store', ...(noLength ? {} : { 'Content-Length': size, 'Accept-Ranges': 'bytes' }) });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok(srv)));
}

// ---- one boss, one page
async function watchBoss(b, base, key, def, { seek, secs }) {
  const p = await b.newPage({ viewport: { width: 320, height: 180 } });
  p.on('pageerror', (e) => errors.push(`${key}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { window.__a = []; const A = window.Audio; window.Audio = function (...x) { const a = new A(...x); window.__a.push(a); return a; }; window.Audio.prototype = A.prototype; });
  await p.goto(`${base}?sandbox=1&nopad`);
  await p.waitForFunction((k) => window.lab?.ready && window.lab?.[k === 'mahoraga' ? 'mahoraga' : k]?.ready, key, { timeout: 420000 });
  await p.evaluate(() => { window.lab.begin?.(); });
  await p.mouse.click(160, 90); await p.waitForTimeout(500);
  const fight = await p.evaluate(async (k) => {
    const { lab, lab: { THREE } } = window; lab.summoner.clear(); lab.walker.place(4, 44, Math.PI);
    if (k === 'mahoraga') lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0);
    else lab[k].skip(new THREE.Vector3(4, lab.ground(4, 30), 30), new THREE.Vector3(4, 0, 44));
    window.__keep = setInterval(() => { const P = lab.summoner, m = P.most; if (P.life < 0.5 * m) { P.clear(); P.most = m; } }, 400);
    await new Promise((r) => setTimeout(r, 1500));
    return k === 'mahoraga' ? lab.mahoraga.wild.phase : lab[k].phase;
  }, key);
  const res = { key, length: def.length, fight, heard: false, silent: 0, worstSilent: 0, advanced: 0, seeked: null, ended: false, rows: [] };
  const snap = () => p.evaluate((f) => { const live = window.__a.filter((a) => a.src.includes(f)); return { el: live.map((a) => ({ t: a.currentTime, paused: a.paused, v: a.volume, d: a.duration, bad: Boolean(a.error) })), phase: window.lab.mahoraga.wild?.phase, other: window.lab.carmilla?.phase }; }, def.file);
  let sought = false, lastPos = null, posRun = 0;
  for (let i = 0; i < secs + 40; i++) {
    await p.waitForTimeout(1000);
    const s = await snap(), playing = s.el.filter((e) => !e.paused && e.v > 0.0005);
    if (!res.heard) { if (playing.length) { res.heard = true; res.heardAt = i; } else if (i > 40) break; else continue; }
    if (seek != null && !sought) {
      sought = true;
      const r = await p.evaluate(({ f, to }) => { const a = window.__a.filter((x) => x.src.includes(f) && !x.paused)[0]; if (!a) return null; const before = a.currentTime; try { a.currentTime = to; } catch (e) { return { error: String(e) }; } return { before, to }; }, { f: def.file, to: def.length - seek });
      await p.waitForTimeout(1500);
      const after = await snap(); const at = after.el.find((e) => !e.paused);
      res.seeked = r && !r.error && at && Math.abs(at.t - (def.length - seek)) < 3 ? `to ${(def.length - seek).toFixed(1)} s (from ${r.before.toFixed(1)}), now at ${at.t.toFixed(1)}` : false;
      if (!res.seeked) { res.seekFailed = r?.error ?? `asked ${(def.length - seek).toFixed(1)}, the element is at ${at ? at.t.toFixed(1) : 'none playing'}`; break; }
      res.watchFrom = i; continue;
    }
    res.watched = (res.watched ?? 0) + 1; res.silent = playing.length ? 0 : res.silent + 1; res.worstSilent = Math.max(res.worstSilent, res.silent);
    const cur = playing.length ? Math.max(...playing.map((e) => e.t)) : null;
    if (lastPos != null && cur != null && cur !== lastPos) posRun++;
    lastPos = cur ?? lastPos;
    if (i % 3 === 0 || !playing.length) res.rows.push(`${i}s ${s.el.map((e) => `[${e.t.toFixed(1)} ${e.paused ? 'PAUSED' : 'play'} v${e.v.toFixed(3)}${e.bad ? ' ERR' : ''}]`).join('')}`);
    const fought = await p.evaluate((k) => (k === 'mahoraga' ? window.lab.mahoraga.wild.phase : window.lab[k].phase), key);
    if (fought !== 'fight') { res.ended = true; break; }
    if (seek != null ? i - (res.watchFrom ?? 0) >= secs : i >= secs) break;
  }
  res.advanced = posRun;
  await p.close(); return res;
}
function verdict(r, bareMode) {
  const bad = [];
  if (r.fight !== 'fight') bad.push(`${r.key}: the boss never came to his fight (phase ${r.fight}): nothing was looked at`);
  else if (!r.heard) bad.push(`${r.key}: no element of ${r.key}'s track ever played (sound on, fight begun): the track never began`);
  else if (r.seeked === false) bad.push(`${r.key}: could not seek to ${(r.length - seekBack).toFixed(0)} s (${r.seekFailed}): the server gives no ranges`);
  else {
    if (r.ended) bad.push(`${r.key}: the fight ended under the music (kept whole by this tool: a fault)`);
    if (r.worstSilent > 1.5) bad.push(`${r.key}: SILENT for ${r.worstSilent} s together, no element playing while the fight ran`);
    if (r.advanced < 5 || r.advanced < 0.7 * (r.watched ?? 0)) bad.push(`${r.key}: the sounding position advanced in only ${r.advanced} of ${r.watched ?? 0} seconds watched`);
  }
  return bad;
}
const launch = () => chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] });

async function runAll(base, keysAsk, opts, label) {
  const found = await tracksOf(base), keys = Object.keys(found);
  const out = { bad: [], lines: [], looked: 0 };
  if (!keys.length) { out.bad.push(`${label}: the build names no boss track (BOSS_TRACKS not found in its script): nothing was looked at`); return out; }
  const todo = keysAsk === 'all' ? keys : keysAsk.split(',');
  for (const k of todo) if (!found[k]) { console.log(`the build ${base} has no track for ${k} (it names: ${keys.join(', ')})`); process.exit(2); }
  const b = await launch();
  for (const k of todo) {
    const r = await watchBoss(b, base, k, found[k], opts);
    const bad = verdict(r, false); out.bad.push(...bad);
    out.looked += r.watched ?? 0;
    out.lines.push(`   ${bad.length ? 'WRONG' : 'ok   '} ${k} (${label}): recording ${r.length} s, ${r.seeked ? `seeked ${r.seeked}` : 'no seek'}, heard ${r.heard ? `from ${r.heardAt}s` : 'never'}, longest silence ${r.worstSilent} s, position advanced in ${r.advanced} of the ${r.watched ?? 0} seconds watched`);
    for (const row of r.rows.slice(-6)) out.lines.push(`        ${row}`);
  }
  await b.close(); return out;
}

if (selfTest) {
  const root = resolve(selfTest);
  const hits = new Set(), srv = await serve(root, Number(val('port', 5710)), { hits, patches: [[/if \(e\) e\.loop = !\(tr\.x > 0 && n === tr\.cur\);/, 'if (e) e.loop = false;'], [/tr\.x === 0 && !a\.paused && !a\.ended && left < seam && ready/, 'tr.x === 0 && !a.paused && !a.ended && left < -99 && ready'], [/if \(on && !waiting && cur\.paused && \(v > 0 \|\| hold\) && !tr\.dead\) play\(cur, tr\);/, 'if (on && !waiting && cur.paused && !cur.ended && (v > 0 || hold) && !tr.dead) play(cur, tr);']] });
  const out = await runAll(`http://127.0.0.1:${val('port', 5710)}/`, bossAsk ?? 'carmilla', { seek: seekBack, secs: watchSecs }, 'seam broken');
  srv.close();
  out.lines.forEach((l) => console.log(l));
  if (hits.size < 3) { console.log(`BLIND   self-test: only ${hits.size} of 3 patches matched the script: the seam was not broken`); process.exit(3); }
  console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
  if (out.bad.length) { console.log(`WRONG   self-test: planted: the crossfade never starts, the element does not go round by itself, and an element at its end is not played again (the seam broken as it was in the fault: paused for good at the end of the first pass)`); out.bad.forEach((x) => console.log(`   named: ${x}`)); console.log('SELF-TEST: planted fault seen and named (exit 1 = caught)'); process.exit(1); }
  console.log('BLIND   self-test: the seam was broken and the guard said ok: it cannot fail here'); process.exit(3);
}

const t0 = Date.now();
const main = await runAll(url, bossAsk ?? 'all', { seek: seekBack, secs: watchSecs }, url);
let all = main;
if (bare) {
  const root = resolve(bare), port = 5711;
  const srv = await serve(root, port, { noLength: true });
  const key = bossAsk && bossAsk !== 'all' ? bossAsk : 'carmilla';
  const found = await tracksOf(`http://127.0.0.1:${port}/`);
  const secs = Number(val('bare-secs', Math.round((found[key]?.length ?? 260) + 20)));
  const o2 = await runAll(`http://127.0.0.1:${port}/`, key, { seek: null, secs }, 'bare server: no length, no ranges');
  srv.close(); all = { bad: [...main.bad, ...o2.bad], lines: [...main.lines, ...o2.lines], looked: main.looked + o2.looked };
}
console.log(`music-loop on ${url}${bare ? ` and ${bare} through a bare server` : ''}`);
all.lines.forEach((l) => console.log(l));
all.bad.forEach((x) => console.log(`   WRONG ${x}`));
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
if (!all.looked) all.bad.push('nothing was looked at');
console.log(`${all.bad.length ? 'WRONG' : 'ok'}: ${all.lines.filter((l) => /ok  |WRONG/.test(l)).length} tracks watched, ${all.bad.length} faults, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(all.bad.length ? 1 : 0);
