// Test the Patch title, party and exit as independent document loads.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import server from '../server/room.js';

const code = 'PARTY2';
const creator = { id: 'one' }, visitor = { id: 'two' };
const marker = { game: 'small-magic', mode: 'boss', v: 1 };

async function page({ stage, href, boss, level, data }) {
  let next, left = 0;
  const sent = [], created = [], joined = [];
  const room = {
    code, data, me: stage === 'host' ? creator : visitor, players: [creator, visitor],
    leave() { left++; }, setData(value) { this.data = value; },
    send(m) { sent.push(m); }, on() {}, off() {},
    invite: async () => ({ copied: false, link: 'https://example.invalid/?room=' + code }),
    status: 'connected',
  };
  globalThis.window = globalThis;
  globalThis.addEventListener = () => {};
  globalThis.location = new URL(href, 'https://game.example/play/');
  location.replace = url => { next = new URL(url); };
  if (stage !== 'offline') globalThis.patch = {
    getLaunch: async () => ({ room: code }),
    rooms: {
      async create(options) { created.push(options); room.data = options.data; return room; },
      async join(id) { joined.push(id); return room; },
    },
  };
  const mode = await import('../src/coop/mode.js');
  const entry = await import('../src/coop/entry.js');
  const { createNet } = await import('../src/net.js');
  const { friendRole } = await import('../src/friends/mode.js');
  const active = stage === 'host' || stage === 'guest';
  assert.equal(mode.patchCoop, active);
  assert.equal(mode.coopRole, active ? stage : null);
  assert.equal(friendRole, null);
  if (stage === 'title') {
    assert(entry.canHostCoop());
    assert(!entry.hostCoop('sealed', level));
    assert(!entry.hostCoop(boss, 'custom'));
    assert(!next);
    assert(entry.hostCoop(boss, level));
    assert.equal(next.search, '?q=low&sandbox&boss=' + boss + '&level=' + level + '&coop=host');
    assert.equal(next.hash, '');
    return next.href;
  }
  if (stage === 'host') {
    assert(!entry.canHostCoop());
    let status;
    const link = entry.createCoopLink({ onStatus: s => { status = s; }, onMessage() {} });
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(created, [{ mode: 'boss', listed: false, keep: 0, max: 4,
      data: { ...marker, boss, level } }]);
    assert.equal(status?.connected, true);
    assert.equal(status.seat, 0);
    assert.equal(link.invite, code);
    assert.equal(await link.copyInvite(), false);
    assert.equal(link.invite, 'https://example.invalid/?room=' + code);
    assert.equal(room.data.maker, creator.id);
    link.close();
    assert.equal(left, 1);
    return room.data;
  }
  if (stage === 'invite') {
    const net = createNet({ duel: {} });
    await net.join(await net.launched());
    assert.equal(net.room, null);
    assert.equal(left, 1);
    assert.deepEqual(joined, [code]);
    assert.deepEqual(sent, []);
    assert.equal(next.search, '?touch=1&sandbox&boss=' + boss + '&level=' + level + '&coop=guest');
    assert.equal(next.hash, '#coop=' + code);
    // Invalid boss invitations must not fall through to Duel matchmaking.
    const href = next.href;
    for (const [bad, why] of [[{ boss: 'unknown' }, 'coop_version'], [{ v: 0 }, 'coop_version'],
      [{ level: 'custom' }, 'coop_version'], [{ maker: visitor.id }, 'coop_ended']]) {
      next = undefined;
      room.data = { ...data, ...bad };
      await net.join(code);
      assert.equal(net.state.why, why);
      assert.equal(net.room, null);
      assert(!next);
    }
    assert.deepEqual(sent, []);
    assert.equal(left, 5);
    return href;
  }
  if (stage === 'guest') {
    assert.deepEqual(await entry.openCoopRoom(), { room, host: false });
    assert.deepEqual(joined, [code]);
    for (const variation of [
      { boss: boss === 'sun' ? 'night' : 'sun' },
      { level: level === 'hard' ? 'normal' : 'hard' },
      { mode: 'sandbox' },
    ]) {
      room.data = { ...data, ...variation };
      await assert.rejects(entry.openCoopRoom, { code: 'coop_version' });
    }
    assert.equal(left, 3);
    entry.leaveCoop();
    assert.equal(next.hash, '#friends-left');
    assert.equal(next.search, '?touch=1');
    return next.href;
  }
  if (stage === 'left') assert.equal(await createNet({ duel: {} }).launched(), null);
  if (stage === 'offline') assert(!entry.canHostCoop());
  await assert.rejects(entry.openCoopRoom, { code: 'coop_unavailable' });
  assert.equal(created.length + joined.length + sent.length + left, 0);
  assert(!next);
}

function load(stage, href, options = {}) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { stage, href, ...options } });
    let reply;
    worker.on('message', data => { reply = data; });
    worker.on('error', reject);
    worker.on('exit', result => result ? reject(new Error('worker exit ' + result)) : resolve(reply));
  });
}

if (!isMainThread) parentPort.postMessage(await page(workerData));
else {
  for (const [boss, level] of [['night', 'easy'], ['sun', 'normal'], ['night', 'hard']]) {
    test('private Patch invite from title to guest and back · ' + boss + ' ' + level, async () => {
      const setup = { boss, level };
      const host = await load('title', '?classic&q=low&life=1&room=OLD', setup);
      const data = await load('host', host, setup);
      const guest = await load('invite', '?touch&classic&room=' + code, { ...setup, data });
      const left = await load('guest', guest, { ...setup, data });
      await load('left', left);
    });
  }

  test('ordinary play, ambiguous routes, missing invite codes and offline launches stay outside co-op', async () => {
    const { coopSeat } = await import('../src/coop/mode.js');
    const prefix = '?sandbox&boss=night&level=hard';
    for (const search of [prefix, prefix + '&coop=host&coop=host', prefix + '&coop=host&versus',
      prefix + '&coop=host&life=1', prefix + '&coop=host&friends=guest']) {
      assert.equal(coopSeat(search), null);
    }
    await load('solo', prefix);
    await load('solo', prefix + '&coop=guest#coop=bad');
    await load('offline', prefix + '&coop=host');
  });

  test('boss rooms never run Duel reports, ranked records or forfeits', async () => {
    const room = { mode: 'boss' };
    await server.join(room, visitor);
    await server.overhear(room, visitor, { k: 'R' });
    await server.overhear(room, visitor, { k: 'bye' });
    await server.leave(room, visitor);
    assert.deepEqual(room, { mode: 'boss' });
  });
}
