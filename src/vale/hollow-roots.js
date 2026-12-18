// A contour quad meets one lattice column. Its vertices start at most one
// grid step from it. Two 70% smoothing passes add at most 1.4 steps, so
// a root rounded to the nearest column can only touch quads within ±2.
// Each quad depends on corners within ±3 (the same two neighbour passes).
// Cache the union of those owners in a ±5 square, once per hill grade.
function dependencies(sites, grid) {
  const { owners, nx, step, x0, z0 } = grid;
  const where = new Uint16Array(sites.length), masks = new Uint8Array(sites.length);
  const nz = owners.length / nx;
  for (let i = 0; i < sites.length; i++) {
    const x = Math.round((sites[i].x - x0) / step);
    const z = Math.round((sites[i].z - z0) / step);
    where[i] = z * nx + x;
    const lo = Math.max(0, x - 5), hi = Math.min(nx - 1, x + 5);
    let mask = 0;
    for (let row = Math.max(0, z - 5); row <= Math.min(nz - 1, z + 5); row++) {
      const start = row * nx;
      for (let k = start + lo; k <= start + hi; k++) mask |= owners[k];
    }
    masks[i] = mask;
  }
  return { owners, where, masks, touched: new Uint8Array(owners.length), intact: new Float64Array(3 * sites.length) };
}

// Project onto the highest upward face, in original triangle order. Keep
// doubles until the garden packs its instance attributes. This also serves
// the independent porch mesh, which has no contour metadata.
export function roots(sites) {
  const heads = new Int32Array(128 * 128), next = new Int32Array(sites.length);
  let cache;
  return function anchor(surface) {
    if (!surface) {
      for (const q of sites) q.y = -Infinity;
      return;
    }
    const grid = surface.userData.roots;
    if (cache && cache.owners !== grid?.owners) cache = undefined;
    const first = !cache && grid?.alive === 63;
    if (first) cache = dependencies(sites, grid);
    const missing = cache && !first ? 63 ^ grid.alive : 63;
    const touched = cache?.touched;
    touched?.fill(0);
    heads.fill(-1);
    let pending = 0;
    for (let i = 0; i < sites.length; i++) {
      const q = sites[i];
      if (cache) {
        if (q.owner?.broken) continue;
        const a = cache.intact;
        q.y = a[3*i]; q.dx = a[3*i+1]; q.dz = a[3*i+2];
        if (!(cache.masks[i] & missing) && !first) continue;
        const k = cache.where[i], row = grid.nx;
        for (let j = k - 2*row; j <= k + 2*row; j += row) {
          touched[j-2] = touched[j-1] = touched[j] = touched[j+1] = touched[j+2] = 1;
        }
      }
      q.y = -Infinity;
      const k = (Math.floor(q.x*2)+64)*128 + Math.floor(q.z*2)+64;
      next[i] = heads[k];
      heads[k] = i;
      pending++;
    }
    if (!pending) return;
    const tri = surface.index.array, p = surface.attributes.position.array;
    for (let j = 0; j < tri.length; j += 3) {
      // Both triangles of a contour quad start at the same packed cell.
      if (touched && !touched[(grid.cells[tri[j]] >>> 4) % touched.length]) {
        j += 3;
        continue;
      }
      const a=3*tri[j], b=3*tri[j+1], d=3*tri[j+2];
      const x=p[a], y=p[a+1], z=p[a+2];
      const u=p[b]-x, v=p[b+1]-y, w=p[b+2]-z;
      const s=p[d]-x, t=p[d+1]-y, r=p[d+2]-z;
      const det=u*r-s*w;
      if (det >= -.000001) continue;
      const lo=Math.floor(Math.min(x,x+u,x+s)*2), hi=Math.floor(Math.max(x,x+u,x+s)*2);
      const near=Math.floor(Math.min(z,z+w,z+r)*2), far=Math.floor(Math.max(z,z+w,z+r)*2);
      for (let i=lo; i<=hi; i++) for (let k=near; k<=far; k++) {
        for (let n=heads[(i+64)*128+k+64]; n>=0; n=next[n]) {
          const q = sites[n];
          const du=((q.x-x)*r-(q.z-z)*s)/det, dv=((q.z-z)*u-(q.x-x)*w)/det;
          if (du<0 || dv<0 || du+dv>1) continue;
          const h=y+du*v+dv*t;
          if (h<=q.y) continue;
          q.y=h;
          q.dx=(v*r-w*t)/det;
          q.dz=(u*t-v*s)/det;
        }
      }
    }
    // If the tier changed mid-breach there is no intact reference yet.
    // Project all roots until the first repair supplies it.
    if (first) {
      const a = cache.intact;
      for (let i=0; i<sites.length; i++) {
        a[3*i]=sites[i].y; a[3*i+1]=sites[i].dx; a[3*i+2]=sites[i].dz;
      }
    }
  };
}
