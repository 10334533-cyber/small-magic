// node --experimental-transform-types tools/vale-native-physics-check.mjs [--plan] [--high]
// CPU only. Exercise the actual vendor Body/Joint handles, stubbing the
// device, stepping and readbacks at the boundary where WebGPU would start.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { Builder, overlapDepth, rotate } from '../src/physics/builder.ts';

const aliases = {
  'three-avbd': '../vendor/three-avbd/src/lib/world.ts',
  'three-avbd/advanced': '../vendor/three-avbd/src/lib/advanced.ts',
  'three/webgpu': '../src/physics/three-webgpu-shim.js',
};
registerHooks({
  resolve(name, context, next) {
    if (Object.hasOwn(aliases, name)) return { url: new URL(aliases[name], import.meta.url).href, shortCircuit: true };
    return next(name, context);
  },
});
const { World } = await import('three-avbd');
const { JOINT_FLOATS } = await import('three-avbd/advanced');
const { Structure } = await import('../src/physics/structure.ts');
const tuning = { density: 1, friction: 1, strength: 1 };

export function cpuWorld(failure, maxBodies = 20000) {
  const world = Object.assign(Object.create(World.prototype), {
    maxBodies, slots: [], free: [], appends: [], gone: [], writes: 0, steps: 0, liveVersion: 0,
    pendingJoints: [], joints: new Set(), rewrites: new Set(), refilters: new Set(),
    impulses: new Map(), forces: new Map(), reads: [], released: [], readAt: [],
    step() {
      this.steps++;
      for (const j of this.pendingJoints) {
        j.slot = this.joints.size;
        this.joints.add(j);
      }
      this.pendingJoints.length = 0;
    },
    async readJoints() {
      this.reads.push(this.steps);
      if (failure === 'read') throw new Error('read');
      if (failure === 'invalid') this.joints.values().next().value.pull = NaN;
    },
    solver: {
      params: {}, bodyCount: 0,
      releaseJoints(slots) { world.released.push(...slots); },
      async readJoints() {
        if (failure === 'arm') throw new Error('arm');
        if (failure === 'missing') return new Float32Array(0);
        return new Float32Array(world.joints.size * JOINT_FLOATS);
      },
    },
    device: { queue: { writeBuffer() { if (failure === 'write') throw new Error('write'); } } },
  });
  return world;
}

