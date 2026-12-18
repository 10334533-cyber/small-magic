// node tools/vale-native-ground-check.mjs [--profile]
// CPU only. Give the same relay the regular field and a field with unknown
// bounds (the original general-purpose fitPlane path). Compare every tile's
// full doubles, allocation and removal order, footing cuts and group changes.
import assert from 'node:assert/strict';
import { Scene } from 'three';

globalThis.location = new URL('http://localhost/?sandbox');
const {createNativeGround} = await import('../src/vale/native-ruin-ground.js');
const {fitPlane} = await import('../src/meadow/fracture-math.js');
const {createWorld} = await import('../src/meadow/world.js');
const {createAir} = await import('../src/air.js');
const {createStructureModel} = await import('../src/vale/destruction-model.js');
const {createBuildings} = await import('../src/vale/buildings.js');
const {createRoads} = await import('../src/vale/roads.js');
const {createPhysicsPlan} = await import('../src/vale/physics-plan.js');
const ctx = { headless:true, quality:'low', q:location.searchParams };
const world = ctx.world = await createWorld({air:createAir(), scene:new Scene(), quality:'low', say(){}, async turn(){}});
const model = ctx.destruction = createStructureModel(ctx);
ctx.buildings = createBuildings(ctx);
ctx.roads = createRoads(ctx);
model.finalize();
const {pieces,welds} = createPhysicsPlan(ctx).builder;
const weldsOf = pieces.map(() => []);
welds.forEach(({a,b},i) => { weldsOf[a].push(i); weldsOf[b].push(i); });
const cells = pieces.filter(p => p.bankBounds).map(p => ({i:p.id, ...p.bankBounds}));

function fixture(useGrid, capacity = 4096, field = world, rows = cells) {
  const events = [], laid = new Map(), joints = welds.map(() => true);
  const reads = {ground:0, dug:0};
  const meadow = {
    bounds:useGrid ? field.bounds : undefined,
    ground(x,z) { reads.ground++; return field.ground(x,z); },
    dugAt(x,z) { reads.dug++; return field.dugAt(x,z); },
    faultRevision:() => field.faultRevision(),
  };
  const structure = {
    pieces, welds, weldsOf, joints,
    release(i) {
      events.push(['release',i]);
      for (const k of weldsOf[i]) if (joints[k]) {
        joints[k] = false;
        events.push(['cut',k]);
      }
    },
  };
  const lands = rows.map(row => ({...row, down:false, group:5, mask:1,
    body:{setCollisionGroups(g,m) {events.push(['groups',row.i,g,m]);}},
  }));
  let active = 0, id = 0;
  const relay = createNativeGround({
    meadow, structure, lands, laid, capacity, used:() => active,
    groundTile(list,...tile) {
      assert(active < capacity && tile.every(Number.isFinite));
      events.push(['tile',id,...tile]);
      list.push(id++);
      active++;
      return true;
    },
    remove(list) {
      events.push(['remove',...list]);
      active -= list.length;
    },
    cell:4, near:.05,
  });
  function run([x0,z0,x1,z1], small, prepared) {
    reads.ground = reads.dug = 0;
    const close = lands.filter(L => L.x1 > x0 && L.x0 < x1 && L.z1 > z0 && L.z0 < z1);
    for (const L of close) {
      const count = relay.rebuild(L,small,prepared);
      events.push(['owner',L.i,count,L.down]);
    }
    events.push(relay.stats());
  }
  return {run, events, reads, reset:relay.reset, stats:relay.stats};
}

const profile = process.argv.includes('--profile');
function compare(pair, command, name) {
  const [normal,grid] = pair;
  for (const f of pair) {
    const t = performance.now();
    command(f);
    f.ms = performance.now() - t;
  }
  assert.deepEqual(grid.events, normal.events, name);
  assert.deepEqual(grid.stats(), normal.stats(), name);
  if (profile) console.log(name, {
    direct:normal.ms.toFixed(2), shared:grid.ms.toFixed(2),
    reads:[normal.reads.ground,grid.reads.ground,normal.reads.dug,grid.reads.dug],
    ...grid.stats(),
  });
  const report = {
    tiles: normal.events.filter(e => e[0] === 'tile').length,
    cuts: normal.events.filter(e => e[0] === 'cut').length,
  };
  normal.events.length = grid.events.length = 0;
  return report;
}

