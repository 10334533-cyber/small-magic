// How fast the game runs, and where the time goes. The real loop (not the stepped one of the stills), headless, with
// the frame rate uncapped, through scenes that cost: standing over the meadow, walking, Red tearing down a building
// (the physics busy), Blue gathering the meadow, the Domain, Hollow Purple. For each: frames a second (median, and the
// slow ends: the 95th and 99th percentile frame), how long the page's own JavaScript took a frame, and the functions
// that took most of it (a CPU profile). Frame time well over the JavaScript's is the card's.
//   node tools/bench.mjs [--size 1920x1080] [--only idle,red] [--secs 5] [--json out.json] [--map vale|shibuya] [--q low|medium|high] [--boss briar --only fight] [--url ...]
// Runs dist/ as served at http://127.0.0.1:5550/ (npm run serve). Close what else uses the card: it counts.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const flag = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };
const [W, H] = flag('size', '1920x1080').split('x').map(Number);
const secs = Number(flag('secs', '5'));
const only = flag('only', null)?.split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const ctx = await b.newContext({ viewport: { width: W, height: H } });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  const f = { t: [], last: 0, on: false };
  window.__frames = f;
  const tick = (now) => { if (f.on && f.last) f.t.push(now - f.last); f.last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
await p.goto(`${flag('url', 'http://127.0.0.1:5550/')}?nopad${flag('map', '') ? `&map=${flag('map', '')}` : ''}${flag('q', '') ? `&q=${flag('q', '')}` : ''}${flag('boss', '') ? `&sandbox=1&mode=boss&boss=${flag('boss', '')}` : ''}`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
// (a step, so that play has begun whatever scene comes first)
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
await p.waitForTimeout(2500);
const cdp = await ctx.newCDPSession(p);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });

const lab = (fn, arg) => p.evaluate(fn, arg);
const SCENES = {
  idle: { set: async () => { await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW'); await lab(() => { const { lab } = window; lab.spells.select(0); lab.walker.pitch = 0.02; }); } },
  walk: { set: async () => { await p.keyboard.down('KeyW'); }, after: async () => { await p.keyboard.up('KeyW'); } },
  // Red at the village's nearest building: what is built is torn apart and thrown, and lies about (the physics busy)
  red: { set: () => lab(() => { const { lab } = window; lab.teleport(-6, 26, 4, 6); lab.spells.select(6); }), during: async () => { for (let i = 0; i < 4; i++) { await lab(() => window.lab.spells.press()); await p.waitForTimeout(120); await lab(() => window.lab.spells.release()); await p.waitForTimeout(900); } } },
  // and then how it runs with all that lying about
  rubble: { set: () => lab(() => window.lab.spells.select(0)) },
  blue: { set: () => lab(() => { const { lab } = window; lab.teleport(0, 36, 0, 0); lab.spells.select(5); lab.spells.press(); }), after: () => lab(() => window.lab.spells.release()) },
  domain: { set: () => lab(() => { const { lab } = window; lab.spells.select(3); lab.spells.press(); }), after: () => lab(() => window.lab.spells.release()) },
  // one of the four fought (--boss king|lize|briar|mahoraga: he is called as the game begins); whoever plays is kept whole, and goes round him
  fight: { set: async () => { await p.waitForFunction((b) => (b === 'mahoraga' ? window.lab.mahoraga.wild : window.lab[b])?.phase === 'fight', flag('boss', 'briar'), { timeout: 60000 }); await p.waitForTimeout(1500); await p.keyboard.down('KeyA'); },
    during: async () => { for (let i = 0; i < secs * 3; i++) { await lab(() => { const P = window.lab.summoner; if (P && P.life < 0.6 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; } }); await p.waitForTimeout(300); } }, after: async () => { await p.keyboard.up('KeyA'); } },
  purple: { set: () => lab(() => { const { lab } = window; lab.spells.select(9); lab.spells.press(); }), during: async () => { await p.waitForTimeout(1500); await lab(() => window.lab.spells.release()); } },
};
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0; };
const out = {};
for (const [name, sc] of Object.entries(SCENES)) {
  if (only && !only.includes(name)) continue;
  await sc.set?.();
  await p.waitForTimeout(400);
  await lab(() => { window.__frames.t = []; window.__frames.on = true; });
  await cdp.send('Profiler.start');
  const t0 = Date.now();
  const during = sc.during?.();
  await p.waitForTimeout(secs * 1000);
  await during;
  const { profile } = await cdp.send('Profiler.stop');
  const wall = (Date.now() - t0) / 1000;
  const frames = await lab(() => { window.__frames.on = false; return window.__frames.t; });
  await sc.after?.();
  // self time by function, and all of the page's own JavaScript
  const self = new Map(), dt = profile.timeDeltas, byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const each = new Map(); profile.samples.forEach((id, i) => each.set(id, (each.get(id) ?? 0) + (dt[i] ?? 0)));
  let js = 0;
  for (const [id, us] of each) {
    const n = byId.get(id), c = n.callFrame, idle = ['(idle)', '(program)', '(garbage collector)'].includes(c.functionName);
    if (!idle) js += us;
    const key = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`;
    self.set(key, (self.get(key) ?? 0) + us);
  }
  const n = frames.length, ms = (us) => +(us / 1000).toFixed(2);
  out[name] = {
    fps: +(n / wall).toFixed(1), median: +pct(frames, 0.5).toFixed(2), p95: +pct(frames, 0.95).toFixed(2), p99: +pct(frames, 0.99).toFixed(2),
    jsPerFrame: ms(js / Math.max(1, n)),
    gc: ms(([...self].find(([k]) => k.startsWith('(garbage'))?.[1] ?? 0) / Math.max(1, n)),
    // who calls what costs most of the card's time: the uploads, and the physics' readings
    callers: (() => { const parent = new Map(); for (const nd of profile.nodes) for (const c of nd.children ?? []) parent.set(c, nd.id); const by = new Map();
      for (const [id, us] of each) { const nd = byId.get(id); if (!/^(bufferSubData|texSubImage2D|stateOf|getProgramInfoLog)$/.test(nd.callFrame.functionName)) continue; let chain = [nd.callFrame.functionName], q = parent.get(id); for (let k = 0; k < 4 && q; k++) { const c = byId.get(q).callFrame; chain.push(`${c.functionName || '(anon)'}:${c.lineNumber + 1}`); q = parent.get(q); } const key = chain.join(' < '); by.set(key, (by.get(key) ?? 0) + us); }
      return [...by].sort((a, c) => c[1] - a[1]).slice(0, 8).map(([k, us]) => `${ms(us / Math.max(1, n))} ms  ${k}`); })(),
    top: [...self].filter(([k]) => !/^\((idle|program)\)/.test(k)).sort((a, c) => c[1] - a[1]).slice(0, 14).map(([k, us]) => `${ms(us / Math.max(1, n))} ms  ${k}`),
  };
  console.log(`\n== ${name}: ${out[name].fps} fps, frame median ${out[name].median} ms, p95 ${out[name].p95}, p99 ${out[name].p99}; JS ${out[name].jsPerFrame} ms/frame (gc ${out[name].gc})`);
  for (const t of out[name].top) console.log('   ', t);
  for (const t of out[name].callers) console.log('   <-', t);
}
if (errors.length) console.log('errors', errors.slice(0, 5));
if (flag('json', null)) writeFileSync(flag('json', null), JSON.stringify(out, null, 1));
await b.close();
