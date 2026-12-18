// Static AVBD terrain. Logical tile edges stay on the native digging
// grid even when the collision surface tilts to follow the hillside.
import { BOUNDS } from './layout.js';

const CELL = 4;
const { x0, x1, z0, z1 } = BOUNDS;
const cols = (x1 - x0) / CELL;
const rows = (z1 - z0) / CELL;
const col = x => Math.max(0, Math.min(cols - 1, Math.floor((x - x0) / CELL)));
const row = z => Math.max(0, Math.min(rows - 1, Math.floor((z - z0) / CELL)));

export function addGround(builder, ground, owners) {
  const tiles = new Int32Array(cols * rows).fill(-1);
  // The outer hills use broad tiles. Under streets, buildings and jetties,
  // split once, then once more on a slope or along a riverbank.
  for (const p of owners) {
    const i1 = col(p.x + p.px + 1), j1 = row(p.z + p.pz + 1);
    for (let j = row(p.z - p.pz - 1); j <= j1; j++)
      for (let i = col(p.x - p.px - 1); i <= i1; i++) tiles[j * cols + i] = -2;
  }
  const samples = new Float64Array(9);
  function square(i, j, n) {
    const size = n * CELL, x = x0 + i * CELL, z = z0 + j * CELL;
    let occupied = false;
    for (let r = 0; r < n && !occupied; r++)
      for (let c = 0; c < n; c++) if (tiles[(j + r) * cols + i + c] === -2) { occupied = true; break; }
    let low = Infinity, high = -Infinity, gx = 0, gz = 0;
    if (n !== 4 || !occupied) {
      // Fit a plane to the nine samples. Limit the grade of steep cliff
      // faces so that their uphill edges cannot cross a neighbouring lot.
      for (let v = -1, k = 0; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        const h = samples[k++] = ground(x + (u+1)*size/2, z + (v+1)*size/2);
        gx += u*h;
        gz += v*h;
      }
      const scale = Math.max(size*3, Math.hypot(gx,gz));
      gx /= scale;
      gz /= scale;
      for (let v = -1, k = 0; v <= 1; v++) for (let u = -1; u <= 1; u++) {
        const residual = samples[k++] - (gx*u + gz*v)*size/2;
        low = Math.min(low, residual);
        high = Math.max(high, residual);
      }
    }
    if (occupied && (n === 4 || (n === 2 && high - low > .48))) {
      const half = n / 2;
      square(i, j, half);
      square(i + half, j, half);
      square(i, j + half, half);
      square(i + half, j + half, half);
      return;
    }
    // Rotate +Z onto the fitted normal. Expand each tangent by the
    // projection required to cover all four original horizontal corners.
    // The upper surface stays below the lowest sampled residual.
    const top = low - .055, nz = 1 / Math.hypot(gx, gz, 1), nx = -gx*nz, ny = gz*nz;
    const q = Math.sqrt(2*(1+nz)), half = 1.1;
    const fit = (Math.abs(nx) + Math.abs(ny)) / (nz*(1+nz));
    const sx = size * (1 + Math.abs(nx)*fit), sy = size * (1 + Math.abs(ny)*fit);
    const id = builder.box('ground', [x + size/2 - nx*half, -z - size/2 - ny*half, top - nz*half], [sx, sy, 2*half], {
      fixed: true, manual: true, group: 'ground', role: 'ground', rot: [-ny/q, nx/q, 0, (1+nz)/q],
    });
    builder.pieces[id].bankBounds = { x0:x, x1:x+size, z0:z, z1:z+size, top, gx, gz };
    for (let r = 0; r < n; r++) tiles.fill(id, (j + r) * cols + i, (j + r) * cols + i + n);
  }
  for (let j = 0; j < rows; j += 4) for (let i = 0; i < cols; i += 4) square(i, j, 4);

  // Debris that falls through a hole comes to rest. Keep this well clear of
  // the native spell pools stored outside the playable bounds.
  builder.span('ground', [x0 - 20, -z1 - 20, -16], [x1 + 20, -z0 + 20, -14], {
    fixed: true, manual: true, group: 'ground', role: 'bedrock',
  });
  return (x, z) => tiles[row(z) * cols + col(x)];
}
