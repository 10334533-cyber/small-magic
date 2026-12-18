// Compare the worker's packed records against the original strip loop and
// check that falling back midway through a wave consumes the same draws.
import { bankForces } from '../src/rift-jobs.js';
import { rng } from '../src/noise.js';
import assert from 'node:assert/strict';
const random = rng(927);
let tested = 0;
for (const h of [0, Math.PI, Math.PI / 2, -1.68, 0.42]) {
  const x0 = -16,
    y0 = 2.3,
    z0 = 55,
    fx = Math.sin(h),
    fy = -Math.cos(h),
    rx = fy,
    ry = -fx;
  const origin = { x: x0, y: y0, z: z0 },
    forward = { x: fx, z: -fy };
  const pos = Float32Array.from({ length: 24000 }, (_, i) => (i % 3 === 2 ? random() * 20 : random() * 240 - 120));
  const size = Float64Array.from({ length: pos.length }, () => random() * 4 + 0.04);
  const bins = bankForces(pos, size, origin, forward);
  for (let strip = 0; strip < 27; strip++) {
    const lo = strip ? 7.5 + strip * (11 / 3) : 5,
      hi = 7.5 + (strip + 1) * (11 / 3);
    const bin = bins[strip];
    assert.deepEqual(bankForces(pos, size, origin, forward, strip)[strip], bin);
    let i = 0;
    for (let k = 0; k < pos.length / 3; k++) {
      const x = pos[3 * k] - x0,
        y = pos[3 * k + 1] + z0,
        d = x * fx + y * fy;
      if (d < lo || d >= hi) continue;
      const side = x * rx + y * ry,
        span = Math.min(46, 9 + d * 0.95);
      if (Math.abs(side) > span) continue;
      const mass = 1 + random() * 400,
        energy = random() * 1.2,
        draw = random();
      const weight = 1 - (0.45 * Math.abs(side)) / span,
        height = Math.min(13, Math.max(0, pos[3 * k + 2] - y0));
      const [a, b, c] = size.subarray(k * 3, k * 3 + 3);
      const scatter = Math.min(1, 0.39 / Math.cbrt(0.01 + a * b * c));
      const crush = -Math.sign(side) * Math.min(32, Math.abs(side) * 1.34) * weight * energy * (0.67 + 0.066 * height);
      const lift = (4.7 + Math.sin(0.28 * d + 0.16 * side) * 2.2 + draw * 9 * scatter - 0.22 * height) * weight;
      assert.equal(bin[i], k);
      assert.equal(bin[i + 1] * energy * bin[i + 2], crush);
      assert.equal((bin[i + 3] + draw * 9 * bin[i + 4] - bin[i + 5]) * bin[i + 6], lift);
      assert.equal(bin[i + 4], scatter);
      assert.equal(bin[i + 7] * mass, mass * Math.min(1, (a + b + c) * 0.26));
      i += 8;
      tested++;
    }
    assert.equal(bin.length, i);
  }
}
console.log('PASS', tested, 'impulses');
