// With tools/rig.mjs --friends (a local Patch game host and stand-in parent) running,
// test the real room SDK, from title to invite and three new browsers.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { withFourBrowsers } from './friends-four-check.mjs';

const out = 'shots/room';
mkdirSync(out, { recursive: true });
const home = 'http://localhost:5551/abcdefabcdefabcdefabcdefabcdefab/';
const flags = 'nosound&nopad&q=low';
const shot = (p, name) => p.screenshot({ path: out + '/' + name + '.png' });
const action = (f, name) => f.locator('#lobby [data-do="' + name + '"]');
async function open(p, url) {
  await p.goto(url + (url.includes('?') ? '&' : '?') + flags, { waitUntil: 'domcontentloaded' });
  const frame = await (await p.waitForSelector('#game')).contentFrame();
  await frame.waitForURL(/games\.localhost/);
  return frame;
}
async function enter(p, f, role) {
  await f.waitForURL(u => u.searchParams.get('friends') === role, { timeout: 75000 });
  await f.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  assert.equal(await f.locator('#title:not(.gone)').isVisible(), false, 'no extra click to begin');
  await f.waitForFunction(() => lab.friends?.players.length || document.querySelector('#friend-hud .ended:not([hidden])'));
  assert(await f.evaluate(() => lab.friends.players.length > 0),
    await f.locator('#friend-hud .ended').textContent());
}
await withFourBrowsers(async pages => {
  const [host] = pages;
  const frames = [];
  let stage = 'title';
  try {
    const f = frames[0] = await open(host, home);
    await action(f, 'openFriends').waitFor();
    await sleep(600);
    await shot(host, 'title');
    console.log('Patch title loaded');
    if (process.argv.includes('--solo')) {
      stage = 'solo pause';
      await action(f, 'sandbox').click();
      await f.waitForURL(u => u.searchParams.has('sandbox'));
      await f.waitForFunction(() => window.lab?.ready && !lab.friends);
      if (await f.locator('#title:not(.gone)').isVisible()) await host.mouse.click(510, 280);
      await host.keyboard.press('p');
      await action(f, 'openFriends').waitFor();
      await shot(host, 'solo');
    }
    stage = 'create room';
    await action(f, 'openFriends').click();
    const solo = process.argv.includes('--solo');
    if (solo) {
      await action(f, 'hostFriends').waitFor();
      await shot(host, 'reset-confirm');
      await action(f, 'hostFriends').click();
    }
    stage = 'invite';
    const panel = f.locator('#friends-welcome');
    await panel.waitFor();
    const copy = panel.locator('.copy');
    await copy.waitFor();
    await f.waitForFunction(() => document.querySelector('#friends-welcome .copy')?.disabled === false);
    await shot(host, 'opening');
    await copy.click();
    // The stand-in parent always returns copied:false with its real link.
    const field = panel.locator('.link');
    await field.waitFor();
    const url = await field.inputValue();
    assert(url.startsWith(home + '?room='));
    console.log('created, copied room invitation, world ready:', await f.evaluate(() => !!window.lab?.ready));
    await shot(host, 'invite');
    await enter(host, f, 'host');
    assert.equal(await panel.locator('.seat').count(), 4);
    assert.equal(await panel.locator('.joined').count(), 1);
    assert.equal(await panel.locator('.fire').getAttribute('aria-checked'), 'false');
    await panel.locator('.fire').click();
    await f.waitForFunction(() => document.querySelector('#friends-welcome .fire').getAttribute('aria-checked') === 'true');
    await shot(host, 'create');
    const play = async () => {
      await panel.locator('.play').click();
      await panel.waitFor({ state: 'detached' });
      await f.waitForFunction(() => !lab.menu?.shown);
      console.log('host entered world');
    };
    if (!solo) {
      await play();
      await host.keyboard.press('p');
      await f.locator('#friend-hud .pause button').first().click();
      const again = f.locator('#friend-hud .invite-url');
      await again.waitFor();
      assert.equal(await again.inputValue(), url);
      await host.keyboard.press('p');
      await f.waitForFunction(() => !lab.menu?.shown);
    }
    for (let i = 1; i < pages.length; i++) {
      stage = 'cold invite ' + i;
      const page = pages[i];
      const guest = frames[i] = await open(page, url);
      await enter(page, guest, 'guest');
      await Promise.all(frames.map(frame => frame.waitForFunction(n => lab.friends.ready &&
        lab.friends.players.length === n && lab.friends.seats.filter(Boolean).length === n, i + 1)));
      await Promise.all(frames.map(frame => frame.waitForFunction(() => lab.friends.spar.on)));
      if (solo) {
        await f.waitForFunction(n => document.querySelectorAll('#friends-welcome .joined').length === n, i + 1);
        await shot(host, 'waiting-' + i);
      }
      console.log('other seat joined via title', i);
    }
    stage = 'four wizards';
    const lists = await Promise.all(frames.map(frame => frame.evaluate(() => lab.friends.players.map(p => p.name))));
    for (const names of lists) assert.deepEqual(names, lists[0]);
    if (solo) {
      assert.deepEqual(await panel.locator('bdi').allTextContents(), lists[0]);
      assert(await copy.isDisabled());
      await play();
    }
    await shot(host, 'four');
    await host.keyboard.press('m');
    await f.waitForFunction(() => document.querySelectorAll('.st-friend:not([hidden])').length === 3);
    await sleep(420);
    await shot(host, 'map');
    const labels = await f.locator('.st-friend:not([hidden]) span:not([hidden])').allTextContents();
    assert.deepEqual(labels.sort(), lists[0].slice(1).sort());
    await host.keyboard.press('m');
    await sleep(600);
    stage = 'sparring';
    await host.keyboard.press('g');
    await Promise.all(frames.map(frame => frame.waitForFunction(() => !lab.friends.spar.on)));
    await host.keyboard.press('g');
    await Promise.all(frames.map(frame => frame.waitForFunction(() => lab.friends.spar.on)));
    await pages[3].keyboard.down('f');
    await Promise.all(frames.map(frame => frame.waitForFunction(() => lab.friends.spar.health[3].guard)));
    await pages[3].keyboard.up('f');
    await Promise.all(frames.map(frame => frame.waitForFunction(() => !lab.friends.spar.health[3].guard)));
    console.log('map and shields passed');
    stage = 'fifth guest';
    const extra = await host.context().browser().newPage({ viewport: { width: 1024, height: 576 } });
    try {
      const fifth = await open(extra, url);
      await fifth.waitForFunction(() => window.lab?.net?.state.why === 'room_full');
      await fifth.locator('#lobby').getByText(/That room is full/).first().waitFor();
      await shot(extra, 'full');
      for (const p of frames) assert.equal(await p.evaluate(() => lab.friends.players.length), 4);
      console.log('fifth player received room full, party still intact');
    } finally { await extra.close(); }
    stage = 'host departure';
    await host.close();
    await Promise.all(frames.slice(1).map(g => g.locator('#friend-hud .ended button').waitFor()));
    await shot(pages[1], 'departed');
    stage = 'return to solo';
    await frames[1].locator('#friend-hud .ended button').click();
    await frames[1].waitForURL(u => u.searchParams.has('sandbox') && !u.searchParams.has('friends'));
    await frames[1].waitForFunction(() => window.lab?.ready && !lab.friends && !document.querySelector('#friend-hud'));
    console.log('guest returned to solo');
    stage = 'ordinary duel';
    const a = frames[2] = await open(pages[2], home);
    await a.waitForFunction(() => window.lab?.ready && lab.net?.available);
    await a.evaluate(() => lab.net.friend());
    await a.waitForFunction(() => lab.net.state.phase === 'waiting');
    const duelLink = await a.evaluate(async () => (await lab.net.invite()).link);
    assert(duelLink.startsWith(home + '?room='));
    const b = frames[3] = await open(pages[3], duelLink);
    await Promise.all([a,b].map(p => p.waitForFunction(() => window.lab?.net?.playing &&
      lab.net.room.players.length === 2 && !lab.friends && !location.search.includes('sandbox'))));
    console.log('two players entered a regular Duel via a fresh invite');
  } catch (e) {
    console.error('FAIL ' + stage + ': ' + e.message.slice(0, 300));
    for (const [i, f] of frames.entries()) {
      if (!f || f.isDetached()) continue;
      console.log(i, await f.evaluate(() => ({
        path: location.search, loaded: window.lab?.ready, menu: window.lab?.menu?.page,
        welcome: document.querySelector('#friends-welcome')?.innerText.slice(0,180),
        hud: document.querySelector('#friend-hud')?.innerText.slice(0, 280),
        buttons: document.querySelector('#lobby')?.innerText.slice(0, 220),
        seats: window.lab?.friends?.players.map(p => p.seat),
      })).catch(() => 'navigating'));
      await shot(pages[i], 'failed-' + i).catch(() => {});
    }
    throw e;
  }
}, { patchHost: true });
console.log('PASS real local Patch room');
