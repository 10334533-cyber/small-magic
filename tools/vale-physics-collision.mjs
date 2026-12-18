// CPU fixture for the native binding. No renderer, server or WebGPU needed.
// node tools/vale-physics-collision.mjs [--world]
import assert from 'node:assert/strict';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { Walker } from '../src/player.js';
import { createStructureModel } from '../src/vale/destruction-model.js';
import { createPhysicsCollision } from '../src/vale/physics-collision.js';

const vec = (x, y, z) => new Vector3(x, y, z);
const eps = (actual, expected) => {
  assert.ok(actual !== null && Math.abs(actual - expected) < .0001, `Expected ${expected}, got ${actual}`);
};
const world = {
  vale: {}, start: { x: 0, z: 0, yaw: 0 }, colliders: [],
  bounds: { x0: -100, x1: 100, z0: -100, z1: 100 },
  ground: () => 0, waterAt: () => -1,
};
const model = createStructureModel({ world });
const platform = model.add({ id: 'deck', role: 'floor', x: 0, y: 4, z: 0, w: 4, h: .4, d: 4 });
const wall = model.add({ id: 'wall', x: 9, y: 1.5, z: 0, w: .4, h: 3, d: 6 });
const ramp = model.add({
  id: 'slope', x: -12, y: 1, z: 0, w: 4, h: 2, d: 3,
  hull: [-1, 0, 0, .5, 0, -1, 0, .5, 0, 0, -1, .5, 0, 0, 1, .5, 1, 1, 0, 0],
});
const bank = model.add({ id: 'bank', x: 22, y: 1, z: 0, w: 5, h: 2, d: 5 });
for (let i = 0; i < 8; i++) {
  model.add({ x: -.75 + .5 * i, y: -.1 + .23 * (i + 1), z: 25, w: .5, h: .2, d: 3, role: 'stair' });
}
model.finalize();
world.walk = model.floor;
world.ceiling = model.ceiling;
world.blockers = model.block;
const original = model.manifest();
const collision = createPhysicsCollision(model);
const ids = [5, 0, 3, 6, 4];
const idByPiece = [wall, null, null, ramp, bank, platform, null];
const clip = new Float32Array(4 * (ids.length + 1));
const matrices = new Float32Array(16 * (ids.length + 1));
const binding = {
  ids, idByPiece, bodies: idByPiece.map(() => ({})), bankIds: new Set([bank]),
  pos: new Float32Array(ids.length * 3), rot: new Float32Array(ids.length * 4),
  detached: new Uint8Array(ids.length), clipped: new Uint8Array(ids.length),
  dirty: new Int32Array(ids.length), halves: [],
  mesh: { geometry: { attributes: { aClip: { array: clip } } }, instanceMatrix: { array: matrices } },
};
function pose(k, x, y, z, q = new Quaternion()) {
  binding.pos.set([x, -z, y], k * 3);
  binding.rot.set([q.x, -q.z, q.y, q.w], k * 4);
}
function sync(...keys) {
  binding.dirty.set(keys);
  binding.count = keys.length;
  collision.syncNative(binding);
  binding.first = binding.reset = binding.clipsChanged = false;
}
function rewind() {
  binding.halves.length = 0;
  binding.detached.fill(0);
  binding.clipped.fill(0);
  binding.reset = true;
  clip.fill(0);
  sync();
  assert.deepEqual(model.manifest(), original);
  assert.equal(collision.moving, 0);
  assert.equal(collision.fragments, 0);
}
function setHalf(x, y, z, yaw) {
  const q = new Quaternion().setFromAxisAngle(vec(0, 1, 0), yaw)
    .multiply(new Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2));
  new Matrix4().compose(vec(x, y, z), q, vec(4, 4, .4)).toArray(matrices, ids.length * 16);
}

binding.first = true;
collision.bindNative(binding);
sync();
const down = vec(0, -1, 0);
eps(model.floor(0, 0), 4.2);
eps(model.ceiling(0, 0, 0), 3.8);
const walker = new Walker(world);
const idle = { look: { x: 0, y: 0 }, move: { x: 0, y: 0 } };
walker.feet.y = 4.2;
binding.detached[0] = 1;
pose(0, 17, 3, 12);
sync(0);
eps(model.floor(0, 0), 0);
assert.equal(model.ceiling(0, 0, 0), Infinity);
assert.equal(model.ray(vec(0, 8, 0), down, 10), null);
assert.equal(model.touches(vec(0, 4, 0), .5), false);
eps(model.floor(17, 12), 3.2);
eps(model.ceiling(17, 12, 0), 2.8);
eps(model.ray(vec(17, 8, 12), down, 10), 4.8);
assert.ok(model.touches(vec(17, 3, 12), .1));
walker.update(1 / 60, idle);
assert.ok(!walker.grounded && walker.feet.y > 4, 'Lost support should lead to a fall');
for (let i = 0; i < 72; i++) walker.update(1 / 60, idle);
assert.ok(walker.grounded);
eps(walker.feet.y, 0);

