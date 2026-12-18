// CPU checks. Run node tools/vale-water-step.mjs [path-to-local-wizard.glb].
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as T from 'three';

globalThis.location = new URL('http://localhost/?sandbox');
const { addFootSpray } = await import('../src/vale/water-step.js');
const { height, waterAt } = await import('../src/vale/terrain.js');
const scene = new T.Scene(), camera = new T.PerspectiveCamera();
const uniforms = { uNow: { value: 0 }, uSun: { value: new T.Vector3(0, 1, 0) } };

function mount(model, world) {
  const walker = { feet: new T.Vector3(), speed: 1.5, grounded: true };
  const actor = { w: walker, id: 0, hp: 200, model };
  const ctx = { world, walker, players: [actor], quality: 'high' };
  const group = new T.Group();
  const spray = addFootSpray(ctx, group, uniforms);
  const [mesh] = group.children;
  const update = dt => {
    spray.update(dt, camera);
    const n = mesh.geometry.instanceCount;
    assert.equal(mesh.visible, n > 0);
    assert(n <= 3);
    return n;
  };
  return { actor, walker, ctx, spray, mesh, update };
}

function probe(change = () => {}) {
  const p = { matrixWorld: new T.Matrix4() }, toe = { matrixWorld: new T.Matrix4() };
  const model = { bones: { LeftFoot: p, LeftToeBase: toe }, body: { visible: true }, is: {} };
  const world = { waterAt: () => 20, walk: () => 19.86 };
  const rig = mount(model, world);
  const { walker, update } = rig;
  camera.position.set(0, 21.4, -3);
  walker.feet.set(0, 19.86, 0);
  rig.frame = (lift, dz = .025, dt = 1 / 60) => {
    const { x, y, z } = walker.feet;
    p.matrixWorld.makeTranslation(x + .18, y + lift, z + dz);
    toe.matrixWorld.makeTranslation(x + .18, y + lift - .06, z + dz + .13);
    walker.feet.z += dz;
    return update(dt);
  };
  assert.equal(rig.frame(.17), 0);
  assert.equal(rig.frame(.19), 0);
  change(rig, model, world);
  return rig;
}
for (const [name, change] of Object.entries({
  dry: (r, m, w) => w.waterAt = () => 19,
  wetEdge: (r, m, w) => w.walk = x => x > .1 ? 20.1 : 19.86,
  bridge: r => r.walker.feet.y = 20.1,
  ice: (r, m, w) => w.walk = () => 20.02,
  vanishedWater: (r, m, w) => w.waterAt = () => -1000,
  boiledShallows: (r, m, w) => w.boiled = () => .16,
  shrine: (r, m, w) => w.flooded = () => true,
  dropoff: (r, m, w) => w.walk = () => 19.5,
  steep: (r, m, w) => w.waterAt = x => 20 + .25 * x,
  deep: (r, m, w) => w.waterAt = () => 20.6,
  noSpeed: r => r.walker.speed = 0,
  airborne: r => r.walker.grounded = false,
  aloft: r => r.walker.aloft = 20.1,
  ghost: r => r.walker.ghost = true,
  flying: (r, m) => m.is.fly = [0, 0, 1],
  spell: (r, m) => m.is.levitating = true,
  dead: (r, m) => m.is.dead = true,
  emptyHp: r => r.actor.hp = 0,
  firstPerson: (r, m) => m.body.visible = false,
  hidden: r => r.ctx.hideActor = 0,
  offCamera: () => camera.position.x = 100,
  rewind: r => r.ctx.rewound = .01,
  teleport: r => r.walker.feet.x += 4,
  reset: r => r.spray.reset(),
})) assert.equal(probe(change).frame(.10), 0, name);

assert.equal(probe().frame(.10, 0), 0, 'a stationary actor only shifts weight');
assert.equal(probe().frame(.10, .025, .25), 0, 'time discontinuity');
const wet = probe();
assert.equal(wet.frame(.10), 1);
const { contact } = wet.mesh.geometry.attributes;
const age = contact.getW(0);
assert(age > 0 && age < 1/60);
assert.equal(wet.update(0), 1);
assert.equal(contact.getW(0), age, 'freeze');
for (let i = 0; i < 35; i++) wet.frame(.10);
assert.equal(wet.mesh.visible, false, 'no residual draw');
for (const action of ['reset', 'rewind']) {
  const r = probe();
  assert.equal(r.frame(.10), 1);
  if (action === 'reset') r.spray.reset(); else r.ctx.rewound = .016;
  assert.equal(r.frame(.11), 0);
}
console.log('Contact gates, inactive mesh, expiry, reset and Time passed.');

