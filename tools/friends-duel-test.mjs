// node --test tools/friends-duel-test.mjs
// Exercise the production room handlers against an in-memory scoreboard.
// These tests do not contact Patch or change any real player's rating.
import assert from 'node:assert/strict';
import test from 'node:test';
import server from '../server/room.js';
import { createNet } from '../src/net.js';

const a = { id: 'one', name: 'One' }, b = { id: 'two', name: 'Two' };
function fixture(mode) {
  const records = [], sent = [], removed = [], store = new Map(), shared = new Map();
  const storage = m => ({
    get: async key => structuredClone(m.get(key)),
    set: async (key, value) => m.set(key, structuredClone(value)),
  });
  const room = {
    mode, players: [a, b], memory: {}, now: () => 1500,
    store: storage(store), shared: storage(shared),
    send(m) { sent.push(m); },
    remove(player, why) { removed.push([player.id, why]); },
    async record(record) {
      records.push(record);
      return { match: 'local', stats: [
        { key: 'rating', player: a.id, value: 1010, change: 10 },
        { key: 'rating', player: b.id, value: 990, change: -10 },
      ] };
    },
  };
  return { room, records, sent, removed, store, shared };
}

async function report(room, mode, done = true) {
  const summary = { k: 'R', id: 11, n: done ? 3 : 1, done, mode, set: 'duel' };
  await server.overhear(room, a, { ...summary, won: done ? [2, 1] : [1, 0], me: [4, 3, 90] });
  await server.overhear(room, b, { ...summary, won: done ? [1, 2] : [0, 1], took: [4, 2, 60] });
}

for (const [kind, mode, ranked] of [
  ['ranked', 'arena', true], ['friend', 'arena', false], ['friend', 'classic', false],
]) test(kind + ' ' + mode + ' records a completed Duel only once', async () => {
  const { room, records, sent, shared } = fixture(kind);
  await report(room, mode);
  await report(room, mode);
  await server.leave(room, b);
  assert.equal(records.length, 1);
  const { stats, match } = records[0];
  assert.deepEqual(match.rated, ranked ? ['rating'] : false);
  assert.deepEqual(match.data, { mode, set: 'duel', rounds: [2, 1], forfeit: 0 });
  assert.deepEqual(stats.matches, { one: 1, two: 1 });
  assert.equal(stats['fire-hits'].one, 2);
  assert.equal(stats.damage.one, 60);
  assert.deepEqual(stats.wins, ranked ? { one: 1 } : undefined);
  assert.deepEqual(stats['wins-week'], stats.wins);
  assert.deepEqual(sent[0].rated, ranked ? { one: [1010, 10], two: [990, -10] } : {});
  assert.equal(shared.size, 0);
});

for (const why of ['left', 'lost']) test('ranked Duel forfeit · ' + why, async () => {
  const { room, records, sent, shared, removed } = fixture('ranked');
  await report(room, 'arena', false);
  if (why === 'left') await server.overhear(room, b, { k: 'bye' });
  await server.leave(room, b);
  assert.equal(records[0].match.data.forfeit, 1);
  assert.deepEqual(records[0].match.rated, ['rating']);
  assert.equal(sent[0].winner, a.id);
  assert.equal(sent[0].why, why);
  assert.equal(shared.has('away.two'), why === 'left');
  if (why === 'left') {
    assert.equal(shared.get('away.two').until, room.now() + 120000);
    const next = fixture('ranked').room;
    next.shared = room.shared;
    next.remove = room.remove;
    await server.join(next, b);
    await server.leave(next, b);
    assert.deepEqual(removed, [['two', 'away']]);
    assert.equal(records.length, 1);
  }
});

test('Sandbox ignores completed Duel reports and leaves existing cooldowns untouched', async () => {
  const { room, records, sent, removed, store, shared } = fixture('sandbox');
  shared.set('away.two', { until: 60000 });
  await server.join(room, b);
  await report(room, 'arena');
  await server.overhear(room, b, { k: 'bye' });
  await server.leave(room, b);
  assert.deepEqual([records, sent, removed], [[], [], []]);
  assert.equal(store.size, 0);
  assert.deepEqual(room.memory, {});
  assert.deepEqual([...shared], [['away.two', { until: 60000 }]]);
});

function browser(t, patch, hash = '') {
  const saved = { window: globalThis.window, location: globalThis.location, addEventListener: globalThis.addEventListener };
  t.after(() => Object.assign(globalThis, saved));
  globalThis.location = new URL('https://game.example/' + hash);
  globalThis.addEventListener = () => {};
  globalThis.window = { patch };
}

test('Expired Sandbox handoff never starts a Duel or consumes a ranked seat', async t => {
  let leaves = 0;
  const room = {
    code: 'ABCDEF', me: b, players: [b],
    data: { game: 'small-magic', mode: 'sandbox', v: 1, maker: a.id },
    leave() { leaves++; },
  };
  browser(t, { rooms: { create() {}, join: async () => room } });
  const net = createNet({ duel: {} });
  for (const why of ['friends_ended', 'friends_version']) {
    await net.join(room.code);
    assert.equal(net.state.phase, 'idle');
    assert.equal(net.state.why, why);
    assert.equal(net.room, null);
    assert.equal(net.stakes, false);
    room.data.v++;
  }
  assert.equal(leaves, 2);
});

test('Quick match and Duel invites after leaving Sandbox still use two seats', async t => {
  const calls = [], starts = [];
  const make = (method, options) => {
    calls.push([method, options]);
    return {
      code: 'ABCDEF', players: [a, b], me: b, now: () => 400, data: {},
      on(event, fn) { if (event === 'message') this.receive = fn; },
      send(message) { this.sent = message; },
    };
  };
  browser(t, {
    getLaunch: async () => ({ room: 'OLD123' }),
    rooms: { create: o => make('create', o), quickMatch: o => make('quick', o) },
  }, '#friends-left');
  for (const action of ['quick', 'friend']) {
    const net = createNet({ duel: { game: { phase: 'ready' }, online: state => starts.push(state.side) } });
    assert.equal(await net.launched(), null);
    await net[action]();
    assert.deepEqual(net.room.sent, { k: 'me', mode: 'arena' });
    net.room.receive({ k: 'go', at: 3400, set: 'duel' });
    assert.equal(net.playing, true);
    assert.equal(net.stakes, action === 'quick');
  }
  assert.deepEqual(starts, [1, 1]);
  assert.deepEqual(calls, [['quick', { max: 2, mode: 'ranked' }], ['create', { max: 2 }]]);
});
