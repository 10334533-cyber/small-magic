// node --test tools/friends-entry-test.mjs
// Each game page chooses its controllers on module load. Give each route
// a fresh module graph, as a real navigation would, without a live room.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import server from '../server/room.js';

const code = 'K7Q2MX';
const marker = { game: 'small-magic', mode: 'sandbox', v: 1 };
const maker = { id: 'creator' }, guest = { id: 'visitor' };
const devices = {
  desktop: { userAgent: 'Windows', maxTouchPoints: 0 },
  iPhone: { userAgent: 'iPhone', maxTouchPoints: 5 },
  iPad: { userAgent: 'Macintosh', platform: 'MacIntel', maxTouchPoints: 5 },
  Android: { userAgent: 'Android', maxTouchPoints: 5 },
};
const routes = {
  title: '?classic&q=high',
  touch: '?touch=1',
  solo: '?sandbox',
  offline: '?sandbox&friends=host',
  capture: '?sandbox&capture&friends=host',
  nowizard: '?sandbox&nowizard&friends=guest#friends=' + code,
  test: '?sandbox&touch&patch-test&friends=host',
  meadow: '?sandbox&map=meadow&friends=host',
  boss: '?sandbox&boss&friends=host',
  duel: '?sandbox&versus&friends=guest#friends=' + code,
  invalid: '?sandbox&friends=guest#friends=bad',
  host: '?sandbox&friends=host',
  guest: '?sandbox&friends=guest#friends=' + code,
  left: '#friends-left',
  lan: 'http://127.0.0.1:5531/' + 'x'.repeat(32) + '/?sandbox&friends=guest',
};

async function page({ route, device, url, data }) {
  let next, left = 0;
  Object.defineProperty(globalThis, 'navigator', { value: devices[device], configurable: true });
  const created = [], joined = [], sent = [];
  const room = {
    code, me: route === 'host' ? maker : guest, players: [maker, guest],
    data: data ?? { ...marker, maker: maker.id },
    leave() { left++; }, setData(d) { this.data = d; },
    on() { return this; }, send(message) { sent.push(message); },
  };
  globalThis.location = new URL(url ?? routes[route], 'https://game.example/');
  location.replace = url => { next = new URL(url); };
  globalThis.addEventListener = () => {};
  globalThis.window = globalThis;
  if (route !== 'offline') globalThis.patch = {
    getLaunch: async () => ({ room: code }),
    rooms: {
      async create(options) { created.push(options); room.data = options.data; return room; },
      async join(id) { joined.push(id); return room; },
    },
  };
  const { mobileDevice } = await import('../src/mobile-device.js');
  assert.equal(mobileDevice, device !== 'desktop');
  const { patchFriend, friendRole } = await import('../src/friends/mode.js');
  const entry = await import('../src/friends/entry.js');
  const { createNet } = await import('../src/net.js');
  assert.equal(patchFriend, ['host', 'guest'].includes(route));
  assert.equal(friendRole, patchFriend ? route : route === 'lan' ? 'guest' : null);
  if (['offline', 'capture', 'nowizard', 'test'].includes(route)) {
    assert.equal(entry.canInvite(), false);
    assert.equal(entry.hostFriends(), false);
    await assert.rejects(entry.openPatchRoom, { code: 'friends_unavailable' });
    assert(!next);
  }
  if (route === 'host') {
    assert.deepEqual(await entry.openPatchRoom(), { room, host: true });
    assert.deepEqual(created, [{ mode: 'sandbox', listed: false, keep: 0, max: 4, data: marker }]);
    assert.equal(room.data.maker, maker.id);
    entry.soloSandbox();
    assert(next.searchParams.has('sandbox'));
    assert(!next.searchParams.has('friends'));
    entry.leaveFriends();
    assert(!next.searchParams.has('sandbox'));
    assert(!next.searchParams.has('friends'));
    return room.data;
  }
  if (route === 'guest') {
    assert.deepEqual(await entry.openPatchRoom(), { room, host: false });
    assert.deepEqual(joined, [code]);
    assert.equal(left, 0);
    room.players = [guest];
    await assert.rejects(entry.openPatchRoom, { code: 'friends_ended' });
    room.data = { mode: 'duel' };
    await assert.rejects(entry.openPatchRoom, { code: 'friends_version' });
    assert.equal(left, 2);
    entry.leaveFriends();
    assert.equal(next.hash, '#friends-left');
    return;
  }
  if (route === 'title' || route === 'touch') {
    const net = createNet({ duel: {} });
    await net.join(await net.launched());
    assert.equal(net.room, null);
    assert.equal(left, 1);
    assert.deepEqual(sent, []);
    assert.deepEqual(joined, [code]);
    assert.equal(entry.canInvite(), true);
    assert.equal(next.search, (route === 'touch' ? '?touch=1' : '?q=high') + '&sandbox&friends=guest');
    assert.equal(next.hash, '#friends=' + code);
    // A room without our marker is still a Duel. Its greeting must survive.
    room.data = null;
    await net.join(code);
    assert.equal(net.room, room);
    assert.equal(net.state.phase, 'waiting');
    assert.deepEqual(sent, [{ k: 'me', mode: route === 'touch' ? 'arena' : 'classic' }]);
    assert.equal(left, 1);
    return next.href;
  }
  if (route === 'left') assert.equal(await entry.launchRoom(window.patch), null);
  if (route === 'solo') {
    assert.equal(entry.canInvite(), true);
    assert.equal(entry.hostFriends(), true);
    assert.equal(next.search, '?sandbox&friends=host');
  }
  assert.equal(created.length + joined.length + sent.length + left, 0);
  return next?.href;
}

function run(route, device = 'desktop', options = {}) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { route, device, ...options } });
    let result;
    worker.on('message', value => { result = value; });
    worker.on('error', reject);
    worker.on('exit', code => code ? reject(new Error('worker exited ' + code)) : resolve(result));
  });
}

if (!isMainThread) parentPort.postMessage(await page(workerData));
else {
  for (const route of Object.keys(routes)) test('Patch Sandbox entry · ' + route, () => run(route));

  // Carry the actual launch URLs and host's room data between fresh pages.
  for (const [host, player] of [['desktop', 'iPhone'], ['Android', 'desktop'], ['iPad', 'Android']]) {
    test('Patch Sandbox invite · ' + host + ' → ' + player, async () => {
      const hostURL = await run('solo', host);
      const data = await run('host', host, { url: hostURL });
      const guestURL = await run('title', player, { data });
      await run('guest', player, { url: guestURL, data });
    });
  }

  test('Sandbox reports and disconnects never use Duel stats or forfeits', async () => {
    const room = { mode: 'sandbox' };
    await server.join(room, guest);
    await server.overhear(room, guest, { k: 'bye' });
    await server.overhear(room, guest, { k: 'R', done: true });
    await server.leave(room, guest);
    assert.deepEqual(room, { mode: 'sandbox' });
  });

  test('Duel reports and ranked leave protection still run', async () => {
    const calls = [];
    const room = {
      mode: 'ranked', players: [maker, guest], memory: {}, now: () => 123,
      shared: { get: async key => { calls.push(key); return null; } },
      store: { get: async () => null, set: async key => calls.push(key) },
    };
    await server.join(room, guest);
    await server.overhear(room, guest, { k: 'R' });
    await server.overhear(room, guest, { k: 'bye' });
    assert.equal(room.memory.bye[guest.id], 123);
    await server.leave(room, guest);
    assert.deepEqual(calls, ['away.visitor', 'said', 'said']);
  });
}
