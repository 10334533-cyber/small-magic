// The boss-only Stats page: Stats on the title, its three tabs (You, Badges, the boss), then a fair win over Hyperion
// kept for today, this week and all time, and on his board. Against `pch dev <game> dist --port 5894`, whose ?test=N are
// its sandbox players. Headless and muted; writes shots/boss-stats/*.png.
//   node tools/boss-stats-check.mjs [http://localhost:5894/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/boss-stats');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5894/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const open = async (query) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}${query}`);
  return { p, problems };
};
try {
  const view = (x) => x.p.evaluate(() => document.querySelector('#standings .view')?.innerText.replace(/\s+/g, ' ') ?? '');
  const settled = async (x) => { await x.p.waitForFunction(() => !/Reading/.test(document.querySelector('#standings .view')?.textContent ?? 'Reading'), null, { timeout: 20000 }); await sleep(1200); };
  const tab = (x, name) => x.p.evaluate((n) => [...document.querySelectorAll('#standings button.t')].find((b) => b.textContent.trim() === n)?.click(), name);
  const stats = async (x) => {
    await x.p.waitForFunction(() => window.lab?.ready && document.querySelector('#lobby button[data-do=stats]'), null, { timeout: 120000 });
    await sleep(1500);
    await x.p.evaluate(() => document.querySelector('#lobby button[data-do=stats]').click());
    await settled(x);
  };

  // The title: Stats, and on it only You, Badges and Hyperion
  const T = await open('?test=1&nopad&nosound');
  await stats(T);
  const tabs = await T.p.evaluate(() => [...document.querySelectorAll('#standings button.t')].map((b) => b.textContent.trim()).filter((t) => !['Easy', 'Normal', 'Hard', 'Today', 'This week', 'All time'].includes(t)));
  check('Stats has You, Badges and Hyperion, no Ranked or Wins', tabs.join() === 'You,Badges,Hyperion', tabs.join());
  await T.p.screenshot({ path: resolve(out, '1-you.png') });
  console.log('  you:', (await view(T)).slice(0, 160));
  await tab(T, 'Badges'); await settled(T); await T.p.screenshot({ path: resolve(out, '2-badges.png') });
  const badges = await view(T);
  console.log('  badges:', badges.slice(0, 200));
  check('Badges are the crowns and a first win at each level only', /Daily Crown/.test(badges) && /Weekly Crown/.test(badges) && /Sunchaser/.test(badges) && /Sunfeller/.test(badges) && /Sunbreaker/.test(badges) && !/Duelist|Adept|Evil Eye|Duel Crown/.test(badges));
  await tab(T, 'Hyperion'); await settled(T); await T.p.screenshot({ path: resolve(out, '3-boss.png') });
  console.log('  boss:', (await view(T)).slice(0, 160));

  // A fair win over Hyperion on Easy, as the old check did it
  const D = await open('?test=1&sandbox&boss&level=easy&nopad&nosound');
  await D.p.waitForFunction(() => window.lab?.ready && window.lab.bossHud, null, { timeout: 120000 });
  await D.p.evaluate(() => { const L = window.lab; L.begin(); L.bossHud.meet(); L.fought = 83.4; L.bossHud.hit(1e6, 'constellation', new L.THREE.Vector3()); L.step(1 / 60, 2); });
  let times = {};
  for (let k = 0; k < 15 && !times['boss-easy-day']; k++) { await sleep(800); times = await D.p.evaluate(async () => window.patch.stats()); }
  check('the time is kept for today, this week and all time', times['boss-easy'] <= 83.4 && times['boss-easy-week'] <= 83.4 && times['boss-easy-day'] <= 83.4, JSON.stringify(Object.fromEntries(Object.entries(times).filter(([k]) => k.startsWith('boss')))));
  await sleep(3500); await D.p.screenshot({ path: resolve(out, '4-boss-win.png') });

  // ...and on his board, at the title
  const E = await open('?test=1&nopad&nosound');
  await stats(E);
  await tab(E, 'Hyperion'); await settled(E); await tab(E, 'Easy'); await settled(E);
  const board = await view(E);
  // (the board has their best of today, which an earlier run may have made quicker than this one)
  const best = times['boss-easy-day'], clock = `${Math.floor(best / 60)}:${(best % 60).toFixed(1).padStart(4, '0')}`;
  check('the win is on Hyperion, Easy, today', board.includes(clock), `${clock} in ${board.slice(0, 160)}`);
  await E.p.screenshot({ path: resolve(out, '5-board.png') });
  await tab(E, 'You'); await settled(E); await E.p.screenshot({ path: resolve(out, '6-you-after.png') });
  console.log('  you after:', (await view(E)).slice(0, 160));

  for (const [n, x] of [['the title', T], ['the fight', D], ['the board', E]]) check(`no errors on ${n}`, x.problems.length === 0, x.problems.slice(0, 4).join(' || '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exitCode = fails ? 1 : 0;
