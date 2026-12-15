// A win over Hyperion as a player has it: R pressed as he falls does not take the fight away, his time shows a few
// seconds after, a first win at the level is a badge, and R then has the fight again. Against
// `pch dev <game> dist --port 5894`, as a signed-in sandbox player who has not beaten him at the level yet (?test=N; a fresh one, or
// reset the sandbox). Headless and muted; writes shots/boss-win/*.png.
//   node tools/boss-win-check.mjs [http://localhost:5894/] --player N [--level easy]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/boss-win');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5894/';
const player = arg('--player', String(Date.now() % 90 + 10)), level = arg('--level', 'easy');
const badge = { easy: 'Sunchaser', normal: 'Sunfeller', hard: 'Sunbreaker' }[level];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=${player}&sandbox&boss&level=${level}&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.bossHud && window.lab.standings, null, { timeout: 120000 });
  await sleep(1500);
  await p.evaluate(() => { const L = window.lab; L.begin(); L.bossHud.meet(); });
  await sleep(6000);
  const state = () => p.evaluate(() => ({ wonIn: window.lab.wonIn, boss: window.lab.bossHud.boss, took: document.querySelector('#duel .took.on')?.innerText.replace(/\s+/g, ' ') ?? '', again: document.querySelector('#duel .again.on')?.innerText.replace(/\s+/g, ' ') ?? '', badge: document.querySelector('#badge-won')?.innerText.replace(/\s+/g, ' ') ?? '' }));
  await p.evaluate(() => { const L = window.lab; L.bossHud.hit(1e6, 'constellation', new L.THREE.Vector3()); });
  await sleep(700);
  await p.keyboard.press('KeyR');
  await sleep(1500);
  let s = await state();
  check('R as he falls leaves the win', s.wonIn > 0 && s.boss <= 0, JSON.stringify(s));
  let tookAt = -1, badgeSeen = '', askAt = -1;
  for (let t = 2.2; t < 18; t += 0.5) {
    await sleep(500); s = await state();
    if (s.took && tookAt < 0) { tookAt = t; await p.screenshot({ path: resolve(out, '1-time.png') }); }
    if (s.badge && !badgeSeen) {
      badgeSeen = s.badge; await sleep(1000); await p.screenshot({ path: resolve(out, '2-badge.png') });
      // (a click skips it, and casts nothing)
      const cast = await p.evaluate(() => window.lab.spells?.casts ?? null);
      await p.mouse.click(640, 360); await sleep(400);
      const after = await p.evaluate(() => ({ up: Boolean(document.querySelector('#badge-won')), cast: window.lab.spells?.casts ?? null }));
      check('a click skips the badge', !after.up, JSON.stringify(after));
      t += 1.4;
    }
    if (s.again && askAt < 0) askAt = t;
    if (tookAt > 0 && askAt > 0 && badgeSeen) break;
  }
  check('his time shows within 6 s of his fall', tookAt > 0 && tookAt <= 6, `at ${tookAt} s: ${s.took}`);
  check(`a first win on ${level} is ${badge}`, badgeSeen.toLowerCase().includes(badge.toLowerCase()), badgeSeen || 'no badge shown');
  check('Fight again is offered', askAt > 0, `at ${askAt} s`);
  await p.screenshot({ path: resolve(out, '3-after.png') });
  await p.keyboard.press('KeyR');
  await sleep(2500);
  s = await state();
  check('then R has the fight again', s.wonIn < 0 && s.boss > 0, JSON.stringify(s));
  check('no errors', problems.length === 0, problems.join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
