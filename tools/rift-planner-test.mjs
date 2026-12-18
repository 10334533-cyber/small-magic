// Exercise deadlines, reset/recast, and late messages without timing a browser.
import assert from 'node:assert/strict';
import { createPlanner } from '../src/rift-planner.js';
let w,
  revision = 0;
globalThis.location = { search: '' };
globalThis.Worker = class {
  constructor() {
    w = this;
  }
  postMessage(m) {
    this.last = structuredClone(m);
  }
  terminate() {
    this.done = true;
  }
  reply(id, type, fields) {
    this.onmessage({ data: { id, type, ...fields } });
  }
};
const world = { faultConfig: () => ({}), faultRevision: () => revision };
const ruin = { bankSizes: () => new Float64Array([1, 1, 1]) };
const make = () => createPlanner(world, ruin);
const start = (p) =>
  p.terrain({ box: [0, 0, 1, 1], spring: 1 }, new Float32Array([0]), revision, () => ({ cells: [7], work() {} }));
const result = (id, n) => {
  w.reply(id, 'terrain', { payload: { cells: [n] } });
  w.reply(id, 'fits', { fits: new Map([['0,0', null]]) });
};
const p = make();
start(p);
const first = w.last.id;
const delayed = start(p);
delayed.work(6, -1);
delayed.work(32, 0.1);
result(w.last.id, 24);
delayed.work(Infinity);
assert.deepEqual(delayed.cells,[24]);
assert.equal(delayed.fits.size,1);
p.cancel();
let task = start(p);
result(w.last.id, 9);
result(first, 1);
task.work(Infinity);
assert.deepEqual(task.cells, [9]);
assert.equal(task.fits.size, 1);
task = start(p);
result(w.last.id, 13);
revision++;
task.work(Infinity);
assert.deepEqual(task.cells, [7]);
assert.equal(task.fits, undefined);
task = start(p);
task.work(Infinity);
result(w.last.id, 17);
assert.deepEqual(task.cells, [7]);
const origin = { x: 0, y: 0, z: 0 },
  forward = { x: 0, z: -1 };
const positions = new Float32Array([1, 7, 3]);
const bank = p.banks(positions, origin, forward);
positions[1] = 90;
assert.equal(bank(0).length, 8);
assert.equal(bank(1).length, 0);
assert.equal(bank(2).length, 0);
w.reply(w.last.id, 'banks', { bins: [[999]] });
assert.equal(bank(3).length, 0);
task = start(p);
w.onerror({ preventDefault() {} });
assert.equal(w.done, true);
task.work(6);
task.work(Infinity);
assert.deepEqual(task.cells, [7]);
assert.equal(p.jobs.errors, 1);
console.log('PASS — cancel, stale order, terrain revision, missed deadlines, immutable positions and worker failure');
