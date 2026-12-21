// CPU-only. Uses real Bellwater instancing, collision, Time and Rift planning.
// node tools/vale-sandbox-fallback.mjs [--map] [--performance]
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';

const compact = process.argv.includes('--performance');
globalThis.location = { search: '?sandbox&syncRift' + (compact ? '&q=performance' : '') };
const { createAir } = await import('../src/air.js');
const { createTime } = await import('../src/time.js');
const { createPlanner } = await import('../src/rift-planner.js');
const { createFallbackRuin } = await import('../src/vale/sandbox-fallback.js');
const { createDestruction } = await import('../src/vale/destruction.js');
const { wedge } = await import('../src/vale/buildings-kit.js');
const v = (x, y, z) => new Vector3(x, y, z);
const up = v(0, 1, 0), front = v(0, 0, 1);
const make = () => ({
  scene: new Scene(), camera: new PerspectiveCamera(), air: createAir(), quality: 'low',
  q: new URLSearchParams(location.search), say() {}, turn: async () => {},
});
function checkBuffers(ctx) {
  for (const m of ctx.scene.children) {
    if (!m.isInstancedMesh || !m.name.startsWith('Bellwater')) continue;
    assert(m.count <= m.instanceMatrix.count);
    assert(m.instanceMatrix.array.every(Number.isFinite), m.name);
    if (m.instanceColor) assert(m.instanceColor.array.every(Number.isFinite), m.name);
  }
}
const ctx = make();
const tree = { id: 1, x: 1.4, y: 0, z: 6, h: 7, burnt: .24, burning: .1, frost: .17, warm: 0, down: false };
const world = ctx.world = {
  ground: () => 0, trees: [null, tree], treeChanged(t) { if (t.down) t.burning = 0; }, bared: 0,
  colliders: [{ tree, h: 6.6, r: .43 }],
  state: { data: new Uint8Array(4), N: 1, touch() {} },
};
ctx.vegetation = {
  revision: 0,
  applyBreaks(ids, origin) {
    if (tree.down || !ids.includes(1)) return 0;
    this.origin = origin;
    this.revision++;
    Object.assign(tree, { down: true, burnt: 1, burning: 0, frost: 0 });
    return 1;
  },
  destroyedIds: () => tree.down ? [1] : [],
  restoreDestroyed(ids) {
    if (tree.down === ids.includes(1)) return;
    this.revision++;
    Object.assign(tree, { down: false, burnt: 0, burning: 0, frost: 0 });
  },
};
const d = ctx.destruction = createDestruction(ctx);
const add = (id, x, y, z, w, h, depth, rest) => d.add({ id, x, y, z, w, h, d: depth, mat: 'stone', ...rest });
for (let i = 0; i < 3; i++) add('wall/' + i, 0, 1.5 + i * 3, 6, 4, 3, .4, { group: 'wall' });
add('back', 0, 1.5, -5, 4, 3, .4);
add('side', 31, 1.5, 6, 2, 3, .4);
add('fixed', 10, 1.5, 6, 2, 3, .4, { fixed: true });
add('gable', -20, 3, 6, 8, 6, .5, { geometry: wedge });
add('slanted', 46, 1.5, 6, 8, 3, .3, { yaw: Math.PI / 4 });
const walk = world.walk = d.floor, ceiling = world.ceiling = d.ceiling;
const r = createFallbackRuin(ctx);
const eye = v(0, 1.5, 0), wall = v(0, 1.5, 6);
const sheet = {
  eye, n: up, e1: v(-.6, 0, .8), e2: v(.8, 0, .6), theta: 1.3, reach: 15, slide: v(1, 0, 0),
};
const rest = d.manifest();
const clean = () => {
  r.reset();
  r.update(0);
  assert.equal(r.held, 0);
  assert.equal(r.broken, 0);
  assert.equal(r.treesDown, 0);
  assert.equal(r.stats().awake, 0);
  assert.equal(r.stats().rubble, 0);
  assert.equal(r.stats().moving, 0);
  assert.equal(r.stats().rocks, 0);
  assert.deepEqual(d.manifest(), rest);
  assert.equal(r.ray(eye, front, 12), 5.8);
};
assert(r.fallback);
assert.equal(r.ray(eye, front, 5), null);
assert.equal(r.ray(eye, front, 12), 5.8);
assert(r.touches(wall, .05));
assert(!r.touches(v(-16.4, 5.6, 6), .03));
assert(!r.touches(v(48, 1, 8), .05));
assert.equal(r.blast(v(10, 1, 6), 3, 3), 0);
const foot = v(0, 0, 5.78);
r.block(foot);
assert(foot.z < 5.6);
assert.equal(r.blast(wall, 2, 3), 3);
assert.equal(r.ray(eye, front, 12), null);
r.block(foot.set(0, 0, 5.78));
assert.equal(foot.z, 5.78);
assert(r.stats().awake > 0);
r.heave(0, 6, 1);
assert(r.puff(wall, 0, 10, 20, 50) > 0);
r.push(0, 6, 1, 0, 8, 15, .1);
for (let i = 0; i < 150; i++) r.update(.06);
assert(r.stats().rubble > 0);
assert.equal(r.stats().awake, 0);
assert.equal(r.ray(eye, front, 12), null);
clean();

