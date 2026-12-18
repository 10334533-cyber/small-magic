// node --experimental-transform-types tools/vale-native-ruin-check.mjs
// Real native plan, Body/Joint handles, ruin API, instancing and collision.
// Only stepping/readback and the GPU device are replaced. No canvas or GPU.
import { cpuWorld } from './vale-native-physics-check.mjs';
import assert from 'node:assert/strict';
import * as T from 'three';

globalThis.location = new URL('http://localhost/?sandbox');
const { World } = await import('three-avbd');
const { createRuin } = await import('../src/ruin.js');
const { createDestruction } = await import('../src/vale/destruction.js');
const { dome } = await import('../src/vale/buildings-kit.js');
const { createAir } = await import('../src/air.js');

// Preserve the full scan's order and exact 3D bounds, including strict
// edges, negative cells and groups that become live after indexing.
const { indexImpactWake } = await import('../src/vale/native-ruin.js');
function checkWakeIndex() {
  const radius = 1.4;
  const groups = [];
  for (let i = -10; i <= 10; i++) {
    groups.push({ lo: [i * 16 + radius, -16, -3], hi: [i * 16 + 18, 16, 7] });
    groups.push({ lo: [i * 16 - 18, -32, 5], hi: [i * 16 - radius, -radius, 15] });
  }
  const query = indexImpactWake(groups, radius);
  const filter = (list, x, y, z) =>
    list.filter(
      (c) =>
        !c.live &&
        x + radius > c.lo[0] &&
        x - radius < c.hi[0] &&
        y + radius > c.lo[1] &&
        y - radius < c.hi[1] &&
        z + radius > c.lo[2] &&
        z - radius < c.hi[2],
    );
  for (let i = -12; i <= 12; i++) {
    if (i >= 0) groups[i].live = true;
    for (const dx of [-1e-6, 0, 1e-6, 8])
      for (const y of [-32, -16, -1e-6, 0, 1e-6, 16, 32])
        for (const z of [-4.4, -2, 6, 12]) {
          const x = i * 16 + dx;
          assert.deepEqual(filter(query(x, y), x, y, z), filter(groups, x, y, z));
        }
  }
  assert(query(0, 0).length < groups.length / 4);
  assert.equal(indexImpactWake([{ lo: [-300, -300], hi: [300, 300] }], radius), null);
  assert.equal(indexImpactWake([{ lo: [NaN, 0], hi: [10, 10] }], radius), null);
}
checkWakeIndex();

const device = {
  features: new Set(),
  limits: { maxBufferSize: 2 ** 28, maxStorageBufferBindingSize: 2 ** 27, maxStorageBuffersPerShaderStage: 8 },
  lost: new Promise(() => {}),
  queue: { writeBuffer() {}, async onSubmittedWorkDone() {} },
  pushErrorScope() {},
  async popErrorScope() {},
  destroy() {},
};
Object.defineProperty(navigator, 'gpu', {
  value: { requestAdapter: async () => ({ ...device, requestDevice: async () => device }) },
});
World.create = async (opts) => {
  const w = cpuWorld(null, opts.maxBodies);
  Object.assign(w, { device, breakListeners: new Set(), dt: opts.dt, commitEdits: w.step, update: w.step });
  Object.assign(w.solver, { contactCapacity: 0, pairCapacity: 0, manifoldCapacity: 0, allocateContacts() {} });
  return w;
};

const P = (x, y, z) => new T.Vector3(x, y, z),
  scene = new T.Scene(),
  air = createAir();
