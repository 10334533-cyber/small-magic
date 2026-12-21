// The visible range in each instanced draw is a dense prefix:
//      mandatory | medium extras | high extras | destroyed
// Switching tier changes a count and, for tiny curved trim, an existing
// primitive. Neither operation rebuilds a lot nor changes its physics IDs.
import { Box3, BufferGeometry, ConeGeometry, CylinderGeometry, Matrix4, Quaternion, Sphere, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { cap, drum, hoop, orb } from './buildings-kit.js';
import { pose } from './destruction-model.js';
import { desktopPerformance, performanceDetail } from './environment-quality.js';

const matrix = new Matrix4();
const collapsed = new Matrix4().makeScale(0, 0, 0);
const local = new Box3(), placed = new Box3(), block = new Box3();
const centre = new Vector3(), rotation = new Quaternion(), scale = new Vector3(), ball = new Sphere();
const unitBox = new Box3(new Vector3(-.5, -.5, -.5), new Vector3(.5, .5, .5));
const identity = new Matrix4();

// Most trim uses the unit box. Under an affine instance transform the
// exact half extents are the absolute row sums times the local half size.
function transformed(box) {
  if (!box.equals(unitBox)) return placed.copy(box).applyMatrix4(matrix);
  const m = matrix.elements;
  const x = .5 * (Math.abs(m[0]) + Math.abs(m[4]) + Math.abs(m[8]));
  const y = .5 * (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9]));
  const z = .5 * (Math.abs(m[2]) + Math.abs(m[6]) + Math.abs(m[10]));
  placed.min.set(m[12] - x, m[13] - y, m[14] - z);
  placed.max.set(m[12] + x, m[13] + y, m[14] + z);
  return placed;
}

export const qualityTier = (q) => (q === 'low' ? 0 : q === 'high' ? 2 : 1);
// Keep windows and roof trim across the river at desktop viewing sizes.
const trimDistances = [performanceDetail && !desktopPerformance ? 46 : 62, 102, 156];

// Large districts keep primary structures in a small number of draws. Fine
// detail needs smaller neighbourhoods so distant streets can shed their trim.
const chunk = 96;
export function groupDraws(descriptions, box, resolve) {
  const cells = new Map();
  for (const desc of descriptions) {
    const { id, x, z, w, h, d } = desc;
    desc.owner = resolve(id, desc);
    const source = desc.visualGeometry ?? desc.geometry ?? box;
    const trim =
      id !== desc.owner.id &&
      (desc.trim === true || desc.priority > 0 || Math.max(w, h, d) < 2 || Math.max(w * d, h * d, w * h) < 0.9);
    const size = trim && source === box ? chunk * 0.5 : chunk;
    const u = Math.round(x / size),
      v = Math.round(z / size);
    const key = [source.id, u, v, +trim].join('/');
    let batch = cells.get(key);
    if (!batch) cells.set(key, (batch = { source, trim, u, v, list: [], x0: x, x1: x, z0: z, z1: z }));
    batch.list.push(desc);
    batch.x0 = Math.min(batch.x0, x);
    batch.x1 = Math.max(batch.x1, x);
    batch.z0 = Math.min(batch.z0, z);
    batch.z1 = Math.max(batch.z1, z);
  }
  // A few barrels or curved windows on the other side of a cell boundary
  // can share their neighbour's draw, provided both fit a single small area.
  const groups = [...cells.values()];
  for (const a of groups) {
    if (a.source === box || !a.list.length || a.list.length > 16) continue;
    let best = null,
      score = 22 * 22;
    for (let u = a.u - 1; u <= a.u + 1; u++)
      for (let v = a.v - 1; v <= a.v + 1; v++) {
        const b = cells.get([a.source.id, u, v, +a.trim].join('/'));
        if (!b || a === b || b.list.length < a.list.length) continue;
        const spanX = Math.max(a.x1, b.x1) - Math.min(a.x0, b.x0);
        const spanZ = Math.max(a.z1, b.z1) - Math.min(a.z0, b.z0);
        if (spanX > 72 || spanZ > 72) continue;
        const gap = Math.max(0, a.x0 - b.x1, b.x0 - a.x1) ** 2 + Math.max(0, a.z0 - b.z1, b.z0 - a.z1) ** 2;
        if (gap < score) {
          best = b;
          score = gap;
        }
      }
    if (!best) continue;
    best.list.push(...a.list);
    best.x0 = Math.min(a.x0, best.x0);
    best.x1 = Math.max(a.x1, best.x1);
    best.z0 = Math.min(a.z0, best.z0);
    best.z1 = Math.max(a.z1, best.z1);
    a.list.length = 0;
  }
  return groups;
}

