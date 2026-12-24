// node --test tools/friends-sky-test.mjs
// The real controllers, without a sound sink, on a flat piece of ground.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Scene, Vector3 } from 'three';

globalThis.location = new URL('http://127.0.0.1/' + 'a'.repeat(32) + '/?sandbox&friends=host');
const { createAir } = await import('../src/air.js');
const { createFx } = await import('../src/fx.js');
const { createSky, gazeSlow, watchSky } = await import('../src/friends/sky.js');

function setup(host = true) {
  const air = createAir(), fx = createFx(air, () => 2), camera = new PerspectiveCamera();
  const world = {
    trees: [null], nearTrees: () => [], ground: () => 0, water: -99, grassAt: () => 1, digs: false,
    bare() {}, scour() {}, mark() {}, dig() {}, gash() {}, tellDug() {},
  };
  const from = { feet: new Vector3(), yaw: Math.PI, pitch: 0 };
  const target = { feet: new Vector3(0, 0, -20) };
  const tip = new Vector3(.2, 2, 0), grip = new Vector3(.1, 1.4, 0);
  const eye = camera.position.set(0, 1.5, 0), aim = new Vector3(0, 0, -1);
  const kit = { ...createSky({ scene: new Scene(), world, air, fx, camera }), spells: {} };
  const { smite, gaze } = kit;
  const events = [];
  let live = true;
  const targets = [{ index: 1, generation: 0, target, live: () => live, deal: (...args) => events.push(args) }];
  const watch = watchSky({ kit, from, targets, host });
  function step(n) {
    const dt = 1 / 30;
    for (let i = 0; i < n; ++i) {
      air.uniforms.uNow.value += dt;
      gaze.who(from.feet); smite.who(from.feet, tip, grip);
      if (gaze.phase === 'open') gaze.hold(dt);
      smite.update(dt, dt); gaze.update(dt, dt, camera);
      watch.tick(dt); fx.update(dt);
    }
  }
  return { smite, gaze, step, events, target, eye, aim, tip, body: kit.spells.foeBody, watch, stop() { live = false; } };
}

test('Spear clips to the nearest obstruction and releases its pin on travel, reset or truce', () => {
  const { body, target, eye, aim, watch, stop } = setup();
  assert.equal(body.ray(eye, aim, 10), null);
  const pin = body.pin(body.ray(eye, aim, 30));
  target.feet.x += 3;
  assert.equal(pin.at(new Vector3()).x, 3);
  assert.equal(pin.detached(), false);
  target.feet.x += 30;
  assert.equal(pin.detached(), true);
  const above = target.feet.clone().setY(15);
  const vertical = body.pin(body.ray(above, new Vector3(0, -1, 0), 15));
  assert.equal(vertical.detached(), false);
  watch.reset();
  assert.equal(vertical.detached(), true);
  stop();
  assert.equal(body.ray(above, new Vector3(0, -1, 0)), null);
});

test('Spear impacts exactly once on plant, then once on lightning even as the wizard moves', () => {
  const { body, eye, aim, smite, tip, target, step, events } = setup();
  const hit = body.ray(eye, aim);
  smite.begin();
  smite.hold(.5, hit.point);
  smite.release(hit.point, tip, body.pin(hit));
  step(24);
  target.feet.x = 10;
  step(120);
  assert.deepEqual(events.map(e => e[4]), ['smite', 'smite']);
  assert.equal(events[1][5], 6);
});

test('Gaze hits on wake and each held beat only while the target is in its footprint', () => {
  const { gaze, step, events, target, eye, aim } = setup();
  gaze.begin(target.feet.clone(), eye, aim);
  step(42);
  assert.deepEqual(events.map(e => [e[4], e[0]]), [['gaze', 9], ['gaze', 11]]);
  assert.ok(gazeSlow(gaze, target) < 1);
  target.feet.x = 40;
  step(42);
  assert.equal(events.length, 2);
  assert.equal(gazeSlow(gaze, target), 1);
});

test('A guest sees Gaze but cannot deal damage', () => {
  const { gaze, step, events, target, eye, aim } = setup(false);
  gaze.begin(target.feet.clone(), eye, aim);
  step(42);
  assert.ok(gazeSlow(gaze, target) < 1);
  assert.deepEqual(events, []);
});
