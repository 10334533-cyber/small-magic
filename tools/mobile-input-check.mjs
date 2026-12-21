// node tools/mobile-input-check.mjs --dir=dist [--case=iphone|android|desktop|laptop]
// Exercise the real / -> Sandbox navigation without test URL flags. Chromium
// simulates the hardware APIs here. Real Safari and real controllers still
// need a device pass. No cursor ownership, profiles, or network services.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, devices } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { localServer } from './serve.mjs';

const { values } = parseArgs({ options: {
  dir: { type: 'string', default: 'dist' },
  case: { type: 'string' },
} });
const profiles = {
  iphone: { ...devices['iPhone 15 Pro Max landscape'], viewport: { width: 932, height: 347 } },
  android: devices['Pixel 7'],
  desktop: devices['Desktop Chrome'],
  laptop: { ...devices['Desktop Chrome'], hasTouch: true },
};
const cases = values.case ? [values.case] : Object.keys(profiles);
assert(cases.every(name => Object.hasOwn(profiles, name)), 'Use --case=iphone, android, desktop or laptop');
const dir = resolve(values.dir);
assert(statSync(join(dir, 'index.html'), { throwIfNoEntry: false })?.isFile(), 'No build at ' + dir);

// Installed anew on each navigation. This also releases the A button that
// selected Sandbox before the destination gets its first animation frame.
function simulateInput(name) {
  window.__phonePreview = true;
  // Safari has no Chromium client hints. Exercise the user-agent path too.
  if (name === 'iphone') Object.defineProperty(navigator, 'userAgentData', { value: undefined });
  if (name === 'desktop') {
    // Chrome's hasTouch emulation makes touch primary. Keep its real fine
    // pointer and model a secondary touchscreen on a convertible laptop.
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 });
    const media = window.matchMedia.bind(window);
    window.matchMedia = query => media(query.replace(/any-pointer:\s*coarse/g, 'any-pointer: fine'));
  }
  const pad = window.testPad = {
    id: 'Xbox 360 Controller', mapping: 'standard', connected: name === 'iphone' || name === 'android', index: 0,
    axes: [0,0,0,0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
  };
  navigator.getGamepads = () => [pad.connected ? pad : null, null, null, null];
}

