// A dropped connection mid-fight: both pages stand still ("Reconnecting" on the one that dropped, "Rival reconnecting"
// on the other), nothing moves meanwhile, and the fight goes on for both when the connection is back.
//   node tools/duel-drop-check.mjs [http://localhost:5897/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const open = async (q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall|WebSocket|ERR_INTERNET_DISCONNECTED|net::/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}${q}`);
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
    return { p, ctx, problems };
  };
  const [A, B] = await Promise.all([open('?test=1&nopad&nosound'), open('?test=2&nopad&nosound')]);
  const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
  await A.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await B.p.evaluate(() => window.lab.net.quick());
  check('the two are matched', (await until(A, () => window.lab.net.state.phase === 'playing', 40000)) && (await until(B, () => window.lab.net.state.phase === 'playing', 40000)));
  check('the fight begins', await until(A, () => window.lab.duel.game.phase === 'fight', 30000));
  await sleep(1500);
  await B.ctx.setOffline(true);
  const t0 = Date.now();
  const both = (await until(A, () => Boolean(window.lab.duel.paused), 10000)) && (await until(B, () => Boolean(window.lab.duel.paused), 10000));
  const fast = (Date.now() - t0) / 1000;
  check('both stand still within 3 s of the drop', both && fast < 3, `${fast.toFixed(1)} s`);
  const bStill = await until(B, () => window.lab.duel.paused === 'you', 30000), aStill = await until(A, () => window.lab.duel.paused === 'them', 30000);
  check('the one who dropped is told "Reconnecting" once Patch finds it', bStill, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
  check('the other stands still, "Rival reconnecting"', aStill, await A.p.evaluate(() => document.querySelector('#duel .said')?.textContent));
  await A.p.screenshot({ path: 'shots/work/duel-rival-reconnecting.png' }).catch(() => {});
  // (nothing moves while it stands: the rival's wizard as this page has him, and this page's own)
  const at = await A.p.evaluate(() => [window.lab.duel.you.feet.x, window.lab.duel.you.feet.z, window.lab.duel.you.hp]);
  await A.p.keyboard.down('KeyW'); await sleep(1200); await A.p.keyboard.up('KeyW');
  const at2 = await A.p.evaluate(() => [window.lab.duel.you.feet.x, window.lab.duel.you.feet.z, window.lab.duel.you.hp]);
  check('nobody can move meanwhile', Math.hypot(at2[0] - at[0], at2[1] - at[1]) < 0.05 && at2[2] === at[2], JSON.stringify([at, at2]));
  await sleep(1000);
  await B.ctx.setOffline(false);
  const goes = (await until(A, () => !window.lab.duel.paused && window.lab.duel.game.phase === 'fight', 30000)) && (await until(B, () => !window.lab.duel.paused && window.lab.duel.game.phase === 'fight', 30000));
  check('the fight goes on for both when it is back', goes, JSON.stringify(await Promise.all([A, B].map((x) => x.p.evaluate(() => [window.lab.duel.paused, window.lab.duel.game.phase, window.lab.net.state.phase])))));
  check('still the same match', await A.p.evaluate(() => window.lab.net.state.phase === 'playing') && await B.p.evaluate(() => window.lab.net.state.phase === 'playing'));
  for (const [n, x] of [['A', A], ['B', B]]) check(`${n}: no errors`, x.problems.length === 0, x.problems.slice(0, 4).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all ok');
process.exit(fails ? 1 : 0);
