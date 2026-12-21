// node --test tools/mobile-terrain-check.mjs
// Every interior triangle edge must have a matching edge on the other
// side. Matching total area alone would miss T junctions between levels.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Frustum, MeshBasicMaterial, Scene, Vector3, Vector4 } from 'three';

globalThis.location = new URL('http://localhost/?sandbox&q=performance');
const { createValeLand } = await import('../src/vale/terrain-mesh.js');

test('Bellwater terrain stays closed across detail levels, faults, fold and reset', () => {
  const scene = new Scene();
  const land = createValeLand(scene, () => new MeshBasicMaterial(), 'low', true);
  const meshes = scene.getObjectsByProperty('name', 'Bellwater turf');
  const all = new Frustum();
  for (const plane of all.planes) plane.setComponents(0, 1, 0, 10000);
  // Terrain covers a 640m square with half-metre perimeter samples.
  const n = 1281, stride = n * n;
  const grid = (x, z) => (x + 319.75) * 2 + (z + 319.75) * 2 * n;
  const key = (a, b) => Math.min(a, b) * stride + Math.max(a, b);
  const perimeter = new Set();
  for (let i = 0; i < n - 1; i++) {
    perimeter.add(key(i, i + 1));
    perimeter.add(key(stride - n + i, stride - n + i + 1));
    perimeter.add(key(i * n, (i + 1) * n));
    perimeter.add(key((i + 1) * n - 1, (i + 2) * n - 1));
  }
  function check(eye, fold = null) {
    land.update(eye, all, fold);
    const edges = new Set();
    let area = 0, triangles = 0;
    function visit(a, b) {
      const id = key(a, b);
      if (!edges.delete(id)) edges.add(id);
    }
    for (const { geometry } of meshes) {
      const { position, aTile } = geometry.attributes;
      const { index, instanceCount, drawRange } = geometry;
      const count = Math.min(index.count, drawRange.count);
      const ids = new Uint32Array(position.count);
      for (let i = 0; i < instanceCount; i++) {
        for (let j = 0; j < ids.length; j++) {
          ids[j] = grid(position.getX(j) + aTile.getX(i), position.getZ(j) + aTile.getY(i));
        }
        for (let k = drawRange.start; k < drawRange.start + count; k += 3) {
          const a = ids[index.getX(k)], b = ids[index.getX(k + 1)], c = ids[index.getX(k + 2)];
          const x = a % n, z = Math.floor(a / n);
          const signed = (Math.floor(b / n) - z) * (c % n - x) - (Math.floor(c / n) - z) * (b % n - x);
          assert.ok(signed > 0, 'missing, inverted or collapsed triangle');
          area += signed;
          triangles++;
          visit(a, b);
          visit(b, c);
          visit(c, a);
        }
      }
    }
    assert.equal(area, 2 * (n - 1) ** 2);
    assert.equal(edges.size, perimeter.size);
    assert.deepEqual(edges, perimeter);
    assert.equal(land.stats().tileTriangles, triangles);
    return triangles;
  }
  const road = new Vector3(29, 7.25, -13);
  check(new Vector3(-11, 7.5, 21));
  check(new Vector3(317, 8, -240));
  const quiet = check(road);
  land.faultBounds([-290, -270, 78, 50]);
  const damaged = check(road);
  const folded = check(road, new Vector4(0, 0, 1, 0));
  assert.ok(folded >= damaged && damaged > quiet);
  land.faultBounds(null);
  assert.equal(check(road), quiet);
});
