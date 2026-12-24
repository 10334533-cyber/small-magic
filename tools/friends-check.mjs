// Set FRIEND_HOST and FRIEND_GUEST to the private local playtest links, then
// node tools/friends-check.mjs. Optional FRIEND_QA is a screenshot directory.
// FRIEND_RECONNECT=1 also checks a fresh guest joining the damaged world.
// FRIEND_SUITE=spells, combat, shield, elements, stars, sky, gravity, clash or weave
// selects one focused check in place of the default movement / world run.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { isDeepStrictEqual as equal } from 'node:util';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const links = [process.env.FRIEND_HOST, process.env.FRIEND_GUEST];
assert(links.every(Boolean), 'Set FRIEND_HOST and FRIEND_GUEST');
const roles = ['host', 'guest'], pages = [], errors = [];
const out = process.env.FRIEND_QA;
if (out) mkdirSync(out, { recursive: true });
const both = fn => Promise.all(pages.map(fn));
const clean = text => String(text).replace(/(?:https?|wss?):\/\/\S+/gi, '[link]').replace(/[\w-]{32,}/g, '[private]');
const shots = label => out && both((p, i) => p.screenshot({
  path: join(out, label + '-' + roles[i] + '.png'), timeout: 10000,
}));
let stage = 'launch';
function step(label) {
  stage = label;
  console.log(label);
}