// The cut is finite in all three dimensions. A Dismantle strip must not
// delete standing walls before its near plane or behind the cast.
assert.equal(r.cleave({ ...sheet, near: 8 }).pieces, 0);
assert.equal(r.cleave({ ...sheet, reach: 5 }).pieces, 0);
const cut = r.cleave(sheet);
assert.equal(cut.pieces, 3);
assert.equal(cut.trees, 1);
assert(d.intact('back') && d.intact('fixed'));
assert(r.hang(.2) > 0);
r.update(.01);
checkBuffers(ctx);
for (let i = 0; i < 16; i++) { r.hang(.1); r.update(.02); }
assert.equal(r.held, 0);
clean();
assert.equal(r.slash(v(-16.3, 5.5, 4), v(-16.3, 5.5, 7), .1, 6), 0);
assert.equal(r.slash(eye, wall, .35, 6), 3);
clean();
// Trunk cuts use the standing tree's actual height and width. A gust
// topples it along the travelling wave, independent of placement yaw.
r.slash(v(1.75, 6.5, 4), v(1.75, 6.5, 7), .025);
assert.equal(r.treesDown, 1);
clean();
assert.equal(r.gust(1.4, 6, -1, 0, 5, 1), 1);
assert(ctx.vegetation.origin.x > tree.x);
assert.equal(ctx.vegetation.origin.z, tree.z);
clean();

// A pillar has the same angled convex hull for floor, sweep and ray.
const pin = v(4, 1.25, 1);
const k = r.rock(pin, up);
r.update(.02);
assert.equal(world.walk(pin.x, pin.z, 2.1), 2.5);
assert(r.touches(pin, .1) && !r.touches(pin, .1, true));
assert(r.ray(v(4, 1, -2), front, 4) < 3);
r.blast(pin, 1.4, 2);
assert(r.loose(k));
r.keep(k);
r.update(.02);
assert(!r.loose(k));
r.drop(k);
r.update(.02);
assert.equal(world.walk(pin.x, pin.z, 4), 0);
assert.equal(r.ray(v(4, 1, -2), front, 4), null);
clean();
for (let i = 0; i < 421; i++) r.rock(v(i, 2, -25), up);
assert(r.loose(0) && !r.loose(420));
assert.equal(r.stats().rocks, 420);
r.update(.01);
checkBuffers(ctx);
clean();

