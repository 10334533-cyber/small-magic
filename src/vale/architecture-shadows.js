// Nearby architectural trim casting into the existing directional shadow map.
// The colour batches are intentionally camera-culled, so an awning just behind
// the eye must have an independent silhouette for the sun.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  Sphere,
  Vector3,
} from 'three';
import { pose } from './destruction-model.js';
import { drum, wedge } from './buildings-kit.js';
import { bouquet, ivy } from './architecture-ivy.js';
import { qualityTier } from './destruction-batches.js';

const budget = [0, 4100, 8100]; // triangles
const reach = [null, [38, 29, 18], [52, 41, 28]]; // canvas and signs, ledges, foliage
const signs = new Set(['loaf', 'spool', 'book', 'candle', 'anchor', 'bottle', 'mug', 'apple', 'fish', 'emblem']);
const ledges = new Set(['wood', 'plank', 'moulding', 'panel', 'stone', 'slate', 'tile', 'copper']);
const { abs, min, max } = Math;

// Selection is independent of the visible draw range. Only inspect entries
// in the trim batches: the main structure already casts its full silhouette.
function kind(d, sun) {
  const { room: r, w, h, d: depth, mat } = d;
  if (mat === 'awning') return 0;
  // Parapet gardens are attached directly to the masonry, outside the
  // room kit. Leave ground sprigs and small flowers to contact shading.
  if (!r) {
    if (mat !== 'bouquet' || h < 0.6 || (d.geometry !== ivy && d.geometry !== bouquet)) return -1;
    const yaw = d.yaw || 0;
    return sun.x * Math.sin(yaw) + sun.z * Math.cos(yaw) < -0.14 ? -1 : 2;
  }
  if (max(w, h, depth) < 0.41) return -1;
  const dx = d.x - r.x,
    dz = d.z - r.z;
  const x = dx * r.c - dz * r.s,
    z = dx * r.s + dz * r.c,
    height = d.y - r.y;
  const edgeX = abs(x) - r.halfW,
    edgeZ = abs(z) - r.halfD;
  const extension = max(edgeX, edgeZ);
  if (extension < -0.04 || height < 0.38) return -1;
  // Projecting signs and their supporting arms can reach beyond an
  // otherwise shaded facade. Keep those on both sides of a lane.
  if (extension > 0.55 && height > 1.72 && height < 3.6) {
    if (signs.has(mat) || mat === 'panel') return 0;
    if (mat === 'wood' && (depth > 0.65 || (d.geometry && w > 0.5))) return 0;
  }
  // Avoid loading every small planter along the unlit side of each lot.
  const facing = edgeX > edgeZ ? Math.sign(x) * (sun.x * r.c - sun.z * r.s) : Math.sign(z) * (sun.x * r.s + sun.z * r.c);
  if (facing < -0.14) return -1;
  if (mat === 'bouquet' && extension > 0.045 && max(w, h) > 0.48) return 2;
  if (mat === 'weave' && extension > 0.21 && min(w, h, depth) > 0.29) return 2;
  if (!ledges.has(mat)) return -1;
  const span = max(w, depth),
    thickness = min(w, depth);
  if (extension > 0.24 && height > 2.05 && span > 0.72 && thickness > 0.083) return 1;
  if (span > 0.68 && thickness > 0.26 && (extension > 0.08 || thickness > 0.37)) return 1;
  if (height > r.eave - 0.72 && extension > 0.12 && span > 1.5 && thickness > 0.11) return 1;
  return -1;
}

// Keep the actual folded canvas and the sparse leaves of the low-detail
// models. Join coincident vertices and remove duplicate back faces: depth
// needs neither the paint UVs nor the extra vertices along normal seams.
function silhouette(g) {
  const p = g.attributes.position,
    n = g.index?.count ?? p.count;
  if (n > 300) return null;
  const positions = [],
    map = [],
    vertices = new Map(),
    faces = new Set(),
    indices = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const key = x + '/' + y + '/' + z;
    if (!vertices.has(key)) {
      vertices.set(key, positions.length);
      positions.push(new Vector3(x, y, z));
    }
    map[i] = vertices.get(key);
  }
  for (let i = 0; i < n; i += 3) {
    const a = map[g.index ? g.index.getX(i) : i];
    const b = map[g.index ? g.index.getX(i + 1) : i + 1];
    const c = map[g.index ? g.index.getX(i + 2) : i + 2];
    if (a === b || b === c || c === a) continue;
    const lo = min(a, b, c),
      hi = max(a, b, c);
    const key = lo + (a + b + c - lo - hi + hi * positions.length) * positions.length;
    if (faces.has(key)) continue;
    faces.add(key);
    indices.push(a, b, c);
  }
  return { positions, indices };
}

