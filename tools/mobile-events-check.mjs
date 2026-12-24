// node tools/mobile-events-check.mjs. All Patch calls terminate at the stub.
import assert from 'node:assert/strict';
import { createSandboxEvents } from '../src/sandbox-events.js';

const events = [];
globalThis.patch = { track(name, props) { events.push({ name, props }); } };
const of = name => events.filter(e => e.name === name).map(e => e.props);
const begin = (mobile = true) => createSandboxEvents({
  map: 'bellwater', grade: { name: 'performance', auto: false }, mobile, automaticPerformance: mobile,
});
const desktop = begin(false);
desktop.failure('gpu');
desktop.start(false);
desktop.cast('fire');
assert.deepEqual(events.map(e => e.name), ['sandbox_started', 'sandbox_first_cast']);
assert(events.every(e => !('mobile' in e.props) && !('launch_seconds' in e.props)));
events.length = 0;

const failed = begin();
failed.failure('load');
failed.failure('gpu');
assert.deepEqual(events.map(e => e.name), ['sandbox_loading', 'sandbox_issue']);
assert.equal(of('sandbox_issue')[0].reason, 'load');
assert.equal(of('sandbox_issue')[0].playing, false);
assert(!('controls' in of('sandbox_loading')[0]));

const phone = begin();
phone.frame(5000);
phone.start(false, true);
phone.start(true);
for (let i = 0; i < 1500; i++) phone.frame(20);
for (let i = 0; i < 100; i++) phone.cast('fire');
assert.equal(of('sandbox_started')[0].auto, true);
assert.equal(of('sandbox_milestone')[0].auto, true);
phone.failure('unexpected error /private');
phone.failure('frame');
phone.end('switch');
assert.equal(of('sandbox_loading').length, 2);
assert.equal(of('sandbox_started').length, 1);
assert.equal(of('sandbox_first_cast').length, 1);
assert.equal(of('sandbox_first_cast')[0].seconds, 30);
assert.equal(of('sandbox_issue').length, 2);
assert.equal(of('sandbox_issue')[1].reason, 'error');
assert.equal(of('sandbox_issue')[1].playing, true);
for (const name of ['sandbox_started', 'sandbox_first_cast']) {
  const props = of(name)[0];
  assert.equal(props.mobile, true);
  assert.equal(props.controls, 'touch');
  assert(props.launch_seconds >= 0);
}
assert.deepEqual(of('sandbox_milestone').map(p => [p.milestone, p.fps, p.slow_frame_pct]), [[10,50,0],[30,50,0]]);
assert.equal(of('sandbox_ended')[0].casts, 100);
assert.equal(of('sandbox_ended')[0].to_map, 'meadow');

begin().start(true, true);
begin().start(false, false);
assert.deepEqual(of('sandbox_started').map(p => p.controls), ['touch','pad','keys']);
for (const { name, props } of events) {
  assert(Object.keys(props).length <= 12, name);
  for (const v of Object.values(props))
    assert(Number.isFinite(v) || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 64));
}
assert(events.every(e => !('friends_role' in e.props)));
events.length = 0;
const shared = createSandboxEvents({
  map: 'bellwater', grade: { name: 'performance', auto: true }, mobile: true, friendsRole: 'guest',
});
shared.start(false, true);
shared.cast('purple');
for (let i = 0; i < 500; i++) shared.frame(20);
shared.end('pagehide');
for (const name of ['sandbox_loading', 'sandbox_started', 'sandbox_first_cast'])
  assert.equal(of(name)[0].friends_role, 'guest');
assert.equal(of('sandbox_milestone')[0].fps, 50);
assert(events.every(e => Object.keys(e.props).length <= 12));
const solo = begin();
solo.start(false, true);
solo.end('friends');
assert(!('to_map' in of('sandbox_ended').at(-1)));

globalThis.patch.track = () => { throw Error('SDK unavailable'); };
begin().failure('gpu');
delete globalThis.patch;
begin().start(false, true);
console.log('Phone Sandbox events passed. Launch, failures, inputs, first cast, rate and property limits.');
