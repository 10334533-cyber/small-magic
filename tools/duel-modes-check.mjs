// The two duels (src/mode.js): Classic is the meadow and the duel's first spells, against the rival and another player;
// Classic has no Quick match and moves no rating; a friend's link opens the page in the room's own duel and joins it; the Duels page's
// cards open the other and keep the choice. Against `pch dev <game> dist --port N`.
//   node tools/duel-modes-check.mjs [http://localhost:5897/]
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
const pages = [];
const open = async (q) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push('pageerror: ' + e.message.slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}${q}`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  const x = { p, ctx, problems }; pages.push([q, x]); return x;
};
const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
try {
  // Classic against the game's own rival
  const C = await open('?classic&test=1&nopad&nosound');
  await C.p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  check('Classic practice begins', await until(C, () => window.lab.duel?.game.phase === 'fight', 30000));
  const shown = await C.p.evaluate(() => [...document.querySelectorAll('#duel .sp[data-k]')].map((e) => e.dataset.k).filter((k, i, a) => a.indexOf(k) === i));
  check("Classic's spells on the bar", ['bolt', 'ward', 'wall', 'blast', 'frost', 'dash'].every((k) => shown.includes(k)) && !shown.some((k) => ['ver', 'spear', 'chains', 'cleave', 'con'].includes(k)), shown.join(' '));
  // (the rival fights with Classic's spells, and so do you)
  await C.p.evaluate(() => { window.lab.duel.mind.asleep = false; });
  const cast = await C.p.evaluate(async () => {
    const D = window.lab.duel, seen = new Set(), t0 = performance.now();
    const look = () => { const f = D.foe; if (f.hold >= 0) seen.add('fire'); if (f.frost >= 0) seen.add('frost'); if (f.ward >= 0) seen.add('ward'); if (f.casting) seen.add(`kit:${f.casting}`); if (f.gather >= 0) seen.add('blast'); };
    while (performance.now() - t0 < 20000) { look(); await new Promise((r) => requestAnimationFrame(r)); }
    return [...seen];
  });
  check('the rival casts Classic spells and none of the Arena\'s', cast.some((k) => ['fire', 'frost', 'blast'].includes(k)) && !cast.some((k) => k.startsWith('kit:')), cast.join(' '));
  // (a live round to cast in: the rival's work before it slept, or a round's end, may have come between)
  await C.p.evaluate(() => { const D = window.lab.duel; D.mind.asleep = true; D.you.hp = D.rules?.health ?? 100; });
  await until(C, () => window.lab.duel.game.phase === 'fight' && !window.lab.duel.you.dead, 30000);
  const mine = await C.p.evaluate(async () => {
    const D = window.lab.duel, got = {}, step = () => new Promise((r) => setTimeout(r, 120));
    for (const [k, code] of [['frost', 'KeyE'], ['blast', 'KeyQ'], ['wall', 'KeyF']]) {
      for (let i = 0; i < 40 && (D.you.gather >= 0 || D.you.frost >= 0 || D.you.hold >= 0); i++) await step();
      // (pressed again if the press fell on a frame the wizard was busy, as a player would)
      for (let t = 0; t < 4; t++) { D.you.wait[k] = 0; dispatchEvent(new KeyboardEvent('keydown', { code })); await step(); await step(); dispatchEvent(new KeyboardEvent('keyup', { code })); await step(); if (k === 'wall' ? D.you.wait.wall > 0 : true) break; for (let i = 0; i < 20 && (D.you.gather >= 0 || D.you.frost >= 0 || D.you.hold >= 0 || D.you.dash > 0 || D.you.casting); i++) await step(); }
      got[k] = k === 'frost' ? D.you.frost >= 0 || D.you.wait.frost > 0 : k === 'blast' ? D.you.gather >= 0 || D.you.wait.blast > 0 : D.you.wait.wall > 0;
    }
    return got;
  });
  // (the rival put back to sleep, and your own life full, in a fight: what the rival did may have ended the round)
  await C.p.evaluate(() => { const D = window.lab.duel; D.mind.asleep = true; D.you.hp = D.rules?.health ?? 100; });
  await until(C, () => window.lab.duel.game.phase === 'fight' && !window.lab.duel.you.dead, 30000);
  // (and what the rival threw before it slept has landed: it would break the fire held)
  await sleep(4000);
  await until(C, () => window.lab.duel.game.phase === 'fight' && !window.lab.duel.you.dead, 30000);
  // (the left button held: fire, growing past a tap's lightning, and thrown when let go; even with a loadout without the Ward)
  const fire = await C.p.evaluate(async () => {
    const D = window.lab.duel, step = () => new Promise((r) => setTimeout(r, 100));
    for (let i = 0; i < 40 && (D.you.gather >= 0 || D.you.frost >= 0 || D.you.hold >= 0); i++) await step();
    D.you.wait.bolt = 0; let most = 0;
    window.lab.duel.press('bolt', true);
    for (let i = 0; i < 9; i++) { await step(); most = Math.max(most, D.you.hold); }
    window.lab.duel.press('bolt', false);
    for (let i = 0; i < 8 && D.you.hold >= 0; i++) await step();
    return { most: +most.toFixed(2), free: D.rules?.fire?.free ?? null, thrown: D.you.hold < 0 && D.you.wait.bolt > 0 };
  });
  check('held, fire grows past a tap and is thrown', fire.most > 0.6 && fire.thrown, JSON.stringify(fire));
  check('E frost, Q an explosion, F a wall', mine.frost && mine.blast && mine.wall, JSON.stringify(mine));
  check('the meadow, not the old stones', await C.p.evaluate(() => !window.lab.ruin), '');
  await C.p.screenshot({ path: resolve(out, 'classic-practise.png') });
  await C.ctx.close();

  // Classic with a friend: a room of its own, fought, and not ranked: whoever leaves it moves nobody's rating
  const B = await open('?classic&test=2&nopad&nosound');
  await B.p.evaluate(() => window.lab.net.friend());
  check('a Classic friend room is made', await until(B, () => window.lab.net.state.phase === 'waiting' && window.lab.net.state.code, 20000));
  const ccode = await B.p.evaluate(() => window.lab.net.state.code);
  const B2 = await open('?classic&test=3&nopad&nosound');
  const r2 = await B2.p.evaluate(async () => (await window.patch.stats())?.rating ?? null), r3 = await B.p.evaluate(async () => (await window.patch.stats())?.rating ?? null);
  await B2.p.evaluate((c) => window.lab.net.join(c), ccode);
  check('the Classic friend match begins', await until(B, () => window.lab.duel.game.phase === 'fight', 40000) && await until(B2, () => window.lab.duel.game.phase === 'fight', 40000));
  await B2.p.screenshot({ path: resolve(out, 'classic-match.png') });
  await sleep(1500); await B.ctx.close();
  check('its rival leaving is said, on a victory', await until(B2, (() => { const t = (q) => document.querySelector(q)?.textContent ?? ''; return /Victory/.test(t('#duel .said')) && document.querySelector('#duel .gave')?.classList.contains('on') && /Your rival (surrendered|lost their connection)/.test(t('#duel .gave')); }), 30000));
  await sleep(2000);
  const after = await B2.p.evaluate(async () => ({ text: document.getElementById('lobby').textContent, rating: (await window.patch.stats())?.rating ?? null }));
  check('Classic moves no rating, and says no win of points', after.rating === r2 && !/Rating [\d,]+ \(/.test(after.text), `${r2} -> ${after.rating}; host was ${r3}`);
  await B2.ctx.close();

  // A friend's room in the Arena, opened by someone on Classic: their page opens in the Arena and joins it
  const F = await open('?test=1&nopad&nosound');
  await F.p.evaluate(() => window.lab.net.friend());
  check('a friend room is made', await until(F, () => window.lab.net.state.phase === 'waiting' && window.lab.net.state.code, 20000));
  const code = await F.p.evaluate(() => window.lab.net.state.code);
  const G = await open('?classic&test=2&nopad&nosound');
  await G.p.evaluate((c) => window.lab.net.join(c), code);
  // (it opens the page again, without `classic`, and comes back to the room)
  let back = false;
  for (let i = 0; i < 90 && !back; i++) { await sleep(1000); back = await G.p.evaluate(() => !location.search.includes('classic') && window.lab?.ready && window.lab.net?.state.phase === 'playing').catch(() => false); }
  check('the Classic friend is sent to the Arena and joins', back, await G.p.evaluate(() => location.search).catch(() => '?'));
  check('the friend match begins', await until(F, () => window.lab.duel.game.phase === 'fight', 30000) && await until(G, () => window.lab.duel.game.phase === 'fight', 30000));
  // (leaving a friend's match, even in the Arena: no points either way, and Quick match stays open)
  const ratingF = async (x) => x.p.evaluate(async () => (await window.patch.stats())?.rating ?? null);
  const rf0 = await ratingF(F), rg0 = await ratingF(G);
  await G.p.evaluate(() => window.lab.menu.run({ do: 'leave' }));
  check('leaving a friend match asks, and says no loss or lock', await until(G, () => /Leave the match\?/.test(document.getElementById('lobby').textContent) && !/loss|locked/.test(document.getElementById('lobby').innerText), 5000), await G.p.evaluate(() => document.getElementById('lobby').textContent.slice(0, 200)));
  await G.p.click('#lobby button[data-do="leave"]');
  check('the friend who stayed wins, is told, with no points', await until(F, (() => { const t = (q) => document.querySelector(q)?.textContent ?? ''; return /Victory/.test(t('#duel .said')) && document.querySelector('#duel .gave')?.classList.contains('on') && /Your rival surrendered/.test(t('#duel .gave')) && !document.querySelector('#duel .rated.on'); }), 20000), await F.p.evaluate(() => document.querySelector('#duel')?.innerText.slice(0, 200)));
  await sleep(2500);
  check('and no rating shows', await F.p.evaluate(() => !document.querySelector('#duel .rated.on')));
  await sleep(3000);
  check('nobody\'s rating moved', (await ratingF(F)) === rf0 && (await ratingF(G)) === rg0, `${rf0} -> ${await ratingF(F)}, ${rg0} -> ${await ratingF(G)}`);
  check('the friend who left has no Quick match lock', await G.p.evaluate(async () => { await window.lab.net.readAway(); return !window.lab.net.away && !document.getElementById('melock')?.classList.contains('on') && !document.getElementById('leftcost'); }));
  await F.ctx.close(); await G.ctx.close();

  // The Duels page: its cards follow the duel the page was opened in; Practise on the other card opens the page again in
  // it, and practice begins there; and the choice is kept
  const M = await open('?test=1&nopad&nosound');
  await M.p.click('#lobby [data-do="duels"]');
  check('the Duels page opens on the Arena', await until(M, () => window.lab.duelSelect?.shown && window.lab.duelSelect.mode === 'arena', 10000));
  await M.p.click('#duels .card[data-i="1"]');
  check('the Classic card chosen', await M.p.evaluate(() => window.lab.duelSelect.mode === 'classic' && !location.search.includes('classic')));
  check('Classic has no Quick match, and no boards', await M.p.evaluate(() => document.querySelector('#duels .way[data-way="quick"]').disabled && !document.querySelector('#duels .way[data-way="quick"]').classList.contains('on') && getComputedStyle(document.querySelector('#duels .list')).display === 'none' && /Friends and practice/.test(document.querySelector('#duels .name').textContent)));
  await M.p.click('#duels .way[data-way="practise"]');
  await sleep(800);
  check('choosing a way starts nothing', await M.p.evaluate(() => !location.search.includes('classic') && document.querySelector('#duels .way[data-way="practise"]').classList.contains('on')));
  await M.p.screenshot({ path: resolve(out, 'duels-classic-card.png') });
  await M.p.click('#duels .play');
  await M.p.waitForFunction(() => location.search.includes('classic') && window.lab?.ready, null, { timeout: 120000 });
  check('Play there opens Classic, and practice begins', await until(M, () => window.lab.duel?.game.phase === 'fight', 30000));
  check('the choice is kept', await M.p.evaluate(() => localStorage.getItem('small-magic.duel-mode') === 'classic'));
  await M.p.evaluate(() => { window.lab.menu.run({ do: 'leave' }); });
  await sleep(1500);
  await M.p.evaluate(() => window.lab.menu.run({ do: 'duels' }));
  check('back on the Duels page, the Classic card', await until(M, () => window.lab.duelSelect?.shown && window.lab.duelSelect.mode === 'classic', 10000));
  for (const [q, x] of pages) if (x.problems.length) check(`${q}: no errors`, false, x.problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