// A sideways deck is a wall. The same query grid drives the blocking
// cylinder, downward height slice, sphere and camera ray.
pose(0, 17, 2, 12, new Quaternion().setFromAxisAngle(vec(0, 0, 1), Math.PI / 2));
sync(0);
eps(model.floor(17, 12), 4);
eps(model.floor(18, 12), 0);
assert.ok(!model.canStand(17, 12, 0));
const feet = vec(17.1, 0, 12);
model.block(feet);
assert.ok(feet.x > 17.51 && model.canStand(feet.x, feet.z, feet.y));
binding.bodies[ids[0]] = null;
sync(0);
assert.ok(model.canStand(17, 12, 0));
eps(model.floor(17, 12), 0);
binding.cap = [true]; // A captured body can outlive its solver slot.
sync(0);
eps(model.floor(17, 12), 4);
binding.cap[0] = false;
binding.replay = true;
sync();
eps(model.floor(17, 12), 4);
binding.replay = false;
sync();
eps(model.floor(17, 12), 0);
binding.bodies[ids[0]] = {};
pose(0, 402, -30, 12);
sync(0);
assert.equal(model.touches(vec(402, -30, 12), .1), false);
pose(0, 40, -65, 12);
sync(0);
assert.equal(model.ray(vec(40, -60, 12), down, 10), null);
for (const invalid of [Infinity, Number.MAX_SAFE_INTEGER * 5, NaN]) {
  pose(0, invalid, 5, 12);
  sync(0);
  assert.equal(model.parts.get(platform).liveBody, null);
}
rewind();

// A falling slab must not eject the wizard through an adjacent wall.
binding.detached[0] = 1;
pose(0, 6.85, 1.2, 0);
sync(0);
const impact = vec(7, 0, 0);
for (let i = 0; i < 15; i++) model.block(impact);
eps(impact.x, 8.48);
walker.feet.copy(impact);
walker.shove(3, 0);
eps(walker.feet.x, 8.48);
rewind();

// Preserve a genuinely sloped hull after turning it a quarter turn.
binding.detached[2] = 1;
pose(2, 0, 1, -13, new Quaternion().setFromAxisAngle(vec(0, 1, 0), Math.PI / 2));
sync(2);
eps(model.floor(0, -12), 1.5);
eps(model.floor(0, -14), .5);
eps(model.ray(vec(0, 3, -14), down, 4), 2.5);
assert.ok(!model.touches(vec(0, 1.5, -14), .1));
assert.ok(model.touches(vec(0, .45, -14), .1));
eps(model.floor(-12, 0), 0);
rewind();

// Distinct cut planes plus a displaced second half attached to a host.
// Moving the host alone must update the second half in the same frame.
pose(0, 0, 4, 0);
binding.detached[0] = binding.clipped[0] = 1;
binding.clipsChanged = true;
binding.halves.push({ src: 0, host: 1 });
clip.set([1, 0, 0, .25], 0);
clip.set([-1, 0, 0, -.25], 4 * ids.length);
setHalf(10, 2.5, 14, Math.PI / 2);
sync();
eps(model.floor(-1, 0), 0);
eps(model.floor(.1, 0), 0);
eps(model.floor(.4, 0), 4.2);
assert.equal(model.ceiling(-1, 0, 0), Infinity);
assert.ok(model.canStand(-1, 0, 3));
assert.equal(model.ray(vec(-1, 9, 0), down, 10), null);
assert.equal(model.touches(vec(-1, 4, 0), .1), false);
eps(model.floor(10, 15), 2.7);
eps(model.floor(10, 13), 0);
binding.replay = true;
setHalf(-19, 2, 16, 0);
sync(1);
eps(model.floor(10, 15), 0);
eps(model.floor(-20, 16), 2.2);
eps(model.floor(-18, 16), 0);
binding.replay = false;
binding.halves[0].host = 3; // A non-Vale host can also carry a half.
sync();
setHalf(-25, 2, 16, 0);
sync(3);
eps(model.floor(-20, 16), 0);
eps(model.floor(-26, 16), 2.2);
binding.halves.length = 0;
clip.set([0, -1, 0, .75], 0);
sync();
eps(model.floor(-26, 16), 0);
eps(model.floor(0, 1), 4.2);
eps(model.floor(0, .5), 0);
clip.set([0, 0, 1, .05], 0);
sync(0);
eps(model.ceiling(0, 0, 0), 4.05);
rewind();
assert.equal(model.parts.get(platform).liveBody, null);
assert.equal(model.parts.get(platform).liveHalf, null);
eps(model.floor(-20, 16), 0);
eps(model.floor(0, 0), 4.2);