// Keep the distance and sort bounds of a large trim batch, while allowing
// the frustum to skip entire streets within it. Measure with the same float
// precision and insertion order as InstancedMesh, before making any splits.
const splitAt = 14000;
function measure(draw, variants) {
  const range = new Box3(), sphere = new Sphere();
  const full = variants[2];
  if (!full.boundingSphere) full.computeBoundingSphere();
  local.makeEmpty();
  for (const g of variants) {
    if (!g.boundingBox) g.computeBoundingBox();
    local.union(g.boundingBox);
  }
  const wider = !local.equals(full.boundingBox);
  const rows = [];
  for (const d of draw.list) {
    pose(d, rotation);
    matrix.compose(centre.set(d.x, d.y, d.z), rotation, scale.set(d.w, d.h, d.d));
    for (let i = 0; i < 16; i++) matrix.elements[i] = Math.fround(matrix.elements[i]);
    sphere.union(ball.copy(full.boundingSphere).applyMatrix4(matrix));
    if (!draw.trim) continue; // Contiguous masonry runs need only the shared sort sphere.
    range.union(transformed(full.boundingBox));
    if (wider) {
      // Each child's coarse frustum box is the full geometry plus .68 m.
      // Keep the old draw if another tier, including animation, could escape.
      block.copy(placed).expandByScalar(.5);
      if (!block.containsBox(transformed(local))) return null;
    }
    rows.push({ i: rows.length, x0: placed.min.x, x1: placed.max.x, z0: placed.min.z, z1: placed.max.z });
  }
  return { range, sphere, rows };
}

// Bucket interval starts once per axis. Use their actual extrema to prove
// each gap. A wide bin can miss a possible split but cannot invent one.
const counts = new Uint32Array(512), lows = new Float64Array(512), highs = new Float64Array(512);
function partition(rows, unit, groups, depth = 0) {
  let cost = Infinity, cut, axis;
  if (rows.length * unit > splitAt && depth < 5) {
    for (let z = 0; z < 2; z++) {
      let first = Infinity, last = -Infinity;
      for (const row of rows) {
        first = Math.min(first, z ? row.z0 : row.x0);
        last = Math.max(last, z ? row.z1 : row.x1);
      }
      if (last - first < 7) continue;
      counts.fill(0);
      const scale = (counts.length - 1) / (last - first);
      for (const row of rows) {
        const lo = z ? row.z0 : row.x0, hi = z ? row.z1 : row.x1;
        const j = Math.floor((lo - first) * scale);
        lows[j] = counts[j] ? Math.min(lows[j], lo) : lo;
        highs[j] = counts[j] ? Math.max(highs[j], hi) : hi;
        counts[j]++;
      }
      let edge = -Infinity, left = 0;
      for (let i = 0; i < counts.length; i++) {
        if (!counts[i]) continue;
        const next = lows[i], right = rows.length - left;
        // Split only across empty space, with room for the animated margins
        // on both sides. Overlapping signs and trim retain their depth order.
        if (next - edge >= .3 && Math.min(left, right) >= Math.max(2, rows.length * .06)) {
          const score = ((edge - first) * left + (last - next) * right) / (last - first);
          if (score < cost) { cost = score; cut = next; axis = z ? 'z0' : 'x0'; }
        }
        edge = Math.max(edge, highs[i]);
        left += counts[i];
      }
    }
  }
  if (!axis) return groups.push(rows);
  const before = [], after = [];
  for (const row of rows) (row[axis] < cut ? before : after).push(row);
  partition(before, unit, groups, depth + 1);
  partition(after, unit, groups, depth + 1);
}

