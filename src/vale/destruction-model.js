// Bellwater's collision and support graph. No graphics, physics device, random numbers
// or render quality inputs. A peer can reconstruct this model from manifest() and replay
// a snapshot plus ordered breaks. Debris is local decoration, never a blocker.
import { Euler, Quaternion, Matrix4 } from 'three';
import { unitHull, worldPlanes, hullRay, hullSurface, hullContact, hullAligned, hullSphere } from './destruction-hull.js';

const STEP = 0.46,
  HEAD = 1.75,
  R = 0.32;
const CELL = 5,
  GRID = 4096,
  PAD = 0.52,
  CONTACT = 0.24;
const cell = (x) => Math.floor(x / CELL);
const stamp = (x, z) => x + z * GRID;
const { abs, max, min, hypot } = Math;
const euler = new Euler(),
  q = new Quaternion(),
  m = new Matrix4();
const resistance = {
  stone: 1.42,
  cobble: 1.42,
  brick: 1.21,
  plaster: 0.96,
  wood: 0.83,
  plank: 0.82,
  tile: 0.86,
  slate: 1.04,
  grass: 0.74,
  metal: 1.5,
  cloth: 0.47,
  thatch: 0.63,
  glass: 0.35,
  glow: 0.35,
};
export function pose(desc, out = new Quaternion()) {
  const quat = desc.quaternion;
  if (quat) {
    if (quat.length === 4) out.fromArray(quat);
    else out.set(quat.x, quat.y, quat.z, quat.w);
    return out.normalize();
  }
  return out.setFromEuler(euler.set(desc.pitch || 0, desc.yaw || 0, desc.roll || 0, 'YXZ'));
}
// Reuse the local hull and working arrays as the native body tilts. The
// simulation always supplies an absolute pose, including during rewind.
function orient(p, rotation, hull) {
  const v = m.makeRotationFromQuaternion(rotation).elements;
  const a = p.ax;
  for (let i = 0; i < 12; i += 4) {
    a[i] = v[i];
    a[i + 1] = v[i + 1];
    a[i + 2] = v[i + 2];
  }
  p.px = abs(a[0]) * a[3] + abs(a[4]) * a[7] + abs(a[8]) * a[11];
  p.py = abs(a[1]) * a[3] + abs(a[5]) * a[7] + abs(a[9]) * a[11];
  p.pz = abs(a[2]) * a[3] + abs(a[6]) * a[7] + abs(a[10]) * a[11];
  p.top = p.y + p.py;
  p.bottom = p.y - p.py;
  p.hull = hull;
  p.planes = worldPlanes(hull, a, p.planes);
  p.flat = abs(a[5]) > 0.99999999;
  p.sideReady = false;
}
// Only an overlapping walker needs these axes. Rays, spells and height
// queries use the box basis above, even when thousands of pieces tumble.
function contactAxes(p) {
  const a = p.ax, side = p.side ??= [];
  let n = 0;
  for (let i = 0; i < 12; i += 4) {
    const x = a[i], y = a[i + 1], z = a[i + 2], len = hypot(x, z);
    if (len < 1e-6) continue;
    side[n++] = x / len;
    side[n++] = y / len;
    side[n++] = z / len;
    side[n++] = a[i + 3] / len;
    if (abs(y) > 1e-6) {
      let span = 0;
      for (let j = 0; j < 12; j += 4) span += abs(a[j] * z - a[j + 2] * x) * a[j + 3];
      side[n++] = z / len;
      side[n++] = 0;
      side[n++] = -x / len;
      side[n++] = span / len;
    }
  }
  side.length = n;
  p.sideReady = true;
  return side;
}
function shape(desc, id, group) {
  const { x, y, z, w, h, d, role = 'wall', mat = '', solid = true, fixed = false, parent = null } = desc;
  pose(desc, q);
  if (!Number.isFinite(q.lengthSq())) throw new Error('Invalid orientation for ' + id);
  const hull = desc.hull ?? unitHull(desc.geometry);
  const strength =
    desc.strength ?? (resistance[mat] ?? 1.06) * (role === 'pillar' ? 1.12 : role === 'trim' ? 0.56 : role === 'prop' ? 0.76 : 1);
  const p = {
    id,
    group,
    x,
    y,
    z,
    w,
    h,
    d,
    role,
    mat,
    solid: !!solid,
    fixed: !!fixed,
    parent: parent == null ? null : String(parent),
    anchor: desc.anchor,
    strength,
    supports: desc.supports?.length ? [...new Set(desc.supports.map(String))].sort() : null,
    quaternion: q.toArray(),
    ax: [0, 0, 0, w * 0.5, 0, 0, 0, h * 0.5, 0, 0, 0, d * 0.5],
    side: null,
    near: [],
    children: [],
    seen: 0,
    reached: 0,
    broken: false,
  };
  orient(p, q, hull);
  return p;
}
function sphereHit(p, point, r) {
  const a = p.ax,
    x = point.x - p.x,
    y = point.y - p.y,
    z = point.z - p.z;
  let d = 0;
  for (let i = 0; i < 12; i += 4) {
    const t = abs(x * a[i] + y * a[i + 1] + z * a[i + 2]) - a[i + 3];
    if (t > 0) d += t * t;
  }
  return d <= r * r && (!p.planes || hullSphere(p.planes, x, y, z, r));
}
function boxRay(p, o, d, limit) {
  const a = p.ax,
    x = o.x - p.x,
    y = o.y - p.y,
    z = o.z - p.z;
  let lo = 0,
    hi = limit;
  for (let i = 0; i < 12; i += 4) {
    const m = x * a[i] + y * a[i + 1] + z * a[i + 2],
      v = d.x * a[i] + d.y * a[i + 1] + d.z * a[i + 2],
      h = a[i + 3];
    if (abs(v) < 1e-9) {
      if (abs(m) > h) return Infinity;
      continue;
    }
    const r = h / abs(v),
      mid = -m / v;
    lo = max(lo, mid - r);
    hi = min(hi, mid + r);
    if (lo > hi) return Infinity;
  }
  return p.planes ? hullRay(p.planes, x, y, z, d, lo, hi) : lo;
}
// Vertical slice for floors and ceilings. Expand only by a small amount
// around the foot for level surfaces, keeping shallow treads traversable.
function surface(p, x, z, up) {
  const a = p.ax,
    dx = x - p.x,
    dz = z - p.z;
  if (p.planes) return hullSurface(p, dx, dz, up);
  if (p.flat) {
    const inset = up ? (p.role === 'stair' ? 0.16 : 0.075) : 0.12;
    if (abs(dx * a[0] + dz * a[2]) > a[3] + inset || abs(dx * a[8] + dz * a[10]) > a[11] + inset) return null;
    return up ? p.top : p.bottom;
  }
  let lo = -p.py,
    hi = p.py;
  for (let i = 0; i < 12; i += 4) {
    const mid = a[i] * dx + a[i + 2] * dz,
      vy = a[i + 1],
      h = a[i + 3];
    if (abs(vy) < 1e-8) {
      if (abs(mid) > h + 0.03) return null;
      continue;
    }
    const d = h / abs(vy),
      y = -mid / vy;
    lo = max(lo, y - d);
    hi = min(hi, y + d);
    if (lo > hi) return null;
  }
  return p.y + (up ? hi : lo);
}
function contact(p, x, y, z, r, out) {
  if (p.broken || !p.solid || p.bottom >= y + HEAD - 0.001 || p.top <= y + STEP + 0.001) return false;
  const dx = x - p.x,
    dz = z - p.z;
  if (abs(dx) >= p.px + r || abs(dz) >= p.pz + r) return false;
  if (p.planes) return hullContact(p, dx, dz, y + STEP, y + HEAD, r, out);
  if (p.flat) {
    // In the common case of a yaw-only wall this is a true cylinder vs.
    // rectangle contact. Rounding the end prevents catching a shoulder on
    // the empty corner of a doorway when turning through it.
    const a = p.ax,
      u = dx * a[0] + dz * a[2],
      v = dx * a[8] + dz * a[10];
    const du = abs(u) - a[3],
      dv = abs(v) - a[11];
    if (du >= r - 0.00001 || dv >= r - 0.00001) return false;
    let pu = 0,
      pv = 0;
    if (du > 0 && dv > 0) {
      const distance = Math.sqrt(du * du + dv * dv);
      if (distance >= r - 0.00001) return false;
      const push = (r + 0.00005 - distance) / distance;
      pu = du * push;
      pv = dv * push;
    } else if (du > dv) pu = r - du + 0.00005;
    else pv = r - dv + 0.00005;
    if (out) {
      pu = u < 0 ? -pu : pu;
      pv = v < 0 ? -pv : pv;
      out.x += pu * a[0] + pv * a[8];
      out.z += pu * a[2] + pv * a[10];
    }
    return true;
  }
  const side = p.sideReady ? p.side : contactAxes(p);
  let best = Infinity,
    ax = 0,
    az = 0;
  const dy = y + 0.5 * (STEP + HEAD) - p.y;
  for (let i = 0; i < side.length; i += 4) {
    const d = side[i] * dx + side[i + 1] * dy + side[i + 2] * dz;
    const push = side[i + 3] + r + abs(side[i + 1]) * 0.5 * (HEAD - STEP) - abs(d);
    if (push < 0.00001) return false;
    if (push < best) {
      best = push;
      const s = d < 0 ? -1 : 1;
      ax = s * side[i];
      az = s * side[i + 2];
    }
  }
  // Atop a sloping roof or ramp, stay on it rather than sliding off the
  // projected side bounds. Downward head clearance remains authoritative.
  const top = surface(p, x, z, true);
  if (top !== null && top <= y + STEP + 0.001) return false;
  if (out) {
    out.x += ax * (best + 0.00005);
    out.z += az * (best + 0.00005);
  }
  return true;
}
function aligned(a, b) {
  // SAT on box face normals suppresses phantom connections across slanted
  // door and window gaps. Mutually skew small corners count as bracing.
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    u = a.ax,
    v = b.ax;
  for (let i = 0; i < 12; i += 4) {
    const d = abs(dx * u[i] + dy * u[i + 1] + dz * u[i + 2]) - u[i + 3] - CONTACT;
    if (d <= 0) continue;
    let r = 0;
    for (let j = 0; j < 12; j += 4) r += v[j + 3] * abs(u[i] * v[j] + u[i + 1] * v[j + 1] + u[i + 2] * v[j + 2]);
    if (d > r) return false;
  }
  return !a.planes || hullAligned(a.planes, v, dx, dy, dz, CONTACT);
}
function weld(a, b) {
  if (abs(a.x - b.x) > a.px + b.px + CONTACT || abs(a.z - b.z) > a.pz + b.pz + CONTACT || abs(a.y - b.y) > a.py + b.py + CONTACT)
    return;
  if (aligned(a, b) && aligned(b, a)) {
    a.near.push(b);
    b.near.push(a);
  }
}
function supported(p) {
  return p.solid && p.role !== 'trim' && p.role !== 'prop' && p.role !== 'glass';
}

