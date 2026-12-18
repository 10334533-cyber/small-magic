// node tools/vale-rift-owners.mjs
// A centreline Rift through the gallery window once pulled its pane and
// jambs several metres apart. Exercise the real art and shader inputs on CPU.
import assert from 'node:assert/strict';
import { Matrix4, PerspectiveCamera, Scene, ShaderLib, UniformsUtils, Vector3 } from 'three';
import { createAir } from '../src/air.js';
import { kit } from '../src/vale/buildings-kit.js';
import { mill } from '../src/vale/buildings-mill.js';
import { gallery } from '../src/vale/buildings-market.js';
import { createDestruction } from '../src/vale/destruction.js';

function test(rift) {
  const ctx = {
    air: createAir(), scene: new Scene(), world: { ground: () => 4.82, waterAt: () => 1.4 },
    camera: new PerspectiveCamera(), quality: 'high',
  };
  ctx.air.rift = rift;
  const d = ctx.destruction = createDestruction(ctx);
  const lots = ['tallow', 'dyer'].map((name, i) => ({
    id: 'bellbridge/' + name, x: -41 + 4 * i, z: -9 + 18 * i, y: 4.82, yaw: .22,
  }));
  for (const lot of lots) d.add({ ...lot, id: lot.id + '/upper-1', w: 4, h: .3, d: 4, anchor: true });
  gallery(ctx, lots);
  const wheel = mill(kit(ctx, {
    id: 'copper/sawmill', x: -188.5, z: -177, y: 4.82, yaw: 0, doors: [], stairs: [], loot: [],
  }));
  d.finalize();

  const parts = [...d.parts.values()];
  const batches = new Set(parts.flatMap(p => (p.draw ?? []).map(slot => slot.batch)));
  const material = [...batches][0].mesh.material;
  const shader = { ...ShaderLib.lambert, uniforms: UniformsUtils.clone(ShaderLib.lambert.uniforms) };
  material.onBeforeCompile(shader);
  assert.equal(shader.vertexShader.includes('vec4(aFoldOwner,'), rift);
  if (rift) assert.deepEqual(material.defaultAttributeValues.aFoldOwner, [0, 0, 0]);
  for (const b of batches) for (const g of b.geometry) {
    const pivot = g.attributes.aFoldOwner;
    assert.equal(!!pivot, rift);
    if (rift) {
      assert.equal(pivot, b.mesh.geometry.attributes.aFoldOwner);
      assert(b.properties.includes(pivot));
      // Four locations for instanceMatrix, one for instanceColor.
      assert(Object.keys(g.attributes).length + 5 <= 16);
    }
  }
  if (rift) {
    const at = new Vector3(), matrix = new Matrix4();
    const rotor = ctx.scene.getObjectByName('Copper Falls · mill wheel');
    const saw = ctx.scene.getObjectByName('Copper Falls · circular saw');
    assert.deepEqual(saw.material.defaultAttributeValues.aFoldOwner, [0, 0, 0]);
    wheel.update(.73);
    rotor.updateMatrixWorld();
    for (let i = 0; i < rotor.count; i++) {
      rotor.getMatrixAt(i, matrix);
      const hub = matrix.elements[12] > 3 ? saw.position : rotor.position;
      at.fromBufferAttribute(rotor.geometry.attributes.aFoldOwner, i).applyMatrix4(matrix).applyMatrix4(rotor.matrixWorld);
      assert(at.distanceTo(hub) < .0001, 'Rotor board or saw pin lost its hub');
    }
    const stud = parts.find(p => p.id.startsWith('bellbridge/gallery/') && p.draw?.some(({ batch, i }) =>
      Math.abs(batch.mesh.geometry.attributes.aScale.getX(i) - 1.86) < .0001));
    assert(stud?.draw.length > 6);
    function check() {
      for (const p of parts) if (!p.broken) for (const { batch, i } of p.draw ?? []) {
        const { mesh } = batch;
        mesh.getMatrixAt(i, matrix);
        at.fromBufferAttribute(mesh.geometry.attributes.aFoldOwner, i).applyMatrix4(matrix);
        assert(at.distanceTo(p) < .0001, 'Rift pivot detached from ' + p.id);
      }
    }
    check();
    d.applyBreaks([stud.id]);
    assert(stud.broken);
    check();
    d.reset();
    assert(!stud.broken);
    check();
  }
  wheel.dispose();
  d.dispose();
  return batches.size;
}

const count = test(true);
assert.equal(test(false), count);
console.log('Rift owners, swaps, reset and batch count passed.', count, 'gallery and mill batches.');
