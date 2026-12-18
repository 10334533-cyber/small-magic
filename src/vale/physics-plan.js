// Convert the same finalized, deterministic solid graph that the player
// walks on. Its detail meshes have already resolved to their physical owners.
// There is no second authoring pass and no body for each decorative mesh.
import { Builder, overlapDepth, rotate } from '../physics/builder.ts';
import { MATS } from '../physics/materials.ts';
import { addGround } from './physics-plan-ground.js';

const material = {
  wood: 'timber', log: 'timber', panel: 'board', plank: 'board',
  brick: 'brick', plaster: 'plaster', stone: 'stone', cobble: 'stone',
  tile: 'tile', slate: 'tile', glass: 'glass', leaded: 'glass', metal: 'steel',
  // Turf, canvas, and thatch are carried on light roof boards. The earth
  // material itself is reserved for the reusable native spell debris.
  grass: 'board', cloth: 'board', thatch: 'board',
};
const bearing = p => p.role !== 'glass' && p.role !== 'prop' && p.role !== 'trim';
const isBank = p => p?.group === 'inn/taproom' && p.mat === 'grass';

// Estimate the skin mass for hollow copper domes and tiled spires while
// retaining the original bounding volume.
function density(p, mat) {
  if (p.mat === 'cloth') return .12;
  if (p.mat === 'thatch') return .25;
  if (p.hull && p.role === 'roof') return Math.min(MATS[mat].density * .6, .23 / p.h);
  if (p.hull && p.role === 'pillar') return MATS[mat].density * .78;
}

// Intersect the twelve edges of p with q's three local slabs. The centres
// of all surviving segments lie in the contact patch. Their mean positions
// a weld at the eaves even when a sloping roof is many metres long.
function clipEdges(p, q, pad, sum) {
  const a = p.ax, b = q.ax;
  for (let k = 0; k < 12; k += 4) {
    const u = (k+4)%12, v = (k+8)%12;
    for (let side = 0; side < 4; side++) {
      const s = (side & 1 ? 1 : -1) * (a[u+3]+pad), t = (side & 2 ? 1 : -1) * (a[v+3]+pad);
      const x = p.x + s*a[u]   + t*a[v];
      const y = p.y + s*a[u+1] + t*a[v+1];
      const z = p.z + s*a[u+2] + t*a[v+2];
      let lo = -a[k+3]-pad, hi = a[k+3]+pad;
      for (let j = 0; j < 12 && lo <= hi; j += 4) {
        const mid = b[j]*(x-q.x) + b[j+1]*(y-q.y) + b[j+2]*(z-q.z);
        const dir = b[j]*a[k] + b[j+1]*a[k+1] + b[j+2]*a[k+2];
        const half = b[j+3] + pad;
        if (Math.abs(dir) < 1e-9) {
          if (Math.abs(mid) > half + 1e-8) lo = Infinity;
        } else {
          const m = (-half-mid)/dir, n = (half-mid)/dir;
          lo = Math.max(lo, Math.min(m,n));
          hi = Math.min(hi, Math.max(m,n));
        }
      }
      if (lo > hi) continue;
      const along = (lo+hi)*.5;
      sum[0] += x + along*a[k];
      sum[1] -= z + along*a[k+2];
      sum[2] += y + along*a[k+1];
      sum[3]++;
    }
  }
}

function contact(a, b, depth) {
  const sum = [0,0,0,0], pad = Math.max(0,-depth*.5) + 1e-6;
  clipEdges(a, b, pad, sum);
  clipEdges(b, a, pad, sum);
  if (!sum[3]) return [(a.x+b.x)/2, -(a.z+b.z)/2, (a.y+b.y)/2];
  return [sum[0]/sum[3], sum[1]/sum[3], sum[2]/sum[3]];
}

