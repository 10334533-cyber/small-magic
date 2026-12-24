// node --test tools/friends-link-test.mjs
// Exercise both ends of the LAN protocol on an ephemeral loopback socket.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import test from 'node:test';
import { WebSocket as Socket } from 'ws';
import { createLink } from '../src/friends/link.js';
import { friendsServer } from './friends-server.mjs';

async function until(condition) {
  const end = Date.now() + 5000;
  while (!condition()) {
    if (Date.now() > end) assert.fail('Timed out waiting for ' + condition);
    await sleep(10);
  }
}

test('LAN links assign four seats, isolate directed traffic and recover a free seat', async t => {
  const room = friendsServer();
  const local = '127.0.0.1';
  const clients = [], saved = { socket: globalThis.WebSocket, location: globalThis.location };
  t.after(() => {
    for (const c of clients) c.link.close();
    globalThis.WebSocket = saved.socket;
    if (saved.location === undefined) delete globalThis.location;
    else globalThis.location = saved.location;
    room.close();
  });
  room.server.listen(0, local);
  await once(room.server, 'listening');
  const { host, guest, laptop, third, thirdShort, fourth, fourthShort } = room.links();
  const origin = new URL(host).origin;
  for (const [short, full] of [[laptop, guest], [thirdShort, third], [fourthShort, fourth]]) {
    const r = await fetch(short, { redirect: 'manual' });
    assert.equal(r.status, 302);
    assert.equal(new URL(r.headers.get('location'), origin).href, full);
    assert.equal(new URL(full).search, '?sandbox&friends=guest');
  }
  globalThis.WebSocket = class extends Socket {
    constructor(url) { super(url, { origin }); }
  };
  function open(url) {
    globalThis.location = new URL(url);
    const client = { inbox: [], status: null };
    client.link = createLink({
      onMessage: (m, from) => client.inbox.push({ m, from }),
      onStatus: status => { client.status = status; },
    });
    clients.push(client);
    assert.equal(client.link.seat, -1);
    return client;
  }

  const a = open(guest), b = open(third);
  await until(() => a.status?.players.length === 2 && b.status?.players.length === 2);
  assert.equal(a.status.paired, false);
  assert.equal(a.link.send({ op: 'alone' }), false);
  const h = open(host);
  await until(() => h.status?.players.length === 3 && a.status.paired && b.status.paired);
  assert.equal(h.link.invite, fourth);
  const c = open(fourth);
  await until(() => clients.every(x => x.status?.players.length === 4));
  for (const [i, player] of [h, a, b, c].entries()) {
    assert.equal(player.link.seat, i);
    assert.equal(player.link.invite, '');
    assert.deepEqual(player.status.players.map(p => p.seat), [0, 1, 2, 3]);
    assert.equal(player.link.send({ op: 'self' }, i), false);
    assert.equal(player.link.send({ op: 'unknown' }, 4), false);
  }
  // A second tab cannot take an occupied seat.
  const duplicate = new Socket(new URL('link', guest).href.replace('http:', 'ws:'), { origin });
  const [error] = await once(duplicate, 'error');
  assert.match(error.message, /409/);

  // Sender identity comes from the relay even when the payload claims otherwise.
  const fake = { from: 0, players: [], paired: false, seat: 0, invite: 'fake' };
  assert(c.link.send(fake, 0));
  assert(c.link.send({ op: 'target' }, 1));
  assert(c.link.send({ op: 'all' }));
  await until(() => [h, a, b].every(p => p.inbox.at(-1)?.m.op === 'all'));
  assert.equal(c.inbox.length, 0);
  assert.deepEqual(h.inbox, [{ m: fake, from: 3 }, { m: { op: 'all' }, from: 3 }]);
  assert.deepEqual(a.inbox, [{ m: { op: 'target' }, from: 3 }, { m: { op: 'all' }, from: 3 }]);
  assert.deepEqual(b.inbox, [{ m: { op: 'all' }, from: 3 }]);
  assert.equal(h.status.players.length, 4);

  b.link.close();
  await until(() => [h, a, c].every(p => p.status.players.length === 3));
  assert.equal(h.link.invite, third);
  assert.equal(h.link.send({ op: 'stale' }, 2), false);
  assert.equal(a.link.send({ op: 'large', payload: 'X'.repeat(270000) }), false);
  const rejoined = open(third);
  await until(() => h.status.players.length === 4 && rejoined.status?.paired);
  assert.equal(rejoined.link.seat, 2);
  assert.equal(h.link.invite, '');
  assert(h.link.send({ op: 'world', payload: 'X'.repeat(256 * 1024) }, 2));
  await until(() => rejoined.inbox.length === 1);
  assert.equal(rejoined.inbox[0].m.payload.length, 256 * 1024);

  h.link.close();
  await until(() => [a, rejoined, c].every(p => !p.status.paired));
  assert.equal(a.link.send({ op: 'orphan' }), false);
});
