// node tools/friends-world-test.mjs — no device, server or browser
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { createSharedWorld } from '../src/friends/world.js';

globalThis.location = new URL('http://localhost/?sandbox&friends=host');
const { createAir } = await import('../src/air.js');
const { createWorld } = await import('../src/meadow/world.js');
const { createBuildings } = await import('../src/vale/buildings.js');
const { createRoads } = await import('../src/vale/roads.js');
const { createVegetation } = await import('../src/vale/vegetation.js');
const { createDestruction } = await import('../src/vale/destruction.js');
const { createFallbackRuin } = await import('../src/vale/sandbox-fallback.js');

const packets = [];
let blocked = false;
async function seat(host) {
  const vale = {
    scene: new Scene(), camera: new PerspectiveCamera(), air: createAir(), quality: 'low',
    seed: 1157, q: location.searchParams, say() {}, turn: async () => {}, farMagic: true,
  };
  const world = vale.world = await createWorld(vale);
  world.vale = vale;
  const model = vale.destruction = createDestruction(vale);
  vale.buildings = createBuildings(vale);
  vale.roads = createRoads(vale);
  const vegetation = vale.vegetation = createVegetation({ ...vale, headless: true });
  model.finalize();
  const ruin = createFallbackRuin(vale);
  const hooks = () => [world.dig, world.gash, world.scour, world.state.changed, ruin.blast, model.fracture, vegetation.applyBreaks];
  const initial = hooks();
  const shared = createSharedWorld({ host, vale, world, ruin, send(m) {
    assert(host, 'guest echoed world state');
    if (blocked) return false;
    const json = JSON.stringify(m);
    assert(Buffer.byteLength(json) < 80000);
    packets.push(JSON.parse(json));
    return true;
  } });
  function reset() {
    shared.reset(() => {
      world.unbare(0);
      world.woods.reset();
      world.hills?.reset();
      world.unboil();
      ruin.reset();
      world.state.data.fill(0);
    });
  }
  function dispose() {
    shared.dispose();
    assert.deepEqual(hooks(), initial);
    ruin.dispose();
    model.dispose();
    vegetation.dispose();
  }
  return { world, model, vegetation, ruin, shared, reset, dispose, air: vale.air };
}

const a = await seat(true), b = await seat(false);
const point = new Vector3(-17, a.world.ground(-17, -7) + 1, -7);
function compare() {
  assert.deepEqual(b.model.snapshot().broken, a.model.snapshot().broken);
  assert.deepEqual(b.vegetation.destroyedIds(), a.vegetation.destroyedIds());
  assert.equal(b.world.bared, a.world.bared);
  for (const name of ['tHeight', 'tKind', 'tState']) {
    const bytes = ctx => Buffer.from(ctx.air.uniforms[name].value.image.data.buffer);
    assert(bytes(a).equals(bytes(b)), name);
  }
  assert(Buffer.from(a.world.boilTex.image.data).equals(Buffer.from(b.world.boilTex.image.data)));
}
function deliver() {
  for (const packet of packets.splice(0)) {
    b.shared.receive(packet);
    b.shared.receive(packet);
  }
  b.shared.flush();
  compare();
}

compare();
b.ruin.blast(point, 31, 4);
b.ruin.treeFall(b.world.trees[1], 1, 0);
b.world.dig(-17, -7, 10, 5);
b.world.gash([[-14, -2], [-12, -1]], 4, 2);
assert(!b.world.scour(-17, -7, 0, 15, 19));
b.world.mark(-17, -7, 4, 0, .9);
b.world.mark(-17, -7, 4, 1, 1);
b.world.mark(-17, -7, 4, 3, 1);
b.world.boil(-17, -7, 6);
const tree = b.world.trees[2];
b.ruin.gust(tree.x, tree.z, 1, 0, 10, 1);
compare();

const plan = a.world.digPlan(-17, -7, 7.2, 2.7);
plan.work();
a.world.dig(-17, -7, 7.2, 2.7, { plan });
assert(a.ruin.blast(point, 31, 4) > 0);
a.ruin.treeFall(a.world.trees[1], 1, 0);
assert(a.ruin.treesDown > 0);
a.world.gash([[-18, -9], [-13, -7]], 5.5, 1.47, { lip: .135, later: true });
a.world.tellDug();
a.world.bare(-17, -7, 4);
a.world.boil(-17, -7, 12);
a.world.unboil(-16, -7, 2);
a.world.mark(-17, -7, 42, 1, .85);
a.world.mark(-13, -7, 13, 3, .6);
blocked = true;
a.shared.flush();
assert(!a.shared.drained);
assert.equal(packets.length, 0);
blocked = false;
a.shared.flush();
assert(a.shared.drained);
assert(packets.filter(p => p.cells).length > 1);
deliver();
assert(b.ruin.stats().awake > 0, 'impact debris');

for (let i = 0; i < 240; i++) {
  a.world.mark(-17, -7, 3, 1, i % 2 ? -.1 : .1);
  a.shared.flush(1 / 240);
}
a.shared.flush();
assert(packets.length > 0 && packets.length <= 31);
deliver();

// A fire bolt clears the frozen byte directly, bypassing world.mark.
const frozen = a.world.state.data.findIndex((n, i) => i % 4 === 1 && n > 110);
assert(frozen >= 0);
b.world.state.data[frozen] = 0;
b.world.state.changed(frozen >> 2);
compare();
a.world.state.data[frozen] = 0;
a.world.state.changed(frozen >> 2);
a.ruin.gust(tree.x, tree.z, 1, 0, 10, 1);
a.shared.flush();
deliver();

for (let i = 0; i < 270; i++) a.world.dig(-17, -7, .6, .2, { rays: 0, spread: 1.4 });
a.shared.flush();
assert(packets.filter(p => p.terrain).length > 2);
deliver();
a.shared.snapshot();
deliver();

