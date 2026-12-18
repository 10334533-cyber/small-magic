// CPU-only regression for the visual handoff to ruin.js. Real instanced
// batches and collision queries, synthetic native solver poses. No canvas.
import assert from 'node:assert/strict';
import {
  BoxGeometry, Euler, InstancedBufferAttribute, InstancedMesh, Matrix4, PerspectiveCamera, Quaternion, Scene, Vector3,
} from 'three';
import { createDestruction } from '../src/vale/destruction.js';

const P = (x, y, z) => new Vector3(x, y, z);
const Q = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'));
const X = (p, q, size = P(1, 1, 1)) => new Matrix4().compose(p, q, size);
const near = (a, b, note) => {
  for (let j = 0; j < 16; j++) assert(Math.abs(a.elements[j] - b.elements[j]) < .00005, note + ' column ' + j);
};
const matrix = slot => {
  const m = new Matrix4();
  slot.batch.mesh.getMatrixAt(slot.i, m);
  return m;
};

const lamps = [], hidden = [];
const ctx = {
  scene: new Scene(), camera: new PerspectiveCamera(70, 1, .1, 600), quality: 'low',
  air: { uniforms: {} }, world: { ground: () => 0, registerLamp: item => lamps.push(item) },
};
const d = ctx.destruction = createDestruction(ctx);
const origin = P(4, 1, 5), initial = Q(-.17, .71, .02), original = X(origin, initial);
const root = { id: 'house', ...origin, w: 4, h: 2, d: .25, quaternion: initial, anchor: true, mat: 'plaster' };
d.add(root);
for (const x of [-1, 0, 1]) {
  const world = P(x, .42, .16).applyMatrix4(original);
  d.add({ id: 'detail/' + x, parent: 'house', solid: false, ...world,
    w: x ? .23 : 2, h: .16, d: .1, quaternion: initial, mat: x === 1 ? 'glow' : 'wood',
    detail: !x ? 3 : 1, hide: x === 1 ? value => hidden.push(value) : undefined });
  // Distant rows of the same draw belong to the house. Uploading one
  // interval spanning every neighbour's window would be wasteful.
  if (x === -1) for (let i = 0; i < 384; i++) d.add({
    id: 'neighbor/' + i, parent: 'neighbor', solid: false, x: -2, y: .5 + i / 300, z: 5,
    w: .12, h: .06, d: .05, mat: 'wood',
  });
}
d.add({ ...root, id: 'neighbor', x: -2 });
d.add({ ...root, id: 'bank', x: -7 });
d.finalize();
const owner = d.parts.get('house');
const changes = [], moves = [];
const offChange = d.onChange(ids => changes.push(ids));
const offHome = d.onHomeChange(ids => moves.push({ ids, home: d.atHome('house') }));
const art = owner.draw;
assert.equal(art.length, 4);
const mains = art.filter(slot => !slot.detail);
const wings = art.filter(slot => slot.detail && !slot.tier);
assert.equal(mains.length, 1);
assert.equal(wings.length, 2);
const seam = art.find(slot => slot.tier);
const saved = new Map();
for (const slot of art) {
  const batch = slot.batch, mesh = batch.mesh;
  saved.set(slot, { matrix: matrix(slot), sphere: mesh.boundingSphere, version: mesh.instanceMatrix.version });
}
assert.equal(lamps.length, 1);
const statics = d.stats();
assert.equal(statics.mode, 'cpu');