// A fixed bank's buried solver core is never the walking surface.
binding.detached[4] = 1;
pose(4, 20, -10, 0);
sync(4);
eps(model.floor(22, 0), 2);
model.applyBreaks([bank]);
eps(model.floor(22, 0), 0);
model.reset();
eps(model.floor(22, 0), 2);
rewind();

// Sandbox-specific jumps and stair ascent without the duel kit.
walker.place(-1.45, 25, 0);
walker.shove(3.98, 0);
eps(walker.feet.y, 1.84);
binding.detached[0] = 1;
pose(0, 0, 2.4, 0);
sync(0);
walker.place(0, 0, 0);
let peak = 0;
for (let i = 0; i < 75; i++) {
  walker.update(1 / 60, { ...idle, jump: i === 0 });
  peak = Math.max(peak, walker.feet.y);
}
eps(peak, .38);
collision.reset();
eps(model.floor(0, 0), 4.2);
assert.deepEqual(model.manifest(), original);
// The fallback cuts only the targeted IDs, then traverses their existing
// support graph. A neighbouring structure may touch the struck post.
const fallback = createStructureModel();
for (let i = 0; i < 3; i++) {
  fallback.add({ id: 'truss/' + i, group: 'truss', x: 0, z: 0, y: .5 + i, w: 1, d: 1, h: 1 });
}
fallback.add({ id: 'post', group: 'other', x: 1, z: 0, y: .5, w: 1, d: 1, h: 1 });
assert.equal(fallback.fracture(['truss/0', 'missing', 'truss/0']), 3);
assert.deepEqual(fallback.snapshot().broken, ['truss/0', 'truss/1', 'truss/2']);
eps(fallback.floor(1, 0), 1);
fallback.reset();
eps(fallback.floor(0, 0), 3);

console.log('Native collision, motion, cuts, rewind and sandbox walker passed');

// Optional authored-scene test. Only the native solver pose is synthetic.
if (process.argv.includes('--world')) {
  globalThis.location = new URL('http://localhost/?sandbox');
  const { Scene } = await import('three');
  const { createAir } = await import('../src/air.js');
  const { createWorld } = await import('../src/meadow/world.js');
  const { createBuildings } = await import('../src/vale/buildings.js');
  const { createRoads } = await import('../src/vale/roads.js');
  const ctx = { headless: true, scene: new Scene(), air: createAir(), quality: 'low',
    say() {}, async turn() {}, q: location.searchParams };
  const w = ctx.world = await createWorld(ctx);
  w.vale = ctx;
  const d = ctx.destruction = createStructureModel(ctx);
  ctx.buildings = createBuildings(ctx);
  ctx.roads = createRoads(ctx);
  d.finalize();
  const base = w.walk ?? w.ground;
  w.walk = (x, z, y) => d.floor(x, z, y, base(x, z, y));
  w.blockers = d.block;
  w.ceiling = d.ceiling;
  const x = 156.276, z = -53.222;
  const library = ctx.buildings.lots.find(l => l.id === 'academy/library');
  const upper = library.y + 4.2;
  let p;
  d.forEachNear(x, z, .1, part => {
    if (part.role === 'floor' && Math.abs(part.top - upper) < .01) p = part;
  });
  assert.ok(p, 'Library upper floor missing');
  const [qx, qy, qz, qw] = p.quaternion;
  const frame = { ids: [0], idByPiece: [p.id], bodies: [{}], pos: [p.x - 38, -p.z, p.y + 16.5],
    rot: [qx, -qz, qy, qw], halves: [], detached: [1], clipped: [0] };
  const native = createPhysicsCollision(d), wizard = new Walker(w);
  for (let i = 0; i < 24; i++) {
    wizard.place(x, z, 0);
    wizard.feet.y = w.walk(x, z, upper);
    eps(wizard.feet.y, upper);
    eps(d.ceiling(x, z, library.y), p.bottom);
    native.syncNative(frame);
    eps(w.walk(x, z, upper), library.y);
    eps(w.walk(x - 38, z, upper + 16.5), upper + 16.5);
    assert.ok(d.ceiling(x, z, library.y) > upper + 2);
    wizard.update(1 / 60, idle);
    assert.ok(!wizard.grounded && wizard.feet.y > upper - .01);
    for (let tick = 1; tick < 72 && !wizard.grounded; tick++) wizard.update(1 / 60, idle);
    assert.ok(wizard.grounded && d.canStand(x, z, library.y));
    eps(wizard.feet.distanceTo(vec(x, library.y, z)), 0);
    native.reset();
    eps(w.walk(x, z, upper), upper);
    assert.ok(w.walk(x - 38, z, upper + 16.5) < upper + 16.5);
  }
  console.log('Academy library, 24 real floor displacements, falls and restorations passed');
}
