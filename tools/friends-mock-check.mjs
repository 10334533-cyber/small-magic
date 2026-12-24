// node tools/friends-mock-check.mjs [--fusion] [--mixed]. Exercise the actual Patch
// transport on loopback with 35 ms one-way delay and 8% movement stream loss.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { localServer } from './serve.mjs';
import { mockPatch } from './friends-mock-patch.mjs';
import { checkFour, openFour, withFourBrowsers } from './friends-four-check.mjs';

const mock = mockPatch({ latency: 35, drop: .08 });
const server = localServer(process.env.FRIENDS_DIST);
const mixed = process.argv.includes('--mixed');
const out = mixed ? 'shots/four-mixed' : 'shots/four-patch';
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const start = 'http://127.0.0.1:' + server.address().port + '/?sandbox&nosound&nopad&q=low&friends=';
  await withFourBrowsers(async pages => {
    for (const [i, page] of pages.entries()) {
      await mock.install(page, { name: ['Rowan', 'Ember', 'Aster', 'Willow'][i] });
      // A pagehide binding can be lost when the old JS context is torn down.
      page.on('framenavigated', f => {
        if (f === page.mainFrame() && f.url() === 'about:blank') mock.leave(page);
      });
    }
    async function open(page, i) {
      const [code] = mock.rooms.keys();
      if (i) assert(code, 'host did not create the room');
      await openFour(page, i, start + (i ? 'guest#friends=' + code : 'host'), async () => {
        assert.equal(i, 0, 'only the host gets the invitation panel');
        const panel = page.locator('#friends-welcome');
        await panel.locator('.copy:enabled').waitFor();
        await page.screenshot({ path: out + '/invite.png' });
        await panel.locator('.copy').click();
        await panel.getByText('Link copied', { exact: true }).waitFor();
        assert(await panel.locator('.link').isHidden());
        assert.equal(await panel.locator('.fire').getAttribute('aria-checked'), 'false');
      });
      if (mixed && (i === 1 || i === 2)) {
        await page.locator('#touch-cast').waitFor({ state: 'visible' });
        assert(await page.evaluate(() => document.documentElement.classList.contains('mobile-device')));
      }
      await page.waitForFunction(i => lab.friends?.mine === i &&
        lab.friends.players.some(p => p.seat === i), i);
      assert.equal(mock.rooms.size, 1);
      const [room] = mock.rooms.values();
      assert.equal(room.mode, 'sandbox');
      assert.equal(room.listed, false);
      assert.equal(room.max, 4);
      assert.equal(room.data.maker, room.host);
    }
    await checkFour({ pages, open, out, fusion: process.argv.includes('--fusion') });
    const host = pages[0], others = ['Aster', 'Ember', 'Willow'];
    const labels = selector => host.locator(selector).evaluateAll(nodes => nodes.map(n => n.textContent).sort());
    assert.deepEqual(await labels('#friend-hud [data-seat]:not([hidden]) .name'), others);
    await host.keyboard.press('m');
    await host.waitForFunction(() => document.querySelectorAll('.st-friend:not([hidden])').length === 3);
    assert.deepEqual(await labels('.st-friend:not([hidden]) span'), others);
    await host.waitForTimeout(400);
    await host.screenshot({ path: out + '/names.png' });
    await host.keyboard.press('m');
    console.log('Patch display names matched on the HUD and map');
    // Check what the bundled client actually reports, including the session
    // after the first guest navigates away and returns.
    for (const [i, page] of pages.entries()) {
      const records = await page.evaluate(() => window.__smEvents);
      const role = i === 0 ? 'host' : 'guest';
      const of = event => records.filter(e => e.name === event).map(e => e.props);
      for (const key of ['game_ready', 'sandbox_started', 'friends_joined'])
        assert.deepEqual(of(key).map(p => p.friends_role), [role], key);
      const joined = of('friends_joined')[0];
      assert.equal('friendly_fire' in joined, i === 0);
      assert.equal('sparred' in joined, i === 0);
      const friends = records.filter(e => e.name.startsWith('friends_'));
      for (const { name, props } of friends) {
        assert(Object.keys(props).length <= 12, name);
        assert.equal(props.mobile, mixed && (i === 1 || i === 2));
        assert.doesNotMatch(JSON.stringify(props), /https?:|Rowan|Ember|Aster|Willow|qa-\d/);
      }
      assert.equal(of('friends_invite').length, i ? 0 : 1);
      assert.equal(of('friends_created').length, i ? 0 : 1);
      if (!i) {
        assert.equal(of('friends_invite')[0].invite, 'copied');
        assert.equal(Math.max(...friends.map(e => e.props.peak_size)), 4);
      }
    }
    console.log('Friends creation, copy, synchronized join, peak size and device events passed');
    console.log('host leaves, all three guests exit shared play');
    await pages[0].close();
    await Promise.all(pages.slice(1).map(async page => {
      await page.waitForFunction(() => !lab.friends.ready && lab.friends.blocked && !document.pointerLockElement);
      await page.locator('#friend-hud .ended button').waitFor({ state: 'visible' });
      const ends = await page.evaluate(() => window.__smEvents.filter(e => e.name === 'friends_ended'));
      assert.equal(ends.length, 1);
      assert.equal(ends[0].props.stage, 'joined');
      assert.equal(ends[0].props.peak_size, 4);
      assert(ends[0].props.seconds > 0);
    }));
    await pages[1].screenshot({ path: out + '/host-left.png' });
    assert.equal(mock.rooms.size, 0, 'guests still in a departed host’s room');
    const stats = mock.stats;
    assert.equal(stats.invites, 1);
    assert(stats.sent > 0 && stats.streams > 0 && stats.dropped > 0);
    assert(stats.maxBytes <= 16384 && stats.maxStream <= 1024);
    assert.deepEqual(stats.errors, []);
  }, { mixed });
  console.log('PASS four-player Bellwater over mock Patch Rooms', mixed ? '(two phones, two desktops)' : '(desktop)');
} finally {
  console.log('mock statistics', mock.stats);
  server.close();
  server.closeAllConnections();
}
