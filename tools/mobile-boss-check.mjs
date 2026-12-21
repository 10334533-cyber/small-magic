// node tools/mobile-boss-check.mjs [shots/mobile-dist] [night|sun|desktop]
// Real local pages and browser touch events. Simulate the gamepad and
// force lethal hits to exercise the end states without any Patch connection.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, devices } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { localServer } from './serve.mjs';

guard(chromium);
const server = localServer(process.argv[2] || 'dist');
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-background-networking'] });
const landscape = { width: 932, height: 347 }, portrait = { width: 390, height: 730 };
async function check(which) {
  const desktop = which === 'desktop', night = which === 'night';
  const profile = desktop ? devices['Desktop Chrome'] : night ? devices['iPhone 15 Pro Max'] : devices['Pixel 7'];
  const page = await browser.newPage({ ...profile, viewport: desktop ? profile.viewport : night ? portrait : landscape, serviceWorkers: 'block' });
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 250)); });
  page.setDefaultTimeout(20000);
  const ready = () => page.waitForFunction(() => window.lab?.ready && window.__mobileTest, null, { timeout: 90000 });
  const shot = async label => {
    if (process.env.BOSS_SHOTS || label === 'failure') await page.screenshot({ path: 'shots/boss-' + which + '-' + label + '.png', scale: 'css' });
  };
  const tap = sel => page.locator(sel).tap();
  const wait = (fn, arg) => page.waitForFunction(fn, arg);
  const frames = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
  const hitTargets = async selectors => {
    const missed = await page.evaluate(selectors => [...document.querySelectorAll(selectors)].filter(el => {
      const r = el.getBoundingClientRect();
      return r.width < 43 || r.height < 43 || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }).map(el => el.id || el.textContent || el.getAttribute('aria-label')), selectors);
    assert.deepEqual(missed, [], 'touch target cropped or covered');
  };
  const state = () => page.evaluate(() => window.__mobileTest.snapshot());
  try {
    if (process.env.BOSS_WEBGL) await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
    await page.addInitScript(() => {
      window.__phonePreview = true;
      window.testPad = { id: 'Xbox 360 Controller', mapping: 'standard', index: 0, connected: false,
        axes: [0,0,0,0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
      navigator.getGamepads = () => [testPad.connected ? testPad : null];
    });
    if (desktop) {
      for (const id of ['', '=night']) {
        await page.goto(base + '?sandbox&boss' + id + '&level=easy');
        await ready();
        assert.equal(await page.locator('#touch-play,.tm-hud,html.mobile-device').count(), 0);
        assert.notEqual((await state()).quality, 'performance');
        assert(await page.evaluate(() => !!lab.bossHud && !!(lab.titanFight || lab.nightFight)));
        await page.mouse.click(440, 260);
        await wait(() => __mobileTest.snapshot().begun);
        assert.equal((await state()).device, 'keys');
      }
      assert.deepEqual(errors, []);
      console.log('desktop: both bosses, keyboard and original quality');
      return;
    }
    await page.goto(base);
    await ready();
    await tap('#lobby [data-do=bosses]');
    await page.locator('#bosses.on').waitFor();
    await page.waitForTimeout(600);
    await hitTargets('#bosses .card,#bosses .lv,#bosses .fight');
    await tap('#bosses .card[data-i="' + Number(night) + '"]');
    await tap('#bosses .lv[data-l=easy]');
    await shot('menu');
    await tap('#bosses .fight');
    await page.waitForURL(base + '?sandbox&boss' + (night ? '=night' : '') + '&level=easy');
    await ready();
    assert.equal((await state()).quality, 'performance');
    await page.touchscreen.tap(213, 225);
    await wait(() => window.lab.input.touch.active);
    assert.equal(await page.locator('.tm-actions [data-action=map],.tm-actions [data-action=reset]').count(), 0);
    assert.equal(await page.locator('#touch-guard').count(), Number(night));
    assert.equal(await page.locator('[data-quick]').count(), 6);
    await hitTargets('#touch-play button:not([hidden]),.tm-bar button,.tm-actions button');
    if (process.env.BOSS_WEBGL) assert.equal((await state()).physics, 'none');
    await tap('.tm-bar [data-action=book]');
    await wait(() => lab.book.pace < .2);
    assert.equal(await page.locator('.tm-grid [data-spell]').count(), night ? 8 : 9);
    const pick = night ? 'zenith' : 'time';
    await tap('.tm-grid [data-spell=' + pick + ']');
    await wait(key => __mobileTest.snapshot().spell === key, pick);
    assert.equal(await page.evaluate(() => localStorage.getItem('small-magic.touch.spells.1.six')), null);
    await tap('.tm-actions [data-action=pause]');
    await wait(() => __mobileTest.snapshot().paused);
    await tap('#lobby [data-do=resume]');
    await wait(() => !__mobileTest.snapshot().paused && lab.input.touch.active);
    await tap('[data-quick=vermilion]');
    await wait(() => __mobileTest.snapshot().spell === 'vermilion');
    await page.waitForFunction(() => lab.bossHud.met && !['enter','away'].includes(lab.nightFight?.state), null, { timeout: 60000 });
    console.log(which, 'entered, book, pause and resume passed');
    await frames();
    await shot('fight');
    await page.setViewportSize(night ? landscape : portrait);
    await frames();
    await hitTargets('#touch-play button:not([hidden]),.tm-bar button,.tm-actions button');
    await shot('rotated');
    if (night) {
      await tap('#touch-guard');
      await wait(() => lab.nightFight.guard.win > 0);
      assert(await page.evaluate(() => {
        const { guard } = lab.nightFight, hp = lab.bossHud.you;
        guard.hit(4, 'flick');
        return guard.win === 0 && lab.bossHud.you === hp;
      }), 'a parried projectile must consume the parry without damage');
      assert.equal(await page.evaluate(() => lab.nightFight.guard.up), false);
      const cdp = await page.context().newCDPSession(page);
      const { x,y,width,height } = await page.locator('#touch-guard').boundingBox();
      const guard = { x:x+width/2, y:y+height/2, id:1 };
      const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      const yaw = (await state()).yaw;
      await send('touchStart', guard);
      await wait(() => lab.nightFight.guard.up);
      await send('touchMove', { ...guard, x:guard.x-18 });
      await wait(start => Math.abs(lab.walker.yaw - start) > .01, yaw);
      assert(await page.evaluate(() => {
        const { guard } = lab.nightFight, n = guard.n, hp = lab.bossHud.you;
        guard.hit(12, 'moon');
        return n > 1 && guard.n === n - 1 && lab.bossHud.you === hp;
      }), 'a shielded hit must spend a layer, not health');
      await wait(() => Number(document.querySelector('#touch-guard b').textContent) === lab.nightFight.guard.n);
      await shot('guard');
      await send('touchEnd');
      await wait(() => !lab.nightFight.guard.up);
      console.log(which, 'tap parry, hold, turn and release passed');
    }
    await tap('#touch-cast');
    await wait(() => __mobileTest.snapshot().casts > 0 && lab.vermilion.left < lab.vermilion.clip);
    await tap('#touch-dash');
    await wait(() => lab.hop.left < lab.hop.most);
    await page.evaluate(() => { testPad.connected = true; });
    await frames(); // A newly plugged stick must be observed at rest first.
    await page.evaluate(() => { testPad.axes[0] = 1; });
    await wait(() => __mobileTest.snapshot().device === 'pad' && !lab.input.touch.active);
    await page.evaluate(() => { testPad.connected = false; });
    await wait(() => __mobileTest.snapshot().device === 'touch' && lab.input.touch.active);
    console.log(which, 'Vermilion, dash, pad and disconnect passed');
    await page.evaluate(() => lab.bossHud.hurt(10000, lab.walker.feet.clone(), 'moon'));
    await page.locator('.tm-end button').first().waitFor();
    await hitTargets('.tm-end button');
    await shot('fell');
    await tap('.tm-end button:first-child');
    await wait(() => lab.bossHud.you === 100 && lab.input.touch.active);
    assert.equal(await page.evaluate(() => lab.hop.left), 6);
    console.log(which, 'defeat and retry passed');
    {
      await page.waitForFunction(() => lab.bossHud.met && lab.nightFight?.state !== 'enter', null, { timeout: 60000 });
      // Erebus has a scripted final phase after his apparent death.
      if (night) await page.evaluate(() => lab.nightFight.again('final'));
      else await page.evaluate(() => lab.bossHud.hit(10000, 'vermilion', lab.walker.feet.clone()));
      await page.locator('.tm-end button').first().waitFor({ timeout: 45000 });
      await shot('win');
      await tap('.tm-end button:last-child');
      await page.waitForURL(base);
    }
    assert.deepEqual(errors, []);
    console.log(which, 'passed');
  } catch (err) {
    console.log(which, page.url(), errors.slice(0, 3), await state().catch(() => null));
    await shot('failure');
    throw err;
  } finally { await page.close(); }
}
try {
  for (const mode of process.argv[3] ? [process.argv[3]] : ['night','sun','desktop']) await check(mode);
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
}
