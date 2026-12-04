// What the page asks of WebGL each frame, counted at WebGL itself: draw calls, buffer and texture uploads (calls,
// bytes, and the time the call itself took: a long one is the page waiting on the card), program links; and how long
// the card itself took to draw a frame, where it can tell (EXT_disjoint_timer_query_webgl2).
//   node tools/gl-count.mjs [idle|walk|blue|rubble|domain|purple] [--url http://127.0.0.1:5550/] [--size 1920x1080]
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const scene = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'idle';
const url = val('url', 'http://127.0.0.1:5550/');
const [W, H] = val('size', '1920x1080').split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  const c = { on: false, draws: 0, buf: 0, bufBytes: 0, bufMs: 0, tex: 0, texBytes: 0, texMs: 0, links: 0, linkMs: 0, frames: 0, gpu: [] };
  window.__gl = c;
  const P = WebGL2RenderingContext.prototype, wrap = (name, fn) => { const o = P[name]; P[name] = function (...a) { return fn.call(this, o, a); }; };
  wrap('bufferSubData', function (o, a) { if (!c.on) return o.apply(this, a); const t = performance.now(); const r = o.apply(this, a); c.bufMs += performance.now() - t; c.buf++; const src = a[2]; c.bufBytes += a.length > 4 ? a[4] * (src?.BYTES_PER_ELEMENT ?? 1) : (src?.byteLength ?? 0); return r; });
  wrap('texSubImage2D', function (o, a) { if (!c.on) return o.apply(this, a); const t = performance.now(); const r = o.apply(this, a); c.texMs += performance.now() - t; c.tex++; c.texBytes += (a[4] ?? 0) * (a[5] ?? 0) * 4; return r; });
  wrap('linkProgram', function (o, a) { const t = performance.now(); const r = o.apply(this, a); if (c.on) { c.linkMs += performance.now() - t; c.links++; } return r; });
  for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) wrap(n, function (o, a) { if (c.on) c.draws++; return o.apply(this, a); });
});
await p.goto(`${url}?nopad${val("map", "") ? "&map=" + val("map", "") : ""}${val("q", "") ? "&q=" + val("q", "") : ""}`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(400); if (scene !== 'walk') await p.keyboard.up('KeyW');
// (always the same view: from the path, looking up the meadow to the village and the hill)
if (scene !== 'walk') await p.evaluate(() => { const { lab } = window; lab.teleport(0, 40, 0, 0); lab.walker.pitch = 0.04; });
const ev = (f) => p.evaluate(f);
if (scene === 'blue') await ev(() => { const { lab } = window; lab.teleport(0, 36, 0, 0); lab.spells.select(5); lab.spells.press(); });
if (scene === 'domain') await ev(() => { const { lab } = window; lab.spells.select(3); lab.spells.press(); });
if (scene === 'purple') await ev(() => { const { lab } = window; lab.spells.select(9); lab.spells.press(); setTimeout(() => lab.spells.release(), 1500); });
if (scene === 'rubble') { await ev(() => { const { lab } = window; lab.teleport(-6, 26, 4, 6); lab.spells.select(6); }); for (let i = 0; i < 4; i++) { await ev(() => window.lab.spells.press()); await p.waitForTimeout(120); await ev(() => window.lab.spells.release()); await p.waitForTimeout(900); } }
await p.waitForTimeout(500);
const r = await ev(async () => {
  const c = window.__gl, gl = window.lab.renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  // the card's own time: a query about each frame (the renderer's frames are one each: start before, end after)
  const queries = [];
  const R = window.lab.renderer, render = R.render.bind(R);
  let q = null;
  const onFrame = () => { if (!ext) return; if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); queries.push(q); } q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); };
  c.on = true; const t0 = performance.now();
  await new Promise((done) => { const f = () => { c.frames++; onFrame(); if (performance.now() - t0 < 3000) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  c.on = false; if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); queries.push(q); }
  await new Promise((d) => setTimeout(d, 300));
  for (const qq of queries) { if (gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE) && !gl.getParameter(ext.GPU_DISJOINT_EXT)) c.gpu.push(gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6); }
  const per = (x) => +(x / c.frames).toFixed(2), s = [...c.gpu].sort((a, b) => a - b);
  return { fps: +(c.frames / ((performance.now() - t0 - 300) / 1000)).toFixed(1), timer: Boolean(ext), gpuMedian: s.length ? +s[s.length >> 1].toFixed(2) : null, gpuP95: s.length ? +s[Math.floor(s.length * 0.95)].toFixed(2) : null,
    draws: per(c.draws), bufCalls: per(c.buf), bufKB: per(c.bufBytes / 1024), bufMs: per(c.bufMs), texCalls: per(c.tex), texKB: per(c.texBytes / 1024), texMs: per(c.texMs), links: c.links, linkMs: +c.linkMs.toFixed(1) };
});
console.log(scene, JSON.stringify(r));
await b.close();