export function planDraws(draws, geometryFor, q, compactBox = null) {
  const split = !q?.has('noDrawSplit');
  const result = [];
  for (const draw of draws) {
    const { source, trim, list } = draw;
    if (!list.length) continue;
    if (trim) list.sort((a, b) => a.priority - b.priority);
    const unit = (source.index?.count ?? source.attributes.position.count) / 3;
    const cost = list.length * unit;
    // Bellbridge's largest masonry draw spans both banks. Authored order
    // already clusters neighbouring buildings. Use contiguous runs so an
    // offscreen street can be culled even if the final street is visible.
    // Share the original sort sphere and order (coplanar paint), but each
    // run gets its own exact bounds and independent motion/rewind state.
    if (split && !trim && source === compactBox && cost > splitAt && !list.some(isCloth)) {
      const { sphere } = measure(draw, geometryFor(source, false));
      const run = 352;
      for (let i = 0; i < list.length; i += run) {
        result.push({ source, trim, sphere, list: list.slice(i, i + run) });
      }
      continue;
    }
    if (trim && split && cost > splitAt && !list.some(isCloth)) {
      const measured = measure(draw, geometryFor(source, true));
      if (!measured) {
        result.push(draw);
        continue;
      }
      const { range, sphere, rows } = measured;
      const groups = [];
      partition(rows, unit, groups);
      if (groups.length > 1) {
        range.expandByScalar(.68);
        sphere.radius += .68;
        for (const group of groups) {
          result.push({ source, trim, range, sphere, list: group.map(row => list[row.i]) });
        }
        continue;
      }
    }
    result.push(draw);
  }
  return result;
}

function isCloth(desc) {
  const mat = desc.visualMat ?? desc.mat;
  return mat === 'flag' || mat === 'sail' || mat === 'ensign';
}

// Own one set of static vertices per primitive for this world. Neighbouring
// cells share position/normal/index buffers but have private instanced data.
export function geometryLibrary() {
  const sources = new Map();
  function copy(g) {
    const result = new BufferGeometry();
    result.index = g.index;
    result.attributes = { ...g.attributes };
    result.groups = g.groups;
    result.drawRange = g.drawRange;
    return result;
  }
  return function variants(source, trim, compact = false) {
    let levels = sources.get(source);
    if (!levels) {
      const full = new BufferGeometry().copy(source);
      let low = full,
        medium = full;
      if (source.qualityVariants) {
        const art = source.qualityVariants;
        if (art.medium && art.medium !== source) medium = new BufferGeometry().copy(art.medium);
        if (!art.low || art.low === art.medium) low = medium;
        else if (art.low !== source) low = new BufferGeometry().copy(art.low);
      } else if (source === orb) {
        low = new SphereGeometry(0.5, 8, 5);
        medium = new SphereGeometry(0.5, 10, 6);
      } else if (source === drum) {
        low = new CylinderGeometry(0.5, 0.5, 1, 8);
        medium = new CylinderGeometry(0.5, 0.5, 1, 10);
      } else if (source === cap) {
        low = new ConeGeometry(0.5, 1, 8);
        medium = new ConeGeometry(0.5, 1, 10);
      } else if (source === hoop) {
        low = new TorusGeometry(0.47, 0.03, 4, 16).scale(1, 1, 1 / 0.06);
        medium = new TorusGeometry(0.47, 0.03, 4, 20).scale(1, 1, 1 / 0.06);
      }
      levels = { low, medium, full };
      sources.set(source, levels);
    }
    const full = copy(levels.full);
    const round = compact && (source === drum || source === cap || source === hoop || source === orb);
    const medium = trim && levels.medium !== levels.full ? copy(levels.medium) : full;
    const low = (!trim && !round) || levels.low === levels.full ? full : levels.low === levels.medium ? medium : copy(levels.low);
    return [low, medium, full];
  };
}

