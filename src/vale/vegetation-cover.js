import { groveMaster } from './vegetation-models.js';

// One tiny triangle set per species, shared by every physical tree and rock.
// Build it from the detailed rest pose even on low settings and on the server.
// Screen-facing foliage and shadows have no influence on hits.
const hulls = new Map();
export function cacheCover(kind, geometry) {
  if (hulls.has(kind)) return hulls.get(kind);
  const source = geometry ?? groveMaster(kind, 0);
  const pos = source.attributes.position.array,
    detail = source.attributes.detail.array,
    index = source.index.array;
  const faces = [], lower = [], trunk = [];
  let radius = 0,
    low = Infinity,
    high = -Infinity;
  for (let i = 0; i < source.userData.solidCount; i += 3) {
    const mode = detail[index[i] * 4];
    if (mode !== 0 && mode !== 2) continue;
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const x = pos[a],
      y = pos[a + 1],
      z = pos[a + 2];
    // Store y interval, origin and two edges in the master's local frame.
    const minY = Math.min(y, pos[b + 1], pos[c + 1]),
      maxY = Math.max(y, pos[b + 1], pos[c + 1]);
    low = Math.min(low, minY);
    high = Math.max(high, maxY);
    for (const k of [a, b, c]) radius = Math.max(radius, Math.hypot(pos[k], pos[k + 2]));
    faces.push(minY, maxY, x, y, z, pos[b] - x, pos[b + 1] - y, pos[b + 2] - z, pos[c] - x, pos[c + 1] - y, pos[c + 2] - z);
    // A cut above the foot can leave either one or two timbers fixed.
    // Cache those exact closed meshes instead of tracing a phantom crown.
    const section = detail[index[i] * 4 + 2];
    if (mode === 0 && section > 0)
      for (let k = faces.length - 11; k < faces.length; k++) {
        if (section === 1) lower.push(faces[k]);
        trunk.push(faces[k]);
      }
  }
  // Preserve shared edges even for a ray exactly along a horizontal seam.
  const hull = { faces: new Float64Array(faces), radius, low, high };
  if (lower.length) hull.stumps = [null, { ...hull, faces: new Float64Array(lower) }, { ...hull, faces: new Float64Array(trunk) }];
  hulls.set(kind, hull);
  if (!geometry) source.dispose();
  return hull;
}

function distanceToHull(hull, px, py, pz, vx, vy, vz, limit) {
  // First clip to a cheap enclosing cylinder. Its short y interval excludes
  // high boughs from most ground-level traces before any triangle tests.
  const a = vx * vx + vz * vz,
    b = px * vx + pz * vz,
    c = px * px + pz * pz - hull.radius * hull.radius;
  if (c > 0 && b >= 0) return Infinity;
  let start = 0,
    end = limit;
  if (a > 1e-14) {
    const disc = b * b - a * c;
    if (disc < 0) return Infinity;
    const root = Math.sqrt(disc);
    start = Math.max(start, (-b - root) / a);
    end = Math.min(end, (-b + root) / a);
    if (end < start) return Infinity;
  }
  const y0 = py + vy * start,
    y1 = py + vy * end,
    low = Math.min(y0, y1),
    high = Math.max(y0, y1);
  if (low > hull.high || high < hull.low) return Infinity;
  const f = hull.faces;
  let best = Infinity;
  for (let j = 0; j < f.length; j += 11) {
    if (low > f[j + 1] || high < f[j]) continue;
    // Two-sided Möller–Trumbore intersection. Keep the transformed ray
    // unnormalised so its parameter remains a distance in world metres.
    const ux = f[j + 5],
      uy = f[j + 6],
      uz = f[j + 7],
      wx = f[j + 8],
      wy = f[j + 9],
      wz = f[j + 10];
    const ax = vy * wz - vz * wy,
      ay = vz * wx - vx * wz,
      az = vx * wy - vy * wx;
    const det = ux * ax + uy * ay + uz * az;
    if (Math.abs(det) < 1e-12) continue;
    const sx = px - f[j + 2],
      sy = py - f[j + 3],
      sz = pz - f[j + 4];
    const u = (sx * ax + sy * ay + sz * az) / det;
    if (u < -1e-9 || u > 1 + 1e-9) continue;
    const bx = sy * uz - sz * uy,
      by = sz * ux - sx * uz,
      bz = sx * uy - sy * ux;
    const v = (vx * bx + vy * by + vz * bz) / det;
    if (v < -1e-9 || u + v > 1 + 1e-9) continue;
    const t = (wx * bx + wy * by + wz * bz) / det;
    if (t >= 0 && t < best) best = t;
  }
  return best;
}

export function coverQuery(nearSegment) {
  return function coverRay(origin, direction, limit, hit) {
    if (hit) hit.tree = null;
    if (!(limit > 0) || !Number.isFinite(limit)) return null;
    const { x, y, z } = origin,
      { x: dx, y: dy, z: dz } = direction;
    const candidates = nearSegment(x, z, x + dx * limit, z + dz * limit, 1);
    let best = limit,
      found = false;
    for (let i = 0; i < candidates.length; i++) {
      const m = candidates[i];
      const stump = m.tree?.stump;
      if (m.tree?.down && !stump) continue;
      const full = cacheCover(m.kind);
      const hull = stump ? full.stumps[stump] : full;
      const cs = Math.cos(m.yaw),
        sn = Math.sin(m.yaw);
      const ox = x - m.x,
        oz = z - m.z,
        sx = 1 / m.r,
        sz = sx / m.width,
        sy = 1 / m.h;
      const t = distanceToHull(
        hull,
        (ox * cs - oz * sn) * sx,
        (y - m.y) * sy,
        (ox * sn + oz * cs) * sz,
        (dx * cs - dz * sn) * sx,
        dy * sy,
        (dx * sn + dz * cs) * sz,
        best,
      );
      if (t <= best) {
        best = t;
        found = true;
        // The crown is elsewhere. A spell striking the stump must not
        // ignite the fallen canopy through its old point of attachment.
        if (hit) hit.tree = stump ? null : m.tree ?? null;
      }
    }
    return found ? best : null;
  };
}
