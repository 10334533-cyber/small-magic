// Classic meadow, fixed mobile fight preset only. Keep the full mobile leaf prefix
// on every breakable tree and every solid triangle. Spatial batches let Three reject
// off-camera woods with the correct frustum for both camera and shadow pass.
import * as THREE from 'three';

export function fightWoods(parent, solids, leaves, trees, grade, parts) {
  leaves.userData.less(grade.leaves);
  const moving = [], p = new THREE.Vector3();
  function batch(source, cards) {
    const g = source.geometry, a = g.attributes;
    const count = cards ? g.instanceCount : a.position.count;
    const bins = new Map();
    for (let i = 0; i < count; i += cards ? 1 : 3) {
      p.fromBufferAttribute(cards ? a.offset : a.position, i);
      // The arena sits in the middle of the woods. Split each ring into
      // wedges so turning away from one hillside skips most of its trees.
      // Group breakable trees by their roots, keeping all parts together.
      const tree = trees[a.tree.getX(i)];
      const { x, z } = tree || p;
      const ring = tree ? 0 : x*x + z*z < 160*160 ? 1 : 2;
      const part = a.part.getX(i);
      if (cards && !tree && !part) {
        // Beyond the arena (100–340 m) preserve each round crown's body
        // and every pine tip. Thin only the overlapping pine interiors
        // and the tiny detail cards. The shuffled order gives even cover.
        const body = a.dabB.getZ(i) > 1.5;
        const pine = body && a.dabS.getY(i) < .5 * a.dabS.getX(i);
        if (pine && a.dabC.getW(i) < .89 && i % 5 !== 0) continue;
        if (!body && i % 100 >= (ring === 1 ? 41 : 24)) continue;
        if (pine || !body) {
          const size = pine ? 1.14 : 1.10;
          a.dabS.setXY(i, a.dabS.getX(i) * size, a.dabS.getY(i) * size);
        }
      }
      const sectors = tree ? 6 : 10;
      const slice = Math.floor(Math.atan2(z, x) * sectors / (2 * Math.PI));
      const key = ring * 16 + (slice + sectors) % sectors;
      let bin = bins.get(key);
      if (!bin) {
        bin = { ids: [], box: new THREE.Box3(), flags: new Set(), margin: 0 };
        bins.set(key, bin);
      }
      bin.box.expandByPoint(p);
      if (part) bin.flags.add((parts.W + part) * 4 + 3);
      bin.ids.push(i);
      if (cards) {
        // A card is camera-facing and moves in the wind, gusts and singularity.
        const size = a.dabB.getZ(i) > 1.5 ? 1 : grade.leafSize;
        const width = a.dabS.getX(i), height = a.dabS.getY(i);
        bin.margin = Math.max(bin.margin, Math.sqrt(width*width + height*height) * size + 4);
      } else {
        bin.ids.push(i+1, i+2);
        bin.box.expandByPoint(p.fromBufferAttribute(a.position, i+1));
        bin.box.expandByPoint(p.fromBufferAttribute(a.position, i+2));
      }
    }
    for (const { ids, box, flags, margin } of bins.values()) {
      let geo;
      if (cards) {
        geo = new THREE.InstancedBufferGeometry();
        geo.setIndex(g.index);
        geo.instanceCount = ids.length;
        for (const [name, attr] of Object.entries(a)) {
          if (!attr.isInstancedBufferAttribute) { geo.setAttribute(name, attr); continue; }
          const n = attr.itemSize, data = new Float32Array(ids.length * n);
          for (let j = 0; j < ids.length; j++)
            for (let k = 0; k < n; k++) data[j*n + k] = attr.array[ids[j]*n + k];
          geo.setAttribute(name, new THREE.InstancedBufferAttribute(data, n));
        }
      } else {
        // The single large buffer remains shared by all rock/trunk batches.
        geo = new THREE.BufferGeometry();
        for (const [name, attr] of Object.entries(a)) geo.setAttribute(name, attr);
        geo.setIndex(ids);
      }
      geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      geo.boundingSphere.radius += margin;
      const mesh = new THREE.Mesh(geo, source.material);
      mesh.customDepthMaterial = source.customDepthMaterial;
      mesh.castShadow = cards ? Boolean(grade.leafShadow) : source.castShadow;
      mesh.receiveShadow = source.receiveShadow;
      parent.add(mesh);
      if (flags.size) moving.push({ mesh, flags: [...flags] });
    }
    // Only the fixed prefix can ever be drawn here. Free the full leaf bank.
    if (cards) for (const [name, attr] of Object.entries(a))
      if (attr.isInstancedBufferAttribute) g.deleteAttribute(name);
  }
  batch(solids, false);
  batch(leaves, true);
  let version = -1;
  return {
    update() {
      // Same flag as partAt() in air.js. A shard can fly anywhere, so never
      // cull against its rest position while any part in the batch is loose.
      if (parts.tex.version === version) return;
      version = parts.tex.version;
      for (const { mesh, flags } of moving)
        mesh.frustumCulled = !flags.some(i => parts.data[i] >= .5);
    },
  };
}