assert(r.squashTake(wall, 4) > 0 && r.squashTall >= 8);
r.squashTo(.8, .1);
assert(!d.intact('wall/2') && d.intact('wall/0'));
r.squashTo(.03, .1);
assert(!d.intact('wall/0'));
r.squashEnd();
assert.equal(r.held, 0);
clean();
assert(r.wave(wall, 0, 3, 55, 30) > 0);
assert(d.intact('back') && d.intact('side'));
clean();
const planner = createPlanner(world, r);
r.wakeBank(eye, front, 13);
const bins = r.bankSnapshot(eye, front, planner);
assert(r.crushBank(eye, front, 5, 11.17, bins, 1, 0) >= 3);
assert.equal(r.crushBank(eye, front, 5, 11.17, bins, 1, 0), 0);
assert(d.intact('side') && d.intact('fixed') && d.intact('back'));
assert(planner.jobs.localStrips > 0);
clean();
r.orbit(wall, up, 5, 2, .3, .02);
assert(r.held > 0);
r.fling(wall, 20);
r.update(.05);
assert.equal(r.held, 0);
clean();
r.twist({ on: true, ...wall, H: 20, r0: 1, r1: 5, lx: 1, lz: 0, reach: 8, now: 1 }, .5);
assert(r.held > 0);
r.twist({ on: false }, .05);
assert.equal(r.held, 0);
clean();
const moon = v(0, 15, 6);
assert(r.moon(moon, 4, [0, 1, 0, .5], wall, 10, 1000, .05) > 0);
r.moonBurst(moon, 22);
assert.equal(r.held, 0);
clean();

// Replay the actual Time spell. Observe BOTH intermediate states, including
// the positions of an airborne chip and a pillar that only briefly existed.
Object.assign(tree, { burnt: .24, burning: .1, frost: .17 });
const inactive = { phase: 'idle', memory: () => ({}), recall() {} };
const state = { heat: new Float32Array(1), fuel: new Float32Array(1), reach: new Float32Array(1), active: new Set() };
const time = createTime({ ...ctx, ruin: r, fire: { memory: state }, blast: inactive, hole: inactive, twister: inactive });
const advance = dt => { time.before(dt); r.update(dt); time.after(dt); };
advance(.04);
r.blast(wall, 2, 3);
r.flatten(wall, 4);
const pillar = r.rock(pin, up);
advance(.05);
let saved;
d.flying.visit((piece, i) => { if (!i) saved = piece.pos.clone(); });
assert(saved);
r.drop(pillar);
advance(.05);
assert(time.entries >= 2);
time.hold(true, .05, eye);
const stopped = time.entries;
for (let i = 0; i < 12; i++) advance(0);
assert.equal(time.entries, stopped);
time.hold(true, .6, eye);
let intermediate = false;
for (let i = 0; i < 50 && time.entries; i++) {
  time.before(.015);
  r.update(0);
  if (r.stats().rocks) {
    intermediate = true;
    assert.equal(r.broken, 3);
    assert.equal(r.treesDown, 1);
    assert(r.touches(pin, .1));
    d.flying.visit((piece, j) => { if (!j) assert(piece.pos.distanceTo(saved) < 1e-5); });
  }
}
assert(intermediate);
time.end();
assert.equal(r.broken, 0);
assert.equal(r.treesDown, 0);
assert.equal(tree.burnt, .24);
assert.equal(tree.frost, .17);
assert.equal(tree.burning, .1);
assert.equal(r.stats().awake, 0);
assert.equal(r.memory.breaks.length, 0);
assert.equal(r.stats().rocks, 0);
assert.equal(r.ray(eye, front, 12), 5.8);
clean();
checkBuffers(ctx);
r.dispose();
assert.equal(world.walk, walk);
assert.equal(world.ceiling, ceiling);
d.dispose();
console.log('Passed fallback contacts, damage, cuts, pillars, pressure, Rift, air, gravity, Time and reset.');