async function open(page, i) {
  const response = await page.goto(links[i], { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert(response.ok(), roles[i] + ' HTTP ' + response.status());
  const ready = await page.waitForFunction(() => window.lab?.ready ||
    document.querySelector('#loading.failed')?.textContent, null, { timeout: 150000 });
  assert.equal(await ready.jsonValue(), true, roles[i] + ' failed to load');
  assert.equal(await page.evaluate(() => lab.friends?.host), i === 0, roles[i] + ' seat');
  if (await page.locator('#title:not(.gone)').isVisible()) await page.mouse.click(500, 290);
}

async function paired() {
  await both(p => p.waitForFunction(() => lab.friends.ready && !document.hidden &&
    !lab.menu?.shown && lab.friends.avatar.remote && lab.wizard?.body.visible));
  assert.deepEqual(await both(p => p.evaluate(() => !!lab.vale && !!lab.spells)), [true, true]);
}

async function checkSparring() {
  const [host, guest] = pages;
  const waitFor = fn => both(p => p.waitForFunction(fn));
  async function shoot(page, key) {
    step('aim ' + key);
    await page.evaluate(k => { lab.friends.select(k); lab.third = false; }, key);
    await page.waitForFunction(k => lab.spells.cast.key === k && lab.spells.cooldown <= 0, key);
    await page.evaluate(() => {
      const { friends, walker } = lab;
      const d = friends.avatar.remote.feet.clone().sub(walker.feet);
      walker.yaw = Math.atan2(d.x, d.z);
      walker.pitch = Math.atan2(.6 - d.y, Math.hypot(d.x, d.z));
    });
    await sleep(250);
    await page.evaluate(() => lab.spells.press());
    if (key === 'purple') {
      await host.waitForFunction(() => lab.friends.caster.purple.phase === 'pin');
      await guest.waitForFunction(() => lab.purple.phase === 'pin');
    } else await sleep(220);
    await page.evaluate(() => lab.spells.release());
    await sleep(600);
  }
  await showFriend();
  await shoot(guest, 'vermilion');
  await guest.keyboard.press('g');
  await waitFor(() => !lab.friends.spar.on && lab.friends.spar.health[0].hp === 150);
  await host.keyboard.press('g');
  await waitFor(() => lab.friends.spar.on);
  await guest.keyboard.down('f');
  await waitFor(() => lab.friends.spar.health[1].guard);
  await sleep(640);
  await shots('shield');
  const fullWard = await guest.evaluate(() => lab.friends.spar.health[1].ward);
  await shoot(host, 'vermilion');
  await both(p => p.waitForFunction(ward => {
    const target = lab.friends.spar.health[1];
    return target.ward < ward && target.hp === 150;
  }, fullWard));
  await guest.keyboard.up('f');
  await shoot(guest, 'chains');
  await waitFor(() => lab.friends.spar.health[0].bound > 0);
  await shots('chains');
  for (let n = 0; n < 3; n++) await shoot(guest, 'vermilion');
  await waitFor(() => lab.friends.spar.health[0].hp <= 110);
  await shoot(guest, 'purple');
  await waitFor(() => lab.friends.spar.health[0].down > 0);
  await shots('fallen');
  await waitFor(() => lab.friends.spar.health[0].hp === 150 && lab.friends.spar.health[0].safe > 0);
  await shots('returned');
  const damage = await synced('sparring world');
  assert(damage.broken.length + damage.trees.length > 0);
  await host.keyboard.press('g');
  await waitFor(() => !lab.friends.spar.on);
}

async function checkSpells(initial) {
  const [host, guest] = pages;
  const phase = (key, value) => both((page, i) => page.waitForFunction(([key, value, local]) =>
    (local ? lab.spells : lab.friends.caster)[key].phase === value, [key, value, i]));
  const reset = async () => {
    await host.evaluate(() => lab.friends.reset());
    await synced('spell reset', initial);
  };
  async function select(key) {
    step('guest ' + key);
    await guest.evaluate(key => {
      lab.friends.select(key);
      lab.third = false;
      const w = lab.walker;
      w.yaw = Math.atan2(-31 - w.feet.x, -10 - w.feet.z);
      w.pitch = .12;
    }, key);
    await guest.waitForFunction(k => lab.spells.cast.key === k && lab.spells.cooldown <= 0, key);
    await sleep(300);
  }
  const press = () => guest.evaluate(() => lab.spells.press());
  const release = () => guest.evaluate(() => lab.spells.release());
  const tap = async () => { await press(); await sleep(180); await release(); };

  await select('lodestar');
  await press();
  await phase('lodestar', 'out');
  await sleep(750);
  await release();
  await phase('lodestar', 'after');
  await synced('blue');
  await reset();

  await select('cleave');
  await press();
  await guest.waitForFunction(() => lab.spells.cleave.phase === 'aim');
  await release();
  // The brush must sample a frame with the mouse up before the next stroke.
  await guest.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  step('draw cleave');
  await guest.evaluate(() => lab.spells.cleave.place(-.75, 0));
  await press();
  await guest.waitForFunction(() => lab.spells.cleave.phase === 'draw');
  await guest.evaluate(() => lab.spells.cleave.place(.75, 0));
  await guest.waitForFunction(() => lab.spells.cleave.charge > .4);
  await release();
  await guest.waitForFunction(() => lab.spells.cleave.laid);
  step('commit cleave');
  await press();
  await guest.waitForFunction(() => lab.spells.cleave.phase === 'draw');
  await release();
  await phase('cleave', 'strike');
  await sleep(1200);
  await synced('cleave');
  await reset();

  await select('domain');
  await press();
  await guest.waitForFunction(() => lab.spells.domain.phase === 'choose');
  await guest.keyboard.press('2');
  await phase('domain', 'hush');
  await release();
  await phase('domain', 'live');
  await sleep(1500);
  await shots('shrine');
  await phase('domain', 'idle');
  await synced('shrine');
  await reset();

  await select('nadir');
  await press();
  await phase('nadir', 'aloft');
  await release();
  await sleep(400);
  await tap();
  await phase('nadir', 'after');
  await sleep(2400);
  await synced('nadir');
  await reset();

  await select('rift');
  await guest.waitForFunction(() => lab.walker.grounded);
  await press();
  await sleep(1200);
  await release();
  await host.waitForFunction(() => lab.friends.caster.rift.phase === 'after');
  await sleep(2200);
  await shots('rift');
  await sleep(3000);
  const trench = await synced('rift');
  assert(!equal(trench.ground, initial.ground));
  await guest.goto('about:blank');
  await host.waitForFunction(() => !lab.friends.ready);
  await open(guest, 1);
  await paired();
  await synced('rift rejoin', trench);
  await reset();
}

async function checkBook() {
  step('shared spellbook and nine keys');
  const kept = () => both(p => p.evaluate(() => localStorage.getItem('small-magic.bar')));
  const original = await kept();
  await both(async (p, i) => {
    await p.keyboard.press(i ? '5' : '2');
    await p.waitForFunction(key => lab.spells.cast.key === key, i ? 'lodestar' : 'red');
    await p.keyboard.press('Tab');
    await p.waitForFunction(() => document.body.classList.contains('booked'));
    const names = await p.locator('#book .ent .nm').allTextContents();
    assert.equal(new Set(names).size, 22);
    for (const s of ['Time', 'Doom']) assert(!names.includes(s));
    for (const s of ["Zeus's Spear", 'Gaze', 'Constellation', 'Earth', 'Gather', 'Singularity', 'Tornado'])
      assert(names.includes(s), 'Missing spell ' + s);
    const study = await p.locator('#book .says').textContent();
    assert(study.includes(i ? 'Red' : 'Blue'), 'Missing fusion hint');
  });
  await sleep(450);
  await shots('book');
  await both(async p => {
    await p.keyboard.press('Tab');
    await p.waitForFunction(() => !document.body.classList.contains('booked'));
    await p.evaluate(() => lab.friends.select('earth'));
    await p.waitForFunction(() => lab.spells.cast.key === 'earth');
    assert.equal(await p.locator('#spells .row .spell').count(), 10);
  });
  assert.deepEqual(await kept(), original, 'shared bar overwrote the solo spell keys');
}

async function checkWorld(initial) {
  await checkBook();
  await walk(0);
  await walk(1);
  await showFriend();
  await cast('red', [[-31, -10], [22, 11]]);
  const red = await synced('simultaneous Red');
  assert(!equal(red, initial), 'Red did not affect either target');
  await cast('purple', [null, [-40, 25]]);
  const purple = await synced('guest Purple');
  assert(!equal(purple, red), 'Guest cast did not affect the host world');
  await shots('damage');
  await cast('explosion', [[-42, -22], null]);
  const damage = await synced('host Explosion');
  assert(damage.broken.length > 0, 'No structural damage');
  assert(!equal(damage.ground, initial.ground), 'No terrain damage');
  if (process.env.FRIEND_RECONNECT === '1') {
    step('guest reconnect');
    await pages[1].goto('about:blank');
    await pages[0].waitForFunction(() => !lab.friends.ready);
    await open(pages[1], 1);
    await paired();
    await synced('recovered world', damage);
  }
  assert.equal(await pages[1].evaluate(() => lab.friends.reset()), false, 'Guest reset was accepted');
  assert(equal(await pages[1].evaluate(snapshot), damage), 'Guest reset changed the world');
  assert.equal(await pages[0].evaluate(() => lab.friends.reset()), true, 'Host reset was rejected');
  await synced('host reset', initial);
  await paired();
  await shots('reset');
}

// Move just one player at a time. Mirroring the local player back to itself
// would otherwise look like working replication when both press W together.
async function walk(i) {
  step(roles[i] + ' walks');
  const player = pages[i], peer = pages[1 - i];
  const feet = () => player.evaluate(() => lab.walker.feet.toArray());
  const follows = point => peer.waitForFunction(([x, y, z]) => {
    const p = lab.friends.avatar.remote.feet;
    return Math.hypot(p.x - x, p.y - y, p.z - z) < .3;
  }, point);
  const start = await feet();
  await follows(start);
  await player.keyboard.down('w');
  try {
    await player.waitForFunction(([x, , z]) =>
      Math.hypot(lab.walker.feet.x - x, lab.walker.feet.z - z) > 1.25, start);
  } finally {
    await player.keyboard.up('w');
  }
  await player.waitForFunction(() => lab.walker.speed < .1);
  await follows(await feet());
}

async function showFriend() {
  await both(p => p.evaluate(() => {
    const { walker, friends } = lab;
    const d = friends.avatar.remote.feet.clone().sub(walker.feet);
    walker.yaw = Math.atan2(d.x, d.z);
    walker.pitch = Math.atan2(.45 - d.y, Math.hypot(d.x, d.z));
  }));
  await both(p => p.waitForFunction(() => document.getElementById('title')?.hidden ?? true));
  await sleep(250);
  await shots('walking');
}

// Aim at the shops in Bellbridge using the real camera. Each cast runs through
// press/release and the game's own cooldown, targeting, flight and damage code.
async function cast(key, targets) {
  step(key + ' charge');
  const effect = key === 'explosion' ? 'blast' : key;
  const casters = [0, 1].filter(i => targets[i]);
  await both((p, i) => p.evaluate(({ key, shoot, target: [x, z] }) => {
    const { walker, world, friends } = lab;
    lab.third = false;
    const dx = x - walker.feet.x, dz = z - walker.feet.z;
    walker.yaw = Math.atan2(dx, dz);
    walker.pitch = Math.atan2(walker.feet.y + 1.66 - world.ground(x, z) - .75, Math.hypot(dx, dz));
    if (shoot) friends.select(key);
  }, { key, shoot: !!targets[i], target: targets[i] ?? targets[1 - i] }));
  const each = fn => Promise.all(casters.map(i => fn(pages[i])));
  const phases = (phase, charging = false) => Promise.all(casters.flatMap(i =>
    pages.map((p, j) => p.waitForFunction(({ key, effect, phase, remote, charging }) => {
      const source = remote ? lab.friends.caster : lab;
      return source[effect].phase === phase && (!remote || !charging || source.active === key);
    }, { key, effect, phase, remote: i !== j, charging }))));
  await each(p => p.waitForFunction(k => lab.spells.cast.key === k && lab.spells.cooldown <= 0, key));
  await each(p => p.evaluate(() => lab.spells.press()));
  if (key === 'explosion') {
    await phases('gather', true);
    // Releasing a partially gathered Explosion cancels it.
    await phases('boom');
    await each(p => p.evaluate(() => lab.spells.release()));
    // Wait out the initial white flash and let the shockwave reach the trees.
    await pages[0].waitForFunction(() => lab.blast.memory().age >= .9);
    await shots(key);
    return;
  }
  await phases('pin', true);
  await shots(key + '-held');
  step(key + ' release');
  // Start both observers before releasing. A nearby Red impact is brief.
  await Promise.all([
    phases(key === 'red' ? 'burst' : 'after'),
    each(p => p.evaluate(() => lab.spells.release())),
  ]);
  await phases('idle');
}

function snapshot() {
  const { vale, world } = lab;
  const ground = [];
  // Include both Red impacts and the path of Purple west beyond the town.
  for (let z = -40; z <= 100; z += 2) {
    for (let x = -260; x <= 42; x += x < -64 ? 4 : 2) ground.push(world.ground(x, z));
  }
  return {
    broken: vale.destruction.snapshot().broken,
    trees: vale.vegetation.destroyedIds().sort((a, b) => a - b),
    ground,
  };
}

// Compare identities and individual heights, including on a late join. Give
// queued edits time to arrive and check that the matching state stays put.
async function synced(label, expected) {
  step(label);
  const end = Date.now() + 20000;
  let host, guest, last;
  do {
    [host, guest] = await both(p => p.evaluate(snapshot));
    if (equal(host, guest) && equal(host, last) && (!expected || equal(host, expected))) {
      assert(host.ground.every(Number.isFinite), 'Invalid terrain');
      console.log('matched', host.broken.length, 'broken parts,', host.trees.length, 'trees,', host.ground.length, 'heights');
      return host;
    }
    last = host;
    await sleep(450);
  } while (Date.now() < end);
  const diff = (a, b) => Object.keys(a).filter(k => !equal(a[k], b[k]));
  throw Error('World mismatch ' + JSON.stringify({
    peer: diff(host, guest), expected: expected && diff(host, expected),
    parts: [host.broken.length, guest.broken.length], trees: [host.trees.length, guest.trees.length],
    firstHeight: host.ground.findIndex((h, i) => h !== guest.ground[i]),
  }));
}

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: [
  '--mute-audio', '--disable-background-networking', '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
] });
const deadline = setTimeout(() => { console.error('Timed out during', stage); void browser.close(); }, 420000);
try {
  for (const role of roles) {
    const page = await browser.newPage({ viewport: { width: 1024, height: 576 }, serviceWorkers: 'block' });
    pages.push(page);
    page.setDefaultTimeout(30000);
    page.on('pageerror', e => errors.push(role + ' ' + clean(e.message)));
    page.on('console', m => {
      if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(role + ' ' + clean(m.text()).slice(0, 300));
    });
    // One foreground window per isolated seat, including during screenshots.
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await page.addInitScript(() => { navigator.getGamepads = () => []; });
  }
  step('loading host and guest');
  await both(open);
  step('pairing');
  await paired();
  const initial = await synced('intact Bellbridge');
  assert.equal(initial.broken.length + initial.trees.length, 0);
  const suite = process.env.FRIEND_SUITE;
  const context = { pages, both, step, shots, synced, initial };
  if (suite === 'combat') await checkSparring();
  else if (suite === 'spells') await checkSpells(initial);
  else if (suite === 'shield') {
    const { checkShield } = await import('./friends-check-shield.mjs');
    await checkShield(context);
  } else if (suite === 'elements') {
    const { checkElements } = await import('./friends-check-elements.mjs');
    await checkElements(context);
  } else if (suite === 'clash') {
    const { checkClash } = await import('./friends-check-clash.mjs');
    await checkClash(context);
  } else if (suite === 'weave') {
    const { checkWeave } = await import('./friends-check-weave.mjs');
    await checkWeave(context);
  } else if (['sky', 'stars', 'gravity'].includes(suite)) {
    const { checkNewSpells } = await import('./friends-new-spells.mjs');
    await checkNewSpells(suite, context);
  } else await checkWorld(initial);
  assert.deepEqual(await both(p => p.evaluate(() => lab.renderer.getContext().getError())), [0, 0]);
  assert.deepEqual(errors, []);
  console.log('PASS two-player Bellwater');
} catch (e) {
  process.exitCode = 1;
  console.error('FAIL', stage, clean(e.message), errors.slice(0, 4));
  await Promise.allSettled(pages.map(async (p, i) => {
    console.error(roles[i], await p.evaluate(() => ({
      loaded: !!window.lab?.ready, visible: !document.hidden, paired: !!window.lab?.friends?.ready,
      menu: window.lab?.menu?.page, cast: window.lab?.spells?.cast.key,
      local: [window.lab?.red?.phase, window.lab?.purple?.phase, window.lab?.blast?.phase],
      peer: window.lab?.friends?.caster?.active,
    })));
  }));
  if (out) await shots('failure').catch(() => {});
} finally {
  clearTimeout(deadline);
  await browser.close();
}
