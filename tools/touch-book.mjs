// On a phone's screen (emulated): the jump held is flight; the book's button held opens the book of spells, where a
// spell touched is taken, one that is not carried asks which key and is tied to the key touched, the arrows turn its
// leaves and the cross shuts it.
//   node tools/touch-book.mjs [url] [out folder in shots/]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const url = process.argv[2] ?? 'http://127.0.0.1:5612/', out = `shots/${process.argv[3] ?? 'touch-book'}`, W = 844, H = 390;
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
const errors = []; p.on('pageerror', (e) => errors.push((e.stack || e.message).slice(0, 400)));
const shot = (n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 86 });
const press = (x, y) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
const lift = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
const tapAt = async (x, y, ms = 90) => { await press(x, y); await p.waitForTimeout(ms); await lift(); await p.waitForTimeout(350); };
const mid = async (sel) => { const r = await p.locator(sel).first().boundingBox(); if (!r) throw new Error('not on the page: ' + sel); return [r.x + r.width / 2, r.y + r.height / 2]; };
const st = () => p.evaluate(() => { const L = window.lab, B = L.book; return { shown: B.shown, asking: B.asking, leaf: B.leaf, hand: L.spells.selected, bar: [...L.spells.bar].join(','), y: +L.walker.feet.y.toFixed(2), tip: document.querySelector('#book .tip')?.textContent ?? '', pad: getComputedStyle(document.getElementById('touchbook')).display, leafSays: document.querySelector('#touch .b.book .pg')?.textContent }; });
const openBook = async () => { const [x, y] = await mid('#touch .b.book'); await press(x, y); await p.waitForTimeout(650); await lift(); await p.waitForTimeout(900); };
await p.goto(url); await p.waitForSelector('#launch button', { timeout: 30000 }); await p.waitForTimeout(600);
for (const text of ['Sandbox', 'The meadow']) { await p.locator('#launch button', { hasText: text }).first().tap(); await p.waitForTimeout(350); }
for (let i = 0; i < 240; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => window.lab?.ready === true).catch(() => false)) break; }
await p.waitForTimeout(1000); await tapAt(W / 2, H / 2); await p.waitForTimeout(1500);

// flight: the jump tapped, then held
const [jx, jy] = await mid('#touch .b.jump');
let a = await st(); await tapAt(jx, jy, 80); let top = a.y; for (let i = 0; i < 12; i++) { await p.waitForTimeout(80); top = Math.max(top, (await st()).y); } console.log('jump tapped: up', (top - a.y).toFixed(2), 'm at the most');
await p.waitForTimeout(1500); a = await st(); await press(jx, jy); top = a.y; for (let i = 0; i < 25; i++) { await p.waitForTimeout(80); top = Math.max(top, (await st()).y); if (i === 14) await shot('1-flight'); } await lift();
console.log('jump held 2 s: up', (top - a.y).toFixed(2), 'm at the most'); await p.waitForTimeout(2500);

// the book of spells: its button tapped turns to the next three; held, it opens
await tapAt(...(await mid('#touch .b.book'))); console.log('book tapped: says', (await st()).leafSays, '| book up', (await st()).shown);
await openBook(); let s = await st(); console.log('book held: up', s.shown, '| its pad', s.pad, '| tip:', s.tip); await shot('2-book');
const free = await p.evaluate(() => { const bar = window.lab.spells.bar; const e = [...document.querySelectorAll('#book .ent')].find((e) => { const i = Number(e.querySelector('.spell')?.dataset.i); return !bar.includes(i) && e.getBoundingClientRect().width > 0; }); const r = e.querySelector('.spell').getBoundingClientRect(); return { i: Number(e.querySelector('.spell').dataset.i), x: r.x + r.width / 2, y: r.y + r.height / 2, name: e.textContent.trim() }; });
await tapAt(free.x, free.y); s = await st(); console.log(`a spell not carried touched (${free.name}, ${free.i}): asking for a key`, s.asking, '| tip:', s.tip); await shot('3-which-key');
const stone = await p.evaluate(() => { const r = [...document.querySelectorAll('#book .wheel .stone')][2].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, Math.round(r.width)]; });
const before = s.bar; await tapAt(stone[0], stone[1]); await p.waitForTimeout(600); s = await st(); console.log('third key of the wheel touched (', stone[2], 'points wide): bar', before, '>', s.bar, '| in hand', s.hand, '| book up', s.shown); await shot('4-tied');
if (s.shown) { await tapAt(...(await mid('#touchbook .x'))); await p.waitForTimeout(500); }
console.log('the buttons after: the book says', (await st()).leafSays, '| third button wears', await p.evaluate(() => [...document.querySelectorAll('#touch .b.s')][2]?.dataset.i));
// a carried one touched is taken, and the book shut
await openBook(); const carried = await p.evaluate(() => { const want = window.lab.spells.bar[4]; const e = [...document.querySelectorAll('#book .ent .spell')].find((m) => Number(m.dataset.i) === want); const r = e.getBoundingClientRect(); return { i: want, x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
await tapAt(carried.x, carried.y); await p.waitForTimeout(600); s = await st(); console.log(`a carried spell touched (${carried.i}): in hand`, s.hand, '| book up', s.shown, '| the book says', s.leafSays);
// the arrows and the cross; a touch on nothing takes nothing
await openBook(); await tapAt(...(await mid('#touchbook .nx'))); const l1 = (await st()).leaf; await shot('5-leaf-two'); await tapAt(...(await mid('#touchbook .pv'))); const l0 = (await st()).leaf; console.log('leaf on, then back:', l1, l0);
// a finger drawn across the book turns its leaf; and the list's own small arrow, touched
const swipe = async (x0, x1, y) => { await press(x0, y); for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 6, y, id: 1 }] }); await p.waitForTimeout(16); } await lift(); await p.waitForTimeout(450); };
await swipe(W * 0.62, W * 0.38, H * 0.5); const sw1 = (await st()).leaf; await swipe(W * 0.38, W * 0.62, H * 0.5); const sw0 = (await st()).leaf; console.log('drawn across to the left, then to the right: leaf', sw1, sw0, '| book up', (await st()).shown);
const lw = await p.evaluate(() => { const e = document.querySelector('#book .leafward'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, Math.round(r.width), Math.round(r.height)]; });
if (lw) { await tapAt(lw[0], lw[1]); console.log('the arrow of the list itself touched (', lw[2], 'by', lw[3], 'points): leaf', (await st()).leaf); await tapAt(...(await mid('#touchbook .pv'))); }
const sides = await p.evaluate(() => ['.pv', '.nx', '.x'].map((k) => { const r = document.querySelector('#touchbook ' + k).getBoundingClientRect(); return `${k} ${Math.round(r.left)}..${Math.round(r.right)} of ${innerWidth}`; }).join(' | ')); console.log('the arrows and the cross stand at:', sides);
const h0 = (await st()).hand; await tapAt(W * 0.3, H * 0.03); s = await st(); console.log('touched off everything: book up', s.shown, '| in hand', s.hand, '(was', h0, ')');
await tapAt(...(await mid('#touchbook .x'))); await p.waitForTimeout(600); s = await st(); console.log('the cross: book up', s.shown, '| in hand', s.hand, '| buttons', await p.evaluate(() => getComputedStyle(document.getElementById('touch')).display));
console.log(errors.length ? 'ERRORS\n  ' + errors.join('\n  ') : 'no errors');
await b.close();
