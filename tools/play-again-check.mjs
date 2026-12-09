// Two players meet in a quick match, one wins, and each presses Play again at its end: each is put straight back in
// the quick match queue (practising meanwhile, the time in the queue counting up at the top), and the two are matched
// again. Against `pch dev <game> dist --port 5894`, whose ?test=N are its sandbox players. Headless and muted.
//   node tools/play-again-check.mjs [http://localhost:5894/]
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
try {
  const open = async (n) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}?test=${n}&sandbox&versus&nopad&nosound`);
    await p.waitForFunction(() => window.lab?.ready && window.lab.versusNet, null, { timeout: 120000 });
    await p.evaluate(() => { const L = window.lab; L.begin(); L.setInput?.(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false })); });
    return { p, problems };
  };
  const [A, B] = await Promise.all([open(1), open(2)]);
  const until = async (x, fn, ms = 20000, arg) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
  const st = (x) => x.p.evaluate(() => { const s = window.lab.versusNet.state; return `${s.mode}/${s.phase}`; });
  // A queues first, then B: the queue finds A's room
  await A.p.evaluate(() => window.lab.versusNet.quick());
  check('A is in the queue', await until(A, () => window.lab.versusNet.state.phase === 'waiting'));
  await A.p.waitForTimeout(2300);
  await A.p.screenshot({ path: resolve(out, 'queue-a.png') });
  check('A sees In queue and its clock', await A.p.evaluate(() => { const b = document.getElementById('vnet'); return b.classList.contains('show') && b.classList.contains('queue') && /In queue\s*0:0[1-9]/.test(b.textContent); }), await A.p.evaluate(() => document.getElementById('vnet').textContent));
  await B.p.evaluate(() => window.lab.versusNet.quick());
  check('both are in the match', (await until(A, () => window.lab.versusNet.state.phase === 'playing')) && (await until(B, () => window.lab.versusNet.state.phase === 'playing')));
  for (let round = 1; round <= 2; round++) {
    const fighting = (await until(A, () => window.lab.versus.game.phase === 'fight', 30000)) && (await until(B, () => window.lab.versus.game.phase === 'fight', 30000));
    if (!fighting) { check(`round ${round} begins`, false); break; }
    await B.p.evaluate(() => { window.lab.versus.strike(60, 'cleave'); window.lab.versus.strike(60, 'cleave'); });
    await until(A, (r) => window.lab.versus.game.won.you >= r, 10000, round);
  }
  check('the match is decided on both', (await until(A, () => window.lab.versus.game.phase === 'done', 30000)) && (await until(B, () => window.lab.versus.game.phase === 'done', 30000)));
  const ended = (x) => until(x, () => Boolean(document.querySelector('#lobby button[data-do="playagain"]')) && !document.getElementById('lobby').hidden, 20000);
  check('A is offered Play again', await ended(A));
  check('B is offered Play again', await ended(B));
  check('no Rematch is offered', await A.p.evaluate(() => !document.querySelector('#lobby button[data-do="rematch"]')));
  await until(A, () => Boolean(window.lab.versus.game.ranked), 12000);
  await A.p.waitForTimeout(2500);
  await A.p.screenshot({ path: resolve(out, 'end-win.png') }); await B.p.screenshot({ path: resolve(out, 'end-loss.png') });
  const kept = await A.p.evaluate(() => window.lab.versus.game.rated);
  check('the match was kept', Boolean(kept), JSON.stringify(kept));
  // A plays again: out of the room and back in the queue, practising
  await A.p.click('#lobby button[data-do="playagain"]');
  check('A is back in the queue', await until(A, () => { const s = window.lab.versusNet.state; return s.mode === 'quick' && s.phase === 'waiting'; }), await st(A));
  check("A's end screen is gone, and it practises", await A.p.evaluate(() => document.getElementById('lobby').hidden && !window.lab.versus.net));
  check('B is told its rival left', await until(B, () => /Your rival left/.test(document.getElementById('lobby').textContent), 15000));
  await B.p.waitForTimeout(800);
  await B.p.screenshot({ path: resolve(out, 'end-rival-left.png') });
  await A.p.waitForTimeout(1500);
  await A.p.screenshot({ path: resolve(out, 'queue-again-a.png') });
  // B plays again too: the queue brings the two together again
  await B.p.click('#lobby button[data-do="playagain"]');
  check('the two are matched again', (await until(A, () => window.lab.versusNet.state.phase === 'playing', 30000)) && (await until(B, () => window.lab.versusNet.state.phase === 'playing', 30000)), `${await st(A)} ${await st(B)}`);
  check('the new match begins', await until(A, () => window.lab.versus.game.phase === 'fight', 30000));
  for (const [n, x] of [['A', A], ['B', B]]) check(`${n}: no errors`, x.problems.length === 0, x.problems.slice(0, 4).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
