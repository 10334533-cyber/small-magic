import * as T from 'three';
import { plantVale, makeIndex } from './vegetation-layout.js';
import { crownSpheres, groveMaster, timberTier } from './vegetation-models.js';
import { distantWoods } from '../meadow/distant-woods.js';
import { planBoughs } from './vegetation-boughs.js';
import { groveMaterials } from './vegetation-material.js';
import { cacheCover } from './vegetation-cover.js';
import { BOUNDS } from './layout.js';
import { performanceDetail } from './environment-quality.js';

const ranges = {
  // Keep the close canopy's full geometry on phones, including shadow
  // casting boughs. Switch to crown cards earlier in the distance.
  low: performanceDetail ? [14, 28, 64, 348] : [14, 36, 82, 348],
  medium: [21, 50, 107, 420],
  high: [28, 62, 136, 510],
};
const levels = { pine: 5, oak: 5, poplar: 5, apple: 5, bush: 3, rock: 2, rush: 1, sunflower: 3, fern: 1, hearth: 2, bough: 2, whorl: 1 };
const stride = 16,
  square = (x) => x * x,
  clamp = (x) => Math.max(0, Math.min(1, x));
const now = () => performance.now();

// One buffer per species and distance, never one object per tree. Cells keep
// the cost of regrouping low when looking away from the centre of the map.
function batches(ctx, models, materials) {
  const group = new T.Group(),
    lookup = {},
    buckets = [],
    chunks = new Map(),
    liveCounts = {},
    counts = {};
  group.name = 'Bellwater woodland';
  let inn;
  for (const item of models) {
    counts[item.kind] = (counts[item.kind] ?? 0) + 1;
    if (item.tree) liveCounts[item.kind] = (liveCounts[item.kind] ?? 0) + 1;
    if (item.mound) inn = item;
  }
  if (inn) counts.hearth = 1;
  const boughs = planBoughs(models);
  for (const b of boughs) counts[b.kind] = (counts[b.kind] ?? 0) + 1;
  for (const [kind, count] of Object.entries(counts)) {
    const set = (lookup[kind] = []);
    for (let tier = 0; tier < levels[kind]; tier++) {
      const geo = groveMaster(kind, tier, inn);
      if (!tier && ['oak', 'pine', 'poplar', 'apple', 'rock'].includes(kind)) cacheCover(kind, geo);
      const capacity = tier === timberTier ? (liveCounts[kind] ?? 0) : count;
      const buffer = new T.InstancedInterleavedBuffer(new Float32Array(capacity * stride), stride);
      buffer.setUsage(T.DynamicDrawUsage);
      for (const [offset, name] of [
        [0, 'iRoot'],
        [4, 'iSize'],
        [8, 'iMagic'],
        [12, 'iFall'],
      ]) {
        geo.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, offset));
      }
      const mesh = new T.Mesh(geo, materials.material);
      mesh.name = 'Vale ' + kind + ' ' + tier;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.castShadow =
        (tier <= 1 || tier === timberTier) &&
        kind !== 'rush' &&
        kind !== 'sunflower' &&
        kind !== 'fern' &&
        ((kind !== 'bush' && kind !== 'rock') || tier === 0);
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = materials.depth;
      if (mesh.castShadow && geo.userData.solidCount < geo.index.count) {
        mesh.onBeforeShadow = () => geo.setDrawRange(0, geo.userData.solidCount);
        mesh.onAfterShadow = () => geo.setDrawRange(0, Infinity);
      }
      const batch = { geo, buffer, mesh, count: 0, triangles: geo.index.count / 3, start: Infinity, end: 0 };
      buckets.push(batch);
      set.push(batch);
      group.add(mesh);
    }
  }
  for (const item of models) {
    item.set = lookup[item.kind];
    const x = Math.floor(item.x / 28),
      z = Math.floor(item.z / 28),
      key = x + z * 4096;
    let chunk = chunks.get(key);
    if (!chunk) chunks.set(key, (chunk = { items: [], low: [], small: [], bounds: new T.Sphere(new T.Vector3(), -1) }));
    if (item.kind === 'fern' || item.kind === 'rush') chunk.small.push(item);
    else if (item.kind === 'bush' || item.kind === 'sunflower' || (item.kind === 'rock' && item.r <= 0.76)) chunk.low.push(item);
    else chunk.items.push(item);
    const c = new T.Vector3(item.x, item.y + item.h * 0.5, item.z);
    chunk.bounds.union(new T.Sphere(c, Math.hypot(item.r * 1.5, item.h * 0.6) + 5));
  }
  // The trees and large rocks need to be tested at long range, small
  // plants only close to the eye. Skip the entire tail of a distant cell.
  const cells = [];
  for (const { bounds, items, low, small } of chunks.values()) {
    cells.push({
      bounds,
      items: items.concat(low, small),
      farEnd: items.length,
      midEnd: items.length + low.length,
      drawn: false,
    });
  }
  // The inn oak carries roots spread over the turf. Losing the roof swaps
  // it back to the same bare trunk. Keep the long-range oak batches shared.
  const rooted = inn ? lookup.hearth.concat(lookup.oak.slice(2)) : null;
  function syncRoof() {
    if (!inn) return false;
    const desired = inn.mound.broken || inn.tree.down ? lookup.oak : rooted;
    if (inn.set === desired) return false;
    inn.set = desired;
    return true;
  }
  ctx.scene.add(group);
  return {
    buckets,
    boughs,
    lookup,
    syncRoof,
    chunks: cells,
    dispose() {
      ctx.scene.remove(group);
      for (const b of buckets) b.geo.dispose();
      materials.dispose();
    },
  };
}

