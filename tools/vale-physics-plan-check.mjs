// node tools/vale-physics-plan-check.mjs [--world]
// CPU only. --world grades the production half-metre terrain before assembly.
import assert from 'node:assert/strict';
import { rotate, conj } from '../src/physics/builder.ts';
import { MATS } from '../src/physics/materials.ts';

globalThis.location = new URL('http://localhost/?sandbox');
const { createStructureModel } = await import('../src/vale/destruction-model.js');
const { createBuildings } = await import('../src/vale/buildings.js');
const { createRoads } = await import('../src/vale/roads.js');
const { BOUNDS } = await import('../src/vale/layout.js');
const { height, waterAt } = await import('../src/vale/terrain.js');
const { createPhysicsPlan } = await import('../src/vale/physics-plan.js');
const { createNativeBanks } = await import('../src/vale/native-banks.js');

const ctx = { headless:true, quality:'low', world:{ ground:height, waterAt }, q:location.searchParams };
if (process.argv.includes('--world')) {
  const { createWorld } = await import('../src/meadow/world.js');
  const { createAir } = await import('../src/air.js');
  const { Scene } = await import('three');
  ctx.world = await createWorld({ air:createAir(), scene:new Scene(), quality:'low', say(){}, async turn(){} });
}
const d = ctx.destruction = createStructureModel(ctx);
ctx.buildings = createBuildings(ctx);
ctx.roads = createRoads(ctx);
d.finalize();
const before = d.manifest();
const plan = createPhysicsPlan(ctx);
assert.deepEqual(d.manifest(), before, 'assembly changed the source collision model');
const { builder, pieceById, idByPiece, groundAt, bankIds } = plan;
const { pieces, welds, overlaps } = builder;
assert.equal(pieceById.size, d.parts.size);
assert.equal(idByPiece.length, pieces.length);
assert.deepEqual(plan.floors, [], 'do not regrade lots already levelled by the world');
const near = (a,b) => assert(Math.abs(a-b) < 1e-6, a + ' vs ' + b);
const n = pieces.length, key = (i,j) => Math.min(i,j)*n + Math.max(i,j);
const links = pieces.map(() => []), seen = new Set();
const part = i => d.parts.get(idByPiece[i]);
const specifies = (a,b) => a.parent === b.id || a.supports?.includes(b.id);
const carries = i => !['vale-prop', 'vale-glass', 'vale-trim'].includes(pieces[i].role);
function localAnchor(i, at) {
  const pc = pieces[i];
  return rotate(conj(pc.rot), at.map((x,k) => x - pc.pos[k]));
}
function offset(i, at) {
  const pc = pieces[i], local = localAnchor(i, at);
  return Math.hypot(...local.map((x,k) => Math.max(0, Math.abs(x) - pc.size[k]/2)));
}
// Round each pose and local anchor to its native storage precision. At
// rest and after a rebuild neither endpoint should pre-load the joint.
function storedAnchor(i, at) {
  const pc = pieces[i];
  return rotate(pc.rot.map(Math.fround), localAnchor(i,at).map(Math.fround))
    .map((x,k) => Math.fround(x + Math.fround(pc.pos[k])));
}
let maxDrift = 0;
const moving = pieces.filter(p => !p.fixed).length;
for (const pc of pieces) {
  assert(Object.hasOwn(MATS, pc.mat));
  assert(pc.manual);
  assert.equal(pc.fixed, pc.id >= moving);
  near(Math.hypot(...pc.rot), 1);
  assert(pc.size.every(x => Number.isFinite(x) && x > 0));
  assert(pc.pos.every(Number.isFinite));
  if (pc.density !== undefined) assert(pc.density > 0 && Number.isFinite(pc.density));
  const p = part(pc.id);
  if (!p) { assert.equal(pc.mat, 'ground'); continue; }
  assert.equal(pieceById.get(p.id), pc.id);
  assert.equal(pc.role, 'vale-' + p.role);
  assert.equal(pc.group, p.group);
  if (bankIds.has(p.id)) {
    assert(pc.fixed && pc.pos[2] < -16, 'earth surface must not acquire a second collider');
    continue;
  }
  assert.equal(pc.fixed, p.fixed);
  assert.deepEqual(pc.pos, [p.x, -p.z, p.y]);
  assert.deepEqual(pc.size, [p.w, p.d, p.h]);
  const [x,y,z] = rotate(p.quaternion, [.18,-.21,.57]);
  const at = rotate(pc.rot, [.18,-.57,-.21]);
  near(at[0], x); near(at[1], -z); near(at[2], y);
}
for (const {a,b,at,kind} of welds) {
  assert(a !== b && !(pieces[a].fixed && pieces[b].fixed));
  assert(at.every(Number.isFinite));
  const A = storedAnchor(a,at), B = storedAnchor(b,at);
  maxDrift = Math.max(maxDrift, Math.hypot(...A.map((v,k) => v-B[k])));
  assert(!seen.has(key(a,b)));
  seen.add(key(a,b));
  links[a].push(b);
  links[b].push(a);
  const p = part(a), q = part(b);
  if (kind === 'footing') {
    assert.equal(b, groundAt(p.x, p.z));
    assert(!p.parent && !p.supports, 'hanging pieces must not be anchored to the terrain');
  } else {
    if (p.group !== q.group)
      assert(specifies(p,q) || specifies(q,p), 'cross-address support without an explicit bearing');
    const distance = Math.max(offset(a,at), offset(b,at));
    assert(distance < (carries(a) && carries(b) ? .05 : .10), p.id + ' weld too far from ' + q.id);
  }
}
assert(maxDrift < .0001, 'joint rest drift ' + maxDrift);
for (const {a,b} of overlaps) {
  assert(a !== b && !(pieces[a].fixed && pieces[b].fixed));
  assert(!seen.has(key(a,b)), 'duplicate contact exclusion or weld');
  seen.add(key(a,b));
}
// Every remote parent still has a short local load path through solid
// contacts. Multi-owner bearings such as the gallery remain direct.
let indirect = 0;
for (const p of d.parts.values()) {
  const edges = links[pieceById.get(p.id)];
  for (const support of p.supports ?? [])
    assert(edges.includes(pieceById.get(support)), p.id + ' lost ' + support);
  if (!p.parent || edges.includes(pieceById.get(p.parent))) continue;
  const parent = pieceById.get(p.parent);
  const local = i => carries(i) && part(i)?.group === p.group;
  assert(edges.some(i => local(i) && (links[i].includes(parent) ||
    links[i].some(j => local(j) && links[j].includes(parent)))), p.id + ' lost ' + p.parent);
  indirect++;
}
assert(indirect > 0);
const gallery = d.parts.get('bellbridge/gallery/0');
assert.equal(gallery.supports.length, 2);
assert(links[pieceById.get(gallery.id)].every(i => pieces[i].mat !== 'ground'));

