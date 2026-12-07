// The game played by touch alone, on a phone's screen held on its side (emulated: a touch screen, no mouse), from the
// way in to a fight: what each control does is read from the game's own state, and stills are taken.
//   node tools/touch-try.mjs [--url http://127.0.0.1:5612/] [--out touch-a] [--size 844x390] [--way "Fight a boss|Mahoraga|The meadow"] [--short]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2), val = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const url = val('url', 'http://127.0.0.1:5612/'), out = `shots/${val('out', 'touch-a')}`;
const [W, H] = val('size', '844x390').split('x').map(Number), short = args.includes('--short');
const path = val('way', 'Fight a boss|Mahoraga|The meadow').split('|'), boss = path[0] === 'Fight a boss';
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
const errors = [];
p.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
const say = (...a) => console.log(...a);
const shot = (name) => p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 86 });
// (fingers: every one that is down is said each time, as a screen says them)
const down = new Map();
const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down.entries()].map(([id, [x, y]]) => ({ x, y, id, radiusX: 6, radiusY: 6, force: 1 })) });
const press = async (id, x, y) => { down.set(id, [x, y]); await send('touchStart'); };
const drag = async (id, x, y, steps = 6, ms = 16) => { const [x0, y0] = down.get(id); for (let i = 1; i <= steps; i++) { down.set(id, [x0 + (x - x0) * i / steps, y0 + (y - y0) * i / steps]); await send('touchMove'); await p.waitForTimeout(ms); } };
const lift = async (id) => { down.delete(id); await send(down.size ? 'touchMove' : 'touchEnd'); };
const mid = async (sel) => { const r = await p.locator(sel).first().boundingBox(); if (!r) throw new Error('not on the page: ' + sel); return [r.x + r.width / 2, r.y + r.height / 2]; };
const tapEl = async (sel, id = 9, ms = 70) => { const [x, y] = await mid(sel); await press(id, x, y); await p.waitForTimeout(ms); await lift(id); await p.waitForTimeout(60); };
const state = () => p.evaluate(() => {
  const L = window.lab ?? {}, w = L.walker, f = w?.feet;
  return { at: f ? [+f.x.toFixed(2), +f.y.toFixed(2), +f.z.toFixed(2)] : null, yaw: w ? +w.yaw.toFixed(3) : null, pitch: w ? +w.pitch.toFixed(3) : null, spell: L.spells?.selected ?? null,
    lock: L.lockon?.on ?? null, cls: document.body.className, menu: Boolean(document.querySelector('#lobby:not([hidden]) button')), foe: L.mahoraga?.wild?.phase ?? null, grade: L.grade?.name ?? null,
    domain: L.spells?.domain?.phase ?? null, choosing: document.getElementById('touch')?.classList.contains('choosing') ?? null };
});
const spellKey = (i) => p.evaluate((i) => window.lab.SPELLS[i]?.key, i);
// (the book turned until the n-th spell's button is among the three shown)
const leafNow = () => p.evaluate(() => document.querySelector('#touch .b.book .pg')?.textContent ?? '');
const showSpell = async (n) => { for (let k = 0; k < 6; k++) { if (await p.evaluate((n) => !document.querySelectorAll('#touch .b.s')[n].classList.contains('away'), n)) return; await tapEl('#touch .b.book'); await p.waitForTimeout(150); } };

await p.goto(url);
await p.waitForSelector('#launch button', { timeout: 30000 });
await p.waitForTimeout(900); await shot('00-way-in');
for (const text of path) { await p.locator('#launch button', { hasText: text }).first().tap(); await p.waitForTimeout(350); }
let ready = false;
for (let i = 0; i < 240 && !ready; i++) { await p.waitForTimeout(1000); ready = await p.evaluate(() => window.lab?.ready === true).catch(() => false); }
say('ready', ready);
await p.waitForTimeout(1200); await shot('01-begin');
// (a finger set down begins it)
await press(1, W / 2, H / 2); await p.waitForTimeout(80); await lift(1);
await p.waitForTimeout(2000);
if (boss) { await shot('02-ritual'); for (let i = 0; i < 60; i++) { if ((await state()).foe === 'fight') break; await p.waitForTimeout(1000); } await p.waitForTimeout(600); }
let s0 = await state(); say('begun', JSON.stringify(s0)); await shot('02-begun');
say('begin said', await p.evaluate(() => document.getElementById('begin')?.textContent ?? null), '| pointer lock', await p.evaluate(() => Boolean(document.pointerLockElement)));
const lay = await p.evaluate(() => [...document.querySelectorAll('#touch .b')].map((e) => { const r = e.getBoundingClientRect(); return `${e.dataset.k}${e.dataset.i !== undefined ? e.dataset.i : ''} ${Math.round(r.x + r.width / 2)},${Math.round(r.y + r.height / 2)} ${Math.round(r.width)}`; }).join(' | '));
say('buttons (middle, width):', lay);
// (do any two overlap?)
say('overlaps:', await p.evaluate(() => { const B = [...document.querySelectorAll('#touch .b')].map((e) => { const r = e.getBoundingClientRect(); return { n: e.dataset.k + (e.dataset.i ?? ''), x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 }; }); const out = []; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (Math.hypot(B[i].x - B[j].x, B[i].y - B[j].y) < B[i].r + B[j].r - 1) out.push(B[i].n + '/' + B[j].n); return out.join(' ') || 'none'; }));

// the stick: held up for a second and a half
const sx = W * 0.16, sy = H * 0.68;
await press(1, sx, sy); await drag(1, sx, sy - 60, 6); await p.waitForTimeout(700); await shot('03-stick'); await p.waitForTimeout(800);
let s1 = await state(); say('stick up 1.5 s: moved', s0.at && s1.at ? Math.hypot(s1.at[0] - s0.at[0], s1.at[2] - s0.at[2]).toFixed(2) : '?', 'm');
await lift(1); await p.waitForTimeout(300);

