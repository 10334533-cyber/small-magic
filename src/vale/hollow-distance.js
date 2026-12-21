// Retain the original smooth surface for planting and all local play.
// At a distance we need only a smaller index buffer. Each block of the
// surface net keeps its existing vertex nearest the centroid of the block.
// Thin return walls, eaves and exposed cuts need their own contours.
import { BufferAttribute, BufferGeometry, Mesh } from 'three';

function* distantGeometry(surface) {
  const { owners, cells, nx, step, x0, z0 } = surface.userData.roots;
  const positions = surface.getAttribute('position');
  const p = positions.array, src = surface.index.array;
  const area = owners.length, columns = Math.ceil(nx / 3), rows = Math.ceil(area / nx / 3);
  const plane = columns * rows, volume = plane * 8;

  // Each 3x3 block can include empty cells, deep banks, or the roof.
  // A roof over a void needs both faces even at the lowest detail.
  const blocks = new Uint16Array(area), region = new Uint8Array(plane);
  const empty = 1, earth = 2, roof = 4;
  for (let k = 0; k < area - nx - 1; k++) {
    if ((k & 1023) === 1023) yield;
    const block = ((k % nx / 3) | 0) + columns * ((k / (3 * nx)) | 0);
    blocks[k] = block;
    for (let j = 0; j < 4; j++) {
      const mask = owners[k + (j & 1) + (j >> 1) * nx];
      region[block] |= !mask ? empty : (mask & 15) ? earth : roof;
    }
  }

  const keepAbove = new Uint8Array(plane), floor = new Uint16Array(plane);
  for (let block = 0; block < plane; block++) {
    const i = block % columns, j = (block / columns) | 0;
    const x = Math.abs(x0 + (i * 3 + 1.5) * step), z = z0 + (j * 3 + 1.5) * step;
    const portal = (x > 6.3 && x < 9 && z > 4.9 && z < 8) || (x < 3.2 && z < -5 && z > -11);
    const lip = (region[block] & roof) && region[block] !== roof;
    keepAbove[block] = portal ? 8 : lip ? 16 : 26;
    // Only the flat, fully buried underside can span two blocks.
    const a = (i & ~1) + (j & ~1) * columns;
    const flat = (region[a] | region[a + 1] | region[a + columns] | region[a + columns + 1]) === earth;
    floor[block] = flat ? a : block;
  }

  const ids = new Uint16Array(cells.length), center = new Float32Array(volume * 4);
  for (let i = 0; i < cells.length; i++) {
    if ((i & 1023) === 1023) yield;
    const address = cells[i] >>> 4, block = blocks[address % area], layer = (address / area) | 0;
    if (layer >= keepAbove[block]) {
      ids[i] = volume;
      continue;
    }
    const type = region[block];
    const level = type === earth ? 1 : type === roof ? (layer >= 20 ? 2 : 1) : 1 + (layer >> 2);
    const id = ids[i] = layer === 0 ? floor[block] : block + level * plane;
    const k = id * 4;
    center[k] += p[i * 3];
    center[k + 1] += p[i * 3 + 1];
    center[k + 2] += p[i * 3 + 2];
    center[k + 3]++;
  }

  const best = new Float32Array(volume).fill(Infinity), representative = new Uint16Array(volume);
  for (let i = 0; i < cells.length; i++) {
    if ((i & 1023) === 1023) yield;
    const id = ids[i];
    if (id === volume) continue;
    const k = id * 4, weight = center[k + 3];
    const x = p[3 * i] * weight - center[k];
    const y = p[3 * i + 1] * weight - center[k + 1];
    const z = p[3 * i + 2] * weight - center[k + 2];
    const d = x * x + y * y + z * z;
    if (d < best[id]) {
      best[id] = d;
      representative[id] = i;
    }
  }
  for (let i = 0; i < cells.length; i++) {
    if ((i & 2047) === 2047) yield;
    ids[i] = ids[i] === volume ? i : representative[ids[i]];
  }
  const out = new Uint16Array(src.length);
  let count = 0;
  for (let i = 0; i < src.length; i += 3) {
    if ((i & 1023) === 1023) yield;
    const a = ids[src[i]], b = ids[src[i + 1]], c = ids[src[i + 2]];
    if (a === b || b === c || a === c) continue;
    out[count++] = a;
    out[count++] = b;
    out[count++] = c;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', positions);
  g.setAttribute('normal', surface.getAttribute('normal'));
  g.setIndex(new BufferAttribute(out.slice(0, count), 1));
  g.boundingSphere = surface.boundingSphere;
  return g;
}

// The final sprigs disappear 100 m from the garden centre. Start the
// index reduction on the way out, in small slices over several frames.
export function selectHollowView(mesh, surface, lot, camera, sun) {
  const eye = camera.position;
  const d2 = (eye.x - lot.x) ** 2 + (eye.y - lot.y - 2) ** 2 + (eye.z - lot.z) ** 2;
  if (!surface.far && (surface.pending || d2 > (sun ? 42 : 90) ** 2)) {
    const work = surface.pending ??= distantGeometry(surface.intact);
    const until = performance.now() + .5;
    let step;
    do { step = work.next(); } while (!step.done && performance.now() < until);
    if (step.done) {
      surface.far = step.value;
      surface.pending = null;
    }
  }
  if (d2 < 100 ** 2) mesh.geometry = surface.intact;
  else if (surface.far && d2 >= 104 ** 2) mesh.geometry = surface.far;
  // The 512px sun map spans 128 metres. Reuse the intact hill's distant
  // indices for its shadow before the detailed turfed roof leaves view.
  // A shadow-only child keeps the colour draw and planting indices intact.
  if (!sun || !surface.far) return;
  if (!surface.caster && d2 >= 48 ** 2) {
    const caster = new Mesh(surface.far, mesh.material);
    caster.name = 'Hollow Inn sun silhouette';
    caster.castShadow = true;
    caster.intersectsFrustum = f => f === sun.getFrustum() && f.intersectsObject(caster);
    caster.raycast = () => {};
    mesh.add(caster);
    surface.caster = caster;
  }
  if (surface.caster) {
    if (d2 < 44 ** 2) surface.caster.visible = false;
    else if (d2 >= 48 ** 2) surface.caster.visible = true;
    mesh.castShadow = !surface.caster.visible;
  }
}
