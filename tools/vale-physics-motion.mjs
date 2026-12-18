// node tools/vale-physics-motion.mjs [moving parts, default 1800]
// CPU only. Real authored solids, synthetic native poses. Timings cover
// collision sync alone and are diagnostics, not a frame-rate requirement.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Matrix4, Quaternion, Scene, Vector3 } from 'three';
import { createStructureModel } from '../src/vale/destruction-model.js';
import { createPhysicsCollision } from '../src/vale/physics-collision.js';

globalThis.location = new URL('http://localhost/?sandbox&quality=low&capture');
const { createAir } = await import('../src/air.js');
const { createWorld } = await import('../src/meadow/world.js');
const { createBuildings } = await import('../src/vale/buildings.js');
const { createRoads } = await import('../src/vale/roads.js');
const ctx = {
  headless: true, scene: new Scene(), air: createAir(), quality: 'low',
  say() {}, async turn() {}, q: location.searchParams,
};
ctx.world = await createWorld(ctx);
ctx.world.vale = ctx;
const model = ctx.destruction = createStructureModel(ctx);
ctx.buildings = createBuildings(ctx);
ctx.roads = createRoads(ctx);
model.finalize();

const range = p => Math.hypot(p.x + 18, p.z + 6);
const n = Number(process.argv[2] ?? 1800);
const parts = [...model.parts.values()].filter(p => p.solid && !p.fixed)
  .sort((a, b) => range(a) - range(b)).slice(0, n);
assert.ok(n >= 20 && n === parts.length, 'Expected at least 20 moving parts within the map capacity');
const ids = parts.map((_, i) => i), clip = new Float32Array(4 * (n + 1));
const matrices = new Float32Array(16 * (n + 1));
const b = {
  ids, idByPiece: parts.map(p => p.id), bodies: parts, dirty: new Uint32Array(ids),
  detached: new Uint8Array(n), clipped: new Uint8Array(n), halves: [], count: n,
  pos: new Float32Array(n * 3), rot: new Float32Array(n * 4), replay: false,
  mesh: { geometry: { attributes: { aClip: { array: clip } } }, instanceMatrix: { array: matrices } },
};
const collision = createPhysicsCollision(model);
collision.bindNative(b);
const src = parts.findIndex(p => !p.hull && p.w > 1);
assert.ok(src >= 0);
const host = (src + 13) % n;
const matrix = new Matrix4(), centre = new Vector3(), q = new Quaternion(), size = new Vector3();
const basis = new Matrix4().makeRotationX(-Math.PI / 2);
let phase;

function pose(t, radius) {
  for (let i = 0; i < n; i++) {
    const p = parts[i], k = i * 3, j = i * 4;
    const angle = (i % 17 + 1) * .54 + t * (.003 + (i % 11) * .0017);
    const c = Math.cos(angle), s = Math.sin(angle);
    b.pos[k] = p.x + s * radius;
    b.pos[k + 1] = -p.z - c * radius;
    b.pos[k + 2] = p.y + 4 + c * 4;
    b.rot[j] = .48 * s;
    b.rot[j + 1] = .64 * s;
    b.rot[j + 2] = .60 * s;
    b.rot[j + 3] = c;
  }
  // Move the cut plane three frames in a row without changing the number
  // of halves. The second piece follows another moving host throughout.
  const stage = t < 20 || t >= 55 ? 0 : Math.min(4, t - 19);
  b.clipsChanged = phase !== stage;
  phase = stage;
  if (b.clipsChanged) {
    clip.fill(0);
    b.halves.length = 0;
    b.clipped[src] = +!!stage;
    if (stage) {
      const offset = (stage - 2) * .12;
      b.halves.push({ src, host });
      clip.set([1, 0, 0, offset], 4 * src);
      clip.set([-1, 0, 0, -offset], 4 * n);
    }
  }
  if (stage) {
    const p = parts[src];
    centre.fromArray(b.pos, host * 3);
    q.fromArray(b.rot, host * 4);
    size.set(p.w, p.d, p.h);
    matrix.compose(centre, q, size).premultiply(basis).toArray(matrices, 16 * n);
  }
}

const origin = new Vector3(), feet = new Vector3(), down = new Vector3(0, -1, 0);
function sample(p, row) {
  assert.ok(p);
  const { x, y, z } = p;
  origin.set(x, y + 7, z);
  feet.set(x + .04, y - .7, z);
  model.block(feet);
  row.push(model.ray(origin, down, 18), model.floor(x, z, y + 1), model.ceiling(x, z, y - 4),
    model.touches(p, .12), model.canStand(x, z, y - .7), feet.x, feet.z);
  let found = false;
  model.forEachNear(x, z, .5, hit => {
    if (hit === p) found = true;
    row.push(hit.id, hit.x, hit.y, hit.z);
  });
  assert.ok(found, 'The moved body is missing from its current grid cell');
}

for (const radius of [12, 75]) {
  const forward = [], timings = [], digest = createHash('sha256');
  b.detached.fill(1);
  for (let frame = 0; frame < 192; frame++) {
    b.replay = frame >= 96;
    const t = b.replay ? 191 - frame : frame;
    pose(t, radius);
    const started = performance.now();
    collision.syncNative(b);
    if (frame >= 24 && !b.clipsChanged && frame !== 96) timings.push(performance.now() - started);
    assert.equal(collision.moving, n);
    assert.equal(collision.fragments, b.halves.length);
    const row = [];
    for (let j = 0; j < 5; j++) sample(parts[(t * 53 + j * 211) % n].liveBody, row);
    sample(parts[src].liveBody, row);
    if (phase) {
      const half = parts[src].liveHalf;
      sample(half, row);
      assert.ok(Math.abs(half.planes.at(-1) - (phase - 2) * .12) < 1e-5);
      assert.ok(Math.abs(parts[src].liveBody.planes.at(-1) + (phase - 2) * .12) < 1e-5);
      assert.ok(centre.distanceTo(new Vector3(half.x, -half.z, half.y)) < 1e-5);
    } else assert.ok(!parts[src].liveHalf);
    if (b.replay) assert.deepEqual(row, forward[t], 'Mismatch rewinding frame ' + t);
    else {
      forward.push(row);
      digest.update(JSON.stringify(row));
    }
  }
  b.detached.fill(0);
  b.reset = true;
  collision.syncNative(b);
  b.reset = false;
  assert.equal(collision.moving, 0);
  assert.ok(parts.every(p => !p.detached && !p.liveBody && !p.liveHalf));
  timings.sort((a, b) => a - b);
  const ms = q => timings[Math.floor(q * timings.length)].toFixed(3);
  console.log({ n, radius, p50: ms(.5), p95: ms(.95), trace: digest.digest('hex').slice(0, 20) });
}