function paintState(m, a, i) {
  const tree = m.tree;
  a[i + 8] = m.topple ? Math.min(1, 0.19 + m.topple * 0.73) : (tree?.burnt ?? 0);
  a[i + 9] = tree?.frost ?? 0;
  a[i + 10] = tree?.burning ?? 0;
  a[i + 11] = tree?.shake ?? 0;
  const t = m.topple;
  // Before any fall the same two channels carry the coastal wind lean.
  a[i + 12] = t ? m.dirX : (m.lean?.[0] ?? 0);
  a[i + 13] = t ? m.dirZ : (m.lean?.[1] ?? 0);
  // Positive angle and scale are reserved for a fallback disappearance.
  // Native motion uses -part. Rift gets -id, shared with all boughs.
  a[i + 14] = m.part ? -m.part : Math.min(1.51, t * t * 1.89);
  a[i + 15] = !t && tree ? -tree.id : 1 - clamp((t - 0.96) * 2);
}
function crownTone(m) {
  // Fraction is always the original leaf colour. Negative numbers mark
  // broad crowns. Profiles 0–2 are ordinary plants and flowers. Pine
  // crowns use profile 3 for a compact skirt, 4 and above for old growth.
  if (m.tree && (m.kind === 'oak' || m.kind === 'apple')) return m.tone - 1;
  if (m.tree && m.kind === 'pine') {
    // The pine east of the Hushwood chime maker faces its lowest sprays
    // into the cabin. Match the planted root, independent of tree IDs.
    if (Math.abs(m.x - 1.097) < 0.005 && Math.abs(m.z + 199.606) < 0.005) return m.tone + 3;
    // Hushwood has old, spreading trees along the stream. Taper them back
    // into the normal stands on the open slopes without another batch.
    const wood = clamp(1.37 - square((m.x + 21) / 62) - square((m.z + 180) / 58));
    const growth = Math.round(wood * (3 + 4 * m.seed));
    if (growth) return m.tone + 3 + growth;
  }
  return m.tone;
}
function place(m, tier) {
  const b = (m.batch = m.set[tier]);
  const a = b.buffer.array,
    i = (m.slot = b.count++ * stride);
  m.tier = tier;
  a[i] = m.x;
  a[i + 1] = m.y;
  a[i + 2] = m.z;
  a[i + 3] = m.yaw;
  let r = m.r,
    h = m.h;
  if (tier === 3 && !m.tree) {
    // Scenery only, well over the boundary. Vary the height of adjacent
    // spires and let their crowns meet on the ridge. The outer corners
    // of the billboards still fit inside the original cell bounds.
    const outside = Math.max(BOUNDS.x0 - m.x, m.x - BOUNDS.x1, BOUNDS.z0 - m.z, m.z - BOUNDS.z1);
    const ridge = clamp((outside - 15) / 22);
    r *= 1 + ridge * (0.16 + 0.16 * m.seed);
    h *= 1 + ridge * (0.23 * m.seed - 0.13);
  }
  a[i + 4] = r;
  a[i + 5] = h;
  a[i + 6] = r * m.width;
  a[i + 7] = crownTone(m);
  paintState(m, a, i);
}

