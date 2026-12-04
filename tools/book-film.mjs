// A film of the book of spells and its wheel of keys, for a reel (the game running as it does for whoever plays it,
// its own clock; the pictures taken as the browser draws them and laid out at sixty to the second afterwards:
// shots/<out>/f_NNNNN.jpg, events.txt beside them). The bar; the book struck open; a spell that is on no key
// pointed at and taken; the wheel asking which key; a key given; the book put by, and the spell cast.
//   node tools/book-film.mjs [--url http://127.0.0.1:5550/] [--spell Zenith] [--key Digit3] [--out up-book] [--w 1920 --h 1080]
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), spell = val('spell', 'Fire'), key = val('key', 'Digit3'), W = Number(val('w', '1920')), H = Number(val('h', '1080'));
const out = `shots/${val('out', 'up-book')}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; try { localStorage.removeItem('grimoire.bar'); } catch { /* */ } });
await p.goto(`${url}?nopad&nosound&sandbox=1&mode=dummy&map=meadow`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 240000 });
await p.mouse.click(W / 2, H / 2); await p.waitForTimeout(2500);
await p.evaluate(() => { const L = window.lab; L.teleport(-6, 26, 4, 6); L.walker.pitch = 0.05; });
await p.waitForTimeout(600);

// (the pictures, as they are drawn: each with when)
const cdp = await p.context().newCDPSession(p), got = [], log = [];
let t0 = null;
cdp.on('Page.screencastFrame', (f) => { t0 ??= f.metadata.timestamp; got.push({ t: f.metadata.timestamp - t0, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
const now = () => (got.length ? got[got.length - 1].t : 0), say = (what) => log.push(`${now().toFixed(2)}:${what}`);
const wait = (ms) => p.waitForTimeout(ms);

say('bar'); await wait(1300);
say('open'); await p.keyboard.press('Tab'); await wait(1500);
// (the point of light, gone to the spell's name on the page)
const at = await p.evaluate((spell) => { const e = [...document.querySelectorAll('#book .ent')].find((x) => new RegExp('^\\s*' + spell, 'i').test(x.textContent)); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, spell);
if (at) {
  say('point');
  for (let k = 0; k < 60; k++) {
    const pt = await p.evaluate(() => window.lab.book?.point ?? null); if (!pt) break;
    const dx = at[0] - pt.x, dy = at[1] - pt.y; if (Math.hypot(dx, dy) < 6) break;
    await p.evaluate(([x, y]) => window.lab.book.steer(x, y, null, 0.016), [dx * 0.22, dy * 0.22]); await wait(30);
  }
  await wait(700);
  say('take'); await p.mouse.down(); await wait(80); await p.mouse.up(); await wait(1700);
  say('key'); await p.keyboard.press(key); await wait(1500);
} else say('no such spell on the page');
say('shut'); await p.evaluate(() => { if (window.lab.book?.shown) window.lab.book.drop(); }); await wait(900);
say('cast'); await p.evaluate(() => window.lab.spells.press()); await wait(1600); await p.evaluate(() => window.lab.spells.release()); await wait(1800);
say('end');
await cdp.send('Page.stopScreencast');

// (laid out at sixty to the second: each instant has the last picture drawn by then)
const total = now(); let n = 0, j = 0;
for (let k = 0; k / 60 <= total; k++) { while (j + 1 < got.length && got[j + 1].t <= k / 60) j++; writeFileSync(`${out}/f_${String(n++).padStart(5, '0')}.jpg`, Buffer.from(got[j].data, 'base64')); }
writeFileSync(`${out}/events.txt`, log.join('\n') + '\n');
console.log(`${out}: ${n} pictures from ${got.length} drawn in ${total.toFixed(1)} s (${(got.length / total).toFixed(0)} a second)${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
console.log(log.join('  '));
await b.close();
