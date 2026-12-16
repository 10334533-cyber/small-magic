// Guests asked to sign in (src/guest.js): a guest who wins is asked, Sign in first and Play as guest under it; signing in
// there makes the page theirs; in the gate, past their third match, Quick match asks them first and, refused, stays put;
// and what each step says to the game's numbers. Locally every test player is signed in, so the page is told it is a
// guest (getPlayer answers null until it is asked to sign in), and what it says to Patch is kept here.
//   node tools/guest-signin-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/work');
mkdirSync(out, { recursive: true });
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
// (the page told it is a guest; asked to sign in, it says yes or no as window.__yes says; what it tracks, kept)
const asGuest = () => {
  window.__events = []; window.__asked = []; window.__yes = true;
  // (Patch's script makes window.patch first and gives it its calls after: each is caught as it is given)
  const wrap = (v) => {
    if (!v || v.__wrapped) return v;
    let get = v.getPlayer, track = v.track, signed = false;
    const getPlayer = (o) => { if (o?.signIn) { window.__asked.push(o.reason ?? null); if (!window.__yes) return Promise.resolve(null); signed = true; return get.call(v); } return signed ? get.call(v, o) : Promise.resolve(null); };
    const tracked = (n, p) => { window.__events.push([n, p]); return track?.call(v, n, p); };
    Object.defineProperty(v, 'getPlayer', { configurable: true, get: () => getPlayer, set: (f) => { get = f; } });
    Object.defineProperty(v, 'track', { configurable: true, get: () => tracked, set: (f) => { track = f; } });
    v.__wrapped = true; return v;
  };
  let real; Object.defineProperty(window, 'patch', { configurable: true, get() { return real; }, set(v) { real = wrap(v); } });
};
const pages = [];
const open = async (q, guest = false, seed = null) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  if (guest) await ctx.addInitScript(asGuest);
  if (seed) await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, seed);
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}${q}`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  const x = { p, ctx, problems }; pages.push([q, x]); return x;
};
const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
const events = (x, name) => x.p.evaluate((n) => window.__events.filter(([k]) => k === n).map(([, p]) => p), name);
try {
  const A = await open('?test=1&nopad&nosound&arm=prompt', true), B = await open('?test=2&nopad&nosound');
  await A.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await B.p.evaluate(() => window.lab.net.quick());
  check('the two are matched', (await until(A, () => window.lab.net.state.phase === 'playing', 30000)) && (await until(B, () => window.lab.net.state.phase === 'playing', 30000)));
  for (const x of [A, B]) await x.p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(0.5 + (y.y - f.y), d) + 0.05; };
  });
  for (let round = 1; round <= 2; round++) {
    await until(A, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round);
    await B.p.evaluate(() => { window.lab.duel.you.hp = 14; });
    for (let k = 0; k < 14; k++) {
      if (await A.p.evaluate(() => window.lab.duel.game.phase !== 'fight')) break;
      await A.p.evaluate(() => { window.face(); window.lab.duel.press('ver', true); });
      await sleep(400);
      await A.p.evaluate(() => window.lab.duel.press('ver', false));
      await sleep(900);
    }
    await until(A, (n) => window.lab.duel.game.won.you === n, 8000, round);
  }
  const asked = await until(A, () => Boolean(document.querySelector('#lobby button[data-do="signin"]')) && !document.getElementById('lobby').hidden, 25000);
  const said = await A.p.evaluate(() => document.getElementById('lobby').textContent.replace(/\s+/g, ' ').trim());
  check('the guest who won is asked: Sign in, then Play as guest', asked && /Sign in to start your rank/.test(said) && Boolean(await A.p.$('#lobby button[data-do="playagain"]')), said.slice(0, 120));
  await A.p.mouse.move(1270, 710); await sleep(2500);
  await A.p.screenshot({ path: resolve(out, 'guest-won-asked.png') });
  const ended = await events(A, 'duel_ended');
  check('duel_ended says the duel, and nothing of who played', ended.length === 1 && ended[0].duel_mode === 'arena' && !('guest' in ended[0]) && !('arm' in ended[0]), JSON.stringify(ended));
  const shown = await events(A, 'signin_prompt_shown');
  check('signin_prompt_shown: after_win', shown.length === 1 && shown[0].where === 'after_win' && shown[0].won === true && shown[0].guest_matches === 1, JSON.stringify(shown));
  await A.p.click('#lobby button[data-do="signin"]');
  check('Patch is asked, with why', await until(A, () => window.__asked[0] === 'after_win', 10000), JSON.stringify(await A.p.evaluate(() => window.__asked)));
  check('signed in, the page is theirs: Play again', await until(A, () => Boolean(document.querySelector('#lobby button[data-do="playagain"]')) && !document.querySelector('#lobby button[data-do="signin"]'), 10000));
  const choice = await events(A, 'signin_prompt_choice'), result = await events(A, 'signin_result');
  check('signin_prompt_choice sign_in, signin_result signed_in', choice[0]?.choice === 'sign_in' && result[0]?.outcome === 'signed_in', JSON.stringify([choice, result]));
  await A.ctx.close(); await B.ctx.close();

  // The gate: a guest past their third match is asked before Quick match; refused, nothing begins
  const G = await open('?test=1&nopad&nosound&arm=gate', true, { 'small-magic.guest-matches': '3' });
  await G.p.evaluate(() => { window.__yes = false; });
  await G.p.evaluate(() => window.lab.menu.run({ do: 'quick' }));
  check('the gate asks before Quick match', await until(G, () => window.__asked[0] === 'ranked_gate', 10000));
  await sleep(1500);
  check('refused, no match is looked for', await G.p.evaluate(() => window.lab.net.state.phase === 'idle'), await G.p.evaluate(() => window.lab.net.state.phase));
  const gr = await events(G, 'signin_result');
  check('signin_result declined', gr[0]?.outcome === 'declined' && gr[0]?.arm === 'gate', JSON.stringify(gr));
  await G.p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  check('practice never asks', await until(G, () => window.lab.duel?.game.phase === 'fight', 30000) && (await G.p.evaluate(() => window.__asked.length)) === 1);
  await G.ctx.close();

  // The Duels page: choosing a card says so (duel_mode_chosen), the card it opens on does not
  const D = await open('?test=1&nopad&nosound', true);
  await D.p.click('#lobby [data-do="duels"]');
  await until(D, () => window.lab.duelSelect?.shown, 10000);
  const before = (await events(D, 'duel_mode_chosen')).length;
  await D.p.click('#duels .card[data-i="1"]'); await sleep(300); await D.p.click('#duels .card[data-i="0"]'); await sleep(300);
  const chosen = await events(D, 'duel_mode_chosen');
  check('duel_mode_chosen for each card chosen', before === 0 && chosen.map((e) => e.mode).join() === 'classic,arena', JSON.stringify(chosen));
  await D.ctx.close();

  // The control way: its line after a match is said as shown too, so every guest's way is known
  const X = await open('?test=1&nopad&nosound&arm=control', true), Y = await open('?test=2&nopad&nosound');
  await X.p.evaluate(() => window.lab.net.quick()); await sleep(1500); await Y.p.evaluate(() => window.lab.net.quick());
  await until(X, () => window.lab.net.state.phase === 'playing', 30000); await until(Y, () => window.lab.net.state.phase === 'playing', 30000);
  for (const x of [X, Y]) await x.p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(0.5 + (y.y - f.y), d) + 0.05; };
  });
  for (let round = 1; round <= 2; round++) {
    await until(X, (n) => window.lab.duel.game.phase === 'fight' && window.lab.duel.game.round === n, 30000, round);
    await Y.p.evaluate(() => { window.lab.duel.you.hp = 14; });
    for (let k = 0; k < 14; k++) {
      if (await X.p.evaluate(() => window.lab.duel.game.phase !== 'fight')) break;
      await X.p.evaluate(() => { window.face(); window.lab.duel.press('ver', true); }); await sleep(400);
      await X.p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(900);
    }
    await until(X, (n) => window.lab.duel.game.won.you === n, 8000, round);
  }
  const line = await until(X, () => window.__events.some(([n, p]) => n === 'signin_prompt_shown' && p.arm === 'control'), 30000);
  check('the control way says its line was shown', line, JSON.stringify(await events(X, 'signin_prompt_shown')));
  await X.ctx.close(); await Y.ctx.close();
  for (const [q, x] of pages) if (x.problems.length) check(`${q}: no errors`, false, x.problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
