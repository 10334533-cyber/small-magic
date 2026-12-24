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
const { createAvatar } = await import('../src/friends/avatar.js');
const { createFriendModels } = await import('../src/friends/models.js');
const { createFriendCaster } = await import('../src/friends/caster.js');
const { friendKit } = await import('../src/friends/mode.js');
const { SPELLS } = await import('../src/spells.js');

// The Cleave reticle bakes a small 2D texture even without a WebGL view.
const gradient = { addColorStop() {} };
const context = new Proxy({ createRadialGradient: () => gradient }, {
  get: (o, k) => o[k] ?? (() => {}),
});
globalThis.document = { createElement: () => ({ getContext: () => context }) };

function setup(t, mobile = false) {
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
  const caster = createFriendCaster({ scene, world, air, fx, fire, ruin, sound, walker, camera, mobile });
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
  return { scene, camera, u: air.uniforms, walker, caster, calls, edge, step, frame,
    options: { scene, world, air, fx, fire, ruin, sound, camera, mobile } };
}

// Check which spell pools Three would submit without needing a WebGL renderer.
function pools(scene) {
  const lightning = [], quads = [];
  scene.traverse(o => {
    const g = o.geometry;
    if (g?.attributes.aPrev && g.attributes.aNext && g.attributes.aLook) lightning.push(o);
    if (g?.isInstancedBufferGeometry && g.attributes.position.count === 4 && (g.attributes.aT || g.attributes.aS)) quads.push(o);
  });
  return {
    lightning,
    circles: quads.find(o => o.geometry.attributes.aR),
    beams: quads.find(o => o.geometry.attributes.aT),
    earth: quads.find(o => o.geometry.attributes.aS && !o.geometry.attributes.aR),
  };
}

test('desktop friends retain their original preallocated render pools', t => {
  const { scene, step } = setup(t);
  step();
  const { lightning, circles, beams, earth } = pools(scene);
  assert.equal(lightning.length, 1);
  assert(circles.visible && beams.visible && earth.visible);
});

test('mobile friends allocate lightning on first cast and reuse it after a reset', t => {
  const { scene, caster, edge, step } = setup(t, true);
  const impacts = [];
  caster.smite.onImpact = e => impacts.push(e.what);
  edge('select', 'smite');
  step();
  assert.equal(caster.smite.strokes, 0);
  assert.equal(pools(scene).lightning.length, 0);
  edge('press');
  step(12);
  const [bolt] = pools(scene).lightning;
  assert(bolt && caster.smite.phase === 'charge');
  edge('release');
  step(120);
  assert.deepEqual(impacts, ['plant', 'strike']);
  caster.reset();
  edge('press');
  step(1);
  assert.equal(caster.smite.phase, 'charge');
  assert.equal(pools(scene).lightning.length, 1);
  assert.equal(pools(scene).lightning[0], bolt);
});

test('mobile guests hide empty circles and beams while keeping the shot and its tail', t => {
  const { scene, caster, step } = setup(t, true);
  const { circles, beams, earth } = pools(scene);
  const stars = caster.constellation;
  step();
  assert(!circles.visible && !beams.visible && !earth.visible);
  caster.earth.circleAt({ x: 1, z: -4 });
  step();
  assert(earth.visible);
  caster.earth.drop();
  const eye = { eye: caster.eye.position, quat: caster.eye.quaternion };
  stars.hold(true, 0, eye, null, 22);
  step();
  assert(circles.visible && !beams.visible && !earth.visible);
  stars.hold(false, 0, eye, null, 0);
  step(2);
  assert(beams.visible && circles.visible);
  for (let i = 0; i < 100 && stars.flying; i++) step();
  assert.equal(stars.flying, 0);
  assert(beams.visible);
  step(30);
  assert(!circles.visible && !beams.visible);
});

test('mobile guests keep Great Constellation visible through the hold and close-up beam', t => {
  const { scene, camera, caster, step } = setup(t, true);
  const { circles, beams } = pools(scene);
  step();
  camera.position.copy(caster.eye.position);
  const eye = { eye: caster.eye.position, quat: caster.eye.quaternion };
  assert(caster.constellation.great(eye, true));
  step(45);
  assert(circles.visible && !beams.visible);
  caster.constellation.looseGreat(eye);
  step();
  assert(circles.visible && beams.visible);
  step(18);
  assert(!circles.visible && beams.visible);
  caster.reset();
  step();
  assert(!circles.visible && !beams.visible);
});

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

