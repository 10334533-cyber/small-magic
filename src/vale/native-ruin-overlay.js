import {
  BoxGeometry, BufferGeometry, CircleGeometry, Color, DynamicDrawUsage,
  Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cap, dome, drum, orb, wedge } from './buildings-kit.js';
import { unitHull } from './destruction-hull.js';

function batch(scene, mesh, geo, max) {
  const draw = new InstancedMesh(geo, mesh.material, max);
  draw.name = geo instanceof BoxGeometry ? 'Bellwater — native Earth and cut faces' : 'Bellwater — cut ' + geo.type;
  draw.castShadow = draw.receiveShadow = true;
  draw.frustumCulled = false;
  draw.visible = false;
  draw.count = 0;
  draw.instanceMatrix.setUsage(DynamicDrawUsage);
  const src = [mesh.instanceMatrix],
    dst = [draw.instanceMatrix];
  for (const attr of ['aLook', 'aTint', 'aClip', 'aCut', 'aRound']) {
    if (geo.hasAttribute('aTint') && attr === 'aLook') {
      // The shutter panels carry their own painted patina. Use the soft
      // mottled finish instead of projecting the fallback planks over it.
      geo.setAttribute(attr, new InstancedBufferAttribute(new Float32Array(max).fill(2), 1));
      continue;
    }
    if (attr === 'aTint' && geo.hasAttribute(attr)) continue;
    const from = mesh.geometry.attributes[attr];
    const to = new InstancedBufferAttribute(new Float32Array(max * from.itemSize), from.itemSize);
    to.setUsage(DynamicDrawUsage);
    geo.setAttribute(attr, to);
    src.push(from);
    dst.push(to);
  }
  scene.add(draw);
  function copy(k) {
    const n = draw.count++;
    for (let a = 0; a < src.length; a++) {
      const from = src[a].array,
        to = dst[a].array,
        width = src[a].itemSize;
      for (let j = 0; j < width; j++) to[n * width + j] = from[k * width + j];
    }
  }
  function flush() {
    draw.visible = draw.count > 0;
    if (!draw.visible) return;
    for (const attr of dst) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, draw.count * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
  return { draw, copy, flush };
}

// The intact observatory rests on a separate ceiling. Once cut, its
// hemisphere needs a downward-facing base of its own so the cap shader
// can see a back face from above, even after the ceiling falls away.
function closedDome() {
  const { radius, widthSegments } = dome.parameters;
  const base = new CircleGeometry(radius, widthSegments).rotateX(Math.PI / 2).translate(0, -0.5, 0);
  return mergeGeometries([dome, base]);
}

// Star's full-width shutters can't follow either half. Paint their lip and
// seams (angles from buildings-star.js) onto a single convex cut surface.
// Give each strip its own vertex tint; the underside stays dark metal.
function shutterDome() {
  const navy = 0x18263e, rim = 0x9ea493, seam = 0x526968;
  const bands = [[0.16, navy], [0.317, navy], [0.354, rim]];
  for (const [a, copper] of [[0.56, 0x77a596], [0.79, 0x68a49a], [1.02, 0x80a69b], [1.25, 0x6a9a94]]) {
    bands.push([a - 0.018, copper], [a, seam], [a + 0.018, rim]);
  }
  bands.push([1.41, 0x79a89c], [Math.PI / 2, 0x799e91]);
  const n = 16, color = new Color(), pos = [], normal = [], tint = [], indices = [];
  for (const side of [-1, 1]) {
    let start = 0;
    const face = (a, b, c) => side > 0 ? indices.push(a, b, c) : indices.push(a, c, b);
    for (const [end, paint] of bands) {
      // Traverse the arch from +Z to -Z, then close its base from -Z to
      // +Z with duplicate vertices for the sharp edge and downward normal.
      const pole = end === Math.PI / 2;
      for (let j = 0; j <= n + 2; j++) {
        const base = j > n, u = j === n + 2 ? 0 : Math.min(n, j) * Math.PI / n;
        color.setHex(base ? navy : paint);
        const k = pos.length / 3;
        for (const a of [start, end]) {
          const x = side * Math.sin(a), r = a === Math.PI / 2 ? 0 : Math.cos(a);
          const y = base ? 0 : r * Math.sin(u), z = r * Math.cos(u);
          pos.push(x / 2, y - 0.5, z / 2);
          if (base) normal.push(0, -1, 0);
          else normal.push(x, y / 2, z);
          tint.push(color.r, color.g, color.b);
        }
        if (j === 0 || j === n + 1) continue;
        if (!pole) face(k - 2, k - 1, k + 1);
        face(k - 2, k + 1, k);
      }
      start = end;
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  geo.normalizeNormals();
  geo.setAttribute('aTint', new Float32BufferAttribute(tint, 3));
  geo.setIndex(indices);
  return geo;
}

// Only active Earth pieces and clipped bodies use the native shader. Its
// back faces close the cut, so a split drum needs the actual closed cylinder,
// not its bounding box. unitHull caches the same plane array on every owner
// of a given shape, independent of scale, orientation or visual attachments.
export function createNativeOverlay(ctx, binding, earth, hidden, owners) {
  const { mesh, ids, halves } = binding;
  const splits = mesh.instanceMatrix.count - ids.length;
  const boxes = batch(ctx.scene, mesh, new BoxGeometry(), earth.length + 2 * splits);
  const batches = [boxes], shapes = new Map();
  for (const geometry of [drum, cap, orb, wedge, dome]) {
    const hull = unitHull(geometry);
    if (hull) shapes.set(hull, { geometry, count: 0, batch: null });
  }
  // Cleave splits a body at most once. Reserve only two slots per possible
  // owner, and allocate no additional buffers until a shape is actually cut.
  const shutters = { count: 0, batch: null };
  function shapeOf(part) {
    const shape = part?.hull && shapes.get(part.hull);
    return shape?.geometry === dome && part.group === 'star/observatory' ? shutters : shape;
  }
  for (const part of owners) {
    const shape = shapeOf(part);
    if (shape) shape.count++;
  }
  function cutBatch(k) {
    const shape = shapeOf(owners[k]);
    if (!shape) return boxes;
    if (!shape.batch) {
      // Native instances use [x, -z, y] and scale by [width, depth, height].
      const geo = shape === shutters ? shutterDome() : shape.geometry === dome ? closedDome() : shape.geometry.clone();
      geo.rotateX(Math.PI / 2);
      shape.batch = batch(ctx.scene, mesh, geo, 2 * Math.min(shape.count, splits));
      batches.push(shape.batch);
    }
    return shape.batch;
  }
  function onMap(k) {
    const pos = binding.pos,
      i = k * 3;
    return pos[i + 2] > -60 && !(pos[i] > 395 && pos[i + 2] < -18);
  }
  function update() {
    for (const b of batches) b.draw.count = 0;
    for (let i = 0; i < earth.length; i++) {
      const k = earth[i];
      if (onMap(k)) boxes.copy(k);
    }
    for (let i = 0; i < halves.length; i++) {
      const k = halves[i].src;
      if (hidden[k]) continue;
      const b = cutBatch(k);
      if (binding.isOwner[k] && onMap(k)) b.copy(k);
      b.copy(ids.length + i);
    }
    for (const b of batches) b.flush();
  }
  return {
    draw: boxes.draw,
    update,
    dispose() {
      for (const { draw } of batches) {
        ctx.scene.remove(draw);
        draw.geometry.dispose();
        draw.dispose();
      }
    },
  };
}
