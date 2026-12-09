import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const USAGE = `node tools/touch-guard.mjs --url http://127.0.0.1:5672/ [--size 844x390] [--out shots/touch-guard] [--only stick,domain,settings,again]
The phone played by emulated fingers (Edge headless, isMobile, hasTouch, CDP touches). Says WRONG and exits 1 if:
  stick     the stick drops body.touch, hides the fan, shows the controller help, or moves them less than 1.5 m in 1.5 s
  domain    the Domain held by a thumb shows no choices, its + does not change its size, or its cross does not end it
  settings  the pause or Settings cannot be reached by finger, Settings lists controller lines or lacks "Touch look speed"
  again     dying to Mahoraga and touching "Again" does not bring the fight back with the fan shown and the stick working
Needs CHROME. Mechanics only: no sound, no hand feel, no real phone.`;

const args = process.argv.slice(2), val = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
if (args.includes('--help')) { console.log(USAGE); process.exit(0); }
const url = val('url', null);
if (!url) { console.log(USAGE); process.exit(2); }
const [W, H] = val('size', '844x390').split('x').map(Number), out = val('out', 'shots/touch-guard');
const only = val('only', 'stick,domain,settings,again').split(',');
mkdirSync(out, { recursive: true });

const wrong = [], ok = [];
const fail = (what) => { wrong.push(what); console.log(`WRONG ${what}`); };
const pass = (what) => { ok.push(what); console.log(`ok    ${what}`); };

const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];

async function open(way) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  p.on('pageerror', (e) => errors.push(`${way.join('>')}: ${(e.stack || e.message).slice(0, 300)}`));
  const down = new Map();
  const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...down.entries()].map(([id, [x, y]]) => ({ x, y, id, radiusX: 6, radiusY: 6, force: 1 })) });
  const f = {
    p,
    press: async (id, x, y) => { down.set(id, [x, y]); await send('touchStart'); },
    drag: async (id, x, y, steps = 6) => { const [x0, y0] = down.get(id); for (let i = 1; i <= steps; i++) { down.set(id, [x0 + (x - x0) * i / steps, y0 + (y - y0) * i / steps]); await send('touchMove'); await p.waitForTimeout(16); } },
    lift: async (id) => { down.delete(id); await send(down.size ? 'touchMove' : 'touchEnd'); },
    box: async (sel) => p.locator(sel).first().boundingBox().catch(() => null),
    close: () => ctx.close(),
  };
  f.tap = async (sel, id = 9) => { const r = await f.box(sel); if (!r) return false; await f.press(id, r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(80); await f.lift(id); await p.waitForTimeout(120); return true; };
  f.st = () => p.evaluate(() => {
    const L = window.lab, w = L.walker.feet, fan = document.querySelector('#touch .b.cast'), r = fan?.getBoundingClientRect();
    return { at: [w.x, w.z], touch: document.body.classList.contains('touch'), fan: Boolean(r && r.width > 20 && getComputedStyle(document.getElementById('touch')).display !== 'none'),
      padHelp: /LEFT STICK|RT CASTS/i.test(document.getElementById('hint')?.innerText ?? '') && getComputedStyle(document.getElementById('hint')).display !== 'none' && !document.getElementById('hint').classList.contains('faded'),
      wild: L.mahoraga?.wild?.phase ?? null, menued: document.body.classList.contains('menued') };
  });
  await p.goto(url);
  await p.waitForSelector('#launch button', { timeout: 60000 }); await p.waitForTimeout(700);
  for (const t of way) { await p.locator('#launch button', { hasText: t }).first().tap(); await p.waitForTimeout(400); }
  let ready = false;
  for (let i = 0; i < 300 && !ready; i++) { await p.waitForTimeout(1000); ready = await p.evaluate(() => window.lab?.ready === true).catch(() => false); }
  if (!ready) return null;
  await p.waitForTimeout(1000); await f.press(1, W / 2, H * 0.4); await p.waitForTimeout(80); await f.lift(1); await p.waitForTimeout(1500);
  return f;
}

async function stickRun(f, tag) {
  if (await f.p.evaluate(() => window.lab.lockon?.on)) { await f.tap('#touch .b.lock'); await f.p.waitForTimeout(300); }
  const a = await f.st(), sx = W * 0.16, sy = H * 0.7;
  await f.press(1, sx, sy); await f.drag(1, sx, sy - 58);
  const seen = { touch: true, fan: true, pad: false };
  for (let t = 0; t < 15; t++) { await f.p.waitForTimeout(100); const s = await f.st(); seen.touch &&= s.touch; seen.fan &&= s.fan; seen.pad ||= s.padHelp; }
  const c = await f.st(); await f.lift(1); await f.p.waitForTimeout(300);
  const moved = Math.hypot(c.at[0] - a.at[0], c.at[1] - a.at[1]);
  await f.p.screenshot({ path: `${out}/${tag.replace(/\W+/g, '-')}.jpg`, type: 'jpeg', quality: 82 });
  const line = `${tag}: moved ${moved.toFixed(2)} m in 1.5 s, body.touch kept ${seen.touch}, fan kept ${seen.fan}, controller help ${seen.pad}`;
  if (!seen.touch || !seen.fan || seen.pad || moved < 1.5) fail(line); else pass(line);
}

