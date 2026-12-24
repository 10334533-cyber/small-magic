// node tools/friends-mobile-check.mjs [--host|--guest] after a local build.
// Desktop Chrome and touch-enabled Chrome with an iPhone 14 Pro Max viewport.
// The Rooms API is local. Exercise real touch input, not iPhone GPU performance.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { chromium, devices } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { mockPatch } from './friends-mock-patch.mjs';
import { localServer } from './serve.mjs';

guard(chromium);
const server = localServer(process.env.FRIENDS_DIST);
const device = devices['iPhone 14 Pro Max'];
const landscape = { width: device.screen.height, height: device.screen.width };
const pause = '.tm-actions [data-action="pause"]';
const resume = '#lobby [data-do="resume"]';
const reset = '.tm-actions [data-action="reset"]';
const toggle = '#friend-hud .pause .toggle';
const cast = '#touch-cast';
const shield = '#touch-guard';

async function rotate(page, viewport) {
  await page.setViewportSize(viewport);
  await page.waitForFunction(({ width, height }) =>
    innerWidth === width && innerHeight === height && visualViewport.scale === 1, viewport);
  await sleep(300);
}

async function check(browser, mobile) {
  const role = mobile ? 'guest' : 'host';
  const out = 'shots/friends-mobile/' + role + '-';
  const log = stage => console.log('Phone ' + role + ' · ' + stage);
  const mock = mockPatch({ latency: 35, drop: .08 });
  const pages = [], errors = [];
  const both = fn => Promise.all(pages.map(fn));
  const wait = (fn, arg) => both(p => p.waitForFunction(fn, arg));
  let cdp;
  try {
    for (const i of [0, 1]) {
      log('launch ' + (i === mobile ? 'touch' : 'desktop'));
      const page = await browser.newPage({
        serviceWorkers: 'block',
        ...(i === mobile ? device : { viewport: { width: 1024, height: 576 } }),
      });
      pages.push(page);
      page.setDefaultTimeout(20000);
      page.on('pageerror', e => errors.push(i + ' ' + e.message));
      page.on('crash', () => errors.push(i + ' renderer crashed'));
      page.on('console', m => {
        if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico'))
          errors.push(i + ' ' + m.text().slice(0, 240));
      });
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      if (i === mobile) cdp = session;
      await page.addInitScript(() => {
        navigator.getGamepads = () => [];
        window.locks = 0;
        document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) window.locks++; });
      });
      await mock.install(page, { name: i === mobile ? 'Ember' : 'Rowan' });
      const [code] = mock.rooms.keys();
      if (i) assert(code, 'host did not create a room');
      const base = 'http://127.0.0.1:' + server.address().port + '/?sandbox&nosound&nopad&q=low&friends=';
      const response = await page.goto(base + (i ? 'guest#friends=' + code : 'host'), { waitUntil: 'domcontentloaded' });
      assert(response.ok());
      await page.waitForFunction(() => window.lab?.ready || document.querySelector('#loading.failed'), null, { timeout: 120000 });
      assert(await page.evaluate(() => window.lab?.ready), 'Loading failed');
      if (i === 0) {
        const panel = page.locator('#friends-welcome');
        await panel.locator('.copy:enabled').waitFor();
        // Browsers can silently ignore a correctly bundled SVG with the wrong MIME type.
        for (const selector of ['.copy', '.play']) {
          const decoded = await panel.locator(selector).evaluate(async button => {
            const src = getComputedStyle(button).backgroundImage.match(/^url\("(.*)"\)$/)?.[1];
            if (!src) return false;
            const image = new Image();
            image.src = src;
            return image.decode().then(() => true, () => false);
          });
          if (!decoded) errors.push('Missing invitation artwork ' + selector);
        }
        const use = selector => panel.locator(selector)[i === mobile ? 'tap' : 'click']();
        await page.screenshot({ path: out + 'invite.png', scale: 'css' });
        if (i === mobile) {
          await rotate(page, landscape);
          await page.screenshot({ path: out + 'invite-landscape.png', scale: 'css' });
          await rotate(page, device.viewport);
        }
        await use('.copy');
        await panel.getByText('Link copied', { exact: true }).waitFor();
        await use('.play');
      } else if (i === mobile) {
        if (!await page.locator(cast).isVisible()) await page.touchscreen.tap(215, 370);
      } else if (await page.locator('#title:not(.gone)').isVisible()) await page.mouse.click(500, 290);
      await page.waitForFunction(i => lab.friends?.mine === i && lab.friends.players.some(p => p.seat === i), i);
    }
    const phone = pages[mobile], desk = pages[1 - mobile];
    const tap = selector => phone.locator(selector).first().tap();
    const shot = name => phone.screenshot({ path: out + name + '.png', scale: 'css' });
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    async function point(selector) {
      const el = phone.locator(selector);
      await el.waitFor({ state: 'visible' });
      const box = await el.boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      assert(await el.evaluate((n, p) => n.contains(document.elementFromPoint(p.x, p.y)), { x, y }),
        selector + ' obscured at ' + [x, y]);
      return { x, y, id: 1 };
    }
    const playing = () => phone.waitForFunction(() => ['title', 'lobby'].every(id => {
      const el = document.getElementById(id);
      return !el || el.hidden || +getComputedStyle(el).opacity === 0;
    }));
    async function checkHud(name) {
      await playing();
      await point(cast);
      await point(shield);
      await shot(name);
      const status = await phone.evaluate(() => {
        const hud = document.querySelector('#friend-hud .spar').getBoundingClientRect();
        const obstructed = [...document.querySelectorAll('.tm-actions button,.tm-bar button')].some(el => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.left < hud.right && r.right > hud.left && r.top < hud.bottom && r.bottom > hud.top;
        });
        return { obstructed, shown: hud.width > 0, keyboard: !!document.querySelector('#friend-hud .mode kbd')?.offsetWidth };
      });
      if (status.obstructed || status.keyboard || !status.shown)
        errors.push(name + ' HUD: ' + JSON.stringify(status));
    }
    await wait(() => {
      const f = lab.friends;
      return f.ready && !lab.menu?.shown && f.players.length === 2 && f.active(0) && f.active(1) &&
        f.seats[1 - f.mine]?.model.body.visible && !f.spar.on;
    });
    await playing();
    await point(cast);
    assert(await phone.locator(shield).isHidden());
    assert.equal(await phone.locator(reset).isVisible(), mobile === 0);
    assert(await desk.locator(cast).isHidden());
    await shot('portrait');
    log('touch movement replicated on desktop');
    const start = await phone.evaluate(() => [lab.walker.feet.x, lab.walker.feet.z]);
    const stick = { id: 1, x: device.viewport.width * .16, y: device.viewport.height * .68 };
    await touch('touchStart', stick);
    try {
      await touch('touchMove', { ...stick, y: stick.y - 68 });
      await wait(([i, x, z]) => {
        const p = lab.friends.seats[i].walker.feet;
        return Math.hypot(p.x - x, p.z - z) > 1;
      }, [mobile, ...start]);
    } finally { await touch('touchEnd'); }
    async function pausePhone(label) {
      await tap(pause);
      await phone.locator(resume).waitFor();
      await phone.locator('#friend-hud .pause').waitFor();
      await phone.waitForFunction(() => document.querySelectorAll('#friend-hud .pause .member:not([hidden])').length === 2 &&
        getComputedStyle(document.querySelector('#lobby .col')).opacity === '1');
      assert.equal(await phone.locator(toggle).isVisible(), mobile === 0);
      await shot(label);
    }
    log('pause and friendly fire');
    await pausePhone('portrait-pause');
    if (!mobile) await tap(toggle);
    await tap(resume);
    if (mobile) await desk.keyboard.press('g');
    await wait(() => lab.friends.spar.on && !lab.menu?.shown);
    await checkHud('portrait-armed');
    log('travel map shows desktop friend');
    await tap('.tm-actions [data-action="map"]');
    await phone.waitForFunction(() => document.querySelector('#sandbox-travel .st-art')?.naturalWidth > 0 &&
      document.querySelector('#sandbox-travel .st-friend:not([hidden]) span')?.textContent === 'Rowan');
    assert(await phone.locator('#sandbox-travel .st-switch').isHidden());
    await sleep(400);
    await shot('map');
    await tap('#sandbox-travel [data-stop="copper"]');
    await wait(i => {
      const p = lab.friends.seats[i].walker.feet;
      return Math.hypot(p.x + 202, p.z + 156) < 50;
    }, mobile);
    await rotate(phone, landscape);
    await checkHud('landscape');
    await pausePhone('landscape-pause');
    await tap(resume);
    await wait(() => !lab.menu?.shown);
    await playing();
    await tap('.tm-bar [data-action="book"]');
    await phone.locator('.tm-backdrop:not([hidden])').waitFor();
    assert.equal(await phone.locator('.tm-backdrop button[data-spell="time"]').count(), 0);
    await shot('spells');
    await tap('.tm-backdrop button[data-spell="constellation"]');
    await point('#touch-great');
    await point(shield);
    await shot('constellation');
    await tap('.tm-bar [data-action="book"]');
    await tap('.tm-backdrop button[data-spell="red"]');
    await wait(i => lab.friends.seats[i].kit.spells.cast.key === 'red', mobile);
    assert(await phone.locator('#touch-great').isHidden());

    // Stage an unobstructed lane and aim both cameras. All phone movement,
    // spell selection, casting, guard and counter still use the touch surface.
    async function face() {
      await both((page, i) => page.evaluate(i => {
        lab.third = false;
        lab.walker.place(i ? -101 : -113, 25, i ? -Math.PI / 2 : Math.PI / 2);
        lab.walker.pitch = 0;
        lab.vale.resetCamera();
        lab.friends.travel();
      }, i));
      await wait(() => lab.walker.grounded && [-113, -101].every((x, i) => {
        const p = lab.friends.seats[i].walker.feet;
        return Math.hypot(p.x - x, p.z - 25) < .3;
      }));
      await both(p => p.evaluate(() => {
        const { walker, friends } = lab;
        const d = friends.seats[1 - friends.mine].walker.feet.clone().sub(walker.feet);
        walker.yaw = Math.atan2(d.x, d.z);
        walker.pitch = Math.atan2(.59 - d.y, Math.hypot(d.x, d.z));
      }));
      await sleep(350);
    }
    log('block desktop Chains and return damage on touch release');
    await face();
    await desk.evaluate(() => lab.friends.select('chains'));
    await desk.waitForFunction(() => lab.spells.cast.key === 'chains' && !lab.spells.cooldown);
    await touch('touchStart', await point(shield));
    try {
      await wait(i => lab.friends.spar.health[i].guard, mobile);
      await sleep(500);
      await desk.evaluate(() => lab.spells.press());
      try {
        await wait(i => {
          const s = lab.friends.spar.health[i];
          return s.stored > 0 && !s.bound && s.ward === 72 && s.hp === 150;
        }, mobile);
      } finally { await desk.evaluate(() => lab.spells.release()); }
      await shot('guard');
    } finally { await touch('touchEnd'); }
    await wait(i => !lab.friends.spar.health[i].guard && lab.friends.spar.health[1 - i].hp < 150, mobile);
    log('touch cast replicated on desktop');
    await face();
    function ground() {
      const heights = [];
      for (let x = -121; x <= -93; x += 2)
        for (let z = 15; z <= 35; z += 2) heights.push(lab.world.ground(x, z));
      return heights;
    }
    const before = await desk.evaluate(ground);
    assert.deepEqual(await phone.evaluate(ground), before);
    const hp = await desk.evaluate(() => lab.friends.spar.health[lab.friends.mine].hp);
    await phone.waitForFunction(() => !lab.spells.cooldown && lab.spells.cast.key === 'red');
    await touch('touchStart', await point(cast));
    try {
      await wait(i => lab.friends.seats[i].kit.red.phase === 'pin', mobile);
      await shot('cast');
    } finally { await touch('touchEnd'); }
    await wait(([i, hp]) => lab.friends.seats[i].kit.red.phase === 'idle' && lab.friends.spar.health[1 - i].hp < hp, [mobile, hp]);
    const crater = await desk.evaluate(ground);
    assert.notDeepEqual(crater, before, 'Red left no crater');
    assert.deepEqual(await phone.evaluate(ground), crater, 'crater differs across peers');
    log('Red crater matched across ' + crater.length + ' terrain samples');
    await rotate(phone, device.viewport);
    await checkHud('return');
    if (!mobile) {
      log('host confirms a shared reset');
      await tap(reset);
      await phone.locator(reset + '.tm-confirm').waitFor();
      await tap(reset);
      await wait(() => lab.friends.spar.health.every(s => s.hp === 150 && s.ward === 84));
      await both(async page => assert.deepEqual(await page.evaluate(ground), before));
    }
    assert.equal(await phone.evaluate(() => window.locks), 0);
    await both(async page => {
      const gl = await page.evaluate(() => {
        const g = lab.renderer.getContext();
        return [g.isContextLost(), g.getError()];
      });
      assert.deepEqual(gl, [false, 0]);
    });
    if (mobile) {
      log('desktop host departure');
      await desk.close();
      await phone.locator('#friend-hud .ended button').waitFor();
      await phone.locator(cast).waitFor({ state: 'hidden' });
      await phone.locator('.tm-hud').waitFor({ state: 'hidden' });
      await shot('host-left');
      await tap('#friend-hud .ended button');
      await phone.waitForURL(url => url.searchParams.has('sandbox') && !url.searchParams.has('friends'));
      await phone.waitForFunction(() => window.lab?.ready && !lab.friends && !document.querySelector('#friend-hud'), null, { timeout: 90000 });
      log('touch guest returned to solo');
    }
    assert.deepEqual(mock.stats.errors, []);
    assert(mock.stats.sent > 0 && mock.stats.streams > 0 && mock.stats.invites === 1);
    assert.deepEqual(errors, []);
    log('PASS');
  } catch (e) {
    console.error(errors.slice(0, 5));
    await Promise.allSettled(pages.map(async (page, i) => {
      await page.screenshot({ path: out + 'failure-' + i + '.png', scale: 'css', timeout: 5000 });
      console.error(i, await page.evaluate(() => {
        const f = window.lab?.friends;
        return { ready: f?.ready, mine: f?.mine, menu: window.lab?.menu?.page,
          fire: f?.spar.on, health: f?.spar.health.slice(0, 2).map(s => [s.hp, s.ward, s.guard, s.stored]),
          red: f?.seats.slice(0, 2).map(s => s?.kit.red.phase), spell: window.lab?.spells.cast.key };
      }));
    }));
    throw e;
  } finally {
    await both(page => page.close());
  }
}

let browser;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
    '--mute-audio', '--disable-background-networking', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  ] });
  const roles = { '--guest': [1], '--host': [0] };
  for (const seat of roles[process.argv[2]] ?? [1, 0]) await check(browser, seat);
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
}
