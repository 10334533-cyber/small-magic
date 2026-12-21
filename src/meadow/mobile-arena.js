import * as THREE from 'three';

const CELLS = 16, STRIDE = 4;

// Distant smooth tiles can use 2 m cells. Keep every half-metre sample
// along all four edges, so the two resolutions always agree at a seam.
function coarseIndex() {
  const row = CELLS + 1, indices = [];
  function fan(center, a, step, boundary) {
    const d = boundary ? 1 : STRIDE;
    for (let i = 0; i < STRIDE; i += d) indices.push(center, a + i * step, a + (i + d) * step);
  }
  for (let y = 0; y < CELLS; y += STRIDE) for (let x = 0; x < CELLS; x += STRIDE) {
    const a = y * row + x, b = a + STRIDE * (row + 1), c = (a + b) / 2;
    fan(c, a, row, x === 0);
    fan(c, b - STRIDE, 1, y + STRIDE === CELLS);
    fan(c, b, -row, x + STRIDE === CELLS);
    fan(c, a + STRIDE, -1, y === 0);
  }
  return indices;
}

// All vertices of both meshes must be within 5 cm of a common plane in
// each coarse cell. This bounds the change at any point to at most 10 cm.
function smoothTile(h, n, x, y) {
  if (x + CELLS >= n || y + CELLS >= n) return false;
  for (let i = y; i < y + CELLS; i += STRIDE) for (let j = x; j < x + CELLS; j += STRIDE) {
    const k = i * n + j, a = h[k];
    const dx = (h[k + STRIDE] - a) / STRIDE, dz = (h[k + STRIDE * n] - a) / STRIDE;
    for (let z = 0; z <= STRIDE; z++) for (let u = 0; u <= STRIDE; u++) {
      if (Math.abs(h[k + z * n + u] - (a + dx * u + dz * z)) > .05) return false;
    }
  }
  return true;
}

// Only visible tile origins are uploaded, never vertices or indices.
export function fightLand(map, n, madeAt, terrain) {
  const step = map.size / n, size = CELLS * step;
  const template = new THREE.PlaneGeometry(size, size, CELLS, CELLS).rotateX(-Math.PI / 2);
  const tiles = [];
  for (let y = 0; y < n - 1; y += CELLS) for (let x = 0; x < n - 1; x += CELLS) {
    const x0 = map.x0 + (x + .5) * step, z0 = map.z0 + (y + .5) * step;
    let lo = Infinity, hi = -Infinity;
    for (let i = y; i <= Math.min(n - 1, y + CELLS); i++) {
      for (let j = x; j <= Math.min(n - 1, x + CELLS); j++) {
        const h = madeAt[i * n + j];
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      }
    }
    tiles.push({ x: x0 + size / 2, z: z0 + size / 2, lo, hi, smooth: smoothTile(madeAt, n, x, y), edited: false });
  }
  function batch(index) {
    const mesh = new THREE.InstancedBufferGeometry();
    mesh.setAttribute('position', template.attributes.position);
    mesh.setAttribute('normal', template.attributes.normal);
    mesh.setIndex(index);
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(2 * tiles.length), 2).setUsage(THREE.DynamicDrawUsage);
    mesh.setAttribute('aTile', attr);
    mesh.instanceCount = 0;
    return mesh;
  }
  const mesh = batch(template.index), far = batch(coarseIndex());
  // Never simplify a crater, lifted earth or a cut. Retain full geometry
  // on its neighbours up to the next texel, including shared edge samples.
  function dirty(bounds) {
    const r = size / 2 + step;
    for (const tile of tiles) {
      if (!terrain.dugAny) tile.edited = false;
      else if (!bounds || (tile.x + r >= bounds[0] && tile.z + r >= bounds[1] &&
                           tile.x - r <= bounds[2] && tile.z - r <= bounds[3])) tile.edited = true;
    }
  }
  const box = new THREE.Box3();
  function update(frustum, eye) {
    let changed = false, farChanged = false;
    mesh.instanceCount = far.instanceCount = 0;
    for (const { x, z, lo, hi, smooth, edited } of tiles) {
      const extra = edited ? 64 : .1;
      box.min.set(x - size / 2, lo - extra, z - size / 2);
      box.max.set(x + size / 2, hi + extra, z + size / 2);
      if (frustum && !frustum.intersectsBox(box)) continue;
      const coarse = frustum && smooth && !edited && (eye.x - x) ** 2 + (eye.z - z) ** 2 > 44 ** 2;
      const g = coarse ? far : mesh;
      const a = g.attributes.aTile, i = g.instanceCount++;
      if (a.getX(i) === x && a.getY(i) === z) continue;
      a.setXY(i, x, z);
      if (coarse) farChanged = true;
      else changed = true;
    }
    if (changed) mesh.attributes.aTile.needsUpdate = true;
    if (farChanged) far.attributes.aTile.needsUpdate = true;
  }
  // Match the exact texture lattice without evaluating the procedural
  // height function five times for each grass patch on the phone.
  const cell = a => Math.max(0, Math.min(n - 1, Math.floor(a / step)));
  function height(x, z) {
    const k = cell(z - map.z0) * n + cell(x - map.x0);
    return madeAt[k] + terrain.dugMap[k];
  }
  return { mesh, far, update, dirty, height };
}

// Six metres between vertices as before through the last tree at 344 m.
// Beyond the woods, keep the same extent with wider cells under the mist.
export function fightHorizon() {
  const g = new THREE.PlaneGeometry(162, 162, 162, 162).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const map = x => x * 6 + Math.sign(x) * Math.max(0, Math.abs(x) - 58) * 18;
  for (let i = 0; i < p.count; i++) {
    p.setX(i, map(p.getX(i)));
    p.setZ(i, map(p.getZ(i)));
  }
  return g;
}
