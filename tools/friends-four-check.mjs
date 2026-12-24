// node tools/friends-four-check.mjs after a full local build. Uses four
// isolated Chrome contexts and an ephemeral loopback Friends room. The
// optional guest-to-guest combination check is enabled with --fusion.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { chromium, devices } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { friendsServer } from './friends-server.mjs';

const clean = s => String(s).replace(/(?:https?|wss?):\/\/\S+/gi, '[link]').replace(/[\w-]{32,}/g, '[private]');

// Keep this independent of the transport. The Patch harness can supply
// its own pages and invite flow, while using exactly the same play checks.
export async function checkFour({ pages, open, out = 'shots/four', fusion = false }) {
  assert.equal(pages.length, 4);
  const [host, first, second, last] = pages;
  if (out) mkdirSync(out, { recursive: true });
  const online = new Set();
  const each = fn => Promise.all([...online].map(i => fn(pages[i], i)));
  const wait = (fn, arg) => each(p => p.waitForFunction(fn, arg, { timeout: 45000 }));
  let stage = '';
  function step(s) { console.log(s); stage = s; }
  const shots = label => out && each((p, i) => p.screenshot({
    path: join(out, label + '-' + i + '.png'), timeout: 15000,
  }));
  async function enter(i) {
    step('open seat ' + i);
    await open(pages[i], i);
    online.add(i);
  }
  async function roster() {
    step('wizards present ' + [...online].join(', '));
    await each((p, mine) => p.waitForFunction(({ mine, ids }) => {
      const f = lab.friends;
      return f.ready && f.mine === mine && !document.hidden && !lab.menu?.shown &&
        [0, 1, 2, 3].every(i => {
          if (!ids.includes(i)) return !f.active(i);
          const seat = f.seats[i];
          return f.active(i) && seat?.walker && seat.kit &&
            (i === mine ? seat.walker === lab.walker : seat.model?.body.visible);
        }) &&
        new Set(ids.map(i => f.seats[i].walker)).size === ids.length &&
        new Set(ids.map(i => f.seats[i].model?.body)).size === ids.length &&
        new Set(ids.map(i => f.seats[i].kit.spells)).size === ids.length;
    }, { mine, ids: [...online] }, { timeout: 70000 }));
  }

  function snapshot() {
    const { world, vale } = lab;
    const ground = [];
    // Match the pair tests, including the Red blast near Bellbridge and
    // the lane west of town used for fighting.
    for (let z = -40; z <= 100; z += 2)
      for (let x = -260; x <= 42; x += x < -64 ? 4 : 2) ground.push(world.ground(x, z));
    return {
      broken: vale.destruction.snapshot().broken,
      trees: vale.vegetation.destroyedIds().sort((a, b) => a - b),
      ground,
    };
  }
  async function synced(label, expected) {
    step(label);
    const end = Date.now() + 30000;
    let data, last;
    do {
      data = await each(page => page.evaluate(snapshot));
      const world = data[0];
      if (data.every(v => equal(v, world)) && equal(last, world) && (!expected || equal(world, expected))) {
        assert(world.ground.every(Number.isFinite));
        console.log(online.size, 'seats matched', world.broken.length, 'parts,',
          world.trees.length, 'trees,', world.ground.length, 'heights');
        return world;
      }
      last = world;
      await sleep(500);
    } while (Date.now() < end);
    const ref = expected ?? data[0];
    throw Error('World mismatch ' + JSON.stringify(data.map((world, i) => ({
      seat: [...online][i], parts: world.broken.length, trees: world.trees.length,
      different: Object.keys(ref).filter(k => !equal(ref[k], world[k])),
      heightIndex: world.ground.findIndex((h, j) => h !== ref.ground[j]),
    }))));
  }
  async function graphics() {
    await each(async (page, i) => {
      const gl = await page.evaluate(() => {
        const g = lab.renderer.getContext();
        return [g.isContextLost(), g.getError()];
      });
      assert.deepEqual(gl, [false, 0], 'WebGL seat ' + i);
    });
  }
  async function select(i, key) {
    const page = pages[i];
    await page.evaluate(k => { lab.third = false; lab.friends.select(k); }, key);
    await wait(([i, key]) => {
      const { spells } = lab.friends.seats[i].kit;
      return spells.cast.key === key && (lab.friends.mine !== i || spells.cooldown <= 0);
    }, [i, key]);
  }
  async function aim(i, x, z, height) {
    await pages[i].evaluate(([x, z, height]) => {
      const { walker: w } = lab;
      w.yaw = Math.atan2(x - w.feet.x, z - w.feet.z);
      w.pitch = Math.atan2(w.feet.y + 1.66 - lab.world.ground(x, z) - height,
        Math.hypot(x - w.feet.x, z - w.feet.z));
    }, [x, z, height]);
    await sleep(350);
  }
  const press = page => page.evaluate(() => lab.spells.press());
  const release = page => page.evaluate(() => lab.spells.release());
  async function red(i) {
    await press(pages[i]);
    await wait(i => lab.friends.seats[i].kit.red.phase === 'pin', i);
    await release(pages[i]);
    await wait(i => lab.friends.seats[i].kit.red.phase === 'idle', i);
  }
  async function position(xz) {
    await each((p, i) => p.evaluate(([x, z]) => {
      lab.third = false;
      const w = lab.walker;
      w.place(x, z, x === -113 ? Math.PI / 2 : -Math.PI / 2);
      w.pitch = 0;
      lab.vale.resetCamera();
      lab.friends.travel();
    }, xz[i]));
    await wait(xz => lab.walker.grounded && xz.every(([x, z], i) => {
      const p = lab.friends.seats[i].walker.feet;
      return Math.hypot(p.x - x, p.z - z) < .3;
    }), xz);
    await sleep(300);
  }
  async function health() {
    const hp = await host.evaluate(() => lab.friends.spar.health.map(s => s.hp));
    await wait(hp => lab.friends.spar.health.every((s, i) => s.hp === hp[i]), hp);
    console.log('health', hp.join(' '));
    return hp;
  }
  async function frost(enabled) {
    await press(last);
    await wait(() => lab.friends.seats[3].kit.spells.cast.pour === 'frost');
    if (enabled) await host.waitForFunction(() => lab.friends.spar.health[1].hp < 150);
    else await sleep(480);
    await release(last);
    await wait(() => !lab.friends.seats[3].kit.spells.cast.pour);
    return health();
  }
  async function combine() {
    step('guest 2 fires Red through guest 3’s Blue');
    await position([[-108, 35], [-94, 36], [-90, 25], [-113, 25]]);
    await select(3, 'lodestar');
    await select(2, 'red');
    await last.evaluate(() => { lab.walker.pitch = -.36; });
    await sleep(300);
    await press(last);
    await wait(() => {
      const star = lab.friends.seats[3].kit.lodestar;
      return star.phase === 'out' && star.speed < 2 && star.centre.x > -82;
    });
    await second.evaluate(() => {
      const d = lab.friends.seats[3].kit.lodestar.centre.clone().sub(lab.camera.position);
      lab.walker.yaw = Math.atan2(d.x, d.z);
      lab.walker.pitch = Math.atan2(-d.y, Math.hypot(d.x, d.z));
    });
    await sleep(300);
    await press(second);
    await wait(() => lab.friends.seats[2].kit.red.phase === 'pin');
    await release(second);
    await wait(() => lab.friends.fusion.count === 1);
    await release(last);
    const events = await each(p => p.evaluate(() => {
      const { seq, by, p, d } = lab.friends.fusion.last;
      return { seq, by, p, d };
    }));
    assert(events.every(e => equal(e, events[0])), 'fusion differed across observers');
    assert.equal(events[0].by, 2);
    await shots('fusion');
    await wait(() => lab.friends.seats[2].kit.purple.phase === 'idle');
    await synced('fusion world');
  }

  try {
    for (const i of [0, 1, 2]) await enter(i);
    await roster();
    const pristine = await synced('initial Bellbridge');
    assert.equal(pristine.broken.length + pristine.trees.length, 0);

    step('host Red before a late arrival');
    await select(0, 'red');
    await aim(0, -31, -10, .75);
    await red(0);
    const town = await synced('damaged Bellbridge');
    assert(town.broken.length, 'Red should break part of the town');
    await enter(3);
    await roster();
    await synced('late join', town);
    await shots('all-four');

    // Three wizards stand abreast in an open meadow. The last guest looks
    // directly down the middle. A narrow beam reaches one, a blast all three.
    step('guest cannot enable friendly fire');
    await position([[-101, 21], [-101, 25], [-101, 29], [-113, 25]]);
    await select(3, 'frost');
    await aim(3, -101, 25, 1.1);
    await last.keyboard.press('g');
    assert.deepEqual(await frost(false), [150, 150, 150, 150]);
    assert((await each(p => p.evaluate(() => !lab.friends.spar.on))).every(Boolean));

    step('guest 3 targets guest 1 with Frost');
    await host.keyboard.press('g');
    await wait(() => lab.friends.spar.on);
    const direct = await frost(true);
    assert(direct[1] < 150 && direct[1] > 62);
    assert.deepEqual([direct[0], direct[2], direct[3]], [150, 150, 150]);
    await shots('spar');

    step('guest 3 hits all three other wizards with Red');
    await select(3, 'red');
    await aim(3, -101, 25, .8);
    await red(3);
    const area = await health();
    for (const i of [0, 1, 2]) {
      const loss = direct[i] - area[i];
      assert(loss > 0 && loss <= 62, 'unexpected Red loss at seat ' + i + ' (' + loss + ')');
    }
    assert.equal(area[3], 150);
    const damaged = await synced('four-player damage');
    assert(!equal(damaged.ground, town.ground), 'Red should leave a crater in the meadow');
    await graphics();

    step('seat 1 disconnects, other wizards keep playing');
    await first.goto('about:blank');
    online.delete(1);
    await roster();
    await wait(hp => lab.friends.spar.on && [0, 2, 3].every(i =>
      lab.friends.spar.health[i].hp === hp[i]), area);
    const start = await last.evaluate(() => lab.walker.feet.x);
    await last.keyboard.down('s');
    try { await last.waitForFunction(x => lab.walker.feet.x < x - 1, start); }
    finally { await last.keyboard.up('s'); }
    await last.waitForFunction(() => lab.walker.speed < .1);
    const moved = await last.evaluate(() => lab.walker.feet.x);
    await wait(x => Math.abs(lab.friends.seats[3].walker.feet.x - x) < .3, moved);
    await synced('three survivors', damaged);

    await enter(1);
    await roster();
    await synced('returning guest', damaged);
    const restored = await health();
    for (const i of [0, 2, 3]) assert.equal(restored[i], area[i], 'rejoin changed seat ' + i);
    assert.equal(await last.evaluate(() => lab.friends.reset()), false, 'guest reset was accepted');
    await synced('guest cannot reset', damaged);
    await host.keyboard.press('g');
    await wait(() => !lab.friends.spar.on);
    if (fusion) await combine();
    assert.equal(await host.evaluate(() => lab.friends.reset()), true);
    await synced('host reset', pristine);
    await roster();
    await graphics();
    await shots('reset');
  } catch (error) {
    console.error('Stage', stage);
    function details() {
      const f = window.lab?.friends;
      if (!f) return { loaded: !!window.lab?.ready };
      return {
        mine: f.mine, ready: f.ready, active: [0, 1, 2, 3].map(n => f.active(n)),
        spar: f.spar?.on, health: f.spar?.health.map(s => s.hp),
        players: f.seats.map(s => s && {
          pos: s.walker.feet.toArray().map(n => +n.toFixed(2)), visible: s.model?.body.visible,
          spell: s.kit.spells.cast.key, red: s.kit.red.phase, pour: s.kit.spells.cast.pour,
        }),
      };
    }
    await Promise.allSettled(pages.map(async (page, i) => {
      console.error('seat', i, await page.evaluate(details));
    }));
    await shots('failure')?.catch(() => {});
    throw error;
  }
}

