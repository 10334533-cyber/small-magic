// The book of spells, headless: Tab struck, the point moved over the list, a spell clicked; stills (shots/book-*.png).
//   node tools/book-try.mjs [--url http://127.0.0.1:5550/]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const W = 1600, H = 900;
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => {
  Element.prototype.requestPointerLock = function () { return Promise.resolve(); };
  // (as if the mouse were held for looking: the moves made here are its own)
  Object.defineProperty(document, 'pointerLockElement', { get: () => document.querySelector('#view canvas') ?? document.querySelector('canvas') });
});
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?nopad`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(W / 2, H / 2);
await p.keyboard.down('KeyW'); await p.waitForTimeout(300); await p.keyboard.up('KeyW');
const shot = (n) => p.screenshot({ path: `shots/book-${n}.png` });
await p.keyboard.press('Tab');
await p.waitForTimeout(900);
console.log('shown', await p.evaluate(() => window.lab.book.shown), 'at', await p.evaluate(() => window.lab.book.at));
await shot('open');
// the point of light moved by the mouse, as a pointer-locked mouse moves: one spell at a time
for (let i = 0; i < 6; i++) { await p.mouse.move(W / 2 - 200 + i * 40, H / 2 - 120 + i * 10, { steps: 4 }); await p.waitForTimeout(150); }
console.log('point', JSON.stringify(await p.evaluate(() => window.lab.book.point)), 'at', await p.evaluate(() => window.lab.book.at));
await shot('pointed');
for (const k of ['Minus', 'Digit9', 'Digit6']) { await p.keyboard.press(k); await p.waitForTimeout(500); await shot(`key-${k}`); console.log(k, 'selected', await p.evaluate(() => window.lab.spells.selected), 'study', await p.evaluate(() => window.lab.book.at)); }
await p.mouse.down(); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(500);
console.log('after click: shown', await p.evaluate(() => window.lab.book.shown), 'selected', await p.evaluate(() => window.lab.spells.selected), 'casting', await p.evaluate(() => window.lab.spells.cast?.holding));
await shot('closed');
console.log('errors', errors.slice(0, 8));
await b.close();
