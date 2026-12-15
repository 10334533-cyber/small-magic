// The aim playground (aim-lab.js) in Practise: L opens it with the mouse free and the rival calmed (he walks about and
// casts nothing), a slider changes the aim help, a click on the game takes the mouse to aim with the panel still up,
// L frees the mouse again, L once more closes it and the rival fights again. Headless and muted; writes
// shots/kit/aim-lab.png.
//   node tools/aim-lab-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/kit');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => localStorage.removeItem('small-magic.aim'));
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  await p.mouse.click(640, 360);
  await sleep(300);
  const state = () => p.evaluate(() => { const L = window.lab, D = L.duel; return { shown: L.aimLab.shown, locked: Boolean(document.pointerLockElement), calm: D.mind.calm, paused: document.body.classList.contains('blurred'), con: Math.round(L.aimLab.get('con')), hp: D.you.hp }; });

  await p.keyboard.press('KeyL');
  await sleep(300);
  let s = await state();
  check('L opens the panel with the mouse free', s.shown && !s.locked && !s.paused, JSON.stringify(s));
  check('the rival is calmed while it is up', s.calm === true);
  // (he has a while to try anything; nothing he does takes from you)
  await p.evaluate(() => { window.lab.duel.you.hp = 200; });
  await sleep(6000);
  s = await state();
  check('the rival casts nothing at you meanwhile', s.hp === 200, `life ${s.hp}`);

  // a slider dragged: the Constellation's aim help follows it
  const box = await p.locator('#aim-lab input[data-k="con"]').boundingBox();
  await p.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
  await sleep(200);
  s = await state();
  const set = s.con;
  check('a slider sets the aim help', set >= 27 && set <= 33, `${set}°`);
  check('a slider click does not take the mouse', !s.locked);
  await p.screenshot({ path: resolve(out, 'aim-lab.png') });

  // a click on the game: the mouse is taken to aim, the panel stays up, the game is not paused
  await p.mouse.click(400, 400);
  await sleep(300);
  s = await state();
  check('a click on the game takes the mouse, panel still up', s.locked && s.shown && !s.paused, JSON.stringify(s));
  await p.keyboard.press('KeyL');
  await sleep(300);
  s = await state();
  check('L then frees the mouse again, panel still up', !s.locked && s.shown && !s.paused, JSON.stringify(s));
  await p.keyboard.press('KeyL');
  await sleep(300);
  s = await state();
  check('L once more closes it and the rival fights again', !s.shown && s.calm === false, JSON.stringify(s));
  check('the setting is kept', s.con === set, `${s.con}°`);
  // the Rival fights box: ticked, he is not calmed
  await p.keyboard.press('KeyL'); await sleep(200);
  await p.locator('#aim-lab input[data-fights]').check();
  s = await state();
  check('Rival fights, ticked, lets him fight', s.calm === false);
  await p.keyboard.press('KeyL'); await sleep(200);
  await p.evaluate(() => localStorage.removeItem('small-magic.aim'));
  check('no errors', problems.length === 0, problems.slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
