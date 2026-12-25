// Exercise the boss relay without a renderer or an active dev server.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket as Socket } from 'ws';
import { createLink } from '../src/friends/link.js';
import { friendsServer } from './friends-server.mjs';

async function until(ready) {
  const end = Date.now() + 5000;
  while (!ready()) {
    if (Date.now() > end) assert.fail('Timeout waiting for ' + ready);
    await sleep(10);
  }
}

test('the same four LAN invitations follow the host between both bosses and all difficulties', async t => {
  assert.throws(() => friendsServer('127.0.0.1', { hyperion: true, erebus: true }));
  const room = friendsServer('127.0.0.1', { erebus: true });
  const clients = [], saved = { socket: globalThis.WebSocket, location: globalThis.location };
  t.after(() => {
    for (const c of clients) c.link.close();
    globalThis.WebSocket = saved.socket;
    if (saved.location === undefined) delete globalThis.location;
    else globalThis.location = saved.location;
    room.close();
  });
  room.server.listen(0, '127.0.0.1');
  await once(room.server, 'listening');
  const first = room.links();
  const origin = new URL(first.host).origin;
  assert.equal(new URL(first.host).search, '?sandbox&boss=night&level=normal&coop=host');
  globalThis.WebSocket = class extends Socket {
    constructor(url) { super(url, { origin }); }
  };
  function open(url) {
    const c = { redirects: [], inbox: [] };
    globalThis.location = { href: url, replace: url => c.redirects.push(url) };
    c.link = createLink({ onMessage: m => c.inbox.push(m), onStatus: s => { c.status = s; } });
    clients.push(c);
    return c;
  }
  const device = '&q=performance&touch=1&nosound';
  const one = open(first.guest + device), two = open(first.third), three = open(first.fourth);
  const host = open(first.host);
  await until(() => clients.every(c => c.status?.players.length === 4));
  assert(host.link.send({ boss: 'sun', level: 'hard' }));
  await until(() => one.inbox.length);
  assert.equal(one.redirects.length, 0, 'ordinary game traffic is never a navigation');
  host.link.close();
  await until(() => !one.link.paired);
  const hard = first.host.replace('boss=night&level=normal', 'boss=sun&level=hard');
  const second = open(hard);
  await until(() => second.link.connected && [one, two, three].every(c => c.redirects.length === 1));
  assert.equal(second.status.players.length, 1);
  const current = room.links();
  assert.equal(second.link.invite, current.guest);
  assert.equal(current.host, hard);
  for (const [c, seat, shortcut] of [[one, 'guest', 'laptop'], [two, 'third', 'thirdShort'], [three, 'fourth', 'fourthShort']]) {
    const next = new URL(c.redirects[0]);
    assert.equal(next.pathname, new URL(first[seat]).pathname);
    assert.equal(next.searchParams.get('boss'), 'sun');
    assert.equal(next.searchParams.get('level'), 'hard');
    assert.equal(current[shortcut], first[shortcut]);
    const response = await fetch(first[shortcut], { redirect: 'manual' });
    assert.equal(response.status, 302);
    assert.equal(new URL(response.headers.get('location'), origin).href, current[seat]);
  }
  const stale = await fetch(first.guest + device, { redirect: 'manual' });
  assert.equal(stale.status, 302);
  assert.equal(new URL(stale.headers.get('location'), origin).href, one.redirects[0]);
  assert.equal(new URL(one.redirects[0]).searchParams.get('q'), 'performance');
  assert.equal(new URL(one.redirects[0]).searchParams.get('touch'), '1');

  // A slow browser finishing its first load after the switch is redirected
  // before its first snapshot, and cannot alter the host's choice.
  const lagging = open(first.guest);
  await until(() => lagging.redirects.length === 1);
  assert.equal(second.status.players.length, 1);
  assert.equal(room.links().host, current.host);
  const returned = [one, two, three].map(c => open(c.redirects[0]));
  await until(() => second.status.players.length === 4 && returned.every(c => c.link.paired));
  assert.deepEqual(returned.map(c => c.link.seat), [1, 2, 3]);
  assert(returned[1].link.send({ attack: 'sun' }, 0));
  await until(() => second.inbox.length);
  assert.deepEqual(second.inbox, [{ attack: 'sun' }]);
  second.link.close();
  await until(() => !returned[0].link.paired);
  const third = open(first.host.replace('level=normal', 'level=easy'));
  await until(() => third.link.connected && returned.every(c => c.redirects.length));
  assert.equal(new URL(returned[0].redirects[0]).searchParams.get('level'), 'easy');
  assert.equal(new URL(returned[0].redirects[0]).searchParams.get('boss'), 'night');
});
