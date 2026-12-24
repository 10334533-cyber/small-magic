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
let blocked = false, route;
async function seat(host, mine = host ? 0 : 1) {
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
  const shared = createSharedWorld({ host, mine, vale, world, ruin, send(m, to) {
    assert(host, 'guest echoed world state');
    if (blocked) return false;
    const json = JSON.stringify(m);
    assert(Buffer.byteLength(json) < 80000);
    if (route) return route(JSON.parse(json), to);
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
function compare(guest = b) {
  assert.deepEqual(guest.model.snapshot().broken, a.model.snapshot().broken);
  assert.deepEqual(guest.vegetation.destroyedIds(), a.vegetation.destroyedIds());
  assert.equal(guest.world.bared, a.world.bared);
  for (const name of ['tHeight', 'tKind', 'tState']) {
    const bytes = ctx => Buffer.from(ctx.air.uniforms[name].value.image.data.buffer);
    assert(bytes(a).equals(bytes(guest)), name);
  }
  assert(Buffer.from(a.world.boilTex.image.data).equals(Buffer.from(guest.world.boilTex.image.data)));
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
const remoteA = a.ruin.peerFields(1), remoteB = b.ruin.peerFields(0);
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
// Simulate four real Bellwaters. A second and third guest start receiving
// their snapshots at different times while A and B continue casting.
// Delay messages, retry after a partial replay, and duplicate deliveries.
a.reset();
b.reset();
const c = await seat(false, 2), d = await seat(false, 3);
const party = [a, b, c, d];
let allowance = Infinity, roster = [1];
const routed = [], receive = (m, i) => {
  party[i].shared.receive(m);
  party[i].shared.receive(m);
};
route = (m, to) => {
  if (allowance-- <= 0) return false;
  routed.push({ m, to });
  if (to != null) receive(m, to);
  else for (const i of roster) receive(m, i);
  return true;
};
a.world.dig(-12, -8, 3, 1.8);
a.world.gash([[-11, -5], [-9, -8]], 2, 1);
a.world.mark(-17, -7, 42, 1, .85);
assert(a.ruin.blast(point, 15, 3) > 0);
a.shared.flush();
compare();
const cellBytes = routed.reduce((sum, { m }) => sum + (m.cells?.length ?? 0), 0);
assert(cellBytes > 0 && cellBytes < 12000, 'compressed frost patch');
routed.length = 0;
a.ruin.treeFall(a.world.trees[3], 1, 0);
a.world.mark(-26, -5, 9, 3, .4);
a.world.mark(-23, -5, 6, 0, .6);
a.world.mark(-14, -8, 4, 1, -1);
a.world.dig(10, 10, 2, 1.6);
allowance = 2;
roster.push(2);
a.shared.snapshot(2);
assert.equal(a.shared.drained, false);
assert.deepEqual(routed.map(packet => packet.to), [2, 2]);
a.world.mark(-17, -7, 6, 1, -.9);
a.world.mark(-20, -19, 12, 3, .6);
a.world.dig(5, 17, 4, .6);
roster.push(3);
a.shared.snapshot(3);
a.ruin.treeFall(a.world.trees[4], 1, 0);
a.world.scour(2, -3, 0, 5, 9);
a.world.dig(-9, -6, 9, .5);
assert(a.ruin.blast(point, 36, 4) > 0);
allowance = Infinity;
a.shared.flush();
assert(a.shared.drained);
assert.deepEqual(routed.filter(({ m }) => m.full).map(({ to }) => to), [2, 3]);
assert(!routed.some(({ m, to }) => m.terrain && m.from === 0 && to == null), 'no full journal broadcast');
for (const i of roster) compare(party[i]);

// Dropping an unfinished arrival cannot obstruct updates to other players.
roster = [1, 2];
routed.length = 0;
d.reset();
allowance = 0;
a.shared.snapshot(3);
assert(!a.shared.drained);
a.shared.cancel(3);
a.world.dig(-18, -8, 4, 2);
allowance = Infinity;
a.shared.flush();
assert(a.shared.drained && !routed.some(({ to }) => to === 3));
for (const i of roster) compare(party[i]);
roster.push(3);
a.shared.snapshot(3);
compare(d);

// Every host field maps to its owner's local field and a different peer
// channel everywhere else, even if all four hit trees in the same frame.
for (const s of party) s.reset();
const fields = party.map(({ ruin }, here) => party.map((_, who) => here === who ? ruin : ruin.peerFields(who)));
for (let k = 0; k < 4; k++) fields[0][k].orbit(treePoint(2 + k), up, .35, 2.1, .6, .1);
a.shared.flush();
for (const s of party) {
  compare(s);
  assert.equal(s.ruin.held, 4);
}
for (let i = 0; i < 4; i++) {
  for (let k = 0; k < 4; k++) {
    const who = (k + i) % 4;
    fields[i][who].fling(treePoint(2 + who), 8);
    assert.equal(party[i].ruin.held, 3 - k);
  }
}
for (const s of party) s.reset();
for (let k = 0; k < 4; k++) {
  fields[0][k].orbit(point, up, 12, 2.1, .6, .1);
  a.shared.flush();
  for (let i = 0; i < 4; i++) {
    const held = party[i].ruin.held;
    assert(held > 0, 'captured a building');
    fields[i][(k + 1) % 4].fling(point, 8);
    assert.equal(party[i].ruin.held, held);
    fields[i][k].fling(point, 8);
    assert.equal(party[i].ruin.held, 0);
  }
  for (const s of party) s.reset();
}
for (const s of party) s.dispose();
console.log('Four seats matched across simultaneous joins, backpressure, a cancelled arrival and independent fields. Frost bytes:', cellBytes);
console.log('Passed Bellwater guest guards, gravity, damage, ice, growth, scorch, terrain, late join, batching, duplicate delivery, reset and disposal.');
