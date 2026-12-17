// node --experimental-transform-types tools/rift-pack.mjs
import assert from 'node:assert/strict';
import { World } from '../vendor/three-avbd/src/lib/world.ts';
import { GpuSolver3D } from '../vendor/three-avbd/src/avbd3d/gpu/solver.ts';
const world = Object.assign(Object.create(World.prototype), { scratch: { bodies: [] } });
const list = Array.from({ length: 5000 }, (_, i) => ({
  shape: i % 71 === 0 ? 'sphere' : 'box',
  fixed: i % 3 === 0,
  alive: i % 19 !== 0,
  size: [0.13 + i * 0.002, 0.23 + (i % 11), 0.001 + (i % 17)],
  density: 100 + (i % 37),
  friction: 0.6,
  massProperties: i % 7 === 0 ? { mass: 6, moments: [1, 3, 2] } : null,
  state: { position: [i, 1, -3], rotation: [0.1, 0.5, i % 5, 1], velocity: [1, 2, 3], angularVelocity: [-1, 2, 3] },
}));
const indices = list.map((_, i) => i + Math.floor(i / 90));
function capture(borrow) {
  const writes = [];
  const queue = {
    writeBuffer(buffer, offset, src, first = 0, count = src.length) {
      writes.push([buffer, offset, Buffer.from(src.slice(first, first + count).buffer)]);
    },
  };
  const sim = Object.assign(Object.create(GpuSolver3D.prototype), {
    device: { queue },
    bodies: [],
    params: { up: [0, 0, 1] },
    bodyBuffer: 'data',
    colorBuffer: 'color',
  });
  sim.rewriteBodies(indices, borrow ? (i) => world.rigid(list[i], true) : list.map((b) => world.rigid(b)));
  return { writes, bodies: sim.bodies };
}
assert.deepEqual(capture(true), capture(false));
console.log('PASS — 5,000 identical body records including gaps and shape changes');

// Use the same vendored aliases as Vite.
const { registerHooks } = await import('node:module');
const aliases = registerHooks({
  resolve(id, ctx, next) {
    if (id === 'three-avbd' || id === 'three-avbd/advanced') {
      const name = id === 'three-avbd' ? 'index' : 'advanced';
      return { url: new URL('../vendor/three-avbd/src/lib/' + name + '.ts', import.meta.url).href, shortCircuit: true };
    }
    return next(id, ctx);
  },
});
const { Structure } = await import('../src/physics/structure.ts');
aliases.deregister();
const { JOINT_FLOATS: stride } = await import('../vendor/three-avbd/src/lib/advanced.ts');
const kept = Float32Array.from({ length: stride * 12 }, (_, i) => i + 1);
const target = new Float32Array(kept.length);
let calls = 0;
const queue = {
  writeBuffer(buffer, offset, src, start, count) {
    buffer.set(src.subarray(start, start + count), offset / 4);
    calls++;
  },
};
const test = Object.assign(Object.create(Structure.prototype), {
  kept,
  joints: [6, 3, 4, 5, -1, 10, 12, 0, 9].map((slot) => ({ slot })),
  world: { solver: { jointBuffer: target }, device: { queue } },
});
assert.equal(test.recall([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), 7);
assert.equal(calls, 3);
for (let i = 0; i < target.length; i++) {
  assert.equal(target[i], [0, 3, 4, 5, 6, 9, 10].includes(Math.floor(i / stride)) ? kept[i] : 0);
}
console.log('PASS — only selected welds restored, gaps untouched');
