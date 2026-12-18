import * as T from 'three';
import { frame, len, lerp3, norm, sub, overlapDepth } from '../physics/builder.ts';
import { stems, stemJoint } from './vegetation-models.js';

// The ordinary meadow fits into 1,024 columns. Keep a single table shared
// by ruin, colour and depth for the larger forest. This is done once before
// ruin reads its stride. Reuse the uniform object for already bound materials.
function partTable(air, count) {
  const table = air?.parts;
  if (!table || table.W >= count) return table;
  const W = 2 ** Math.ceil(Math.log2(count));
  const data = new Float32Array(12 * W);
  for (let i = 0; i < W; i++) data[4 * (2 * W + i) + 3] = 1;
  for (let j = 0; j < 3; j++)
    data.set(table.data.subarray(4 * j * table.W, 4 * (j + 1) * table.W), 4 * j * W);
  const tex = new T.DataTexture(data, W, 3, T.RGBAFormat, T.FloatType);
  tex.magFilter = tex.minFilter = T.NearestFilter;
  tex.needsUpdate = true;
  table.tex.dispose();
  air.uniforms.tParts.value = tex;
  return Object.assign(table, { W, data, tex });
}

// As in Meadow, each trunk segment starts fixed, but is NOT welded to
// terrain. Ruin parks it while a tree falls or is carried, and releases
// it as a timber body when the crown shatters. The third part carries
// all the crown's clusters and branches and never needs a physics body.
export function attachTrees(builder, ctx) {
  const { world, vegetation, air } = ctx;
  const models = vegetation?.treeModels;
  if (!models?.length) return;
  const parts = (world.parts ??= []);
  parts.length = 1;
  parts[0] = null;
  const oldGroup = builder.group;
  const structureEnd = builder.pieces.length;
  builder.group = 'trees';
  const physics = ([x, y, z]) => [x, -z, y];
  for (const m of models) {
    const t = m.tree, points = stems[m.kind], joint = stemJoint[m.kind];
    const cs = Math.cos(m.yaw), sn = Math.sin(m.yaw);
    const locate = ([u, v, w]) => [
      m.x + m.r * (cs * u + sn * w * m.width),
      m.y + m.h * Math.max(0, v),
      m.z + m.r * (cs * w * m.width - sn * u),
    ];
    const foot = locate(points[0]), elbow = locate(points[joint]), tip = locate(points.at(-1));
    t.parts.length = 0;
    const trunk = (a, b, r) => {
      const id = parts.length, pa = physics(a), pb = physics(b), axis = sub(pb, pa), w = 1.8 * r;
      const piece = builder.box('timber', lerp3(pa, pb, 0.5), [len(axis), w, w], {
        rot: frame(norm(axis)), manual: true, fixed: true, role: 'tree',
      });
      // A handful of authored trees are part of a building. In particular
      // the Hollow Inn is built around a live oak. Suppress contacts only
      // where wood actually passes through the original structure. Never
      // add a weld that could prop it up when the oak is taken away.
      if (m.anchor && builder.overlaps) {
        const p = builder.pieces[piece];
        for (let i = 0; i < structureEnd; i++) {
          const s = builder.pieces[i];
          if (s.fixed || Math.abs(p.pos[0] - s.pos[0]) > s.size[0] + s.size[1] + s.size[2] + 2) continue;
          if (overlapDepth(p, s) > 0.001) builder.overlaps.push({ a: i, b: piece });
        }
      }
      parts.push({ id, tree: t.id, kind: 'trunk', a, b, c: lerp3(a, b, 0.5), r, piece });
      t.parts.push(id);
    };
    trunk(foot, elbow, m.trunk);
    trunk(elbow, tip, points[joint][3] * m.r * 0.79);
    const id = parts.length;
    // The crown shares the leader's side of every Cleave plane, including
    // a high cut that leaves both timber centres below it.
    parts.push({ id, tree: t.id, kind: 'bough', c: tip });
    t.parts.push(id);
    for (const c of t.clumps) c[4] = id;
  }
  builder.group = oldGroup;
  // Only trees actually being swept need a skyline pose. Reserving the
  // whole horizon would double the upload for every ordinary tree fall.
  const table = partTable(air, parts.length + Math.min(384, vegetation.skyline?.length ?? 0));
  if (table) vegetation.bindNative?.(table);
}
