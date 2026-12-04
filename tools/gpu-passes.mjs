// How long the card takes for each pass of a frame (each renderer.render: the world, its shadows, the finishing
// passes...), timed by the card itself (EXT_disjoint_timer_query_webgl2), the median over a few seconds of play.
// With --objects, each thing drawn instead (its draw, timed around it: onBeforeRender to onAfterRender).
//   node tools/gpu-passes.mjs [idle|walk|blue|rubble|domain|purple] [--objects] [--url http://127.0.0.1:5550/] [--size 1920x1080]
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const scene = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')) ?? 'idle';
const url = val('url', 'http://127.0.0.1:5550/');
const [W, H] = val('size', '1920x1080').split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
await p.goto(`${url}?nopad${val("map", "") ? "&map=" + val("map", "") : ""}${val("q", "") ? "&q=" + val("q", "") : ""}`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(400); if (scene !== 'walk') await p.keyboard.up('KeyW');
// (always the same view: from the path, looking up the meadow to the village and the hill)
if (scene !== 'walk') await p.evaluate(() => { const { lab } = window; lab.teleport(0, 40, 0, 0); lab.walker.pitch = 0.04; });
const ev = (f) => p.evaluate(f);
if (scene === 'blue') await ev(() => { const { lab } = window; lab.teleport(0, 36, 0, 0); lab.spells.select(5); lab.spells.press(); });
if (scene === 'domain') await ev(() => { const { lab } = window; lab.spells.select(3); lab.spells.press(); });
if (scene === 'rubble') { await ev(() => { const { lab } = window; lab.teleport(-6, 26, 4, 6); lab.spells.select(6); }); for (let i = 0; i < 4; i++) { await ev(() => window.lab.spells.press()); await p.waitForTimeout(120); await ev(() => window.lab.spells.release()); await p.waitForTimeout(900); } }
await p.waitForTimeout(500);
const objects = args.includes('--objects');
const r = objects ? await ev(async () => {
  const { lab } = window, R = lab.renderer, gl = R.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const pending = [], times = new Map(); let on = true, open = null;
  const label = (o) => { const n = []; for (let q = o; q && n.length < 2; q = q.parent) n.push(q.name || q.type); const m = o.material; return `${n.join('<')} [${m?.name || m?.type}${m?.isShaderMaterial ? ` ${(m.fragmentShader || '').length}ch` : ''}] ${o.isInstancedMesh ? `x${o.count}` : ''}${o.geometry?.isInstancedBufferGeometry ? `inst${o.geometry.instanceCount}` : ''} ${o.geometry?.index ? o.geometry.index.count : o.geometry?.attributes.position?.count} verts`; };
  lab.scene.traverse((o) => { if (!(o.isMesh || o.isPoints || o.isLine)) return; const b0 = o.onBeforeRender, a0 = o.onAfterRender;
    o.onBeforeRender = function (...x) { b0.apply(this, x); if (on && !open) { const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); open = [label(o) + (R.getRenderTarget() && R.getRenderTarget().isWebGLRenderTarget && R.getRenderTarget().depthTexture === undefined && R.getRenderTarget().width === R.getRenderTarget().height ? ' (shadow)' : ''), q]; } };
    o.onAfterRender = function (...x) { a0.apply(this, x); if (open) { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(open); open = null; } }; });
  let frames = 0; const t0 = performance.now();
  await new Promise((done) => { const f = () => { frames++; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  on = false; await new Promise((d) => setTimeout(d, 400));
  for (const [k, q] of pending) if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { const a = times.get(k) ?? []; a.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); times.set(k, a); }
  return { frames, passes: [...times].map(([k, a]) => [k, +(a.reduce((s2, x) => s2 + x, 0) / frames).toFixed(3), a.length]).sort((x, y) => y[1] - x[1]).slice(0, 22) };
}) : await ev(async () => {
  const R = window.lab.renderer, gl = R.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), render = R.render.bind(R);
  const pending = [], times = new Map();
  let on = true, n = 0;
  R.render = (sc, cam) => {
    if (!on) return render(sc, cam);
    const t = R.getRenderTarget(), objs = []; let count = 0;
    sc.traverseVisible?.((o) => { if (o.isMesh || o.isPoints || o.isLine) { count++; if (objs.length < 2) objs.push(o.material?.type === 'ShaderMaterial' ? (o.name || 'shader') : (o.name || o.material?.type)); } });
    const key = `#${n++ % 64} ${sc.name || sc.type} -> ${t ? `${t.width}x${t.height}` : 'screen'} (${count} drawn: ${objs.join(', ')})`;
    const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); render(sc, cam); gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push([key, q]);
  };
  // the frame's passes, in order: numbered within a frame (the loop calls render a few times a frame)
  let frames = 0; const t0 = performance.now();
  await new Promise((done) => { const f = () => { frames++; n = 0; if (performance.now() - t0 < 2500) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  on = false; R.render = render;
  await new Promise((d) => setTimeout(d, 400));
  for (const [k, q] of pending) if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { const a = times.get(k) ?? []; a.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); times.set(k, a); }
  return { frames, passes: [...times].map(([k, a]) => { const s = a.sort((x, y) => x - y); return [k, +s[s.length >> 1].toFixed(2), a.length]; }).sort((x, y) => y[1] * y[2] - x[1] * x[2]).slice(0, 16) };
});
console.log(scene, r.frames, 'frames');
for (const [k, ms, n] of r.passes) console.log(`  ${ms} ms${objects ? '/frame' : ''} x${n}  ${k}`);
await b.close();
