// node tools/vale-physics-skin-map.mjs [--wide | --flight] [--cull] [--performance]
// The real Bellwater scene and native draw bridge, with synthetic moving
// poses in place of solver readback. No browser, canvas, device or server.
// Report CPU timings as diagnostics only. This does not measure game FPS.
import assert from 'node:assert/strict';
import { BoxGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three';

const compact = process.argv.includes('--performance');
globalThis.location = new URL('http://localhost/?sandbox&capture&seed=307&' + (compact ? 'q=performance' : 'quality=low'));
const { createAir } = await import('../src/air.js');
const { createWorld } = await import('../src/meadow/world.js');
const { gradeNamed } = await import('../src/quality.js');
const { createBuildings } = await import('../src/vale/buildings.js');
const { createRoads } = await import('../src/vale/roads.js');
const { createWindpump } = await import('../src/vale/windpump.js');
const { createDestruction } = await import('../src/vale/destruction.js');
const { createPhysicsPlan } = await import('../src/vale/physics-plan.js');
const { createNativeBanks } = await import('../src/vale/native-banks.js');
const { createNativeBinding } = await import('../src/vale/native-ruin-pose.js');
const ctx = {
  scene: new Scene(), air: createAir(), quality: 'low', grade: gradeNamed('low'),
  say() {}, turn: async () => {}, seed: 307, q: location.searchParams,
};
const world = ctx.world = await createWorld(ctx);
world.less(ctx.grade);
world.vale = ctx;
ctx.camera = new PerspectiveCamera(world.fov, 16 / 9, .12, world.far);
ctx.camera.position.set(-15, 8, -9);
ctx.camera.updateMatrixWorld();
const d = ctx.destruction = createDestruction(ctx);
ctx.buildings = createBuildings(ctx);
// A stub brush lets Node build the actual sign quads without a rasterizer.
globalThis.document = { createElement: () => ({ getContext: () => ({ fillText() {} }) }) };
ctx.roads = createRoads(ctx);
delete globalThis.document;
const pump = createWindpump(ctx);
const cull = process.argv.includes('--cull') && await import('./vale-architecture-cull.mjs');
if (cull) (await import('../src/vale/architecture-sprigs.js')).finishGardens(ctx);
d.finalize();

const plan = createPhysicsPlan(ctx);
plan.banks = createNativeBanks(ctx, plan);
const pieces = plan.builder.pieces, ids = pieces.filter(p => !p.fixed).map(p => p.id), n = ids.length;
const bodies = pieces.map(() => ({})), rot = new Float32Array(n * 4), pos = new Float32Array(n * 3);
const mesh = new InstancedMesh(new BoxGeometry(), undefined, n + 2);
for (const [attr, size] of Object.entries({ aLook: 1, aTint: 3, aClip: 4, aCut: 4, aRound: 1 })) {
  mesh.geometry.setAttribute(attr, new InstancedBufferAttribute(new Float32Array((n + 2) * size), size));
}
const owners = ids.map(id => d.parts.get(plan.idByPiece[id]));
const batches = new Set(), zone = [];
const flight = process.argv.includes('--flight');
const radius = flight ? 56 : process.argv.includes('--wide') ? 39 : 13;
for (const part of d.parts.values()) for (const {batch} of part.draw ?? []) batches.add(batch);
const original = [...batches].map(b => ({
  b, version: b.mesh.instanceMatrix.version, sphere: b.mesh.boundingSphere, home: b.mesh.instanceMatrix.array.slice(),
}));
function rest(k) {
  pos.set(pieces[ids[k]].pos, k * 3);
  rot.set(pieces[ids[k]].rot, k * 4);
}
for (let k = 0; k < n; k++) {
  rest(k);
  const p = owners[k];
  if (Math.hypot(p.x + 18, p.z + 6) < radius) zone.push(k);
}
assert(zone.length > 20);
if (cull) cull.checkArchitecture(ctx, batches);
if (compact) for (const b of batches) {
  assert.equal(b.end[0], b.total, 'allocated unused tiers');
  assert.equal(b.poses, b.mesh.instanceMatrix.array);
}
const native = createNativeBinding(ctx, plan, { ids, pieces, bodies, pos, rot, mesh, halves: [], cap: [] });
native.sync(false, true);
if (compact) for (const b of batches) assert.notEqual(b.poses, b.mesh.instanceMatrix.array, 'missing native rest matrices');
assert.equal(d.stats().moving, 0);
for (const { b, version } of original) assert.equal(b.mesh.instanceMatrix.version, version);

function restored() {
  assert.equal(d.stats().moving, 0);
  assert.equal(d.broken, 0);
  for (const { b, sphere, home } of original) {
    assert.equal(b.motion, null);
    assert.equal(b.mesh.boundingSphere, sphere);
    assert.deepEqual(b.mesh.instanceMatrix.array, home);
  }
}

const elapsed = [], frames = 18, center = new Vector3();
let bytes = 0, rows = 0;
for (let f = 0; f < frames; f++) {
  const start = performance.now();
  for (const k of zone) {
    pos[k * 3] += .08;
    pos[k * 3 + 2] += .36;
    native.mark(k);
  }
  native.sync(false, true);
  elapsed.push(performance.now() - start);
  d.update(0);
  if (!f) {
    for (const k of zone) for (const { batch, i } of owners[k].draw ?? []) {
      rows++;
      const spans = batch.mesh.instanceMatrix.updateRanges;
      assert(spans.some(r => r.start <= 16*i && r.start + r.count >= 16*(i+1)), 'missing matrix upload');
    }
  }
  bytes = 0;
  for (const b of batches) {
    const m = b.mesh.instanceMatrix;
    for (const span of m.updateRanges) bytes += span.count * 4;
    m.clearUpdateRanges(); // simulate consumption by the renderer
  }
}
assert.equal(d.stats().moving, zone.length);
if (cull) cull.checkMovingArchitecture(ctx, batches);
for (const k of zone) for (const { batch, i } of owners[k].draw ?? []) {
  const j = 16*i + 12, m = batch.mesh.instanceMatrix.array;
  center.fromArray(m, j);
  assert(Math.abs(center.x - batch.poses[j] - frames * .08) < .0002);
  assert(Math.abs(center.y - batch.poses[j + 1] - frames * .36) < .0002);
  assert(Math.abs(center.z - batch.poses[j + 2]) < .0002);
  assert(batch.mesh.boundingSphere.containsPoint(center));
}
if (flight) {
  // Differential against the original Three.js matrix path, including the
  // sign of exact zeroes in axis-aligned trim. Test all tiers' matrix rows.
  const q = new Quaternion(), unit = new Vector3(1, 1, 1), inverse = new Matrix4(), transform = new Matrix4();
  const authored = new Matrix4(), expected = new Matrix4();
  for (let phase = 0; phase <= 2; phase++) {
    if (phase) {
      for (const k of zone) {
        if (phase === 1) {
          const t = k * .007;
          rot.set([Math.cos(t), Math.sin(t), Math.cos(.7 * t), Math.sin(.3 * t)], k * 4);
        } else rot.set(pieces[ids[k]].rot, k * 4);
        native.mark(k);
      }
      native.sync(phase === 2, true);
    }
    for (const k of zone) {
      const p = owners[k], u = k * 3, v = k * 4;
      inverse.compose(center.copy(p), q.fromArray(p.quaternion), unit).invert();
      center.set(pos[u], pos[u + 2], -pos[u + 1]);
      q.set(rot[v], rot[v + 2], -rot[v + 1], rot[v + 3]).normalize();
      transform.compose(center, q, unit).multiply(inverse);
      for (const { batch, i } of p.draw ?? []) {
        const j = i * 16, actual = batch.mesh.instanceMatrix.array;
        expected.multiplyMatrices(transform, authored.fromArray(batch.poses, j));
        for (let a = 0; a < 16; a++) assert.equal(actual[j + a], Math.fround(expected.elements[a]));
      }
    }
  }
}
for (const k of zone) rest(k);
native.binding.reset = true;
native.sync(true, true);
restored();

// Moving the wooden ceiling peels the inn's turf, which is a damage bit
// rather than another body. The two paths must not undo one another.
const deck = owners.findIndex(p => p.group === 'inn/taproom' && p.role === 'roof' && p.mat === 'wood' && p.w > 8);
assert(deck >= 0);
pos[3 * deck + 2] += 2;
native.mark(deck);
native.sync(false, true);
assert(owners[deck].detached && plan.banks.snapshot());
if (cull) cull.checkMovingArchitecture(ctx, batches);
rest(deck);
native.mark(deck);
native.sync(true, true);
plan.banks.reset();
restored();

// Fixed art disappears at the vacant source. The windpump travels with
// its pier. Both return on reversal without publishing a simulated break.
function displace(k, lift) {
  if (lift) pos[k * 3 + 2] += 2;
  else rest(k);
  native.mark(k);
  native.sync(false, true);
}
const sign = owners.findIndex(p => p.id.endsWith('sign/orchard/board-0'));
const wall = owners.findIndex(p => p.id === 'road/field/west/boundary-0');
const well = owners.findIndex(p => p.group === 'academy/fountain');
const bed = owners.findIndex(p => p.group === 'academy/library' && p.role === 'prop' && p.w === 5.56);
const tile = owners.findIndex(p => p.id === 'academy/library/foundation');
assert([sign, wall, well, bed, tile].every(k => k >= 0));
const revision = d.revision;
const letters = ctx.scene.getObjectByName('Bellwater — painted directions').geometry.attributes.position.array;
const painted = letters.slice();
displace(sign, true);
assert(letters.slice(0, 24).every(x => x === 0));
assert.deepEqual(letters.slice(24), painted.slice(24));
displace(sign, false);
assert.deepEqual(letters, painted);
ctx.camera.position.copy(owners[wall]);
pump.update(0, ctx.camera);
const rotor = ctx.scene.getObjectByName('Cider Hill · orchard windpump');
const hub = rotor.position.clone(), facing = rotor.quaternion.clone();
assert(rotor.visible);
displace(wall, true);
assert(rotor.visible && Math.abs(rotor.position.y - hub.y - 2) < .0001);
// Continuous motion in replay, with no change of detached state. The head
// pivots around the stone pier while the sails rewind the recorded gust.
// Give the rotor a real forward history. Rewind cannot precede its spawn.
const quiet = pump.stats(), wind = ctx.air.uniforms.uWind, breeze = wind.value.z;
wind.value.z = 1.8;
for (let i = 0; i < 6; ++i) pump.update(1/60);
const post = owners[wall], start = pump.stats().angle;
const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), .58);
const turned = tilt.clone().multiply(new Quaternion().fromArray(post.quaternion));
rot.set([turned.x, -turned.z, turned.y, turned.w], wall * 4);
native.mark(wall);
native.sync(true, true);
assert(start > quiet.angle && pump.stats().speed > quiet.speed);
// The clock reports the time actually unwound, even through still air.
ctx.rewound = .1;
pump.update(0);
assert(pump.stats().angle < start);
assert(rotor.position.distanceTo(hub.clone().sub(post).applyQuaternion(tilt).add(post.liveBody)) < .0001);
assert(rotor.quaternion.angleTo(tilt.multiply(facing)) < .0001);
assert(Math.abs(pump.stats().angle - quiet.angle) < 1e-10);
assert(Math.abs(pump.stats().speed - quiet.speed) < 1e-10);
ctx.rewound = 0;
wind.value.z = breeze;
// Standalone preview calls can also fall back to the air clock.
delete ctx.rewound;
ctx.air.uniforms.uNow.value += .1;
pump.update(.1);
assert(pump.stats().angle > quiet.angle);
ctx.air.uniforms.uNow.value -= .1;
pump.update(0);
assert(Math.abs(pump.stats().angle - quiet.angle) < 1e-10);
displace(wall, false);
assert(rotor.visible && rotor.position.equals(hub) && rotor.quaternion.equals(facing));
ctx.quality = 'high';
ctx.camera.position.copy(owners[well]);
ctx.buildings.update(0, ctx.camera);
const spray = ctx.scene.getObjectByName('Academy · fountain streams');
assert(spray.visible);
displace(well, true);
assert(!spray.visible);
displace(well, false);
assert(spray.visible);
ctx.camera.position.copy(owners[bed]);
ctx.vegetation = { revision: 0 };
world.trees = [{ x: owners[bed].x, z: owners[bed].z, burnt: 0, frost: 0, burning: 0 }];
ctx.buildings.update(0, ctx.camera);
const leaves = ctx.scene.getObjectByName('Spellhouse · reading oak').geometry.drawRange;
const rays = ctx.scene.getObjectByName('Spellhouse · canopy light').geometry.drawRange;
const full = leaves.count, lit = rays.count;
displace(bed, true);
displace(tile, true);
ctx.buildings.update(0, ctx.camera);
assert(leaves.count < full);
assert.equal(rays.count, lit - 6);
displace(bed, false);
displace(tile, false);
ctx.buildings.update(0, ctx.camera);
assert.equal(leaves.count, full);
assert.equal(rays.count, lit);
assert.equal(d.revision, revision);
restored();
// The clock in main passes zero world time during a rewind. Stop halfway
// with a fallen slab already in mid-air. Its old contact should clear even
// if the player never releases Time or moves the camera again.
{
  const { n, x0, z0, size } = world.lineGrid;
  const x = -38.25, z = -57.75;
  const k = Math.floor((z - z0) * n / size) * n + Math.floor((x - x0) * n / size);
  const press = world.rubbleGrass(), h = world.ground(x, z);
  ctx.camera.position.set(x, h + 2, z);
  function fall(height, replay) {
    pos.set([x, -z, h + height], tile * 3);
    rot.set([0, 0, 0, 1], tile * 4);
    native.mark(tile);
    native.sync(replay, true);
    d.update(replay ? 0 : 1 / 60, ctx.camera, 1 / 60);
  }
  assert(!press.occupied(k));
  fall(.08, false);
  assert(press.occupied(k), 'slab should flatten the grass');
  fall(.08, true);
  fall(12, true);
  for (let i = 0; i < 14; i++) d.update(0, ctx.camera, 1 / 60);
  assert(!press.occupied(k), 'stale footprint while Time is paused');
  fall(.08, true);
  for (let i = 0; i < 14; i++) d.update(0, ctx.camera, 1 / 60);
  assert(press.occupied(k), 'the contact should be rebuilt in reverse');
  displace(tile, false);
  d.update(0, ctx.camera, 1 / 60);
  assert(!press.occupied(k));
  assert.equal(d.revision, revision);
  restored();
}
console.log({
  owners: d.count, instances: d.stats().instances, batches: batches.size,
  moving: zone.length, movedRows: rows, uploadBytes: bytes,
  firstMs: elapsed[0].toFixed(3), medianMs: elapsed.slice(5).sort((a,b) => a-b)[6].toFixed(3),
});
native.dispose();
pump.dispose();
ctx.roads.dispose();
ctx.buildings.dispose();
d.dispose();
mesh.geometry.dispose();
mesh.material.dispose();
mesh.dispose();