// Changing a ground radius need not touch the uploaded table. Exercise
// growth, compaction, equal pairs, slot reuse and the minimum four words
// through the actual solver, including a permanent collision exclusion.
{
  const { GpuSolver3D } = await import('../vendor/three-avbd/src/avbd3d/gpu/solver.ts');
  const table = { size: 256 }, ignore = 0xffffffff;
  let writes = 0, bytes;
  const solver = Object.assign(Object.create(GpuSolver3D.prototype), {
    bodyCount: 3, bodies: [1, 1, 1].map(radius => ({ radius, size: [1, 1, 1], dynamic: false })),
    radiiDirty: true, allRadii: new Float64Array(0), movingRadii: new Float64Array(0), large: [],
    jointCount: 0, jointCapacity: 8, info: new Int32Array(32), releasedSlots: new Set(), freeSlots: [],
    noCollideDirty: true, entries: [], pendingEntries: [], staticBuffer: table,
    device: { queue: { writeBuffer(buffer, offset, data) {
      if (buffer !== table) return;
      assert.equal(offset, 0);
      writes++;
      bytes = data.slice();
    } } },
  });
  function expect(...words) {
    solver.uploadStatics();
    assert.deepEqual(bytes, new Uint32Array(words));
  }
  const spring = (a, b) => ({ a, b, rA: [0,0,0], rB: [0,0,0], stiffness: 1, rest: 1 });
  expect(0, 0, 0, 0);
  solver.noCollide(2, 0, ignore);
  solver.appendSprings([spring(0,1), spring(1,2), spring(0,2)]);
  expect(1,0,0, 2,0,ignore, 2,0,2, 2,1,1);
  solver.releaseJoints([0,2]);
  expect(2,0,ignore, 2,1,1);
  const before = writes;
  solver.bodies[1].radius = 1.2;
  solver.radiiDirty = true;
  expect(2,0,ignore, 2,1,1);
  assert.equal(writes, before);
  solver.bodies[1].radius = 8;
  solver.radiiDirty = true;
  expect(1, 2,0,ignore, 2,1,1);
  assert.deepEqual(solver.appendSprings([spring(2,1)]), [0]);
  expect(1, 2,0,ignore, 2,1,1, 2,1,0);
  solver.bodies[1].radius = 1;
  solver.radiiDirty = true;
  solver.releaseJoints([0,1]);
  expect(2,0,ignore,0);

  // Rigid vectors contain three components, quaternions four. Verify
  // every interleaved word at a nonzero offset and the fixed box path.
  const { Rigid } = await import('../vendor/three-avbd/src/avbd3d/ref/body.ts');
  const b = new Rigid({ bodies: [] }, [2,3,4], 2.4, 0.65, [-0,14.8,-2], [5,7,-3]);
  b.positionAng.set([0.1,0.2,0.3,0.4]);
  b.initialLin.set([-1,3,7]); b.initialAng.set([0,0.5,0,-0.7]);
  b.inertialLin.set([-5,1,9]); b.inertialAng.set([0.2,0.3,0.1,0.9]);
  b.velocityAng.set([-2,3.45,8]); b.prevVelocityLin.set([-1,2,4]);
  solver.params = { up: [0,0,1] };
  const data = new Float32Array(80);
  solver.pack(b, data, 40);
  const expected = Float32Array.of(
    ...b.positionLin, b.friction, ...b.positionAng, ...b.initialLin, 0, ...b.initialAng,
    ...b.size, b.mass, ...b.moment, b.radius, ...b.inertialLin, 0, ...b.inertialAng,
    ...b.velocityLin, b.prevVelocityLin[2], ...b.velocityAng, 0,
  );
  assert.deepEqual(data.slice(0,40), new Float32Array(40));
  assert.deepEqual(data.slice(40), expected);
  solver.bodyBuffer = {};
  solver.device.queue.writeBuffer = (dst, off, src) => { if (dst === solver.bodyBuffer) bytes = src.slice(); };
  solver.rewriteFixed([0], [1,2,3], [2,4,6], 0.7, [0.6,0,0,0.8]);
  assert.deepEqual(bytes, Float32Array.of(
    1,2,3,0.7, 0.6,0,0,0.8, 0,0,0,0, 0,0,0,1, 2,4,6,0,
    0,0,0,Math.hypot(1,2,3), 0,0,0,0, 0,0,0,1, 0,0,0,0, 0,0,0,0,
  ));
}

// A large crater reuses thousands of physics slots amid unrelated queued
// edits. Reuse cancels the superseded parking write even if the slot has
// been recycled several times since the last flush. Contacts still need
// the old owner until the solver reports any outstanding event.
{
  const w = cpuWorld(null, 1600);
  const add = () => w.addBox({ fixed: true, size: [1,1,1], position: [0,0,0] });
  const live = Array.from({ length: 1200 }, add);
  w.solver.bodyCount = w.appends.length;
  w.appends.length = 0;
  for (const body of live) w.write(body);
  for (let i = 0; i < 1800; i++) {
    const k = (i * 157) % live.length, old = live[k];
    old.remove();
    const b = live[k] = add();
    assert.equal(b.index, k);
    assert.equal(w.gone[k], old);
    assert(!w.rewrites.has(old));
    assert(w.rewrites.has(b));
  }
  assert.equal(w.rewrites.size, live.length);
  assert(live.every(b => w.rewrites.has(b)));
  const pending = add();
  pending.remove();
  const replacement = add();
  assert.equal(replacement.index, pending.index);
  assert.equal(w.appends.length, 1);
  assert.equal(w.appends[0], replacement);
  assert(!w.rewrites.has(pending));
  assert(!w.rewrites.has(replacement));
  assert.equal(w.gone[replacement.index], pending);
}

// A buried footing, a welded overlap and a mere face contact, plus an
// overlapping prop that must not become part of the load-bearing assembly.
function fixture(overlaps) {
  const b = new Builder();
  if (overlaps) b.overlaps = overlaps;
  const x = 309, y = -307;
  const fixed = { fixed: true, manual: true };
  b.box('ground', [x,y,-3], [4,4,6], fixed);
  b.box('stone', [x,y,.46], [1,1,2], { manual: true });
  b.box('timber', [x,y,1.8], [1,1,1], { manual: true });
  b.box('timber', [x,y,2.8], [1,1,1], { manual: true });
  b.box('board', [x+.45,y,.4], [.2,1,1], { manual: true });
  b.box('ground', [x+4,y,-3], [4,4,6], fixed);
  b.weld(0, 1, [x,y,0]);
  b.weld(1, 2, [x,y,1.4]);
  b.weld(2, 3, [x,y,2.3]);
  return b;
}

