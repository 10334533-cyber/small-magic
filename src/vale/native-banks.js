// Hollow Inn's banks, turf and mound share one continuous earth surface.
// They erode in sections instead of moving like six enormous solid boxes.
// Only their authored damage bits belong to this adapter. The cellar,
// wooden deck and all its furnishings remain ordinary AVBD pieces.
import { hullSphere, hullSurface } from './destruction-hull.js';

// Same impact falloff and true surface test as the structure model. Do not
// use an owner's centre as the target: a wing can be 32 metres across.
export function hitBank(p, point, radius, power = 1) {
  const r = radius * (1 - .68 * p.strength / power);
  if (!(power > 0 && radius > 0 && r > 0)) return false;
  const x = point.x - p.x, y = point.y - p.y, z = point.z - p.z;
  if (Math.abs(x) > p.px + r || Math.abs(y) > p.py + r || Math.abs(z) > p.pz + r) return false;
  const a = p.ax;
  let d = 0;
  for (let i = 0; i < 12; i += 4) {
    const gap = Math.abs(a[i]*x + a[i+1]*y + a[i+2]*z) - a[i+3];
    if (gap > 0) d += gap * gap;
  }
  return d <= r*r && (!p.planes || hullSphere(p.planes, x, y, z, r));
}

function boxPlanes(p) {
  const a = p.ax, planes = [];
  for (let i = 0; i < 12; i += 4)
    for (const s of [-1, 1]) planes.push(s*a[i], s*a[i+1], s*a[i+2], a[i+3]);
  return planes;
}

// Clip the Cleave sector in its own plane against the actual convex bank.
// Keeping its near and far limits avoids erasing a bank behind the caster.
function crosses(planes, p, eye, n, u, v, lo, hi, near, reach) {
  const x = eye.x - p.x, y = eye.y - p.y, z = eye.z - p.z;
  if (Math.abs(n.x*x + n.y*y + n.z*z) > p.px*Math.abs(n.x) + p.py*Math.abs(n.y) + p.pz*Math.abs(n.z)) return false;
  let poly = [[-reach,-reach], [reach,-reach], [reach,reach], [-reach,reach]];
  function clip(a,b,c) {
    const out = [];
    let prev = poly.at(-1), d = a*prev[0] + b*prev[1] - c;
    for (const pt of poly) {
      const e = a*pt[0] + b*pt[1] - c;
      if ((d > 0) !== (e > 0)) {
        const f = d / (d - e);
        out.push([prev[0] + (pt[0]-prev[0])*f, prev[1] + (pt[1]-prev[1])*f]);
      }
      if (e <= 0) out.push(pt);
      prev = pt; d = e;
    }
    poly = out;
    return out.length > 2;
  }
  if (!clip(Math.sin(lo), -Math.cos(lo), 0) || !clip(-Math.sin(hi), Math.cos(hi), 0)) return false;
  for (let k = 0; k < planes.length; k += 4) {
    const a = planes[k], b = planes[k+1], c = planes[k+2];
    if (!clip(a*u.x + b*u.y + c*u.z, a*v.x + b*v.y + c*v.z, planes[k+3] - a*x - b*y - c*z)) return false;
  }
  let min = Infinity, max = 0, last = poly.at(-1);
  for (const pt of poly) {
    const a = pt[0], b = pt[1], dx = last[0]-a, dy = last[1]-b;
    const f = Math.max(0, Math.min(1, -(a*dx+b*dy) / (dx*dx+dy*dy || 1)));
    min = Math.min(min, (a+dx*f)**2 + (b+dy*f)**2);
    max = Math.max(max, a*a + b*b);
    last = pt;
  }
  return min < reach*reach && max > near*near;
}

