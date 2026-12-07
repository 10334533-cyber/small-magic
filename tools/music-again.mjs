// A boss's music through a fall and the fight begun again, as a player has it (Carmilla on the meadow, standing still:
// she fells them): when it begins (with her coming), when it goes, and that begun again it is from its beginning.
//   node tools/music-again.mjs [url]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://127.0.0.1:5612/';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push((e.stack || e.message).slice(0, 300)));
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
const st = () => p.evaluate(() => { const L = window.lab, M = L.bossMusic?.state ?? {}; return { ph: L.carmilla?.phase, key: M.key, want: M.want, gain: +(M.gain ?? 0).toFixed(2), at: +(M.at ?? 0).toFixed(1), menu: document.body.classList.contains('menued'), page: document.querySelector('#lobby .page')?.textContent, lines: [...document.querySelectorAll('#lobby .list button')].map((e) => e.textContent.trim().slice(0, 22)).join(' | ') }; });
await p.goto(url); await p.waitForSelector('#launch button', { timeout: 30000 }); await p.waitForTimeout(600);
for (const text of ['Fight a boss', 'Carmilla', 'The meadow']) { await p.locator('#launch button', { hasText: text }).first().click(); await p.waitForTimeout(300); }
for (let i = 0; i < 300; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.lab?.ready === true).catch(() => false)) break; }
await p.waitForTimeout(1200); await p.mouse.click(640, 400);
const t0 = Date.now(), T = () => ((Date.now() - t0) / 1000).toFixed(1);
let was = '', clicked = 0, lastAt = -1;
for (let i = 0; i < 360; i++) {
  await p.waitForTimeout(250); const s = await st(); const sig = `${s.ph}|${s.want}|${s.menu}`;
  if (sig !== was) { console.log(`${T()} s: phase ${s.ph} | music want ${s.want} playing ${s.key} gain ${s.gain} at ${s.at} | menu ${s.menu}${s.menu ? ' [' + s.page + ': ' + s.lines + ']' : ''}`); was = sig; }
  if (s.menu && /again/.test(s.lines) && clicked < 2 && Date.now() - lastAt > 3000) { await p.waitForTimeout(1500); const s2 = await st(); console.log(`${T()} s: before "again": music playing ${s2.key} at ${s2.at} gain ${s2.gain}`); await p.locator('#lobby .list button', { hasText: /again/ }).first().click(); clicked++; lastAt = Date.now(); console.log(`${T()} s: clicked "again" (${clicked})`); }
  if (clicked && s.want && s.gain > 0.5) { console.log(`${T()} s: after again: music ${s.key} at ${s.at} s, gain ${s.gain}`, s.at < 6 ? 'FROM ITS BEGINNING' : 'NOT FROM ITS BEGINNING'); if (clicked >= 1) break; }
}
console.log(errors.length ? 'ERRORS ' + errors.join(' | ') : 'no errors');
await b.close();
