// Leaving a ranked match against losing the connection (server/room.js): two ways out, told apart.
//   left on purpose: asked first (Leave the match?); the match is lost and its rating with it, the other wins it, and
//     Quick match is shut 2 minutes: greyed on the Duels page with how long, refused by the page, and turned away by
//     the room itself for a page that doesn't know (a new tab).
//   connection lost: the match is lost all the same, the other wins it, and Quick match stays open.
// Its players are test players 6 to 10, kept apart from the other checks', for a leaver here is shut out of Quick match
// for 2 minutes in the sandbox too. Against `pch dev <game> dist --port N`. Screens in shots/away/.
//   node tools/duel-away-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/', out = 'shots/away';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const all = [];
const open = async (n) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
  await p.goto(`${url}?test=${n}&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  const x = { p, ctx, problems, n }; all.push(x); return x;
};
const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
// (a player with no rating yet is at 1000, where Patch starts them)
const ratingOf = (x) => x.p.evaluate(async () => (await window.patch.stats())?.rating ?? 1000);
const lobby = (x) => x.p.evaluate(() => document.getElementById('lobby').textContent.replace(/\s+/g, ' '));
const shot = async (x, name) => { await x.p.mouse.move(1270, 710); await sleep(1600); await x.p.screenshot({ path: `${out}/${name}.png` }); };
const match = async (a, b) => {
  await a.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await b.p.evaluate(() => window.lab.net.quick());
  const met = (await until(a, () => window.lab.net.state.phase === 'playing', 30000)) && (await until(b, () => window.lab.net.state.phase === 'playing', 30000));
  const fight = met && (await until(a, () => window.lab.duel.game.phase === 'fight', 30000)) && (await until(b, () => window.lab.duel.game.phase === 'fight', 30000));
  await sleep(1500);
  return fight;
};
try {
  // 1. Leaving on purpose
  const A = await open(6), B = await open(7);
  // (a leaver from a run before may still be shut out: waited out first)
  const left = await A.p.evaluate(async () => { const me = await window.patch.getPlayer(); const a = await window.patch.shared.get(`away.${me.id}`).catch(() => null); return a?.until ? a.until - Date.now() : 0; });
  if (left > 0) { console.log(`waiting ${Math.ceil(left / 1000)} s for test 6's last leaving to pass`); await sleep(left + 2000); await A.p.reload(); await A.p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 }); await A.p.evaluate(() => localStorage.removeItem('small-magic.away')); await A.p.reload(); await A.p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 }); }
  const a0 = await ratingOf(A), b0 = await ratingOf(B);
  check('6 and 7 meet in Quick match, and fight', await match(A, B));
  await A.p.evaluate(() => window.lab.menu.run({ do: 'leave' }));
  check('Leave asks first', await until(A, () => /Leave the match\?/.test(document.getElementById('lobby').textContent) && !document.getElementById('lobby').hidden, 5000));
  await shot(A, '1-leave-ask');
  await A.p.click('#lobby button[data-do="leave"]');
  check('the one who stayed wins, and is shown it', await until(B, (() => { const t = (q) => document.querySelector(q)?.textContent ?? ''; return /Victory/.test(t('#duel .said')) && document.querySelector('#duel .gave')?.classList.contains('on') && /Your rival surrendered/.test(t('#duel .gave')) && document.querySelector('#duel .rated.on') && /^\+\d+$/.test(t('#duel .rated em')); }), 30000), await lobby(B));
  await B.p.screenshot({ path: `${out}/2-rival-left-you-win.png` });
  check('then its end offers Play again', await until(B, () => /Play again/.test(document.getElementById('lobby').innerText) && !document.getElementById('lobby').hidden, 10000));
  await shot(B, '2b-rival-left-ended');
  check('the one who left sees what it cost: You left, the rating counting down', await until(A, () => /You left/.test(document.getElementById('leftcost')?.textContent ?? '') && document.querySelector('#leftcost .rated.on') && /^\u2212\d+$/.test(document.querySelector('#leftcost em')?.textContent ?? ''), 15000), await A.p.evaluate(() => document.getElementById('leftcost')?.textContent ?? 'none'));
  await sleep(1300); await A.p.screenshot({ path: `${out}/3a-you-left-cost.png` });
  check('then the title says only how long Quick match is locked, and the lock shows by your picture', await until(A, () => !document.getElementById('leftcost') && /Quick match locked/.test(document.getElementById('lobby').textContent) && /Open again in 1:\d\d/.test(document.getElementById('lobby').textContent) && !/Rating/.test(document.getElementById('lobby').textContent) && document.getElementById('melock')?.classList.contains('on') && /1:\d\d/.test(document.getElementById('melock').textContent), 15000), await lobby(A));
  await shot(A, '3b-title-locked');
  await A.p.reload(); await A.p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  check('after a reload the lock still shows by your picture', await until(A, () => document.getElementById('melock')?.classList.contains('on') && /1:\d\d/.test(document.getElementById('melock').textContent), 15000));
  await shot(A, '3c-after-reload');
  const a1 = await ratingOf(A), b1 = await ratingOf(B);
  check('ratings: the leaver loses, the other gains', a0 != null && b0 != null && a1 < a0 && b1 > b0, `leaver ${a0} -> ${a1}, stayer ${b0} -> ${b1}`);
  await A.p.click('#lobby [data-do="duels"]');
  check('on the Duels page Quick match is greyed, with how long', await until(A, () => document.querySelector('#duels .way[data-way="quick"]')?.disabled && /Quick match locked · open again in 1:\d\d/.test(document.querySelector("#duels .note").textContent) && !document.querySelector('#duels .note').hidden, 5000));
  await shot(A, '4-duels-quick-shut');
  await A.p.evaluate(() => window.lab.net.quick());
  check('the page refuses Quick match', await A.p.evaluate(() => window.lab.net.state.phase !== 'waiting' && window.lab.net.state.why === 'away'));
  await B.ctx.close(); await A.ctx.close();

  // 2. A new tab, nothing kept on it: the page asks Patch first and refuses; and a page that doesn't ask (Quick match
  // asked of Patch directly) is turned away by the room itself
  const C = await open(8);
  await C.p.evaluate(() => window.lab.net.quick());
  await until(C, () => window.lab.net.state.phase === 'waiting', 15000);
  const A3 = await open(6);
  await A3.p.evaluate(() => { localStorage.removeItem('small-magic.away'); });
  await A3.p.evaluate(() => window.lab.net.quick());
  check('a new tab asks Patch, and refuses', await until(A3, () => window.lab.net.state.why === 'away', 15000) && await A3.p.evaluate(() => window.lab.net.state.phase !== 'waiting' && !window.lab.net.room), await A3.p.evaluate(() => JSON.stringify(window.lab.net.state)));
  check('the one waiting is still waiting, never matched with them', await C.p.evaluate(() => window.lab.net.state.phase === 'waiting' && !window.lab.net.state.rival));
  await shot(A3, '5-turned-away');
  // (a page that doesn't ask, Quick match asked of Patch directly, while C waits: the room turns it away, C waits on, and
  // nobody's rating moves)
  const c0 = await ratingOf(C), x0 = await ratingOf(A3);
  const raw = await A3.p.evaluate(() => new Promise((ok) => { window.patch.rooms.quickMatch({ max: 2, mode: 'ranked' }).then((r) => { r.on('close', (e) => ok(e?.code ?? 'closed')); setTimeout(() => ok('still in'), 15000); }, (e) => ok('refused ' + (e?.code ?? e?.message))); }));
  check('a page that does not ask is turned away by the room', raw === 'removed' || raw.startsWith('refused'), raw);
  await sleep(5000);
  check('the one waiting waits on, and no rating moved', await C.p.evaluate(() => window.lab.net.state.phase === 'waiting') && (await ratingOf(C)) === c0 && (await ratingOf(A3)) === x0, await C.p.evaluate(() => JSON.stringify(window.lab.net.state)) + ` C ${c0}->${await ratingOf(C)}`);
  await A3.ctx.close(); await C.ctx.close();

  // 3. A connection lost: the match lost all the same, the other wins it, and Quick match stays open
  const D = await open(9), E = await open(10);
  const d0 = await ratingOf(D), e0 = await ratingOf(E);
  check('9 and 10 meet, and fight', await match(D, E));
  await E.ctx.setOffline(true);
  check('the other sees the bolt, and is not stood still', await until(D, () => window.lab.duel.rivalGone && !window.lab.duel.paused, 10000));
  await shot(D, '6-rival-gone');
  // (and can kill them while they're gone: the round is theirs)
  await D.p.evaluate(() => {
    const L = window.lab, Du = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const y = Du.you.feet, f = Du.foe.feet, dx = f.x - y.x, dz = f.z - y.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(0.5 + (y.y - f.y), d) + 0.05; };
    Du.foe.hp = 12;
  });
  for (let k = 0; k < 10 && !(await D.p.evaluate(() => window.lab.duel.game.won.you >= 1)); k++) { await D.p.evaluate(() => { window.face(); window.lab.duel.press('ver', true); }); await sleep(400); await D.p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(700); }
  check('they can kill them while gone: the round is theirs', await D.p.evaluate(() => window.lab.duel.game.won.you >= 1), await D.p.evaluate(() => JSON.stringify(window.lab.duel.game.won)));
  await shot(D, '6b-killed-while-gone');
  console.log('  (the winner heard:', await D.p.evaluate(() => JSON.stringify(window.lab.kept)), ')');
  check('a connection not got back: the other wins', await until(D, (() => { const t = (q) => document.querySelector(q)?.textContent ?? ''; return /Victory/.test(t('#duel .said')) && document.querySelector('#duel .gave')?.classList.contains('on') && /Your rival lost their connection/.test(t('#duel .gave')); }), 60000), await lobby(D));
  await shot(D, '7-rival-lost-connection-you-win');
  await E.ctx.setOffline(false);
  check('the one who lost it is told the match counts as lost', await until(E, () => /The match counts as a loss/.test(document.getElementById('lobby').textContent), 60000), await lobby(E));
  await shot(E, '8-you-lost-connection');
  const d1 = await ratingOf(D), e1 = await ratingOf(E);
  check('ratings: the one cut off loses, the other gains', e1 < e0 && d1 > d0, `cut off ${e0} -> ${e1}, other ${d0} -> ${d1}`);
  check('and Quick match is not shut for them', await E.p.evaluate(() => window.lab.net.away === null));
  for (const x of all) if (x.problems.length) check(`test ${x.n}: no errors`, false, x.problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
