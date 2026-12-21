// node --test tools/desktop-trim-check.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Vector3 } from 'three';

globalThis.location = new URL('http://localhost/?sandbox&q=performance');
const { cullTrim } = await import('../src/vale/destruction-batches.js');
const box = (lo, hi) => new Box3(new Vector3(lo, -1, -1), new Vector3(hi, 1, 1));
function street() {
  return {
    mesh: { boundingBox: box(66, 76) }, range: box(0, 76),
    air: { uFold: { value: { w: 0 } }, uRiftPhase: { value: { z: 0 } } },
    tier: 0, end: [1, 1, 1], geometry: [],
  };
}

test('Desktop Performance measures the 62 m cutoff from the nearest edge of each section', () => {
  const batch = street();
  cullTrim(batch, 0, new Vector3(4, 0, 0));
  assert.equal(batch.mesh.visible, false);
  cullTrim(batch, 0, new Vector3(4.1, 0, 0));
  assert.equal(batch.mesh.visible, true);
  assert.deepEqual(batch.range, box(0, 76));
});

test('Moving pieces and terrain deformation retain the shared street range', () => {
  const batch = street(), eye = new Vector3();
  batch.motion = { bounds: box(70, 80) };
  cullTrim(batch, 0, eye);
  assert.equal(batch.mesh.visible, true);
  // A piece has landed near the camera, far from either end of the street.
  batch.motion.bounds = box(-100, -99);
  cullTrim(batch, 0, new Vector3(-100, 0, 0), { intersectsBox: b => b.max.x < 0 });
  assert.equal(batch.mesh.visible, true);
  batch.motion = null;
  for (const [uniform, component] of [['uFold', 'w'], ['uRiftPhase', 'z']]) {
    batch.air[uniform].value[component] = 1;
    cullTrim(batch, 0, eye);
    assert.equal(batch.mesh.visible, true);
    batch.air[uniform].value[component] = 0;
    cullTrim(batch, 0, eye);
    assert.equal(batch.mesh.visible, false);
  }
});