test('three remote seats can enter, leave and return without replacing local water or lights', t => {
  const { options, caster, frame, scene, u, edge, step } = setup(t);
  const { world, ruin } = options;
  const fields = [];
  ruin.peerFields = seat => { fields.push(seat); return ruin; };
  const shared = world.flooded;
  edge('press', 'purple');
  step(140);
  u.uRing.value[0].set(40, 10, 6, .8);
  u.uRiftPhase.value.z = .9;
  const add = seat => createFriendCaster({ ...options, seat, walker: new Walker(world) });
  const two = add(2), three = add(3);
  assert.deepEqual(fields, [2, 3]);
  assert.equal(world.flooded, shared);
  u.uRing.value[0].w = 0;
  u.uRiftPhase.value.z = 0;
  const idle = { ...frame, down: false, hand: 'growth' };
  for (const peer of [two, three]) peer.tick(1 / 30, idle);
  const local = JSON.stringify(u);
  // Dispose out of construction order, as when a host closes a room.
  two.dispose();
  scene.onBeforeRender();
  assert.ok(u.uPurpleSky.value.w > .1);
  assert.equal(u.uRiftPhase.value.z, 0, 'a late join inherited an active Rift');
  assert(!u.uRing.value.some(v => v.w));
  scene.onAfterRender();
  assert.equal(JSON.stringify(u), local);
  assert.equal(world.flooded, shared);
  caster.dispose();
  assert.equal(world.flooded, shared);
  three.domain.cast('shrine', new Vector3(8, 0, 12));
  for (let i = 0; i < 120 && !world.flooded(8, 12); i++) three.tick(1 / 30, idle);
  assert(world.flooded(8, 12));
  assert(!world.flooded(250, 250));
  three.reset();
  assert(!world.flooded(8, 12));
  three.dispose();
  assert.equal(world.flooded, undefined);
});

test('the local player stays actor zero and each guest reuses an independent rig', t => {
  const { options, frame, walker } = setup(t);
  const mock = () => ({
    is: { dead: false }, body: { visible: true, removeFromParent() {} },
    mixer: { stopAllAction() {} }, figure: { traverse() {} },
    wear(tint) { this.tint = tint; }, drive(state) { this.pose = state; }, update() {},
  });
  const me = mock(), model = mock(), vale = { players: [{ id: 0, model: me }] };
  let extra = 0;
  const rigs = createFriendModels({ me, model, vale, wizards: { make() { extra++; return mock(); } } });
  rigs.local(2);
  const avatars = new Map();
  for (const seat of [0, 3, 1]) {
    const player = rigs.get(seat);
    const avatar = createAvatar({ ...options, walker, me, model: player });
    avatars.set(seat, avatar);
    rigs.show(seat, avatar.remote, true);
    rigs.show(seat, avatar.remote, true);
    avatar.receive({ ...frame, p: [1, 0, seat], v: [0, 0, 0], aspect: 1.8, fov: 71 });
    assert.equal(avatar.update(.016).fov, 71);
    avatar.drive(.016, { lean: [.45, 0] });
    assert.equal(player.pose.z, seat);
  }
  assert.equal(rigs.get(0), model);
  assert.equal(extra, 2);
  assert.equal(new Set(vale.players.map(p => p.model.tint)).size, 4);
  assert.deepEqual(vale.players.map(p => p.id), [0, 1, 2, 3]);
  const guest = rigs.get(3), avatar = avatars.get(3);
  avatar.show(false);
  rigs.show(3, avatar.remote, false);
  assert.equal(vale.players.length, 3);
  assert.equal(guest.body.visible, false);
  avatar.show(true);
  rigs.show(3, avatar.remote, true);
  avatar.receive({ ...frame, p: [120, 0, 4], v: [0, 0, 0] });
  avatar.drive(.016, {});
  assert.equal(rigs.get(3), guest);
  assert.equal(guest.pose.x, 120);
  assert.deepEqual(guest.pose.lean, [0, 0]);
  assert.equal(extra, 2);
  rigs.dispose();
  assert.equal(vale.players.length, 1);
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