// A full Explosion cuts a 7.2 m radius hole. A single invulnerable floor
// would hang over that crater. Break the ground storey into substantial
// footings, each just strong enough to withstand the smaller fire spells.
// Keep the centre ID for a carpet, other trim or a bearing on the slab.
function foundation(desc, id, add) {
  const nx = Math.max(1, Math.ceil(desc.w / 3)),
    nz = Math.max(1, Math.ceil(desc.d / 3));
  const w = desc.w / nx,
    d = desc.d / nz;
  const v = m.makeRotationFromQuaternion(pose(desc, q)).elements.slice();
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const u = (i + 0.5) * w - desc.w / 2,
        b = (j + 0.5) * d - desc.d / 2;
      const centre = i === Math.floor(nx / 2) && j === Math.floor(nz / 2);
      add({
        ...desc,
        id: centre ? id : id + '/tile-' + i + '-' + j,
        group: desc.group ?? id,
        foundation: false,
        anchor: true,
        strength: desc.strength ?? 3.24,
        x: desc.x + u * v[0] + b * v[8],
        y: desc.y + u * v[1] + b * v[9],
        z: desc.z + u * v[2] + b * v[10],
        w,
        d,
      });
    }
  return id;
}

export function createStructureModel({ world } = {}, onAdd = null) {
  const parts = new Map(),
    instances = new Map(),
    cells = new Map(),
    destroyed = new Set();
  const observers = new Set(),
    observersLocal = new Set(),
    touched = new Set(),
    queue = [];
  let query = 0,
    epoch = 0,
    revision = 0,
    decoration = 0,
    sealed = false,
    names = null;
  const ground = world?.ground ? (x, z) => world.ground(x, z) : () => 0;
  // A moved object replaces its rest entry only in this query grid. Keep
  // the authored support graph, instance IDs and replay manifest unchanged.
  function index(p, visible = true) {
    const x0 = cell(p.x - p.px - PAD), x1 = cell(p.x + p.px + PAD);
    const z0 = cell(p.z - p.pz - PAD), z1 = cell(p.z + p.pz + PAD);
    const oldX0 = p.ix0, oldX1 = p.ix1, oldZ0 = p.iz0, oldZ1 = p.iz1;
    // A rotating beam may occupy a dozen cells. The shared area already
    // references the live pose, so only its entering and leaving edges move.
    if (oldX0 != null) {
      if (visible && x0 === oldX0 && x1 === oldX1 && z0 === oldZ0 && z1 === oldZ1) return;
      for (let z = oldZ0; z <= oldZ1; z++) for (let x = oldX0; x <= oldX1; x++) {
        if (visible && x >= x0 && x <= x1 && z >= z0 && z <= z1) continue;
        const k = stamp(x, z), batch = cells.get(k);
        if (batch.length === 1) cells.delete(k);
        else {
          // Shift the occupied slots in place, leaving no removed-item
          // arrays for the garbage collector during a wide blast.
          for (let j = batch.indexOf(p); j < batch.length - 1; j++) batch[j] = batch[j + 1];
          batch.pop();
        }
      }
    }
    if (!visible) {
      p.ix0 = null;
      return;
    }
    p.ix0 = x0; p.ix1 = x1; p.iz0 = z0; p.iz1 = z1;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (oldX0 != null && x >= oldX0 && x <= oldX1 && z >= oldZ0 && z <= oldZ1) continue;
      const k = stamp(x, z), batch = cells.get(k);
      if (!batch) cells.set(k, [p]);
      else if (!sealed || batch[batch.length - 1].order < p.order) batch.push(p);
      else {
        // Maintain the same deterministic order as finalize(), even after
        // two pieces cross cell boundaries or the clock restores their poses.
        let lo = 0, hi = batch.length;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (batch[mid].order < p.order) lo = mid + 1;
          else hi = mid;
        }
        for (let j = batch.length; j > lo; j--) batch[j] = batch[j - 1];
        batch[lo] = p;
      }
    }
  }
  function place(p, x, y, z, rotation, hull) {
    // A lost readback must not leave an invisible wall at the last pose
    // or send the grid into an unbounded loop on an infinite coordinate.
    const length = rotation.lengthSq();
    if (!(length > 1e-8) || !Number.isFinite(x + y + z + length) ||
        !Number.isSafeInteger(Math.floor(x)) || !Number.isSafeInteger(Math.floor(z))) return index(p, false);
    rotation.normalize();
    p.x = x; p.y = y; p.z = z;
    rotation.toArray(p.quaternion);
    orient(p, rotation, hull);
    index(p);
  }
  function add(desc) {
    if (sealed) throw new Error('Destructible geometry must be registered before finalize');
    const detail = desc.solid === false && desc.parent != null;
    const id = String(desc.id ?? (detail ? 'detail/' + decoration++ : 'part/' + parts.size)),
      group = String(desc.group ?? id);
    if (parts.has(id)) throw new Error('Repeated structure ID ' + id);
    if (!(Number.isFinite(desc.x + desc.y + desc.z + desc.w + desc.h + desc.d) && desc.w > 0 && desc.h > 0 && desc.d > 0))
      throw new Error('Invalid structure dimensions for ' + id);
    if (desc.foundation) return foundation(desc, id, add);
    // All visual-only decorations attached to something are rendered via
    // their owner. They need neither a collision entry nor a network key.
    if (detail) {
      onAdd?.(desc, id, null);
      return id;
    }
    const p = shape(desc, id, group);
    parts.set(id, p);
    if (!instances.has(group)) instances.set(group, []);
    instances.get(group).push(p);
    index(p);
    onAdd?.(desc, id, p);
    return id;
  }
  function nearby(x, z, rX, rZ, fn) {
    const q = ++query;
    const x0 = cell(x - rX),
      x1 = cell(x + rX),
      z1 = cell(z + rZ);
    for (let j = cell(z - rZ); j <= z1; j++)
      for (let i = x0; i <= x1; i++) {
        const batch = cells.get(stamp(i, j));
        if (!batch) continue;
        for (let k = 0; k < batch.length; k++) {
          const p = batch[k];
          if (p.seen === q) continue;
          p.seen = q;
          if (fn(p)) return true;
        }
      }
    return false;
  }
  // Read-only, for grass under displaced rubble. The visitor only samples
  // the terrain. It never queries this grid recursively or moves bodies, so
  // there is no need to collect all the buildings into a scratch array.
  function visitProxies(x, z, r, visit) {
    nearby(x, z, r, r, (p) => {
      if (p.sourcePart && !p.broken && p.solid && abs(p.x - x) <= r + p.px && abs(p.z - z) <= r + p.pz) visit(p);
    });
  }
  function forEachNear(x, z, r, visit) {
    // A visitor may itself issue a ray or proximity query. Finish the grid
    // scan first so nested lookups cannot disturb its visitation stamps.
    const hits = [];
    nearby(x, z, r, r, (p) => {
      if (!p.broken && p.solid && abs(p.x - x) <= r + p.px && abs(p.z - z) <= r + p.pz) hits.push(p);
    });
    for (const p of hits) visit(p);
  }
  function finalize() {
    if (sealed) return;
    names = Object.freeze([...parts.keys()].sort());
    // Connectivity is local to a single authored structure. A fence leaning
    // against a house must never hold up the whole house.
    for (const p of parts.values()) {
      if (p.parent != null) {
        const parent = parts.get(p.parent);
        if (parent && parent !== p) {
          parent.children.push(p);
        } else p.parent = null;
      }
      // An elevated walkway between two shops rests on either of their
      // upper floors. Explicit bearings can cross the boundary of a group.
      if (p.supports) {
        for (const id of p.supports) {
          const pier = parts.get(id);
          if (!pier || pier === p) throw new Error('Missing bearing ' + id + ' for ' + p.id);
          pier.children.push(p);
        }
      }
      p.anchor = !!(p.fixed || p.supports || (p.anchor ?? p.bottom <= ground(p.x, p.z) + 0.42));
      nearby(p.x, p.z, p.px, p.pz, (b) => {
        if (b.group === p.group && b.id < p.id) weld(p, b);
      });
    }
    // Collision response along an inside corner must not depend on the
    // order in which the meshes happened to register on this machine.
    // Reserve the preceding rank for each piece's optional cut half.
    for (let i = 0; i < names.length; i++) parts.get(names[i]).order = i * 2 + 1;
    for (const batch of cells.values()) batch.sort((a, b) => a.order - b.order);
    // Find disconnected assemblies. Only structural pieces can carry a wall
    // or roof. Props can rest on each other but must never bridge two piers
    // or turn a barrel in the doorway into a last surviving support.
    for (const group of instances.values()) {
      const mark = ++epoch;
      for (const root of group) {
        if (root.reached === mark) continue;
        queue.length = 0;
        queue.push(root);
        root.reached = mark;
        const structural = supported(root);
        let anchor = root,
          grounded = false;
        for (let i = 0; i < queue.length; i++) {
          const p = queue[i];
          grounded ||= p.anchor;
          if (p.bottom < anchor.bottom || (p.bottom === anchor.bottom && p.id < anchor.id)) anchor = p;
          for (const b of p.near) {
            if (supported(b) !== structural) {
              if (!structural) grounded = true;
              continue;
            }
            if (b.reached === mark) continue;
            b.reached = mark;
            queue.push(b);
          }
        }
        // Authored overhangs and isolated props sometimes have air gaps.
        // Give each such component an initial footing, but never repair it
        // after a blast if its last supporting piece has broken.
        if (!grounded) anchor.anchor = true;
      }
    }
    queue.length = 0;
    sealed = true;
  }
  function ray(o, d, limit = 1e4) {
    if (!(limit >= 0)) return null;
    let ix = cell(o.x),
      iz = cell(o.z),
      best = limit,
      hit = null;
    // Most sight lines and projectile sweeps remain within one storey.
    // Eliminate the other floors in the same grid cell before testing slabs.
    const endY = d.y ? o.y + d.y * limit : o.y;
    let y0 = min(o.y, endY) - 1e-7,
      y1 = max(o.y, endY) + 1e-7;
    const stepX = d.x > 0 ? 1 : -1,
      stepZ = d.z > 0 ? 1 : -1;
    const spanX = d.x === 0 ? Infinity : CELL / abs(d.x),
      spanZ = d.z === 0 ? Infinity : CELL / abs(d.z);
    let tx = d.x === 0 ? Infinity : ((ix + (stepX > 0 ? 1 : 0)) * CELL - o.x) / d.x;
    let tz = d.z === 0 ? Infinity : ((iz + (stepZ > 0 ? 1 : 0)) * CELL - o.z) / d.z;
    const q = ++query;
    for (let travelled = 0, n = 0; travelled <= best && n < 1024; n++) {
      const batch = cells.get(stamp(ix, iz));
      if (batch)
        for (let i = 0; i < batch.length; i++) {
          const p = batch[i];
          if (!p.solid || p.broken || p.seen === q) continue;
          p.seen = q;
          if (p.bottom > y1 || p.top < y0) continue;
          const t = boxRay(p, o, d, best);
          if (t <= best && t !== Infinity) {
            hit = best = t;
            if (d.y < 0) y0 = o.y + d.y * t - 1e-7;
            else if (d.y > 0) y1 = o.y + d.y * t + 1e-7;
          }
        }
      if (tx === Infinity && tz === Infinity) break;
      if (tx < tz) {
        travelled = tx;
        tx += spanX;
        ix += stepX;
      } else {
        travelled = tz;
        tz += spanZ;
        iz += stepZ;
      }
    }
    return hit;
  }
  function floor(x, z, y = Infinity, base = ground(x, z)) {
    const batch = cells.get(stamp(cell(x), cell(z)));
    if (!batch) return base;
    for (let i = 0; i < batch.length; i++) {
      const p = batch[i];
      if (!p.solid || p.broken || p.top <= base || p.bottom > y + STEP) continue;
      const h = surface(p, x, z, true);
      if (h != null && h <= y + STEP + 0.001 && h > base) base = h;
    }
    return base;
  }
  function ceiling(x, z, y) {
    let low = Infinity;
    const batch = cells.get(stamp(cell(x), cell(z)));
    if (!batch) return low;
    for (let i = 0; i < batch.length; i++) {
      const p = batch[i];
      if (!p.solid || p.broken || p.bottom >= low || p.top < y + 1.5) continue;
      const h = surface(p, x, z, false);
      if (h != null && h > y + 1.5 && h < low) low = h;
    }
    return low;
  }
  function block(f) {
    for (let pass = 0; pass < 3; pass++) {
      const batch = cells.get(stamp(cell(f.x), cell(f.z)));
      if (!batch) return;
      let any = false, firstMover = batch.length;
      // Resolve a walk or gust against intact walls before applying a
      // second push from debris. Combining those two steps can carry the
      // wizard past the middle of a thin wall, even at normal dash speed.
      for (let i = 0; i < batch.length; i++) {
        const p = batch[i];
        if (p.sourcePart) {
          if (i < firstMover) firstMover = i;
        } else if (contact(p, f.x, f.y, f.z, R, f)) any = true;
      }
      // A falling slab can overlap the capsule by several metres. Keep
      // each correction below the radius and finish on an intact face.
      let budget = pass < 2 ? .28 : 0;
      for (let i = firstMover; i < batch.length && budget > 0; i++) {
        const p = batch[i];
        if (!p.sourcePart) continue;
        const x = f.x, z = f.z;
        if (!contact(p, x, f.y, z, R, f)) continue;
        const dx = f.x - x, dz = f.z - z, push = hypot(dx, dz);
        if (push > budget) {
          f.x = x + dx * budget / push;
          f.z = z + dz * budget / push;
        }
        budget -= push;
        any = true;
      }
      if (!any) return;
    }
  }
  function canStand(x, z, y, r = R) {
    if (r > PAD) return !nearby(x, z, r, r, (p) => contact(p, x, y, z, r));
    const batch = cells.get(stamp(cell(x), cell(z)));
    if (!batch) return true;
    for (let i = 0; i < batch.length; i++) if (contact(batch[i], x, y, z, r)) return false;
    return true;
  }
  function touches(o, r) {
    return nearby(o.x, o.z, r, r, (p) => p.solid && !p.broken && sphereHit(p, o, r));
  }
  function supportedParts(list) {
    const mark = ++epoch;
    queue.length = 0;
    for (const p of list)
      if (p.anchor && !p.broken) {
        p.reached = mark;
        queue.push(p);
      }
    for (let j = 0; j < queue.length; j++) {
      const p = queue[j];
      const structural = supported(p);
      for (const b of p.near)
        if (!b.broken && b.reached !== mark && (structural || !supported(b))) {
          b.reached = mark;
          queue.push(b);
        }
    }
    return mark;
  }
  function breakPiece(p, changed, detached = false) {
    if (!p || p.fixed || p.broken) return;
    p.broken = true;
    if (!detached) touched.add(p.group);
    destroyed.add(p.id);
    changed.push(p.id);
    for (const b of p.children) {
      if (!b.supports || b.parent === p.id || b.supports.every((id) => parts.get(id).broken)) breakPiece(b, changed);
    }
  }
  function notify(changed, blastInfo, local) {
    if (!changed.length) return 0;
    changed.sort();
    revision++;
    for (const listener of observers) listener(changed, blastInfo);
    if (local) for (const listener of observersLocal) listener(changed, revision);
    return changed.length;
  }
  function blast(point, radius, power = 1) {
    if (!sealed) finalize();
    if (!(radius > 0 && power > 0)) return 0;
    const impacts = [];
    // Record physical contacts first. Hard-linked trim, bearings and
    // secondary collapses must not inflate the direct spell hit count.
    nearby(point.x, point.z, radius, radius, (p) => {
      const owner = p.sourcePart ?? p;
      if (owner.broken || owner.fixed) return;
      const reach = radius * max(0, 1 - (0.68 * owner.strength) / power);
      if (reach > 0 && sphereHit(p, point, reach)) impacts.push(owner);
    });
    return collapse(impacts, { point, radius, power, direct: impacts.length });
  }
  function fracture(ids, origin = null) {
    if (!sealed) finalize();
    return collapse(Array.from(ids, (id) => parts.get(id)), origin);
  }
  function collapse(impacts, origin) {
    const changed = [];
    touched.clear();
    for (const part of impacts) breakPiece(part, changed);
    // Every break is structural and authoritative immediately. Secondary
    // motion can continue locally without ever affecting the walkable map.
    for (const g of touched) {
      // A child can support a different group, including one just visited.
      // Requeue only when a new dependency is severed.
      touched.delete(g);
      const list = instances.get(g);
      const mark = supportedParts(list);
      for (const p of list) if (!p.broken && p.reached !== mark) breakPiece(p, changed, true);
    }
    queue.length = 0;
    return notify(changed, origin, true);
  }
  function snapshot() {
    return { v: 1, rev: revision, broken: [...destroyed].sort() };
  }
  function applyBreaks(ids) {
    if (!sealed) finalize();
    const changed = [];
    touched.clear();
    for (const id of ids) breakPiece(parts.get(id), changed);
    return notify(changed, null, false);
  }
  function applySnapshot(state) {
    if (!state || state.v !== 1 || !Array.isArray(state.broken)) throw new TypeError('Unrecognised structure snapshot');
    if (!sealed) finalize();
    const changed = [],
      set = new Set(state.broken);
    touched.clear();
    for (const id of destroyed)
      if (!set.has(id)) {
        parts.get(id).broken = false;
        destroyed.delete(id);
        changed.push(id);
      }
    for (const id of set) breakPiece(parts.get(id), changed);
    return notify(changed, null, false);
  }
  function reset() {
    applySnapshot({ v: 1, broken: [] });
  }
  function manifest() {
    if (!sealed) finalize();
    return [...parts.values()].map(
      ({ id, group, x, y, z, w, h, d, quaternion, hull, role, mat, solid, strength, fixed, parent, supports, anchor }) => ({
        id,
        group,
        x,
        y,
        z,
        w,
        h,
        d,
        quaternion: quaternion.slice(),
        hull: hull?.slice() ?? null,
        role,
        mat,
        solid,
        strength,
        fixed,
        parent,
        supports: supports?.slice() ?? null,
        anchor,
      }),
    );
  }
  return {
    parts,
    collisionGrid: { index, place, visitProxies },
    add,
    finalize,
    ray,
    touches,
    block,
    canStand,
    floor,
    ceiling,
    forEachNear,
    blast,
    fracture,
    reset,
    manifest,
    snapshot,
    applySnapshot,
    applyBreaks,
    intact(id) {
      return parts.get(id)?.broken === false;
    },
    ids() {
      if (!sealed) finalize();
      return names;
    },
    onChange(listener) {
      observers.add(listener);
      return () => observers.delete(listener);
    },
    onBreak(listener) {
      observersLocal.add(listener);
      return () => observersLocal.delete(listener);
    },
    get revision() {
      return revision;
    },
    get broken() {
      return destroyed.size;
    },
    get count() {
      return parts.size;
    },
    get entities() {
      return instances.size;
    },
  };
}