// The stock overlapDepth can stop at the first separating axis. Laying a
// joint across an intentional seam needs the largest gap over every axis.
function span(a, x, y, z) {
  return a[3]  * Math.abs(a[0]*x + a[1]*y + a[2]*z)
       + a[7]  * Math.abs(a[4]*x + a[5]*y + a[6]*z)
       + a[11] * Math.abs(a[8]*x + a[9]*y + a[10]*z);
}
function patch(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, u = a.ax, v = b.ax;
  let depth = Infinity, thinA = 0, thinB = 0;
  function axis(x, y, z, scale = 1) {
    const d = (span(u,x,y,z) + span(v,x,y,z) - Math.abs(x*dx + y*dy + z*dz)) / scale;
    depth = Math.min(depth, d);
    return d;
  }
  for (let i = 0; i < 12; i += 4) {
    if (axis(u[i],u[i+1],u[i+2]) < .015) thinA++;
    if (axis(v[i],v[i+1],v[i+2]) < .015) thinB++;
    for (let j = 0; j < 12; j += 4) {
      const x = u[i+1]*v[j+2] - u[i+2]*v[j+1];
      const y = u[i+2]*v[j]   - u[i]*v[j+2];
      const z = u[i]*v[j+1]   - u[i+1]*v[j];
      const len2 = x*x + y*y + z*z;
      if (len2 > 1e-12) axis(x,y,z,Math.sqrt(len2));
    }
  }
  // In a tiled floor two thin directions indicate diagonally touching
  // tiles. They should not be able to carry each other across a corner.
  return {depth, edge: thinA > 1 || thinB > 1};
}

function assemble(builder, owners, pieceById, groundAt, ground) {
  const { pieces } = builder;
  // Union-find tracks whether an island reaches any fixed point (-1).
  // It only selects the initial joints. AVBD owns every subsequent break.
  const n = pieces.length, linked = new Set(), roots = Int32Array.from(pieces, (p, i) => p.fixed ? -1 : i);
  const key = (a, b) => a < b ? a * n + b : b * n + a;
  function find(a) {
    let root = a;
    while (root !== -1 && roots[root] !== root) root = roots[root];
    while (a !== root) { const next = roots[a]; roots[a] = root; a = next; }
    return root;
  }
  function join(a, b) {
    const A = find(a), B = find(b);
    if (A !== B) roots[Math.max(A, B)] = Math.min(A, B);
  }
  function weld(a, b, depth = patch(owners[a], owners[b]).depth) {
    if (a === b || (pieces[a].fixed && pieces[b].fixed) || linked.has(key(a,b))) return;
    linked.add(key(a,b));
    builder.weld(a, b, contact(owners[a], owners[b], depth));
    join(a, b);
  }
  function foot(a) {
    const p = owners[a], b = groundAt(p.x, p.z);
    linked.add(key(a,b));
    builder.weld(a, b, [p.x, -p.z, p.bottom], 'footing');
    join(a, b);
  }
  const leftover = [], remote = [];
  for (let a = 0; a < owners.length; a++) {
    const p = owners[a];
    if (isBank(p)) continue;
    // Explicit bearings can be in another group, as on the enclosed bridge
    // between two upper floors. The model calls such pieces "anchors" but
    // their only footing is through those supports, never to the ground.
    if (p.parent) {
      const b = pieceById.get(p.parent), {depth} = patch(p,owners[b]);
      if (depth < -.08 && p.group === owners[b].group && bearing(p)) remote.push({a,b,depth});
      else weld(a,b,depth);
    }
    if (p.supports) for (const id of p.supports) weld(a, pieceById.get(id));
    const base = !p.fixed && p.anchor && !p.parent && !p.supports && p.bottom <= ground(p.x, p.z) + .04;
    if (base) foot(a);
    if (!bearing(p)) {
      // A pane or a table has one attachment, never a brace connecting two
      // different walls. Prefer the floor that actually carries it.
      if (p.parent || p.supports || base || p.fixed) continue;
      let best = -1, score = Infinity;
      for (const q of p.near) {
        if (isBank(q) || (!bearing(q) && q.y >= p.y)) continue;
        const gap = Math.max(0, -patch(p,q).depth);
        const cost = Math.abs(p.bottom - q.top) + gap * 8 + (q.y > p.y ? 10 : 0);
        if (cost < score) { best = pieceById.get(q.id); score = cost; }
      }
      if (best >= 0) weld(a, best);
      continue;
    }
    for (const q of p.near) {
      const b = pieceById.get(q.id);
      if (b >= a || isBank(q) || !bearing(q) || linked.has(key(a,b))) continue;
      const {depth,edge} = patch(p,q);
      if (depth >= -.035 && !edge) weld(a,b,depth);
      else leftover.push({ a, b, depth });
    }
  }
  // A BR header is parented to the deck beneath its jamb. Keep the load
  // path through the jambs so breaking them actually releases the header.
  // Check only short, already-welded paths through load-bearing neighbours.
  function supportedLocally(a,b) {
    for (const p of owners[a].near) {
      const i = pieceById.get(p.id);
      if (!bearing(p) || !linked.has(key(a,i))) continue;
      if (linked.has(key(i,b))) return true;
      for (const q of owners[b].near) {
        const j = pieceById.get(q.id);
        if (bearing(q) && linked.has(key(i,j)) && linked.has(key(j,b))) return true;
      }
    }
    return false;
  }
  for (const {a,b,depth} of remote) if (!supportedLocally(a,b)) weld(a,b,depth);

  // A few hand-built overhangs have a small intentional seam. Use the
  // closest authored support across it only where it carries a free island.
  leftover.sort((a,b) => b.depth - a.depth);
  for (const {a,b,depth} of leftover) if (find(a) !== find(b)) weld(a,b,depth);

  // Standalone posts and floating piers sometimes stop above the sampled
  // riverbed. Retain a single breakable footing on the lowest authored root.
  const pending = new Map();
  for (let i = 0; i < owners.length; i++) {
    const root = find(i);
    if (root === -1) continue;
    const p = owners[i], old = owners[pending.get(root)];
    if (!old || (p.anchor && !old.anchor) || (p.anchor === old.anchor && p.bottom < old.bottom)) pending.set(root, i);
  }
  for (const a of pending.values()) foot(a);

  // AVBD skips any pair joined by a live weld. Unrelated groups and loose
  // props can also deliberately interpenetrate (e.g. a beam runs into the
  // next house, a foundation occupies soil). Give those pairs only a
  // contact exclusion, never a weld that could hold up the other building.
  // A sweep along x keeps this independent of the number of distant towns.
  const list = [];
  for (const p of pieces) {
    const o = owners[p.id];
    if (isBank(o) || p.role === 'bedrock') continue;
    let x = o?.px, y = o?.pz, z = o?.py;
    if (!o) {
      // A fitted terrain tile may reach beyond the edge of its dig cell.
      const u = rotate(p.rot, [p.size[0]/2, 0, 0]);
      const v = rotate(p.rot, [0, p.size[1]/2, 0]);
      const w = rotate(p.rot, [0, 0, p.size[2]/2]);
      const extent = k => Math.abs(u[k]) + Math.abs(v[k]) + Math.abs(w[k]);
      x = extent(0); y = extent(1); z = extent(2);
    }
    list.push({ i:p.id, x0:p.pos[0]-x, x1:p.pos[0]+x, y, z });
  }
  list.sort((a,b) => a.x0 - b.x0);
  builder.overlaps = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i], A = pieces[a.i];
    for (let j = i+1; j < list.length && list[j].x0 < a.x1 - .001; j++) {
      const b = list[j], B = pieces[b.i];
      if ((A.fixed && B.fixed) || Math.abs(A.pos[1]-B.pos[1]) >= a.y + b.y - .001 ||
          Math.abs(A.pos[2]-B.pos[2]) >= a.z + b.z - .001 || linked.has(key(a.i,b.i))) continue;
      if (overlapDepth(A,B) > .001) builder.overlaps.push({ a:a.i, b:b.i });
    }
  }
}

