// Winning a match against a rival whose connection is gone, then leaving it before they are back: the win is kept as the
// winner's (server/room.js leave: the leaver's report, decided while the rival was gone). Test players 5 and 8.
//   node tools/duel-dc-win-check.mjs [http://localhost:5897/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const open = async (n) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(), problems = []; p.on('pageerror', (e) => problems.push(e.message.slice(0, 200))); await p.goto(`${url}?test=${n}&nopad&nosound`); await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 }); return { p, ctx, problems }; };
const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
const ratingOf = (x) => x.p.evaluate(async () => (await window.patch.stats())?.rating ?? 1000);
try {
  const W = await open(5), L = await open(8);
  const w0 = await ratingOf(W), l0 = await ratingOf(L);
  await L.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await W.p.evaluate(() => window.lab.net.quick());
  check('they meet, and fight', (await until(W, () => window.lab.duel?.game.phase === 'fight', 40000)) && (await until(L, () => window.lab.duel?.game.phase === 'fight', 40000)));
  await W.p.evaluate(() => {
    const Lb = window.lab, D = Lb.duel;
    Lb.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, d = Math.hypot(dx, dz); Lb.walker.yaw = Math.atan2(dx, dz); Lb.walker.pitch = Math.atan2(0.5 + (y.y - f.y), d) + 0.05; };
  });
  await L.ctx.setOffline(true);
  check('W sees L gone', await until(W, () => window.lab.duel.rivalGone, 15000));
  for (let round = 1; round <= 2; round++) {
    await until(W, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round);
    await W.p.evaluate(() => { window.lab.duel.foe.hp = 10; });
    for (let k = 0; k < 12 && (await W.p.evaluate((n) => window.lab.duel.game.won.you < n, round)); k++) { await W.p.evaluate(() => { window.face(); window.lab.duel.press('ver', true); }); await sleep(400); await W.p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(700); }
  }
  check('W wins the match while L is gone', await until(W, () => window.lab.duel.game.phase === 'done' && window.lab.duel.game.won.you === 2, 20000), await W.p.evaluate(() => JSON.stringify([window.lab.duel.game.phase, window.lab.duel.game.won])));
  await W.p.evaluate(() => window.lab.net.leave());
  await sleep(6000);
  await L.ctx.setOffline(false);
  await sleep(4000);
  const w1 = await ratingOf(W);
  const L2 = await open(8); const l1 = await ratingOf(L2);
  check('the win is kept as the winner\'s: W up, L down', w1 > w0 && l1 < l0, `W ${w0} -> ${w1}, L ${l0} -> ${l1}`);
  check('and W, who left after winning, is not shut out of Quick match', await W.p.evaluate(() => window.lab.net.away === null));
  for (const [n, x] of [['W', W], ['L', L]]) if (x.problems.length) check(`${n}: no errors`, false, x.problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
