// Rigid skinning for the original solver. The immutable rest matrices live
// with the instance slots, including their scales, local art and trim. Only
// dirty native bodies write matrices. No extra meshes or shader variants.
import { Box3, Matrix4, Quaternion, Sphere, Vector3 } from 'three';
import { uploadSpan } from './destruction-batches.js';

const unit = new Vector3(1, 1, 1);
const zero = new Matrix4().makeScale(0, 0, 0);
const point = new Vector3(), rotation = new Quaternion(), host = new Quaternion();
const source = new Matrix4(), mirror = new Matrix4(), rest = new Matrix4(), pose = new Matrix4();
const sphere = new Sphere(), normal = new Vector3();

// Static light, contact and culling caches must forget a departing owner,
// even though it still exists and can be struck or rewound. Keep their view
// separate from the model's actual broken bit and observer stream.
class AtHome {
  constructor(p) {
    this.part = p;
    this.id = p.id;
    this.role = p.role;
    this.x = p.x; this.y = p.y; this.z = p.z;
    this.w = p.w; this.h = p.h; this.d = p.d;
    this.solid = p.solid; this.hidden = p.hidden; this.flat = p.flat;
  }
  get hide() { return this.part.hide; }
  get broken() { return this.part.broken || !!this.part.detached; }
  get lit() { return this.part.lit; }
  set lit(value) { this.part.lit = value; }
}

export function staticSurfaces() {
  const homes = new WeakMap();
  return p => {
    let home = homes.get(p);
    if (!home) homes.set(p, home = new AtHome(p));
    return home;
  };
}

function localReach(batch) {
  // Compute once per affected draw, not once per attachment. All variants
  // share the same scale data. Include any off-centre custom geometry.
  let reach = 0;
  for (const g of batch.geometry) {
    if (!g.boundingSphere) g.computeBoundingSphere();
    reach = Math.max(reach, g.boundingSphere.radius + g.boundingSphere.center.length());
  }
  return reach;
}

function prepare(part, k) {
  const center = point.set(part.x, part.y, part.z);
  const inverse = new Matrix4().compose(center, rotation.fromArray(part.quaternion), unit).invert();
  const batches = [];
  let radius = 0;
  if (part.draw) for (const { batch, i } of part.draw) {
    if (!batches.includes(batch)) batches.push(batch);
    const m = batch.poses, j = i * 16, s = batch.mesh.geometry.attributes.aScale.array, t = i * 4;
    const x = m[j+12] - part.x, y = m[j+13] - part.y, z = m[j+14] - part.z;
    const size = Math.max(s[t], s[t+1], s[t+2]);
    batch.reach ??= localReach(batch);
    radius = Math.max(radius, Math.sqrt(x*x + y*y + z*z) + size * batch.reach);
  }
  return { part, k, inverse, batches, radius: radius + .68, bounds: new Box3(), active: false, clipped: false };
}

function join(row) {
  for (const batch of row.batches) {
    if (!batch.motion) {
      const { mesh } = batch;
      const pages = batch.total > 256 ? new Uint8Array(Math.ceil(batch.total / 64)) : null;
      const blocks = batch.trim && batch.blockBounds ? new Array(batch.blockBounds.length / 6) : null;
      batch.motion = {
        target: mesh.instanceMatrix.array, home: mesh.boundingSphere,
        rows: new Set(), bounds: new Box3(), pages, blocks,
      };
      mesh.boundingSphere = mesh.boundingSphere.clone();
    }
    batch.motion.rows.add(row);
  }
  // The static suffix test runs only in home order. Add the dynamic
  // bounds for just those blocks whose original rows can now move.
  if (row.part.draw) for (const { batch, home } of row.part.draw) {
    const blocks = batch.motion.blocks;
    if (blocks) (blocks[home >> batch.blockShift] ??= new Set()).add(row);
  }
}

