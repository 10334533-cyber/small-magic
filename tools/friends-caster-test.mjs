// node --test tools/friends-caster-test.mjs
// Use the game's casters, particles and uniforms. Flat land and recording
// hooks let us inspect the gameplay effects without a browser or server.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three';

globalThis.location = new URL('http://127.0.0.1/' + 'a'.repeat(32) + '/?sandbox&friends=host');
const { createAir } = await import('../src/air.js');
const { createFx } = await import('../src/fx.js');
const { Walker } = await import('../src/player.js');
const { createFriendCaster } = await import('../src/friends/caster.js');
const { friendKit } = await import('../src/friends/mode.js');
const { SPELLS } = await import('../src/spells.js');

// The Cleave reticle bakes a small 2D texture even without a WebGL view.
const gradient = { addColorStop() {} };
const context = new Proxy({ createRadialGradient: () => gradient }, {
  get: (o, k) => o[k] ?? (() => {}),
});
globalThis.document = { createElement: () => ({ getContext: () => context }) };

function setup(t) {
  const scene = new Scene(), camera = new PerspectiveCamera(), air = createAir();
  const fx = createFx(air, () => 2), calls = [];
  const record = name => () => { calls.push(name); };
  const world = {
    start: { x: 0, z: 0, yaw: 0 }, bounds: { x0: -320, x1: 320, z0: -288, z1: 288 },
    trees: [null], nearTrees: () => [], ground: () => 0, water: -99, grassAt: () => 1, digs: true,
    aim(p, d) { return { point: p.clone().addScaledVector(d, 12).setY(0), dist: 12, ground: true }; },
    state: { data: new Uint8Array(64 * 64 * 4), N: 64, x0: -32, z0: -32, cell: 1, touch() {} },
    gash: record('gash'), dig: record('dig'), mark: record('mark'), tellDug: record('tellDug'),
    boil: record('boil'), unboil: record('unboil'),
    purpleWeather(dir, w) { air.uniforms.uPurpleSky.value.set(dir.x, dir.y, dir.z, w); },
  };
  const dark = { x: 0, y: 0, z: 0, power: 0 };
  const fire = { lamps: () => [dark, dark], fan: record('fan'), ignite: record('ignite'), kindle: record('kindle'),
    quench: record('quench'), regrow: record('regrow'), scorch: record('scorch') };
  const ruin = { ray: () => null, touches: () => false, blast: record('blast'), heave: record('heave'),
    push: record('push'), gust: record('gust') };
  const sound = { friendCue: () => what => calls.push(what) };
  const walker = new Walker(world);
  camera.position.set(-8, 3, 8);
  const before = scene.onBeforeRender, after = scene.onAfterRender;
  const caster = createFriendCaster({ scene, world, air, fx, fire, ruin, sound, walker, camera });
  t.after(() => {
    caster.dispose();
    assert.equal(scene.children.length, 0);
    assert.equal(scene.onBeforeRender, before);
    assert.equal(scene.onAfterRender, after);
  });
  const frame = { p: [2, 0, 0], q: [-.05996, 0, 0, .9982], eye: [2, 1.66, 0], tip: [2.5, 1.66, -1],
    y: Math.PI, pitch: .12, hand: 'red', down: false };
  function edge(action, key = frame.hand) {
    frame.hand = key;
    frame.down = action === 'press';
    caster.event(action, key, frame);
  }
  function step(frames = 1) {
    for (let i = 0; i < frames; i++) {
      air.uniforms.uNow.value += 1 / 30;
      caster.tick(1 / 30, frame);
      fx.update(1 / 30);
    }
  }
  return { scene, camera, u: air.uniforms, walker, caster, calls, edge, step };
}

test('the shared spell bar uses native casts, including taps between frames', t => {
  const { caster, calls, edge, step, walker } = setup(t);
  // Frames held and frames after release at 30 Hz.
  const cases = [
    ['red', 120, 20, 'redImpact'], ['purple', 150, 90, 'gash'], ['vermilion', 0, 1, 'vermilion'],
    ['fire', 0, 1, 'fireThrow'], ['wind', 15, 1, 'gust'], ['growth', 8, 1, 'regrow'],
    ['frost', 7, 1, 'quench'], ['zenith', 126, 135, 'sunImpact'], ['explosion', 135, 125, 'friendExplosion'],
  ];
  // The remaining spells require a second wizard, steering, or a real
  // heightfield. Exercise their committed casts in the browser suites.
  for (const key of friendKit) {
    edge('select', key);
    assert.equal(SPELLS[caster.spells.selected].key, key);
  }
  for (const [key, held, released, effect] of cases) {
    caster.reset();
    assert.equal(caster.active, null);
    calls.length = 0;
    edge('select', key);
    edge('press');
    step(held);
    assert.equal(caster.active, key);
    if (key === 'red' || key === 'purple') assert.equal(caster[key].phase, 'pin');
    if (key === 'frost') assert.equal(caster.frost.from, walker.feet);
    const pours = key === 'growth' || key === 'frost';
    assert.equal(caster.pose.pour, pours);
    edge('release');
    step(released);
    assert.equal(caster.active, pours ? null : key);
    assert.ok(calls.includes(effect), effect);
    if (key === 'explosion' || key === 'red') assert.ok(calls.includes('blast'));
  }
});

test('a cancelled charge, stale network pose or changed hand cannot relaunch a spell', t => {
  const { caster, calls, edge, step } = setup(t);
  edge('press', 'red');
  step(15);
  edge('cancel');
  step(50);
  assert.equal(caster.active, null);
  assert.ok(!calls.includes('redFire'));
  edge('press', 'purple');
  step(10);
  caster.reset();
  step(1);
  assert.equal(caster.purple.phase, 'idle');
  edge('press', 'frost');
  step(1);
  edge('select', 'red');
  step(1);
  assert.equal(caster.active, null);
});

test('Purple leaves the observer camera clear and preserves concurrent local lighting', t => {
  const { scene, camera, u, edge, step } = setup(t);
  edge('press', 'purple');
  step(150);
  const rubble = scene.children[0].children.find(o => o.isInstancedMesh && o.geometry.type === 'DodecahedronGeometry');
  const matrix = new Matrix4();
  function size(i) {
    rubble.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixScale(matrix).length();
  }
  const stones = Array.from({ length: rubble.count }, (_, i) => i);
  const largest = stones.reduce((a, b) => size(a) > size(b) ? a : b);
  rubble.getMatrixAt(largest, matrix);
  camera.position.setFromMatrixPosition(matrix);
  step();
  assert.equal(size(largest), 0);
  assert.ok(stones.some(i => size(i) > .02));
  scene.onBeforeRender();
  assert.ok(u.uPurpleSky.value.w > .1);
  scene.onAfterRender();
  assert.equal(u.uPurpleSky.value.w, 0);

  u.uLamp.value[0].set(1, 2, 3, 4);
  u.uLampCol.value[0].set(3, 0, 0);
  u.uLampOn.value = 1;
  u.uPurpleSky.value.set(0, 1, 0, .77);
  u.uPurpleHeat.value.set(8, .5);
  const local = JSON.stringify(u);
  scene.onBeforeRender();
  assert.equal(u.uPurpleSky.value.w, .77);
  assert.equal(u.uPurpleHeat.value.x, 8);
  assert.equal(u.uLampCol.value[0].x, 3);
  assert.ok(u.uLampCol.value[1].lengthSq() > 1);
  scene.onAfterRender();
  assert.equal(JSON.stringify(u), local);
});