export function createBatch(mesh, geometry, trim, total) {
  // Every variant shares instance data and dynamic lamp bindings. Falling
  // a tier never requires a new material or shader.
  const [low, medium, full] = geometry;
  for (const alternate of [low, medium])
    if (alternate !== full)
      for (const [key, attr] of Object.entries(full.attributes))
        if (attr.isInstancedBufferAttribute) alternate.setAttribute(key, attr);
  return {
    mesh,
    trim,
    total,
    tier: 2,
    inRange: true,
    range: null,
    motion: null,
    reach: null,
    geometry,
    end: [0, 0, 0],
    blockBounds: null,
    blockShift: 0,
    curvedSize: null,
    curveTier: 2,
    air: null,
    slots: new Array(total),
    poses: null,
    properties: null,
    words: null,
    first: total,
    last: -1,
  };
}

export function addSlot(batch, i, tier, detail) {
  const slot = { batch, home: i, i, tier, detail };
  batch.slots[i] = slot;
  for (let t = tier; t < 3; t++) batch.end[t]++;
  return slot;
}

// A nearby district can put several streets in one draw. Bound consecutive
// groups of roughly 128 triangles, keeping the existing order and tier cuts.
// A group encloses every variant, including partial groups at a tier boundary.
function prepareBlocks(batch, curves) {
  const { mesh, total, geometry } = batch;
  if (total < 2) return;
  const { aMat, aScale, position } = mesh.geometry.attributes;
  const triangles = (mesh.geometry.index?.count ?? position.count) / 3;
  if (!batch.trim && triangles * total < 144) return;
  let margin = .02;
  for (let i = 0; i < total; i++) {
    const mat = aMat.getX(i);
    if (mat > 29.5 && mat < 31.5) return; // Wind deforms flags and sails in the vertex shader.
    if (!batch.trim && (mat === 50 || mat >= 53 && mat <= 54)) return;
    // Swallowtails flex 4 cm at the hem. Wicks lean and stretch at the tip.
    if (mat === 54 || mat === 50) margin = .09;
  }
  local.makeEmpty();
  for (const g of geometry) {
    if (!g.boundingBox) g.computeBoundingBox();
    local.union(g.boundingBox);
  }
  // Accumulate the original full-detail box here if every other tier fits
  // inside it. This avoids another instance traversal during world creation.
  const exact = local.equals(mesh.geometry.boundingBox);
  if (exact) mesh.boundingBox = new Box3();
  const shift = Math.max(0, Math.round(Math.log2(128 / Math.max(1, triangles))));
  const size = 1 << shift, bounds = new Float32Array(Math.ceil(total / size) * 6);
  if (curves && geometry[0] !== geometry[2]) batch.curvedSize = new Float32Array(bounds.length / 6);
  for (let i = 0, at = 0; i < total; i += size, at += 6) {
    block.makeEmpty();
    const stop = Math.min(i + size, total);
    for (let j = i; j < stop; j++) {
      mesh.getMatrixAt(j, matrix);
      block.union(transformed(local));
      if (batch.curvedSize) {
        const k = i >> shift;
        batch.curvedSize[k] = Math.max(batch.curvedSize[k], aScale.getX(j), aScale.getY(j), aScale.getZ(j));
      }
    }
    if (exact) mesh.boundingBox.union(block);
    block.expandByScalar(margin); // Allow for animated vertices, transforms and clip planes.
    block.min.toArray(bounds, at);
    block.max.toArray(bounds, at + 3);
  }
  batch.blockBounds = bounds;
  batch.blockShift = shift;
}

function deforming(air) {
  // Architectural pieces follow riftDelta until the solver takes over.
  return air && (air.uFold?.value.w > 0 || air.uRiftPhase?.value.z > 0);
}

