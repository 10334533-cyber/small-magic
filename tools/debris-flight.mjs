// Reference mode refreshes every rock, even at rest. Keep the same simulation.
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { fracture } from '../src/rift-fracture.js';
const url = new URL('../src/rift-fracture.js', import.meta.url);
const source = readFileSync(url, 'utf8');
assert(source.includes('b.rest && sameSlot') && source.includes('if (!sameSlot)'));
const hook = registerHooks({
  load(id, context, next) {
    if (id !== url.href + '?full') return next(id, context);
    return {
      shortCircuit: true,
      format: 'module',
      source: source.replace('b.rest && sameSlot', 'false').replace('if (!sameSlot)', 'if (true)'),
    };
  },
});
const { fracture: full } = await import(url.href + '?full');
hook.deregister();
function setup(make) {
  const scene = new T.Scene(),
    U = { uRibs: { value: Array.from({ length: 9 }, () => new T.Vector4()) }, uSun: { value: new T.Vector3(0, 1, 0) } };
  const banks = make(scene, { ground: (x, z) => Math.sin(x) * 1.7 + Math.cos(z * 0.35) * 2 }, U);
  let rocks;
  scene.traverse((m) => {
    if (m.isInstancedMesh && m.geometry.type === 'DodecahedronGeometry' && m.instanceMatrix.count === 300) rocks = m;
  });
  assert(rocks);
  return { banks, rocks };
}
const a = setup(fracture),
  b = setup(full);
let frames = 0,
  samples = 0;
function compare() {
  assert.equal(a.rocks.count, b.rocks.count);
  const n = a.rocks.count;
  for (const [key, w] of [
    ['instanceMatrix', 16],
    ['instanceColor', 3],
  ]) {
    const bytes = (m) => Buffer.from(m.rocks[key].array.buffer, 0, w * n * 4);
    assert(bytes(a).equals(bytes(b)), key + ' differs on frame ' + frames);
  }
  frames++;
  samples += n;
}
for (const hz of [60, 30, 90]) {
  const origin = new T.Vector3(3, 1, -6),
    forward = new T.Vector3(Math.sin(hz), 0, Math.cos(hz)),
    fold = new T.Vector4(1, 1, 1, 1);
  for (const r of [a, b]) r.banks.clear();
  for (let i = 0; i < 10.7 * hz; i++) {
    const age = i / hz;
    fold.w = 1 - T.MathUtils.smoothstep(age, 0.69, 1.42);
    for (const r of [a, b]) r.banks.step(1 / hz, age + 5, age, origin, forward, fold);
    compare();
  }
  a.banks.finish();
  b.banks.finish();
  assert.equal(a.rocks.count, 300);
  compare();
}
console.log('PASS', frames, 'frames', samples, 'rock transforms and colors');
