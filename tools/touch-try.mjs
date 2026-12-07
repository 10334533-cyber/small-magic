// The game played by touch alone, on a phone's screen held on its side (emulated: a touch screen, no mouse), from the
// way in to a fight: what each control does is read from the game's own state, and stills are taken.
//   node tools/touch-try.mjs [--url http://127.0.0.1:5612/] [--lay a|b] [--out touch-a] [--size 844x390] [--foe mahoraga]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const args = process.argv.slice(2), val = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const url = val('url', 'http://127.0.0.1:5612/'), lay = val('lay', 'a'), out = `shots/${val('out', `touch-${lay}`)}`;
const [W, H] = val('size', '844x390').split('x').map(Number), short = args.includes('--short');
const path = val('way', 'Fight a boss|Mahoraga|The meadow').split('|');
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
const lift = async (id) => { down.delete(id); await send(down.size ? 'touchMove' : 'touchEnd'); if (down.size) { /* the others stay */ } };
const liftAll = async () => { down.clear(); await send('touchEnd'); };
const mid = async (sel) => { const r = await p.locator(sel).boundingBox(); if (!r) throw new Error('not on the page: ' + sel); return [r.x + r.width / 2, r.y + r.height / 2]; };
const tapEl = async (sel, id = 9, ms = 70) => { const [x, y] = await mid(sel); await press(id, x, y); await p.waitForTimeout(ms); await lift(id); await p.waitForTimeout(60); };
const state = () => p.evaluate(() => {
  const L = window.lab ?? {}, w = L.walker, f = w?.feet;
  return { at: f ? [+f.x.toFixed(2), +f.y.toFixed(2), +f.z.toFixed(2)] : null, yaw: w ? +w.yaw.toFixed(3) : null, pitch: w ? +w.pitch.toFixed(3) : null, spell: L.spells?.selected ?? null,
    lock: L.lockon?.on ?? null, life: L.life?.mine ?? L.life?.me ?? null, cls: document.body.className, touchLive: document.getElementById('touch')?.classList.contains('live') ?? null,
    menu: Boolean(document.querySelector('#lobby:not([hidden]) button')), foe: L.mahoraga?.wild?.phase ?? null, grade: L.grade?.name ?? null };
});

await p.goto(`${url}${lay === 'b' ? '?touch=b' : ''}`);
await p.waitForSelector('#launch button', { timeout: 30000 });
await p.waitForTimeout(900); await shot('00-way-in');
for (const text of path) { await p.locator('#launch button', { hasText: text }).first().tap(); await p.waitForTimeout(350); }
let ready = false;
for (let i = 0; i < 240 && !ready; i++) { await p.waitForTimeout(1000); ready = await p.evaluate(() => window.lab?.ready === true).catch(() => false); }
say('ready', ready, 'lab keys', await p.evaluate(() => Object.keys(window.lab ?? {}).join(' ')).catch(() => '?'));
await p.waitForTimeout(1200); await shot('01-begin');
say('begin says', await p.evaluate(() => document.getElementById('begin')?.textContent ?? null));
// (a finger set down begins it)
await press(1, W / 2, H / 2); await p.waitForTimeout(80); await lift(1);
await p.waitForTimeout(2500);
say('media', await p.evaluate(() => JSON.stringify({ coarse: matchMedia('(pointer: coarse)').matches, anyFine: matchMedia('(any-pointer: fine)').matches, hoverNone: matchMedia('(hover: none)').matches, anyHover: matchMedia('(any-hover: hover)').matches, pts: navigator.maxTouchPoints })));
await shot('02-ritual');
for (let i = 0; i < 60; i++) { if ((await state()).foe === 'fight') break; await p.waitForTimeout(1000); }
await p.waitForTimeout(600);
let s0 = await state(); say('begun', JSON.stringify(s0)); await shot('02-begun');
say('begin said', await p.evaluate(() => document.getElementById('begin')?.textContent ?? null), '| pointer lock', await p.evaluate(() => Boolean(document.pointerLockElement)));

// the stick: held up for a second and a half
const sx = W * 0.16, sy = H * 0.68;
await press(1, sx, sy); await drag(1, sx, sy - 60, 6); await p.waitForTimeout(700); await shot('03-stick'); await p.waitForTimeout(800);
let s1 = await state(); say('stick up 1.5 s: moved', s0.at && s1.at ? Math.hypot(s1.at[0] - s0.at[0], s1.at[2] - s0.at[2]).toFixed(2) : '?', 'm', JSON.stringify(s1.at));
// (and pushed well past its rim: a sprint)
await drag(1, sx, sy - 120, 6); await p.waitForTimeout(1500);
let s2 = await state(); say('stick far 1.5 s: moved', Math.hypot(s2.at[0] - s1.at[0], s2.at[2] - s1.at[2]).toFixed(2), 'm'); await shot('04-sprint');
await lift(1); await p.waitForTimeout(300);