async function settle(s) {
  for (let i = 0; i < 10 && !s.settleError && !s.settle(90); i++) {
    // Polling while a readback is pending must not start another step.
    const steps = s.world.stepCount;
    assert.equal(s.settle(90), false);
    assert.equal(s.world.stepCount, steps);
    await new Promise(setImmediate);
  }
}

const extras = [{a:0,b:4}, {a:1,b:4}, {a:4,b:1}, {a:2,b:1}, {a:1,b:0}, {a:0,b:5}];
for (const [overlaps, expected] of [
  [undefined, ['1-2']], // ordinary Meadow rules
  [[], ['0-1','1-2']],
  [extras, ['0-1','1-2','0-4','1-4']],
]) {
  const world = cpuWorld();
  const s = Structure.build(world, fixture(overlaps), tuning);
  const springs = world.pendingJoints.filter(j => j.type === 'spring');
  assert.deepEqual(springs.map(j => j.a.index + '-' + j.b.index), expected);
  assert.equal(s.joints.length, 3);
  assert.deepEqual(s.weldsOf[4], []);
  for (const j of springs) {
    assert.equal(j.stiffness, 1e-6);
    assert.equal(j.rest, 0);
    assert.equal(s.weldOfJoint(j), -1);
  }
  await settle(s);
  assert.equal(s.settleError, null);
  assert.equal(s.armed, true);
  assert.deepEqual(world.reads, [60,75,90]);
  assert(s.strength.every(x => x > 0 && Number.isFinite(x)));
  assert(springs.every(j => j.breakForce === Infinity));
  // Cutting a weld must leave the paired spring live until its body goes.
  s.joints[0].remove();
  assert.equal(s.bodies[0].jointsOn, overlaps === extras ? 2 : overlaps ? 1 : 0);
  s.bodies[4].remove();
  assert.equal(s.bodies[4].jointsOn, 0);
  s.remove();
  assert.equal(world.bodies.length, 0);
  assert.equal(world.joints.size, 0);
  assert.equal(new Set(world.released).size, 3 + expected.length);
}
for (const failure of ['read', 'arm', 'write', 'invalid', 'missing']) {
  const s = Structure.build(cpuWorld(failure), fixture([]), tuning);
  await settle(s);
  const messages = { invalid: 'Invalid standing load on weld 0', missing: 'Missing physics record for weld 0' };
  assert.equal(s.settleError?.message, messages[failure] ?? failure);
  assert.equal(s.armed, false);
  assert.equal(s.settle(90), false);
  assert.deepEqual(s.world.reads, ['read', 'invalid'].includes(failure) ? [60] : [60,75,90]);
}
assert.throws(() => Structure.build(cpuWorld(null, 5), fixture(), tuning), /capacity exhausted.*maxBodies 5/);
for (const b of [1, -1, 6]) {
  assert.throws(() => Structure.build(cpuWorld(), fixture([{a:1,b}]), tuning), /Invalid physics overlap/);
}
// A restored weld may move to another GPU slot. Slots between welds can
// contain live springs. Compare every byte with the original individual
// record uploads, including the untouched holes and JS break strengths.
async function checkRenew(s, world) {
  const first = Float32Array.from({length:(world.joints.size+8)*JOINT_FLOATS}, (_, i) => i*.015625-.125);
  world.solver.readJoints = async () => first;
  s.keep();
  await new Promise(setImmediate);
  const old = s.joints.map(j => j.slot);
  const flags = s.joints.map(j => [j.breakForce,j.yieldForce,j.breakBend,j.breakOnPull]);
  flags[0][0] = s.strength[0]; // rearm reads the saved Float32 value
  flags[0][1] = s.yieldAt[0];
  assert(s.cut(0));
  assert.equal(s.remakeAll(), 1);
  assert(!s.renew()); // recreated handle still waiting for a slot
  world.step();
  const actual = new Float32Array(first.length).fill(-9876);
  const expected = actual.slice();
  let writes = 0;
  world.device.queue.writeBuffer = (_, offset, data, start = 0, length = data.length - start) => {
    actual.set(data.subarray(start, start + length), offset / 4);
    writes++;
  };
  s.joints.forEach((j, i) => {
    const reversed = s.joints.length - 1 - i;
    j.slot = reversed + (reversed ? 3 : 1);
    expected.set(first.subarray(old[i]*JOINT_FLOATS,(old[i]+1)*JOINT_FLOATS), j.slot*JOINT_FLOATS);
  });
  assert(s.renew());
  assert.equal(writes, 2);
  assert.deepEqual(new Uint8Array(actual.buffer), new Uint8Array(expected.buffer));
  assert.deepEqual(s.joints.map(j => [j.breakForce,j.yieldForce,j.breakBend,j.breakOnPull]),flags);
}
for (const overlaps of [undefined, extras]) {
  const world = cpuWorld();
  const s = Structure.build(world, fixture(overlaps), tuning);
  await settle(s);
  await checkRenew(s, world);
}
console.log('Native physics CPU checks passed: terrain, overlaps, release, settle, byte-identical renewal, capacity and failures.');