export function createNativeBanks(ctx, plan) {
  const { destruction: model, world } = ctx;
  const rows = Array.from(plan.bankIds, (id,i) => {
    const p = model.parts.get(id);
    return { p, bit: 1 << i, planes: p.planes ?? boxPlanes(p), y:p.y, py:p.py };
  });
  // The living roof peels in two layers. Find the real board deck by its
  // contact with the turf rather than depending on a kit sequence number.
  const turf = rows.find(r => r.p.role === 'roof' && !r.p.hull);
  const roof = rows.reduce((m,r) => r.p.role === 'roof' ? m | r.bit : m, 0);
  const deck = turf?.p.near.find(p => p.role === 'roof' && p.mat === 'wood' && p.w > turf.p.w * .8);
  const deckPiece = deck && plan.pieceById.get(deck.id);
  let deckK;
  function snapshot() {
    let mask = 0;
    for (const {p,bit} of rows) if (p.broken) mask |= bit;
    return mask;
  }
  function restore(mask) {
    if (mask === snapshot()) return;
    const state = model.snapshot();
    state.broken = state.broken.filter(id => !plan.bankIds.has(id));
    for (const {p,bit} of rows) if (mask & bit) state.broken.push(p.id);
    model.applySnapshot(state);
  }
  function erode(mask) {
    if (!mask) return 0;
    if (mask & turf?.bit) mask |= roof;
    const ids = [];
    for (const {p,bit} of rows) if (!p.broken && (mask & bit)) ids.push(p.id);
    // A structural flood-fill here would also break the inn's moving walls.
    return ids.length ? model.applyBreaks(ids) : 0;
  }
  function blast(point,radius,power) {
    let mask = 0;
    for (const {p,bit} of rows) if (!p.broken && hitBank(p,point,radius,power)) mask |= bit;
    return erode(mask);
  }
  function wave(point, from, to, far, hold = .32) {
    let mask = 0;
    for (const {p,bit} of rows) {
      if (p.broken) continue;
      const d = Math.hypot(p.x-point.x, p.z-point.z);
      if (d >= from && d < to && d <= far &&
          1-d/far >= hold - Math.max(0, p.y-world.ground(p.x,p.z)-1)/16) mask |= bit;
    }
    return erode(mask);
  }
  function cleave(eye,n,u,v,theta,reach,near = 0) {
    let mask = 0;
    for (const {p,bit,planes} of rows) {
      if (p.broken) continue;
      for (let a = -.035; a < theta+.035; a += Math.PI) {
        if (crosses(planes,p,eye,n,u,v,a,Math.min(a+Math.PI,theta+.035),near,reach)) {
          mask |= bit;
          break;
        }
      }
    }
    return erode(mask);
  }
  // The fault is already present in the heightfield before the shockwave
  // arrives. Check only the current strip, against the actual deep cut.
  // The raised lips on either side can then keep the sod they support.
  function rift(origin, forward, lo, hi) {
    let mask = 0;
    for (const row of rows) {
      const {p,bit} = row;
      if (p.broken) continue;
      const fx = forward.x, fz = forward.z, dx = p.x - origin.x, dz = p.z - origin.z;
      const along = dx*fx + dz*fz, reach = p.px*Math.abs(fx) + p.pz*Math.abs(fz);
      if (along + reach < lo || along - reach > hi ||
          Math.abs(dz*fx - dx*fz) > 12 + p.px*Math.abs(fz) + p.pz*Math.abs(fx)) continue;
      strip: for (let d = lo + .5; d < hi; d += 1.5) for (let s = -12; s <= 12; s += 1.5) {
        const x = origin.x + d*fx - s*fz, z = origin.z + d*fz + s*fx;
        if ((world.dugAt?.(x,z) ?? 0) >= -3.5 || world.ground(x,z) >= p.bottom) continue;
        if (hullSurface(row, x-p.x, z-p.z, true) != null) {
          mask |= bit;
          break strip;
        }
      }
    }
    return erode(mask);
  }
  function sync(binding) {
    if (!deck || !binding || binding.replay || !deck.detached || (snapshot() & roof) === roof) return;
    deckK ??= binding.ids.indexOf(deckPiece);
    if (deckK < 0) return;
    const i = 3*deckK, j = 4*deckK, {pos,rot} = binding;
    // Count rotation at the rim too. A deck can tip about its centre while
    // the soil stays horizontal. Ignore small elastic weld deflections.
    const q = deck.quaternion;
    const dot = rot ? q[0]*rot[j] - q[2]*rot[j+1] + q[1]*rot[j+2] + q[3]*rot[j+3] : 1;
    const rim2 = (deck.w**2 + deck.h**2 + deck.d**2) * Math.max(0, 1 - dot*dot);
    const shift2 = (pos[i]-deck.x)**2 + (pos[i+1]+deck.z)**2 + (pos[i+2]-deck.y)**2;
    if (deck.clipped || !binding.bodies[deckPiece] || shift2 + rim2 > .18**2) erode(roof);
  }
  return { blast, wave, cleave, rift, sync, snapshot, restore, reset: () => restore(0) };
}
