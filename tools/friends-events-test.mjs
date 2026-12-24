// node --test tools/friends-events-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { createFriendEvents, inviteClicked } from '../src/friends/events.js';

function fixture(t, role = 'host') {
  const records = [], page = new EventTarget(), doc = new EventTarget();
  const prev = { patch: globalThis.patch, document: globalThis.document,
    addEventListener: globalThis.addEventListener, removeEventListener: globalThis.removeEventListener };
  t.after(() => {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
    }
  });
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  Object.assign(globalThis, {
    document: doc, addEventListener: page.addEventListener.bind(page),
    removeEventListener: page.removeEventListener.bind(page),
    patch: { track: (name, props) => records.push({ name, props }) },
  });
  return {
    records, events: createFriendEvents({ role, mobile: true }),
    of: name => records.filter(e => e.name === 'friends_' + name).map(e => e.props),
    step(ms) { time += ms; },
    hidden(value) { doc.hidden = value; doc.dispatchEvent(new Event('visibilitychange')); },
    hide(persisted) { page.dispatchEvent(Object.assign(new Event('pagehide'), { persisted })); },
  };
}

test('host counts first synchronized partner once and only visible, shared play time', t => {
  const { events: e, records, of, step, hidden, hide } = fixture(t);
  inviteClicked('pause', true);
  inviteClicked('pause', true);
  assert.deepEqual(of('invite_clicked'), [{ source: 'pause', mobile: true }]);
  e.connection(true);
  e.connection(true);
  e.sample(1, true, true);
  step(7000);
  e.copy(true, true);
  e.copy(true, true);
  assert.equal(of('joined').length, 0);
  e.sample(2, false, false); // Host panel open when guest finishes loading.
  step(5000);
  e.sample(2, false, true);
  step(3000);
  e.sample(3, true, true);
  e.sample(4, true, true);
  e.sample(2, false, true);
  e.sample(4, true, false);
  step(4000);
  e.sample(4, true, true);
  step(2500);
  hidden(true);
  step(15000);
  hidden(false);
  step(1000);
  e.sample(4, true, true);
  step(1000);
  e.sample(0, false, true);
  step(4000);
  e.sample(2, false, true);
  step(1500);
  hide(false);
  e.end('left');
  assert.deepEqual(records.map(r => r.name), [
    'friends_invite_clicked', 'friends_created', 'friends_invite', 'friends_joined',
    'friends_peak', 'friends_peak', 'friends_ended',
  ]);
  assert.equal(of('joined')[0].launch_seconds, 7);
  assert.deepEqual(of('peak').map(p => p.peak_size), [3, 4]);
  assert.deepEqual(of('ended'), [{
    friends_role: 'host', mobile: true, launch_seconds: 44, peak_size: 4,
    sparred: true, disconnects: 0, reconnects: 0, reason: 'pagehide',
    stage: 'joined', seconds: 8, invite: 'copied',
  }]);
});

test('guest waits for world sync and does not inflate host conversion or sparring counts', t => {
  const { events: e, records, of, step, hide } = fixture(t, 'guest');
  e.connection(true);
  e.copy(true, true);
  e.sample(0, true, true);
  assert.deepEqual(records, []);
  e.sample(2, false, true);
  step(2100);
  e.sample(3, true, false); // host suspended
  step(8000);
  e.sample(3, true, true);
  step(400);
  hide(true); // page cache
  step(3000);
  assert.equal(of('ended').length, 0);
  e.sample(3, true, true);
  step(500);
  e.connection(false, true, 'friends_ended');
  e.end('left');
  hide(false);
  assert.deepEqual(records.map(e => e.name), ['friends_joined', 'friends_ended']);
  assert.equal(of('joined')[0].friends_role, 'guest');
  assert(!('friendly_fire' in of('joined')[0]));
  assert(!('sparred' in of('joined')[0]));
  const [end] = of('ended');
  assert.equal(end.seconds, 3);
  assert.equal(end.peak_size, 3);
  assert.equal(end.reason, 'friends_ended');
  assert.equal(end.sparred, true);
});

test('repeated disconnects and repeated status messages do not count as new rooms or visits', t => {
  const { events: e, of, step } = fixture(t);
  e.connection(true);
  e.sample(2, true, true);
  for (let i = 0; i < 5; i++) {
    step(400);
    e.connection(false);
    e.connection(false);
    e.sample(2, true, true);
    step(1000);
    e.connection(true);
    e.connection(true);
    step(500);
    e.sample(2, false, true);
  }
  e.end('left');
  assert.equal(of('created').length, 1);
  assert.equal(of('joined').length, 1);
  assert.equal(of('joined')[0].friendly_fire, true);
  assert.equal(of('joined')[0].sparred, true);
  assert.deepEqual(of('connection').map(e => e.state), ['interrupted', 'restored']);
  const [end] = of('ended');
  assert.equal(end.disconnects, 5);
  assert.equal(end.reconnects, 5);
  assert.equal(end.seconds, 2);
});

test('copy failures, retry, friendly fire, peak and disconnects stay in budget and roll into totals', t => {
  const { events: e, records, of } = fixture(t);
  e.connection(true);
  e.copy(false, true);
  e.copy(false, true);
  e.copy(true, true);
  e.sample(2, false, true);
  for (let i = 0; i < 600; i++) {
    e.sample(2, !!(i % 2), true);
    e.copy(true, true);
  }
  e.sample(4, true, true);
  e.connection(false);
  e.connection(true);
  e.connection(false, true, 'lost');
  assert.deepEqual(of('invite').map(r => [r.invite, r.retry]), [['manual', false], ['copied', true]]);
  assert.equal(of('sparring').length, 1);
  assert.equal(records.length, 6);
  assert.equal(of('ended')[0].peak_size, 4);
  assert.equal(of('ended')[0].disconnects, 1);
  for (const { name, props } of records) {
    assert(Object.keys(props).length <= 12, name);
    assert(Object.values(props).every(v => typeof v === 'boolean' || Number.isFinite(v) ||
      (typeof v === 'string' && v.length <= 64)));
  }
});

test('redact unknown reasons and send one end before the game even loads', t => {
  const { events: e, records, of, hide } = fixture(t, 'guest');
  e.connection(false, true, 'https://example.invalid/invite?private');
  e.connection(true);
  e.sample(2, true, true);
  hide(false);
  assert.equal(records.length, 1);
  assert.equal(of('ended')[0].reason, 'other');
  assert.equal(of('ended')[0].stage, 'opening');
  assert(!JSON.stringify(records).includes('private'));
});

test('SDK errors and missing SDK cannot interrupt gameplay', t => {
  const { events: e } = fixture(t);
  globalThis.patch.track = () => { throw Error('unavailable'); };
  e.connection(true);
  e.copy(false, false);
  delete globalThis.patch;
  e.sample(2, false, true);
  e.end('left');
});
