// Two players fight a whole arena match through Patch's rooms and its sandbox, and what the room's scorekeeper
// (server/room.js) kept of it is read back: each one's wins, kills, hits and damage, the Cleave's, and their ratings,
// said under who won. Against `pch dev <game> dist --port 5894`, whose ?test=N are its sandbox players; the game's
// sandbox must have stats.json as its stats. Headless and muted.
//   node tools/arena-stats-check.mjs [http://localhost:5894/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/work');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5894/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const KEYS = ['rating', 'wins', 'matches', 'kills', 'hits', 'damage', 'cleave-hits', 'cleave-damage'];
try {
  const open = async (n) => {
    const ctx = await browser.newContext({ viewport: { width: 960, height: 600 } });
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}?test=${n}&sandbox&versus&nopad&nosound&dev`);
    await p.waitForFunction(() => window.lab?.ready && window.lab.versusNet, null, { timeout: 120000 }).catch(async (e) => { console.log(`test ${n} never came up:`, await p.evaluate(() => JSON.stringify({ ready: window.lab?.ready, vn: Boolean(window.lab?.versusNet), url: location.href })).catch(() => '?'), problems.join(' | ')); throw e; });
    // (straight in, past the click that begins it, and nobody at the keys)
    await p.evaluate(() => { const L = window.lab; L.begin(); L.setInput?.(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false })); });
    return { p, problems };
  };
  const [A, B] = await Promise.all([open(1), open(2)]);
  const until = async (x, fn, ms = 20000) => { try { await x.p.waitForFunction(fn, null, { timeout: ms }); return true; } catch { return false; } };
  const read = (x) => x.p.evaluate(async (keys) => Object.fromEntries(await Promise.all(keys.map(async (k) => [k, (await window.patch.leaderboard(k, { around: 'me', limit: 1 })).me?.value ?? 0]))), KEYS);
  const [a0, b0] = await Promise.all([read(A), read(B)]);
  console.log('A before:', JSON.stringify(a0)); console.log('B before:', JSON.stringify(b0));
  await A.p.evaluate(() => window.lab.versusNet.friend());
  check('A is waiting in an arena room', await until(A, () => window.lab.versusNet.state.phase === 'waiting'));
  const code = await A.p.evaluate(() => window.lab.versusNet.state.code);
  await B.p.evaluate((c) => window.lab.versusNet.join(c), code);
  check('both are in the arena match', (await until(A, () => window.lab.versusNet.state.phase === 'playing')) && (await until(B, () => window.lab.versusNet.state.phase === 'playing')));
  // Two rounds, both A's: at the start of each, B is struck down by A's Cleave
  for (let round = 1; round <= 2; round++) {
    const fighting = (await until(A, () => window.lab.versus.game.phase === 'fight', 30000)) && (await until(B, () => window.lab.versus.game.phase === 'fight', 30000));
    if (!fighting) { check(`round ${round} begins`, false); break; }
    await B.p.evaluate(() => { window.lab.versus.strike(60, 'cleave'); window.lab.versus.strike(60, 'cleave'); });
    check(`round ${round} is A's`, await until(A, (r) => window.lab.versus.game.won.you >= r, 10000, round) || await A.p.evaluate((r) => window.lab.versus.game.won.you >= r, round));
  }
  check('the match is decided on both', (await until(A, () => window.lab.versus.game.phase === 'done', 30000)) && (await until(B, () => window.lab.versus.game.phase === 'done', 30000)));
  check('A is told its rating, under who won', await until(A, () => Boolean(window.lab.versus.game.rated), 20000), JSON.stringify(await A.p.evaluate(() => window.lab.versus.game.rated)));
  check('B is told its rating', await until(B, () => Boolean(window.lab.versus.game.rated), 20000), JSON.stringify(await B.p.evaluate(() => window.lab.versus.game.rated)));
  await until(A, () => Boolean(window.lab.versus.game.ranked), 8000);
  console.log('A ranked:', JSON.stringify(await A.p.evaluate(() => window.lab.versus.game.ranked)));
  await A.p.waitForTimeout(2500);
  await A.p.screenshot({ path: resolve(out, 'arena-end-a.png') }); await B.p.screenshot({ path: resolve(out, 'arena-end-b.png') });
  await A.p.waitForTimeout(3000);
  const [a1, b1] = await Promise.all([read(A), read(B)]);
  console.log('A after:', JSON.stringify(a1)); console.log('B after:', JSON.stringify(b1));
  const d = (x, y, k) => y[k] - x[k];
  check('A: a win, a match, two kills', d(a0, a1, 'wins') === 1 && d(a0, a1, 'matches') === 1 && d(a0, a1, 'kills') === 2, `wins +${d(a0, a1, 'wins')}, matches +${d(a0, a1, 'matches')}, kills +${d(a0, a1, 'kills')}`);
  check("A: four Cleave hits, 240 damage, and they're all its hits", d(a0, a1, 'cleave-hits') === 4 && d(a0, a1, 'cleave-damage') === 240 && d(a0, a1, 'hits') === 4 && d(a0, a1, 'damage') === 240, `cleave +${d(a0, a1, 'cleave-hits')} / +${d(a0, a1, 'cleave-damage')}, all +${d(a0, a1, 'hits')} / +${d(a0, a1, 'damage')}`);
  check("A's rating up, B's down", d(a0, a1, 'rating') > 0 && d(b0, b1, 'rating') < 0, `A ${a0.rating} → ${a1.rating}, B ${b0.rating} → ${b1.rating}`);
  check('B: a match, no win', d(b0, b1, 'matches') === 1 && d(b0, b1, 'wins') === 0);
  for (const [n, x] of [['A', A], ['B', B]]) check(`${n}: no errors`, x.problems.length === 0, x.problems.slice(0, 4).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
