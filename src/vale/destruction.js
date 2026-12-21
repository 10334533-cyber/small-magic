// Renderer and spell adapter for Bellwater. One collision graph serves all
// detail levels. Unchanged structures issue no updates to the GPU.
import { BoxGeometry, Color, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import {
  qualityTier,
  groupDraws,
  planDraws,
  geometryLibrary,
  createBatch,
  addSlot,
  finishBatch,
  distantRound,
  separatePoses,
  cullTrim,
  changeSlot,
  flushBatch,
} from './destruction-batches.js';
import { createArchitectureMaterial, materialID, edgeSize } from './architecture-materials.js';
import { orb } from './buildings-kit.js';
import { createStructureModel, pose } from './destruction-model.js';
import { createArchitectureContacts } from './architecture-contact.js';
import { createTrimShadows } from './architecture-shadows.js';
import { createWallCull } from './destruction-visibility.js';
import { createDebris, createRubble } from './destruction-debris.js';
import { surfaceLight, paintAO, createLanterns } from './destruction-light.js';
import { createPhysicsCollision } from './physics-collision.js';
import { createPhysicsSkin, staticSurfaces } from './physics-skin.js';
import { performanceDetail } from './environment-quality.js';

const matrix = new Matrix4(),
  position = new Vector3(),
  scale = new Vector3(),
  rot = new Quaternion(),
  ink = new Color();
const now = () => performance.now();
// Preserve the random sampling order for debris without allocating GPU slots
// for higher-tier decoration. A non-detail slot is skipped by collapse().
const skipped = { detail: false };

export function createDestruction(ctx) {
  if (ctx.headless || !ctx.scene || !ctx.air) return createStructureModel(ctx);
  const model = createStructureModel(ctx, register);
  const collision = createPhysicsCollision(model);
  const skin = createPhysicsSkin(model, refreshHome, flushMotion);
  const { scene } = ctx;
  const compact = performanceDetail && ctx.quality === 'low' && ctx.grade?.fixed !== false;
  const material = createArchitectureMaterial(ctx),
    box = new BoxGeometry(1, 1, 1);
  const debris = createDebris(ctx, material, model, compact),
    rubble = createRubble(ctx, model, material, compact);
  const priorDig = ctx.world.onDig;
  function onDig(box, ...args) {
    priorDig?.call(ctx.world, box, ...args);
    rubble.dig(box);
  }
  if (ctx.world.vale) ctx.world.onDig = onDig;
  const lamps = createLanterns();
  const walls = ctx.q?.has('noWallCull') ? null : createWallCull();
  const planes = new Frustum(),
    viewProjection = new Matrix4();
  const pending = [],
    parents = new Map(),
    batches = [],
    round = [],
    lod = [],
    callbacks = new Map(),
    homeListeners = new Set(),
    dirty = new Set(),
    changing = new Set();
  let contacts, trimShadows, homeChanges;
  let tier = qualityTier(ctx.quality);
  function cullDetails(camera) {
    const frustum = camera?.isCamera
      ? planes.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
      : null;
    const zoom = camera?.isPerspectiveCamera ? Math.max(1, camera.projectionMatrix.elements[5] * .6) : 1;
    walls?.update(camera, frustum);
    for (const batch of round) distantRound(batch, camera?.position, zoom, tier === 0);
    for (const batch of lod) cullTrim(batch, tier, camera?.position, frustum, walls, zoom);
  }
  function syncQuality() {
    const next = qualityTier(ctx.quality);
    if (tier === next) return;
    tier = next;
    ctx.architectureDetail.value = ctx.quality !== 'low';
    debris.regrade(ctx.quality);
    rubble.regrade(ctx.quality);
    cullDetails(ctx.camera);
    contacts?.update(ctx.camera);
    trimShadows?.update(ctx.camera);
  }
  let done = false,
    ms = 0,
    blastMs = 0,
    instances = 0;
  // visualGeometry and visualMat are skins. The model retains geometry
  // and mat for raycasts, structural resistance and replay. Only parented,
  // non-physical decoration can request detail 2 (medium+) or 3 (high).
  // trim:true also distance-culls large decoration at every quality.
  function register(desc, id, p) {
    const priority = !p && desc.detail === 3 ? 2 : !p && desc.detail === 2 ? 1 : 0;
    if (parents.has(id)) throw new Error('Repeated visual attachment ' + id);
    if (p) {
      p.color = new Color(desc.color ?? 0xc0aa92);
      p.hidden = desc.render === false;
    } else parents.set(id, { parent: String(desc.parent), priority, trim: desc.trim === true });
    if (desc.hide) callbacks.set(id, desc.hide);
    if (desc.render === false) return id;
    lamps.add(desc, id);
    // Little flames share one tapered, wind-blown mesh. Keep lamp
    // ownership and the physical description independent of its skin.
    const candle = !p && desc.mat === 'glow' && desc.h < .28 && desc.h > 1.34*desc.w && desc.d <= .105;
    const skin = candle
      ? { ...desc, id, priority, owner: null, slot: null, visualGeometry: orb, visualMat: 'wick' }
      : { ...desc, id, priority, owner: null, slot: null };
    // Overlapping landings and masonry need a shallow reveal on the
    // rendered box only. Leave the underlying supports and floors intact.
    if (desc.visualHeight !== undefined) skin.h = desc.visualHeight;
    if (desc.visualDepth !== undefined) skin.d = desc.visualDepth;
    pending.push(skin);
    return id;
  }
  function resolve(id, desc) {
    let owner = id,
      safety = 16;
    while (parents.has(owner) && safety-- > 0) {
      const link = parents.get(owner);
      if (desc) {
        desc.priority = Math.max(desc.priority, link.priority);
        if (link.trim) desc.trim = true;
      }
      owner = link.parent;
    }
    const p = model.parts.get(owner);
    if (!p) throw new Error('Unresolved visual attachment ' + id + ' to ' + owner);
    return p;
  }
  function finalize() {
    if (done) return;
    syncQuality();
    model.finalize();
    done = true;
    const home = staticSurfaces();
    lamps.link(id => home(resolve(id)), ctx.world);
    for (const [id, hide] of callbacks)
      if (parents.has(id)) {
        const p = resolve(id);
        p.hide ??= [];
        p.hide.push(hide);
        callbacks.delete(id);
      }
    const geometryFor = geometryLibrary();
    const shadow = scene.children?.find(o => o.isDirectionalLight && o.castShadow)?.shadow;
    const draws = groupDraws(pending, box, resolve);
    for (const { source, trim, list, range, sphere } of planDraws(draws, geometryFor, ctx.q, compact ? box : null)) {
      // The opt-in profile is fixed for this session. Trim batches already
      // sort by tier; retain every physical slot and the entire Low prefix.
      // Ordinary Low and Auto keep the full set for live tier changes.
      let n = list.length;
      if (compact && trim) while (n && list[n - 1].priority > 0) n--;
      if (!n) continue;
      const variants = geometryFor(source, trim, compact);
      const geometry = variants[2];
      const light = surfaceLight(geometry, n);
      const scales = new InstancedBufferAttribute(new Float32Array(4 * n), 4);
      const mats = new InstancedBufferAttribute(new Float32Array(n), 1);
      geometry.setAttribute('aScale', scales);
      geometry.setAttribute('aMat', mats);
      const pivots = ctx.air.rift ? new InstancedBufferAttribute(new Float32Array(3 * n), 3) : null;
      if (pivots) geometry.setAttribute('aFoldOwner', pivots);
      const mesh = new InstancedMesh(geometry, material, n);
      mesh.name = trim ? 'Bellwater — trim' : 'Bellwater — structures';
      mesh.receiveShadow = true;
      mesh.castShadow = !trim;
      const batch = createBatch(mesh, variants, trim, n);
      for (let i = 0; i < n; i++) {
        const desc = list[i],
          { id, x, y, z, w, h, d } = desc;
        pose(desc, rot);
        paintAO(desc, model, light, i);
        const p = desc.owner;
        const slot = addSlot(batch, i, desc.priority, id !== p.id);
        lamps.apply(desc, light.glow, slot);
        mesh.setMatrixAt(i, matrix.compose(position.set(x, y, z), rot, scale.set(w, h, d)));
        mesh.setColorAt(i, ink.set(desc.color ?? 0xc0aa92));
        scales.setXYZW(i, w, h, d, source === box ? edgeSize(desc) : 0);
        mats.setX(i, materialID(desc.visualMat ?? desc.mat));
        // After copying the pose, invert it to store the owner's centre
        // in attachment-local space. The live matrix follows cuts and replay.
        if (pivots && id !== p.id) {
          position.set(p.x - x, p.y - y, p.z - z).applyQuaternion(rot.conjugate()).divide(scale);
          pivots.setXYZ(i, position.x, position.y, position.z);
        }
        desc.slot = slot;
        if (!trim && source === box && id === p.id) walls?.add(home(p), mesh, i);
      }
      instances += n;
      finishBatch(batch, sphere, ctx, shadow, compact);
      batches.push(batch);
      if (!trim && variants[0] !== variants[2]) round.push(batch);
      if (trim) {
        batch.range = range;
        lod.push(batch);
        cullTrim(batch, tier, ctx.camera?.position);
      }
      scene.add(mesh);
    }
    // Preserve the original per-owner order for debris selection and keep
    // the separate trim shadow silhouettes independent of camera batching.
    for (const { list } of draws) for (const d of list) {
      const owner = d.owner;
      // Buried finishes disappear with their wall. They must not displace
      // its exposed furniture in the limited flying fragment sample.
      if (d.debris === false || !d.slot) owner.debrisDraw ??= owner.draw?.slice() ?? [];
      if (d.debris !== false) owner.debrisDraw?.push(d.slot ?? skipped);
      if (d.slot) (owner.draw ??= []).push(d.slot);
      d.owner = home(owner);
    }
    if (!ctx.q?.has('noIndoorShade')) contacts = createArchitectureContacts(ctx, model, pending);
    if (!compact && !ctx.q?.has('noTrimShade')) trimShadows = createTrimShadows(ctx, {
      get revision() { return model.revision + skin.revision; },
    }, draws);
    pending.length = 0;
    parents.clear();
    lamps.clear();
  }
  function refreshHome(p) {
    const hidden = p.broken || !!p.detached;
    if (homeListeners.size) (homeChanges ??= []).push(p.id);
    callbacks.get(p.id)?.(hidden);
    lamps.refresh(p, dirty);
    if (p.hide) for (const cb of p.hide) cb(hidden);
  }
  function reveal() {
    // A hit can arrive after culling. Immediately reveal everything that
    // might have been behind this wall until the next view is prepared.
    if (walls?.breached()) for (const batch of lod) {
      batch.mesh.count = batch.end[batch.tier];
      batch.mesh.visible = batch.mesh.count > 0 && batch.inRange;
    }
    for (const b of dirty) b.needsUpdate = true;
    dirty.clear();
    if (homeChanges) {
      const ids = homeChanges;
      homeChanges = null;
      for (const listener of homeListeners) listener(ids);
    }
  }
  function flushMotion(moved, changed) {
    if (changed) {
      reveal();
      contacts?.update(ctx.camera, true);
    }
    // A moved trim batch may have just entered the view from a distant
    // district. Use the distance gate now and the camera's full pass next.
    for (const batch of moved) if (batch.trim) cullTrim(batch, tier, ctx.camera?.position);
  }
  let pressure;
  let sharedPoses = compact;
  function prepareNative() {
    if (!sharedPoses) return;
    for (const batch of batches) separatePoses(batch);
    sharedPoses = false;
  }
  function bindNative(binding) {
    pressure?.reset();
    pressure = binding ? ctx.world.rubbleGrass?.() : null;
    if (binding) {
      finalize();
      prepareNative();
      debris.reset();
      rubble.reset();
      collision.bindNative(binding);
    } else collision.reset();
    skin.bindNative(binding);
  }
  function syncNative(binding) {
    prepareNative();
    collision.syncNative(binding);
    skin.syncNative(binding);
    pressure?.pose(binding);
  }
  function onChange(ids, origin) {
    for (const id of ids) {
      const p = model.parts.get(id);
      refreshHome(p);
      if (!p.draw) continue;
      for (const slot of p.draw) {
        changeSlot(slot, p.broken);
        changing.add(slot.batch);
      }
    }
    for (const batch of changing) flushBatch(batch, dirty);
    changing.clear();
    reveal();
    if (skin.bound) return skin.refresh(ids);
    rubble.changed(ids, origin);
    if (origin) debris.collapse(ids, model.parts, origin);
  }
  const unsubscribe = model.onChange(onChange);
  function blast(point, radius, power = 1) {
    if (skin.bound) return 0;
    if (!done) finalize();
    const start = now();
    syncQuality();
    const n = model.blast(point, radius, power);
    ctx.vegetation?.blast?.(point, radius, power);
    blastMs = now() - start;
    return n;
  }
  function update(dt, camera = ctx.camera, frameDt = dt) {
    const start = now();
    if (!done) finalize();
    syncQuality();
    if (camera?.position) cullDetails(camera);
    contacts?.update(camera);
    trimShadows?.update(camera);
    pressure?.update(frameDt, camera?.position, model, collision.moving);
    if (!skin.bound) {
      if (dt > 0) debris.update(Math.min(dt, 0.1));
      rubble.update(dt, camera);
    }
    ms = now() - start;
  }
  function reset() {
    pressure?.reset();
    collision.reset();
    skin.reset();
    model.reset();
    debris.reset();
    rubble.reset();
  }
  function stats() {
    syncQuality();
    return {
      pieces: model.count,
      broken: model.broken,
      entities: model.entities,
      revision: model.revision,
      awake: debris.awake,
      mode: skin.bound ? 'native' : 'cpu',
      moving: collision.moving,
      fragments: collision.fragments,
      nativeRevision: skin.revision,
      batches: batches.length,
      instances,
      ms,
      blastMs,
      debrisLimit: debris.limit,
      rubble: rubble.visible,
      rubbleLimit: rubble.limit,
    };
  }
  function dispose() {
    bindNative(null);
    unsubscribe();
    walls?.dispose();
    contacts?.dispose();
    trimShadows?.dispose();
    pending.length = 0;
    parents.clear();
    lamps.clear();
    for (const p of model.parts.values()) {
      p.draw = null;
      if (p.debrisDraw) p.debrisDraw = null;
      p.lit = null;
      p.hide = null;
    }
    rubble.reset();
    debris.reset();
    for (const { mesh, geometry } of batches) {
      scene.remove(mesh);
      mesh.dispose();
      for (const g of new Set(geometry)) g.dispose();
    }
    batches.length = lod.length = round.length = 0;
    callbacks.clear();
    homeListeners.clear();
    if (ctx.world.onDig === onDig) ctx.world.onDig = priorDig;
    debris.dispose();
    rubble.dispose();
    box.dispose();
    material.dispose();
  }
  // Inherit live model accessors, in particular broken and revision.
  return {
    __proto__: model,
    finalize,
    bindNative,
    syncNative,
    get nativeRevision() { return skin.revision; },
    // Fixed art (paint, shafts of light, fountain spray) depends on an
    // intact part being at its authored position. Leaving that position
    // does not count as a break or a replicated damage notification.
    atHome(id) {
      const p = model.parts.get(id);
      return !!p && !p.broken && !p.detached;
    },
    onHomeChange(listener) {
      homeListeners.add(listener);
      return () => homeListeners.delete(listener);
    },
    flying: debris,
    clearFlying() { debris.reset(); },
    regrade: syncQuality,
    blast,
    heave(x, z, r, options) {
      if (skin.bound) return;
      syncQuality();
      debris.heave(x, z, r, options);
    },
    update,
    reset,
    stats,
    dispose,
    applyBreaks(ids) {
      finalize();
      return model.applyBreaks(ids);
    },
    applySnapshot(state) {
      finalize();
      return model.applySnapshot(state);
    },
    get moving() { return skin.bound ? collision.moving : debris.awake; },
    get awake() {
      return debris.awake;
    },
    get asleep() {
      return !debris.awake;
    },
  };
}
