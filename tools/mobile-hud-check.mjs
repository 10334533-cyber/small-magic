// node tools/mobile-hud-check.mjs [dist]
// Exercise the production touch layout, including drags outside the new banner.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, devices } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { localServer } from './serve.mjs';

guard(chromium);
const server = localServer(process.argv[2] || 'dist');
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
try {
  const page = await browser.newPage({ ...devices['iPhone 15 Pro Max'], serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(r.url()); });
  await page.addInitScript(() => { window.__phonePreview = true; });
  await page.goto('http://127.0.0.1:' + server.address().port + '/?sandbox');
  await page.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  await page.touchscreen.tap(180, 260);
  await page.waitForFunction(() => lab.input.touch.active);
  const cdp = await page.context().newCDPSession(page);
  const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: x === undefined ? [] : [{ id: 1, x, y }],
  });
  const expectCancel = value => page.waitForFunction(expected => {
    const root = document.querySelector('#touch-play');
    return root.classList.contains('casting') && root.classList.contains('cancelling') === expected;
  }, value, { timeout: 2000 });
  for (const [width, height, size] of [
    [390, 730, 1], [932, 347, 1], [320, 568, .8], [568, 320, 1.4],
    [720, 360, 1.4], [430, 852, 1.4], [1024, 768, 1.4],
  ]) {
    await page.setViewportSize({ width, height });
    for (const leftHanded of [false, true]) {
      const label = [width, height, size, leftHanded ? 'left' : 'right'].join('-');
      await page.evaluate(opts => lab.input.touch.configure(opts), { size, leftHanded });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const missed = await page.evaluate(() => {
        const controls = document.querySelectorAll('#touch-play button:not([hidden]),.tm-bar button,.tm-actions button');
        const row = document.querySelector('.tm-bar').getBoundingClientRect();
        return [...controls, document.querySelector('#touch-stick')].filter(el => {
          const r = el.getBoundingClientRect();
          if (el.closest('#touch-play') && r.left < row.right && r.right > row.left &&
              r.top < row.bottom && r.bottom > row.top) return true;
          if (el.id === 'touch-stick') return false;
          return r.width < 43 || r.height < 43 || r.left < 0 || r.top < 0 ||
            r.right > innerWidth || r.bottom > innerHeight ||
            !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }).map(el => el.id || el.getAttribute('aria-label'));
      });
      assert.deepEqual(missed, [], label + ' clipped controls');
      const cast = await page.locator('#touch-cast').boundingBox();
      await send('touchStart', cast.x + cast.width / 2, cast.y + cast.height / 2);
      const banner = page.locator('.touch-cancel');
      await banner.waitFor({ state: 'visible', timeout: 2500 });
      const r = await banner.boundingBox();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      assert(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= height, label);
      assert(r.width > r.height * 2, label + ' banner shape');
      if (process.env.HUD_SHOTS) await page.screenshot({ path: 'shots/hud-' + label + '.png', scale: 'css' });
      await send('touchMove', x, y);
      await expectCancel(true);
      await send('touchMove', x, y + Math.max(22, r.height / 2) + 9);
      await expectCancel(false);
      await send('touchMove', r.x + r.width * .83, y);
      await expectCancel(true);
      await send('touchEnd');
      assert(!await page.evaluate(() => lab.input.touch.casting), label + ' cancelled');
      console.log('PASS', label);
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