// Three assembles the colour list before rendering the sun's depth map.
// Test the two frusta independently, with a temporary count for each draw.
// Never shorten an instance buffer or omit a part that left its rest block.
function cullStructure(batch, camera, shadow) {
  const { mesh, total, blockBounds, blockShift } = batch;
  if (!blockBounds) return;
  mesh.boundingBox?.expandByScalar(.02);
  let colourCount = total, depthCount = total, restore;
  const stable = () => !batch.motion && batch.end[2] === total &&
    !deforming(batch.air) && mesh.matrixWorld.equals(identity);
  mesh.intersectsFrustum = frustum => {
    if (!frustum.intersectsObject(mesh)) return false;
    let count = total;
    if (stable() && frustum.planes?.length === 6) {
      if (mesh.boundingBox && !frustum.intersectsBox(mesh.boundingBox)) return false;
      while (count) {
        const i = (count - 1) >> blockShift;
        block.min.fromArray(blockBounds, i * 6);
        block.max.fromArray(blockBounds, i * 6 + 3);
        if (frustum.intersectsBox(block)) break;
        count = i << blockShift;
      }
    }
    if (frustum === shadow?.getFrustum?.()) depthCount = count;
    else colourCount = count;
    return count > 0;
  };
  mesh.onBeforeShadow = (_renderer, _object, _camera, lightCamera) => {
    restore = mesh.count;
    if (lightCamera === shadow?.camera && mesh.frustumCulled && stable()) mesh.count = Math.min(restore, depthCount);
  };
  mesh.onBeforeRender = (_renderer, _scene, active) => {
    restore = mesh.count;
    if (active === camera && mesh.frustumCulled && stable()) mesh.count = Math.min(restore, colourCount);
  };
  mesh.onAfterShadow = mesh.onAfterRender = () => { mesh.count = restore; };
}

function column(array, count) {
  const aligned = !(array.byteOffset % 4 || (array.byteLength / count) % 4);
  const values = aligned ? new Int32Array(array.buffer, array.byteOffset, array.byteLength / 4) : array;
  return { values, stride: values.length / count };
}

// The fallback only swaps slots; destroyed rows stay beyond mesh.count.
// Keep one matrix per slot until a native solver needs writable poses.
export function separatePoses(batch) {
  if (batch.poses !== batch.mesh.instanceMatrix.array) return;
  batch.poses = batch.poses.slice();
  batch.words.unshift(column(batch.poses, batch.total));
}

export function finishBatch(batch, sortSphere, ctx, shadow, compact = false) {
  const { mesh } = batch;
  batch.poses = mesh.instanceMatrix.array;
  const { aMat, aScale, aAOLow, aAOHigh, aLantern } = mesh.geometry.attributes;
  batch.properties = [mesh.instanceMatrix, mesh.instanceColor, aMat, aScale, aAOLow, aAOHigh, aLantern];
  if (mesh.geometry.attributes.aInterior) batch.properties.push(mesh.geometry.attributes.aInterior);
  if (mesh.geometry.attributes.aFoldOwner) batch.properties.push(mesh.geometry.attributes.aFoldOwner);
  // Exchange the exact bits of mixed float, byte and short attributes.
  // Views share the original GPU upload buffers. Retain element swaps for
  // any future column whose offset or row width is not word aligned.
  batch.words = batch.properties.map(attr => column(attr.array, batch.total));
  if (!compact) separatePoses(batch);
  if (sortSphere) mesh.boundingSphere = sortSphere.clone();
  else mesh.computeBoundingSphere();
  if (compact && !batch.trim && batch.geometry[0] !== batch.geometry[2]) {
    // The four-sided cross-section of a distant ring can reach just past
    // its five-sided counterpart. Cover both before Three tests the sphere.
    const low = batch.geometry[0];
    if (!low.boundingSphere) low.computeBoundingSphere();
    for (let i = 0; i < batch.total; i++) {
      mesh.getMatrixAt(i, matrix);
      mesh.boundingSphere.union(ball.copy(low.boundingSphere).applyMatrix4(matrix));
    }
  }
  batch.air = ctx?.air?.uniforms;
  if (batch.trim) {
    prepareBlocks(batch, ctx && !ctx.q?.has('noTrimLOD'));
    if (!mesh.boundingBox) mesh.computeBoundingBox();
    // Fluttering flags and candles can move just beyond their static vertices.
    mesh.boundingBox.expandByScalar(0.68);
    if (!sortSphere) mesh.boundingSphere.radius += 0.68;
  } else if (ctx?.camera && !ctx.q?.has('noArchCull')) {
    prepareBlocks(batch, false);
    cullStructure(batch, ctx.camera, shadow);
  }
}

