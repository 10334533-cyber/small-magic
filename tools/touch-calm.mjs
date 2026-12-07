// The stick and the cast by touch, in the sandbox where nothing strikes back: how far a walk and a sprint go, and
// whether a cast tapped and a cast held are casts.
//   node tools/touch-calm.mjs [url]     (stills into shots/touch-a/)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:5612/', W = 844, H = 390;
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
const down = new Map();
const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down.entries()].map(([id, [x, y]]) => ({ x, y, id })) });
const press = async (id, x, y) => { down.set(id, [x, y]); await send('touchStart'); };
const drag = async (id, x, y, steps = 6) => { const [x0, y0] = down.get(id); for (let i = 1; i <= steps; i++) { down.set(id, [x0 + (x - x0) * i / steps, y0 + (y - y0) * i / steps]); await send('touchMove'); await p.waitForTimeout(16); } };
const lift = async (id) => { down.delete(id); await send(down.size ? 'touchMove' : 'touchEnd'); };
const mid = async (sel) => { const r = await p.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const at = () => p.evaluate(() => { const f = window.lab.walker.feet; return [f.x, f.y, f.z]; });
const far = (a, c) => Math.hypot(c[0] - a[0], c[2] - a[2]).toFixed(2);
mkdirSync('shots/touch-a', { recursive: true });
await p.goto(url);
await p.waitForSelector('#launch button', { timeout: 30000 }); await p.waitForTimeout(600);
for (const text of ['Sandbox', 'The meadow']) { await p.locator('#launch button', { hasText: text }).first().tap(); await p.waitForTimeout(350); }
for (let i = 0; i < 240; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.lab?.ready === true).catch(() => false)) break; }
await p.waitForTimeout(1000); await press(1, W / 2, H / 2); await p.waitForTimeout(80); await lift(1); await p.waitForTimeout(1500);
console.log('spells api', await p.evaluate(() => Object.keys(window.lab.spells).join(' ')), '| lock', await p.evaluate(() => window.lab.lockon?.on), '| life api', await p.evaluate(() => Object.keys(window.lab.life ?? {}).join(' ')));
// (the eye let go, so that the walk is straight)
{ const [x, y] = await mid('#touch .b.lock'); if (await p.evaluate(() => window.lab.lockon?.on)) { await press(9, x, y); await p.waitForTimeout(60); await lift(9); await p.waitForTimeout(300); } }
const sx = W * 0.16, sy = H * 0.68;
for (const [name, dy] of [['half tilt', 32], ['full tilt', 58], ['past the rim', 120]]) {
  await p.waitForTimeout(500); const a = await at();
  await press(1, sx, sy); await drag(1, sx, sy - dy, 5); await p.waitForTimeout(1500);
  const st = await p.evaluate(() => { const i = window.lab.input.read(0); return { move: i.move, sprint: i.sprint, fast: document.querySelector('#touch .base').classList.contains('fast') }; });
  const c = await at(); await lift(1);
  console.log(name, 'moved', far(a, c), 'm in 1.6 s', JSON.stringify(st));
}
// (the cast tapped, then held)
const hurt = () => p.evaluate(() => { const L = window.lab.life, o = {}; for (const k of Object.keys(L ?? {})) { const v = L[k]; if (typeof v === 'number' || typeof v === 'boolean') o[k] = typeof v === 'number' ? +v.toFixed(1) : v; } return JSON.stringify(o); });
const [cx, cy] = await mid('#touch .b.cast');
const seen = async (ms) => { let n = 0; for (let t = 0; t < ms; t += 50) { await p.waitForTimeout(50); n = Math.max(n, await p.evaluate(() => window.lab.fx?.count ?? window.lab.counts?.().sparks ?? 0)); } return n; };
console.log('before', await hurt(), 'counts', await p.evaluate(() => JSON.stringify(typeof window.lab.counts === 'function' ? window.lab.counts() : window.lab.counts ?? null)));
await press(3, cx, cy); await p.waitForTimeout(100); await lift(3); await p.waitForTimeout(1200);
console.log('after a tap', await hurt(), 'counts', await p.evaluate(() => JSON.stringify(typeof window.lab.counts === 'function' ? window.lab.counts() : window.lab.counts ?? null)));
await p.screenshot({ path: 'shots/touch-a/20-sandbox-cast.jpg', type: 'jpeg', quality: 85 });
for (const n of [1, 4]) { const r = await p.locator('#spells .row .spell').nth(n).boundingBox(); await press(9, r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(60); await lift(9); await p.waitForTimeout(300);
  await press(3, cx, cy); await p.waitForTimeout(1200); await p.screenshot({ path: `shots/touch-a/21-sandbox-held-${n}.jpg`, type: 'jpeg', quality: 85 }); await lift(3); await p.waitForTimeout(900);
  console.log('spell', n, 'held 1.2 s:', await hurt(), 'counts', await p.evaluate(() => JSON.stringify(typeof window.lab.counts === 'function' ? window.lab.counts() : window.lab.counts ?? null))); }
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors');
await b.close();
