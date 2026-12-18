// CPU-only differential test, called by vale-physics-skin-map.mjs --cull.
// Exercise Three's list -> shadow draw -> colour draw order using real
// scene geometry. Compare against the original whole-draw sphere test.
import assert from 'node:assert/strict';
import { Box3, Frustum, Matrix4, Vector3 } from 'three';
import { studies } from '../src/vale/travel.js';

const triangles = g => (g.index?.count ?? g.attributes.position.count) / 3;

export function checkMovingArchitecture(ctx, batches) {
  const { camera, scene } = ctx;
  const shadow = scene.children.find(x => x.isDirectionalLight && x.castShadow).shadow;
  const view = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  let affected = 0;
  for (const b of batches) {
    if (!b.motion && b.end[2] === b.total) continue;
    const { mesh } = b, n = mesh.count;
    affected++;
    if (b.trim) {
      assert.equal(mesh.geometry, b.geometry[b.tier]);
      continue;
    }
    const front = mesh.intersectsFrustum(view), depth = mesh.intersectsFrustum(shadow.getFrustum());
    assert.equal(front, view.intersectsObject(mesh));
    assert.equal(depth, shadow.getFrustum().intersectsObject(mesh));
    if (depth) {
      mesh.onBeforeShadow(null, mesh, camera, shadow.camera);
      assert.equal(mesh.count, n);
      mesh.onAfterShadow();
    }
    if (front) {
      mesh.onBeforeRender(null, scene, camera);
      assert.equal(mesh.count, n);
      mesh.onAfterRender();
    }
    assert.equal(mesh.count, n);
  }
  assert(affected > 0);
}

export function checkArchitecture(ctx, batches) {
  const { camera, scene, world, destruction: d } = ctx;
  const before = camera.clone(), grade = ctx.quality;
  const light = scene.children.find(x => x.isDirectionalLight && x.castShadow);
  const sun = light.shadow, start = light.position.clone(), target = light.target.position.clone();
  const eye = camera.position, f = new Frustum(), aim = new Vector3(), matrix = new Matrix4();
  const boxes = new Map();
  for (const b of batches) {
    const bounds = new Box3(), rows = [];
    for (const g of b.geometry) {
      if (!g.boundingBox) g.computeBoundingBox();
      bounds.union(g.boundingBox);
    }
    for (let i = 0; i < b.total; i++) {
      b.mesh.getMatrixAt(i, matrix);
      rows.push(bounds.clone().applyMatrix4(matrix).expandByScalar(.015));
    }
    boxes.set(b, rows);
  }
  function view(pose, turn) {
    const { x, z, pitch = .035 } = pose, yaw = pose.yaw + turn, y = world.ground(x, z);
    eye.set(x, d.floor(x, z, y + .3, y) + 1.66, z);
    camera.lookAt(aim.set(Math.sin(yaw), -Math.tan(pitch), Math.cos(yaw)).add(eye));
    camera.updateMatrixWorld();
    f.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    light.target.position.copy(eye);
    light.position.copy(eye).addScaledVector(world.sun, 160);
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
    sun.updateMatrices(light);
    d.update(0, camera);
  }
  function draw(batch, visible, depth, totals, unchanged) {
    const mesh = batch.mesh, n = mesh.count, frustum = depth ? sun.getFrustum() : f;
    const baseline = frustum.intersectsObject(mesh);
    if (visible) {
      if (depth) mesh.onBeforeShadow(null, mesh, camera, sun.camera);
      else mesh.onBeforeRender(null, scene, camera);
    }
    const count = visible ? mesh.count : 0;
    const old = batch.geometry[batch.tier];
    if (baseline) {
      totals.before += triangles(old) * n;
      totals.after += triangles(mesh.geometry) * count;
      totals.savedDraws += visible ? 0 : 1;
      if (unchanged) {
        assert.equal(count, n);
        assert.equal(mesh.geometry, old);
      } else {
        const rows = boxes.get(batch);
        for (let i = count; i < n; i++) assert(!frustum.intersectsBox(rows[i]), 'culled visible row');
        if (old !== mesh.geometry) {
          assert(batch.trim && triangles(old) >= triangles(mesh.geometry));
          for (let i = 0; i < count; i++) {
            if (frustum.intersectsBox(rows[i])) assert(rows[i].distanceToPoint(eye) >= 16.9, 'changed nearby trim');
          }
        }
      }
    } else assert(!visible);
    if (visible) {
      if (depth) mesh.onAfterShadow();
      else mesh.onAfterRender();
      assert.equal(n, mesh.count, 'temporary instance count escaped draw');
    }
  }
  const counters = () => ({ before: 0, after: 0, savedDraws: 0 });
  function check(totals, unchanged) {
    for (const b of batches) {
      const { mesh } = b;
      if (!mesh.visible) continue;
      const colour = mesh.intersectsFrustum(f);
      if (mesh.castShadow) draw(b, mesh.intersectsFrustum(sun.getFrustum()), true, totals.shadow, unchanged);
      draw(b, colour, false, b.trim ? totals.trim : totals.structure, unchanged);
    }
  }
  const poses = [
    { x: -14, z: -9, yaw: 1.65 }, studies.merchant, studies.lantern, studies.quarter,
    studies.cloister, studies.table, studies.honeyfields, studies.grocer, ctx.roads.views.coast,
    ctx.roads.views.ford, { x: -12, z: 100, yaw: .1 }, { x: -19, z: 7, yaw: 2.05 },
    studies.timber, studies.observatory,
  ];
  for (const quality of ['high', 'low']) {
    ctx.quality = quality;
    const totals = { structure: counters(), trim: counters(), shadow: counters() };
    for (const p of poses) for (let i = 0; i < 8; i++) {
      view(p, i * Math.PI / 4);
      check(totals, false);
    }
    assert(totals.structure.after < totals.structure.before && totals.shadow.after < totals.shadow.before);
    if (quality === 'high') assert(totals.trim.after < totals.trim.before);
    else assert.equal(totals.trim.after, totals.trim.before);
    console.log('Architecture ' + quality, totals);
  }
  const fold = ctx.air.uniforms.uFold.value;
  ctx.quality = 'high';
  fold.w = 1;
  view(poses[0], 0);
  check({ structure: counters(), trim: counters(), shadow: counters() }, true);
  fold.w = 0;
  ctx.quality = grade;
  camera.copy(before);
  light.position.copy(start);
  light.target.position.copy(target);
  light.updateMatrixWorld();
  light.target.updateMatrixWorld();
  sun.updateMatrices(light);
  d.update(0, camera);
}