// A single house can own rows near both ends of a district's draw. Keep
// 4 KiB pages only for large moving batches. Bridge single-page gaps, and
// retain any pending edits for a district that was offscreen last frame.
function uploadMatrices(attr, pages, first, last) {
  if (!pages) return uploadSpan(attr, first, last + 1);
  for (const range of attr.updateRanges) {
    const a = range.start / 16, b = a + range.count / 16 - 1;
    first = Math.min(first, a);
    last = Math.max(last, b);
    pages.fill(1, a >> 6, (b >> 6) + 1);
  }
  attr.clearUpdateRanges();
  let previous = first >> 6;
  for (let i = previous + 1; i <= (last >> 6); i++) {
    if (!pages[i]) continue;
    if (i > previous + 2) {
      attr.addUpdateRange(first * 16, ((previous + 1) * 64 - first) * 16);
      first = i * 64;
    }
    previous = i;
  }
  attr.addUpdateRange(first * 16, (last + 1 - first) * 16);
  attr.needsUpdate = true;
  pages.fill(0);
}

function flush(batch) {
  const { mesh, motion } = batch;
  if (batch.last >= batch.first) uploadMatrices(mesh.instanceMatrix, motion.pages, batch.first, batch.last);
  batch.first = batch.total;
  batch.last = -1;
  if (!motion.rows.size) {
    mesh.boundingSphere = motion.home;
    batch.motion = null;
    return;
  }
  // Refit only the moving subset. Static sort/range boxes can be shared by
  // neighbouring draws, so never mutate them, even temporarily.
  motion.bounds.makeEmpty();
  for (const row of motion.rows) motion.bounds.union(row.bounds);
  mesh.boundingSphere.copy(motion.home);
  if (!motion.bounds.isEmpty()) mesh.boundingSphere.union(motion.bounds.getBoundingSphere(sphere));
}

function bodyPose(b, k) {
  const i = 3 * k, j = 4 * k;
  point.set(b.pos[i], b.pos[i + 2], -b.pos[i + 1]);
  rotation.set(b.rot[j], b.rot[j + 2], -b.rot[j + 1], b.rot[j + 3]);
}

// A mirrored native half may be held in space or carried by another body.
// The offsets are in the host's native Z-up space, not in its world axes.
function otherPose(b, h) {
  point.set(h.rp[0], h.rp[2], -h.rp[1]);
  rotation.set(h.rq[0], h.rq[2], -h.rq[1], h.rq[3]);
  if (h.host >= 0) {
    const i = 3 * h.host, j = 4 * h.host;
    host.set(b.rot[j], b.rot[j + 2], -b.rot[j + 1], b.rot[j + 3]);
    point.applyQuaternion(host);
    point.x += b.pos[i]; point.y += b.pos[i + 2]; point.z -= b.pos[i + 1];
    rotation.premultiply(host);
  }
}

function place(row, matrix, clipped) {
  const length = rotation.lengthSq();
  if (!Number.isFinite(point.x + point.y + point.z + length) || length < 1e-8) return false;
  // Match the native overlay's off-map storage. A stowed piece should not
  // stretch a town's culling bounds all the way into the holding pen.
  if (point.y <= -60 || (point.x > 395 && point.y < -18)) return false;
  row.bounds.expandByPoint(point);
  matrix.compose(point, rotation.normalize(), unit);
  if (clipped) matrix.scale(point.setScalar(.985)); // same hairline as native aClip
  matrix.multiply(row.inverse);
  return true;
}

// Native aClip retains dot(n, localPosition) >= w. Project the trim's
// original box onto that plane. A beam actually split through its middle
// must not float across the opening between the two independently moving
// halves. Tiny overlaps (e.g. nail heads) stay on their nearest face.
function trimSide(local, offset) {
  const m = local.elements;
  const { x, y, z } = normal;
  const distance = x * m[12] + y * m[13] + z * m[14] - offset;
  const reach = .5 * (Math.abs(x * m[0] + y * m[1] + z * m[2]) +
    Math.abs(x * m[4] + y * m[5] + z * m[6]) + Math.abs(x * m[8] + y * m[9] + z * m[10]));
  return Math.abs(distance) + .035 < reach * .8 ? 0 : distance < 0 ? -1 : 1;
}