const ids = [2, 4, 1, 3], idByPiece = [null, null, 'house', 'bank', 'neighbor'];
const mesh = new InstancedMesh(new BoxGeometry(), undefined, 6);
const aClip = new InstancedBufferAttribute(new Float32Array(6 * 4), 4);
mesh.geometry.setAttribute('aClip', aClip);
const native = {
  ids, idByPiece, mesh, halves: [], bodies: idByPiece.map(() => ({})), bankIds: new Set(['bank']),
  cap: [], pos: new Float32Array(12), rot: new Float32Array(16), first: true,
  clipped: new Uint8Array(4), detached: new Uint8Array(4), dirty: new Int32Array(4), count: 0,
};
function set(k, p, q) {
  native.pos.set([p.x, -p.z, p.y], k * 3);
  native.rot.set([q.x, -q.z, q.y, q.w], k * 4);
}
function frame(...dirty) {
  native.count = dirty.length;
  native.dirty.set(dirty);
  d.syncNative(native);
  native.first = native.clipsChanged = native.reset = false;
}
set(0, origin, initial);
set(1, P(-2, 1, 5), initial);
set(2, P(0, 0, 0), Q(0, 0, 0));
set(3, P(-7, 1, 5), initial);
d.bindNative(native);
frame();
frame(0);
frame();
assert.equal(d.nativeRevision, 0);
for (const slot of art) assert.equal(slot.batch.mesh.instanceMatrix.version, saved.get(slot).version);

const target = P(188, 7, -211), facing = Q(.83, 1.9, -1.5), moved = X(target, facing);
set(0, target, facing);
native.detached[0] = native.detached[3] = 1;
frame(0, 3);
assert.equal(d.nativeRevision, 1);
assert.equal(d.stats().moving, 1);
assert.equal(d.broken, 0);
assert(d.intact('house'));
assert(!d.atHome('house'));
assert.deepEqual(moves, [{ ids: ['house'], home: false }]);
assert.deepEqual(changes, []);
assert.equal(lamps[0].parent.broken, true);
assert.equal(wings[0].batch.mesh.instanceMatrix.updateRanges.length, 2);
assert.deepEqual(hidden, [true]);
assert(d.touches(target, .1));
assert(!d.touches(origin, .1));
const delta = moved.clone().multiply(original.clone().invert());
for (const slot of art) {
  near(matrix(slot), delta.clone().multiply(saved.get(slot).matrix), 'rotated ' + slot.i);
  assert(slot.batch.mesh.boundingSphere.containsPoint(target));
  const spans = slot.batch.mesh.instanceMatrix.updateRanges;
  assert(spans.some(r => r.start <= slot.i * 16 && r.start + r.count >= (slot.i + 1) * 16));
}
assert.equal(wings[0].batch.mesh.visible, true); // camera initially at the home district
ctx.camera.position.copy(target).add(P(0, 0, 6));
ctx.camera.lookAt(target);
ctx.camera.updateMatrixWorld();
d.update(0);
assert(wings[0].batch.mesh.visible);
assert(wings[0].i < wings[0].batch.mesh.count);
assert(seam.i >= seam.batch.mesh.count);
ctx.quality = 'high';
d.update(0);
assert(seam.i < seam.batch.mesh.count);
assert.equal(statics.batches, d.stats().batches);
const before = mains[0].batch.mesh.instanceMatrix.version;
frame();
assert.equal(mains[0].batch.mesh.instanceMatrix.version, before);

// Cut on the owner's local X=0. The old solver draws the two halves, with
// the mirrored one travelling in a third-party host's native frame.
const offset = P(2, 3, 4), relative = Q(-.2, .6, .1);
native.clipsChanged = true;
native.clipped[0] = 1;
aClip.setXYZW(0, 1, 0, 0, 0);
aClip.setXYZW(ids.length, -1, 0, 0, 0);
native.halves.push({ src: 0, host: 2,
  rp: [offset.x, -offset.z, offset.y], rq: [relative.x, -relative.z, relative.y, relative.w] });