// Remove every prop and glass pane from the support graph. No part of a
// facade should need a table or a window to stay up.
function grounded(excludeProps) {
  const reached = new Set(pieces.filter(p => p.fixed).map(p => p.id));
  for (const a of reached) if (!excludeProps || carries(a)) for (const b of links[a]) reached.add(b);
  for (let i = 0; i < moving; i++) if (!excludeProps || carries(i)) assert(reached.has(i), 'unsupported ' + idByPiece[i]);
}
grounded(false);
grounded(true);

// Each dig cell must belong to exactly one logical tile. All four corners
// of the projected footprint lie on its tilted upper face.
const ground = pieces.filter(p => p.role === 'ground');
let area = 0;
for (const pc of ground) {
  const { x0,x1,z0,z1,top } = pc.bankBounds;
  area += (x1-x0)*(z1-z0);
  for (let z = z0+2; z < z1; z += 4)
    for (let x = x0+2; x < x1; x += 4) assert.equal(groundAt(x,z), pc.id);
  const [nx,ny,nz] = rotate(pc.rot, [0,0,1]);
  assert(nz > 0);
  near(pc.bankBounds.gx, -nx/nz);
  near(pc.bankBounds.gz, ny/nz);
  for (const z of [z0,z1]) for (const x of [x0,x1]) {
    const h = top + (ny*(z-(z0+z1)/2) - nx*(x-(x0+x1)/2))/nz;
    const [u,v,w] = rotate(conj(pc.rot), [x-pc.pos[0], -z-pc.pos[1], h-pc.pos[2]]);
    near(w, pc.size[2]/2);
    assert(Math.abs(u) <= pc.size[0]/2 + 1e-6 && Math.abs(v) <= pc.size[1]/2 + 1e-6);
    assert(h <= ctx.world.ground(x,z) + 1e-6);
  }
}
assert.equal(area, (BOUNDS.x1-BOUNDS.x0)*(BOUNDS.z1-BOUNDS.z0));