// The open tables have no native skin, and a counter's solid box ends
// below its worktop. Rejecting a straddling plank would suspend the stock.
// Keep the largest rectangular remnant on the plank centre's side using
// just its existing instance. An oblique cut sheds the pointed corners.
function cutWorktop(board, local, offset, side) {
  const m = local.elements;
  const span = i => normal.x*m[i] + normal.y*m[i+1] + normal.z*m[i+2];
  const reach = [span(0), span(4), span(8)];
  const x = Math.abs(reach[0]), y = Math.abs(reach[1]), z = Math.abs(reach[2]);
  // Starting at the surviving corner, divide its plane clearance equally
  // between the axes. Redistribute any surplus once a span fits in full.
  const room = (x+y+z)*.5 + Math.abs(span(12) - offset);
  const cap = Math.max(room/3, (room - Math.min(x,y,z))/2, room - (x+y+z) + Math.max(x,y,z));
  const a = board.elements;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(reach[i]) <= cap) continue;
    const keep = cap / Math.abs(reach[i]);
    const shift = side * Math.sign(reach[i]) * .5 * (1 - keep);
    for (let j = 0; j < 3; j++) {
      a[12+j] += shift * a[4*i+j];
      a[4*i+j] *= keep;
    }
  }
}

const unitBox = new Box3(new Vector3(-.5,-.5,-.5), new Vector3(.5,.5,.5));

// Resolve only on the first cut of a sales fixture or a different cut
// restored by Time. Draw order is permanent; batch indices can be swapped.
function cutDisplay(row, offset) {
  const { part, display } = row;
  if (display && display.offset === offset && display.normal.equals(normal)) return display;
  if (part.role !== 'prop' || !(part.id.endsWith('/table') || part.id.endsWith('/counter'))) return null;
  const draw = part.draw, sides = new Int8Array(draw.length), bounds = [];
  let top = -1;
  for (let j = 0; j < draw.length; j++) {
    const { batch, i, tier, detail } = draw[j];
    if (!detail) continue;
    rest.fromArray(batch.poses, 16*i);
    pose.multiplyMatrices(row.inverse, rest);
    sides[j] = trimSide(pose, offset);
    const box = bounds[j] = unitBox.clone().applyMatrix4(pose);
    // The full-width plank overhangs both sides and spans the top of
    // the authored furniture collider, including on Low.
    if (!tier && box.min.y < .5*part.h && box.max.y >= .5*part.h - .001 &&
        box.max.x - box.min.x >= part.w && box.max.z - box.min.z >= part.d) top = j;
  }
  if (top < 0) return null;
  const { batch, i } = draw[top];
  const board = new Matrix4().fromArray(batch.poses, 16*i);
  const surface = bounds[top].max.y;
  pose.multiplyMatrices(row.inverse, board);
  const side = normal.dot(point.setFromMatrixPosition(pose)) < offset ? -1 : 1;
  cutWorktop(board, pose, offset, side);
  sides[top] = side;
  bounds[top] = unitBox.clone().applyMatrix4(pose.multiplyMatrices(row.inverse, board));

  // Follow physical contact from the remaining plank to stacked goods.
  // A small wick, stopper or label can't survive without its supporting
  // candle or bottle. A higher quality tier must never hold up a lower one.
  const supported = [top], footprint = bounds[top];
  for (let j = 0; j < draw.length; j++) {
    if (j === top || !bounds[j]) continue;
    const box = bounds[j];
    if (box.max.y < surface - .004) {
      bounds[j] = null;
      continue;
    }
    // A loaf or a cylinder can miss the plank even when the corner of
    // its bounding box just grazes it. Require its centre over the top.
    box.getCenter(point);
    if (sides[j] !== side || point.x < footprint.min.x || point.x > footprint.max.x ||
        point.z < footprint.min.z || point.z > footprint.max.z) bounds[j] = null;
    else box.expandByScalar(.003);
    sides[j] = 0;
  }
  for (let k = 0; k < supported.length; k++) {
    const a = supported[k];
    for (let j = 0; j < draw.length; j++) {
      if (sides[j] || !bounds[j] || draw[j].tier < draw[a].tier) continue;
      if (!bounds[j].intersectsBox(bounds[a])) continue;
      sides[j] = side;
      supported.push(j);
    }
  }
  return row.display = { normal: normal.clone(), offset, sides, top, board };
}