air.rift = true;
const tree = {
  kind: 'oak',
  id: 1,
  parts: [],
  h: 6,
  x: 12,
  y: 0,
  z: 6,
  clumps: [[12, 5, 6, 2, 3]],
  burnt: 0,
  frost: 0,
  burning: 0,
};
let hole = 0;
const ground = (x, z) => hole * Math.min(0, Math.hypot(x - 12, z - 15) - 6);
const world = { trees: [tree], parts: [null], ground, dugAt: ground, grassAt: () => 0.9, treeChanged() {}, bare() {} };
const ctx = (world.vale = {
  world,
  air,
  scene,
  quality: 'low',
  vegetation: { treeModels: [{ tree, kind: 'oak', yaw: 0.1, x: 12, y: 0, z: 6, h: 6, width: 1, trunk: 0.22, r: 2 }] },
});
const d = (ctx.destruction = createDestruction(ctx));
for (let i = 0; i < 6; i++)
  d.add({
    id: 'a' + i,
    group: 'house',
    role: i ? 'wall' : 'floor',
    mat: 'brick',
    color: 0xa06055,
    x: 1,
    y: i + 0.5,
    z: 2,
    w: 15,
    h: 1,
    d: 1,
    anchor: i === 0,
  });
d.add({
  id: 't1',
  group: 'house',
  role: 'trim',
  mat: 'wood',
  color: 0xb07054,
  x: 1,
  y: 2.5,
  z: 1.4,
  w: 0.5,
  h: 0.5,
  d: 0.2,
  parent: 'a2',
  solid: false,
});
d.add({
  id: 'probe',
  group: 'probe',
  role: 'wall',
  mat: 'brick',
  color: 0xa06055,
  anchor: true,
  x: -15,
  y: 2.5,
  z: 2,
  w: 1,
  h: 1,
  d: 1,
});
// Behind the wall in the same sweep. An open hemisphere needs its own
// underside once Cleave separates it from the ceiling.
d.add({
  id: 'dome', group: 'star/observatory', role: 'roof', mat: 'metal', color: 0x18263e,
  x: 5, y: 2.95, z: -3.2, w: 3.4, h: 1.8, d: 3.4, anchor: true, geometry: dome,
});
d.finalize();
const r = await createRuin({ scene, air, meadow: world });
assert.ok(r, ctx.nativeError);
const m = r.memory,
  b = m.native,
  pos = m.pos.slice(),
  rot = m.rot.slice(),
  zero = new Float32Array(m.count * 3);
const id = b.pieceById.get('a2'),
  k = b.ids.indexOf(id),
  body = b.bodies[id];
const ray = (x) => r.ray(P(x, 2.5, 4), P(0, 0, -1), 10);
function tick(n = 1) {
  for (let i = 0; i < n; i++) r.update(1 / 60);
}
function clean() {
  assert.equal(r.broken, 0);
  assert(!b.detached.some(Boolean));
  assert.equal(b.halves.length, 0);
  assert.equal(m.cuts(), null);
  assert.equal(b.overlay.count, 0);
  assert.equal(r.treesDown, 0);
}
clean();
r.regrade('lowest');
assert.equal(r.card.share, 0.6);
assert.equal(r.card.rung, 1);
r.regrade('medium');
assert.equal(r.card.share, 1);
r.regrade('high');
assert.equal(r.card.share, 2);
assert.equal(r.card.rung, 0);

// The replay path deliberately uses the prior full linear scan. Sample all
// segments and parked bodies with both paths, without changing their poses.
// Include overlapping projections, long rays and non-unit directions.
function queryParity() {
  const run = () => {
    const result = [];
    for (let j = 0; j < b.extras.length; j++) {
      const k = b.extras[j],
        j3 = k * 3;
      const p = P(m.pos[j3], m.pos[j3 + 2], -m.pos[j3 + 1]);
      const dir = P(Math.cos(j), Math.sin(2 * j) * 0.3, Math.sin(j)).normalize();
      if (j % 7 === 0) dir.multiplyScalar(1.8);
      const foot = p.clone().add(P(0.3, -0.5, 0.2));
      r.block(foot);
      const origin = p.clone().addScaledVector(dir, -(j % 32));
      const ray = r.ray(origin, dir, j % 23 === 0 ? Infinity : 80);
      result.push(ray, r.touches(p, 0.1), r.touches(origin, 0.75, true), foot.x, foot.z);
    }
    return result;
  };
  assert(!m.replay);
  const indexed = run();
  m.replay = true;
  const full = run();
  m.replay = false;
  assert.deepEqual(indexed, full);
}
queryParity();

