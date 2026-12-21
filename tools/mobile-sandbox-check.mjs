// node tools/mobile-sandbox-check.mjs --url=http://127.0.0.1:5610/ --size=844x390 --dpr=2
// Native Chrome touch events and the real renderer. This checks the interaction
// path on a phone-sized viewport, not the speed or memory limits of a phone.
import { strict as assert } from 'node:assert';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

const { values } = parseArgs({ options: {
  url: { type: 'string', default: 'http://127.0.0.1:5610/' },
  size: { type: 'string', default: '844x390' },
  dpr: { type: 'string', default: '2' },
  out: { type: 'string' },
} });
const [width, height] = values.size.split('x').map(Number);
assert(width > height && height > 0, 'Use a landscape viewport e.g. 844x390');
const url = new URL(values.url);
for (const [k,v] of Object.entries({ sandbox: '', touch: '1', q: 'performance', mobtest: '1', nopad: '' })) {
  if (!url.searchParams.has(k)) url.searchParams.set(k, v);
}
const out = resolve(values.out || 'shots/mobile-' + values.size);
mkdirSync(out, { recursive: true });
const report = { width, height, dpr: +values.dpr, errors: [], stages: {}, screenshots: [] };
guard(chromium);
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-networking', '--mute-audio'] });
const page = await browser.newPage({
  viewport: { width, height }, deviceScaleFactor: report.dpr, isMobile: true, hasTouch: true, serviceWorkers: 'block',
});
page.setDefaultTimeout(8000);
page.on('pageerror', e => report.errors.push(e.stack?.slice(0, 400) || e.message));
page.on('console', m => {
  if (m.type() === 'error' && !/favicon\.ico/.test(m.location().url)) report.errors.push(m.text().slice(0, 300));
});
page.on('response', res => {
  const path = new URL(res.url()).pathname;
  if (res.status() >= 400 && path !== '/favicon.ico') report.errors.push(res.status() + ' ' + path);
});
const cdp = await page.context().newCDPSession(page);
const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
async function point(selector, id = 1) {
  const el = page.locator(selector).first();
  await el.waitFor({ state: 'visible' });
  const box = await el.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const hit = await el.evaluate((e, pt) => e.contains(document.elementFromPoint(pt.x, pt.y)), { x, y });
  assert(hit, selector + ' unavailable at ' + [x, y]);
  return { x, y, id };
}
const tap = selector => page.locator(selector).first().tap();
const frames = (n = 3) => page.evaluate(n => new Promise(done => {
  const next = () => --n <= 0 ? done() : requestAnimationFrame(next);
  requestAnimationFrame(next);
}), n);
async function shot(name) {
  // Chrome captures the first animation frame of a modal by default. Wait
  // for the opaque layer to settle, so the map and pause screenshots are useful.
  if (name !== 'failure') {
    await page.waitForFunction(name => ['title', 'lobby'].every(id => {
      const el = document.getElementById(id);
      const visible = id === 'title' ? name === 'ready' : name === 'pause' || name === 'map';
      return !el || (el.hidden ? !visible : +getComputedStyle(el).opacity === Number(visible));
    }), name);
    // Travel hides the menu column independently of the lobby container.
    if (name === 'pause') await page.waitForFunction(() => getComputedStyle(document.querySelector('#lobby .col')).opacity === '1');
    await frames(2);
  }
  await page.screenshot({ path: resolve(out, name + '.png'), timeout: 5000 });
  report.screenshots.push(name + '.png');
}
async function state(stage) {
  const s = await page.evaluate(() => {
    const { walker, spells, grade, renderer, menu } = lab;
    const gl = renderer.getContext();
    const mobile = window.__mobileTest?.snapshot();
    return {
      x: walker.feet.x, z: walker.feet.z, yaw: walker.yaw, pitch: walker.pitch,
      spell: spells.cast.key, holding: spells.cast.holding, charge: spells.cast.charge,
      menu: menu?.shown ? menu.page : null, quality: grade.name,
      surface: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      glError: gl.getError(), lost: gl.isContextLost(), locks: window.smokeLocks,
      bolts: window.smokeBolts, device: mobile?.device, physics: mobile?.physics,
    };
  });
  report.stages[stage] = s;
  console.log(stage, JSON.stringify(s));
  assert(!s.lost && s.glError === 0, 'WebGL error at ' + stage);
  assert.equal(s.locks, 0, 'Touch tried to lock the pointer at ' + stage);
  if (s.device) assert.equal(s.device, 'touch', 'Wrong input mode at ' + stage);
  return s;
}
const cast = '#touch-cast';
const book = '.tm-bar [data-action="book"]';
const map = '.tm-actions [data-action="map"]';
const pause = '.tm-actions [data-action="pause"]';
const active = () => page.locator(cast).waitFor({ state: 'visible' });
async function choose(spell) {
  await tap(book);
  await page.locator('.tm-backdrop:not([hidden])').waitFor();
  if (spell === 'frost') await shot('spells');
  await tap('.tm-backdrop button[data-spell="' + spell + '"]');
  await active();
  await page.waitForFunction(key => lab.spells.cast.key === key, spell);
}
try {
  await page.addInitScript(() => {
    window.smokeLocks = 0;
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) window.smokeLocks++; });
  });
  await page.goto(url.toString(), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.lab?.ready || document.querySelector('#loading.failed'), null, { timeout: 120000 });
  report.readyMs = await page.evaluate(() => Math.round(performance.now()));
  assert(await page.evaluate(() => window.lab?.ready), 'Loading failed');
  // Compare transfer to the previous release without measuring frame times
  // on the desktop as though they came from phone hardware.
  report.launch = await page.evaluate(() => {
    const files = performance.getEntriesByType('resource').filter(r => !r.name.includes('/__sample'));
    const totals = rows => ({ requests: rows.length, transferred: rows.reduce((n,r)=>n+r.transferSize,0) });
    return {
      readyAt: window.__mobileTest?.readyAt, timings: window.__block?.timings,
      total: totals(files), recordings: totals(files.filter(r => r.name.endsWith('.ogg'))),
      models: totals(files.filter(r => r.name.endsWith('.glb'))),
      decoded: window.__mobileTest?.audioStats?.(),
    };
  });
  await shot('ready');
  if (!(await page.locator(cast).isVisible())) {
    if (await page.locator('#begin').isVisible()) await tap('#begin');
    else await page.touchscreen.tap(width / 2, height / 2);
  }
  await active();
  await page.waitForFunction(() => !document.querySelector('#title:not([hidden]):not(.gone)'));
  await page.evaluate(() => {
    window.smokeBolts = 0;
    const seen = new WeakSet();
    function watch() {
      for (const b of lab.spells.bolts) if (!seen.has(b)) { seen.add(b); window.smokeBolts++; }
      requestAnimationFrame(watch);
    }
    watch();
  });
  await frames();
  const initial = await state('playing');
  assert.equal(initial.quality, url.searchParams.get('q'));
  if (initial.spell !== 'fire') await choose('fire');
  await shot('playing');
  const surface = await page.evaluate(() => {
    const el = document.querySelector('.tm-bar button');
    const blocked = type => !el.dispatchEvent(new Event(type, {bubbles:true,cancelable:true}));
    return { fullscreen: !!document.fullscreenElement, selection: getComputedStyle(el).userSelect,
      blocked: ['selectstart','contextmenu','dragstart','gesturestart'].filter(blocked) };
  });
  report.browser = surface;
  assert.equal(surface.selection, 'none');
  assert.equal(surface.blocked.length, 4, 'Touch HUD leaked a browser gesture');
  for (const selector of ['#book.up', '#hint', '#spells', '#grab']) {
    if (await page.locator(selector).isVisible()) report.errors.push('Desktop overlay still visible in touch mode: ' + selector);
  }
  // Two contacts on different shortcuts used to zoom the entire document,
  // displacing Cast even after an orientation change.
  const shortcut = i => point('.tm-bar button:nth-of-type(' + i + ')', i);
  const left = await shortcut(1), right = await shortcut(3);
  await touch('touchStart', left);
  await touch('touchStart', left, right);
  for (let i = 1; i <= 10; i++) {
    const spread = width * .015 * i;
    await touch('touchMove', { ...left, x: left.x - spread, y: left.y - 5*i },
      { ...right, x: right.x + spread, y: right.y - 4*i });
    await page.waitForTimeout(20);
  }
  await touch('touchEnd');
  for (const [w,h] of [[width,height],[height,width],[width,height]]) {
    await page.setViewportSize({width:w, height:h});
    await frames(5);
    const viewport = await page.evaluate(() => [innerWidth, innerHeight, visualViewport.scale,
      visualViewport.offsetLeft, visualViewport.offsetTop, scrollX, scrollY]);
    assert.deepEqual(viewport, [w,h,1,0,0,0,0], 'Pinch or rotation moved the game');
    await point(cast);
    if (w < h) await shot('portrait');
  }
  const before = await state('before');
  const stick = { id: 1, x: width * .16, y: height * .68 };
  const forward = { ...stick, y: height * .42 };
  const button = await point(cast, 2);
  const aim = { ...button, x: button.x - 55, y: button.y - 28 };
  await touch('touchStart', stick);
  await touch('touchMove', forward);
  await touch('touchStart', forward, button);
  await touch('touchMove', forward, aim);
  await page.waitForFunction(s => {
    const w = lab.walker;
    return lab.spells.cast.holding && Math.hypot(w.feet.x - s.x, w.feet.z - s.z) > .45 && Math.abs(w.yaw - s.yaw) > .02;
  }, before);
  await state('movingAndCharging');
  await shot('aim');
  await touch('touchEnd', aim);
  await page.waitForFunction(() => window.smokeBolts === 1 && !lab.spells.cast.holding);
  assert(await page.locator('#touch-stick').evaluate(el => el.classList.contains('held')), 'Releasing Cast interrupted movement');
  await touch('touchEnd', forward);
  await state('released');

  // Interruption while charging must cancel, not turn into a second shot.
  await page.waitForFunction(() => lab.spells.cooldown <= 0);
  await touch('touchStart', await point(cast));
  await page.waitForFunction(() => lab.spells.cast.holding);
  await touch('touchCancel');
  await page.waitForFunction(() => !lab.spells.cast.holding);
  await frames();
  assert.equal((await state('cancelled')).bolts, 1, 'Interrupted Fire launched a bolt');
  // A short tap can put press and release in the same render interval.
  await page.waitForFunction(() => lab.spells.cooldown <= 0);
  await tap(cast);
  await page.waitForFunction(() => window.smokeBolts === 2 && !lab.spells.cast.holding);
  await state('tapped');
  await choose('frost');
  await state('switched');

  await tap(map);
  await page.locator('#sandbox-travel .st-pin').first().waitFor();
  await page.waitForFunction(() => document.querySelector('#sandbox-travel .st-art')?.naturalWidth > 0);
  await shot('map');
  await tap('#sandbox-travel [data-stop="copper"]');
  await active();
  await page.waitForFunction(() => Math.hypot(lab.walker.feet.x + 202, lab.walker.feet.z + 156) < 50);
  await state('travelled');
  await tap(pause);
  const resume = '#lobby [data-do="resume"]:visible';
  await page.locator(resume).waitFor();
  await shot('pause');
  assert.equal((await state('paused')).menu, 'pause');
  await tap('#lobby [data-do="settings"]');
  const sensitivity = page.locator('#lobby [data-do="mouse"]');
  const bar = sensitivity.locator('.bar');
  const prefs = () => page.evaluate(() => JSON.parse(localStorage.getItem('small-magic.settings')));
  const saved = await prefs();
  await bar.scrollIntoViewIfNeeded();
  const size = await bar.boundingBox();
  await bar.tap({position:{x: size.width * .78, y: size.height / 2}});
  const changed = await prefs();
  assert(changed.touchLook > 1, 'Sensitivity slider did not change');
  assert.equal(changed.mouse, saved.mouse, 'Touch changed mouse sensitivity');
  assert.equal(await sensitivity.locator('small').textContent(), Math.round(changed.touchLook * 100) + '%');
  await tap('#lobby [data-do="touchLeft"]');
  assert.equal((await prefs()).touchLeft, !saved.touchLeft);
  await tap('#lobby [data-do="touchLeft"]');
  await tap('#lobby [data-do="back"]');
  await tap(resume);
  await active();
  await frames();
  assert.equal((await state('resumed')).menu, null);
  await shot('resumed');
  assert.equal(report.errors.length, 0, 'Page errors');
  console.log('PASS', out, report.readyMs + 'ms to ready');
} catch (error) {
  process.exitCode = 1;
  report.failure = error.message;
  await state('failure').catch(() => {});
  await shot('failure').catch(() => {});
  console.error(error.message, report.errors.slice(0, 5), out);
} finally {
  writeFileSync(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
