// The Cleave and the Constellation taken up and cast as a player does it, with the real keys and mouse (duel.js,
// `take` and `aimYou`): 1 or 2, then a slash held and let go (quick, or slow), or a click, the mouse moved, and a
// click. A quick slash once read as a click and waited for a second one, so nothing came of it. In Practise, the
// rival asleep. Against `pch dev <game> dist --port N`. Headless and muted.
//   node tools/duel-hand-check.mjs [http://localhost:5897/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  await p.evaluate(() => {
    window.lab.duel.mind.asleep = true;
    addEventListener('mousedown', () => { window.downAt = performance.now(); }, true);
    addEventListener('mouseup', () => { window.heldFor = performance.now() - window.downAt; }, true);
  });
  // (the first click takes the mouse, as on a page)
  await p.mouse.click(640, 360); await sleep(500);
  const ready = () => p.evaluate(() => { const D = window.lab.duel; D.you.hp = D.foe.hp = 200; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; });
  const cast = (k) => p.evaluate((k) => window.lab.duel.you.wait[k] > 0, k);
  const drag = async (ms, wave) => { for (let i = 1; i <= 6; i++) { await p.mouse.move(640 + i * 30, 360 + (wave ? (i % 2) * 50 : i * 8)); if (ms) await sleep(ms / 6); } };
  for (const [key, k, name, wave] of [['Digit1', 'cleave', 'Cleave', false], ['Digit2', 'con', 'Constellation', true]]) {
    for (const ms of [60, 150, 500]) {
      await ready(); await p.keyboard.press(key); await sleep(150);
      await p.mouse.down(); await drag(ms, wave); await p.mouse.up(); await sleep(1200);
      const held = await p.evaluate(() => Math.round(window.heldFor));
      check(`a ${name} slashed in ${held} ms is cast`, await cast(k));
      await p.mouse.move(640, 360); await sleep(300);
      if (!(await cast(k))) { await p.mouse.click(640, 360); await sleep(800); }
    }
    // (a click to begin, the mouse moved, a click to cast)
    await ready(); await p.keyboard.press(key); await sleep(150);
    await p.mouse.click(640, 360); await sleep(150); await drag(300, wave); await sleep(100);
    check(`a ${name} begun with a click is still drawn after it`, await p.evaluate((k) => window.lab.duel.you.casting === k, k));
    await p.mouse.click(820, 400); await sleep(1200);
    check(`and a second click casts it`, await cast(k));
    await p.mouse.move(640, 360); await sleep(300);
    // (one put away with too little drawn, the button held and the mouse still: the next is cast all the same. A Cleave
    // put away once left the brush waiting on its button, and none was ever drawn again)
    await ready(); if (await p.evaluate((k) => window.lab.duel.hand !== k, k)) await p.keyboard.press(key); await sleep(150);
    await p.mouse.down(); await sleep(400); await p.mouse.up(); await sleep(600);
    await ready(); if (await p.evaluate((k) => window.lab.duel.hand !== k, k)) await p.keyboard.press(key); await sleep(150);
    await p.mouse.down(); await drag(300, wave); await p.mouse.up(); await sleep(1200);
    check(`a ${name} after one drawn too little is cast`, await cast(k));
    await p.mouse.move(640, 360); await sleep(300);
  }
  // (a Cleave drawn in the air: he hangs while it is drawn, and what was aimed at is cut, not something lower; let go, he falls)
  await ready(); if (await p.evaluate(() => window.lab.duel.hand !== 'cleave')) await p.keyboard.press('Digit1');
  await p.keyboard.down('Space'); await sleep(260); await p.keyboard.up('Space');
  const y0 = await p.evaluate(() => window.lab.walker.feet.y - window.lab.world.ground(window.lab.walker.feet.x, window.lab.walker.feet.z));
  await p.mouse.down(); const y1 = await p.evaluate(() => window.lab.walker.feet.y);
  await drag(600, false); const y2 = await p.evaluate(() => window.lab.walker.feet.y);
  await p.mouse.up(); await sleep(1200);
  const y3 = await p.evaluate(() => window.lab.walker.feet.y - window.lab.world.ground(window.lab.walker.feet.x, window.lab.walker.feet.z));
  check('a Cleave drawn in the air holds him up while it is drawn', y0 > 0.5 && Math.abs(y2 - y1) < 0.15, `${y0.toFixed(2)} m up, moved ${(y2 - y1).toFixed(2)} m drawing`);
  check('and it is cast, and he comes down after', (await cast('cleave')) && y3 < 0.05, `${y3.toFixed(2)} m up after`);
  await p.mouse.move(640, 360); await sleep(300);
  check('no errors', problems.length === 0, problems.slice(0, 3).join(' | '));
} catch (e) { fails++; console.log('FAIL', e.message); }
await browser.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
