// A handful of landmarks use convex drums, gables, domes or spires. Keep
// the actual face planes in the simulation so an arrow over a pitched gable
// or a dash past a round tower does not hit the empty corner of its box.
import { Vector3 } from 'three';

const cache = new WeakMap();
const { abs, hypot, min, max } = Math;
const supported = new Set(['SphereGeometry', 'CylinderGeometry', 'ConeGeometry', 'ExtrudeGeometry']);

export function unitHull(geometry) {
  if (!geometry || !supported.has(geometry.type)) return null;
  if (cache.has(geometry)) return cache.get(geometry);
  const planes = extract(geometry);
  cache.set(geometry, planes);
  return planes;
}
function extract(geometry) {
  const attr = geometry.attributes.position,
    idx = geometry.index;
  const points = Array.from({ length: attr.count }, (_, i) => new Vector3().fromBufferAttribute(attr, i));
  const vertex = (i) => points[idx ? idx.getX(i) : i];
  const centre = new Vector3();
  for (const p of points) centre.add(p);
  centre.divideScalar(points.length);
  const edge = new Vector3(),
    normal = new Vector3(),
    planes = [];
  const n = idx?.count ?? attr.count;
  for (let i = 0; i < n; i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2);
    normal.subVectors(b, a).cross(edge.subVectors(c, a));
    if (normal.lengthSq() < 1e-16) continue;
    normal.normalize();
    if (normal.dot(centre) > normal.dot(a)) normal.negate();
    const d = normal.dot(a);
    // Concave meshes need separate convex solids. Keep their broad box until
    // the author supplies these, rather than deleting valid pieces of cover.
    if (points.some((p) => normal.dot(p) > d + 1e-5)) return null;
    let found = false;
    for (let j = 0; j < planes.length; j += 4) {
      if (
        abs(planes[j] - normal.x) + abs(planes[j + 1] - normal.y) + abs(planes[j + 2] - normal.z) + abs(planes[j + 3] - d) <
        1e-5
      ) {
        found = true;
        break;
      }
    }
    if (!found) planes.push(normal.x, normal.y, normal.z, d);
  }
  if (!planes.length) return null;
  // Close the bottom of an open hemisphere at the cap of its drum.
  if (geometry.type === 'SphereGeometry' && geometry.parameters.thetaLength < Math.PI) planes.push(0, -1, 0, 0.5);
  return planes;
}

export function worldPlanes(hull, ax, reuse) {
  if (!hull) return null;
  const out = reuse?.length === hull.length ? reuse : new Float64Array(hull.length);
  for (let i = 0; i < hull.length; i += 4) {
    // Inverse transpose of the piece's nonuniform box scale, followed by
    // its world rotation. Coordinates remain relative to the piece centre.
    const x = hull[i] / (2 * ax[3]),
      y = hull[i + 1] / (2 * ax[7]),
      z = hull[i + 2] / (2 * ax[11]);
    const inv = 1 / hypot(x, y, z);
    for (let k = 0; k < 3; k++) out[i + k] = (ax[k] * x + ax[4 + k] * y + ax[8 + k] * z) * inv;
    out[i + 3] = hull[i + 3] * inv;
  }
  return out;
}

// A slab test generalised to one-sided planes. Horizontal motion and
// vertical queries both use the same closed set of facets.
export function hullRay(a, x, y, z, v, lo, hi) {
  for (let i = 0; i < a.length; i += 4) {
    const remaining = a[i + 3] - a[i] * x - a[i + 1] * y - a[i + 2] * z;
    const speed = a[i] * v.x + a[i + 1] * v.y + a[i + 2] * v.z;
    if (abs(speed) < 1e-9) {
      if (remaining < -1e-8) return Infinity;
    } else if (speed < 0) lo = max(lo, remaining / speed);
    else hi = min(hi, remaining / speed);
    if (lo > hi + 1e-8) return Infinity;
  }
  return lo;
}
export function hullSurface(p, x, z, up) {
  const a = p.planes;
  let lo = -p.py,
    hi = p.py;
  for (let i = 0; i < a.length; i += 4) {
    const left = a[i + 3] - a[i] * x - a[i + 2] * z,
      ny = a[i + 1];
    if (abs(ny) < 1e-9) {
      if (left < -1e-8) return null;
    } else if (ny < 0) lo = max(lo, left / ny);
    else hi = min(hi, left / ny);
    if (lo > hi + 1e-8) return null;
  }
  return p.y + (up ? hi : lo);
}

export function hullContact(p, x, z, feet, head, r, out) {
  const a = p.planes;
  let best = Infinity,
    ax = 0,
    az = 0;
  for (let i = 0; i < a.length; i += 4) {
    const ny = a[i + 1],
      len = Math.sqrt(max(0, 1 - ny * ny));
    const y = ny > 0 ? feet : head;
    const depth = a[i + 3] - a[i] * x - a[i + 2] * z - ny * (y - p.y);
    if (len < 1e-7) {
      if (depth < 0) return false;
      continue;
    }
    const delta = depth / len + r;
    if (delta < 0.00001) return false;
    if (delta < best) {
      best = delta;
      ax = a[i] / len;
      az = a[i + 2] / len;
    }
  }
  const top = hullSurface(p, x, z, true);
  if (top !== null && top <= feet + 0.001) return false;
  if (out) {
    out.x += ax * (best + 0.00005);
    out.z += az * (best + 0.00005);
  }
  return true;
}

export function hullAligned(a, b, dx, dy, dz, contact) {
  for (let i = 0; i < a.length; i += 4) {
    const d = a[i] * dx + a[i + 1] * dy + a[i + 2] * dz - a[i + 3] - contact;
    if (d <= 0) continue;
    let extent = 0;
    for (let j = 0; j < 12; j += 4) extent += b[j + 3] * abs(a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2]);
    if (d > extent) return false;
  }
  return true;
}

let correction = new Float64Array(0);
export function hullSphere(a, x, y, z, r) {
  let inside = true;
  for (let i = 0; i < a.length; i += 4) {
    const d = a[i] * x + a[i + 1] * y + a[i + 2] * z - a[i + 3];
    if (d > r + 1e-8) return false;
    if (d > 0) inside = false;
  }
  if (inside) return true;
  // A sphere close to several planes can still miss their shared edge.
  // Project to the intersection using Dykstra's algorithm. Scratch storage
  // is reused and convergence on the interior of a face takes one step.
  if (correction.length < a.length) correction = new Float64Array(a.length);
  else correction.fill(0, 0, a.length);
  let u = x,
    v = y,
    w = z;
  for (let pass = 0; pass < 12; pass++) {
    let moved = 0;
    for (let i = 0; i < a.length; i += 4) {
      const d = a[i] * u + a[i + 1] * v + a[i + 2] * w - a[i + 3];
      const delta = max(-correction[i], d);
      if (abs(delta) < 1e-9) continue;
      correction[i] += delta;
      u -= delta * a[i];
      v -= delta * a[i + 1];
      w -= delta * a[i + 2];
      moved += abs(delta);
    }
    if (moved < 1e-7) break;
  }
  return (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2 <= r * r + 1e-8;
}