// A breach must open the hill contour without the BR support simulation
// claiming ownership of any native wall. Time restores just those bits.
const banks = createNativeBanks(ctx, plan);
assert.equal(bankIds.size, 6);
const earth = [...bankIds].map(id => d.parts.get(id));
const wing = earth.find(p => p.role === 'wall');
const top = earth.find(p => p.role === 'roof' && p.hull);
assert.equal(banks.blast(wing, 1, .1), 0);
assert.equal(banks.blast(wing, .25, 2), 1);
assert.deepEqual(d.snapshot().broken, [wing.id]);
const state = banks.snapshot();
assert.equal(banks.blast(wing, .25, 2), 0);
assert.equal(banks.blast(top, .25, 2), 1);
assert.notEqual(banks.snapshot(), state);
banks.restore(state);
assert.deepEqual(d.snapshot().broken, [wing.id]);
banks.reset();
const eye = ctx.hollowHill.point(0,3,0);
const sheet = [eye, {x:0,y:1,z:0}, {x:1,y:0,z:0}, {x:0,y:0,z:-1}, 1];
assert.equal(banks.cleave(...sheet, 3), 0);
assert.equal(banks.cleave(...sheet, 60, 50), 0);
assert(banks.cleave(...sheet, 30) > 0);
banks.reset();
assert.equal(banks.wave(eye, 0, 50, 70), 6);
banks.reset();
const faultWorld = { dugAt: () => -14, ground: () => -10 };
const fault = createNativeBanks({ destruction:d, world:faultWorld }, plan);
const start = { x:eye.x, z:eye.z-30 }, forward = { x:0, z:1 };
assert.equal(banks.rift(start, forward, 29, 32), 0, 'an undisturbed strip cannot erase the banks');
assert.equal(fault.rift(start, forward, 90, 94), 0, 'only the advancing strip should break');
assert(fault.rift(start, forward, 29, 32) > 0);
assert(top.broken);
banks.reset();
const deck = d.parts.get('inn/taproom/12'), index = pieceById.get(deck.id);
const binding = { ids:[index], bodies:[], pos:[...pieces[index].pos], rot:[...pieces[index].rot], replay:true };
binding.bodies[index] = {};
deck.detached = true;
binding.pos[2] += .3;
banks.sync(binding);
assert.equal(banks.snapshot(), 0, 'replay should not trigger fresh erosion');
binding.replay = false;
banks.sync(binding);
assert.deepEqual(d.snapshot().broken, earth.filter(p => p.role === 'roof').map(p => p.id));
binding.pos[2] -= .3;
banks.reset();
banks.sync(binding);
assert.equal(banks.snapshot(), 0, 'a stationary deck keeps the soil in place');
binding.rot = [1,0,0,0];
banks.sync(binding);
assert(top.broken, 'tipping the deck should also release the soil');
deck.detached = false;
banks.reset();
assert.deepEqual(d.snapshot().broken, []);
console.log('Bellwater blueprint passed', { owners:pieceById.size, moving, ground:ground.length, welds:welds.length, indirect, overlaps:overlaps.length, maxDrift });
