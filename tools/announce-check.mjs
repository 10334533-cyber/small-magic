// The announcer at a room match's start (duel.js): each player hears "Round 1" once, then "Fight", whichever way the two
// come to the match: both from the title by Quick match, one practising while it waits, or a friend's room. Each page's
// lines are taken as the duel says them (`game.heard`), with the phase and round as they change. Against
// `pch dev <game> dist --port N`, whose ?test=N are its sandbox players. Headless and muted.
//   node tools/announce-check.mjs [http://localhost:5897/] [--times N]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const times = Number(process.argv[process.argv.indexOf('--times') + 1]) || 2;
// (--lag N: N ms each way on both pages' connections, as a real one has)
const lag = process.argv.includes('--lag') ? Number(process.argv[process.argv.indexOf('--lag') + 1]) || 0 : 0;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };

async function open(q) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  if (lag) { const cdp = await ctx.newCDPSession(p); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: lag, downloadThroughput: -1, uploadThroughput: -1 }); }
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|429|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}${q}`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.duel, null, { timeout: 120000 });
  // (every line the announcer says, and every change of phase or round, with when)
  await p.evaluate(() => {
    const D = window.lab.duel, h = D.game.heard, push = h.push, t0 = performance.now();
    window.said = [];
    const at = () => Math.round(performance.now() - t0);
    h.push = function (...a) { for (const x of a) if (/^announce /.test(x)) window.said.push(`${at()} ${x.slice(9)}`); return push.apply(this, a); };
    let was = '';
    const look = () => { const g = D.game, now = `${g.phase} ${g.round}${g.held ? ' held' : ''}${g.unsaid ? ' unsaid' : ''}`; if (now !== was) { was = now; window.said.push(`${at()} [${now}]`); } requestAnimationFrame(look); };
    look();
  });
  return { p, problems, ctx };
}
const lines = (x) => x.p.evaluate(() => window.said.slice());
const until = async (x, fn, ms = 30000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };

const FLOWS = {
  // both from the title by Quick match
  async quick(A, B) { await A.p.evaluate(() => window.lab.net.quick()); await until(A, () => window.lab.net.state.phase === 'waiting'); await B.p.evaluate(() => window.lab.net.quick()); },
  // one waits by practising (Quick match, then Practise while you wait), the other comes by Quick match
  async warmup(A, B) {
    await A.p.evaluate(() => window.lab.menu.run({ do: 'quick' }));
    await until(A, () => window.lab.net.state.phase === 'waiting');
    await A.p.click('#lobby button[data-do="warmup"]');
    await sleep(5000);
    await B.p.evaluate(() => window.lab.net.quick());
  },
  // a friend's room: made, then joined by its code
  async friend(A, B) {
    await A.p.evaluate(() => window.lab.net.friend());
    await until(A, () => window.lab.net.state.phase === 'waiting' && window.lab.net.state.code);
    const code = await A.p.evaluate(() => window.lab.net.state.code);
    await B.p.evaluate((c) => window.lab.net.join(c), code);
  },
};

try {
  // Practising while a rival is looked for, and the looking given up: the practice goes on, and the announcer does not
  // speak up for it (it used to say whatever the practice's round was at: "Round 1" or "Fight", out of nowhere)
  for (let n = 1; n <= times; n++) {
    const A = await open('?test=1&nopad&nosound');
    await A.p.evaluate(() => window.lab.menu.run({ do: 'quick' }));
    await until(A, () => window.lab.net.state.phase === 'waiting');
    await A.p.click('#lobby button[data-do="warmup"]');
    // (given up once at the practice's own Round 1, once in its fight)
    await sleep(n % 2 ? 300 : 3000);
    const before = (await lines(A)).length;
    await A.p.evaluate(() => window.lab.net.leave());
    await sleep(2000);
    const after = (await lines(A)).slice(before).filter((s) => !s.includes('['));
    check(`given up #${n}: the practice goes on unsaid`, after.length === 0, `${after.join(' | ') || 'nothing said'} · ${(await lines(A)).join(' | ')}`);
    check(`given up #${n}: no errors`, A.problems.length === 0, A.problems.slice(0, 3).join(' | '));
    await A.ctx.close();
  }
  // (--giveup: that alone)
  for (const [name, flow] of process.argv.includes('--giveup') ? [] : Object.entries(FLOWS)) {
    for (let n = 1; n <= times; n++) {
      const [A, B] = await Promise.all([open('?test=1&nopad&nosound'), open('?test=2&nopad&nosound')]);
      await flow(A, B);
      const both = (await until(A, () => window.lab.net.state.phase === 'playing')) && (await until(B, () => window.lab.net.state.phase === 'playing'));
      // (a rival who never came, as when the local Patch turns pages away for coming too fast: no match to hear)
      if (!both) { console.log(`skip ${name} #${n}: the two never met (${await B.p.evaluate(() => JSON.stringify(window.lab.net.state))})`); await A.ctx.close(); await B.ctx.close(); continue; }
      const fought = (await until(A, () => window.lab.duel.game.phase === 'fight')) && (await until(B, () => window.lab.duel.game.phase === 'fight'));
      await sleep(2500);
      for (const [who, x] of [['A', A], ['B', B]]) {
        const l = await lines(x);
        // (from the match's start: what was said before the rival came, in practice, is the practice's)
        const from = l.findLastIndex((s) => /\[ready 1(?! held)(?! unsaid)/.test(s) || / round-1$/.test(s));
        const ones = l.filter((s) => / round-1$/.test(s)).length, fights = l.filter((s) => / fight$/.test(s)).length;
        check(`${name} #${n} ${who}: "Round 1" once, then "Fight"`, fought && ones === 1 && fights >= 1, `${ones}× Round 1, ${fights}× Fight · ${l.join(' | ')}`);
        if (from < 0 && fought) console.log(`     (${who} never heard Round 1)`);
        check(`${name} #${n} ${who}: no errors`, x.problems.length === 0, x.problems.slice(0, 3).join(' | '));
      }
      await A.ctx.close(); await B.ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
