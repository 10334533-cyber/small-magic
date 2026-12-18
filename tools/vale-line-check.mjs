// node tools/vale-line-check.mjs [--meadow]
// Compare the straight-line CPU and worker paths with the original merged
// polyline path. A zero-length last segment preserves bounds and is skipped.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import * as T from 'three';

const classic = process.argv.includes('--meadow');
globalThis.location = new URL('http://localhost/?sandbox' + (classic ? '&map=meadow' : ''));
if (classic) {
  const empty = () => {};
  // The only canvas is an unrelated decorative glyph sheet in Meadow.
  globalThis.document = { createElement() { return { getContext() {
    return { beginPath:empty, moveTo:empty, lineTo:empty, stroke:empty, arc:empty, fill:empty };
  } }; } };
}
const { createAir } = await import('../src/air.js');
const { createWorld } = await import('../src/meadow/world.js');
const { lineDamage } = await import('../src/meadow/line-damage.js');
const { gradeNamed } = await import('../src/quality.js');
const air = createAir(), u = air.uniforms;
const w = await createWorld({ air, scene:new T.Scene(), renderer:null, say(){}, turn:async()=>{}, quality:'low', farMagic:true });
w.less(gradeNamed('low'));
function hash() {
  const h = createHash('sha256');
  for (const texture of [u.tHeight, u.tKind, u.tState]) h.update(texture.value.image.data);
  return h.digest('hex');
}
const first = hash();
function fly(mode) {
  const expected = [], lip = .135, depth = 1.47;
  const endpoint = d => [27 - .982 * d, 13 - .117 * d];
  const plan = w.digPlan(-62, 2, 28.81, 4.6, { lip: .68, rays: 1.36 });
  plan.work(.08);
  for (let i = 0; i < 54; i++) {
    const a = endpoint(i * 4), b = endpoint(i * 4 + 4), width = 2.35 + 10.81 * Math.min(1, (i+1)/15);
    const options = { lip, later:true };
    if (mode === 'async') {
      // Occasionally simulate a late reply for another slice.
      const start = i % 9 ? a : [a[0]+.05, a[1]];
      const p = lineDamage(w.lineGrid, start, b, width, depth, lip);
      options.plan = structuredClone(p, { transfer: [p.bare.buffer,p.delta.buffer,p.cells.buffer] });
    }
    expected.push(w.gash(mode === 'poly' ? [a,b,b] : [a,b], width, depth, options));
    if (!(i % 9)) expected.push(hash());
    plan.work(.2);
  }
  expected.push(hash());
  // Take the actual pre-impact state, including changes since planning.
  const opts = { lip: .68, rays: 1.36 };
  if (mode !== 'poly') opts.plan = plan;
  expected.push(w.dig(-62,2,28.81,4.6,opts), hash());
  w.dig(-62,2,1.3,1.2);
  for (let n = 55; n >= 0; n -= 5) {
    w.unbare(n);
    expected.push(hash());
  }
  assert.equal(hash(), first);
  w.dugLater.length = 0;
  return expected;
}
const original = fly('poly');
assert.deepEqual(fly('sync'),original);
assert.deepEqual(fly('async'),original);
console.log('Passed',classic ? 'Meadow' : 'Bellwater','54 slices, late results, overlap, crater, partial and full rewind');