function placeBough(bough, limbs, pos, near, mid, far) {
  const { owner: m, reach, height, width, yaw } = bough;
  bough.batch = null;
  if (!m.batch || (m.part && m.tree.gone)) return;
  const root = m.part ? m.tree : m;
  const d = Math.hypot(pos.x - root.x, pos.z - root.z, pos.y - root.y - m.h * 0.53);
  if (d >= far) return;
  // Fade the spread back into the main silhouette over the final band.
  const r = reach * (1 - 0.58 * clamp((d - mid) / (far - mid)));
  const b = (bough.batch = limbs[d < near || limbs.length === 1 ? 0 : 1]);
  const a = b.buffer.array;
  const i = (bough.slot = b.count++ * stride);
  a[i] = m.x;
  a[i + 1] = m.y;
  a[i + 2] = m.z;
  a[i + 3] = yaw;
  a[i + 4] = r;
  a[i + 5] = height;
  a[i + 6] = r * width;
  a[i + 7] = m.tone;
  paintState(m, a, i);
}

function groveRenderer(ctx, models, moved) {
  const { buckets, chunks, syncRoof, dispose, boughs, lookup } = batches(ctx, models, groveMaterials(ctx.air));
  const attached = new Map();
  for (const b of boughs) {
    if (!attached.has(b.owner)) attached.set(b.owner, []);
    attached.get(b.owner).push(b);
  }
  const cameraPos = new T.Vector3(),
    cameraQ = new T.Quaternion();
  const planes = new T.Frustum(),
    vp = new T.Matrix4(),
    padded = new T.Sphere();
  let rendered = 0,
    draws = 0,
    triangles = 0,
    lastMask = '',
    lastQuality = '', lastTrim = false;
  let dirty = true;
  function repaint(m, { batch: b, slot }) {
    paintState(m, b.buffer.array, slot);
    b.start = Math.min(b.start, slot + 8);
    b.end = Math.max(b.end, slot + stride);
  }
  function change(m) {
    if (!m.batch || dirty) return;
    repaint(m, m);
    const limbs = attached.get(m);
    if (limbs) for (const b of limbs) if (b.batch) repaint(m, b);
  }
  const rebuild = () => {
    dirty = true;
  };
  function movingTier(m, pos, near, mid, time) {
    const t = m.tree;
    if (t.gone) {
      // After the split the tree coordinates no longer track its bodies.
      // Check both actual log centres. Keep fresh cuts round and grounded
      // nearby, then fold them back into the existing cheap distant batch.
      if (ctx.quality === 'low' || time >= m.logUntil) return 2;
      const { data, W } = ctx.air.parts;
      const reach = square(near + (m.tier === timberTier ? 8 : 4));
      const start = (W + m.part) * 4;
      for (let i = start; i < start + 8; i += 4) {
        if (data[i + 3] && square(pos.x - data[i]) + square(pos.y - data[i + 1]) + square(pos.z - data[i + 2]) < reach)
          return timberTier;
      }
      return 2;
    }
    const d = square(pos.x - t.x) + square(pos.z - t.z) + square(pos.y - t.y - t.h * 0.5);
    return d < square(near + (m.tier === 0 ? 5 : 2)) ? 0
      : d < square(mid + (m.tier === 1 ? 7 : 3)) ? 1 : 2;
  }

  // The cell pass keeps nearby casters in the shadow map, including trees
  // behind the camera. Small plants without a shadow can use a tighter
  // test. Include wind, 1.2m of movement and the angle between rebuilds.
  function plantVisible(m, d) {
    padded.center.set(m.x, m.y + m.h * 0.46, m.z);
    padded.radius = m.r * 1.8 + m.h + 2 + Math.sqrt(d) * 0.042;
    return planes.intersectsSphere(padded);
  }

  function render(camera, time) {
    if (!camera?.position) return;
    const pos = camera.position,
      quality = ctx.quality ?? 'medium';
    const mask = camera.projectionMatrix.elements[0];
    const [near, mid, far, end] = ranges[quality] ?? ranges.medium;
    const handheld = performanceDetail && quality === 'low';
    const trim = handheld && !ctx.air.uniforms.uFold?.value.w && !ctx.air.uniforms.uRiftPhase?.value.z;
    const undergrowth = handheld ? 10 : near;
    if (syncRoof()) dirty = true;
    // A tree can come right up to a stationary caster during Gather.
    if (!dirty) for (const m of moved) {
      if (m.tier !== movingTier(m, pos, near, mid, time)) {
        dirty = true;
        break;
      }
    }
    if (
      dirty ||
      lastQuality !== quality ||
      lastTrim !== trim ||
      cameraPos.distanceToSquared(pos) > 1.44 ||
      1 - Math.abs(cameraQ.dot(camera.quaternion)) > 0.00018 ||
      lastMask !== mask
    ) {
      dirty = false;
      lastMask = mask;
      lastQuality = quality;
      lastTrim = trim;
      cameraPos.copy(pos);
      cameraQ.copy(camera.quaternion);
      rendered = draws = triangles = 0;
      for (const b of buckets) b.count = 0;
      camera.updateMatrixWorld();
      planes.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const c of chunks) {
        const d = pos.distanceToSquared(c.bounds.center),
          radius = c.bounds.radius;
        // Cover the maximum pan between successive regroupings too. Without
        // this allowance a small tree at the edge of a distant slope can pop.
        padded.copy(c.bounds);
        padded.radius += Math.sqrt(d) * 0.042;
        if (d > square(radius + end) || (d > square(radius + 45) && !planes.intersectsSphere(padded))) {
          if (c.drawn) for (let i = 0; i < c.farEnd; i++) c.items[i].batch = null;
          c.drawn = false;
          continue;
        }
        c.drawn = true;
        const until = d > square(radius + 136) ? c.farEnd : d > square(radius + 68) ? c.midEnd : c.items.length;
        for (let i = 0; i < until; i++) {
          const m = c.items[i];
          m.batch = null;
          if (m.hide || m.topple >= 1.46 || (m.tree && m.part)) continue;
          const d = square(pos.x - m.x) + square(pos.z - m.z) + square(pos.y - m.y - m.h * 0.46);
          const was = m.tier;
          // A small band on either side of a transition avoids LOD flutter.
          if (m.tree) {
            if (d > square(end + 14)) continue;
            const tier =
              d < square(near + (was === 0 ? 3 : 0))
                ? 0
                : d < square(mid + (was === 1 ? 5 : 0))
                  ? 1
                  : d < square(far + (was === 2 ? 9 : 0))
                    ? 2
                    : 3;
            place(m, tier);
          } else if (m.kind === 'rock') {
            if (d > square(m.r > 0.76 ? end : far * 0.8)) continue;
            if (m.shoreline && d > square(m.r * far * 1.28)) continue;
            place(m, d < square(m.shoreline ? undergrowth * 0.49 : m.r > 0.76 ? 86 : undergrowth * 1.5) ? 0 : 1);
          } else if (m.kind === 'sunflower') {
            // Keep soft cover at a common distance on every quality mode.
            if (d > square(136) || (trim && !plantVisible(m, d))) continue;
            place(m, d < square(undergrowth) ? 0 : d < square(mid) ? 1 : 2);
          } else if (m.kind === 'bush') {
            if (d > square(128)) continue;
            const tier = d < square(undergrowth * 0.63) ? 0 : d < square(mid * 0.78) ? 1 : 2;
            if (trim && tier && !plantVisible(m, d)) continue;
            place(m, tier);
          } else if (m.kind === 'rush') {
            if (d < square(68) && (!trim || plantVisible(m, d))) place(m, 0);
          } else if (m.kind === 'fern') {
            if (d < square(mid) && (!trim || plantVisible(m, d))) place(m, 0);
          } else if (d < square(end)) place(m, 3);
        }
      }
      // Pose-table trees can leave their original cell at any speed. Emit
      // them once outside the static broad phase. Even the cheap distant
      // master for a moving tree has two complete independent timbers.
      for (const m of moved) place(m, movingTier(m, pos, near, mid, time));
      for (const b of boughs) placeBough(b, lookup[b.kind], pos, near, mid, far);
      for (const b of buckets) {
        b.geo.instanceCount = b.count;
        b.mesh.visible = b.count > 0;
        b.start = 0;
        b.end = b.count * stride;
        if (b.count) {
          rendered += b.count;
          draws++;
          triangles += b.count * b.triangles;
        }
      }
    }
    for (const b of buckets) {
      if (b.start < b.end) {
        b.buffer.clearUpdateRanges();
        b.buffer.addUpdateRange(b.start, b.end - b.start);
        b.buffer.needsUpdate = true;
      }
      b.start = Infinity;
      b.end = 0;
    }
  }
  return { change, render, rebuild, dispose, stats: () => ({ rendered, draws, triangles }) };
}

