import { hullSphere } from './destruction-hull.js';
import { createCutHistory } from './native-ruin-cuts.js';
import { createNativeOverlay } from './native-ruin-overlay.js';

// k indexes native poses, clips and Time. ids[k] is the solver's piece
// number, which can also address fixed (non-rendered) ground pieces.
// idByPiece converts that number to the permanent Bellwater entity ID.
export function createNativeBinding(ctx, plan, data) {
  const { ids, pieces, bodies, mesh, halves, cap, pos, rot } = data;
  const { pieceById, idByPiece, bankIds } = plan;
  const n = ids.length;
  const dirty = new Int32Array(n),
    marked = new Uint8Array(n),
    detached = new Uint8Array(n);
  const clipped = new Uint8Array(n),
    isOwner = new Uint8Array(n),
    hidden = new Uint8Array(n);
  const owners = new Array(n),
    extras = [],
    earth = [],
    pillars = [];
  const { aClip: clip, aCut: cut, aTint: tint } = mesh.geometry.attributes;
  for (let k = 0; k < n; k++) {
    const i = ids[k],
      label = idByPiece[i];
    if (label == null) {
      extras.push(k);
      if (pieces[i].role !== 'tree') earth.push(k);
      if (pieces[i].role === 'pillar') pillars.push(k);
      continue;
    }
    isOwner[k] = 1;
    const p = (owners[k] = ctx.destruction.parts.get(label));
    hidden[k] = +!!p.hidden;
    if (p.color) tint.setXYZ(k, p.color.r, p.color.g, p.color.b);
  }
  const binding = {
    ...data,
    pieceById,
    idByPiece,
    bankIds,
    dirty,
    detached,
    clipped,
    isOwner,
    extras,
    pillars,
    first: true,
    reset: false,
    replay: false,
    clipsChanged: false,
    count: 0,
  };
  const history = createCutHistory(mesh, n, halves);
  const overlay = createNativeOverlay(ctx, binding, earth, hidden, owners);
  let lastClip = -1,
    lastCut = -1;
  function mark(k) {
    if ((!isOwner[k] && !halves.length) || marked[k]) return;
    marked[k] = 1;
    dirty[binding.count++] = k;
  }
  // A tiny deflection in a loaded weld shouldn't switch an entire room
  // between the static and moving batches. Include rotation at its rim.
  function moved(k) {
    const pc = pieces[ids[k]],
      p = k * 3,
      q = k * 4;
    if (clipped[k] || (!bodies[ids[k]] && !cap[k] && !binding.replay)) return true;
    const dx = pos[p] - pc.pos[0],
      dy = pos[p + 1] - pc.pos[1],
      dz = pos[p + 2] - pc.pos[2];
    const offset = dx * dx + dy * dy + dz * dz;
    if (offset > 0.015 ** 2) return true;
    const r = pc.rot;
    const sign = rot[q] * r[0] + rot[q + 1] * r[1] + rot[q + 2] * r[2] + rot[q + 3] * r[3] < 0 ? -1 : 1;
    const x = rot[q] - sign * r[0],
      y = rot[q + 1] - sign * r[1],
      z = rot[q + 2] - sign * r[2],
      w = rot[q + 3] - sign * r[3];
    const size = pc.size;
    return offset + (x * x + y * y + z * z + w * w) * (size[0] ** 2 + size[1] ** 2 + size[2] ** 2) > 0.015 ** 2;
  }
  function sync(replay, changed) {
    const initial = binding.first,
      replayChanged = binding.replay !== replay;
    binding.replay = replay;
    binding.clipsChanged = lastClip !== clip.version || lastCut !== cut.version;
    if (initial || binding.reset || binding.clipsChanged || replayChanged) {
      const a = clip.array;
      for (let k = 0; k < n; k++) {
        if (!isOwner[k]) continue;
        const i = k * 4;
        const has = +(a[i] * a[i] + a[i + 1] * a[i + 1] + a[i + 2] * a[i + 2] > 0.5);
        if (initial || binding.reset || has !== clipped[k] || has || (replayChanged && (detached[k] || !bodies[ids[k]])))
          mark(k);
        clipped[k] = has;
      }
      lastClip = clip.version;
      lastCut = cut.version;
    }
    for (let i = 0; i < binding.count; i++) {
      const k = dirty[i];
      if (isOwner[k]) detached[k] = +moved(k);
      marked[k] = 0;
    }
    if (initial) ctx.destruction.bindNative(binding);
    if (initial || binding.reset || binding.clipsChanged || changed || binding.count) {
      overlay.update();
      ctx.destruction.syncNative(binding);
      plan.banks?.sync(binding);
    }
    binding.count = 0;
    binding.reset = false;
    binding.first = false;
    binding.clipsChanged = false;
  }
  // A fireball can strike the end of a long wall without reaching its
  // centre. Give those edge hits a weaker impulse than a dead-centre blow.
  // Resolve the distance on the same moved/cut hull the projectile struck.
  function blastDistance(k, point, radius, centre) {
    const part = owners[k];
    if (!part || centre <= radius * 0.38) return centre;
    const p = part.detached ? part.liveBody : part;
    if (!p || !p.solid || p.broken) return centre;
    const x = point.x - p.x,
      y = point.y - p.y,
      z = point.z - p.z;
    if (Math.abs(x) > p.px + radius || Math.abs(y) > p.py + radius || Math.abs(z) > p.pz + radius) return centre;
    let distance = 0;
    const a = p.ax;
    for (let i = 0; i < 12; i += 4) {
      const gap = Math.abs(a[i] * x + a[i + 1] * y + a[i + 2] * z) - a[i + 3];
      if (gap > 0) distance += gap * gap;
    }
    if (distance >= radius * radius) return centre;
    distance = Math.sqrt(distance);
    if (p.planes && !hullSphere(p.planes, x, y, z, distance)) {
      if (!hullSphere(p.planes, x, y, z, radius)) return centre;
      let lo = distance,
        hi = radius;
      for (let i = 0; i < 6; i++) {
        const mid = (lo + hi) / 2;
        if (hullSphere(p.planes, x, y, z, mid)) hi = mid;
        else lo = mid;
      }
      distance = hi;
    }
    return Math.min(centre, radius * 0.38 + distance * 0.62);
  }
  // Time quantises changes smaller than 0.4 mm out of its sparse history.
  // Check against the original *settled* pose, not the authoring box, and
  // allow equivalent quaternion signs. Live/partial restores keep momentum.
  function atRest(pos0, rot0, vel, spin) {
    const p = data.rawPos,
      q = data.rawRot;
    for (let k = 0; k < n; k++) {
      if (pieces[ids[k]].role === 'tree') continue;
      const i = 3 * k,
        j = 4 * k;
      for (let a = i; a < i + 3; a++) {
        if (Math.abs(vel[a]) + Math.abs(spin[a]) > 1e-5 || Math.abs(p[a] - pos0[a]) > 0.001) return false;
      }
      const sign = q[j] * rot0[j] + q[j + 1] * rot0[j + 1] + q[j + 2] * rot0[j + 2] + q[j + 3] * rot0[j + 3] < 0 ? -1 : 1;
      for (let a = j; a < j + 4; a++) if (Math.abs(q[a] - sign * rot0[a]) > 0.001) return false;
    }
    return true;
  }
  binding.overlay = overlay.draw;
  return { binding, mark, sync, blastDistance, atRest, ...history, dispose: overlay.dispose };
}