// the eye: held by itself? then let go by its button, and the look dragged
say('lock by itself', (await state()).lock);
await tapEl('#touch .b.lock'); await p.waitForTimeout(400);
let s3 = await state(); say('lock after its button', s3.lock);
await press(2, W * 0.5, H * 0.3); await drag(2, W * 0.5 + 120, H * 0.3 - 30, 8); await lift(2); await p.waitForTimeout(200);
let s4 = await state(); say('look dragged 120 right, 30 up: yaw', (s4.yaw - s3.yaw).toFixed(3), 'pitch', (s4.pitch - s3.pitch).toFixed(3));
await tapEl('#touch .b.lock'); await p.waitForTimeout(900);
say('lock taken again', (await state()).lock); await shot('05-locked');

// spells: each a button; one touched is in hand and cast by that touch
const n = await p.locator('#touch .b.s').count(); say('spell buttons', n, '| shown', await p.locator('#touch .b.s:not(.away)').count(), '| the book says', await leafNow());
for (const k of [4, 0]) { await showSpell(k); const i = Number(await p.locator('#touch .b.s').nth(k).getAttribute('data-i')); await tapEl(`#touch .b.s >> nth=${k}`, 3, 160); await p.waitForTimeout(500); const st = await state(); say(`button ${k} (spell ${i}, ${await spellKey(i)}), the book at ${await leafNow()}, touched: in hand`, st.spell, '| cast wears', await p.evaluate(() => document.querySelector('#touch .b.cast .spell')?.dataset.i)); }
await p.waitForTimeout(600); await shot('06-cast');
say('waits shown:', await p.evaluate(() => [...document.querySelectorAll('#touch .b.s.cool')].map((e) => `${e.dataset.i}:${e.querySelector('.cd').textContent}`).join(' ') || 'none'));
// (a spell held while the stick is held too, and the look dragged from the held button)
await showSpell(1);
await press(1, sx, sy); await drag(1, sx + 50, sy, 4);
const [hx, hy] = await mid('#touch .b.s >> nth=1'); await press(3, hx, hy); await p.waitForTimeout(900); await shot('07-spell-held-and-stick');
await tapEl('#touch .b.lock', 8); const y0 = (await state()).yaw; await drag(3, hx - 90, hy, 8); const y1 = (await state()).yaw; say('look dragged from the held spell (eye let go): yaw', (y1 - y0).toFixed(3));
await lift(3); await lift(1); await tapEl('#touch .b.lock', 8); await p.waitForTimeout(600);

// the Domain: its button touched and let go; the choices come; one is touched
const di = await p.evaluate(() => window.lab.SPELLS.findIndex((s) => s.key === 'domain'));
const dn = await p.evaluate((di) => [...document.querySelectorAll('#touch .b.s')].findIndex((e) => Number(e.dataset.i) === di), di);
if (dn >= 0) {
  await showSpell(dn); say('the book turned to the Domain:', await leafNow());
  await tapEl(`#touch .b.s >> nth=${dn}`, 3, 120);
  let st = null; for (let i = 0; i < 30; i++) { await p.waitForTimeout(100); st = await state(); if (st.choosing) break; }
  say('Domain touched and let go: phase', st.domain, '| choices up', st.choosing, '|', await p.evaluate(() => [...document.querySelectorAll('#touch .pick .o span')].map((e) => e.textContent).join(' / ')));
  await shot('08-domain-choices');
  if (st.choosing) { await tapEl('#touch .pick .o >> nth=1', 3, 120); await p.waitForTimeout(1500); st = await state(); say('second choice touched: phase', st.domain, '| choices up', st.choosing); await shot('09-domain-chosen'); await p.waitForTimeout(short ? 500 : 5000); await shot('10-domain-live'); say('later: phase', (await state()).domain); }
} else say('no Domain among the buttons');

// jump, dash, the second casting
const j0 = (await state()).at; await tapEl('#touch .b.jump'); await p.waitForTimeout(280); const j1 = (await state()).at; say('jump: up', (j1[1] - j0[1]).toFixed(2), 'm'); await p.waitForTimeout(900);
const d0 = (await state()).at; await press(1, sx, sy); await drag(1, sx, sy - 60, 3); await tapEl('#touch .b.dash'); await p.waitForTimeout(450); const d1 = (await state()).at; await lift(1);
say('dash: moved', Math.hypot(d1[0] - d0[0], d1[2] - d0[2]).toFixed(2), 'm in 0.5 s');
await tapEl('#touch .b.alt', 3, 200); await p.waitForTimeout(600); await shot('11-alt');

if (!short) {
  // the pause, and on again
  await tapEl('#touch .b.pause'); await p.waitForTimeout(700); const pz = await state(); say('paused: menu', pz.menu, 'classes', pz.cls); await shot('12-paused');
  const res = p.locator('#lobby button', { hasText: /carry on|resume|Carry on|Resume/ }).first();
  if (await res.count()) { await res.tap(); await p.waitForTimeout(700); } else say('no carry-on line found:', await p.evaluate(() => [...document.querySelectorAll('#lobby button')].map((b) => b.textContent.trim()).join(' | ')));
  const pr = await state(); say('after carry on: menu', pr.menu, 'classes', pr.cls, 'pointer lock', await p.evaluate(() => Boolean(document.pointerLockElement)));
  await p.waitForTimeout(4000); await shot('13-later'); say('later', JSON.stringify(await state()));
}
say(errors.length ? 'ERRORS\n  ' + [...new Set(errors)].join('\n  ') : 'no errors');
await b.close();
