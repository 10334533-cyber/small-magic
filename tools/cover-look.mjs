// The cover before the world is gone into (the sandbox): what it asks, in each place; and that choosing the other
// place goes there. Stills in shots/cover-*.png. Runs dist/ as served (npm run serve).
//   node tools/cover-look.mjs [--url http://127.0.0.1:5550/]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2), url = args.includes('--url') ? args[args.indexOf('--url') + 1] : 'http://127.0.0.1:5550/';
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
const ready = () => p.waitForFunction(() => document.querySelector('#places button'), null, { timeout: 400000 });
const where = () => p.evaluate(() => ({ map: localStorage.getItem('small-magic.map'), buttons: [...document.querySelectorAll('#places button')].map((x) => `${x.textContent}${x.style.cursor === 'default' ? ' (here)' : ''}`), modes: [...document.querySelectorAll('#modes button')].map((x) => x.textContent) }));
await p.goto(`${url}?nosound`);
await ready(); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/cover-meadow.png' }); console.log('first', JSON.stringify(await where()));
await Promise.all([p.waitForNavigation({ timeout: 60000 }), p.click('#places button[data-place="shibuya"]')]);
await ready(); await p.waitForTimeout(600); await p.screenshot({ path: 'shots/cover-shibuya.png' }); console.log('after choosing Shibuya', JSON.stringify(await where()));
// (and in: a click on how to play begins it, there)
await p.click('#modes button[data-m="dummy"]').catch(() => p.mouse.click(800, 450)); await p.waitForTimeout(2500); await p.screenshot({ path: 'shots/cover-in.png' });
console.log('errors', errors.slice(0, 5));
await b.close();