// the eye: held by itself? then let go by its button, and the look dragged
say('lock by itself', (await state()).lock);
await tapEl('#touch .b.lock'); await p.waitForTimeout(400);
let s3 = await state(); say('lock after its button', s3.lock);
await press(2, W * 0.62, H * 0.4); await drag(2, W * 0.62 + 120, H * 0.4 - 30, 8); await lift(2); await p.waitForTimeout(200);
let s4 = await state(); say('look dragged 120 right, 30 up: yaw', (s4.yaw - s3.yaw).toFixed(3), 'pitch', (s4.pitch - s3.pitch).toFixed(3));
await tapEl('#touch .b.lock'); await p.waitForTimeout(900);
say('lock taken again', (await state()).lock); await shot('05-locked');

// spells: the next, the one before, a medallion touched
const sp0 = (await state()).spell;
await tapEl('#touch .b.next'); const sp1 = (await state()).spell; await tapEl('#touch .b.next'); const sp2 = (await state()).spell; await tapEl('#touch .b.prev'); const sp3 = (await state()).spell;
say('spell', sp0, '> next', sp1, '> next', sp2, '> prev', sp3);
const meds = await p.locator('#spells .row .spell').count();
if (meds > 4) { const r = await p.locator('#spells .row .spell').nth(4).boundingBox(); await press(9, r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(60); await lift(9); await p.waitForTimeout(150); say('medallion 5 touched: spell', (await state()).spell, 'of', meds); }
await tapEl('#spells .row .spell >> nth=0'); say('medallion 1 touched: spell', (await state()).spell);

// the cast: tapped, then held while the stick is held too (two fingers), and the look dragged from the held button
const before = await p.evaluate(() => ({ foe: window.lab.mahoraga?.wild?.life ?? window.lab.mahoraga?.life ?? null }));
await tapEl('#touch .b.cast', 3, 120); await p.waitForTimeout(700); await shot('06-cast');
await press(1, sx, sy); await drag(1, sx + 50, sy, 4);
const [cx, cy] = await mid('#touch .b.cast'); await press(3, cx, cy); await p.waitForTimeout(900); await shot('07-cast-held-and-stick');
const y0 = (await state()).yaw; await tapEl('#touch .b.lock', 8); await drag(3, cx - 90, cy, 8); const y1 = (await state()).yaw; say('look dragged from the held cast (eye let go): yaw', (y1 - y0).toFixed(3));
await lift(3); await lift(1); await tapEl('#touch .b.lock', 8); await p.waitForTimeout(600);
const after = await p.evaluate(() => ({ foe: window.lab.mahoraga?.wild?.life ?? window.lab.mahoraga?.life ?? null }));
say('foe life', JSON.stringify(before), '>', JSON.stringify(after));

// jump, dash, the second casting
const j0 = (await state()).at; await tapEl('#touch .b.jump'); await p.waitForTimeout(280); const j1 = (await state()).at; say('jump: up', (j1[1] - j0[1]).toFixed(2), 'm'); await p.waitForTimeout(900);
const d0 = (await state()).at; await press(1, sx, sy); await drag(1, sx, sy - 60, 3); await tapEl('#touch .b.dash'); await p.waitForTimeout(450); const d1 = (await state()).at; await lift(1);
say('dash: moved', Math.hypot(d1[0] - d0[0], d1[2] - d0[2]).toFixed(2), 'm in 0.5 s'); await shot('08-dash');
await tapEl('#touch .b.alt', 3, 200); await p.waitForTimeout(600); await shot('09-alt');

if (!short) {
  // the pause, and on again
  await tapEl('#touch .b.pause'); await p.waitForTimeout(700); const pz = await state(); say('paused: menu', pz.menu, 'classes', pz.cls); await shot('10-paused');
  const res = p.locator('#lobby button', { hasText: /carry on|resume|Carry on|Resume/ }).first();
  if (await res.count()) { await res.tap(); await p.waitForTimeout(700); } else say('no carry-on line found:', await p.evaluate(() => [...document.querySelectorAll('#lobby button')].map((b) => b.textContent.trim()).join(' | ')));
  const pr = await state(); say('after carry on: menu', pr.menu, 'classes', pr.cls, 'pointer lock', await p.evaluate(() => Boolean(document.pointerLockElement)));
  // some seconds of the fight, standing: is whoever plays struck, and does the page stand?
  await p.waitForTimeout(6000); await shot('11-fight'); say('later', JSON.stringify(await state()));
}
say(errors.length ? 'ERRORS\n  ' + [...new Set(errors)].join('\n  ') : 'no errors');
await b.close();
