// What the Shrine (the second, Domain then 2) costs, standing: frames a second, the page's own work a frame, and the
// functions that took it (a CPU profile), headless with the frame rate uncapped. With --mh, Mahoraga is called first
// and stands in it (taken to pieces and put together, over and over).
//   node tools/shrine-perf.mjs [--mh] [--secs 4] [--url http://127.0.0.1:5550/]
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const W = 1920, H = 1080, secs = Number(val('secs', '4'));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const ctx = await b.newContext({ viewport: { width: W, height: H } });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ }
  const f = { t: [], js: [], last: 0, on: false };
  window.__frames = f;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => { const t0 = performance.now(); try { cb(t); } finally { if (f.on) f.js.push(performance.now() - t0); } });
  const tick = (now) => { if (f.on && f.last) f.t.push(now - f.last); f.last = now; raf(tick); };
  raf(tick);
});
await p.goto(`${val("url", "http://127.0.0.1:5551/")}?nopad${args.includes("--city") ? "&map=shibuya" : ""}`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const ev = (f, a) => p.evaluate(f, a);
await ev(() => window.lab.teleport(10, 40, 10, 20));
if (args.includes('--mh')) {
  await p.waitForFunction(() => window.lab.mahoraga?.ready, null, { timeout: 60000 });
  await ev(() => { window.lab.spells.select(10); window.lab.spells.press(); });
  await p.waitForTimeout(4600); await ev(() => window.lab.spells.release()); await p.waitForTimeout(8500);
}
if (args.includes('--cut')) {
  // instead of the Shrine: a Cleave through him, and how long the frames are about it
  await ev(() => { const m = window.lab.mahoraga, f = m.sunder.bind(m); window.__sunder = []; m.sunder = (sh) => { const t = performance.now(); const r = f(sh); window.__sunder.push(+(performance.now() - t).toFixed(1)); return r; }; });
  await ev(() => { window.__frames.t = []; window.__frames.js = []; window.__frames.on = true; });
  for (let k = 0; k < 3; k++) {
    await ev(() => { const { lab, lab: { THREE } } = window, at = lab.mahoraga.at.clone(); at.y += 2.6; const eye = lab.camera.position.clone(), to = at.clone().sub(eye), far = to.length(); to.normalize(); const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, 0.3); lab.spells.cleave.strike(eye, to.clone().addScaledVector(side, -4 / far).normalize(), to.clone().addScaledVector(side, 4 / far).normalize(), {}); });
    await p.waitForTimeout(3500);
  }
  const fr = await ev(() => { window.__frames.on = false; return { t: window.__frames.t, js: window.__frames.js }; });
  const q = (a, k) => { const s = [...a].sort((x, y) => x - y); return (s[Math.min(s.length - 1, Math.floor(k * s.length))] ?? 0).toFixed(1); };
  console.log('sunder took (ms):', JSON.stringify(await ev(() => window.__sunder)));
  console.log(`three Cleaves through him: frame median ${q(fr.t, 0.5)} p99 ${q(fr.t, 0.99)} worst ${q(fr.t, 1)} ms; page work p99 ${q(fr.js, 0.99)} worst ${q(fr.js, 1)} ms`);
  await b.close(); process.exit(0);
}
if (!args.includes('--idle')) await ev((i) => { const { lab } = window; lab.spells.select(i); lab.spells.press(); }, Number(val('domain', '3')));
if (!args.includes('--idle')) { await p.waitForTimeout(400); await p.keyboard.press('Digit2'); } await p.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(p);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await ev(() => { window.__frames.t = []; window.__frames.js = []; window.__frames.on = true; });
await cdp.send('Profiler.start');
await p.waitForTimeout(secs * 1000);
const { profile } = await cdp.send('Profiler.stop');
const fr = await ev(() => { window.__frames.on = false; return { t: window.__frames.t, js: window.__frames.js, phase: window.lab.spells.domain?.phase, pieces: window.lab.mahoraga?.pieces ?? 0 }; });
const q = (a, k) => { const s = [...a].sort((x, y) => x - y); return (s[Math.min(s.length - 1, Math.floor(k * s.length))] ?? 0).toFixed(1); };
console.log(`${args.includes('--mh') ? 'with Mahoraga' : 'alone'}: ${(fr.t.length / secs).toFixed(0)} fps, frame median ${q(fr.t, 0.5)} p95 ${q(fr.t, 0.95)} ms; page work median ${q(fr.js, 0.5)} p95 ${q(fr.js, 0.95)} worst ${q(fr.js, 1)} ms; domain ${fr.phase}`);
const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])), each = new Map();
profile.samples.forEach((id, i) => each.set(id, (each.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
for (const [id, us] of each) { const c = byId.get(id).callFrame; if (['(idle)', '(program)'].includes(c.functionName)) continue; const k = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`; self.set(k, (self.get(k) ?? 0) + us); }
for (const [k, us] of [...self].sort((a, c) => c[1] - a[1]).slice(0, 14)) console.log(`  ${(us / 1000 / Math.max(1, fr.t.length)).toFixed(2)} ms/frame  ${k}`);
// who calls what costs the card's time: the uploads, and asking the card things
{ const parent = new Map(); for (const nd of profile.nodes) for (const c of nd.children ?? []) parent.set(c, nd.id); const by = new Map();
  for (const [id, us] of each) { const nd = byId.get(id); if (!/^(bufferSubData|texSubImage2D|getParameter|bufferData)$/.test(nd.callFrame.functionName)) continue; const chain = [nd.callFrame.functionName]; let q = parent.get(id); for (let k = 0; k < 6 && q; k++) { const c = byId.get(q).callFrame; chain.push(`${c.functionName || '(anon)'}:${c.lineNumber + 1}`); q = parent.get(q); } const key = chain.join(' < '); by.set(key, (by.get(key) ?? 0) + us); }
  for (const [k, us] of [...by].sort((a, c) => c[1] - a[1]).slice(0, 8)) console.log(`  <- ${(us / 1000 / Math.max(1, fr.t.length)).toFixed(2)} ms  ${k}`); }
if (errors.length) console.log('errors', errors);
await b.close();