const frames = page => page.evaluate(() => new Promise(done =>
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
const button = (page, index, pressed) => page.evaluate(({ index, pressed }) =>
  Object.assign(window.testPad.buttons[index], { pressed, touched: pressed, value: Number(pressed) }), { index, pressed });
const snapshot = page => page.evaluate(() => {
  const classes = document.documentElement.classList;
  const visible = selector => !!document.querySelector(selector)?.getClientRects().length;
  const shortcuts = [...document.querySelectorAll('.tm-bar button[data-quick]')].filter(el => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  }).map(el => el.dataset.quick);
  return {
    ...window.__mobileTest?.snapshot(),
    shortcuts, padBook: !!window.lab?.book?.shown, purple: window.lab?.purple?.phase,
    mobile: classes.contains('mobile-device'), pad: classes.contains('mobile-pad'),
    touch: classes.contains('touch-mode'), hud: visible('#touch-cast'), locked: !!document.pointerLockElement,
  };
});

async function play(browser, base, name) {
  const desktop = name === 'desktop' || name === 'laptop', padFirst = name === 'iphone';
  const context = await browser.newContext({ ...profiles[name], serviceWorkers: 'block' });
  const errors = [];
  const page = await context.newPage();
  let stage = 'title';
  try {
    page.setDefaultTimeout(8000);
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    await context.routeWebSocket('**/*', socket => socket.close());
    await page.addInitScript(simulateInput, name);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', res => {
      if (res.status() >= 400 && new URL(res.url()).pathname !== '/favicon.ico') errors.push(res.status() + ' ' + res.url());
    });
    const ready = () => page.waitForFunction(() => window.lab?.ready && !!window.__mobileTest, null, { timeout: 90000 });
    const expect = async (label, device, paused = false) => {
      stage = label;
      await page.waitForFunction(({ device, paused }) => {
        const s = window.__mobileTest.snapshot();
        return s.begun && s.device === device && s.paused === paused;
      }, { device, paused });
      await frames(page);
      const state = await snapshot(page);
      const touch = device === 'touch';
      assert.equal(state.device, device, 'device changed after settling');
      assert.equal(state.mobile, !desktop, 'mobile layout');
      assert.equal(state.pad, device === 'pad', 'controller HUD');
      assert.equal(state.touch, touch, 'touch mode');
      assert.equal(state.hud, touch && !paused, 'Cast visibility');
      assert.equal(new Set(state.shortcuts).size, touch && !paused ? 6 : 0, 'reachable spell shortcuts');
      assert.equal(state.locked, desktop && !paused, 'pointer lock');
      assert.equal(state.quality === 'performance', !desktop, 'quality ' + state.quality);
      assert.equal(state.menu, paused ? 'pause' : null, 'active menu');
      console.log(name, label, state.device, state.quality, 'casts', state.casts);
      return state;
    };

    await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
    await ready();
    const sandbox = page.locator('#lobby button[data-do="sandbox"]');
    await sandbox.waitFor();
    const primary = await page.evaluate(() => [matchMedia('(pointer: coarse)').matches,
      matchMedia('(pointer: fine)').matches, navigator.maxTouchPoints > 0]);
    assert.deepEqual(primary, [name !== 'desktop', name === 'desktop', true]);
    assert.equal(new URL(page.url()).search, '');
    assert.equal((await snapshot(page)).mobile, !desktop, 'title layout');
    if (padFirst) {
      assert(await sandbox.evaluate(el => el.classList.contains('at')), 'Sandbox must be the initial selection');
      await button(page, 0, true);
    } else if (desktop) await sandbox.click();
    else await sandbox.tap();
    stage = 'sandbox entry';
    await page.waitForURL(url => url.origin === base && url.searchParams.has('sandbox'), { waitUntil: 'domcontentloaded' });
    assert.deepEqual([...new URL(page.url()).searchParams.keys()], ['sandbox']);
    await ready();
    const touchWorld = () => page.touchscreen.tap(page.viewportSize().width * .4, page.viewportSize().height * .45);
    const press = async index => {
      await button(page, index, true);
      await frames(page);
      await button(page, index, false);
      await frames(page);
    };
    if (padFirst) await press(0);
    else if (desktop) await page.mouse.click(560, 300);
    else await touchWorld();
    const start = await expect('started', desktop ? 'keys' : padFirst ? 'pad' : 'touch');

    stage = 'movement';
    if (desktop) await page.keyboard.down('w');
    else await page.evaluate(() => window.testPad.axes[1] = -1);
    await page.waitForFunction(({x,z}) => {
      const s = window.__mobileTest.snapshot();
      return Math.hypot(s.x - x, s.z - z) > .5;
    }, start);
    if (desktop) {
      await page.keyboard.up('w');
      await expect('keyboard moved', 'keys');
    } else {
      await page.evaluate(() => window.testPad.axes[1] = 0);
      const moved = await expect('stick moved', 'pad');
      stage = 'trigger';
      await button(page, 7, true);
      await page.waitForFunction(n => window.__mobileTest.snapshot().casts > n, moved.casts);
      // A missing device can be observed through polling before any disconnect
      // event. The held spell must cancel, rather than firing on release.
      if (name === 'android') {
        await page.waitForFunction(() => window.__mobileTest.snapshot().holding);
        await page.evaluate(() => window.testPad.connected = false);
        const recovered = await expect('unplugged while charging', 'touch');
        assert(!recovered.holding && recovered.purple === 'idle', 'unplug fired or held Purple');
        await button(page, 7, false);
        await page.evaluate(() => window.testPad.connected = true);
        await press(0);
      }
      await button(page, 7, false);
      await page.waitForFunction(() => !window.__mobileTest.snapshot().holding);
      await expect('cast', 'pad');
      await press(9);
      await expect('paused', 'pad', true);
      await press(9);
      await expect('resumed', 'pad');
      await touchWorld();
      await expect('touch with idle pad', 'touch');
      await press(0);
      await expect('pad again', 'pad');
      await page.evaluate(() => window.testPad.axes[1] = -1);
      await frames(page);
      await touchWorld();
      await expect('touch takes over from a held stick', 'touch');
      await page.evaluate(() => window.testPad.axes[1] = 0);
      await frames(page);
      await press(0);
      await expect('pad after recentering', 'pad');
      if (padFirst) {
        stage = 'open pad spellbook';
        await press(8);
        await page.waitForFunction(() => window.lab.book.shown);
      }
      await page.evaluate(() => window.testPad.connected = false);
      const recovered = await expect(padFirst ? 'unplugged in spellbook' : 'unplugged', 'touch');
      assert(!recovered.padBook && !recovered.book, 'spellbook stayed open after disconnect');
      await page.locator('.tm-actions [data-action="pause"]').tap();
      await expect('touch pause', 'touch', true);
      await page.locator('#lobby button[data-do="resume"]').tap();
      await expect('touch resume', 'touch');
    }
    assert.deepEqual(errors, []);
    console.log('PASS', name);
  } catch (error) {
    console.error(name, stage, await snapshot(page).catch(() => page.url()), errors);
    throw error;
  } finally {
    await context.close();
  }
}

guard(chromium);
const server = localServer(dir);
let browser;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--mute-audio', '--disable-background-networking'],
  });
  for (const name of cases) await play(browser, base, name);
} finally {
  server.close();
  server.closeAllConnections();
  await browser?.close();
}
