// Simulate the Patch SDK's sender IDs, ordered relay, replacement streams
// and temporary disconnects. No game, account or live room is required.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createPatchLink } from '../src/friends/patch-link.js';

async function until(ok, label) {
  const end = Date.now() + 4500;
  while (!ok()) {
    if (Date.now() > end) throw Error('Timed out awaiting ' + label);
    await delay(10);
  }
}

function setup(t, fast = true) {
  const rooms = new Map(), packets = [], streams = [];
  function join(id, hello = true) {
    const handlers = new Map(), inbox = [], history = [];
    const emit = (type, ...args) => { for (const fn of handlers.get(type) ?? []) fn(...args); };
    const relay = (type, value, to) => {
      for (const [key, r] of rooms) if (key !== id && (!to || key === to) && r.room.me.connected)
        r.emit(type, value, id, Date.now());
    };
    const room = {
      status: 'connected', code: 'ABCD23', data: { maker: 'a' }, host: 'a',
      me: { id, name: id.toUpperCase(), connected: true },
      get players() { return [...rooms.values()].map(r => r.room.me); },
      invite: async () => ({ link: 'https://example.org/join', copied: true }),
      on(type, fn) {
        if (!handlers.has(type)) handlers.set(type, new Set());
        handlers.get(type).add(fn);
      },
      off(type, fn) { handlers.get(type)?.delete(fn); },
      send(message, { to } = {}) {
        if (room.refuse) { room.refuse--; throw new Error('Simulated send failure'); }
        const wire = JSON.stringify({ t: 'send', d: message, to: to ?? null });
        packets.push({ id, to, size: Buffer.byteLength(wire), at: performance.now() });
        relay('message', JSON.parse(wire).d, to);
      },
      stream(bytes) {
        if (!fast) throw Error('Fast lane not available');
        streams.push(() => relay('stream', bytes.slice()));
        return true;
      },
      leave() {
        if (room.status === 'closed') return;
        room.status = 'closed';
        rooms.delete(id);
        emit('close', { code: 'left' });
        for (const r of rooms.values()) r.emit('leave', room.me);
      },
      online(connected) {
        room.me.connected = connected;
        room.status = connected ? 'connected' : 'reconnecting';
        for (const [key, r] of rooms) if (key !== id && r.room.me.connected) r.emit('player', room.me);
        emit('status', room.status);
      },
    };
    const link = hello ? createPatchLink({
      onStatus: s => history.push(s),
      onMessage: (m, from) => inbox.push({ ...m, from }),
      openRoom: async () => ({ room, host: id === 'a' }),
    }) : null;
    const r = { room, emit, inbox, history, link, get last() { return history.at(-1); } };
    rooms.set(id, r);
    for (const [key, other] of rooms) if (key !== id) other.emit('join', room.me);
    return r;
  }
  t.after(() => { for (const r of [...rooms.values()]) r.link?.close(); });
  return { join, streams, packets };
}

test('names come from the SDK, falling back to a handle and then seat', async t => {
  const { join } = setup(t);
  const a = join('a'), b = join('b'), c = join('c'), d = join('d');
  Object.assign(a.room.me, { name: 'Fern', handle: 'fern43' });
  Object.assign(b.room.me, { name: ' ', handle: 'sprig' });
  Object.assign(c.room.me, { name: 'Guest 0142', handle: null });
  Object.assign(d.room.me, { name: null, handle: null });
  const all = [a, b, c, d];
  await until(() => all.every(r => r.last?.players.length === 4), 'names');
  for (const r of all) assert.deepEqual(r.last.players.map(p => p.name), ['Fern', 'sprig', 'Guest 0142', 'Wizard 4']);
});

test('four seats follow hello and retain their creator when Patch changes hosts', async t => {
  const { join } = setup(t);
  const a = join('a'), b = join('b'), c = join('c'), d = join('d');
  const all = [a, b, c, d];
  await until(() => all.every(r => r.last?.players.length === 4), 'roster');
  const roster = ['a', 'b', 'c', 'd'].map((id, seat) => ({ seat, id, name: id.toUpperCase() }));
  for (const [seat, r] of all.entries()) {
    assert.equal(r.link.seat, seat);
    assert.deepEqual(r.last.players, roster);
    r.room.host = 'd';
    r.emit('host', 'd');
  }
  assert.equal(a.link.invite, 'ABCD23');
  assert(await a.link.copyInvite());
  assert.equal(a.link.invite, 'https://example.org/join');
  assert.equal(await d.link.copyInvite(), false);
  assert.equal(a.link.seat, 0);
  c.link.close();
  await until(() => b.last.players.length === 3, 'leave');
  const probe = join('peek', false);
  await delay(60);
  assert.equal(a.last.players.length, 3, 'checking an invite in the title cannot join the game');
  probe.room.leave();
  const e = join('e');
  await until(() => e.link.paired, 'replacement');
  assert.equal(e.link.seat, 2);
  assert.equal(d.link.seat, 3);
  a.link.close();
  assert.equal(e.last.ended, true);
  assert.match(e.last.reason, /host has left/);
  assert.equal(d.link.send({ op: 'begin' }), false);
});

