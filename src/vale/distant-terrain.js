import * as THREE from 'three';
import { height } from './terrain.js';

// A distant 4m patch has an extra row of half-metre samples on every
// edge. Where two of these patches meet, retain the patch centres, but
// prune nearly collinear samples on both sides of the shared line. The
// attribute still points to the live height texture after every spell.
export function distantTerrain(tiles, template, width) {
  const side = Math.sqrt(tiles.length), half = width / 2;
  const p = template.attributes.position, faces = template.index.array;
  const edges = [[], [], [], []], body = [];
  // Split the template once. Each fan is stored as a series of triangles
  // [centre, previous, next] with its shared endpoints in winding order.
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2];
    const which = p.getX(b) === p.getX(c) && Math.abs(p.getX(b)) === half ? (p.getX(b) < 0 ? 0 : 1)
      : p.getZ(b) === p.getZ(c) && Math.abs(p.getZ(b)) === half ? (p.getZ(b) < 0 ? 2 : 3) : -1;
    (which < 0 ? body : edges[which]).push(a, b, c);
  }
  const local = new Uint16Array(p.count);
  // Only tile borders share vertices. A small row/column table welds all
  // 100 patches into a single 16-bit draw. Reserve zero for empty entries.
  const pitch = width * 2, length = side * pitch + 1;
  const ox = tiles[0].centre.x - half, oz = tiles[0].centre.z - half;
  const seams = new Uint16Array(2 * (side + 1) * length);
  const vertices = new Float32Array(65535 * 3), elevations = new Float32Array(65535);
  let next = 1;
  function vertex(x, z) {
    const i = (x - ox) * 2, j = (z - oz) * 2;
    const seam = i % pitch === 0 ? i / pitch * length + j
      : j % pitch === 0 ? (j / pitch + side + 1) * length + i : -1;
    if (seam >= 0 && seams[seam]) return seams[seam];
    const id = next++;
    vertices[id * 3] = x;
    vertices[id * 3 + 2] = z;
    if (seam >= 0) {
      seams[seam] = id;
      elevations[id] = height(x, z);
    }
    return id;
  }
  function mapIndices(source) {
    const indices = new Uint16Array(source.length);
    for (let i = 0; i < indices.length; i++) indices[i] = local[source[i]];
    return indices;
  }
  function strip(edge) {
    const full = mapIndices(edge);
    const reduced = [];
    for (let i = 0; i < full.length; i += 24) {
      const a = full[i], start = full[i + 1], end = full[i + 23];
      // Keep pronounced bends and banks at full detail. The published
      // height field is immutable; both neighbours see the same bound.
      let step = 8;
      for (let k = 1; k < 8; k++) {
        const y = (elevations[start] * (8 - k) + elevations[end] * k) / 8;
        if (Math.abs(elevations[full[i + 3*k - 1]] - y) > .09) { step = 1; break; }
      }
      for (let k = 0; k < 8; k += step) {
        reduced.push(a, full[i + 3*k + 1], full[i + 3*(k+step) - 1]);
      }
    }
    return { full, reduced: new Uint16Array(reduced) };
  }

  const pieces = tiles.map(({centre}, index) => {
    for (let i = 0; i < local.length; i++) local[i] = vertex(centre.x + p.getX(i), centre.z + p.getZ(i));
    const x = index % side;
    return {
      core: mapIndices(body), edges: edges.map(strip),
      adjacent: [x ? index - 1 : -1, x < side-1 ? index + 1 : -1, index - side, index + side],
    };
  });
  // Future layouts exceeding 16-bit indices can keep the instanced grid.
  if (next > 65535) return null;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices.subarray(0, next * 3), 3));
  const normals = new Int8Array(next * 3);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 127;
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true));
  geometry.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(2), 2));
  const index = new THREE.BufferAttribute(new Uint16Array(faces.length * tiles.length), 1);
  index.setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(index);
  geometry.setDrawRange(0, 0);
  geometry.instanceCount = 1;
  // Normally only the camera moves. Upload the visible prefix only when
  // a patch enters/leaves the view or one of its edge choices changes.
  const coarse = new Uint8Array(tiles.length), visible = new Uint8Array(tiles.length);
  let dirty = false, count = 0;
  function append(data) { index.array.set(data, count); count += data.length; }
  return {
    geometry,
    mark(i, draw, simplify) {
      if (visible[i] !== +draw || coarse[i] !== +simplify) dirty = true;
      visible[i] = +draw;
      coarse[i] = +simplify;
    },
    flush() {
      if (!dirty) return;
      count = 0;
      for (let i = 0; i < pieces.length; i++) {
        if (!visible[i]) continue;
        const p = pieces[i];
        append(p.core);
        for (let e = 0; e < 4; e++) {
          const edge = p.edges[e];
          append(coarse[i] && coarse[p.adjacent[e]] ? edge.reduced : edge.full);
        }
      }
      geometry.setDrawRange(0, count);
      index.clearUpdateRanges();
      if (count) index.addUpdateRange(0, count);
      index.needsUpdate = true;
      dirty = false;
    },
  };
}
