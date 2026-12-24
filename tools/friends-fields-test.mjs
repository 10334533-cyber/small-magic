// node --test tools/friends-fields-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Scene, Vector3 } from 'three';

globalThis.location = new URL('http://127.0.0.1/?sandbox&friends=host');
const { createAir } = await import('../src/air.js');
const { createFx } = await import('../src/fx.js');
const { createFields, watchFields } = await import('../src/friends/fields.js');

function setup(host = true) {
  const air = createAir(), fx = createFx(air, () => 2);
  const camera = new PerspectiveCamera(), viewer = new PerspectiveCamera();
  const eye = camera.position.set(2, 1.66, 0), tip = new Vector3(2.5, 1.66, -1);
  viewer.position.set(-80, 5, -65);
  const world = {
    trees: [], nearTrees: () => [], ground: () => 0, grassAt: () => 1, water: -99, digs: false,
    state: { data: new Uint8Array(64 * 64 * 4), N: 64, x0: -32, z0: -32, cell: 1 },
    mark() {}, scour() {}, dig() {}, tellDug() {},
    eclipse() { assert.fail('Replica changed the local eclipse'); },
    blow() { assert.fail('Replica changed the local sky'); },
  };
  const fire = { drain: () => [], near: () => 0, fan() {}, ignite() {}, quench() {}, scorch() {} };
  const kit = createFields({ scene: new Scene(), world, air, fx, fire, viewer });
  const { hole, twister, gather } = kit;
  const feet = new Vector3(2, 0, -6), events = [];
  let live = true;
  const watch = watchFields({
    kit, host, target: { feet }, live: () => live,
    deal: (amount, shove, origin, bind, key, lift) => events.push({ amount, shove, key, lift }),
  });
  function step(n) {
    const dt = 1 / 30;
    while (n-- > 0) {
      air.uniforms.uNow.value += dt;
      if (hole.open) hole.hold(dt);
      if (gather.phase === 'rise' || gather.phase === 'gather') gather.hold(dt);
      hole.update(dt, dt, viewer.position);
      twister.update(dt, dt, viewer.position);
      gather.update(dt, dt, camera);
      watch.tick(dt);
      fx.update(dt);
    }
  }
  return { hole, twister, gather, feet, tip, eye, step, events, stop() { live = false; } };
}

test('Singularity at minimum cast range pulls a nearby wizard then throws them once', () => {
  const { hole, eye, step, events } = setup();
  hole.begin(new Vector3(2, 0, -22), eye);
  step(65);
  assert.ok(events.some(h => h.key === 'singularity' && h.shove < 0 && h.lift > 0));
  hole.release();
  step(20);
  assert.ok(events.every(h => h.shove <= 0), 'wave has not reached the wizard yet');
  step(80);
  assert.equal(events.filter(h => h.shove > 0).length, 1);
});

test('Tornado requires touchdown, lifts at the spout, burns hotter and tosses once', () => {
  const { twister, step, events } = setup();
  const base = new Vector3(2, 0, -9);
  twister.begin(base);
  step(10);
  twister.release();
  step(28);
  assert.equal(events.length, 0);
  twister.begin(base);
  step(80);
  assert.ok(events.some(h => h.key === 'tornado' && h.shove < 0 && h.lift > 0));
  const before = events.at(-1).amount;
  twister.temper = () => 1;
  step(12);
  assert.ok(events.at(-1).amount > before);
  twister.release();
  step(32);
  assert.equal(events.filter(h => h.shove > 0).length, 1);
});

test('Gather tracks the caster, pulls after beam contact, and hits only once on landing', () => {
  const { gather, tip, eye, feet, step, events } = setup();
  gather.begin(tip, eye);
  feet.copy(gather.ground).add(new Vector3(2, 0, 0));
  step(72);
  assert.equal(events.length, 0);
  step(100);
  assert.ok(events.some(h => h.key === 'gather' && h.shove < 0));
  gather.release();
  step(165);
  assert.equal(gather.phase, 'after');
  assert.equal(events.filter(h => h.amount > 40).length, 1);
  assert.equal(gather.busy, false);
  gather.begin(tip, eye);
  step(130);
  gather.release();
  step(165);
  assert.equal(events.filter(h => h.amount > 40).length, 2);
  gather.clear();
});

test('Guests and truces cannot apply field damage or impulses', () => {
  for (const host of [false, true]) {
    const { hole, twister, feet, eye, step, events, stop } = setup(host);
    if (host) stop();
    hole.begin(feet, eye);
    twister.begin(feet);
    step(90);
    hole.release();
    twister.release();
    step(60);
    assert.equal(events.length, 0);
  }
});