// The sound feed consumes this same contact once. A tracked frame with no
// landing must suppress the old camera dip even on dry ground.
for (const dry of [false, true]) {
  const r = probe((_, model, world) => {
    const fixed = (h, z) => ({ matrixWorld: new T.Matrix4().makeTranslation(-.18, 19.86+h, z) });
    model.bones.RightFoot = fixed(.10, 0);
    model.bones.RightToeBase = fixed(.04, .13);
    if (dry) world.waterAt = () => 19;
  });
  const take = (dip, landed = false) => r.ctx.footfalls.consume(1/60, r.walker, dip, landed);
  r.frame(.18);
  assert.equal(take(true), 0, 'a raised boot is silent');
  assert.equal(r.frame(.10), dry ? 0 : 1);
  assert.equal(take(false), -1, 'left boot on wet or dry ground');
  assert.ok(!take(true), 'contact already consumed');
  r.actor.model.body.visible = false;
  for (let i = 0; i < 10; i++) { r.frame(.10); take(false); }
  assert.equal(take(true), true, 'first person follows camera dips');
  r.walker.grounded = false;
  r.frame(.10);
  assert.ok(!take(true), 'airborne');
  r.walker.grounded = true;
  r.frame(.10);
  assert.ok(!take(true, true), 'leave both landing sounds to the jump handler');
  for (let i = 0; i < 8; i++) { r.frame(.10); assert.ok(!take(true), 'no third step'); }
  r.actor.model.body.visible = true;
  r.frame(.18);
  assert.ok(!take(false), 'switching camera');
  r.frame(.18);
  assert.ok(!take(false), 'fresh heel lift');
  r.frame(.10);
  assert.equal(take(false), -1, 'tracking resumes on a fresh plant');
}
console.log('Dry and wet step timing, camera fallback and landing passed.');

const file = process.argv[2] ?? new URL('../public/people/wizard.glb', import.meta.url);
if (existsSync(file)) {
  globalThis.self = globalThis;
  globalThis.ProgressEvent ??= class extends Event {};
  globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });
  const { loadWizard } = await import('../src/wizard.js');
  const world = { waterAt, ground: height, walk: height };
  const url = URL.createObjectURL(new Blob([readFileSync(file)]));
  const wizard = await loadWizard({ air: { uniforms }, scene, world, url })
    .finally(() => URL.revokeObjectURL(url));

  // Copper Falls. A 2.4 second walk through a shin-deep bend. With both
  // soles perpetually under water this still needs four distinct impacts.
  for (const hz of [20, 30, 60, 120, 240]) {
    const model = wizard.make();
    const { mesh, walker, update, ctx } = mount(model, world);
    const { contact, direction } = mesh.geometry.attributes;
    const yaw = Math.atan2(-.21, -10.42), dx = Math.sin(yaw), dz = Math.cos(yaw);
    const hits = [], beats = [], dt = 1 / hz;
    let travel = 0;
    for (let i = -hz; i <= Math.round(2.5 * hz); i++) {
      const t = i * dt, speed = 4.2 * .363 * (1 - Math.exp(-11 * Math.max(0,t)));
      travel += speed * dt;
      const x = -208.53 + travel * dx, z = -179.58 + travel * dz, y = height(x,z);
      walker.feet.set(x, y, z);
      walker.speed = speed;
      camera.position.set(x, y + 1.3, z + 3);
      uniforms.uNow.value = t + 1;
      model.drive({ x, y, z, yaw, vx: speed * dx, vz: speed * dz, grounded: true });
      model.update(dt, camera);
      const n = update(dt);
      const beat = ctx.footfalls.consume(dt, walker, false, false);
      if (beat) beats.push({ t, side: beat });
      for (let j = 0; j < n; j++) if (contact.getW(j) < dt - 1e-7) {
        const X = contact.getX(j), Z = contact.getZ(j);
        assert.equal(contact.getY(j), 20);
        assert(height(X, Z) < 19.97);
        hits.push({ side: direction.getZ(j), time: t - contact.getW(j), x: X, z: Z });
      }
    }
    assert.deepEqual(hits.map(h => h.side), [-1,1,-1,1], 'contacts at '+hz+' Hz');
    assert.deepEqual(beats.map(b => b.side), hits.map(h => h.side), 'footstep sides');
    beats.forEach((b, i) => assert(Math.abs(b.t - hits[i].time) <= dt + 1e-6, 'sound aligns with spray'));
    const frames = hits.map(h => Math.round((h.time - .1) * 60));
    for (const [i, expected] of [26,55,97,126].entries()) assert(Math.abs(frames[i] - expected) <= 4);
    assert(Math.hypot(hits[3].x + 208.40, hits[3].z + 183.29) < .1);
    console.log(hz+' Hz, Copper Falls frames', frames.join(', '));
    scene.remove(model.body);
  }
} else {
  console.log('Local wizard.glb absent. Skipped animation replay.');
}
