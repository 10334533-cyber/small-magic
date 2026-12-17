// CPU-only regression for the dynamic ribbon budget and distance-based sweep.
// A strip spans many vertices. Counting those vertices as strips discarded
// almost every bolt while still allowing the cast to finish normally.
import assert from 'node:assert/strict';
import { outerSoil } from '../src/meadow/outer-soil.js';
import { PlaneGeometry, Scene, PerspectiveCamera, Vector3, Vector2, Vector4 } from 'three';
import { createPurple } from '../src/purple.js';

for (const fps of [12, 60, 144]) {
  const scene = new Scene(),
    camera = new PerspectiveCamera();
  const plane = new PlaneGeometry(1800, 1800, 300, 300).rotateX(-Math.PI / 2);
  const original = plane.attributes.position.array.slice();
  const hills = outerSoil(plane);
  const world = { hills, ground: () => 0, water: -1, digs: true, gash() {}, tellDug() {} };
  const heat = new Vector2(),
    air = { uniforms: { uPurpleHeat: { value: heat }, uPurpleCut: { value: new Vector4() } } };
  const cues = [],
    cuts = [];
  const purple = createPurple({
    scene,
    camera,
    world,
    air,
    fx: { spawn() {} },
    ruin: { heave() {}, blast: (p) => cuts.push(p.clone()) },
    heard: (name) => cues.push(name),
  });
  const field = scene.children.find((m) => m.geometry.attributes.edge);
  const tip = new Vector3(0.4, 1.2, -0.8),
    look = new Vector3(0, 0, -1);
  const step = (down) => purple.update(1 / fps, down, tip, look, { dist: 60 });
  const counts = {};
  for (let frame = 0; frame < 14 * fps; frame++) {
    step(frame < fps * 5);
    if (!field.visible) continue;
    const n = field.geometry.drawRange.count;
    assert(n <= field.geometry.index.count);
    const stage = purple.phase;
    counts[stage] = Math.max(n, counts[stage] || 0);
  }
  for (const stage of ['wind', 'pin', 'flight']) assert(counts[stage] > 4000, stage + ' missing ribbons');
  assert.equal(purple.phase, 'idle');
  assert.equal(cuts.length, 14);
  assert.equal(cues.filter((c) => c === 'purplePulse').length, 1);
  assert(heat.x > 0);
  const depth = (x, z) => plane.attributes.fault.getX((150 + z / 6) * 301 + 150 + x / 6);
  for (let z = -132; z >= -210; z -= 6) assert(depth(0, z) > 3, 'gap at ' + z);
  assert(depth(0, -216) > 6, 'terminal impact missing');
  assert.equal(depth(0, 216), 0);
  assert.equal(depth(60, -216), 0);
  const crater = depth(0, -216);
  hills.carve(0, -216, 18, 2);
  assert.equal(depth(0, -216), crater);
  hills.reset();
  assert.deepEqual(plane.attributes.position.array, original);
  assert(!plane.attributes.fault.array.some(Boolean));
  for (let j = 0; j < fps * 6; j++) step(false);
  assert.equal(heat.x, 0);
  for (let j = 0; j < fps * 11; j++) step(true);
  assert.equal(purple.phase, 'pin');
  assert.equal(cues.filter((c) => c === 'purplePulse').length, 6);
  purple.cancel();
  assert.equal(cues.filter((c) => c === 'purpleFire').length, 1);
  assert(!scene.children.some((m) => m.visible));
  step(true);
  purple.cancel();
  assert.equal(purple.phase, 'idle');
  assert.equal(cues.at(-1), 'purpleStop');
  console.log(fps, 'fps', counts, cuts.length, 'nearby blasts');
}