export async function openFour(page, i, url, beforePlay) {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert(response.ok(), 'seat ' + i + ' HTTP ' + response.status());
  const ready = await page.waitForFunction(() => window.lab?.ready ||
    document.querySelector('#loading.failed')?.textContent, null, { timeout: 150000 });
  assert.equal(await ready.jsonValue(), true, 'load seat ' + i);
  if (await page.locator('#friends-welcome').isVisible()) {
    await beforePlay?.();
    await page.locator('#friends-welcome .play').click();
  } else if (await page.locator('#title:not(.gone)').isVisible()) await page.mouse.click(500, 290);
}

export async function withFourBrowsers(check, { patchHost = false, mixed = false } = {}) {
  guard(chromium);
  let browser, deadline;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
      '--mute-audio', '--disable-background-networking', '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    ] });
    deadline = setTimeout(() => { console.error('Four-seat deadline'); void browser.close(); }, 480000);
    const errors = [], pages = [];
    for (let i = 0; i < 4; i++) {
      // Seat 1 rejoins after destruction. Seat 2 casts Red into seat 3's Blue.
      const profile = mixed && i === 1 ? devices['iPhone 14 Pro Max landscape']
        : mixed && i === 2 ? devices['Pixel 7'] : { viewport: { width: 1024, height: 576 } };
      const page = await browser.newPage({ ...profile, serviceWorkers: 'block' });
      pages.push(page);
      page.setDefaultTimeout(45000);
      page.on('pageerror', e => errors.push(i + ' ' + clean(e.message)));
      page.on('crash', () => errors.push(i + ' renderer crashed'));
      page.on('console', m => {
        // This Chrome build reports Patch's experimental response header
        // on every iframe navigation, before any game code is executed.
        if (patchHost && m.text() === "Unrecognized Content-Security-Policy directive 'webrtc'.") return;
        if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico'))
          errors.push(i + ' ' + clean(m.text()).slice(0, 250));
      });
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      await page.addInitScript(() => { navigator.getGamepads = () => []; });
    }
    try {
      await check(pages);
    } catch (e) {
      console.error(errors.slice(0, 5));
      throw e;
    }
    assert.deepEqual(errors, []);
  } finally {
    clearTimeout(deadline);
    await browser?.close();
  }
}

async function run() {
  const room = friendsServer();
  try {
    room.server.listen(0, '127.0.0.1');
    await once(room.server, 'listening');
    const { host, guest, third, fourth } = room.links();
    const links = [host, guest, third, fourth];
    assert(links.every(Boolean));
    const open = (page, i) => openFour(page, i, links[i] + '&nosound&nopad&q=low');
    await withFourBrowsers(pages => checkFour({ pages, open, fusion: process.argv.includes('--fusion') }));
    console.log('PASS four-player Bellwater');
  } finally {
    room.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await run().catch(e => { console.error(clean(e.stack)); process.exitCode = 1; });
