// The menus on a phone held on its side (emulated: a touch screen, no mouse): each page of the way in, taken as a still,
// its lines measured (how high, and whether any is cut off), and its way back tried.
//   node tools/touch-menus.mjs [url] [out folder in shots/] [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:5612/', out = `shots/${process.argv[3] ?? 'touch-menus'}`, [W, H] = (process.argv[4] ?? '844x390').split('x').map(Number);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage(); const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
const shot = (n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 86 });
const seen = (root = '#launch') => p.evaluate((root) => {
  const R = document.querySelector(root), body = R.querySelector('.body'), bs = [...R.querySelectorAll('.list button')].filter((e) => getComputedStyle(e).display !== 'none');
  const hs = bs.map((e) => Math.round(e.getBoundingClientRect().height)), up = R.querySelector('.up'), ur = up.getBoundingClientRect();
  return { page: R.querySelector('.page').textContent, lines: bs.length, least: Math.min(...hs), scrolls: body.scrollHeight > body.clientHeight + 1, cut: bs.filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < 0; }).length,
    up: getComputedStyle(up).display !== 'none' ? `${Math.round(ur.width)}x${Math.round(ur.height)}` : 'none', backLine: bs.some((e) => e.dataset.do === 'back') };
}, root);
const tapText = async (text, root = '#launch') => { await p.locator(`${root} button`, { hasText: text }).first().tap(); await p.waitForTimeout(450); };
const up = async (root = '#launch') => { await p.locator(`${root} .up`).tap(); await p.waitForTimeout(450); };
await p.goto(url); await p.waitForSelector('#launch button', { timeout: 30000 }); await p.waitForTimeout(900);
console.log('main', JSON.stringify(await seen())); await shot('1-main');
for (const [name, text] of [['settings', 'Settings'], ['lag', 'How to fix lag'], ['credits', 'Credits'], ['follow', 'Follow the development'], ['boss', 'Fight a boss']]) {
  await tapText(text); console.log(name, JSON.stringify(await seen())); await shot(`2-${name}`);
  if (name === 'boss') { await tapText('Mahoraga'); console.log('where', JSON.stringify(await seen())); await shot('3-where'); await up(); console.log('  back from where:', (await seen()).page); }
  await up(); console.log(`  back from ${name}:`, JSON.stringify((await seen()).page));
}
// and the game's own menu: into the sandbox, begun by a finger, stopped by the pause's button
for (const text of ['Sandbox', 'The meadow']) await tapText(text);
for (let i = 0; i < 240; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.lab?.ready === true).catch(() => false)) break; }
await p.waitForTimeout(1200); await shot('4-begin'); await p.touchscreen.tap(W / 2, H / 2); await p.waitForTimeout(1800);
await p.locator('#touch .b.pause').tap(); await p.waitForTimeout(800);
console.log('pause', JSON.stringify(await seen('#lobby')), '| lines:', await p.evaluate(() => [...document.querySelectorAll('#lobby .list button')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.textContent.trim().slice(0, 28)).join(' | '))); await shot('5-pause');
await tapText('Settings', '#lobby'); console.log('settings (in game)', JSON.stringify(await seen('#lobby'))); await shot('6-settings-in-game');
// (its page scrolled by a finger, if it is longer than the screen)
const sc = await p.evaluate(() => { const b = document.querySelector('#lobby .body'); return [b.scrollHeight, b.clientHeight]; });
if (sc[0] > sc[1] + 1) { const cdp = await ctx.newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: W * 0.5, y: H * 0.8, id: 1 }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: W * 0.5, y: H * 0.8 - i * 20, id: 1 }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(400); console.log('  scrolled by a finger:', await p.evaluate(() => Math.round(document.querySelector('#lobby .body').scrollTop)), 'of', sc[0] - sc[1]); await shot('7-settings-scrolled'); }
await up('#lobby'); console.log('  back from settings:', JSON.stringify((await seen('#lobby')).page));
const res = p.locator('#lobby button', { hasText: /carry on|Carry on|Resume|resume/ }).first(); await res.tap(); await p.waitForTimeout(700);
console.log('carried on: menu up', await p.evaluate(() => document.body.classList.contains('menued')), '| buttons shown', await p.evaluate(() => getComputedStyle(document.getElementById('touch')).display));
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors');
await b.close();
