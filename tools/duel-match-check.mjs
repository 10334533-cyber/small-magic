// The duel, as Play a friend, Quick match and Practise open it: two players meet in a quick match, A wins it, the
// room keeps it, both are offered Play again (no Rematch), each goes back into the queue and they meet again. Then
// Practise, against the game's own rival. Against `pch dev <game> dist --port N`, whose ?test=N are its sandbox players.
//   node tools/duel-match-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/work');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const open = async (q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}${q}`);
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
    return { p, problems };
  };
  const [A, B] = await Promise.all([open('?test=1&nopad&nosound'), open('?test=2&nopad&nosound')]);
  // (a player who left a Quick match in a check before is locked out of it a while: waited out first)
  for (const x of [A, B]) { const left = await x.p.evaluate(async () => { const me = await window.patch.getPlayer(); const a = await window.patch.shared.get(`away.${me.id}`).catch(() => null); return a?.until ? a.until - Date.now() : 0; }); if (left > 0) { console.log(`waiting ${Math.ceil(left / 1000)} s for a Quick match lock to pass`); await new Promise((r) => setTimeout(r, left + 1500)); } await x.p.evaluate(() => localStorage.removeItem('small-magic.away')); }
  const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
  check('the title has no Arena entry', await A.p.evaluate(() => !document.querySelector('#lobby button[data-do="arena"]')));
  await A.p.evaluate(() => window.lab.net.quick());
  check('A is in the queue', await until(A, () => window.lab.net.state.phase === 'waiting'));
  await B.p.evaluate(() => window.lab.net.quick());
  check('both are in the duel', (await until(A, () => window.lab.net.state.phase === 'playing')) && (await until(B, () => window.lab.net.state.phase === 'playing')));
  for (const x of [A, B]) await x.p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(0.5 + (y.y - f.y), d) + 0.05; };
  });
  for (let round = 1; round <= 2; round++) {
    check(`round ${round} begins`, (await until(A, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round)) && (await until(B, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round)));
    if (round === 1) await A.p.screenshot({ path: resolve(out, 'duel-fight.png') });
    await B.p.evaluate(() => { window.lab.duel.you.hp = 14; });
    for (let k = 0; k < 14; k++) {
      if (await A.p.evaluate(() => window.lab.duel.game.phase !== 'fight')) break;
      await A.p.evaluate(() => { window.face(); window.lab.duel.press('bolt', true); });
      await sleep(60);
      await A.p.evaluate(() => window.lab.duel.press('bolt', false));
      await sleep(1250);
    }
    check(`round ${round} is A's`, (await until(A, (n) => window.lab.duel.game.won.you === n, 8000, round)) && (await until(B, (n) => window.lab.duel.game.won.foe === n, 8000, round)));
  }
  const ended = (x) => until(x, () => Boolean(document.querySelector('#lobby button[data-do="playagain"]')) && !document.getElementById('lobby').hidden, 25000);
  check('A is offered Play again', await ended(A));
  check('B is offered Play again', await ended(B));
  check('no Rematch is offered', await A.p.evaluate(() => !document.querySelector('#lobby button[data-do="rematch"]')));
  await until(A, () => Boolean(window.lab.duel.game.rated), 15000);
  await A.p.waitForTimeout(2500);
  await A.p.screenshot({ path: resolve(out, 'duel-end-win.png') }); await B.p.screenshot({ path: resolve(out, 'duel-end-loss.png') });
  check('the match was kept, the rating moved', Boolean(await A.p.evaluate(() => window.lab.duel.game.rated)), JSON.stringify(await A.p.evaluate(() => window.lab.duel.game.rated)));
  await A.p.click('#lobby button[data-do="playagain"]');
  check('A is back in the queue', await until(A, () => { const s = window.lab.net.state; return s.mode === 'quick' && s.phase === 'waiting'; }), await A.p.evaluate(() => JSON.stringify(window.lab.net.state)));
  check('B is told its rival left', await until(B, () => /Your rival left/.test(document.getElementById('lobby').textContent), 15000));
  await B.p.click('#lobby button[data-do="playagain"]');
  check('the two are matched again', (await until(A, () => window.lab.net.state.phase === 'playing', 30000)) && (await until(B, () => window.lab.net.state.phase === 'playing', 30000)));
  check('the new match begins', await until(A, () => window.lab.duel.game.phase === 'fight', 30000));
  for (const [n, x] of [['A', A], ['B', B]]) check(`${n}: no errors`, x.problems.length === 0, x.problems.slice(0, 4).join(' | '));
  // Practise: the duel against the game's own rival
  await A.p.context().close(); await B.p.context().close();
  const C = await open('?test=1&nopad&nosound');
  await C.p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  check('Practise is the duel, against the rival', await until(C, () => window.lab.duel?.game.phase === 'fight' && !window.lab.net.playing, 30000));
  await sleep(6000);
  await C.p.screenshot({ path: resolve(out, 'duel-practise.png') });
  check('Practise: no errors', C.problems.length === 0, C.problems.slice(0, 4).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