function prepare(draws, sun) {
  const cache = new Map(),
    byOwner = new Map(),
    vertices = [],
    groups = [];
  const poseMatrix = new Matrix4(),
    rot = new Quaternion(),
    point = new Vector3(),
    size = new Vector3();
  const cube = new BoxGeometry(),
    a = new Vector3(),
    b = new Vector3(),
    c = new Vector3();
  for (const { trim, list } of draws) {
    if (!trim) continue;
    for (const d of list) {
      const category = kind(d, sun);
      if (category < 0) continue;
      const art = d.visualGeometry ?? d.geometry;
      const source = art?.qualityVariants?.low ?? art?.qualityVariants?.medium ?? art ?? cube;
      if (!cache.has(source)) cache.set(source, silhouette(source));
      const shape = cache.get(source);
      if (!shape) continue;
      // Keep a whole bay in the same budget decision. It cannot lose stripes
      // at the edge of the map or retain part of a destroyed planter.
      // Give the broadest shade priority. Casting all the little flowers
      // on Medium can crowd a much nearer group out of the triangle cap.
      const tier = d.mat === 'bouquet' && (d.priority > 0 || d.h < 0.82) ? 2 : max(1, d.priority);
      let rows = byOwner.get(d.owner);
      if (!rows) byOwner.set(d.owner, (rows = []));
      const key = category + (tier - 1) * 3;
      let group = rows[key];
      if (!group) {
        group = rows[key] = {
          owner: d.owner,
          category,
          tier,
          indices: [],
          bounds: new Sphere(),
          active: false,
          chosen: false,
          next: null,
        };
        groups.push(group);
      }
      poseMatrix.compose(point.set(d.x, d.y, d.z), pose(d, rot), size.set(d.w, d.h, d.d));
      const start = vertices.length / 3;
      for (const v of shape.positions) {
        point.copy(v).applyMatrix4(poseMatrix);
        vertices.push(point.x, point.y, point.z);
        group.bounds.expandByPoint(point);
      }
      // Daylight tracks the player without rotating. Keep only the
      // light-facing skin of closed solids, but both sides of open
      // fabric and leaves. This halves the trim-box triangle cost.
      const closed = source === cube || source === drum || source === wedge;
      const { indices } = shape;
      for (let i = 0; i < indices.length; i += 3) {
        const u = start + indices[i],
          v = start + indices[i + 1],
          w = start + indices[i + 2];
        if (closed) {
          a.fromArray(vertices, 3 * u);
          b.fromArray(vertices, 3 * v).sub(a);
          c.fromArray(vertices, 3 * w).sub(a);
          if (b.cross(c).dot(sun) <= 0) continue;
        }
        group.indices.push(u, v, w);
      }
    }
  }
  cube.dispose();
  const Index = vertices.length / 3 < 65535 ? Uint16Array : Uint32Array;
  for (const group of groups) group.indices = new Index(group.indices);
  return { groups, positions: new Float32Array(vertices), index: new Index(budget[2] * 3) };
}

// Called only for the directional light's actual shadow refreshes. Coarse
// normalized distance bins let a large canopy outrank fine leaves farther
// down a street without sorting or allocating a list per frame.
function selection(groups, geometry) {
  const bins = new Array(24).fill(null),
    span = { start: 0, count: 0 };
  const index = geometry.index;
  return function select(frustum, eye, tier) {
    bins.fill(null);
    for (const row of groups) {
      row.chosen = false;
      if (row.tier > tier || row.owner.broken) continue;
      const radius = reach[tier][row.category] + row.bounds.radius;
      const d2 = row.bounds.center.distanceToSquared(eye);
      if (d2 > radius * radius || !frustum.intersectsSphere(row.bounds)) continue;
      const bin = Math.floor((23 * d2) / (radius * radius));
      row.next = bins[bin];
      bins[bin] = row;
    }
    let left = budget[tier] * 3;
    for (let i = 0; i < bins.length; i++) {
      for (let row = bins[i]; row; row = row.next) {
        if (row.indices.length > left) continue;
        row.chosen = true;
        left -= row.indices.length;
      }
    }
    // Keep the original order. Coming around a corner or changing the
    // viewing direction alone should never rewrite this index buffer.
    let dirty = false;
    for (const row of groups)
      if (row.active !== row.chosen) {
        dirty = true;
        break;
      }
    if (dirty) {
      let count = 0;
      for (const row of groups) {
        row.active = row.chosen;
        if (!row.active) continue;
        index.array.set(row.indices, count);
        count += row.indices.length;
      }
      span.count = count;
      if (count) {
        index.updateRanges[0] = span;
        index.needsUpdate = true;
      }
    }
    return span.count;
  };
}

export function createTrimShadows(ctx, model, draws) {
  const light = ctx.scene.children?.find((o) => o.isDirectionalLight && o.castShadow && o.shadow?.getFrustum);
  if (!light || !draws.length) return null;
  const sun = light.position.clone().sub(light.target.position).normalize();
  const { groups, positions, index } = prepare(draws, sun);
  if (!groups.length) return null;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(index, 1).setUsage(DynamicDrawUsage));
  geometry.setDrawRange(0, 0);
  const material = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  material.shadowSide = DoubleSide;
  const mesh = new Mesh(geometry, material);
  mesh.name = 'Bellwater — trim shadows';
  mesh.matrixAutoUpdate = false;
  mesh.raycast = () => {};
  mesh.castShadow = true;

  let eye,
    tier,
    previousTier,
    revision,
    count = 0;
  const previousEye = new Vector3(),
    previousShadow = new Matrix4();
  const select = selection(groups, geometry);
  function update(camera = ctx.camera) {
    eye = camera?.position;
    tier = qualityTier(ctx.quality);
    mesh.visible = tier > 0 && !!eye;
  }
  // Three passes the light's own frustum to intersectsFrustum before
  // binding geometry. Reject every colour camera (including auxiliary
  // cameras) and other lights. The mesh uses Three's normal depth shader
  // and only opens its range during the shadow draw itself.
  mesh.intersectsFrustum = (frustum) => {
    if (!mesh.visible || frustum !== light.shadow.getFrustum()) return false;
    if (
      previousTier !== tier ||
      revision !== model.revision ||
      !previousEye.equals(eye) ||
      !previousShadow.equals(light.shadow.matrix)
    ) {
      previousTier = tier;
      revision = model.revision;
      previousEye.copy(eye);
      previousShadow.copy(light.shadow.matrix);
      count = select(frustum, eye, tier);
    }
    return count > 0;
  };
  mesh.onBeforeShadow = () => {
    geometry.drawRange.count = count;
  };
  mesh.onAfterShadow = () => {
    geometry.drawRange.count = 0;
  };
  ctx.scene.add(mesh);
  update();
  return {
    update,
    dispose() {
      ctx.scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