export function createPhysicsPlan(ctx) {
  const builder = new Builder(11), pieceById = new Map(), bankIds = new Set();
  const ground = (x,z) => ctx.world.ground(x,z);
  const moving = [], fixed = [];
  for (const p of ctx.destruction.parts.values()) {
    const bank = isBank(p);
    if (bank) bankIds.add(p.id);
    (p.fixed || bank ? fixed : moving).push(p);
  }
  const owners = moving.concat(fixed);
  // Native +Z is up, +Y is north. Apply the same basis change to each
  // local axis and to the world pose so native clipping stays in metres.
  for (const p of owners) {
    const [x,y,z,w] = p.quaternion, mat = material[p.mat] ?? 'timber';
    // The banks and sod roof have one continuous contour, erosion and
    // true walkable hulls. A 32 m solid box would plug the inn and launch
    // nearby props. Leave a fixed identity core beneath each one instead.
    const bank = bankIds.has(p.id);
    const id = builder.box(mat, [p.x, -p.z, bank ? -18 : p.y], bank ? [.1,.1,.1] : [p.w,p.d,p.h], {
      rot: [x,-z,y,w], role: 'vale-' + p.role, group: p.group, manual: true,
      fixed: bank || p.fixed, density: density(p, mat),
    });
    pieceById.set(p.id, id);
  }
  const groundAt = addGround(builder, ground, owners);
  assemble(builder, owners, pieceById, groundAt, ground);
  const idByPiece = builder.pieces.map(p => owners[p.id]?.id ?? null);
  // Bellwater already paved and graded its own lots during registration.
  return { builder, floors: [], pieceById, idByPiece, bankIds, groundAt };
}