// Distant barrels, rings and columns use the existing lower tessellation.
// Retain the full mesh when even the edge of the cluster is nearby, when
// a spell zooms the camera, or when a member moves outside the rest bounds.
export function distantRound(batch, eye, zoom, low) {
  const { mesh } = batch;
  const far = low && eye && !batch.motion && !deforming(batch.air) &&
    mesh.boundingSphere.distanceToPoint(eye) > (batch.tier === 0 ? 80 : 92) * zoom;
  batch.tier = far ? 0 : 2;
  mesh.geometry = batch.geometry[batch.tier];
}

// A curved draw may have inherited the range of a whole shopping street.
// Keep the instances, colour, material and all authored details. Only the
// tessellation can drop, and only if every visible part is small and far.
// In a normal 1080p view the two thresholds are about 70 and 34 pixels.
function curveTier(batch, eye, frustum, zoom) {
  if (!batch.tier || !batch.curvedSize || batch.motion || batch.end[2] !== batch.total ||
      !eye || !frustum || deforming(batch.air)) return batch.tier;
  const { blockBounds, blockShift, curvedSize, mesh } = batch;
  const full = zoom * (batch.curveTier === 2 ? 1.1 : 1);
  const middle = zoom * (batch.curveTier >= 1 ? 1.1 : 1);
  let level = 0;
  for (let i = (mesh.count - 1) >> blockShift; i >= 0; i--) {
    block.min.fromArray(blockBounds, i * 6);
    block.max.fromArray(blockBounds, i * 6 + 3);
    const size = curvedSize[i], distance = block.distanceToPoint(eye);
    if (distance > Math.max(38, 27 * size) * middle || !frustum.intersectsBox(block)) continue;
    if (batch.tier === 1) return 1;
    if (distance < Math.max(17, 13 * size) * full) return 2;
    level = 1;
  }
  return level;
}

export function cullTrim(batch, tier, eye, frustum, walls, zoom = 1) {
  const { mesh, motion } = batch;
  // A split street can span both banks. Apply the desktop Performance
  // cutoff to each static section, keeping the shared range during spells.
  const perSection = desktopPerformance && tier === 0 && batch.range && !motion && !deforming(batch.air);
  const range = perSection ? mesh.boundingBox : batch.range ?? mesh.boundingBox;
  let distance = eye ? range.distanceToPoint(eye) : 0;
  if (eye && motion) distance = Math.min(distance, motion.bounds.distanceToPoint(eye));
  // Hardware on a distant window is well below a pixel. Only optional,
  // non-colliding decoration ever participates in these distance limits.
  const high = batch.tier === 2 ? 69 : 65;
  const medium = batch.tier >= 1 ? 115 : 110;
  batch.tier = Math.min(tier, distance < high ? 2 : distance < medium ? 1 : 0);
  mesh.count = batch.end[batch.tier];
  batch.inRange = distance < trimDistances[tier] &&
    (!frustum || frustum.intersectsBox(mesh.boundingBox) || !!(motion && frustum.intersectsBox(motion.bounds)));
  // Shorten only the submitted suffix. Destruction swaps slots, so fall back
  // to the full live prefix until changeSlot restores the original order.
  const { blockBounds, blockShift } = batch;
  if (batch.inRange && frustum && blockBounds && batch.end[2] === batch.total && !mesh.castShadow) {
    suffix: while (mesh.count > 0) {
      const i = (mesh.count - 1) >> blockShift;
      block.min.fromArray(blockBounds, i * 6);
      block.max.fromArray(blockBounds, i * 6 + 3);
      if (frustum.intersectsBox(block) && !walls?.hidden(block)) break;
      // The authored block may be off camera while a moving part of it
      // has landed next to the player. Retain only the affected prefix.
      const moving = motion?.blocks[i];
      if (moving) for (const row of moving) {
        if (!row.bounds.isEmpty() && frustum.intersectsBox(row.bounds)) break suffix;
      }
      mesh.count = i << blockShift;
    }
  }
  mesh.visible = mesh.count > 0 && batch.inRange;
  if (mesh.visible) batch.curveTier = curveTier(batch, eye, frustum, zoom);
  mesh.geometry = batch.geometry[mesh.visible ? batch.curveTier : batch.tier];
}

