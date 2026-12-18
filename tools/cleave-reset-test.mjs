// node tools/cleave-reset-test.mjs
// Real Shrine and Cleave state machines, with a flat test surface and counters
// at the damage boundary. No renderer, native physics or browser needed.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';

globalThis.location = { search: '?sandbox' };
globalThis.document = {
  createElement: () => ({ getContext: () => ({
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {}, beginPath() {}, moveTo() {}, quadraticCurveTo() {}, fill() {},
  }) }),
};
const { createAir } = await import('../src/air.js');
const { createCleave } = await import('../src/cleave.js');
const { createDomain } = await import('../src/domain.js');

const air = createAir(), scene = new Scene(), camera = new PerspectiveCamera(70, 16 / 9);
const feet = new Vector3(), eye = camera.position.set(0, 2, 0);
camera.lookAt(0, -5, -11);
camera.updateMatrixWorld();
const changes = { cuts: 0, marks: 0, gashes: 0, waves: 0, hits: 0 };
const world = {
  trees: [null], digs: true, ground: () => 0, grassAt: () => 0,
  aim(p, dir, range) {
    const dist = -p.y / dir.y;
    if (!(dist > 0 && dist < range)) return { dist: range, none: true };
    return { dist, ground: true, point: p.clone().addScaledVector(dir, dist) };
  },
  mark() { changes.marks++; },
  gash() { changes.gashes++; },
};
const ruin = {
  someNear: () => null, slash: () => 0, ray: () => null,
  cleave() { changes.cuts++; },
  flatten() { changes.waves++; },
  puff() { changes.waves++; },
};
const fx = { rnd: () => 0, spawn() {} };
const heard = (name, event) => { if (name === 'cleave' && event.what === 'hit') changes.hits++; };
const cleave = createCleave({ air, scene, camera, world, fx, ruin, heard });
const domain = createDomain({ air, scene, camera, world, fx, ruin, heard, cleave, thrift: () => true });
const dt = 1 / 30;
function advance(n = 1) {
  for (let i = 0; i < n; i++) {
    // Match the spell book: a new Shrine stroke starts after Cleave's tick.
    cleave.update(dt);
    domain.update(dt, dt, eye, false, feet);
  }
}
function shrine(which) {
  domain.hold(true, feet, dt);
  assert.equal(domain.choose(which), true);
  domain.hold(true, feet, dt);
  for (let i = 0; i < 180 && !cleave.busy; i++) advance();
  assert.equal(domain.phase, 'live');
  assert.equal(cleave.phase, 'strike');
}
function resetAndCheck(label) {
  domain.clear();
  cleave.clear();
  const before = { ...changes };
  advance(30);
  assert.deepEqual(changes, before, label + ' leaked damage or sound after reset: ' + JSON.stringify(changes));
  assert.equal(cleave.phase, 'idle');
  assert.equal(cleave.pace, 1);
  assert.equal(cleave.laid, 0);
  assert.equal(cleave.fov, 0);
  assert.equal(cleave.jolt.lengthSq(), 0);
  assert.equal(air.uniforms.uCutGlow.value.x, 0);
  assert.equal(air.uniforms.uFlood.value.w, 0);
}
function drawThree() {
  const hold = down => cleave.hold(down, eye);
  hold(true);
  hold(false);
  for (let i = 0; i < 3; i++) {
    cleave.place(-.4, .1);
    hold(true);
    cleave.place(.4, .2);
    hold(true);
    hold(false);
  }
  assert.equal(cleave.laid, 2);
}

shrine(1);
resetAndCheck('new fast Shrine strike');
shrine(1);
advance();
resetAndCheck('fast Shrine before impact');
shrine(0);
advance(4);
assert.ok(changes.cuts > 0, 'control Shrine strike must land');
resetAndCheck('classic Shrine between impact and rings');
drawThree();
assert.equal(cleave.phase, 'strike');
advance(2);
resetAndCheck('in-flight multi-stroke');
cleave.waits = () => true;
drawThree();
assert.equal(cleave.phase, 'held');
resetAndCheck('held multi-stroke');
cleave.waits = null;

// An ordinary cancel leaves released strokes in flight.
const before = { ...changes };
drawThree();
cleave.cancel();
advance(45);
assert.equal(changes.cuts, before.cuts + 3);
assert.ok(changes.marks > before.marks && changes.gashes > before.gashes);
assert.ok(changes.waves > before.waves);
resetAndCheck('completed cast');
console.log('Cleave reset checks passed.');
