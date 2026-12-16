// A dropped connection mid-fight: the one who dropped stands still ("Reconnecting"); the other doesn't. They see a
// yellow bolt on the rival's face, go on moving, and can hurt them (this page judges the rival while they are gone).
// When the connection is back the fight goes on for both, and the one who dropped is told what was done meanwhile.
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
  // (A free to move and to strike: the same input each frame, walking on and facing B)
  await A.p.evaluate(() => {
    const L = window.lab, D = L.duel;
    window.walk = false;
    L.setInput(() => ({ move: { x: 0, y: window.walk ? 1 : 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(0.5 + (y.y - f.y), d) + 0.05; };
  });
  await B.ctx.setOffline(true);
  const t0 = Date.now();
  check('A sees B gone within 3 s, and is not stood still', (await until(A, () => window.lab.duel.rivalGone, 10000)) && (Date.now() - t0) / 1000 < 3 && await A.p.evaluate(() => !window.lab.duel.paused), `${((Date.now() - t0) / 1000).toFixed(1)} s`);
  check("the bolt on B's face", await A.p.evaluate(() => document.querySelector('#duel .life.foe').classList.contains('dc-on')));
  check('B, who dropped, stands still: "Reconnecting"', await until(B, () => window.lab.duel.paused === 'you' || window.lab.duel.paused === 'both', 30000), await B.p.evaluate(() => window.lab.duel.paused));
  const at = await A.p.evaluate(() => [window.lab.duel.you.feet.x, window.lab.duel.you.feet.z]);
  await A.p.evaluate(() => { window.walk = true; }); await sleep(1000); await A.p.evaluate(() => { window.walk = false; });
  const at2 = await A.p.evaluate(() => [window.lab.duel.you.feet.x, window.lab.duel.you.feet.z]);
  check('A can move', Math.hypot(at2[0] - at[0], at2[1] - at[1]) > 0.5, JSON.stringify([at, at2]));
  const hp0 = await A.p.evaluate(() => window.lab.duel.foe.hp);
  for (let k = 0; k < 4; k++) { await A.p.evaluate(() => { window.face(); window.lab.duel.press('ver', true); }); await sleep(400); await A.p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(700); }
  const hp1 = await A.p.evaluate(() => window.lab.duel.foe.hp);
  check('A can hurt B while B is gone', hp1 < hp0, `${hp0} -> ${hp1}`);
  await A.p.screenshot({ path: 'shots/work/duel-rival-gone.png' }).catch(() => {});
  await B.p.screenshot({ path: 'shots/work/duel-you-reconnecting.png' }).catch(() => {});
  await B.ctx.setOffline(false);
  const goes = (await until(A, () => !window.lab.duel.rivalGone && window.lab.duel.game.phase === 'fight', 30000)) && (await until(B, () => !window.lab.duel.paused && window.lab.duel.game.phase === 'fight', 30000));
  check('the fight goes on for both when B is back', goes, JSON.stringify(await Promise.all([A, B].map((x) => x.p.evaluate(() => [window.lab.duel.paused, window.lab.duel.rivalGone, window.lab.duel.game.phase, window.lab.net.state.phase])))));
  await sleep(500);
  const seen = await A.p.evaluate(() => window.lab.duel.foe.hp), own = await B.p.evaluate(() => window.lab.duel.you.hp);
  check("B is told what was done to it meanwhile: its life as A has it", Math.abs(seen - own) < 0.5 && own < hp0, `A has B at ${seen}, B has itself at ${own}`);
  check('neither marks the other gone once both are back', (await until(A, () => !window.lab.duel.rivalGone, 15000)) && (await until(B, () => !window.lab.duel.rivalGone, 15000)), JSON.stringify([await A.p.evaluate(() => window.lab.duel.rivalGone), await B.p.evaluate(() => window.lab.duel.rivalGone)]));
  check('still the same match', await A.p.evaluate(() => window.lab.net.state.phase === 'playing') && await B.p.evaluate(() => window.lab.net.state.phase === 'playing'));
  for (const [n, x] of [['A', A], ['B', B]]) check(`${n}: no errors`, x.problems.length === 0, x.problems.slice(0, 4).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all ok');
process.exit(fails ? 1 : 0);
