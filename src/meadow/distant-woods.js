// Beyond the playable boundary trees share the meadow's two draw calls.
// Each gets a rigid transform in the upper rows of its existing part palette.
// No distant dynamic bodies or per-tree draw calls.
export function distantWoods({ data, tex, W }, first = 512) {
  const trees = [],
    flying = [];
  function add(x, y, z, h) {
    const id = first + trees.length;
    if (id >= W) throw Error('Far tree palette full');
    trees.push({ x, y, z, h, id, gone: false });
    data.set([x, y, z, 0], 4 * id);
    return id;
  }
  function sweep(p, r, dir, fx) {
    for (const tree of trees) {
      if (tree.gone) continue;
      const { x, y, z, h, id } = tree;
      const dx = x - p.x,
        dz = z - p.z;
      if (dx * dx + dz * dz + (y + h * 0.43 - p.y) ** 2 > r * r) continue;
      const side = Math.sign(dir.x * dz - dir.z * dx) || 1;
      const vx = dir.x * 0.62 - dir.z * side,
        vz = dir.z * 0.62 + dir.x * side;
      const norm = Math.hypot(vx, vz) || 1;
      Object.assign(tree, { gone: true, age: 0, nx: vx / norm, nz: vz / norm });
      flying.push(tree);
      for (let i = 0; i < 19; i++) {
        const dust = i % 4 === 0;
        fx.spawn({
          kind: dust ? 2 : 5,
          x,
          y: y + h * (0.3 + Math.random() * 0.64),
          z,
          vx: vx * 14 + Math.random() * 12 - 6,
          vy: 6 + Math.random() * 17,
          vz: vz * 14 + Math.random() * 12 - 6,
          size: dust ? [2, 10] : [0.39, 0.04],
          life: 1.8 + Math.random(),
          alpha: dust ? 0.43 : 1,
          colour: dust ? [0.37, 0.25, 0.48] : i % 2 ? [1.45, 0.26, 3.2] : [0.2, 0.14, 0.075],
          drag: 1.25,
          grav: dust ? 1 : 14,
        });
      }
    }
  }
  function update(dt) {
    if (!flying.length) return;
    for (let i = flying.length - 1; i >= 0; i--) {
      const tree = flying[i],
        { id, x, y, z, nx, nz } = tree;
      const u = (tree.age += dt),
        spin = (1.8 + (id % 7) * 0.12) * u,
        a = Math.sin(spin);
      data[id * 4 + 3] = Math.min(1, u * 1.48);
      data.set([x + nx * u * 19, y + u * (18 - 21 * u), z + nz * u * 19, 1], (W + id) * 4);
      data.set([nz * a, 0, -nx * a, Math.cos(spin)], (2 * W + id) * 4);
      if (u > 1.6) {
        data[(W + id) * 4 + 1] = -999;
        flying.splice(i, 1);
      }
    }
    tex.needsUpdate = true;
  }
  function reset() {
    flying.length = 0;
    for (const tree of trees)
      if (tree.gone) {
        tree.gone = false;
        data[4 * tree.id + 3] = data[(W + tree.id) * 4 + 3] = 0;
      }
    tex.needsUpdate = true;
  }
  return { trees, add, sweep, update, reset };
}
