// After a build: node tools/coop-patch-check.mjs [--sun] [--shots]
// Desktop host + touch Chrome guest. Exercise real menus, room redirects,
// transport, casting and retry. Only the hosted Rooms SDK and final damage
// are simulated. No external requests, Patch account or score writes.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, devices } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { mockPatch } from './friends-mock-patch.mjs';
import { localServer } from './serve.mjs';

guard(chromium);
const night = !process.argv.includes('--sun');
const boss = night ? 'night' : 'sun', name = night ? 'Erebus' : 'Hyperion';
const hp = night ? 3740 : 1700, level = 'normal';
const portrait = '/_patch/v1/pictures/cdn.patch.gg/pictures/sha256/ab/ab/' + 'ab'.repeat(32);
const guestName = night ? 'Guest 4821' : 'Ember';
const server = localServer(process.env.COOP_DIST || process.env.FRIENDS_DIST);
const mock = mockPatch({ latency: 35, drop: .08 });
const pages = [], errors = [];
const each = fn => Promise.all(pages.map(fn));
const check = (fn, arg) => each(p => p.waitForFunction(fn, arg));
const ready = p => p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
const invite = '#coop-hud .cp-copy', leave = '#coop-hud .cp-leave';
const shots = label => (label === 'failed' || process.argv.includes('--shots')) &&
  each((p, i) => p.screenshot({ path: 'shots/coop-patch/' + boss + '-' + label + '-' + i + '.jpg', scale: 'css' }));
let browser, stage, base;
function step(s) { stage = s; console.log(name, s); }

async function open(mobile, launch = null) {
  const p = await browser.newPage({
    serviceWorkers: 'block',
    ...(mobile ? devices['iPhone 14 Pro Max'] : {}),
    viewport: mobile ? { width: 932, height: 375 } : { width: 1120, height: 630 },
  });
  pages.push(p);
  p.setDefaultTimeout(25000);
  const label = mobile ? 'phone ' : 'PC ';
  p.on('pageerror', e => errors.push(label + e.message));
  p.on('console', m => {
    if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico'))
      errors.push(label + m.text().slice(0, 250) + ' ' + m.location().url.slice(base.length));
  });
  p.on('crash', () => errors.push(label + 'crash'));
  await p.route('**/*', r => r.request().url().startsWith(base) || /^(blob|data):/.test(r.request().url())
    ? r.continue() : r.abort());
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  // A fixture served only by the browser test. Room players carry no
  // picture by default, just like Patch. Check each direction of sharing.
  await p.route(new URL(portrait,base).href, r => r.fulfill({ path:'public/ui/constellation.webp', contentType:'image/webp' }));
  await mock.install(p, { name: mobile ? guestName : 'Rowan', launch,
    picture: mobile !== night ? portrait : null, guest: mobile && night });
  await p.goto(base + '?nosound&nopad&q=low', { waitUntil: 'domcontentloaded' });
  return p;
}

async function selectBoss(p, mobile) {
  const press = sel => p.locator(sel)[mobile ? 'tap' : 'click']();
  await ready(p);
  await press('#lobby [data-do=bosses]');
  await p.locator('#bosses.on').waitFor();
  // Clicking an already selected card on desktop immediately launches solo.
  const card = '#bosses .card[data-i="' + Number(night) + '"]';
  if (!await p.locator(card + '.at').count()) await press(card);
  await press('#bosses .lv[data-l=' + level + ']');
  assert.equal(await p.locator('#bosses .side > .name b').textContent(), name);
  assert(await p.locator('#bosses .fight').isEnabled());
}

async function enter(p, role) {
  await p.waitForURL(u => u.searchParams.get('coop') === role, { timeout: 120000 });
  await ready(p);
  const url = new URL(p.url());
  assert.equal(url.searchParams.get('boss'), boss);
  assert.equal(url.searchParams.get('level'), level);
  assert.equal(url.searchParams.has('room'), false);
  await p.locator('#coop-hud[data-phase=waiting] .cp-screen').waitFor();
  assert.equal(await p.locator('#coop-hud .cp-screen h1').textContent(), name);
  assert(await p.evaluate(night => !!lab.coop && !lab.friends && !lab.duel && !lab.versus &&
    (night ? !!lab.nightFight && !lab.titanFight : !!lab.titanFight && !lab.nightFight), night));
  // Supply a real score method. Merely omitting it could hide a regression.
  await p.evaluate(() => {
    window.scoreCalls = [];
    window.patch.score = async (key, value) => { scoreCalls.push({ key, value }); return value; };
  });
}