// The six pieces have horizontal reach 15 * .6. A moving piece just
// outside the wake radius must leave them fixed, then release the whole
// assembly on crossing it. Sleep at a new footprint, then test reset.
const probe = b.bodies[b.pieceById.get('probe')];
const walls = Array.from({ length: 6 }, (_, i) => b.bodies[b.pieceById.get('a' + i)]);
const move = (part, x) => part.set({ position: [x, -2, part.position[2]] });
function cross(x) {
  assert(walls.every((w) => w.fixed));
  r.gust(x - 16, 2, 1, 0, 1, 0);
  assert(!probe.fixed);
  move(probe, x - 12);
  tick();
  move(probe, x - 10.45);
  tick();
  assert(walls.every((w) => w.fixed));
  move(probe, x - 10.35);
  tick();
  assert(walls.every((w) => !w.fixed));
}
cross(1);
for (const wall of walls) move(wall, 63);
move(probe, 47);
tick(180);
assert(r.asleep);
cross(63);
r.reset();
tick();
clean();
cross(1);
r.reset();
tick();
clean();

// At 30 Hz the display may still be interpolating a fixed body. A
// rotation around Z alone doesn't trip the original quaternion X check.
{
  const clock = globalThis.performance;
  const step = r.world.dt;
  let now = clock.now();
  globalThis.performance = { now: () => now };
  try {
    r.world.dt = 1 / 30;
    r.gust(-490, -490, 1, 0, 1, 0);
    r.update(0);
    body.set({ rotation: [0, 0, 0.5, Math.sqrt(0.75)] });
    now += 15;
    r.update(0);
    assert(b.rot[k * 4 + 2] > 0 && b.rot[k * 4 + 2] < 0.5);
    now += 45;
    r.update(0);
    assert.equal(b.rot[k * 4 + 2], 0.5);
  } finally {
    globalThis.performance = clock;
    r.world.dt = step;
  }
  r.reset();
  tick();
  clean();
}

// A stationary owner needs no pose polling even while other bodies wake.
// Moving a fixed body by hand must immediately invalidate its static pose.
const read = body.poseInto.bind(body);
let polls = 0;
body.poseInto = (...args) => {
  polls++;
  read(...args);
};
r.gust(-490, -490, 1, 0, 1, 0);
tick(2);
const before = polls;
tick(5);
assert.equal(polls, before);
body.set({ position: [20, -2, 2.5] });
tick();
assert(polls > before);
assert.equal(ray(1), null);
assert.equal(ray(20), 1.5);
body.set({ position: [1, -2, 2.5] });
tick();
assert.equal(ray(8), 1.5);
assert(r.touches(P(8, 2.5, 2), 0.1));
let calls = 0;
const release = r.world.solver.releaseJoints;
r.world.solver.releaseJoints = (slots) => {
  calls++;
  release(slots);
};
assert(r.blast(P(8, 2.5, 2.5), 1.7, 1) > 0);
assert(r.broken > 1, 'impact near a long wall edge');
assert.equal(calls, 1, 'group all synchronous slot releases');
r.world.solver.releaseJoints = release;
body.set({ position: [20, -2, 2.5] });
tick();
assert.equal(ray(1), null);
assert.equal(ray(20), 1.5);
m.replay = true;
m.pos.set(pos);
m.rot.set(rot);
// A pose left over at the oldest entry must not wake a whole district.
m.pos[3 * k] += 3;
m.rot[4 * k] = 0.7;
m.rewindBuildings();
assert.equal(m.pos[3 * k], pos[3 * k]);
assert.equal(m.rot[4 * k], rot[4 * k]);
tick();
m.replay = false;
m.restore(zero, zero, 0);
tick(180);
clean();
assert(body.fixed);
assert.equal(m.live, 0);
cross(1);
r.reset();
tick();
clean();

r.blast(P(8, 2.5, 2.5), 1.7, 1);
m.replay = true;
m.pos[k * 3] += 0.05;
tick();
m.replay = false;
const speed = zero.slice();
speed[k * 3] = 5;
m.restore(speed, zero, 2);
assert.equal(r.broken, 2);
assert(!body.fixed);
assert.equal(body.velocity[0], 5);
r.reset();
tick();
clean();

