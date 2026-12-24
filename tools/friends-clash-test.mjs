// node --test tools/friends-clash-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { createClashes, sweepOrbs } from '../src/friends/clash.js';

globalThis.location = new URL('http://127.0.0.1/' + 'a'.repeat(32) + '/?sandbox&friends=host');
const { createAir } = await import('../src/air.js');
const { createFx } = await import('../src/fx.js');
const { Walker } = await import('../src/player.js');
const { createPurple } = await import('../src/purple.js');
const { createZenith } = await import('../src/zenith.js');

const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const sphere = (prev, p, r = 1, start = 1) => ({ prev, p, start, r });

test('swept contacts include grazing and growth, exclude different arrival times', () => {
  const left = sphere(v(-10), v(10));
  assert.equal(sweepOrbs(left, sphere(v(10), v(-10))), .45);
  assert.equal(sweepOrbs(left, sphere(v(0, 2), v(0, 2))), .5);
  assert.equal(sweepOrbs(left, sphere(v(0, 2.01), v(0, 2.01))), null);
  assert.equal(sweepOrbs(left, sphere(v(0, 18), v(0, -2))), null);
  assert.equal(sweepOrbs(sphere(v(), v()), sphere(v(4), v(4), 5)), .5);
  assert.equal(sweepOrbs(sphere(v(), v()), sphere(v(4), v(2), 3)), .5);
  assert.equal(sweepOrbs(sphere(v(), v()), sphere(v(), v(2))), 0);
});

// Exercise real launch, path, particles, pressure fronts, crater and landing.
// Both controllers share the same world, as they do on a player's machine.
function setup(t, host = true, writable = () => true) {
  const scene = new Scene(), air = createAir(), fx = createFx(air, () => 2);
  const digs = [], blasts = [], messages = [], hits = [], cues = [];
  const world = {
    start: { x: 0, z: 0, yaw: 0 }, bounds: { x0: -320, x1: 320, z0: -288, z1: 288 },
    trees: [null], nearTrees: () => [], ground: () => 0, water: -99, grassAt: () => 1, digs: true,
    aim(p, d) { return { point: p.clone().addScaledVector(d, 48).setY(0), dist: 48, ground: true }; },
    dig(x, z, r) { digs.push({ x, z, r }); }, gash() {}, mark() {}, tellDug() {}, unboil() {},
    state: { data: new Uint8Array(64 * 64 * 4), N: 64, x0: -32, z0: -32, cell: 1, touch() {} },
  };
  const ruin = { ray: () => null, touches: () => false, heave() {},
    blast(p, r, force) { blasts.push({ p: p.clone(), r, force }); } };
  const kits = [1, -1].map(sign => {
    const camera = new PerspectiveCamera(), walker = new Walker(world);
    walker.place(-24 * sign, 0, sign * Math.PI / 2);
    camera.position.copy(walker.feet).setY(1.66);
    const args = { scene, air, fx, world, camera, ruin, heard: cue => cues.push(cue) };
    return { camera, walker, tip: camera.position.clone(), look: v(sign), down: false,
      purple: createPurple(args), zenith: createZenith(args) };
  });
  const [local, caster] = kits;
  const clashes = createClashes({ host, local, caster,
    send: m => writable() && messages.push(m),
    impact: (p, r, amount, key) => hits.push({ p, r, amount, key }) });
  function step(n) {
    const dt = 1 / 30;
    for (let i = 0; i < n; i++) {
      air.uniforms.uNow.value += dt;
      for (const kit of kits) {
        kit.purple.update(dt, kit.down, kit.tip, kit.look, { dist: 48 });
        kit.zenith.update(dt, dt, kit.camera);
        if (kit.walker.aloft != null) kit.walker.feet.y = kit.walker.aloft;
      }
      clashes.tick(dt);
      fx.update(dt);
    }
  }
  t.after(() => {
    clashes.dispose();
    for (const kit of kits) {
      kit.purple.clear();
      kit.purple.dispose();
      kit.zenith.clear();
    }
  });
  return { local, caster, kits, clashes, messages, hits, blasts, digs, cues, step };
}