// Check final topology including the late additions (trees, Earth and rock).
// This is a conservative initial contact bound, not a GPU timing or collapse simulation.
if (process.argv.includes('--plan')) {
  globalThis.location = new URL('http://localhost/?vale&sandbox');
  const { createStructureModel } = await import('../src/vale/destruction-model.js');
  const { createBuildings } = await import('../src/vale/buildings.js');
  const { createRoads } = await import('../src/vale/roads.js');
  const { createVegetation } = await import('../src/vale/vegetation.js');
  const { height: ground, waterAt, pathAt } = await import('../src/vale/terrain.js');
  const { prepareNativePlan, capacityFor } = await import('../src/vale/native-ruin.js');
  const ctx = {
    headless: true, quality: process.argv.includes('--high') ? 'high' : 'low', seed: 1157,
    world: { ground, waterAt, pathAt, trees: [], colliders: [] }, q: location.searchParams,
  };
  ctx.destruction = createStructureModel(ctx);
  ctx.buildings = createBuildings(ctx);
  ctx.roads = createRoads(ctx);
  ctx.vegetation = createVegetation(ctx);
  ctx.destruction.finalize();
  const plan = prepareNativePlan(ctx);
  const { pieces } = plan.builder;
  const n = pieces.length, max = Math.ceil((n + 64 + plan.tileCapacity) / 256) * 256; // as in ruin.js
  const budget = capacityFor(plan, max, 128 * 1024 * 1024);
  const world = cpuWorld(null, max);
  const s = Structure.build(world, plan.builder, tuning);
  await settle(s);
  assert(s.armed && s.strength.every(x => x > 0 && Number.isFinite(x)));
  const key = (i, j) => Math.max(i, j) * n + Math.min(i, j);
  const springs = new Set(), welded = new Set();
  for (const j of world.joints) {
    (j.type === 'spring' ? springs : welded).add(key(j.a.index, j.b.index));
  }
  assert.equal(springs.size + s.joints.length, world.joints.size);

  // Sweep the rotated bounds along X, then check the surviving pairs using
  // the actual oriented boxes. Leave a small pad for solver float rounding.
  const sorted = pieces.map(p => {
    const axes = [[1,0,0], [0,1,0], [0,0,1]].map(x => rotate(p.rot, x));
    const extent = k => axes.reduce((v, u, i) => v + Math.abs(u[k]) * p.size[i] / 2, .0002);
    return { p, lo: p.pos[0]-extent(0), hi: p.pos[0]+extent(0), y: extent(1), z: extent(2) };
  }).sort((a, b) => a.lo - b.lo);
  let candidates = 0;
  for (let i = 0; i < n; i++) {
    const a = sorted[i], A = a.p;
    for (let j = i+1; j < n && sorted[j].lo < a.hi; j++) {
      const b = sorted[j], B = b.p;
      if ((A.fixed && B.fixed) || Math.abs(A.pos[1]-B.pos[1]) > a.y+b.y ||
          Math.abs(A.pos[2]-B.pos[2]) > a.z+b.z) continue;
      const pair = key(A.id, B.id);
      if (springs.has(pair)) continue;
      const depth = overlapDepth(A, B), held = welded.has(pair);
      if (!held) candidates++;
      assert(depth <= (held ? .006 : .001),
        `Unfiltered overlap ${A.group}/${A.role} #${A.id} and ${B.group}/${B.role} #${B.id} by ${depth}m`);
    }
  }
  assert(candidates < budget.pairs && candidates < budget.manifolds && 8 * candidates < budget.contacts);
  console.log('Initial scene bounds', { quality: ctx.quality, bodies: n, owners: plan.pieceById.size,
    trees: ctx.vegetation.treeModels.length, springs: springs.size, candidates, ...budget });
}
