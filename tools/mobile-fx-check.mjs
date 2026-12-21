// Run from Node. Replay Explosion and Purple over level ground. Renderer
// settings must not change the timeline or the world calls.
import { strict as assert } from 'node:assert';
import { Scene, Vector3, Vector4, PerspectiveCamera } from 'three';

globalThis.location = { search: '?sandbox' };
const { createFx } = await import('../src/fx.js');
const { createBlast } = await import('../src/blast.js');
const { createPurple } = await import('../src/purple.js');
const { cloud } = await import('../src/purple-cloud.js');

const air = {
  share() {},
  uniforms: {
    uNow: { value: 0 }, uWind: { value: new Vector3() },
    uPush: { value: [null, null, new Vector4()] }, uShock: { value: new Vector4() },
  },
};

const recorder = events => name => (...args) => events.push([name, ...structuredClone(args)]);

function replayBlast(level) {
  const scene = new Scene(), eye = new Vector3(0, 2, 32), fx = createFx(air, level);
  const events = [], record = recorder(events);
  const world = {
    digs: true, trees: [], grassAt: () => 1, ground: () => 0,
    dig: record('dig'), mark: record('mark'),
  };
  const blast = createBlast({
    world, air, scene, fx,
    fire: { scorch: record('scorch') },
    ruin: { blast: record('blast'), heave: record('heave') },
  });
  const billows = scene.children.find(m => m.geometry.isInstancedBufferGeometry).geometry;
  const rays = scene.children.find(m => m.material.uniforms.uNear).material.uniforms;
  const dt = 1 / 60;
  let peak = 0;
  const timeline = [];
  blast.begin(new Vector3());
  for (let frame = 0; frame < 450; frame++) {
    air.uniforms.uNow.value = frame * dt;
    if (blast.gather(dt)) blast.fire();
    blast.update(dt, dt, eye);
    fx.update(dt);
    peak = Math.max(peak, fx.count);
    if (frame % 15 === 0) timeline.push(blast.memory());
  }
  assert(events.some(e => e[0] === 'blast'));
  assert.equal(billows.instanceCount, 84);
  assert.equal(rays.uSteps?.value ?? 36, level ? 24 + 3 * level() : 36);
  const triangles = billows.attributes.position.count / 3 * billows.instanceCount;
  return { peak, triangles, events, timeline, nextRoll: Math.random() };
}

function replayPurple(level) {
  const camera = new PerspectiveCamera(), scene = new Scene(), events = [], timeline = [];
  camera.position.set(0, 2, 2);
  air.uniforms.uPurpleHeat = { value: new Vector4() };
  air.uniforms.uPurpleCut = { value: new Vector4() };
  const record = recorder(events);
  const world = {
    digs: true, bounds: { x1: 320 }, ground: () => 0,
    gash: record('gash'), dig: record('dig'), tellDug: record('tellDug'),
  };
  const fx = createFx(air, level);
  const spell = createPurple({
    camera, scene, world, air, fx, heard: record('heard'),
    ruin: { blast: record('blast'), heave: record('heave') },
  });
  const ribbons = scene.children.find(m => m.geometry.attributes.edge);
  let triangles = 0, peak = 0;
  const tip = new Vector3(0, 2, 0), look = new Vector3(0, 0, -1);
  for (let frame = 0; frame < 400; frame++) {
    spell.update(1 / 30, frame < 129, tip, look, { dist: 150 });
    fx.update(1 / 30);
    if (frame % 10 === 0) timeline.push([spell.phase, spell.radius, ...spell.centre.toArray()]);
    if (ribbons.visible) triangles = Math.max(triangles, ribbons.geometry.drawRange.count / 3);
    peak = Math.max(peak, fx.count);
  }
  assert(events.some(e => e[0] === 'gash'));
  assert.equal(spell.phase, 'idle');
  return { events, timeline, triangles, peak, nextRoll: Math.random() };
}

for (const replay of [replayBlast, replayPurple]) {
  const random = Math.random, runs = [];
  try {
    for (const level of [null, 0, 1, 2, 3]) {
      let seed = 74;
      Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
      const { peak, triangles, ...trace } = replay(level === null ? null : () => level);
      if (level !== null) {
        assert.deepEqual(trace, runs[0].trace);
        assert(triangles < runs[0].triangles);
        assert(peak < runs[0].peak);
        if (level > 0) assert(peak > runs.at(-1).peak);
      }
      runs.push({ level, peak, triangles, trace });
    }
  } finally { Math.random = random; }
  console.table(runs.map(({ level, peak, triangles }) => ({ spell: replay.name, level: level ?? 'desktop', peak, triangles })));
}

// A budget change applies only to new marks. Rewinding restores the same
// ones that expired even if the frame budget has changed in the meantime.
let level = 3;
const fx = createFx(air, () => level);
function sparks(n) {
  for (let i = 0; i < n; i++) fx.spawn({ kind: 1, x: i, y: 1, z: 0, life: 1 });
}
sparks(100);
const first = fx.count;
level = 0;
fx.update(.2);
assert.equal(fx.count, first);
sparks(100);
assert(fx.count - first < first);
const total = fx.count;
fx.update(1.1);
assert.equal(fx.count, 0);
fx.update(-.05);
assert.equal(fx.count, total);
for (const kind of [6, 7]) for (let i = 0; i < 30; i++) fx.spawn({ kind, x: 0, y: 1, z: 0 });
assert.equal(fx.count, total + 60);
fx.clear();
assert.equal(fx.count, 0);

const scene = new Scene();
const plume = cloud(scene, { position: new Vector3(0, 8, 180) }, () => level);
for (level of [3, 2, 1, 0]) {
  plume.draw(new Vector3(), 1, 1);
  assert.equal(scene.children[0].material.uniforms.steps.value, 16 + 2 * level);
}
console.log('Mobile FX checks passed');
