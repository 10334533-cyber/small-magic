// The Duel loadout and practice (loadout-pick.js, main.js): from the profile's Duel loadout, "Try in practice" goes into
// a practice in the Arena with it; in that practice, the pause menu has the Duel loadout, a spell dragged onto a key
// there is his at once, and "Back to practice" goes back to the fight. Against `pch dev <game> dist --port N` (the
// profile's button needs Patch's window.patch). Headless and muted; writes shots/loadout/practice-*.png.
//   node tools/duel-loadout-practice-check.mjs [http://localhost:5552/]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5552/';
mkdirSync('shots/loadout', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const p = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall|429/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => localStorage.removeItem('small-magic.loadout'));
  await p.waitForSelector('#me.on', { timeout: 30000 }); await sleep(800);
  await p.click('#me'); await sleep(600);
  await p.click('#standings .tabs button[data-id="spells"]'); await sleep(600);
  let L = '#standings .loadout';
  const dragTo = async (k, i) => {
    const a = await p.locator(`${L} .lo-sp[data-k="${k}"] .lo-med`).boundingBox(), b = await p.locator(`${L} .lo-slot[data-slot="${i}"] .lo-med`).boundingBox();
    const [x, y, tx, ty] = [a.x + a.width / 2, a.y + a.height / 2, b.x + b.width / 2, b.y + b.height / 2];
    await p.mouse.move(x, y); await p.mouse.down();
    for (let j = 1; j <= 12; j++) { await p.mouse.move(x + (tx - x) * j / 12, y + (ty - y) * j / 12); await sleep(12); }
    await sleep(60); await p.mouse.up(); await sleep(150);
  };
  await dragTo('fire', 0);
  check('the profile has Try in practice', await p.evaluate(() => document.querySelector('#standings .lo-go')?.textContent.trim()) === 'Try in practice');
  await p.click('#standings .lo-go');
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight' || window.lab.duel?.game.phase === 'ready', null, { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  const st = await p.evaluate(() => ({ phase: window.lab.duel.game.phase, net: Boolean(window.lab.duel.net?.()), lo: window.lab.duel.loadout.join(), menu: document.querySelector('#lobby')?.hidden }));
  check('Try in practice goes into a practice', ['ready', 'fight'].includes(st.phase) && !st.net, JSON.stringify(st));
  check('with the loadout just made', st.lo.startsWith('fire,'), st.lo);
  await p.waitForFunction(() => window.lab.duel.game.phase === 'fight', null, { timeout: 20000 });
  // paused: the Duel loadout is on its menu
  await p.keyboard.press('KeyP'); await sleep(500);
  const lines = await p.evaluate(() => [...document.querySelectorAll('#lobby button, #lobby [data-do]')].map((b) => b.textContent.trim()).filter(Boolean).slice(0, 12));
  check('the pause menu has the Duel loadout', lines.includes('Duel loadout'), lines.join(' | '));
  await p.evaluate(() => [...document.querySelectorAll('#lobby button, #lobby [data-do]')].find((b) => b.textContent.trim() === 'Duel loadout').click()); await sleep(700);
  check('it opens the book over the practice', await p.evaluate(() => Boolean(document.querySelector('#loadout-page .lo-book'))));
  L = '#loadout-page .loadout';
  await dragTo('frost', 2);
  await p.screenshot({ path: 'shots/loadout/practice-book.png' });
  check('a spell dragged there is his at once', await p.evaluate(() => window.lab.duel.loadout[2]) === 'frost', await p.evaluate(() => window.lab.duel.loadout.join()));
  check('its button goes back to practice', await p.evaluate(() => document.querySelector('#loadout-page .lo-go')?.textContent.trim()) === 'Back to practice');
  await p.keyboard.press('Escape'); await sleep(400);
  check('Esc goes back to the pause menu', await p.evaluate(() => !document.querySelector('#loadout-page') && [...document.querySelectorAll('#lobby button, #lobby [data-do]')].some((b) => b.textContent.trim() === 'Resume')));
  await p.evaluate(() => [...document.querySelectorAll('#lobby button, #lobby [data-do]')].find((b) => b.textContent.trim() === 'Duel loadout').click()); await sleep(600);
  await p.click('#loadout-page .lo-go'); await sleep(600);
  check('Back to practice: the fight goes on', await p.evaluate(() => !document.querySelector('#loadout-page') && window.lab.duel.game.phase === 'fight' && !document.body.classList.contains('menued')));
  // and the frost now pours on 1
  await p.evaluate(() => { const D = window.lab.duel; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; });
  await p.evaluate(() => window.lab.duel.press('frost', true)); await sleep(500);
  check('the spell put on there is cast in it', await p.evaluate(() => window.lab.duel.you.frost >= 0));
  await p.evaluate(() => window.lab.duel.press('frost', false));
  check('no errors', problems.length === 0, problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
