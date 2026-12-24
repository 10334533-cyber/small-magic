// node --test tools/friends-phone-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { friendsServer } from './friends-server.mjs';

test('phone monitoring is opt-in and accepts bounded, same-origin seat 1 samples only', async t => {
  const samples = [];
  async function local(phone) {
    const room = friendsServer('127.0.0.1', { phone, onPhone: s => samples.push(s) });
    t.after(() => room.close());
    room.server.listen(0, '127.0.0.1');
    await once(room.server, 'listening');
    return room.links();
  }
  const links = await local(true), normal = await local(false);
  assert.equal(links.phone, links.laptop);
  assert(!normal.phone);
  const redirect = await fetch(links.phone, { redirect: 'manual' });
  assert.equal(redirect.status, 302);
  assert.equal(new URL(redirect.headers.get('location'), links.phone).href, links.guest);
  if (existsSync(new URL('../dist/index.html', import.meta.url))) {
    for (const url of [links.host, links.guest, links.third, normal.guest]) {
      const page = await fetch(url);
      assert.equal(page.status, 200);
      const text = await page.text();
      assert.equal(text.includes('phone-report'), url === links.guest);
    }
  }
  const post = async (url, body, origin = new URL(url).origin) => (await fetch(new URL('phone-report', url), {
    method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
  })).status;
  const data = { phase: 'playing', ms: 3600, fps: 55.1, connected: true, touch: true, spell: 'purple', secret: 'omit' };
  assert.equal(await post(normal.guest, data), 405);
  assert.equal(await post(links.third, data), 405);
  assert.equal(await post(links.host, data), 405);
  assert.equal(await post(links.guest, data, 'https://example.invalid'), 403);
  assert.equal(await post(links.guest, { ...data, blob: 'x'.repeat(4096) }), 413);
  assert.equal(await post(links.guest, data), 204);
  assert.equal(samples.length, 1);
  assert.equal(samples[0].touch, true);
  assert.equal(samples[0].fps, 55.1);
  assert(!('secret' in samples[0]));
});
