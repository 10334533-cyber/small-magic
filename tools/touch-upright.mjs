// A phone held on its end: a finger set down does not begin the game, they are told to turn it; turned, the next begins it.
//   node tools/touch-upright.mjs [url]     (stills into shots/touch-a/)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:5612/';
mkdirSync('shots/touch-a', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage(); const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
const seen = () => p.evaluate(() => ({ titleGone: document.getElementById('title')?.classList.contains('gone') ?? true, turn: getComputedStyle(document.getElementById('turn')).display, touch: document.body.classList.contains('touch'), menued: document.body.classList.contains('menued'), turnSays: document.querySelector('#turn span')?.textContent }));
await p.goto(url);
await p.waitForSelector('#launch button', { timeout: 30000 }); await p.waitForTimeout(600);
await p.screenshot({ path: 'shots/touch-a/30-upright-way-in.jpg', type: 'jpeg', quality: 85 });
for (const text of ['Sandbox', 'The meadow']) { await p.locator('#launch button', { hasText: text }).first().tap(); await p.waitForTimeout(350); }
for (let i = 0; i < 240; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.lab?.ready === true).catch(() => false)) break; }
await p.waitForTimeout(800); await p.touchscreen.tap(195, 420); await p.waitForTimeout(900);
console.log('upright, one finger set down:', JSON.stringify(await seen()));
await p.screenshot({ path: 'shots/touch-a/31-upright-turn.jpg', type: 'jpeg', quality: 85 });
await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(600);
console.log('turned:', JSON.stringify(await seen()));
await p.touchscreen.tap(420, 195); await p.waitForTimeout(1800);
console.log('turned, a finger set down:', JSON.stringify(await seen()));
await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(900);
console.log('on its end again, in play:', JSON.stringify(await seen()));
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors');
await b.close();