test('a held seat resumes, a host drop pauses everyone, stale data is ignored', async t => {
  const { join, streams } = setup(t);
  const a = join('a'), b = join('b'), c = join('c');
  await until(() => b.last?.players.length === 3, 'pair');
  const pose = { op: 'player', frame: {} };
  b.link.send({ ...pose, edge: 'press' });
  await until(() => a.inbox.length, 'edge');
  b.link.send(pose);
  b.room.online(false);
  assert.equal(b.last.connected, false);
  assert.equal(a.last.players.length, 2);
  assert.equal(a.link.send({ op: 'test' }, 1), false);
  b.room.online(true);
  await until(() => b.link.paired && a.last.players.length === 3, 'guest resume');
  assert.equal(b.link.seat, 1);
  streams[0]();
  assert.equal(a.inbox.length, 1);
  a.room.online(false);
  assert.equal(b.last.connected, false);
  assert.equal(c.last.connected, false);
  a.room.online(true);
  await until(() => c.last.players.length === 3 && b.last.players.length === 3, 'host resume');
  assert.equal(b.link.seat, 1);
  assert(a.link.send({ op: 'reset' }));
  await until(() => c.inbox.at(-1)?.op === 'reset', 'new epoch');
});

test('broadcast and targeted replays preserve order with retry and backpressure', async t => {
  const { join, packets } = setup(t);
  const a = join('a'), b = join('b'), c = join('c');
  await until(() => c.last?.players.length === 3, 'three rosters');
  const cells = Array.from({ length: 4096 }, (_, i) => i * 2 ** 24 + 999);
  const terrain = Array.from({ length: 500 }, (_, i) => ({ i, mark: '🌱 "Tree" 𐐀' }));
  a.room.refuse = 1;
  assert(a.link.send({ op: 'begin' }, 2));
  assert(a.link.send({ op: 'world', cells, terrain }, 2));
  assert(a.link.send({ op: 'end' }, 2));
  assert(a.link.send({ op: 'cut' }));
  for (let i = 0; i < 120; i++) assert(a.link.send({ op: 'hit', i }));
  await until(() => c.inbox.length === 124, 'targeted replay');
  assert.deepEqual(c.inbox.slice(0, 4), [
    { op: 'begin', from: 0 }, { op: 'world', cells, terrain, from: 0 },
    { op: 'end', from: 0 }, { op: 'cut', from: 0 },
  ]);
  assert.deepEqual(c.inbox.slice(3), b.inbox);
  assert.equal(b.inbox[120].i, 119);
  const sent = packets.filter(p => p.id === 'a');
  assert(sent.length < 26);
  assert(sent.every(p => p.size <= 16384));
  assert(sent.some(p => p.to === 'c'));
  assert(!a.link.send({ op: 'world', data: 'x'.repeat(600000) }));
  const burst = Array.from({ length: 12 }, () => a.link.send({ op: 'world', cells }));
  assert(burst[0] && !burst.at(-1));
  assert(a.link.send({ op: 'reset' }), 'space remains for controls');
});

test('fast poses reject jitter and never replace reliable button edges', async t => {
  const { join, streams } = setup(t);
  const a = join('a'), b = join('b');
  await until(() => b.link.paired, 'guest');
  const pose = (x, edge = '') => ({ op: 'player', frame: { x }, edge });
  assert(a.link.send(pose(0, 'select')));
  await until(() => b.inbox.length, 'select');
  a.link.send(pose(1));
  a.link.send(pose(2));
  streams[1]();
  streams[0]();
  a.link.send(pose(3, 'guard'));
  a.link.send(pose(4));
  streams[2]();
  await until(() => b.inbox.at(-1)?.edge === 'guard', 'guard');
  streams[1]();
  a.link.send(pose(5));
  streams[3]();
  assert.deepEqual(b.inbox.map(m => m.frame.x), [0, 2, 3, 5]);
});

test('missing fast stream falls back to ordered delivery and full rooms fail cleanly', async t => {
  const { join } = setup(t, false);
  const a = join('a'), b = join('b');
  await until(() => b.link.paired, 'guest');
  for (let i = 0; i < 12; i++) b.link.send({ op: 'player', frame: { i } });
  await until(() => a.inbox.length === 12, 'fallback');
  assert.deepEqual(a.inbox.map(m => m.frame.i), [...Array(12).keys()]);
  b.emit('message', { bw: 1, items: [{ roster: [['a', 8], ['b', 8], null, null] }] }, 'c');
  assert.equal(b.last.players.length, 2);
  const ended = [];
  createPatchLink({ openRoom: async () => { throw { code: 'room_full' }; }, onStatus: s => ended.push(s) });
  await until(() => ended.length, 'error');
  assert.match(ended[0].reason, /full/);
  assert(ended[0].ended);
});

test('a guest leaving during a terrain transfer releases the backlog for other players', async t => {
  const { join, packets } = setup(t);
  const a = join('a'), b = join('b'), c = join('c');
  await until(() => c.last?.players.length === 3, 'three players');
  assert(a.link.send({ op: 'world', terrain: 'z'.repeat(218000) }, 1));
  assert(!a.link.send({ op: 'world', terrain: [1] }, 2));
  await until(() => packets.some(p => p.id === 'a' && p.to === 'b'), 'first replay chunk');
  b.link.close();
  const count = packets.length;
  assert(a.link.send({ op: 'world', terrain: [1] }, 2));
  await until(() => c.inbox.length, 'other guest replay');
  assert.deepEqual(c.inbox, [{ op: 'world', terrain: [1], from: 0 }]);
  assert(!packets.slice(count).some(p => p.to === 'b'));
  a.room.invite = async () => ({ copied: false, link: 'https://example.org/manual' });
  assert(!await a.link.copyInvite());
  assert.equal(a.link.invite, 'https://example.org/manual');
});

test('closing while the SDK is opening releases the newly-created room', async () => {
  const opening = Promise.withResolvers();
  let leaves = 0;
  const link = createPatchLink({ openRoom: () => opening.promise, onStatus: assert.fail });
  link.close();
  opening.resolve({ room: { leave() { leaves++; } } });
  await delay(0);
  assert.equal(leaves, 1);
});