function present(b, k) {
  return b.replay || !b.bodies || b.bodies[b.ids[k]] || b.cap?.[k];
}

// Affine matrices in column-major order. Writing the twelve variable
// elements directly avoids unpacking and repacking two Matrix4s for each
// attachment. The last row [0,0,0,1] never changes, even in a hidden slot.
function fly(draw, m) {
  const xx = m[0], xy = m[4], xz = m[8], tx = m[12];
  const yx = m[1], yy = m[5], yz = m[9], ty = m[13];
  const zx = m[2], zy = m[6], zz = m[10], tz = m[14];
  // Keep the sign of exact zeroes identical to Matrix4.multiplyMatrices.
  const wx = tx * 0, wy = ty * 0, wz = tz * 0;
  for (let u = 0; u < draw.length; u++) {
    const slot = draw[u], batch = slot.batch, i = slot.i, j = i * 16;
    const a = batch.poses, motion = batch.motion, o = motion.target;
    let x = a[j], y = a[j+1], z = a[j+2];
    o[j]   = xx*x + xy*y + xz*z + wx;
    o[j+1] = yx*x + yy*y + yz*z + wy;
    o[j+2] = zx*x + zy*y + zz*z + wz;
    x = a[j+4]; y = a[j+5]; z = a[j+6];
    o[j+4] = xx*x + xy*y + xz*z + wx;
    o[j+5] = yx*x + yy*y + yz*z + wy;
    o[j+6] = zx*x + zy*y + zz*z + wz;
    x = a[j+8]; y = a[j+9]; z = a[j+10];
    o[j+8] = xx*x + xy*y + xz*z + wx;
    o[j+9] = yx*x + yy*y + yz*z + wy;
    o[j+10] = zx*x + zy*y + zz*z + wz;
    x = a[j+12]; y = a[j+13]; z = a[j+14];
    o[j+12] = xx*x + xy*y + xz*z + tx;
    o[j+13] = yx*x + yy*y + yz*z + ty;
    o[j+14] = zx*x + zy*y + zz*z + tz;
    batch.first = Math.min(batch.first, i);
    batch.last = Math.max(batch.last, i);
    if (motion.pages) motion.pages[i >> 6] = 1;
  }
}

function paint(row, b, half) {
  const { part, k, clipped, active, bounds } = row;
  if (!part.draw) return;
  bounds.makeEmpty();
  let main = false, other = false, plane;
  if (active) {
    if (present(b, k)) {
      bodyPose(b, k);
      main = place(row, source, clipped);
    }
    if (clipped) {
      plane = b.mesh?.geometry?.attributes?.aClip?.array;
      if (plane) normal.set(plane[4*k], plane[4*k+2], -plane[4*k+1]);
      if (half) {
        otherPose(b, half);
        other = place(row, mirror, true);
      }
    }
    if (!bounds.isEmpty()) bounds.expandByScalar(row.radius);
  }
  if (part.broken) return;
  if (main && !clipped) return fly(part.draw, source.elements);
  const display = plane && cutDisplay(row, plane[4*k+3]);
  for (let j = 0; j < part.draw.length; j++) {
    const { batch, i, detail } = part.draw[j];
    if (j === display?.top) rest.copy(display.board);
    else rest.fromArray(batch.poses, i * 16);
    let output = rest;
    if (active) {
      // The native mesh alone owns the cut faces, caps and both body halves.
      // Reuse the original material/colour for every surviving attachment.
      const side = display ? display.sides[j] : !clipped ? 1 :
        detail && plane ? trimSide(pose.multiplyMatrices(row.inverse, rest), plane[4*k+3]) : 0;
      const transform = side > 0 && main ? source : side < 0 && other ? mirror : null;
      output = transform ? pose.multiplyMatrices(transform, rest) : zero;
    }
    batch.mesh.setMatrixAt(i, output);
    batch.first = Math.min(batch.first, i);
    batch.last = Math.max(batch.last, i);
    if (batch.motion.pages) batch.motion.pages[i >> 6] = 1;
  }
}

