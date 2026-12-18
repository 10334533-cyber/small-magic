// Collision follows the same interpolated poses as the visible bodies, even
// when time runs backwards. No integration or GPU readback happens here.
import { Matrix4, Quaternion, Vector3 } from 'three';

const box = [
  -1, 0, 0, .5, 1, 0, 0, .5, 0, -1, 0, .5,
  0, 1, 0, .5, 0, 0, -1, .5, 0, 0, 1, .5,
];

// A proxy is allocated only on departure from the authored pose. Neither
// the damage graph nor a skin's rest transform is changed by a flight.
class Body {
  constructor(part, otherHalf = false) {
    this.sourcePart = part;
    this.otherHalf = otherHalf;
    this.order = part.order - (otherHalf ? 1 : 0);
    this.id = part.id;
    this.group = part.group;
    this.role = part.role;
    this.solid = part.solid;
    this.w = part.w;
    this.h = part.h;
    this.d = part.d;
    this.ax = part.ax.slice();
    this.quaternion = part.quaternion.slice();
    this.side = null;
    this.cut = null;
    this.seen = 0;
  }
  get broken() {
    return this.sourcePart.broken;
  }
  // The native plane retains dot(n, [x,-z,y]) >= w, in metres. Model
  // planes use unit-box coordinates, point outwards and retain <= d.
  clippedHull(clip, k) {
    const base = this.sourcePart.hull ?? box;
    if (!this.cut) {
      this.cut = new Float64Array(base.length + 4);
      this.cut.set(base);
    }
    const i = base.length, j = k * 4;
    this.cut[i] = -clip[j] * this.w;
    this.cut[i + 1] = -clip[j + 2] * this.h;
    this.cut[i + 2] = clip[j + 1] * this.d;
    this.cut[i + 3] = -clip[j + 3];
    return this.cut;
  }
}

function validCut(clip, k) {
  const i = 4 * k;
  if (!clip || !Number.isFinite(clip[i + 3])) return false;
  const length = clip[i] ** 2 + clip[i + 1] ** 2 + clip[i + 2] ** 2;
  return length > .5 && Number.isFinite(length);
}

export function createPhysicsCollision(model) {
  const { index, place } = model.collisionGrid;
  const displaced = new Set(), halves = [];
  const rotation = new Quaternion(), position = new Vector3(), size = new Vector3();
  const matrix = new Matrix4(), toNative = new Quaternion(Math.SQRT1_2, 0, 0, Math.SQRT1_2);
  let ids, parts, proxies, changed, replay;

  function restore(k) {
    const part = parts[k];
    if (proxies[k]) index(proxies[k], false);
    index(part);
    part.detached = part.clipped = false;
    part.liveBody = null;
    displaced.delete(k);
  }
  function removeHalf(p) {
    if (!p) return;
    index(p, false);
    if (p.sourcePart.liveHalf === p) p.sourcePart.liveHalf = null;
  }
  function reset() {
    for (const k of displaced) restore(k);
    for (const p of halves) removeHalf(p);
    halves.length = 0;
    replay = undefined;
  }
  function bindNative(binding) {
    reset();
    ids = binding.ids;
    parts = new Array(ids.length);
    proxies = new Array(ids.length);
    changed = new Uint8Array(ids.length);
    for (let k = 0; k < ids.length; k++) {
      const id = binding.idByPiece[ids[k]];
      if (!id || binding.bankIds?.has(id)) continue;
      const p = model.parts.get(id);
      if (!p) continue;
      p.detached = p.clipped = false;
      parts[k] = p;
    }
  }

  // Spells park captured or spent pieces below the level. The native
  // renderer omits them there, as should rays, proximity queries and feet.
  function applyPose(p, x, y, z, hull) {
    if (y <= -60 || (x > 395 && y < -18)) index(p, false);
    else place(p, x, y, z, rotation, hull);
    return p.ix0 == null ? null : p;
  }

  function updateBody(b, k, clip) {
    changed[k] = 1; // A host can move even if it has no Vale owner of its own.
    const part = parts[k];
    if (!part) return;
    const missing = !b.replay && b.bodies && !b.bodies[ids[k]] && !b.cap?.[k];
    const clipped = !!b.clipped[k];
    if (!missing && !clipped && !b.detached[k]) {
      if (part.detached) restore(k);
      return;
    }
    if (!part.detached) {
      displaced.add(k);
      index(part, false);
      part.detached = true;
    }
    part.clipped = clipped;
    if (!part.solid || missing || (clipped && !validCut(clip, k))) {
      part.liveBody = null;
      if (proxies[k]) index(proxies[k], false);
      return;
    }
    const p = proxies[k] ??= new Body(part);
    const i = k * 3, j = k * 4, r = b.rot;
    rotation.set(r[j], r[j + 2], -r[j + 1], r[j + 3]);
    part.liveBody = applyPose(p, b.pos[i], b.pos[i + 2], -b.pos[i + 1], clipped ? p.clippedHull(clip, k) : part.hull);
  }

  // A cleaved wedge travels with a neighbour, or stays where it was cut.
  // Its matrix includes the mesh basis and native (w,d,h) scale. Remove
  // both before applying the original, possibly non-box, local hull.
  function updateHalves(b, clip, all) {
    while (halves.length > b.halves.length) removeHalf(halves.pop());
    for (let i = 0; i < b.halves.length; i++) {
      const { src, host } = b.halves[i];
      const part = parts[src];
      let p = halves[i];
      const k = ids.length + i;
      if (!part?.solid || !part.clipped || !validCut(clip, k)) {
        removeHalf(p);
        halves[i] = null;
        continue;
      }
      if (p && p.sourcePart !== part) {
        removeHalf(p);
        p = null;
      }
      if (p && !all && !changed[host] && !changed[src]) continue;
      if (!p) halves[i] = p = new Body(part, true);
      matrix.fromArray(b.mesh.instanceMatrix.array, k * 16).decompose(position, rotation, size);
      rotation.multiply(toNative);
      part.liveHalf = applyPose(p, position.x, position.y, position.z, p.clippedHull(clip, k));
    }
  }

  function syncNative(b) {
    if (ids !== b.ids) bindNative(b);
    if (b.reset) reset();
    const all = b.first || b.reset || b.clipsChanged || halves.length !== b.halves.length || replay !== b.replay || !b.dirty;
    replay = b.replay;
    if (!all && !b.count) return;
    const clip = b.mesh?.geometry.attributes.aClip?.array;
    if (b.halves.length) changed.fill(0);
    if (all) {
      for (let k = 0; k < ids.length; k++) updateBody(b, k, clip);
    } else {
      for (let i = 0; i < b.count; i++) updateBody(b, b.dirty[i], clip);
    }
    if (halves.length || b.halves.length) updateHalves(b, clip, all);
  }
  return {
    bindNative, syncNative, reset,
    get moving() { return displaced.size; },
    get fragments() {
      let n = 0;
      for (const p of halves) if (p?.ix0 != null) n++;
      return n;
    },
  };
}