const normal = [fixture(false),fixture(true)];
const pressure = [fixture(false,cells.length),fixture(true,cells.length)];
let box;
world.onDig = b => {box = b;};
world.gash(Array.from({length:25}, (_,i) => [-207,26 + 4*(i-24)]), .47*12.7,1.47,{lip:.135});
for (const pair of [normal,pressure]) compare(pair, f => f.run(box,2), 'Previous gash');
const saved = world.bared;
world.dig(-207,26,43*.67,4.6,{lip:.68,rays:1.36});
const report = compare(normal, f => f.run(box,1), 'Long Purple');
assert(report.tiles > 3000 && report.cuts > 0);
assert(normal[1].reads.ground < .5*normal[0].reads.ground);
assert(normal[1].reads.dug < .75*normal[0].reads.dug);
compare(pressure, f => f.run(box,1), 'Capacity reductions');
assert(pressure[1].stats().reductions > 0);
world.unbare(saved);
for (const pair of [normal,pressure]) compare(pair, f => f.run(box,1), 'Undo impact');
world.unbare(0);
for (const pair of [normal,pressure]) {
  compare(pair, f => f.run(box,1), 'Undo gash');
  assert.equal(pair[1].stats().used, 0);
}

// Force the centre, every quadrant, boundary samples at exactly the .05 m
// dig threshold, plus sparse null worker cells and a stale worker revision.
let revision = 0;
const offsets = new Map();
const synthetic = {
  bounds:world.bounds, faultRevision:() => revision,
  dugAt(x,z) {return offsets.get(x*2048+z) ?? 0;},
  ground(x,z) {return .3*x + Math.sin(.87*z) + this.dugAt(x,z);},
};
const cell = {...cells[0], x0:-16,x1:0,z0:0,z1:16};
const bounds = [-16,0,0,16];
const pair = [false,true].map(grid => fixture(grid,4096,synthetic,[cell]));
for (const [i,v] of [.05,.05000000000001,-.05000000000001,.16,-.22].entries()) {
  const points = [[-16,0],[-12,4],[-4,12],[-.5,15.5],[0,16]];
  const [x,z] = points[i];
  offsets.set(x*2048+z,v);
  revision++;
  for (const res of [1,2,4]) compare(pair, f => f.run(bounds,res), 'Sparse edits');
}
const plan = {revision, fits:new Map()};
for (const x of [-16,-12,-8]) for (const z of [0,4,8,12]) {
  const p = fitPlane(synthetic,x,x+4,z,z+4);
  if (p) p.children = [[0,0],[2,0],[0,2],[2,2]].map(([u,v]) => fitPlane(synthetic,x+u,x+u+2,z+v,z+v+2));
  plan.fits.set(x/4 + ',' + z/4, p);
}
function prepared(f) {
  const jobs = {used:0};
  f.run(bounds,2,{...plan,jobs});
  assert.equal(jobs.used, plan.revision === revision ? plan.fits.size : 0);
}
compare(pair, prepared, 'Prepared and missing cells');
revision++;
offsets.clear();
compare(pair, prepared, 'Reject stale worker result');
assert.equal(pair[1].stats().used, 0);

const edge = {...cell, x0:world.bounds.x0,x1:world.bounds.x0+16};
const border = [false,true].map(grid => fixture(grid,4096,synthetic,[edge]));
offsets.set(edge.x0*2048+3, .35);
compare(border, f => f.run([edge.x0,0,edge.x1,16],1), 'Map edge');
assert.deepEqual(border[0].reads,border[1].reads);
compare(border, f => f.reset(), 'Full reset');
assert.equal(border[1].stats().used, 0);
console.log('Bellwater ground differential checks passed', report);
