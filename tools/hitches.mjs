// Where the long frames come from. The real loop at the screen's own rate (as a player has it), through casting
// the heavy spells one after another; each frame, how long each part of the game took (every system's update, the
// physics' readings, the drawing) and what WebGL was asked (programs linked, textures and buffers sent). Every frame
// over 25 ms is printed with what took its time, and at the end the sum over all of them.
//   node tools/hitches.mjs [--url http://127.0.0.1:5550/] [--size 1920x1080] [--page]
// --page: print the frames whose own work on the page's thread was over 12 ms, and not those over 25 ms long.
// --cold: a new profile with nothing cached, as a first visit (shaders compiled for the first time).
// Runs a built dist/ as served, headless.
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/');
const [W, H] = val('size', '1920x1080').split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  const g = { links: 0, linkMs: 0, tex: 0, texKB: 0, texMs: 0, buf: 0, bufKB: 0, bufMs: 0 };
  window.__glf = g;
  // (how long each frame's own work took on the page's thread: every animation callback, timed)
  g.js = 0;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => { const t0 = performance.now(); try { cb(t); } finally { g.js += performance.now() - t0; } });
  const P = WebGL2RenderingContext.prototype, wrap = (n, f) => { const o = P[n]; P[n] = function (...a) { return f.call(this, o, a); }; };
  wrap('linkProgram', function (o, a) { const t = performance.now(); const r = o.apply(this, a); g.links++; g.linkMs += performance.now() - t; return r; });
  // (a program is only really waited for when it is first asked about, or first used)
  wrap('getProgramParameter', function (o, a) { const t = performance.now(); const r = o.apply(this, a); g.linkMs += performance.now() - t; return r; });
  for (const n of ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D']) wrap(n, function (o, a) { const t = performance.now(); const r = o.apply(this, a); g.tex++; g.texMs += performance.now() - t; const w = a.length >= 9 ? a[3] : 0, h = a.length >= 9 ? a[4] : 0; g.texKB += (w * h * 4) / 1024; return r; });
  wrap('bufferData', function (o, a) { const t = performance.now(); const r = o.apply(this, a); g.buf++; g.bufMs += performance.now() - t; g.bufKB += (a[1]?.byteLength ?? (typeof a[1] === 'number' ? a[1] : 0)) / 1024; return r; });
  wrap('bufferSubData', function (o, a) { const t = performance.now(); const r = o.apply(this, a); g.buf++; g.bufMs += performance.now() - t; g.bufKB += (a[2]?.byteLength ?? 0) / 1024; return r; });
});
await p.goto(`${url}?nopad`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(400); await p.keyboard.up('KeyW');
await p.evaluate(() => {
  const { lab } = window, part = {}, glf = window.__glf;
  window.__hitch = { frames: [], part, on: true };
  // every system's update (and the like) on what the lab holds, timed, keyed by its name
  const names = ['update', 'before', 'after', 'step', 'draw', 'render', 'hold', 'tick', 'read', 'sync'];
  for (const [k, o] of Object.entries(lab)) {
    if (!o || typeof o !== 'object' || o === lab.THREE) continue;
    for (const n of names) {
      if (typeof o[n] !== 'function') continue;
      const f = o[n].bind(o), key = `${k}.${n}`;
      try { o[n] = (...a) => { const t = performance.now(); try { return f(...a); } finally { part[key] = (part[key] ?? 0) + performance.now() - t; } }; } catch { /* (a getter-only one) */ }
    }
  }
  let last = performance.now();
  const snap = () => ({ ...glf });
  let was = snap();
  const tick = (now) => {
    const h = window.__hitch;
    if (h.on) {
      const g = snap(), d = {}; for (const k in g) d[k] = g[k] - was[k]; was = g;
      const parts = Object.entries(part).filter(([, v]) => v > 0.3).sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)}`);
      h.frames.push({ ms: now - last, parts, gl: d, at: (now / 1000).toFixed(2), what: window.__doing ?? '' });
      for (const k in part) part[k] = 0;
    }
    last = now; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
const ev = (f, a) => p.evaluate(f, a);
const doing = (w) => ev((w) => { window.__doing = w; }, w);
const cast = async (i, holdMs, label, before = null) => { await doing(label); if (before) await ev(before); await ev((i) => { window.lab.spells.select(i); }, i); await p.waitForTimeout(150); await ev(() => window.lab.spells.press()); await p.waitForTimeout(holdMs); await ev(() => window.lab.spells.release()); await p.waitForTimeout(1600); };
await doing('stand'); await p.waitForTimeout(1500);
await doing('walk'); await p.keyboard.down('KeyW'); await p.waitForTimeout(2000); await p.keyboard.up('KeyW');
await cast(6, 120, 'red at the village', () => { window.lab.teleport(-6, 26, 4, 6); });
await cast(6, 120, 'red again');
await cast(0, 900, 'earth');
await cast(4, 1200, 'zoltraak');
await cast(5, 3500, 'blue held', () => { window.lab.teleport(0, 36, 0, 0); });
await p.waitForTimeout(3000);
await cast(3, 2500, 'domain');
await cast(9, 2500, 'purple');
await cast(8, 1500, 'cleave');
await cast(2, 1500, 'sky');
await cast(7, 200, 'time');
await cast(7, 200, 'time let go');
await doing('rubble walk'); await p.keyboard.down('KeyW'); await p.waitForTimeout(2500); await p.keyboard.up('KeyW');
const r = await ev(() => { window.__hitch.on = false; return window.__hitch.frames; });
const ms = r.map((f) => f.ms).sort((a, c) => a - c), q = (x) => ms[Math.min(ms.length - 1, Math.floor(x * ms.length))].toFixed(1);
console.log(`${r.length} frames: median ${q(0.5)} ms, p95 ${q(0.95)}, p99 ${q(0.99)}, worst ${ms[ms.length - 1].toFixed(1)}; over 25 ms: ${r.filter((f) => f.ms > 25).length}, over 50: ${r.filter((f) => f.ms > 50).length}`);
const sum = {};
const byPage = args.includes('--page');
for (const f of r.filter((x) => (byPage ? x.gl.js > 12 : x.ms > 25))) {
  const gl = f.gl, glTxt = `${gl.links ? `links ${gl.links} (${gl.linkMs.toFixed(0)} ms) ` : ''}${gl.texMs > 1 ? `tex ${gl.tex}x ${gl.texKB.toFixed(0)}KB ${gl.texMs.toFixed(0)}ms ` : ''}${gl.bufMs > 1 ? `buf ${gl.buf}x ${gl.bufKB.toFixed(0)}KB ${gl.bufMs.toFixed(0)}ms` : ''}`;
  console.log(`  ${f.ms.toFixed(0).padStart(4)} ms (page ${gl.js.toFixed(0)}) @${f.at} [${f.what}] ${glTxt}| ${f.parts.slice(0, 6).join(', ')}`);
  sum[f.what] = (sum[f.what] ?? 0) + 1;
}
console.log('long frames by moment:', JSON.stringify(sum));
const js = r.map((f) => f.gl.js).sort((a, c) => a - c); console.log(`page's own work a frame: median ${js[js.length >> 1].toFixed(1)} ms, p95 ${js[Math.floor(js.length * 0.95)].toFixed(1)}, worst ${js[js.length - 1].toFixed(1)}`);
if (errors.length) console.log('errors', errors.slice(0, 5));
await b.close();