test('staggered native Purple casts create one matched shock and one crater', t => {
  const { local, caster, step, messages, hits, digs, blasts, cues } = setup(t);
  local.down = caster.down = true;
  step(150);
  assert.equal(local.purple.phase, 'pin');
  local.down = false;
  step(2);
  caster.down = false;
  step(70);
  assert.equal(messages.length, 1);
  const [m] = messages;
  assert.equal(m.kind, 'purple');
  assert(Math.abs(m.p[0]) < 7);
  assert.equal(caster.purple.phase, 'idle');
  assert.equal(local.purple.phase, 'after');
  assert.equal(cues.filter(s => s === 'purpleEnd').length, 1);
  assert.equal(blasts.filter(b => b.force === 4.86).length, 1);
  assert.equal(digs.length, 1);
  assert.equal(digs[0].x, m.p[0]);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].amount, 110);
  assert.deepEqual(hits[0].p.toArray(), m.p);
});

test('two charged suns merge and land once beneath the collision', t => {
  const { kits, local, caster, step, messages, hits, digs, blasts, cues } = setup(t);
  let unmerged = 0;
  for (const kit of kits) {
    kit.zenith.onLand = () => unmerged++;
    kit.zenith.begin(kit.walker);
  }
  step(210);
  assert.equal(local.zenith.phase, 'aloft');
  local.zenith.release();
  step(2);
  caster.zenith.release();
  step(95);
  assert.equal(messages.length, 1);
  const [m] = messages;
  assert.equal(m.kind, 'zenith');
  assert(m.p[1] > 5 && Math.abs(m.p[0]) < 7);
  assert(m.size > 9 && m.size < 13);
  assert.equal(unmerged, 0);
  assert.equal(caster.zenith.phase, 'idle');
  assert.equal(caster.walker.aloft, null);
  assert.equal(local.zenith.phase, 'after');
  assert.equal(cues.filter(s => s === 'sunImpact').length, 1);
  assert.equal(blasts.length, 1);
  assert.equal(digs.length, 1);
  assert.equal(digs[0].x, m.p[0]);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].amount, 142);
  assert.deepEqual(hits[0].p.toArray(), [m.p[0], 0, m.p[2]]);
});

test('guest accepts an ordered impact once and never decides player damage', t => {
  const { local, step, clashes, messages, hits, digs } = setup(t, false);
  const m = { op: 'clash', id: 1, kind: 'purple', p: [2, 3, 4], axis: [1, 0, 0], size: .85 };
  assert(!clashes.receive({ ...m, p: [NaN, 1, 2] }));
  assert(!clashes.receive({ ...m, axis: [0, 0, 0] }));
  assert(!clashes.receive({ ...m, size: 2 }));
  assert(clashes.receive(m));
  assert.equal(local.purple.phase, 'clash');
  assert(!clashes.receive(m));
  step(55);
  assert.equal(digs.length, 1);
  assert.deepEqual([messages.length, hits.length, clashes.count], [0, 0, 1]);
  clashes.reset();
  assert.equal(clashes.last, null);
  assert.equal(clashes.count, 0);
});

test('an ordered retry cannot duplicate the impact or hit a newly joined wizard', t => {
  let writable = false;
  const { local, caster, step, messages, hits, clashes } = setup(t, true, () => writable);
  assert(local.purple.fuse(v(-8, 2), v(1)));
  assert(caster.purple.fuse(v(8, 2), v(-1)));
  step(8);
  assert.equal(clashes.count, 1);
  assert.equal(messages.length, 0);
  writable = true;
  step(3);
  assert.equal(messages.length, 1);
  clashes.reset();
  step(45);
  assert.equal(hits.length, 0, 'old room damage leaked into a new epoch');
  assert.equal(clashes.count, 0);
});

test('fusion launch respects occupied staves and parallel casts keep their hit callbacks', t => {
  const { local, caster, step, messages, hits } = setup(t);
  const passes = [];
  local.purple.onPass = (p, r, first) => passes.push(first);
  assert(!local.purple.fuse(v(), v()));
  assert(local.purple.fuse(v(-15, 2), v(2)));
  assert(!local.purple.fuse(v(19, 2), v(-1)));
  assert(caster.purple.fuse(v(-15, 2, 1), v(1)));
  step(22);
  assert(local.purple.centre.x > 0);
  assert.equal(local.purple.phase, 'flight');
  assert.equal(caster.purple.phase, 'flight');
  assert.equal(passes.filter(Boolean).length, 1);
  assert(passes.length > 2);
  assert.deepEqual([messages.length, hits.length], [0, 0]);
});
