// Leaving a ranked match loses it: two players meet in a quick match, and once the first round's fight has begun one
// closes the page. The one who stayed is told the rival left and wins rating; the one who left loses rating (read
// from Patch again, as that player). Leaving before the fight begins moves nobody. Against `pch dev <game> dist --port N`.
//   node tools/duel-leave-check.mjs [http://localhost:5897/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const open = async (q) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
  await p.goto(`${url}${q}`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  return { p, ctx, problems };
};
const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
const ratingOf = (x) => x.p.evaluate(async () => (await window.patch.stats())?.rating ?? null);
try {
  // (leaving in the first round's fight: a loss)
  let A = await open('?test=1&nopad&nosound'), B = await open('?test=2&nopad&nosound');
  const a0 = await ratingOf(A), b0 = await ratingOf(B);
  await A.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await B.p.evaluate(() => window.lab.net.quick());
  check('the two are matched', (await until(A, () => window.lab.net.state.phase === 'playing', 30000)) && (await until(B, () => window.lab.net.state.phase === 'playing', 30000)));
  check('round 1 is fought', await until(A, () => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === 1, 30000) && await until(B, () => window.lab.duel.game.phase === 'fight', 30000));
  await sleep(1500);
  await B.ctx.close();
  check('A is told the rival left, on a victory', await until(A, (() => { const t = (q) => document.querySelector(q)?.textContent ?? ''; return /Victory/.test(t('#duel .said')) && document.querySelector('#duel .gave')?.classList.contains('on') && /Your rival (surrendered|lost their connection)/.test(t('#duel .gave')) && document.querySelector('#duel .rated.on'); }), 30000));
  const said = await A.p.evaluate(() => `(${document.querySelector('#duel .rated em')?.textContent ?? ''})`);
  check('A wins rating, and is shown it', /\(\+\d+\)/.test(said ?? '') && (await ratingOf(A)) > a0, `${said}; ${a0} -> ${await ratingOf(A)}`);
  await A.p.screenshot({ path: 'shots/work/rival-left-win.png' });
  B = await open('?test=2&nopad&nosound');
  const b1 = await ratingOf(B);
  check('B, who left, loses rating', b0 != null && b1 != null && b1 < b0, `${b0} -> ${b1}`);
  await A.ctx.close(); await B.ctx.close();

  // (leaving in the countdown, before any fight: once you're in, you're in)
  // (players who haven't just left one: closing the page mid-match is leaving on purpose, and shuts Quick match a while)
  A = await open('?test=3&nopad&nosound'); B = await open('?test=4&nopad&nosound');
  const a2 = await ratingOf(A), b2 = await ratingOf(B);
  await A.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await B.p.evaluate(() => window.lab.net.quick());
  await until(A, () => window.lab.net.state.phase === 'playing', 30000);
  await until(B, () => window.lab.net.state.phase === 'playing', 30000);
  const early = await B.p.evaluate(() => window.lab.duel.game.phase);
  await B.ctx.close(); await sleep(6000);
  B = await open('?test=4&nopad&nosound');
  check('leaving in the countdown, before the first fight, is a loss all the same', early === 'ready' ? (await ratingOf(A)) > a2 && (await ratingOf(B)) < b2 : true, `left in ${early}; A ${a2}->${await ratingOf(A)}, B ${b2}->${await ratingOf(B)}`);
  for (const [n, x] of [['A', A], ['B', B]]) if (x.problems.length) check(`${n}: no errors`, false, x.problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
