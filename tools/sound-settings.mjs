// The three measures of loudness and a boss's music, as a player has them (the way in, a click, sound on):
// when her music begins (with her coming), that a pause does not stop it, and that the sliders of Settings set what
// is heard and are kept.
//   node tools/sound-settings.mjs [url]     (stills into shots/sound/)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:5612/';
mkdirSync('shots/sound', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = []; p.on('pageerror', (e) => errors.push((e.stack || e.message).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text().slice(0, 200)); });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
const st = () => p.evaluate(() => { const L = window.lab, M = L.bossMusic?.state ?? {}; return { ph: L.carmilla?.phase, key: M.key, want: M.want, gain: +(M.gain ?? 0).toFixed(2), vol: +(M.volume ?? 0).toFixed(3), at: +(M.at ?? 0).toFixed(1), stopped: M.paused, sfx: +(L.sound?.volume ?? -1).toFixed(2), quiet: L.sound?.quiet, menu: document.body.classList.contains('menued') }; });
const kept = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('small-magic.settings') ?? '{}'); return { sound: s.sound, vol: s.vol, sfx: s.sfx, mus: s.mus }; });
await p.goto(url); await p.waitForSelector('#launch button', { timeout: 30000 }); await p.waitForTimeout(600);
// the way in's own Settings: the three bars are there
await p.locator('#launch button', { hasText: 'Settings' }).first().click(); await p.waitForTimeout(400);
console.log('way in, Settings:', await p.evaluate(() => [...document.querySelectorAll('#launch .list button')].map((e) => e.textContent.trim() + (e.querySelector('.slide') ? ' [bar]' : '')).join(' | '))); await p.screenshot({ path: 'shots/sound/1-way-in-settings.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(300);
for (const text of ['Fight a boss', 'Carmilla', 'The meadow']) { await p.locator('#launch button', { hasText: text }).first().click(); await p.waitForTimeout(300); }
for (let i = 0; i < 300; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.lab?.ready === true).catch(() => false)) break; }
await p.waitForTimeout(1200); await p.mouse.click(640, 400);
// when does her music begin?
let was = '', firstKey = null; const t0 = Date.now();
for (let i = 0; i < 160; i++) { await p.waitForTimeout(250); const s = await st(); if (s.ph !== was) { console.log(`  ${((Date.now() - t0) / 1000).toFixed(1)} s: phase ${s.ph} | music asked ${s.want} playing ${s.key} gain ${s.gain}`); was = s.ph; } if (s.want && firstKey === null) { firstKey = s.ph; console.log(`  music first asked for in phase: ${s.ph}`); } if (s.ph === 'fight' && s.at > 2) break; }
let s = await st(); console.log('in her fight:', JSON.stringify(s));
// a pause does not stop it
await p.keyboard.press('KeyP'); await p.waitForTimeout(1600); const a = await st(); await p.waitForTimeout(1200); const c = await st();
console.log('paused:', JSON.stringify({ menu: c.menu, stopped: c.stopped, at: [a.at, c.at], vol: c.vol }), c.at > a.at && !c.stopped ? 'PLAYS ON' : 'STOPPED');
// Settings in the game: the bars by the mouse, by keys, kept
await p.locator('#lobby button', { hasText: 'Settings' }).first().click(); await p.waitForTimeout(400); await p.screenshot({ path: 'shots/sound/2-settings.png' });
console.log('kept at first:', JSON.stringify(await kept()), '| lines:', await p.evaluate(() => [...document.querySelectorAll('#lobby .list button')].slice(0, 4).map((e) => e.textContent.trim()).join(' | ')));
const bar = async (what) => { const r = await p.locator(`#lobby button[data-do="${what}"] .slide`).boundingBox(); return r; };
{ const r = await bar('mus'); await p.mouse.click(r.x + r.width * 0.3, r.y + r.height / 2); await p.waitForTimeout(300); } s = await st(); console.log('music bar clicked at 30%:', JSON.stringify(await kept()), '| her music now at', s.vol);
{ const r = await bar('sfx'); await p.mouse.move(r.x + r.width * 0.2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.5, r.y + r.height / 2, { steps: 5 }); await p.mouse.move(r.x + r.width * 0.9, r.y + r.height / 2, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300); } s = await st(); console.log('effects bar dragged to 90%:', JSON.stringify(await kept()), '| the sound module at', s.sfx);
{ const r = await bar('vol'); await p.mouse.move(r.x - 60, r.y + r.height / 2); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); } s = await st(); console.log('volume, left arrow twice:', JSON.stringify(await kept()), '| sound', s.sfx, 'music', s.vol, 'quiet', s.quiet);
await p.screenshot({ path: 'shots/sound/3-settings-set.png' });
for (let i = 0; i < 12; i++) await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); s = await st(); console.log('volume down to none:', JSON.stringify(await kept()), '| quiet', s.quiet, '| lines:', await p.evaluate(() => [...document.querySelectorAll('#lobby .list button')].slice(0, 3).map((e) => e.textContent.trim() + (e.disabled ? ' (off)' : '')).join(' | ')));
for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight'); { const r = await bar('mus'); await p.mouse.click(r.x + r.width * 0.8, r.y + r.height / 2); const r2 = await bar('sfx'); await p.mouse.click(r2.x + r2.width * 0.7, r2.y + r2.height / 2); } await p.waitForTimeout(300); console.log('put back:', JSON.stringify(await kept()));
await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('KeyP'); await p.waitForTimeout(500);
// (the fight begun again: tools/music-again.mjs)
console.log(errors.length ? 'ERRORS\n  ' + [...new Set(errors)].join('\n  ') : 'no errors');
await b.close();
