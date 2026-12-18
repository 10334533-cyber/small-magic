// node --experimental-transform-types tools/debris-parity.mjs
import assert from 'node:assert/strict';
import * as T from 'three';
import { pieceMatrix } from '../src/physics/debris.js';
import { rng } from '../src/noise.js';
import { GpuSolver3D } from '../vendor/three-avbd/src/avbd3d/gpu/solver.ts';
import { largestSmall, LARGE_FACTOR } from '../vendor/three-avbd/src/avbd3d/gpu/radii.ts';
import { decodeJoint } from '../vendor/three-avbd/src/avbd3d/gpu/joints.ts';
import { Joint } from '../vendor/three-avbd/src/lib/world.ts';
import { JOINT_FLOATS, J_PEN_LIN, J_PEN_ANG } from '../vendor/three-avbd/src/avbd3d/gpu/layout.ts';

const random = rng(731);
const base = new T.Matrix4().makeRotationX(-Math.PI / 2),
  m = new T.Matrix4(),
  v = new T.Vector3(),
  size = new T.Vector3(),
  q = new T.Quaternion();
const a = new Float32Array(32),
  b = a.slice();
for (let i = 0; i < 20000; i++) {
  const n = () => 2 * random() - 1;
  v.set(n() * 95, n() * 67, n() * 22);
  q.set(n(), n(), n(), n()).normalize();
  size.set(random() * 3, random() * 2, random() * 4);
  if (!i) {
    q.identity();
    v.set(0, 0, 0);
  }
  m.compose(v, q, size).premultiply(base).toArray(a, 16);
  pieceMatrix(b, 16, v.x, v.y, v.z, q.x, q.y, q.z, q.w, size.toArray());
  assert.deepEqual(a, b);
}
console.log('PASS 20,000 instance matrices byte for byte');

// A detached or broken joint must retain its final force even after slot reuse.
for (let i = 0; i < 2000; i++) {
  const j = new Joint({ removeJoint() {} }, {}, {}, { breakForce: 7 });
  j.slot = i % 5;
  const record = Float32Array.from({ length: 5 * JOINT_FLOATS }, () => random());
  const offset = j.slot * JOINT_FLOATS;
  if (i % 2) record[offset + J_PEN_ANG + 3] = 0;
  if (i % 3) record[offset + J_PEN_LIN + 3] = 0;
  const expected = decodeJoint(record, j.slot);
  assert.equal(j.observe(record), expected.broken);
  if (expected.broken) j.markBroken();
  else if (i % 5) j.remove();
  if (!j.holding) record.fill(0);
  assert.deepEqual(j.force, { linear: expected.linear, angular: expected.angular });
  assert.equal(j.bend, expected.bend);
}
console.log('PASS 2,000 joint readouts and break decisions');

// Exercise actual dirty flags, using a fake GPU sink to compare the last
// published records with a full recomputation including sorted exclusions.
const buf = { size: 1 << 22 };
let uploaded,
  writes = 0;
const s = Object.assign(Object.create(GpuSolver3D.prototype), {
  allRadii: new Float64Array(0),
  movingRadii: new Float64Array(0),
  bodies: [],
  bodyCount: 0,
  entries: [],
  pendingEntries: [],
  releasedSlots: new Set(),
  radiiDirty: true,
  noCollideDirty: true,
  staticBuffer: buf,
  pack: (x) => x,
  device: {
    queue: {
      writeBuffer(dst, off, src) {
        if (dst === buf) {
          uploaded = src.slice();
          writes++;
        }
      },
    },
  },
});
function reference() {
  const bodies = s.bodies,
    radii = Float64Array.from(bodies, (b) => b.radius);
  const max = largestSmall(radii);
  const next = Math.min(...radii.filter((r) => r > max));
  const threshold = next === Infinity ? max * 1.5 : (next + max) / 2;
  const moving = Float64Array.from(
    bodies.filter((b) => b.dynamic),
    (b) => b.radius,
  );
  const target = moving.length ? Math.min(max, LARGE_FACTOR * largestSmall(moving)) : max;
  const fine = Math.max(0, ...radii.filter((r) => r <= target)),
    cell = Math.max(2 * max * 1.0001, 1e-3);
  const separate = fine > 0 && fine * 2 < max;
  const fr = separate ? (fine + Math.min(...radii.filter((r) => r > fine))) / 2 : threshold;
  const fc = separate ? Math.max(2 * fine * 1.0001, 1e-3) : cell;
  const large = bodies.flatMap((b, i) => (b.radius > threshold ? [i] : []));
  assert.deepEqual(
    [s.cellSize, s.maxSmallRadius, s.fineCellSize, s.fineRadius, s.coarseDynamic, s.large],
    [
      cell,
      threshold,
      fc,
      fr,
      fc < cell && bodies.some((b) => b.dynamic && b.radius > fr && b.radius <= threshold),
      large,
    ],
  );
  const full = new Uint32Array(Math.max(4, large.length + 3 * s.entries.length));
  full.set(large);
  s.entries.forEach((e, k) => full.set(e, large.length + 3 * k));
  assert.deepEqual(uploaded, full);
}
for (let t = 0; t < 300; t++) {
  if (t === 0 || t === 180) {
    const add = Array.from({ length: t ? 100 : 4000 }, (_, i) => ({
      radius: i % 100 === 0 ? 25 : i % 4 === 0 ? 0.1 : 3 + random(),
      dynamic: i % 4 === 0,
    }));
    s.writeBodies(s.bodyCount, add);
    s.bodyCount += add.length;
  } else {
    const i = Math.floor(random() * s.bodyCount),
      old = s.bodies[i];
    s.writeBodies(i, [{ radius: t % 13 ? old.radius : random() * 20, dynamic: !old.dynamic }]);
  }
  if (t % 17 === 0) s.noCollide(t + 1, t, t);
  if (t % 37 === 0) {
    s.releasedSlots.add(17);
    s.noCollideDirty = true;
  }
  if (t === 90)
    s.writeBodies(
      0,
      s.bodies.map((b) => ({ ...b, dynamic: false })),
    );
  s.uploadStatics();
  reference();
}
assert(writes < 60);
console.log('PASS 300 grid and exclusion comparisons; static uploads', writes);