const turn = new Quaternion(Math.SQRT1_2, 0, 0, -Math.SQRT1_2);
for (const degrees of [-.7, .4]) {
  const turnQ = Q(.31, degrees, .12), host = P(80, 20, -9);
  set(2, host, turnQ);
  const mirror = X(host, turnQ).multiply(X(offset, relative));
  mesh.setMatrixAt(ids.length, mirror.clone().multiply(X(P(0, 0, 0), turn, P(4, .25, 2))));
  const snapshot = mesh.instanceMatrix.array.slice();
  frame(2);
  assert.equal(d.nativeRevision, 2);
  assert.deepEqual(mesh.instanceMatrix.array, snapshot);
  assert.equal(matrix(mains[0]).determinant(), 0);
  assert.equal(matrix(seam).determinant(), 0);
  for (const slot of wings) {
    const local = original.clone().invert().multiply(saved.get(slot).matrix);
    const half = local.elements[12] > 0 ? moved : mirror;
    near(matrix(slot), half.clone().scale(P(.985, .985, .985)).multiply(local), 'trim on half ' + slot.i);
  }
}
assert.equal(d.stats().fragments, 1);
native.halves.length = 0;
native.clipsChanged = native.replay = true;
native.clipped[0] = 0;
aClip.array.fill(0);
frame();
assert.equal(d.nativeRevision, 3);
assert.equal(d.stats().fragments, 0);
for (const slot of art) near(matrix(slot), delta.clone().multiply(saved.get(slot).matrix), 'rewind');
set(0, origin, initial);
native.detached.fill(0);
frame(0);
assert.deepEqual(hidden, [true, true, true, false]);
assert.equal(lamps[0].parent.broken, false);
assert.equal(d.nativeRevision, 4);
assert.deepEqual(moves.at(-1), { ids: ['house'], home: true });
assert.deepEqual(changes, []);
assert.equal(d.revision, statics.revision);
assert(d.touches(origin, .1));
for (const slot of art) {
  assert.deepEqual(matrix(slot), saved.get(slot).matrix);
  assert.equal(slot.batch.mesh.boundingSphere, saved.get(slot).sphere);
  assert.equal(slot.batch.motion, null);
}

native.replay = false;
native.bodies[ids[0]] = null;
native.detached[0] = 1;
frame(0);
for (const slot of art) assert.equal(matrix(slot).determinant(), 0);
native.bodies[ids[0]] = {};
native.detached[0] = 0;
native.reset = true;
frame();
for (const slot of art) assert.deepEqual(matrix(slot), saved.get(slot).matrix);
native.detached[0] = 1;
set(0, target, facing);
frame(0);
const intact = d.snapshot();
assert.equal(d.applyBreaks(['bank']), 1);
d.applySnapshot(intact);
for (const slot of art) near(matrix(slot), delta.clone().multiply(saved.get(slot).matrix), 'bank swaps');
assert.equal(d.applyBreaks(['house']), 1);
d.applySnapshot(intact);
for (const slot of art) near(matrix(slot), delta.clone().multiply(saved.get(slot).matrix), 'displaced snapshot');
assert.equal(d.blast(target, 5, 4), 0);
assert.equal(d.broken, 0);
assert.equal(d.flying.awake, 0);
d.reset();
for (const slot of art) assert.deepEqual(matrix(slot), saved.get(slot).matrix);
assert.equal(d.stats().moving, 0);
d.bindNative(null);
assert.equal(d.stats().mode, 'cpu');
assert.equal(d.fracture(['house']), 1);
assert.equal(d.broken, 1);
assert.deepEqual(moves.at(-1), { ids: ['house'], home: false });
assert.deepEqual(changes.at(-1), ['house']);
assert(lamps[0].parent.broken);
d.clearFlying();
d.reset();
assert.equal(d.broken, 0);
assert.deepEqual(moves.at(-1), { ids: ['house'], home: true });
offChange();
offHome();
for (const slot of art) assert.deepEqual(matrix(slot), saved.get(slot).matrix);
d.dispose();
mesh.geometry.dispose();
mesh.material.dispose();
mesh.dispose();
console.log('Vale native pose, static upload, moving trim, clip/host, rewind, reset and fallback checks passed.');