export function createVegetation(ctx) {
  const start = now();
  const { world } = ctx;
  const hooks = ['treeChanged', 'nearColliders', 'nearCollidersOnSegment', 'nearTrees', 'nearTreesOnSegment', 'coverRay'];
  const saved = hooks.map((name) => world[name]);
  const previousTreeCount = world.trees.length,
    previousPartCount = world.parts?.length ?? 0,
    previousColliderCount = world.colliders.length;
  const { models, plants, trees, skyline, canopy, blocked } = plantVale(ctx);
  const endTreeCount = world.trees.length,
    endColliderCount = world.colliders.length;
  const roots = makeIndex();
  for (const m of models) if (!m.anchor) roots.add(m);
  const moved = new Set();
  const view = ctx.headless ? null : groveRenderer(ctx, models, moved);
  const byID = new Map(trees.map((m) => [m.tree.id, m]));
  const broken = new Set(),
    falling = new Set(),
    shifted = new Set();
  const flights = [];
  let native = null,
    ownedParts = null,
    sky = null,
    skyDirty = false,
    skylineRevision = 0,
    version = -1,
    time = 0,
    revision = 0,
    ms = 0;
  const original = world.treeChanged;
  world.treeChanged = (t) => {
    const m = byID.get(t.id);
    if (!m) {
      original?.call(world, t);
      return;
    }
    if (!native && t.down) t.burning = 0;
    // Doom changes every shake at once. Pure colour and shake changes
    // don't invalidate poses or revisit the spatial grid.
    if (native && ((t.down || t.gone) !== !!m.part || t.x !== m.indexX || t.z !== m.indexZ)) version = -1;
    view?.change(m);
  };
  const provided = hooks.map((name) => world[name]);
  let disposed = false;
  function reindex(m) {
    const t = m.tree;
    if (t.x === m.indexX && t.z === m.indexZ) return;
    canopy.move(t, m.indexX, m.indexZ);
    m.indexX = t.x;
    m.indexZ = t.z;
  }
  function bindNative(table) {
    resetSky();
    native = table;
    ownedParts = world.parts;
    version = -1;
  }
  function setStump(m, count) {
    const t = m.tree;
    if (t.stump === count) return;
    t.stump = count;
    // Walkers normally skip a fallen tree. While the foot is still fixed
    // it is one stationary obstacle, independent of the travelling crown.
    if (m.collider) {
      m.collider.tree = count ? null : t;
      m.collider.h = count ? world.parts[t.parts[count - 1]].b[1] - m.y : m.trunkHeight;
    }
    revision++;
  }
  function useFallback() {
    if (!native && !trees[0]?.tree.parts.length) return;
    resetSky();
    native = null;
    for (const m of trees) {
      const t = m.tree;
      setStump(m, 0);
      t.parts.length = 0;
      t.x = m.x;
      t.y = m.y;
      t.z = m.z;
      t.clumps = m.standingClumps = crownSpheres(m);
      t.down = t.gone = false;
      m.part = 0;
      m.logUntil = 0;
      reindex(m);
    }
    if (world.parts) world.parts.length = 1;
    moved.clear();
    broken.clear();
    revision++;
    view?.rebuild();
  }
  function syncNative() {
    if (!native || version === native.tex.version) return;
    version = native.tex.version;
    const { data, W } = native;
    for (const m of trees) {
      const t = m.tree, id = t.parts[0];
      const i = (W + id) * 4;
      const gone = t.down || t.gone;
      // A partial Cleave may leave the foot stationary. Check the crown
      // and upper timber, too, without forcing standing trees into motion.
      const active = gone || data[i + 3] || data[i + 7] || data[i + 11] || data[id * 4 + 3];
      if (!active && !m.part) continue;
      if (!t.gone) m.logUntil = 0;
      else if (!m.logUntil) m.logUntil = time + 8;
      reindex(m);
      const cut = t.down && !t.gone && !data[i + 3] && data[i + 11];
      setStump(m, cut ? (data[i + 7] ? 1 : 2) : 0);
      if (!!active !== !!m.part) {
        m.part = active ? id : 0;
        if (active) moved.add(m);
        else moved.delete(m);
        view?.rebuild();
      }
      if (gone !== broken.has(t.id)) {
        if (gone) broken.add(t.id);
        else broken.delete(t.id);
        revision++;
      }
    }
  }
  // Only airborne trees need a slot. Reuse the tail of the palette in
  // contiguous groups, releasing each as soon as its native flight ends.
  // The two thousand static skyline trees have no permanent upload cost.
  function sweep(p, r, dir, fx) {
    const table = ctx.air?.parts;
    if (!table || r <= 0) return;
    if (p.x - r > BOUNDS.x0 && p.z - r > BOUNDS.z0 && p.x + r < BOUNDS.x1 && p.z + r < BOUNDS.z1) return;
    if (!sky) {
      sky = makeIndex();
      for (const m of skyline) sky.add(m);
    }
    const hit = sky.near(p.x, p.z, r).filter((m) => !m.part && !m.hide &&
      square(m.x - p.x) + square(m.z - p.z) + square(m.y + m.h * 0.43 - p.y) <= square(r));
    if (!hit.length) return;
    skyDirty = true;
    let first = native ? world.parts.length : 512;
    for (let i = 0; hit.length && first < table.W; i++) {
      const end = flights[i]?.first ?? table.W;
      if (first === end) {
        first += flights[i].items.length;
        continue;
      }
      const items = hit.splice(0, end - first);
      const flight = distantWoods(table, first);
      for (const m of items) {
        // Both skyline stem and painted crown use the bough slot.
        m.part = flight.add(m.x, m.y, m.z, m.h) - 2;
        view?.change(m);
      }
      flight.sweep(p, r, dir, fx);
      flights.splice(i, 0, { first, flight, items, age: 0 });
      first += items.length;
    }
    // A single extremely large sweep may exhaust the animation budget.
    // Remove all affected trees even then, without aliasing a live pose.
    if (hit.length) {
      for (const m of hit) m.hide = true;
      view?.rebuild();
    }
  }
  function updateSky(dt) {
    for (let i = flights.length - 1; i >= 0; i--) {
      const group = flights[i];
      group.flight.update(dt);
      group.age += dt;
      if (group.age <= 1.6) continue;
      group.flight.reset();
      for (const m of group.items) {
        m.hide = true;
        m.part = 0;
      }
      flights.splice(i, 1);
      view?.rebuild();
    }
    // Refresh the ground once after the entire continuous sweep settles.
    if (!flights.length && skyDirty) {
      skyDirty = false;
      skylineRevision++;
    }
  }
  function resetSky() {
    if (!sky) return;
    for (const group of flights) group.flight.reset();
    flights.length = 0;
    for (const m of skyline) {
      m.part = 0;
      m.hide = false;
    }
    if (skylineRevision) skylineRevision++;
    skyDirty = false;
    sky = null;
    view?.rebuild();
  }
  function fell(m, origin, animate = true) {
    if (!m || m.tree.down) return 0;
    const t = m.tree;
    t.down = t.gone = true;
    t.clumps = [];
    t.frost = t.burning = t.shake = t.warm = 0;
    t.burnt = 1;
    const a = origin ? Math.atan2(t.z - origin.z, t.x - origin.x) : m.yaw;
    m.dirX = Math.cos(a);
    m.dirZ = Math.sin(a);
    m.topple = animate && view ? 0.001 : 1.5;
    if (m.topple < 1.46) falling.add(m);
    broken.add(t.id);
    revision++;
    view?.rebuild();
    return 1;
  }
  function revive(m) {
    const t = m.tree;
    t.down = t.gone = false;
    t.clumps = m.standingClumps;
    t.burning = t.burnt = t.frost = t.shake = t.warm = 0;
    m.topple = 0;
    if (broken.delete(t.id)) revision++;
    falling.delete(m);
    view?.rebuild();
  }
  function applyBreaks(ids, origin = null) {
    if (native) return 0;
    let n = 0;
    for (const id of ids) n += fell(byID.get(id), origin);
    return n;
  }
  function restoreDestroyed(ids) {
    if (native) return;
    const keep = new Set(ids);
    for (const id of broken) if (!keep.has(id)) revive(byID.get(id));
    for (const id of keep) fell(byID.get(id), null, false);
  }
  function blast(p, radius, power = 1) {
    if (native || !(radius > 0 && power > 0)) return 0;
    const reach = radius * Math.min(0.98, 0.46 + power * 0.19);
    let count = 0;
    for (const t of world.nearTrees(p.x, p.z, radius + 1)) {
      if (t.down) continue;
      const m = byID.get(t.id);
      if (!m) continue;
      const height = Math.max(0, Math.abs((p.y ?? t.y) - t.y - t.h * 0.35) - t.h * 0.35);
      const d = square(t.x - p.x) + square(t.z - p.z) + square(height);
      if (d <= square(reach + m.trunk) && power * radius > 1.4 + m.trunk * 2) count += fell(m, p);
      else if (d < square(radius + t.r)) {
        t.shake = 1;
        world.treeChanged(t);
      }
    }
    return count;
  }
  // Vermilion digs after impact, Explosion before. Settle the ground when
  // the terrain actually changes so replicas see the same heights either way.
  function syncGround(digs) {
    for (const [x, z, r, , , , spread] of digs) groundChanged(x, z, r, spread);
  }
  function groundChanged(x, z, r, spread = 2.4, rewind = false) {
    for (const m of roots.near(x, z, r * spread + 1)) {
      const y = world.ground(m.x, m.z);
      if (native && m.tree) {
        // Rest coordinates in the part table must never be teleported.
        // A root which loses its soil is instead felled by native ruin.
        if (!rewind && !m.tree.down && !m.tree.gone && y < m.homeY - 0.32) {
          const dx = m.x - x, dz = m.z - z;
          if (dx || dz) ctx.ruin?.treeFall?.(m.tree, dx, dz);
          else ctx.ruin?.treeFall?.(m.tree, Math.cos(m.yaw), Math.sin(m.yaw));
        }
        continue;
      }
      const hide = !m.tree && m.kind !== 'rock' && y < m.homeY - 0.12;
      if (hide === m.hide && y === m.y) continue;
      shifted.add(m);
      m.hide = hide;
      if (m.tree) {
        m.homeClumpY ??= m.standingClumps.map((c) => c[1]);
        // Use the original pose even after overlapping craters. Applying
        // several small offsets would make replay order affect roundoff.
        for (let i = 0; i < m.standingClumps.length; i++) m.standingClumps[i][1] = m.homeClumpY[i] + (y - m.homeY);
        m.tree.y = y;
      }
      m.y = y;
      view?.rebuild();
    }
  }
  function reset() {
    for (const m of shifted) {
      m.hide = false;
      if (m.tree) {
        for (let i = 0; i < m.standingClumps.length; i++) m.standingClumps[i][1] = m.homeClumpY[i];
        m.tree.y = m.homeY;
      }
      m.y = m.homeY;
    }
    shifted.clear();
    resetSky();
    // The native reset immediately following woods.reset restores all
    // poses and living crown samples via ruin.memory.setTree.
    if (native) version = -1;
    else for (const m of trees) revive(m);
    view?.rebuild();
  }
  function update(dt, camera = ctx.camera) {
    const begin = now();
    time += Math.max(0, dt);
    syncNative();
    updateSky(dt);
    for (const m of falling) {
      m.topple += Math.max(0, dt);
      if (m.topple >= 1.46) {
        falling.delete(m);
        view?.rebuild();
      } else view?.change(m);
    }
    view?.render(camera, time);
    ms = now() - begin;
  }
  if (ctx.camera) update(0);
  const initMs = now() - start;
  return {
    update,
    reset,
    treeModels: trees,
    bindNative,
    useFallback,
    sweep,
    blocked,
    blast,
    // Water uses exposed rock silhouettes to place local foam at the edge.
    stones: models.filter((m) => m.kind === 'rock'),
    // Terrain bakes distant shade at startup and after a sweep settles.
    skyline,
    get skylineRevision() {
      return skylineRevision;
    },
    groundChanged,
    syncGround,
    restoreDestroyed,
    applyBreaks,
    ids: () => Array.from(byID.keys()),
    destroyedIds: () => Array.from(broken),
    get revision() {
      return revision;
    },
    stats() {
      return {
        trees: trees.length,
        plants: plants.length,
        skyline: skyline.length,
        models: models.length,
        posed: moved.size,
        poseColumns: native?.W ?? 0,
        broken: broken.size,
        revision,
        initMs,
        ms,
        ...view?.stats(),
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (let i = 0; i < hooks.length; i++) {
        const name = hooks[i];
        if (world[name] !== provided[i]) continue;
        if (saved[i] === undefined) delete world[name];
        else world[name] = saved[i];
      }
      if (world.trees.length === endTreeCount) world.trees.length = previousTreeCount;
      if (ownedParts && world.parts === ownedParts) ownedParts.length = previousPartCount;
      if (world.colliders.length === endColliderCount) world.colliders.length = previousColliderCount;
      view?.dispose();
    },
  };
}