// Late join while a final edit has not been flushed.
b.reset();
a.world.dig(-13, -6, 4, 1.5);
a.world.mark(-33, 57, 11, 0, 1);
a.shared.snapshot();
deliver();
a.reset();
b.reset();
a.shared.flush();
assert.equal(packets.length, 0);
compare();
assert.equal(b.ruin.broken + b.ruin.treesDown + b.world.bared, 0);
a.world.dig(-14, -3, 3, 1);
a.shared.flush();
deliver();

// Shrine / Cleave can take the top off a hill, not just scratch a line.
const theta = 1.68, angle = Math.PI - theta / 2;
const sector = {
  eye: new Vector3(152, a.world.ground(152, -181) + 1.62, -181),
  n: new Vector3(0, 1, 0), theta, reach: 43,
  e1: new Vector3(Math.sin(angle), 0, Math.cos(angle)),
  e2: new Vector3(Math.cos(angle), 0, -Math.sin(angle)),
  slide: new Vector3(0, 0, -1),
};
assert(!b.world.cap(sector));
assert(a.world.cap(sector));
a.shared.flush();
deliver();
// Rebuild the exact trench from the origin, steering and water level even
// when a late joiner missed the cast and never ran the GPU animation.
const origin = new Vector3(-20, 0, 40), forward = new Vector3(.6, 0, -.8);
a.world.fault(a.world.planFault(origin, forward), origin, forward);
a.shared.flush();
deliver();
b.reset();
a.shared.snapshot();
deliver();
a.reset();
b.reset();
compare();

// Gaze starts its first ring at zero. Gather may cross it with another
// crater, stripping overlapping ground and charring grass as it spreads.
assert(a.world.scour(-17, -7, 0, 15, 19) > 0);
a.world.dig(-17, -5, 6, 3.2, { lip: .3, rays: 0, spread: 1.5 });
assert(a.world.scour(-17, -7, 15, 19, 19.5) > 0);
assert(a.world.scour(-15, -9, 3, 32, 112) > 0);
assert(a.world.scour(-15, -9, 32, 108, 112) > 0);
a.world.mark(-17, -7, 7, 0, .75);
a.world.mark(-15, -9, 3, 1, .4);
a.world.mark(-15, -9, 4, 3, .6);
a.shared.flush();
assert.equal(packets.flatMap(p => p.terrain ?? []).filter(op => op[0] === 'scour').length, 4);
deliver();
b.reset();
blocked = true;
a.shared.snapshot();
assert(!a.shared.drained);
blocked = false;
a.shared.flush();
assert(a.shared.drained);
deliver();
a.reset();
b.reset();
compare();

// The host decides which roofs and walls lift. A remote-orbit packet
// arriving twice should never create two sets of floating solids.
const up = new Vector3(0, 1, 0);
const remoteA = a.ruin.peerFields(), remoteB = b.ruin.peerFields();
remoteB.orbit(point, up, 12, 2.1, .6, .1);
assert.equal(b.ruin.held, 0);
a.ruin.orbit(point, up, 12, 2.1, .6, .1);
assert(a.ruin.held > 0);
a.shared.flush();
deliver();
assert(b.ruin.held > 0);
b.ruin.fling(point, 8);
assert(b.ruin.held > 0, 'guest cannot release the host’s debris');
remoteB.fling(point, 8);
a.ruin.fling(point, 8);
assert.equal(b.ruin.held, 0);
a.shared.flush();
deliver();
a.reset();
b.reset();

// Two simultaneous pulls in the woods must not steal each other's trunks
// or collect a tree already felled by a different spell in the same frame.
const treePoint = i => new Vector3().copy(a.world.trees[i]);
const first = treePoint(2), second = treePoint(3);
a.ruin.treeFall(a.world.trees[1], 1, 0);
a.ruin.orbit(first, up, .35, 2.1, .6, .1);
remoteA.orbit(second, up, .35, 2.1, .6, .1);
a.shared.flush();
deliver();
assert.equal(a.ruin.held, 2);
assert.equal(b.ruin.held, 2);
b.ruin.fling(second, 8);
assert.equal(b.ruin.held, 1);
remoteB.fling(first, 8);
assert.equal(b.ruin.held, 0);
a.reset();
b.reset();

// A guest Gaze also needs the inverse mapping, from peer:press to press.
assert(remoteA.squashTake(point, 12) > 0);
b.ruin.squashTake(point, 12);
remoteA.squashTo(0, .05);
a.shared.flush();
deliver();
assert(b.ruin.held > 0);
remoteB.squashEnd();
assert(b.ruin.held > 0);
b.ruin.squashEnd();
assert.equal(b.ruin.held, 0);
remoteA.squashEnd();
a.reset();
b.reset();
compare();

// High-refresh sessions can break multiple parts every tick. The relay
// also needs room for the pose and spell streams under its message limit.
let broken = 0;
for (const id of a.model.ids()) {
  if (!a.model.fracture([id])) continue;
  a.shared.flush(1 / 240);
  if (++broken === 240) break;
}
a.shared.flush();
assert.equal(broken, 240);
assert(packets.some(m => m.changes) && packets.length <= 31);
deliver();
a.reset();
b.reset();
compare();

// A worst-case blast and a full late-join snapshot both stay below 80 kB.
assert(a.model.fracture(a.model.ids()) > 5000);
assert(a.ruin.flatten(point, 1000) > 1000);
a.shared.flush();
deliver();
b.reset();
a.shared.snapshot();
deliver();
a.dispose();
b.dispose();
console.log('Passed Bellwater guest guards, gravity, damage, ice, growth, scorch, terrain, late join, batching, duplicate delivery, reset and disposal.');