async function roster() {
  await each((p, i) => p.waitForFunction(([i, hp, guestName, night]) => {
    const c = lab.coop;
    return c.seat === i && c.data.phase === 'waiting' && c.data.maxBoss === hp &&
      c.data.players.length === 2 && c.data.players.every(p => p.ready && p.hp === 100) &&
      c.data.players[0].name === 'Rowan' && c.data.players[1].name === guestName && lab.bossHud.boss === hp &&
      [...document.querySelectorAll('.cp-seal img')].every((photo,j) =>
        j === (night ? 0 : 1) ? !photo.hidden && photo.naturalWidth > 0 : photo.hidden);
  }, [i, hp, guestName, night]));
}

async function test() {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/';
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
    '--mute-audio', '--disable-background-networking', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  ] });
  step('select boss from title and copy a private invitation');
  const host = await open(false);
  await selectBoss(host, false);
  assert.equal(mock.rooms.size, 0);
  await shots('menu');
  await host.locator('#bosses .together').click();
  await enter(host, 'host');
  assert(await host.locator('#coop-hud .cp-play').isHidden(), 'host cannot start alone');
  await host.locator(invite + ':enabled').click();
  await host.getByText('Link copied', { exact: true }).waitFor();
  assert.equal(mock.stats.invites, 1);
  assert.equal(mock.rooms.size, 1);
  const [room] = mock.rooms.values();
  assert.equal(room.mode, 'boss');
  assert.equal(room.max, 4);
  assert.equal(room.listed, false);
  assert.equal(room.data.maker, room.host);
  assert.equal(room.data.boss, boss);
  assert.equal(room.data.level, level);
  step('join on mobile through Patch launch, without a game URL shortcut');
  const phone = await open(true, room.code);
  await enter(phone, 'guest');
  assert(!new URL(phone.url()).search.includes(room.code));
  await roster();
  assert.equal(room.members.size, 2);
  assert(await phone.locator(invite).isHidden());
  assert(await phone.locator('#coop-hud .cp-play').isHidden());
  step('recover a guest connection in the same lobby');
  await mock.disconnect(phone);
  await host.waitForFunction(() => lab.coop.data.players.length === 1);
  await mock.reconnect(phone);
  await roster();
  await shots('waiting');
  step('start, use the touch spell bar and cast on the phone');
  await host.keyboard.press('Enter');
  await check(() => lab.coop.data.phase === 'fight');
  await host.waitForFunction(() => !!document.pointerLockElement);
  await phone.waitForFunction(() => lab.input.touch.active);
  assert.equal(await phone.locator('#touch-guard').count(), Number(night));
  await phone.locator('[data-quick=vermilion]').tap();
  await check(() => lab.coop.frames[1]?.hand === 'vermilion');
  await phone.waitForFunction(() => lab.spells.cooldown <= 0);
  await phone.locator('#touch-cast').tap();
  await phone.waitForFunction(() => lab.vermilion.left < lab.vermilion.clip);
  await host.waitForFunction(() => {
    const v = lab.coop.wizards.seats[1]?.kit.vermilion;
    return v && v.left < v.clip;
  });
  await check(() => lab.coop.data.target >= 0 && !document.querySelector('.cp-focus') &&
    !document.querySelector('.cp-fight').textContent.includes('Target ·'));
  await shots('fight');
  if (night) {
    step('hold the touch shield after the entrance ends on both screens');
    await each(p => p.waitForFunction(() => lab.nightFight.met && !['enter','away'].includes(lab.nightFight.state),
      null, { timeout: 60000 }));
    const { x, y, width, height } = await phone.locator('#touch-guard').boundingBox();
    const cdp = await phone.context().newCDPSession(phone);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2, id: 1 }],
    });
    try {
      await phone.waitForFunction(() => lab.nightFight.guard.up);
      await host.waitForFunction(() => lab.coop.wizards.seats[1]?.kit.shield?.up);
      await shots('guard');
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await phone.waitForFunction(() => !lab.nightFight.guard.up);
  }
  step('fast-forward to victory, verify solo results stay clean');
  await host.evaluate(night => {
    if (night) lab.nightFight.again('final');
    else for (let i = 0; i < 8; i++) lab.coop.harm(300, 'sun', lab.titan.chest);
  }, night);
  await check(() => lab.coop.data.phase === 'won' && lab.bossHud.boss === 0 &&
    document.querySelector('#coop-hud .cp-screen:not([hidden]) h1')?.textContent === 'Victory');
  // The rematch panel fades in after the boss's final animation.
  await check(() => {
    const panel = document.querySelector('#coop-hud .cp-screen');
    return panel && getComputedStyle(panel).visibility === 'visible' && +getComputedStyle(panel).opacity > .98;
  });
  await each(async (p, i) => {
    assert.deepEqual(await p.evaluate(() => window.scoreCalls), []);
    assert(await p.evaluate(boss => lab.wonIn < 0 && !localStorage.getItem('small-magic.boss.' + boss + '.normal') &&
      !(window.__smEvents ?? []).some(e => ['boss_started', 'boss_ended'].includes(e.name)), boss));
    const attempts = await p.evaluate(() => (window.__smEvents ?? []).filter(
      e => ['coop_boss_started', 'coop_boss_ended'].includes(e.name)));
    assert.deepEqual(attempts.map(e => e.name), i ? [] : ['coop_boss_started', 'coop_boss_ended']);
    if (!i) assert.equal(attempts[1].props.result, 'won');
    for (const { props } of attempts) {
      assert.equal(props.boss, boss);
      assert.equal(props.level, level);
      assert.equal(props.players, 2);
      assert.doesNotMatch(JSON.stringify(props), /https?:|Rowan|Ember|Guest 4821|_patch\/v1|qa-\d|ROOM[A-Z]{2}/);
    }
  });
  await shots('victory');
  step('retry in the same room, then return the party to the lobby');
  await host.locator('#coop-hud .cp-play').click();
  await roster();
  assert.equal(mock.rooms.get(room.code), room);
  assert.equal(room.members.size, 2);
  await check(() => !!window.scoreCalls && !lab.menu?.shown && !document.pointerLockElement);
  assert(mock.stats.streams > 0 && mock.stats.dropped > 0, 'test must exercise pose loss');
  await host.locator('#coop-hud .cp-play').click();
  await check(() => lab.coop.data.phase === 'fight');
  await host.keyboard.press('p');
  await host.locator('#lobby [data-do=endAttempt]').click();
  await host.locator('#lobby [data-do=confirmLobby]').click();
  await roster();
  await check(() => !lab.menu?.shown && !document.pointerLockElement);
  step('leave on mobile and play the same boss solo');
  await phone.locator(leave).tap();
  await phone.waitForURL(u => !u.searchParams.has('coop') && !u.searchParams.has('sandbox'));
  await host.waitForFunction(() => lab.coop.data.players.length === 1);
  await selectBoss(phone, true);
  await shots('solo-menu');
  await phone.locator('#bosses .fight').tap();
  await phone.waitForURL(u => u.searchParams.has('boss') && !u.searchParams.has('coop'));
  await ready(phone);
  assert(await phone.evaluate(night => !lab.coop && !lab.friends && !!lab.bossHud &&
    lab.bossHud.boss === (night ? 2200 : 1000), night));
  assert.equal(room.members.size, 1);
  assert.equal(mock.rooms.size, 1);
  assert(mock.stats.sent > 0 && mock.stats.maxBytes <= 16384 && mock.stats.maxStream <= 1024);
  assert.deepEqual(mock.stats.errors, []);
  assert.deepEqual(errors, []);
  console.log('PASS', name, 'mock Patch co-op');
}

try {
  await test();
} catch (e) {
  console.error(stage, e.stack, errors.slice(0, 6));
  await each(async p => console.error(p.url(), await p.evaluate(() => ({
    ready: window.lab?.ready, seat: window.lab?.coop?.seat, data: window.lab?.coop?.data,
    boss: window.lab?.bossHud?.boss, lock: !!document.pointerLockElement,
    hud: document.querySelector('#coop-hud')?.innerText.slice(0, 260),
    lobby: document.querySelector('#lobby')?.innerText.slice(0, 160),
  })).catch(() => 'navigating')));
  await shots('failed').catch(() => {});
  process.exitCode = 1;
} finally {
  console.log(mock.stats);
  await browser?.close();
  server.close();
  server.closeAllConnections();
}
