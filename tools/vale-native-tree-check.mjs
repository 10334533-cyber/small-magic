// node --experimental-transform-types tools/vale-native-tree-check.mjs
// No renderer or GPU. Exercise the interfaces between plant placement,
// the native piece plan, the three-row tree poses and both draw passes.
import assert from 'node:assert/strict';
import * as T from 'three';
import { Builder, rotate } from '../src/physics/builder.ts';

globalThis.location = new URL('http://localhost/?sandbox');
const { createAir } = await import('../src/air.js');
const { createVegetation } = await import('../src/vale/vegetation.js');
const { attachTrees } = await import('../src/vale/vegetation-physics.js');
const { height, waterAt, pathAt } = await import('../src/vale/terrain.js');

const air = createAir(), scene = new T.Scene(), camera = new T.PerspectiveCamera(63, 16 / 9, 0.08, 1300);
air.rift = true;
let crater;
const world = {
  ground(x, z) {
    return height(x, z) - (crater && Math.hypot(x - crater.x, z - crater.z) < 0.3 ? crater.depth : 0);
  },
  trees: [null], parts: [null], colliders: [], waterAt, pathAt,
};
const ctx = { world, air, scene, camera, quality: 'low' };
const vegetation = ctx.vegetation = createVegetation(ctx);
const models = vegetation.treeModels;
const b = new Builder(), original = air.parts.tex;
attachTrees(b, ctx);
const { parts } = world;
const { data, tex, W } = air.parts;
assert.notEqual(tex, original);
assert.equal(air.uniforms.tParts.value, tex);
assert.equal(W, 4096);
assert.equal(tex.image.data, data);
assert.equal(data.length, 12 * W);
assert.equal(b.group, 'site');
assert.equal(parts[0], null);
assert.equal(parts.length, models.length * 3 + 1);
assert.equal(b.pieces.length, models.length * 2);
assert(models.length > 1000);
const close = (a, b) => assert(Math.abs(a - b) < 1e-5, a + ' != ' + b);
for (const m of models) {
  const t = m.tree;
  const [lower, upper, crown] = t.parts.map(id => parts[id]);
  assert.equal(t, world.trees[t.id]);
  assert.equal(upper.id, lower.id + 1);
  assert.equal(crown.id, lower.id + 2);
  assert.deepEqual(crown.c, upper.b);
  assert.equal(crown.piece, undefined);
  assert(t.clumps.every(c => c[4] === crown.id));
  assert.deepEqual(lower.a, [m.x, m.y, m.z]);
  assert.deepEqual(lower.b, upper.a);
  for (const p of [lower, upper]) {
    const body = b.pieces[p.piece];
    assert(body.manual && body.fixed && body.role === 'tree' && body.group === 'trees');
    for (const sign of [-1, 1]) {
      const [x, y, z] = sign < 0 ? p.a : p.b;
      const d = rotate(body.rot, [sign * body.size[0] * 0.5, 0, 0]);
      close(d[0] + body.pos[0], x);
      close(d[1] + body.pos[1], -z);
      close(d[2] + body.pos[2], y);
    }
  }
  for (const p of [lower, upper, crown]) {
    data.set(p.c, 4 * p.id);
    assert.equal(data[4 * (p.id + 2 * W) + 3], 1);
  }
}

