// The four from the meadow between two players (duel-kit.js): A casts the Cleave, the Constellation, Zeus's Spear and
// the Chains at B in a quick match; each must be seen on B's page and take from B there (whoever a spell reaches says
// what it did). Then A wins the match with them, and the room keeps it with the four counted. Against
// `pch dev <game> dist --port N`, whose ?test=N are its sandbox players. Headless and muted; writes shots/kit/net-*.png.
//   node tools/duel-kit-net-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/kit');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
// (--rig: against tools/rig.mjs, Patch's game host run here, where any two guests may meet in a room: url is its play page, http://localhost:5551/duel/)
const rig = process.argv.includes('--rig');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const open = async (q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}${q}`);
    if (rig) {
      // (on tools/rig.mjs: the game is framed in the stand-in play page; what is asked of the page is asked of the frame,
      // but for the screen, the keys and the mouse)
      const game = () => p.frames().find((f) => f.url().includes('games.'));
      for (let i = 0; i < 240 && !(await game()?.evaluate(() => Boolean(window.lab?.ready)).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 500));
      const f = game(), mine = new Set(['screenshot', 'keyboard', 'mouse']);
      return { p: new Proxy(f, { get: (t, k) => (mine.has(k) ? (typeof p[k] === 'function' ? p[k].bind(p) : p[k]) : (typeof t[k] === 'function' ? t[k].bind(t) : t[k])) }), problems };
    }
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
    return { p, problems };
  };
  const [A, B] = await Promise.all([open('?test=1&nopad&nosound'), open('?test=2&nopad&nosound')]);
  const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
  await A.p.evaluate(() => window.lab.net.quick());
  await until(A, () => window.lab.net.state.phase === 'waiting');
  await B.p.evaluate(() => window.lab.net.quick());
  check('both are in the duel', (await until(A, () => window.lab.net.state.phase === 'playing')) && (await until(B, () => window.lab.net.state.phase === 'playing')));
  // (the aim playground is Practise's own: what this device has set there is not its aim help in a room)
  const aim = await A.p.evaluate(async () => { const L = window.lab; L.aimLab.set('con', 30); L.aimLab.set('ver', 30); await new Promise((r) => setTimeout(r, 300)); const v = { con: L.aimLab.get('con'), ver: L.aimLab.get('ver'), mine: L.aimLab.mine('con') }; localStorage.removeItem('small-magic.aim'); return v; });
  check("a room plays the duel's own aim help", Math.round(aim.con) === 16 && Math.round(aim.ver) === 11 && Math.round(aim.mine) === 30, JSON.stringify(aim));
  for (const x of [A, B]) await x.p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
  });
  check('round 1 begins', (await until(A, () => window.lab.duel.game.phase === 'fight', 30000)) && (await until(B, () => window.lab.duel.game.phase === 'fight', 30000)));
  const bHp = () => B.p.evaluate(() => window.lab.duel.you.hp);
  const fresh = async () => { await B.p.evaluate(() => { window.lab.duel.you.hp = 100; }); await A.p.evaluate(() => { const D = window.lab.duel; D.you.hp = 100; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; window.face(); }); await sleep(250); await A.p.evaluate(() => window.face()); await sleep(150); };
  const seenOnB = (k) => B.p.evaluate((k) => window.lab.duel.foe.casting === k, k);
  const tries = {
    async cleave() {
      await A.p.evaluate(() => { window.lab.duel.kit.you.cleave.steer(-0.12, 0); window.lab.duel.press('cleave', true); });
      let seen = false;
      for (let i = 0; i < 12; i++) { await A.p.evaluate(() => window.lab.duel.kit.you.cleave.steer(0.025, 0)); await sleep(50); }
      seen = await B.p.evaluate(() => window.lab.duel.net?.last?.cl != null);
      await A.p.evaluate(() => window.lab.duel.press('cleave', false));
      await sleep(1500);
      return seen;
    },
    async con() {
      await A.p.evaluate(() => window.lab.duel.press('con', true));
      for (let i = 0; i < 24; i++) { await A.p.evaluate((i) => window.lab.duel.kit.you.con.steer(Math.cos(i * 0.5) * 0.09, Math.sin(i * 0.5) * 0.07), i); await sleep(50); }
      const seen = await seenOnB('con');
      await B.p.screenshot({ path: resolve(out, 'net-con-on-b.png') });
      await A.p.evaluate(() => window.lab.duel.press('con', false));
      await sleep(2800);
      return seen;
    },
    async spear() {
      await A.p.evaluate(() => window.lab.duel.press('spear', true));
      await sleep(1200);
      const seen = await seenOnB('spear');
      // (A has leapt with it: aimed down at B again from up there, as a hand would)
      await A.p.evaluate(() => window.face()); await sleep(100); await A.p.evaluate(() => window.face()); await sleep(100);
      const high = await B.p.evaluate(() => window.lab.duel.foe.feet.y - window.lab.world.ground(window.lab.duel.foe.feet.x, window.lab.duel.foe.feet.z));
      check("spear: A is seen leaping on B's page", high > 5, `${high.toFixed(1)} m`);
      await A.p.evaluate(() => window.lab.duel.press('spear', false));
      for (let i = 0; i < 60; i++) { if (await B.p.evaluate(() => window.lab.duel.foe.kit.smite.phase === 'after')) break; await sleep(100); }
      await sleep(500);
      await B.p.screenshot({ path: resolve(out, 'net-spear-on-b.png') });
      return seen;
    },
    async ver() {
      await A.p.evaluate(() => window.lab.duel.press('ver', true));
      let seen = false;
      for (let i = 0; i < 12; i++) { await sleep(100); seen ||= await B.p.evaluate(() => window.lab.duel.foe.kit.ver.count > 0); }
      await B.p.screenshot({ path: resolve(out, 'net-ver-on-b.png') });
      await A.p.evaluate(() => window.lab.duel.press('ver', false));
      await sleep(900);
      return seen;
    },
    async chains() {
      await A.p.evaluate(() => window.lab.duel.press('chains', true)); await sleep(60); await A.p.evaluate(() => window.lab.duel.press('chains', false));
      let seen = false;
      for (let i = 0; i < 10; i++) { await sleep(100); seen ||= await B.p.evaluate(() => Boolean(window.lab.duel.you.bound)); }
      await B.p.screenshot({ path: resolve(out, 'net-chains-on-b.png') });
      await A.p.screenshot({ path: resolve(out, 'net-chains-on-a.png') });
      const both = await A.p.evaluate(() => Boolean(window.lab.duel.foe.bound));
      check("chains: A sees B held too", both);
      { const t = await A.p.evaluate(() => [window.lab.duel.game.heard.includes('caught'), document.querySelector('#duel .aim .tally').textContent, window.lab.duel.game.heard.slice(-8).join(', ')]); check('chains: A is told it caught, in the head', t[0], t[2]); check('and beside the crosshair', t[1] === 'Bound' || Number(t[1]) > 0, t[1]); }
      await sleep(2800);
      return seen;
    },
    async heave() {
      // (held, B presses the left button again and again: they give sooner than they would)
      await A.p.evaluate(() => window.lab.duel.press('chains', true)); await sleep(60); await A.p.evaluate(() => window.lab.duel.press('chains', false));
      let seen = false, from = 0, to = 0;
      for (let i = 0; i < 60; i++) {
        const on = await B.p.evaluate(() => Boolean(window.lab.duel.you.bound));
        if (on && !seen) { seen = true; from = Date.now(); }
        if (seen && !on) { to = Date.now(); break; }
        if (on) { await B.p.evaluate(() => window.lab.duel.press('ver', true)); await sleep(35); await B.p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(35); } else await sleep(50);
      }
      check('heave: pressing, B is held for less, and not less than a fast Spear needs', seen && to - from < 1600 && to - from > 1100, `${to - from} ms`);
      await sleep(600);
      return seen;
    },
  };
  for (const [k, run] of Object.entries(tries)) {
    await fresh();
    const before = await bHp();
    const seen = await run();
    const after = await bHp();
    check(`${k}: seen on B's page as A casts it`, seen);
    check(`${k}: takes from B on B's page`, after < before, `${before} -> ${after}`);
  }
  // A wins the match with Cleaves: B is brought low, and cut down, twice
  for (let round = 1; round <= 2; round++) {
    await until(A, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round);
    await until(B, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round);
    for (let k = 0; k < 6; k++) {
      if (await B.p.evaluate(() => window.lab.duel.game.phase !== 'fight')) break;
      await B.p.evaluate(() => { window.lab.duel.you.hp = 10; });
      await fresh(); await B.p.evaluate(() => { window.lab.duel.you.hp = 10; });
      await tries.cleave();
    }
    check(`round ${round} is A's`, (await until(A, (n) => window.lab.duel.game.won.you === n, 8000, round)) && (await until(B, (n) => window.lab.duel.game.won.foe === n, 8000, round)));
  }
  check('the room keeps the match', await until(A, () => Boolean(window.lab.duel.game.rated), 20000), JSON.stringify(await A.p.evaluate(() => window.lab.duel.game.rated)));
  if (rig) for (const x of [A, B]) x.problems = x.problems.filter((m) => !/Content-Security-Policy directive 'webrtc'/.test(m));
  check('A: no errors', A.problems.length === 0, A.problems.slice(0, 4).join(' | '));
  check('B: no errors', B.problems.length === 0, B.problems.slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
