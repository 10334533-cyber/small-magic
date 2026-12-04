// What the game costs where it is said to run badly, on a machine made slow: the processor held to a part of its
// speed (--cpu 4: a quarter), the picture as large as a good screen's (--size 2560x1440). Three things, each for some
// seconds: Cleaves, one after another, through what is built; the Shrine, standing in the village; and a fight that
// costs (Brother Ansel with the briar out and his garden up, his great briars about). For each: how long the frames
// are and the worst of them, the page's own work on a frame and the card's (as the game's own F3 says them), what is
// drawn, and the functions that took most of the page's work.
//   node tools/slow-bench.mjs [--only cleave,shrine,fight] [--cpu 4] [--size 2560x1440] [--secs 10] [--map vale] [--q low|medium|high] [--url http://127.0.0.1:5550/]
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), cpu = Number(val('cpu', '4')), [W, H] = val('size', '2560x1440').split('x').map(Number), secs = Number(val('secs', '10')), map = val('map', 'meadow'), only = val('only', 'cleave,shrine,fight').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
for (const scene of only) {
  const ctx = await b.newContext({ viewport: { width: W, height: H } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
  await p.addInitScript(() => {
    Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
    try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ }
    const f = { t: [], js: [], last: 0, on: false }; window.__frames = f;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { const t0 = performance.now(); try { cb(t); } finally { if (f.on) f.js.push(performance.now() - t0); } });
    const tick = (now) => { if (f.on && f.last) f.t.push(now - f.last); f.last = now; raf(tick); };
    raf(tick);
  });
  await p.goto(`${url}?nopad&nosound&perf&sandbox=1&map=${map}${val('q', '') ? `&q=${val('q', '')}` : ''}&mode=dummy`);
  await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 240000 });
  // (begun: an older build asks how first, on its cover)
  if (await p.locator('#modes button').count()) await p.locator('#modes button').first().click(); else await p.mouse.click(W / 2, H / 2);
  await p.waitForTimeout(2000);
  const ev = (f, a) => p.evaluate(f, a);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  let during = null;
  if (scene === 'cleave') {
    await ev(() => { const { lab } = window; lab.teleport(-6, 26, 4, 6); lab.spells.select(8); });
    during = async () => {
      await ev(() => window.lab.spells.press()); await p.waitForTimeout(80); await ev(() => window.lab.spells.release()); await p.waitForTimeout(300);
      await ev(() => window.lab.spells.cleave.steer(-0.2, -0.04)); await p.waitForTimeout(150); await ev(() => window.lab.spells.press());
      for (let i = 0; i < 10; i++) { await ev(() => window.lab.spells.cleave.steer(0.04, 0.008)); await p.waitForTimeout(30); }
      await ev(() => window.lab.spells.release()); await p.waitForTimeout(1600);
    };
  } else if (scene === 'shrine') {
    await ev(() => { const { lab } = window; lab.teleport(-6, 26, 4, 6); lab.spells.select(3); lab.spells.press(); });
    await p.waitForTimeout(400); await p.keyboard.press('Digit2'); await p.waitForTimeout(1800);
    during = async () => { await p.waitForTimeout(400); };
  } else {
    await p.waitForFunction(() => window.lab.briar?.ready, null, { timeout: 90000 });
    await ev(() => { const L = window.lab, A = L.briar, f = L.walker.feet; if (L.rival?.present) L.rival.toggle?.(); A.skip(new L.THREE.Vector3(f.x, L.world.ground(f.x, f.z - 11), f.z - 11), f); L.step?.(0, 0); A.force('second'); });
    await p.waitForTimeout(5000); await ev(() => window.lab.briar.force('garden')); await p.waitForTimeout(5000);
    during = async () => { await ev(() => { const P = window.lab.summoner; if (P && P.life < 0.6 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; } }); await p.keyboard.down('KeyA'); await p.waitForTimeout(350); await p.keyboard.up('KeyA'); };
  }
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.waitForTimeout(800);
  await ev(() => { window.__frames.t = []; window.__frames.js = []; window.__frames.on = true; });
  await cdp.send('Profiler.start');
  const t0 = Date.now(); while (Date.now() - t0 < secs * 1000) await during();
  const { profile } = await cdp.send('Profiler.stop');
  const r = await ev(() => { const f = window.__frames; f.on = false; const q = (a, k) => { const s = [...a].sort((x, y) => x - y); return +(s[Math.min(s.length - 1, Math.floor(k * s.length))] ?? 0).toFixed(1); }; return { frames: f.t.length, median: q(f.t, 0.5), p95: q(f.t, 0.95), p99: q(f.t, 0.99), worst: q(f.t, 1), over33: f.t.filter((v) => v > 33).length, over100: f.t.filter((v) => v > 100).length, js: q(f.js, 0.5), js95: q(f.js, 0.95), jsWorst: q(f.js, 1), perf: document.getElementById('perf')?.textContent?.split('\n').slice(0, 5).join(' | ') }; });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const each = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])); profile.samples.forEach((id, i) => each.set(id, (each.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
  const self = new Map(); let js = 0;
  for (const [id, us] of each) { const c = byId.get(id).callFrame; if (['(idle)', '(program)'].includes(c.functionName)) continue; js += us; const key = `${c.functionName || '(anon)'}:${c.lineNumber + 1}`; self.set(key, (self.get(key) ?? 0) + us); }
  const top = [...self].sort((a, c) => c[1] - a[1]).slice(0, 16).map(([k, us]) => `${((100 * us) / js).toFixed(1)}% ${k}`);
  // (--callers a,b: who calls those, and for how much of the page's work, what they call counted in)
  const want = val('callers', '').split(',').filter(Boolean), chains = [];
  if (want.length) {
    const parent = new Map(); for (const nd of profile.nodes) for (const c of nd.children ?? []) parent.set(c, nd.id);
    const total = new Map(), incl = (nd) => { let v = each.get(nd.id) ?? 0; for (const c of nd.children ?? []) v += incl(byId.get(c)); total.set(nd.id, v); return v; };
    incl(profile.nodes[0]);
    const by = new Map();
    for (const nd of profile.nodes) {
      if (!want.includes(nd.callFrame.functionName)) continue;
      const chain = [`${nd.callFrame.functionName}:${nd.callFrame.lineNumber + 1}`]; let q2 = parent.get(nd.id);
      for (let k = 0; k < 4 && q2; k++) { const c = byId.get(q2).callFrame; chain.push(`${c.functionName || '(anon)'}:${c.lineNumber + 1}`); q2 = parent.get(q2); }
      const key = chain.join(' < '); by.set(key, (by.get(key) ?? 0) + (total.get(nd.id) ?? 0));
    }
    for (const [k, us] of [...by].sort((a, c) => c[1] - a[1]).slice(0, 14)) chains.push(`${((100 * us) / js).toFixed(1)}%  ${k}`);
  }
  console.log(`\n== ${scene} (${map}, cpu /${cpu}, ${W}x${H}): ${JSON.stringify({ ...r, perf: undefined })}\n   F3: ${r.perf}\n   ${top.join(' | ')}${chains.length ? '\n   <- ' + chains.join('\n   <- ') : ''}${errs.length ? `\n   ERRORS ${errs.slice(0, 3).join(' ; ')}` : ''}`);
  await ctx.close();
}
await b.close();