// The same topology must survive a Cleave at each level. Each log is
// closed, no triangle shares vertices owned by different pose columns.
for (const kind of ['oak', 'apple', 'pine', 'poplar']) {
  const m = models.find(item => item.kind === kind);
  assert(m, kind);
  for (const batch of [...m.set.slice(0, 3), m.set[4]]) {
    const g = batch.geo, detail = g.attributes.detail;
    if (batch === m.set[4]) {
      assert(batch.triangles <= 104);
      for (let i = 0; i < detail.count; i++) assert.equal(detail.getX(i), 0);
    }
    const role = i => detail.getX(i) === 0 ? detail.getZ(i) : 0;
    const edges = new Map(), logs = new Set(), endFaces = new Set();
    // The end faces share positions with the bark, but not normals or UVs.
    const points = new Map(), welded = [];
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (!role(i)) continue;
      const key = [role(i), pos.getX(i), pos.getY(i), pos.getZ(i)].join(',');
      if (!points.has(key)) points.set(key, i);
      welded[i] = points.get(key);
      if (detail.getW(i) === 1) {
        assert(g.attributes.uv.getX(i) < 0);
        endFaces.add(role(i) * g.attributes.normal.getY(i));
      }
    }
    assert.equal(endFaces.size, 4);
    for (let k = 0; k < g.index.count; k += 3) {
      const tri = Array.from(g.index.array.subarray(k, k + 3));
      const id = role(tri[0]);
      assert(tri.every(i => role(i) === id));
      if (!id) continue;
      logs.add(id);
      for (let i = 0; i < 3; i++) {
        const a = welded[tri[i]], b = welded[tri[(i + 1) % 3]];
        const edge = Math.min(a, b) + '/' + Math.max(a, b);
        edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    }
    assert.deepEqual([...logs], [1, 2]);
    for (const n of edges.values()) assert.equal(n, 2);
  }
}
const target = models.find(m => !m.anchor && m.kind === 'oak' && m.tree.id > 1024);
const t = target.tree, home = [t.x, t.y, t.z], clumps = t.clumps.map(c => c.slice());
const mesh = target.set[0].mesh;
for (const [mat, shader] of [[mesh.material, T.ShaderLib.lambert], [mesh.customDepthMaterial, T.ShaderLib.depth]]) {
  const s = { ...shader, uniforms: {} };
  mat.onBeforeCompile(s);
  assert.equal(s.uniforms.tParts, air.uniforms.tParts);
  assert.equal(s.uniforms.tHeight, air.uniforms.tHeight);
  assert.match(s.vertexShader, /partAt\(part,iRoot.xyz/);
  assert.match(s.vertexShader, /riftTree(?:At)?\(transformed/);
  assert.equal((s.vertexShader.match(/uniform sampler2D tParts;/g) ?? []).length, 1);
  assert(!s.vertexShader.includes('uRiftRoots'));
}
camera.position.set(t.x, t.y + 3, t.z + 7);
camera.lookAt(t.x, t.y + 3, t.z);
vegetation.update(0);
assert.equal(target.tier, 0);
const state = () => target.batch.buffer.array.subarray(target.slot + 8, target.slot + 16);
for (const values of [[0.51, 0, 1, 0.3], [0.51, 0.6, 0, 0.2], [0, 0, 0, 0]]) {
  [t.burnt, t.frost, t.burning, t.shake] = values;
  world.treeChanged(t);
  vegetation.update(0);
  values.forEach((v, i) => close(state()[i], v));
}
assert.equal(state()[7], -t.id);
function pose(dx, dz, mode) {
  const down = mode !== 'stand';
  t.down = down;
  t.gone = mode === 'logs';
  t.x = home[0] + dx;
  t.z = home[2] + dz;
  t.clumps = t.gone ? [] : clumps.map(([x, y, z, r, p]) => [x + dx, y, z + dz, r, p]);
  for (const id of t.parts) {
    const [x, y, z] = parts[id].c;
    data.set([x + dx, t.gone && id === t.parts[2] ? -999 : y, z + dz, +down], 4 * (W + id));
    data[id * 4 + 3] = t.gone ? 1 : down ? 0.2 : 0;
  }
  tex.needsUpdate = true;
  vegetation.update(0.016);
  assert.equal(state()[6], down ? -t.parts[0] : 0);
  assert.equal(world.nearTrees(t.x, t.z).filter(x => x === t).length, 1);
  assert.equal(vegetation.destroyedIds().includes(t.id), down);
}
pose(180, -120, 'held');
assert.equal(target.tier, 2);
assert(!world.nearTrees(home[0], home[2]).includes(t));
const ray = (y, hit) => world.coverRay(
  { x: home[0] + 2, y: home[1] + t.h * y, z: home[2] },
  { x: -1, y: 0, z: 0 }, 3.75, hit,
);
assert(!vegetation.blocked(home[0], home[2], 0.1));
assert.equal(ray(0.17), null);
data[4 * (W + t.parts[0]) + 3] = 0;
tex.needsUpdate = true;
vegetation.update(0.01);
assert.equal(t.stump, 1);
assert(vegetation.blocked(home[0], home[2], 0.1));
const hit = {};
assert(ray(0.17, hit) > 0);
assert.equal(hit.tree, null);
assert.equal(ray(0.48), null);
data[4 * (W + t.parts[1]) + 3] = 0;
tex.needsUpdate = true;
vegetation.update(0.01);
assert.equal(t.stump, 2);
assert(ray(0.48) > 0);
pose(180, -120, 'held');
assert.equal(t.stump, 0);
assert(!vegetation.blocked(home[0], home[2], 0.1));
t.burning = 1;
world.treeChanged(t);
assert.equal(state()[2], 1);
pose(-2, 0, 'held');
assert.equal(target.tier, 0);
pose(-2, 0, 'logs');
assert.equal(target.tier, 2);
function verifyLogTier(tier) {
  vegetation.update(0.01);
  assert.equal(target.tier, tier);
  assert.equal(target.batch.mesh.castShadow, tier === 4);
  assert(!vegetation.blocked(home[0], home[2], 0.1));
  assert.equal(ray(0.17), null);
  let copies = 0;
  for (const b of target.set) {
    for (let i = 0; i < b.count; i++) {
      if (b.geo.attributes.iFall.getW(i) === -t.id) copies++;
    }
  }
  assert.equal(copies, 1);
}
verifyLogTier(2);
ctx.quality = 'medium';
verifyLogTier(4);
ctx.quality = 'high';
verifyLogTier(4);
const trunk0 = 4 * (W + t.parts[0]);
data[trunk0] = data[trunk0 + 4] = home[0] + 120;
tex.needsUpdate = true;
verifyLogTier(2);
data[trunk0 + 4] = home[0];
tex.needsUpdate = true;
verifyLogTier(4);
vegetation.update(9);
verifyLogTier(2);
ctx.quality = 'low';
pose(0, 0, 'stand');
assert.deepEqual(t.clumps, clumps);
assert.equal(target.collider.tree, t);
assert(ray(0.17, hit) > 0);
assert.equal(hit.tree, t);
assert.equal(vegetation.blast(t, 6, 2), 0);

let falls = 0;
ctx.ruin = { treeFall(tree, dx, dz) {
  assert.equal(t, tree);
  assert(Math.hypot(dx, dz) > 0);
  falls++;
} };
crater = { x: t.x, z: t.z, depth: 0.14 };
vegetation.groundChanged(t.x, t.z, 1);
assert.equal(falls, 0);
crater.depth = 0.75;
vegetation.groundChanged(t.x, t.z, 1);
assert.equal(falls, 1);
assert.equal(t.y, home[1]);
vegetation.groundChanged(t.x, t.z, 1, 1, true);
assert.equal(falls, 1);
crater = null;
vegetation.groundChanged(t.x, t.z, 1, 1, true);

// Purple can sweep several groups, reuse an expired gap, reset mid-flight
// and saturate all available slots without altering a physical pose.
const fixed = data.slice(0, 4 * parts.length);
const sky = vegetation.skyline;
let spawned = 0;
const sweep = (m, r = 0.1) => vegetation.sweep({ x: m.x, y: m.y + 0.43 * m.h, z: m.z }, r,
  { x: 1, z: 0 }, { spawn() { spawned++; } });
sweep(sky[0]);
vegetation.update(1);
assert.equal(vegetation.skylineRevision, 0);
sweep(sky[1]);
vegetation.update(0.7);
assert(sky[0].hide);
assert.equal(sky[1].part + 2, parts.length + 1);
sweep(sky[2]);
assert.equal(sky[2].part + 2, parts.length);
assert(spawned >= 3 * 19);
vegetation.reset();
assert(sky.every(m => !m.hide && !m.part));
sweep(sky[0], 1500);
vegetation.update(0.016);
assert.equal(sky.filter(m => m.part > 0).length, W - parts.length);
assert.deepEqual(data.subarray(0, fixed.length), fixed);
vegetation.update(2);
assert(sky.every(m => m.hide));
assert.equal(vegetation.skylineRevision, 1);
vegetation.reset();
assert(sky.every(m => !m.hide && !m.part));
assert.equal(vegetation.skylineRevision, 2);

pose(150, 80, 'logs');
vegetation.useFallback();
vegetation.useFallback();
assert.deepEqual([t.x, t.y, t.z], home);
assert(t.clumps.length === clumps.length && t.clumps.every(c => c[4] === 0));
assert.equal(t.parts.length, 0);
assert.equal(parts.length, 1);
assert.equal(vegetation.applyBreaks([t.id], { x: t.x - 5, z: t.z }), 1);
close(target.dirX, 1);
close(target.dirZ, 0);
assert(t.down && t.gone);
vegetation.restoreDestroyed([]);
assert(!t.down && !t.gone);
assert(t.clumps.length);
vegetation.dispose();
assert.equal(scene.children.length, 0);
assert.equal(world.trees.length, 1);
assert.equal(world.colliders.length, 0);
assert.equal(world.nearTrees, undefined);
tex.dispose();
console.log('Native woodland CPU checks passed', {
  trees: models.length, bodies: b.pieces.length, poseColumns: W, skyline: sky.length,
  longest: Math.max(...b.pieces.map(p => p.size[0])).toFixed(2),
});
