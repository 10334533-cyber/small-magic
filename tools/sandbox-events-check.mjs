// node tools/sandbox-events-check.mjs. No browser, network, timers or real Patch SDK.
import assert from 'node:assert/strict';
import { createSandboxEvents } from '../src/sandbox-events.js';
import { createSpellUse } from '../src/spell-use.js';

const events = [];
globalThis.patch = { track(name, props) { events.push({ name, props }); } };
const of = name => events.filter(e => e.name === name).map(e => e.props);
const grade = { name: 'high', auto: true };
const visit = createSandboxEvents({ map: 'bellwater', grade });
let mode = null;
const use = createSpellUse({ mode: () => mode, onCast: visit.cast });
function frames(n, ms) { for (let i = 0; i < n; i++) visit.frame(ms); }

// Warmup and page load are not play. A click on the map or an initial spawn
// before start cannot produce an engagement event.
visit.frame(7000);
visit.open(false);
visit.travel('bellbridge');
visit.end('pagehide');
assert.equal(events.length, 0);
visit.start(false);
visit.start(true);
assert.deepEqual(of('sandbox_started'), [
  { sandbox_map: 'bellwater', quality_level: 'high', seconds: 0, controls: 'keys', auto: true },
]);
frames(500, 20);
use.cast('fire'); // paused
mode = 'sandbox';
use.cast('explosion');
use.cast('fire');
use.cast('fire');
assert.equal(of('sandbox_first_cast').length, 1);
assert.equal(of('sandbox_first_cast')[0].spell, 'blast');
assert.equal(of('sandbox_first_cast')[0].seconds, 10);
visit.open(true);
visit.travel('inn');
visit.open(false);
visit.travel('inn');
visit.open(false);
visit.travel('cider');
assert.deepEqual(of('sandbox_map_opened').map(x => x.via), ['shortcut']);
assert.deepEqual(of('sandbox_travel').map(x => x.destination), ['inn']);
grade.name = 'medium';
frames(500, 20);
frames(250, 40);
assert.deepEqual(of('sandbox_milestone'), [{
  sandbox_map: 'bellwater', quality_level: 'high', seconds: 10, milestone: 10, auto: true,
  casts: 0, distinct_spells: 0, map_opens: 0, travels: 0, destinations: 0, fps: 50, slow_frame_pct: 0,
}, {
  sandbox_map: 'bellwater', quality_level: 'medium', seconds: 30, milestone: 30, auto: true,
  casts: 3, distinct_spells: 2, map_opens: 3, travels: 3, destinations: 2, fps: 37.5, slow_frame_pct: 33.3,
}]);
frames(30000, 20);
assert.deepEqual(of('sandbox_milestone').map(x => x.milestone), [10, 30, 120, 300, 600]);
assert.equal(of('sandbox_milestone')[2].fps, 50);
assert.equal(of('sandbox_milestone')[2].slow_frame_pct, 0);
for (const key of ['earth', 'cleave', 'zenith', 'frost', 'time', 'gaze']) use.cast(key);
use.said('left');
assert.equal(of('spells_used')[0].casts, 9);
assert.equal(Object.keys(of('spells_used')[0]).length, 12);
visit.end('switch');
visit.end('pagehide');
visit.frame(5000);
assert.equal(of('sandbox_ended').length, 1);
assert.equal(of('sandbox_ended')[0].to_map, 'meadow');
assert.equal(of('sandbox_ended')[0].seconds, 630);
assert.equal(of('sandbox_ended')[0].casts, 9);
assert.equal(of('sandbox_ended')[0].distinct_spells, 8);

for (const why of ['switch', 'title', 'pagehide']) {
  const classic = createSandboxEvents({ map: 'meadow', grade });
  classic.start(true);
  classic.frame(16);
  classic.end(why);
  const exit = of('sandbox_ended').at(-1);
  assert.equal(exit.sandbox_map, 'meadow');
  assert.equal(exit.why, why);
  assert.equal(exit.to_map, why === 'switch' ? 'bellwater' : undefined);
  assert(!('fps' in exit));
}

for (const { name, props } of events) {
  assert.match(name, /^[a-z][a-z0-9_]{0,39}$/);
  assert(Object.keys(props).length <= 12, name);
  for (const [key, value] of Object.entries(props)) {
    assert.match(key, /^[a-z][a-z0-9_]{0,39}$/);
    assert(Number.isFinite(value) || typeof value === 'boolean' || (typeof value === 'string' && value.length <= 64));
  }
}
globalThis.patch.track = () => { throw Error('unavailable'); };
createSandboxEvents({ map: 'meadow', grade }).start(false);
delete globalThis.patch;
createSandboxEvents({ map: 'bellwater', grade }).start(true);
console.log('Sandbox events OK. Two maps, first actions, milestones, quality changes, exits and property limits.');
