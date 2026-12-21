import * as T from 'three';
import { FALLS, waterAt } from './terrain.js';
import { displaced } from './water-spells.js';
import { waterTiles } from './water-mesh.js';
import { terrainCuller } from './terrain-mesh.js';
import { performanceDetail } from './environment-quality.js';
import { waveTexture, waterMaterial } from './water-shader.js';
import { addCascades } from './water-cascade.js';
import { addEddies } from './water-contacts.js';
import { addFootSpray } from './water-step.js';
import { createReflections } from './water-reflections.js';

export function createWater(ctx) {
  const { world, scene, air } = ctx;
  let quality = ctx.quality;
  const group = new T.Group();
  group.name = 'Bellwater waterways';
  const wave = waveTexture(),
    wake = new T.Vector4(0, 0, 0, 0);
  const wheel = ctx.buildings?.wheel;
  const mill = wheel ? new T.Vector4(wheel.x, wheel.z, waterAt(wheel.x, wheel.z), 2.9) : new T.Vector4(0, 0, 0, 0);
  const options = {
    uWake: { value: wake },
    uMill: { value: mill },
    uLip: { value: FALLS.map((f) => new T.Vector4(f.x, f.z, f.dx, f.dz)) },
    uDrop: { value: FALLS.map((f) => new T.Vector2(f.width * 0.492, f.run)) },
  };
  // Automatic quality changes swap the shader on the same geometry. The
  // silhouette texture is only allocated when high quality is requested.
  const variants = new Map();
  let live = false;
  function surface(tier) {
    let variant = variants.get(tier);
    if (!variant) {
      const banks = createReflections(ctx);
      const material = waterMaterial(ctx, wave, banks ? { ...options, tBanks: { value: banks.map } } : options);
      variant = { material, banks, ready: !live };
      variants.set(tier, variant);
      if (live) {
        // The first draw of a different water shader can stall the whole
        // game. Let the old water keep drawing until this one links. Only
        // update() can commit it, so rapid settings changes are safe.
        const preview = new T.Mesh(tiles[0], material);
        preview.receiveShadow = tier !== 'low';
        ctx.post.prepareMesh(preview, ctx.camera, scene)
          .catch(e => console.warn('Deferred water shader unavailable', e))
          .finally(() => { variant.ready = true; });
      }
    }
    return variant;
  }
  let layer = surface(quality);
  const tiles = waterTiles(ctx, FALLS),
    surfaces = [];
  for (const geo of tiles) {
    const mesh = new T.Mesh(geo, layer.material);
    surfaces.push(mesh);
    mesh.name = 'Bellwater surface';
    mesh.receiveShadow = quality !== 'low';
    mesh.renderOrder = -5;
    group.add(mesh);
  }
  // A 160m square of water has a very loose bounding sphere, particularly
  // in portrait. Keep dry areas available for excavation and waves, but
  // skip tiles outside the current view even at the highest Rift crest.
  const cull = performanceDetail && quality === 'low' ? terrainCuller() : null;
  const frustum = cull && new T.Frustum(), view = cull && new T.Matrix4();
  if (cull) for (const mesh of surfaces) {
    mesh.geometry.computeBoundingBox();
    mesh.geometry.boundingBox.expandByVector(new T.Vector3(.01, 6.2, .01));
    mesh.frustumCulled = false;
  }
  const uStream = { value: wheel?.chute ? 1 : 0 };
  const uWheelAngle = { value: 0 };
  const uniforms = { ...air.uniforms, uStream, uWheelAngle, tWave: { value: wave }, tBoil: { value: world.boilTex } };
  const spray = addCascades(group, FALLS, uniforms, quality === 'low', options.uMill, wheel);
  const eddies = addEddies(ctx, group, uniforms);
  const steps = addFootSpray(ctx, group, uniforms);
  scene.add(group);
  const triangles = tiles.reduce((n, g) => n + g.index.count / 3, 0);
  return {
    group,
    live() { live = !!ctx.post?.prepareMesh; },
    update(dt, camera = ctx.camera) {
      if (quality !== ctx.quality && surface(ctx.quality).ready) {
        layer.banks?.map.dispose();
        quality = ctx.quality;
        layer = variants.get(quality);
        layer.banks?.reset();
        for (const mesh of surfaces) {
          mesh.material = layer.material;
          mesh.receiveShadow = quality !== 'low';
        }
        for (const cloud of spray) cloud.setLow(quality === 'low');
      }
      if (cull) {
        camera.updateMatrixWorld();
        cull.set(frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)));
        for (const mesh of surfaces) mesh.visible = cull.visible(mesh.geometry.boundingBox);
      }
      mill.w = wheel?.active ? 2.9 : 0;
      uWheelAngle.value = wheel?.angle ?? 0;
      if (wheel?.chute) {
        const roof = ctx.destruction.parts.get(wheel.chute.roof);
        uStream.value = wheel.active && roof && !displaced(roof) ? 1 : 0;
      }
      layer.banks?.update(dt);
      eddies.update(camera, dt);
      steps.update(dt, camera);
      const p = ctx.walker?.feet;
      wake.z = 0;
      if (p) {
        const y = world.waterAt(p.x, p.z);
        const wading = p.y < y + 0.02 && world.ground(p.x, p.z) < y - 0.03;
        if (wading) {
          wake.x = p.x;
          wake.y = p.z;
        }
        wake.w = T.MathUtils.damp(wake.w, wading ? Math.min(1, (ctx.walker.speed ?? 0) * 0.25) : 0, 7, Math.max(0, dt));
        // The local actor is first in the roster. An idle contact belongs
        // to the visible coat, unlike a moving wake that lingers behind it.
        if (wading && wake.w < 0.4 && ctx.walker.grounded) {
          const actor = ctx.players?.[0];
          if (actor?.w === ctx.walker && actor.hp && actor.id !== ctx.hideActor && actor.model?.body?.visible) {
            wake.z = T.MathUtils.smoothstep(y - p.y, 0.035, 0.19) * (1 - T.MathUtils.smoothstep(wake.w, 0.03, 0.4));
          }
        }
      }
      const limit = quality === 'low' ? 65 : 125;
      for (const cloud of spray) cloud.visible = cloud.position.distanceToSquared(camera.position) < limit * limit;
    },
    reset() {
      wake.z = wake.w = 0;
      layer.banks?.reset();
      eddies.reset();
      steps.reset();
    },
    stats() {
      return {
        surfaceTriangles: triangles,
        waterTiles: tiles.length,
        cascades: FALLS.length,
        quality,
        reflections: !!layer.banks,
        pilings: eddies.pilings,
        stones: eddies.stones,
        waterline: eddies.waterline,
        wakes: eddies.wakes,
      };
    },
    dispose() {
      eddies.dispose?.();
      scene.remove(group);
      const materials = new Set(Array.from(variants.values(), (v) => v.material));
      for (const m of group.children) {
        m.geometry.dispose();
        materials.add(m.material);
      }
      for (const mat of materials) mat.dispose();
      wave.dispose();
      layer.banks?.map.dispose();
      variants.clear();
    },
  };
}
