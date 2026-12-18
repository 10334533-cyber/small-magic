// The duel's stones never move or break, for every player (ruin.js `still`): A has WebGPU, B has none. Both must have
// the same stones in the same places, no physics, and a walk into the same stone turns both aside to the same spot.
//   node tools/duel-still-check.mjs [http://localhost:5897/] [--practice]   (--practice: no room, each page in a practice)
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/still');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const practice = process.argv.includes('--practice');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const open = async (q, gpu) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    if (!gpu) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true }));
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}${q}`);
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
    return { p, problems };
  };
  const [A, B] = await Promise.all([open('?test=1&nopad&nosound', true), open('?test=2&nopad&nosound', false)]);
  check('A has WebGPU, B has none', (await A.p.evaluate(() => !!navigator.gpu)) && !(await B.p.evaluate(() => !!navigator.gpu)));
  const until = async (x, fn, ms = 20000) => { try { await x.p.waitForFunction(fn, null, { timeout: ms }); return true; } catch { return false; } };
  // (--practice: each in a practice of its own, where no room can be had: each page builds the stones itself all the same)
  if (practice) {
    await Promise.all([A, B].map((x) => x.p.evaluate(() => window.lab.menu.run({ do: 'practise' }))));
    check('both are in a duel (practice)', (await until(A, () => Boolean(window.lab.duel))) && (await until(B, () => Boolean(window.lab.duel))));
  } else {
    await A.p.evaluate(() => window.lab.net.quick());
    await until(A, () => window.lab.net.state.phase === 'waiting');
    await B.p.evaluate(() => window.lab.net.quick());
    check('both are in the duel', (await until(A, () => window.lab.net.state.phase === 'playing')) && (await until(B, () => window.lab.net.state.phase === 'playing')));
  }
  check('round 1 begins', (await until(A, () => window.lab.duel?.game.phase === 'fight', 30000)) && (await until(B, () => window.lab.duel?.game.phase === 'fight', 30000)));
  const info = (x) => x.p.evaluate(() => { const r = window.lab.ruin; return r && { still: !!r.still, count: r.count, pieces: r.peek(0, 0, 9999).filter((p) => !/tree|trunk|branch|leaf|crown|bough/.test(p.role)) }; });
  const a = await info(A), b = await info(B);
  check('both have stones', a && b && a.pieces.length > 50 && b.pieces.length > 50, `${a?.pieces.length} and ${b?.pieces.length}`);
  check('both are still (no physics)', a?.still && b?.still);
  let far = 0;
  if (a && b && a.pieces.length === b.pieces.length) for (let i = 0; i < a.pieces.length; i++) for (let j = 0; j < 3; j++) far = Math.max(far, Math.abs(a.pieces[i].is[j] - b.pieces[i].is[j]));
  check('the same stones in the same places', a && b && a.pieces.length === b.pieces.length && far < 0.01, `${a?.pieces.length} vs ${b?.pieces.length}, furthest apart ${far.toFixed(3)} m`);
  await sleep(3000);
  const a2 = await info(A);
  let moved = 0; for (let i = 0; i < a.pieces.length; i++) for (let j = 0; j < 3; j++) moved = Math.max(moved, Math.abs(a.pieces[i].is[j] - a2.pieces[i].is[j]));
  check("A's stones have not moved", moved === 0, `${moved.toFixed(3)} m`);
  // (both walk from the same spot toward the same column: each must stop at the same place)
  const col = a.pieces.filter((p) => /drum|shaft|column/.test(p.role)).sort((p, q) => Math.hypot(p.is[0], p.is[2]) - Math.hypot(q.is[0], q.is[2]))[0] ?? a.pieces[0];
  const walk = async (x) => { await x.p.evaluate((c) => { const L = window.lab, w = L.walker, y = L.world.ground(c[0] - 4, c[2]); w.pos?.set?.(c[0] - 4, y + 0.1, c[2]); if (w.feet) w.feet.set(c[0] - 4, y, c[2]); w.yaw = Math.PI / 2; L.setInput(() => ({ move: { x: 0, y: 1 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false })); }, col.is); };
  await Promise.all([walk(A), walk(B)]);
  await sleep(3000);
  const at = (x) => x.p.evaluate(() => { const L = window.lab, f = L.walker.feet ?? L.walker.pos; return [f.x, f.z]; });
  const pa = await at(A), pb = await at(B);
  check('a walk into the same stone turns both aside to the same spot', Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < 0.3 && Math.abs(pa[1] - col.is[2]) > 0.3, `A ${pa.map((v) => v.toFixed(2))}, B ${pb.map((v) => v.toFixed(2))}, stone at ${col.is[0]}, ${col.is[2]} (${col.role})`);
  await A.p.screenshot({ path: resolve(out, 'A-webgpu.png') });
  await B.p.screenshot({ path: resolve(out, 'B-none.png') });
  for (const [n, x] of [['A', A], ['B', B]]) check(`${n}: no errors`, x.problems.length === 0, x.problems.slice(0, 3).join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