if (only.includes('stick') || only.includes('domain') || only.includes('settings')) {
  const f = await open(['Sandbox', 'The meadow']);
  if (!f) fail('sandbox: the page never became ready');
  else {
    const s0 = await f.st();
    if (!s0.touch || !s0.fan) fail(`sandbox: after the first finger body.touch ${s0.touch}, fan ${s0.fan}`); else pass('sandbox: the first finger shows the fan');
    if (only.includes('stick')) {
      await stickRun(f, 'stick, first push');
      await stickRun(f, 'stick, second push');
      await f.p.waitForTimeout(950);
      await f.p.evaluate(() => window.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 })));
      await f.p.waitForTimeout(150);
      const afterMouse = await f.st();
      if (!afterMouse.touch || !afterMouse.fan) fail(`mousedown guard: body.touch ${afterMouse.touch}, fan ${afterMouse.fan}`);
      else pass('mousedown guard: delayed synthetic mousedown keeps touch and fan');
      const wasFull = await f.p.evaluate(() => Boolean(document.fullscreenElement || document.webkitFullscreenElement));
      if (wasFull) {
        await f.tap('#touch .b.pause');
        await f.p.waitForTimeout(450);
        const pauseUnfull = await f.box('#lobby button[data-do="unfull"]');
        await f.p.screenshot({ path: `${out}/pause-unfull.jpg`, type: 'jpeg', quality: 82 });
        if (!pauseUnfull) fail('pause: Exit fullscreen button missing while fullscreen');
        else pass(`pause: Exit fullscreen present (${Math.round(pauseUnfull.height)}px)`);
        await f.tap('#lobby button[data-do="resume"]');
        await f.p.waitForTimeout(500);
      }
      const more = await f.tap('#touch .b.more');
      await f.p.waitForTimeout(250);
      const fullBox = await f.box('#touch .tools .tool[data-k="full"]');
      await f.p.screenshot({ path: `${out}/drawer-full.jpg`, type: 'jpeg', quality: 82 });
      if (!more || !fullBox || fullBox.height < 44) fail(`drawer: more ${more}, full button ${fullBox ? Math.round(fullBox.height) : 'missing'}`);
      else pass(`drawer: fullscreen toggle present (${Math.round(fullBox.width)}x${Math.round(fullBox.height)})`);
      await f.tap('#touch .tools .tool[data-k="full"]', 8);
      await f.p.waitForTimeout(350);
      const nowFull = await f.p.evaluate(() => Boolean(document.fullscreenElement || document.webkitFullscreenElement));
      const afterToggle = await f.st();
      if (!afterToggle.touch || !afterToggle.fan) fail(`fullscreen toggle: touch ${afterToggle.touch}, fan ${afterToggle.fan}`);
      else pass(`fullscreen toggle: ${wasFull} -> ${nowFull}, fan kept`);
      if (nowFull) {
        await f.tap('#touch .b.pause');
        await f.p.waitForTimeout(450);
        const pauseUnfull = await f.box('#lobby button[data-do="unfull"]');
        await f.p.screenshot({ path: `${out}/pause-unfull.jpg`, type: 'jpeg', quality: 82 });
        if (!pauseUnfull) fail('pause: Exit fullscreen button missing while fullscreen');
        else {
          pass(`pause: Exit fullscreen present (${Math.round(pauseUnfull.height)}px)`);
          await f.tap('#lobby button[data-do="unfull"]');
          await f.p.waitForTimeout(350);
          const stillFull = await f.p.evaluate(() => Boolean(document.fullscreenElement || document.webkitFullscreenElement));
          if (stillFull) fail('pause: Exit fullscreen did not exit fullscreen');
          else pass('pause: Exit fullscreen exited fullscreen');
        }
        await f.tap('#lobby button[data-do="resume"]');
        await f.p.waitForTimeout(500);
      }
    }
    if (only.includes('domain')) {
      const at = await f.p.evaluate(() => window.lab.SPELLS.findIndex((s) => s.key === 'domain'));
      await f.p.evaluate((i) => window.lab.spells.select(i), at); await f.p.waitForTimeout(300);
      const cast = await f.box('#touch .b.cast');
      await f.press(3, cast.x + cast.width / 2, cast.y + cast.height / 2);
      let n = 0;
      for (let t = 0; t < 30 && !n; t++) { await f.p.waitForTimeout(100); n = await f.p.locator('#touch .pick .o[data-k="pick"]').count(); }
      const size0 = await f.p.evaluate(() => window.lab.spells.domain?.size ?? null);
      const plus = await f.tap('#touch .pick .o[data-k="bigger"]', 5); await f.p.waitForTimeout(200);
      const size1 = await f.p.evaluate(() => window.lab.spells.domain?.size ?? null);
      await f.p.screenshot({ path: `${out}/domain-choices.jpg`, type: 'jpeg', quality: 82 });
      const side = await f.p.evaluate(() => { const e = document.querySelector('#spells .side'); return e ? getComputedStyle(e).display : 'none'; });
      const crossed = await f.tap('#touch .pick .o[data-k="unpick"]', 6); await f.p.waitForTimeout(300);
      const choosing = await f.p.evaluate(() => document.getElementById('touch').classList.contains('choosing'));
      await f.lift(3); await f.p.waitForTimeout(400);
      const phase = await f.p.evaluate(() => window.lab.spells.domain?.phase ?? null);
      const line = `domain: ${n} choices, size ${size0} -> ${size1} after +, side text ${side}, cross ${crossed}, choosing after cross ${choosing}, phase after ${phase}`;
      if (n < 3 || !plus || !(size1 > size0) || side !== 'none' || !crossed || choosing || phase !== 'idle') fail(line); else pass(line);
    }
    if (only.includes('settings')) {
      const paused = await f.tap('#touch .b.pause'); await f.p.waitForTimeout(600);
      const menued = (await f.st()).menued;
      const r = await f.box('#lobby button[data-do="settings"]');
      if (r) { await f.press(9, r.x + r.width / 2, r.y + r.height / 2); await f.p.waitForTimeout(80); await f.lift(9); await f.p.waitForTimeout(500); }
      const lines = await f.p.evaluate(() => [...document.querySelectorAll('#lobby .list button')].map((e) => e.dataset.do));
      await f.p.screenshot({ path: `${out}/settings.jpg`, type: 'jpeg', quality: 82 });
      const pad = lines.filter((d) => ['padkind', 'padlook', 'padinvert', 'rumble'].includes(d));
      const perf = await f.p.evaluate(() => [...document.querySelectorAll('#lobby .list button[data-do="perf"]')].map((e) => e.innerText).join(''));
      const line = `settings: pause ${paused}, menu ${menued}, ${lines.length} lines, controller lines [${pad.join(' ')}], touch look ${lines.includes('touchlook')}, perf says "${perf.replace(/\s+/g, ' ')}"`;
      if (!paused || !menued || !r || pad.length || !lines.includes('touchlook') || /F3/.test(perf)) fail(line); else pass(line);
      await f.tap('#lobby .up'); await f.p.waitForTimeout(300);
      await f.tap('#lobby button[data-do="resume"]'); await f.p.waitForTimeout(800);
      const back = await f.st();
      if (back.menued || !back.fan) fail(`resume: menu ${back.menued}, fan ${back.fan}`); else { pass('resume: back in the game with the fan'); await stickRun(f, 'stick after resume'); }
    }
    await f.close();
  }
}

