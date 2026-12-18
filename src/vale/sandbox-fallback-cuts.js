// A Shrine slash is a finite stroke. Cleave and Dismantle cut a finite
// circular sector, sometimes starting several metres in front of the caster.
// Test the actual convex shell so a long wall with its centre outside the
// stroke can break without catching the next room, or an empty gable corner.
import { hullRay } from './destruction-hull.js';

const { abs, min, max } = Math;
const unitTrunk = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];

export function trunk(t, collider) {
  const h = collider?.h ?? t.h * 0.78;
  const r = collider?.r ?? t.trunk ?? min(0.48, t.h * 0.036);
  const ax = unitTrunk.slice();
  ax[3] = ax[11] = r;
  ax[7] = h * 0.5;
  return { x: t.x, y: t.y + ax[7], z: t.z, ax, w: r * 2, h, d: r * 2, mat: 'wood' };
}

export function stroke(a, b, width) {
  const v = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  return (p) => {
    const x = a.x - p.x, y = a.y - p.y, z = a.z - p.z, ax = p.ax;
    let lo = 0, hi = 1;
    for (let k = 0; k < 12; k += 4) {
      const h = ax[k + 3] + width;
      const q = x * ax[k] + y * ax[k + 1] + z * ax[k + 2];
      const d = v.x * ax[k] + v.y * ax[k + 1] + v.z * ax[k + 2];
      if (abs(d) < 1e-8) {
        if (abs(q) > h) return false;
        continue;
      }
      lo = max(lo, -q / d - h / abs(d));
      hi = min(hi, -q / d + h / abs(d));
      if (lo > hi) return false;
    }
    if (!p.planes) return true;
    if (!width) return hullRay(p.planes, x, y, z, v, lo, hi) !== Infinity;
    for (let i = 0; i < p.planes.length; i += 4) {
      const m = p.planes;
      const room = m[i + 3] + width - x * m[i] - y * m[i + 1] - z * m[i + 2];
      const d = m[i] * v.x + m[i + 1] * v.y + m[i + 2] * v.z;
      if (abs(d) < 1e-8) {
        if (room < 0) return false;
      } else if (d < 0) lo = max(lo, room / d);
      else hi = min(hi, room / d);
      if (lo > hi) return false;
    }
    return true;
  };
}

// Clip a polygon in the sheet's (e1,e2) basis against each face of the
// target. Reuse scratch between targets. The closing arc and optional inner
// radius are tested on the result, not approximated with a fan of rays.
export function sector({ eye, n, e1, e2, theta, near = 0, reach }) {
  const s = Math.sin(theta), c = Math.cos(theta);
  let a = new Float64Array(48), b = new Float64Array(48), size;
  function clip(u, v, d) {
    let i = 0;
    let x = a[size - 2], y = a[size - 1], prev = u * x + v * y - d;
    for (let j = 0; j < size; j += 2) {
      const xx = a[j], yy = a[j + 1], next = u * xx + v * yy - d;
      if ((prev > 0) !== (next > 0)) {
        const t = prev / (prev - next);
        b[i++] = x + t * (xx - x);
        b[i++] = y + t * (yy - y);
      }
      if (next <= 0) {
        b[i++] = xx;
        b[i++] = yy;
      }
      x = xx;
      y = yy;
      prev = next;
    }
    const swap = a;
    a = b;
    b = swap;
    size = i;
    return size > 0;
  }
  return (p) => {
    const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z;
    const offset = x * n.x + y * n.y + z * n.z;
    if (offset * offset > 0.25 * (p.w * p.w + p.h * p.h + p.d * p.d)) return false;
    const faces = p.planes ?? p.ax;
    const capacity = 16 + faces.length;
    if (capacity > a.length) {
      a = new Float64Array(capacity);
      b = new Float64Array(capacity);
    }
    a[0] = a[6] = -reach;
    a[2] = a[4] = a[5] = a[7] = reach;
    a[1] = a[3] = 0;
    size = 8;
    if (!clip(-s, c, 0)) return false;
    for (let i = 0; i < faces.length; i += 4) {
      const nx = faces[i], ny = faces[i + 1], nz = faces[i + 2];
      const k = x * nx + y * ny + z * nz;
      const u = nx * e1.x + ny * e1.y + nz * e1.z;
      const v = nx * e2.x + ny * e2.y + nz * e2.z;
      if (!clip(u, v, faces[i + 3] + k)) return false;
      if (!p.planes && !clip(-u, -v, faces[i + 3] - k)) return false;
    }
    let far = 0, close = Infinity;
    for (let i = 0, j = size - 2; i < size; j = i, i += 2) {
      const u = a[i], v = a[i + 1], du = a[j] - u, dv = a[j + 1] - v;
      const t = max(0, min(1, -(u * du + v * dv) / (du * du + dv * dv || 1)));
      far = max(far, u * u + v * v);
      close = min(close, (u + du * t) ** 2 + (v + dv * t) ** 2);
    }
    return close <= reach * reach && far >= near * near;
  };
}
