// What the game writes that the Chinese does not know yet (src/zh.js), or the Spanish (src/es.js, --lang es): the game
// gone through with that tongue chosen,
// screen after screen (the way in and each of its pages; the sandbox, every spell in hand, the book of spells and its
// wheel, the game's menu and each of its pages, the training board; the rival; each of the four called), and every
// piece of writing that had letters in it and was left in English, listed (shots/texts-missed.json, and here).
//   node tools/texts.mjs [--url http://127.0.0.1:5553/] [--lang zh|es] [--only way|sandbox|rival|mahoraga|lize|king|briar] [--shots]
// Runs a built copy as served (npx vite build --outDir shots/dist-menu, node tools/serve.mjs shots/dist-menu 5553).
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5553/'), only = val('only', ''), shots = args.includes('--shots'), tongue = val('lang', 'zh');
mkdirSync(`shots/${tongue}`, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const missed = new Map(), errors = [];
const open = async (query) => {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  p.on('pageerror', (e) => errors.push(`${query}: ${e.message.slice(0, 200)}`));
  await p.addInitScript((tongue) => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; try { localStorage.setItem('grimoire.lang', tongue); localStorage.removeItem('grimoire.bar'); } catch { /* */ } }, tongue);
  await p.goto(url + query);
  return p;
};
let shot = 0;
const take = async (p, where) => {
  for (const s of await p.evaluate(() => [...window.__i18n.missed])) if (!missed.has(s)) missed.set(s, where);
  if (shots) await p.screenshot({ path: `shots/${tongue}/${String(shot++).padStart(2, '0')}-${where.replace(/[^a-z0-9]+/gi, '-')}.jpg`, type: 'jpeg', quality: 80 });
};
/** Every choice of a menu's page, chosen in turn (and the page it leads to gone through the same way, so deep). */
const walk = async (p, root, where, deep = 2, seen = new Set()) => {
  await p.waitForTimeout(350); await take(p, where);
  const lines = await p.evaluate((root) => [...document.querySelectorAll(`${root} .list button`)].map((x) => ({ i: x.dataset.i, d: x.dataset.do ?? '', off: x.disabled, t: x.textContent.trim().slice(0, 40) })), root);
  for (const l of lines) {
    if (l.off || l.d === 'back' || /go|resume|leave|title|quit|copylink|again|stay|quick|friend|practise/i.test(l.d) || seen.has(where + l.d + l.i)) continue;
    seen.add(where + l.d + l.i);
    const before = await p.evaluate((root) => document.querySelector(`${root} .page`)?.textContent ?? '', root);
    await p.evaluate(([root, i]) => document.querySelector(`${root} .list button[data-i="${i}"]`)?.click(), [root, l.i]);
    await p.waitForTimeout(300);
    const after = await p.evaluate((root) => document.querySelector(`${root} .page`)?.textContent ?? '', root);
    if (after !== before && deep > 0) { await walk(p, root, `${where} > ${l.t}`, deep - 1, seen); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
    else { for (let k = 0; k < 4; k++) { await take(p, `${where} > ${l.t}`); await p.evaluate(([root, i]) => document.querySelector(`${root} .list button[data-i="${i}"]`)?.click(), [root, l.i]); await p.waitForTimeout(120); } }
  }
};

if (!only || only === 'way') {
  const p = await open(''); await p.waitForSelector('#launch .list button', { timeout: 60000 });
  await walk(p, '#launch', 'the way in'); await p.close();
}
const game = async (query, where, more) => {
  const p = await open(`?nopad&nosound&${query}`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 400000 });
  await take(p, `${where}: loading`);
  await p.mouse.click(800, 450); await p.waitForTimeout(2500); await take(p, where);
  // (every spell in hand: its name and how it is cast; and all that is written of it in the book)
  await p.evaluate(async () => {
    const L = window.lab, say = window.__i18n.say;
    for (let i = 0; i < L.SPELLS.length; i++) { L.spells.select(i); await new Promise((r) => setTimeout(r, 120)); for (const k in L.SPELLS[i]) if (typeof L.SPELLS[i][k] === 'string' && k !== 'key' && k !== 'colour') say(L.SPELLS[i][k]); }
    L.spells.select(0);
  });
  await take(p, `${where}: spells`);
  await more?.(p);
  // (the book, and its wheel)
  await p.keyboard.press('Tab'); await p.waitForTimeout(900); await take(p, `${where}: the book`);
  const ents = await p.evaluate(() => document.querySelectorAll('#book .ent').length);
  for (let e = 0; e < ents; e++) {
    for (let k = 0; k < 30; k++) {
      const far = await p.evaluate((e) => { const el = document.querySelectorAll('#book .ent')[e], pt = window.lab.book?.point; if (!el || !pt) return 0; const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - pt.x, dy = r.top + r.height / 2 - pt.y; window.lab.book.steer(dx * 0.6, dy * 0.6, null, 0.016); return Math.hypot(dx, dy); }, e);
      if (far < 6) break; await p.waitForTimeout(25);
    }
    await p.waitForTimeout(160); await take(p, `${where}: the book, a spell`);
    if (e === ents - 1) { await p.mouse.down(); await p.waitForTimeout(80); await p.mouse.up(); await p.waitForTimeout(700); await take(p, `${where}: the wheel`); await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  }
  await p.evaluate(() => { if (window.lab.book?.shown) window.lab.book.drop(); }); await p.waitForTimeout(400);
  // (the game's menu)
  await p.keyboard.press('KeyP'); await p.waitForTimeout(700);
  const root = await p.evaluate(() => [...document.querySelectorAll('.list')].map((l) => l.closest('[id]')?.id).find((id) => id && id !== 'launch') ?? null);
  if (root) await walk(p, `#${root}`, `${where}: the menu`);
  await p.keyboard.press('KeyP'); await p.waitForTimeout(300);
  await p.keyboard.press('KeyT'); await p.waitForTimeout(500); await take(p, `${where}: training`); await p.keyboard.press('KeyT');
  await p.close();
};
if (!only || only === 'sandbox') await game('sandbox=1&mode=dummy&map=meadow', 'sandbox');
if (!only || only === 'rival') await game('sandbox=1&mode=rival&map=meadow', 'rival', async (p) => { await p.evaluate(() => { const L = window.lab; L.life.hurt?.('rival', 100, 'film', 0); L.life.hurt?.('you', 100, 'film', 0); }); await p.waitForTimeout(1500); await take(p, 'rival: down'); });
for (const boss of ['mahoraga', 'lize', 'king', 'briar']) {
  if (only && only !== boss) continue;
  await game(`sandbox=1&mode=boss&boss=${boss}&map=meadow`, boss, async (p) => {
    // (called: the words said as he comes, his name and his life; and, brought down, what is said of that)
    for (let k = 0; k < 28; k++) { await p.waitForTimeout(700); await take(p, `${boss}: called`); }
    await p.evaluate((boss) => { const L = window.lab, B = boss === 'mahoraga' ? L.mahoraga : L[boss]; try { if (boss === 'mahoraga') { for (const k of ['fire', 'cold', 'slash', 'shrine']) L.mahoraga.entity.adaptation.teach(k, 3); } for (let i = 0; i < 80; i++) B.harm?.('blast', 2000, null); } catch { /* */ } }, boss);
    for (let k = 0; k < 14; k++) { await p.waitForTimeout(700); await take(p, `${boss}: brought down`); }
  });
}
const list = [...missed].sort((a, c) => a[1].localeCompare(c[1]) || a[0].localeCompare(c[0]));
writeFileSync('shots/texts-missed.json', JSON.stringify(Object.fromEntries(list), null, 1));
console.log(`${list.length} pieces of writing left in English:`);
for (const [s, where] of list) console.log(`  [${where}] ${s.slice(0, 200)}`);
console.log(errors.length ? `ERRORS: ${[...new Set(errors)].slice(0, 5).join(' ; ')}` : 'no errors');
await b.close();
