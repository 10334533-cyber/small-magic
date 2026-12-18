// The keys a duel's slots are on (duel-loadout.js, loadout-pick.js, duel.js): on the profile's Duel loadout, "R and F
// for 1 and 2" moves those two slots to R and F, and in practice R and F take up what is on them while 1 and 2 do
// nothing; a key is changed by clicking its cap and pressing another (a key the game has for something else is
// refused, and says why; one another slot has, the two change); a mouse button may be one; "Default keys" puts them
// back; the spell bar and the line of controls say them. Against `pch dev <game> dist --port N`. Headless and muted.
//   node tools/duel-keys-check.mjs [http://localhost:5552/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5552/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const p = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => { localStorage.removeItem('small-magic.keys'); localStorage.removeItem('small-magic.loadout'); });
  await p.reload(); await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.waitForSelector('#me.on', { timeout: 30000 }); await sleep(700);
  await p.click('#me'); await sleep(600);
  await p.click('#standings .tabs button[data-id="spells"]'); await sleep(800);
  const L = '#standings .loadout';
  const caps = () => p.evaluate((L) => [...document.querySelectorAll(`${L} .lo-cap`)].map((c) => c.textContent).join(' '), L);
  check('as made: Q E 1 2 Right', await caps() === 'Q E 1 2 Right', await caps());
  await p.click(`${L} [data-keyset="near"]`); await sleep(300);
  check('"R and F for 1 and 2": Q E R F Right', await caps() === 'Q E R F Right', await caps());
  check('kept on this device', await p.evaluate(() => localStorage.getItem('small-magic.keys')) === '["KeyQ","KeyE","KeyR","KeyF","Mouse2"]');
  await p.screenshot({ path: 'shots/loadout/keys-near.png' });
  // in practice: R and F take up the Cleave and the Constellation; 1 and 2 nothing
  await p.click(`${L} .lo-go`);
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 }); await sleep(500);
  check('the duel has the keys', await p.evaluate(() => window.lab.duel.keys.join()) === 'KeyQ,KeyE,KeyR,KeyF,Mouse2');
  const hand = () => p.evaluate(() => window.lab.duel.hand);
  await p.keyboard.press('Digit1'); await sleep(150);
  check('1 takes up nothing now', await hand() === null, String(await hand()));
  await p.keyboard.press('KeyR'); await sleep(150);
  check('R takes up the Cleave', await hand() === 'cleave', String(await hand()));
  await p.keyboard.press('KeyR'); await sleep(150);
  await p.keyboard.press('KeyF'); await sleep(150);
  check('F takes up the Constellation', await hand() === 'con', String(await hand()));
  await p.keyboard.press('KeyF'); await sleep(150);
  const bar = await p.evaluate(() => [...document.querySelectorAll('#duel i')].map((e) => e.textContent.trim()).filter((t) => t.length <= 6 && t).join(' '));
  check('the spell bar says R and F', /\bR\b/.test(bar) && /\bF\b/.test(bar), bar);
  check('the line of controls says R and F', await p.evaluate(() => /R takes up a Cleave/.test(document.getElementById('hint').textContent) || /R(,| ) ?a Cleave/.test(document.getElementById('hint').textContent)), await p.evaluate(() => document.getElementById('hint').textContent.slice(0, 260)));
  // over the practice (Tab): E changed to G; W refused; R taken from 1's slot changes places with Q
  await p.keyboard.press('Tab'); await sleep(800);
  const P = '#loadout-page .loadout', pcaps = () => p.evaluate((P) => [...document.querySelectorAll(`${P} .lo-cap`)].map((c) => c.textContent).join(' '), P);
  await p.click(`${P} .lo-slot[data-slot="1"] .lo-cap`); await sleep(200);
  check('a cap clicked listens', await p.evaluate((P) => document.querySelector(`${P} .lo-cap.lo-listen`)?.textContent, P) === 'Press a key');
  await p.keyboard.press('KeyW'); await sleep(200);
  check('W is refused, and says why', /W is for moving/.test(await p.evaluate((P) => document.querySelector(`${P} .lo-keyopts`).textContent, P)) && (await pcaps()).startsWith('Q Press a key'), await pcaps());
  await p.keyboard.press('KeyG'); await sleep(200);
  check('G is taken: Q G R F Right', await pcaps() === 'Q G R F Right', await pcaps());
  await p.click(`${P} .lo-slot[data-slot="0"] .lo-cap`); await sleep(150); await p.keyboard.press('KeyR'); await sleep(200);
  check('R onto the first changes places with it: R G Q F Right', await pcaps() === 'R G Q F Right', await pcaps());
  await p.click(`${P} .lo-slot[data-slot="3"] .lo-cap`); await sleep(150);
  const box = await p.locator(`${P} .lo-book`).boundingBox(); await p.mouse.move(box.x + 30, box.y + 30); await p.mouse.down({ button: 'middle' }); await p.mouse.up({ button: 'middle' }); await sleep(200);
  check('the wheel may be a key', await pcaps() === 'R G Q Wheel Right', await pcaps());
  await p.click(`${P} .lo-slot[data-slot="4"] .lo-cap`); await sleep(150); await p.keyboard.press('Escape'); await sleep(200);
  check('Esc keeps it as it was, and stays on the book', await pcaps() === 'R G Q Wheel Right' && await p.evaluate(() => Boolean(document.querySelector('#loadout-page'))), await pcaps());
  await p.keyboard.press('Tab'); await sleep(600);
  check('the duel took them at once', await p.evaluate(() => window.lab.duel.keys.join()) === 'KeyR,KeyG,KeyQ,Mouse1,Mouse2', await p.evaluate(() => window.lab.duel.keys.join()));
  await p.evaluate(() => { const D = window.lab.duel; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; });
  await p.keyboard.press('KeyQ'); await sleep(150);
  check('Q now takes up the Cleave', await hand() === 'cleave', String(await hand()));
  await p.keyboard.press('KeyQ'); await sleep(150);
  // back to how they were made
  await p.keyboard.press('Tab'); await sleep(700);
  await p.click(`${P} [data-keyset="made"]`); await sleep(200);
  check('"Default keys": Q E 1 2 Right', await pcaps() === 'Q E 1 2 Right', await pcaps());
  check('and nothing kept', await p.evaluate(() => localStorage.getItem('small-magic.keys')) === null);
  check('no errors', problems.length === 0, problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