if (process.argv.includes('--map')) {
  const { createWorld } = await import('../src/meadow/world.js');
  const { createBuildings } = await import('../src/vale/buildings.js');
  const { createRoads } = await import('../src/vale/roads.js');
  const { createVegetation } = await import('../src/vale/vegetation.js');
  const map = make();
  map.world = await createWorld(map);
  map.world.vale = map;
  const model = map.destruction = createDestruction(map);
  map.buildings = createBuildings(map);
  map.roads = createRoads(map);
  map.vegetation = createVegetation({ ...map, headless: true });
  model.finalize();
  const fallback = createFallbackRuin(map);
  const home = new Map();
  if (compact) {
    for (const part of model.parts.values()) for (const { batch } of part.draw ?? []) {
      if (home.has(batch)) continue;
      assert.equal(batch.end[0], batch.total, 'allocated unused tiers');
      assert.equal(batch.poses, batch.mesh.instanceMatrix.array, 'fallback duplicated rest matrices');
      home.set(batch, batch.properties.map(attr => attr.array.slice()));
    }
    assert(home.size > 0);
  }
  const shop = map.buildings.lots.find(l => l.id === 'bellbridge/baker');
  const c = v(shop.x, shop.y + 1, shop.z), start = c.clone().add(v(0, 0, -12));
  const plan = createPlanner(map.world, fallback);
  map.camera.position.copy(c);
  const run = action => {
    fallback.reset();
    assert(!fallback.broken && !fallback.held && !fallback.treesDown);
    action();
    fallback.update(.04);
    assert(fallback.broken > 0);
    assert(fallback.stats().moving <= fallback.stats().capacity);
    checkBuffers(map);
  };
  run(() => fallback.blast(c, 17, 3.4));
  // Rewind partially through a second district and resume with a new
  // cast. The restored prefix must survive a branch, including the
  // actual tree IDs, which may have been felled in any spatial order.
  const memory = fallback.memory;
  const previous = memory.cuts();
  const broken = model.snapshot().broken, trees = map.vegetation.destroyedIds();
  const inn = map.buildings.lots.find(l => l.id.startsWith('inn/'));
  const centre = v(inn.x, inn.y + 1, inn.z);
  const replay = () => {
    assert(memory.cuts().n > previous.n);
    memory.replay = true;
    memory.setCuts(previous);
    fallback.update(0);
    memory.restore(null, null, previous.n);
    assert.deepEqual(model.snapshot().broken, broken);
    assert.deepEqual(map.vegetation.destroyedIds(), trees);
    assert.equal(fallback.stats().moving, previous.moving);
    assert.equal(model.flying.visit(), previous.flying);
    assert.equal(fallback.memory.breaks.length, broken.length);
    checkBuffers(map);
  };
  fallback.blast(centre, 23, 4);
  fallback.update(.04);
  replay();
  fallback.orbit(centre, up, 29, 5, .8, .04);
  fallback.update(.04);
  assert(fallback.held > 0);
  replay();
  run(() => fallback.cleave({ ...sheet, eye: start, reach: 33 }));
  run(() => {
    const read = fallback.bankSnapshot(start, front, plan);
    for (let i = 0; i < 27; i++) {
      fallback.crushBank(start, front, i ? 7.5 + i * 11 / 3 : 5, 7.5 + (i + 1) * 11 / 3, read, 1, i);
      fallback.update(.03);
    }
  });
  run(() => {
    fallback.squashTake(c, 16);
    for (let i = 0; i < 20; i++) {
      fallback.squashTo(1 - i / 20, .03);
      fallback.update(.03);
    }
    fallback.squashEnd();
  });
  run(() => {
    fallback.orbit(c, up, 27, 5, .3, .02);
    assert(fallback.held > 12);
    fallback.fling(c, 18);
  });
  run(() => {
    for (let i = 0; i < 32; i++) {
      fallback.moon(c, 4, [0, 1, 0, i / 5], c, 480, 8, .05, 3, 1, 0, 1000, true);
      fallback.update(.05);
    }
    fallback.moonBurst(c, 0);
  });
  fallback.reset();
  assert(!fallback.broken && !fallback.held && !fallback.treesDown);
  for (const [batch, attrs] of home) {
    assert.equal(batch.end[0], batch.total);
    batch.properties.forEach((attr, i) => assert.deepEqual(attr.array, attrs[i]));
  }
  console.log('Passed full map checks on', model.count, 'pieces and', map.world.trees.length - 1, 'trees.');
  fallback.dispose();
  map.vegetation.dispose();
  model.dispose();
}