r.cleave({
  eye: P(1, 2.65, 5),
  n: P(0, 1, 0),
  e1: P(-1, 0, 0),
  e2: P(0, 0, -1),
  theta: Math.PI,
  reach: 10,
  slide: P(1, 0, 0),
});
tick();
queryParity();
const cuts = m.cuts();
assert(cuts);
assert(b.clipped[k]);
assert(b.clipped[b.ids.indexOf(b.pieceById.get('dome'))]);
const shell = scene.children.find(o => o !== b.overlay && o.material === b.overlay.material && o.visible);
assert.equal(shell?.count, 2, 'both dome halves have a separate batch');
assert.deepEqual(Array.from(shell.geometry.getAttribute('aLook').array), [2, 2], 'mottled patina on both halves');
assert.equal(b.overlay.count, 2);
// Raycast the actual unit mesh before its instance poses. Solver Z is
// up. The cap shader needs the far face seen through either clipped side.
const surface = new T.Mesh(shell.geometry, shell.material);
const through = (x, y, z) => new T.Raycaster(P(x, y, z), P(0, 0, -z)).intersectObject(surface, false);
const paint = shell.geometry.getAttribute('aTint');
assert(!paint.isInstancedBufferAttribute && paint.count === shell.geometry.getAttribute('position').count);
const colorAt = (x, z) => new T.Color().fromBufferAttribute(paint, through(x, 0.082, z)[0].face.a);
for (const x of [-0.22, 0.22]) {
  assert(colorAt(x, 1).g > 0.2, 'copper shutters on each side of the opening');
  assert.equal(colorAt(x, -1).getHex(), 0x18263e, 'navy underside');
}
assert.equal(colorAt(0.13, 1).getHex(), 0x18263e, 'navy opening');
for (const z of [1, -1]) {
  const hits = through(0.137, 0.082, z);
  assert.equal(hits.length, 2);
  assert(hits[0].face.normal.z * z > 0 && hits[1].face.normal.z * z < 0);
  assert.equal(through(0.44, 0.43, z).length, 0, 'no square corner outside the dome');
}
m.replay = true;
m.setCuts(null);
tick();
assert(!b.clipped[k]);
assert.equal(b.overlay.count, 0);
assert(!shell.visible);
m.setCuts(cuts);
tick();
assert(b.clipped[k]);
assert.equal(b.overlay.count, 2);
assert(shell.visible && shell.count === 2);
m.replay = false;
r.reset();
tick();
clean();
assert(!shell.visible);

r.rock(P(10, 1, 5), P(0, 1, 0));
assert(r.touches(P(10, 1, 5), 0.1), 'a pillar is solid before the next draw');
queryParity();
r.heave(-10, 20, 5);
tick();
assert.equal(b.overlay.count, 73);
assert(r.touches(P(10, 1, 5), 0.1));
assert(!r.touches(P(10, 1, 5), 0.1, true));
assert(r.treeFall(tree, 1, 0));
tick(300);
assert.equal(m.treeAt(0).state, 'lying');
queryParity();
const version = air.parts.tex.version;
tick(5);
assert.equal(air.parts.tex.version, version);
hole = 1;
world.onDig([5, 8, 19, 22]);
assert(r.tiles[0] > 0);
hole = 0;
world.onDig([5, 8, 19, 22]);
assert.equal(r.tiles[0], 0);
r.reset();
tick();
clean();
queryParity();
// More than one complete pool of fine terrain. Every disturbed land
// still has an enabled replacement after the oldest facets coarsen.
world.ground = world.dugAt = (x, z) => -0.6 + 0.35 * Math.sin(x * 2 + z);
world.onDig([-100, -80, 100, 80], 2);
const pressure = m.terrainStats();
assert(pressure.reductions > 0 && pressure.used <= pressure.capacity);
assert.equal(pressure.failed, 0);
assert.equal(pressure.active, r.tiles[2]);
world.ground = world.dugAt = ground;
r.reset();
tick();
assert.deepEqual(r.tiles, [0, 0, 0]);
console.log(
  'Native ruin CPU checks passed: wakes, indexed queries, full and partial rewind, cuts, Earth, trees and craters.',
);