export function createPhysicsSkin(model, onTransition, onFlush) {
  let binding, owners, seen, rows, replay, halfCount = 0;
  let tick = 0, revision = 0, changed = false;
  const active = new Map(), touched = new Set(), halves = new Map(), dependents = new Map();

  function finish() {
    for (const batch of touched) flush(batch);
    if (changed) revision++;
    if (changed || touched.size) onFlush(touched, changed);
    touched.clear();
    changed = false;
  }

  function leave(row) {
    active.delete(row.part.id);
    row.active = row.clipped = false;
    if (row.part.draw) for (const { batch, home } of row.part.draw) {
      batch.motion.blocks?.[home >> batch.blockShift]?.delete(row);
    }
    for (const batch of row.batches) {
      batch.motion.rows.delete(row);
      touched.add(batch);
    }
    paint(row);
    changed = true;
    onTransition(row.part);
  }

  function reset() {
    for (const row of active.values()) leave(row);
    replay = undefined;
    halfCount = 0;
    halves.clear();
    dependents.clear();
    finish();
  }

  function bindNative(b) {
    reset();
    binding = b;
    if (!b) {
      owners = seen = rows = null;
      return;
    }
    owners = Array.from(b.ids, piece => {
      const id = b.idByPiece[piece];
      return id && !b.bankIds?.has(id) ? model.parts.get(id) : null;
    });
    rows = new Array(owners.length);
    seen = new Uint32Array(owners.length);
  }

  function sync(k) {
    if (seen[k] === tick || !owners[k]) return;
    seen[k] = tick;
    const b = binding;
    const clipped = !!b.clipped[k];
    let row = rows[k];
    if (!clipped && !b.detached[k] && present(b, k)) {
      if (row?.active) leave(row);
      return;
    }
    if (!row) rows[k] = row = prepare(owners[k], k);
    if (!row.active || row.clipped !== clipped) {
      if (!row.active) {
        active.set(row.part.id, row);
        row.active = true;
        join(row);
      }
      row.clipped = clipped;
      changed = true;
      onTransition(row.part);
    }
    paint(row, b, clipped ? halves.get(k) : null);
    for (const batch of row.batches) touched.add(batch);
  }

  function syncNative(b) {
    if (b.ids !== binding?.ids) bindNative(b);
    binding = b;
    const count = b.halves?.length ?? 0;
    const all = b.first || b.reset || b.clipsChanged || !b.dirty || halfCount !== count || replay !== b.replay;
    if (!all && !b.count) return;
    tick++;
    if (all) {
      replay = b.replay;
      halfCount = count;
      halves.clear();
      dependents.clear();
      for (const h of b.halves ?? []) {
        if (!owners[h.src]) continue;
        halves.set(h.src, h);
        if (h.host < 0) continue;
        let list = dependents.get(h.host);
        if (!list) dependents.set(h.host, list = []);
        list.push(h.src);
      }
      for (let k = 0; k < owners.length; k++) sync(k);
    } else {
      for (let j = 0; j < b.count; j++) {
        const k = b.dirty[j];
        sync(k);
        // A stationary half's partner is allowed to keep flying.
        const list = halfCount && dependents.get(k);
        if (list) for (const src of list) sync(src);
      }
    }
    finish();
  }

  // A damage snapshot can restore an owner between native draws. Slot
  // swaps keep matrices intact, but restoration inserts a rest matrix. Put
  // a still-displaced owner back where it is, even when its body sleeps.
  function refresh(ids) {
    for (const id of ids) {
      const row = active.get(id);
      if (!row || row.part.broken) continue;
      paint(row, binding, halves.get(row.k));
      for (const batch of row.batches) touched.add(batch);
    }
    finish();
  }

  return {
    bindNative, syncNative, reset, refresh,
    get revision() { return revision; },
    get bound() { return !!binding; },
  };
}