// Reuse the one pending upload for a draw, including matrices changed while
// its cell was outside the camera. Three clears these ranges after upload.
export function uploadSpan(attr, first, stop) {
  const start = first * attr.itemSize;
  const end = stop * attr.itemSize;
  const pending = attr.updateRanges[0];
  if (pending) {
    const last = Math.max(end, pending.start + pending.count);
    pending.start = Math.min(start, pending.start);
    pending.count = last - pending.start;
  } else attr.addUpdateRange(start, end - start);
  attr.needsUpdate = true;
}

function swap(batch, a, b) {
  if (a === b) return;
  const { slots } = batch;
  const first = slots[a],
    second = slots[b];
  slots[a] = second;
  slots[b] = first;
  first.i = b;
  second.i = a;
  const columns = batch.words;
  for (let n = 0; n < columns.length; n++) {
    const { values, stride } = columns[n];
    const i = a * stride, j = b * stride;
    for (let k = 0; k < stride; k++) {
      const temp = values[i + k];
      values[i + k] = values[j + k];
      values[j + k] = temp;
    }
  }
}

function touch(batch, index) {
  batch.first = Math.min(batch.first, index);
  batch.last = Math.max(batch.last, index);
}

// A break takes at most one swap per tier. Moving the attributes and their
// binding together keeps the original colour and lamp attached to each part.
export function changeSlot(slot, broken) {
  const { batch, tier } = slot;
  const { end, mesh } = batch;
  if (broken) {
    for (let t = tier; t < 3; t++) {
      const tail = --end[t];
      if (slot.i !== tail) {
        touch(batch, slot.i);
        swap(batch, slot.i, tail);
      }
    }
    if (batch.poses !== mesh.instanceMatrix.array) mesh.setMatrixAt(slot.i, collapsed);
  } else {
    for (let t = 2; t >= tier; t--) {
      const tail = end[t]++;
      touch(batch, tail);
      swap(batch, slot.i, tail);
    }
    if (batch.poses !== mesh.instanceMatrix.array) mesh.setMatrixAt(slot.i, matrix.fromArray(batch.poses, slot.i * 16));
    if (end[2] === batch.total) {
      // Reset to the original submission order, including coplanar trim.
      batch.first = 0;
      batch.last = batch.total - 1;
      for (let i = 0; i < batch.total; i++) while (batch.slots[i].home !== i) swap(batch, i, batch.slots[i].home);
    }
  }
  mesh.count = end[batch.tier];
  mesh.visible = mesh.count > 0 && batch.inRange;
}

// Only upload the span overwritten in the live prefix. If a district
// remained off camera after a previous hit, preserve the pending upload
// until Three consumes it. A lamp can also affect unrelated nearby draws.
export function flushBatch(batch, lamps) {
  const stop = Math.min(batch.last + 1, batch.end[2]);
  if (stop > batch.first) {
    const glow = batch.mesh.geometry.attributes.aLantern;
    lamps.add(glow);
    for (const attr of batch.properties) {
      if (attr === glow) continue;
      uploadSpan(attr, batch.first, stop);
    }
  }
  batch.first = batch.total;
  batch.last = -1;
}