if (only.includes('again')) {
  const f = await open(['Fight a boss', 'Mahoraga', 'The meadow']);
  if (!f) fail('boss: the page never became ready');
  else {
    const fx = W * 0.815, fy = H * 0.733;
    for (let i = 0; i < 80; i++) { if ((await f.st()).wild === 'fight') break; const c = await f.box('#touch .b.cast'); await f.press(2, c ? c.x + c.width / 2 : fx, c ? c.y + c.height / 2 : fy); await f.p.waitForTimeout(300); await f.lift(2); await f.p.waitForTimeout(400); }
    const first = await f.st();
    if (first.wild !== 'fight') fail(`again: Mahoraga never reached fight (${first.wild})`);
    else {
      await stickRun(f, 'stick in the first fight');
      await f.p.evaluate(() => window.lab.summoner.bear(1e6));
      let end = false;
      for (let i = 0; i < 90 && !end; i++) { await f.p.waitForTimeout(500); end = (await f.p.locator('#lobby button[data-do="again"]').count()) > 0 && (await f.st()).menued; }
      if (!end) fail('again: no end page with "Again" after dying');
      else {
        await f.tap('#lobby button[data-do="again"]', 7);
        let s = null;
        for (let i = 0; i < 80; i++) { await f.p.waitForTimeout(500); s = await f.st(); if (s.wild === 'fight') break; }
        await f.p.waitForTimeout(800); s = await f.st();
        await f.p.screenshot({ path: `${out}/after-again.jpg`, type: 'jpeg', quality: 82 });
        if (s.wild !== 'fight' || !s.fan || !s.touch || s.menued) fail(`again: Mahoraga ${s.wild}, fan ${s.fan}, body.touch ${s.touch}, menu ${s.menued}`);
        else { pass('again: the fight is back with the fan'); await stickRun(f, 'stick after again'); }
      }
    }
    await f.close();
  }
}

await b.close();
if (errors.length) fail(`page errors: ${errors.join(' | ')}`);
console.log(wrong.length ? `WRONG: ${wrong.length} of ${wrong.length + ok.length} checks failed` : `all ${ok.length} checks ok`);
process.exit(wrong.length ? 1 : 0);
