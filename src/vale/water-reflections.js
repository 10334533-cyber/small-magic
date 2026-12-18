// A one-metre, top-down silhouette map for high quality. Each occupied texel
// records the bottom, top and two channels of the dominant reflected colour.
// No extra scene render, screen buffer copy, or dependency on frame history.
import * as T from 'three';
import { MAP } from '../air.js';
import { displaced } from './water-spells.js';

// Store linear red and green, which distinguish warm façades, green leaves
// and masonry. Blue comes from the water and sky. An empty height interval
// is the sky, so the same four bytes still describe each vertical column.
const byte = (v) => Math.min(255, Math.round(v * 255));
const encodeHeight = (y) => Math.max(0, Math.min(255, Math.round((y + 4) * 3)));

function reflectionGain(p) {
  // The same warm leaded panes emit light in the architecture shader.
  // Each glint disappears with its own breakable window.
  if (p.role === 'glass' && p.color?.r > 0.46 && p.color.b < 0.35) return 1.6;
  if (p.mat === 'plaster') return 1.22;
  if (p.mat === 'wood' || p.mat === 'plank') return 0.68;
  return p.role === 'roof' ? 0.32 : 0.42;
}

export function createReflections(ctx) {
  if (ctx.quality !== 'high') return;
  const n = MAP.size;
  const data = new Uint8Array(n * n * 4);
  const map = new T.DataTexture(data, n, n, T.RGBAFormat);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.name = 'Bellwater · reflected silhouettes';
  let changes = -1,
    nativeChanges = -1,
    trees = -1,
    cooldown = 0;

  function stamp(x, z, rx, rz, bottom, top, red, green, round) {
    const lo = encodeHeight(bottom),
      hi = encodeHeight(top);
    // Zero means sky in both channels. Store the lower bound upside down
    // so interpolation into sky closes the span instead of lowering an
    // elevated deck through the water and creating a stray reflection.
    const underside = 255 - lo;
    const i0 = Math.max(0, Math.floor(x - rx - MAP.x0)),
      i1 = Math.min(n, Math.ceil(x + rx - MAP.x0));
    const j0 = Math.max(0, Math.floor(z - rz - MAP.z0)),
      j1 = Math.min(n, Math.ceil(z + rz - MAP.z0));
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const k = (j * n + i) * 4;
        const d = round ? ((MAP.x0 + i + 0.5 - x) / rx) ** 2 + ((MAP.z0 + j + 0.5 - z) / rz) ** 2 : 0;
        if (d > 1) continue;
        const h = Math.round(hi - (hi - lo) * d * 0.45);
        // A narrow plaster frontage supplies more colour than the dark
        // roof directly above it. Keep height selection independent of tint.
        if (red + green >= data[k + 2] + data[k + 3]) {
          data[k + 2] = red;
          data[k + 3] = green;
        }
        data[k] = Math.max(data[k], underside);
        data[k + 1] = Math.max(data[k + 1], h);
      }
  }
  function rebuild() {
    changes = ctx.destruction?.revision ?? 0;
    nativeChanges = ctx.destruction?.nativeRevision ?? 0;
    trees = ctx.vegetation?.revision ?? 0;
    data.fill(0);
    for (const p of ctx.destruction?.parts?.values() ?? []) {
      if (displaced(p) || p.role === 'trim' || p.role === 'prop' || p.px + p.pz + p.py < 1.15) continue;
      const strength = reflectionGain(p);
      // Widen plaster by just under a texel. Otherwise sparse reflection
      // rays routinely sample the empty centre of a house.
      const margin = p.mat === 'plaster' ? 0.84 : 0;
      const red = byte((p.color?.r ?? 0.29) * strength);
      const green = byte((p.color?.g ?? 0.25) * strength);
      stamp(p.x, p.z, p.px + margin, p.pz + margin, p.bottom, p.top, red, green, false);
    }
    const w = ctx.buildings?.wheel;
    if (w?.active && w.radius) stamp(w.x, w.z, 1.22, w.radius, w.y - w.radius, w.y + w.radius, 76, 34, false);
    for (const t of ctx.world.trees ?? []) {
      if (!t || t.down || !t.r) continue;
      stamp(t.x, t.z, t.r, t.r, t.y + t.h * 0.22, t.y + t.h, t.kind === 'pine' ? 9 : 22, t.kind === 'pine' ? 31 : 52, true);
    }
    map.needsUpdate = true;
  }
  // Destruction is authoritative immediately; the cosmetic map may trail an
  // ongoing collapse slightly instead of uploading every frame of the blast.
  function update(dt) {
    cooldown = Math.max(0, cooldown - dt);
    if (cooldown > 0) return;
    if (
      changes === (ctx.destruction?.revision ?? 0) &&
      nativeChanges === (ctx.destruction?.nativeRevision ?? 0) &&
      trees === (ctx.vegetation?.revision ?? 0)
    ) return;
    rebuild();
    cooldown = 0.2;
  }
  rebuild();
  return { map, update, reset: rebuild };
}

export const REFLECT = /* glsl */ `
#ifdef VALE_REFLECT
uniform sampler2D tBanks;
// Linear filtering softens the silhouette as rays move from cell to cell.
// Accumulate the two stored colour channels front to back.
void reflectedObject(inout vec3 sum, vec3 origin, vec3 direction, float travel) {
  vec3 q=origin+travel*direction;
  vec4 layer=texture2D(tBanks,mapUv(q.xz));
  vec2 span=vec2(81.,-4.)+layer.rg*vec2(-85.,85.);
  float inside=min(q.y-span.x,span.y-q.y);
  // Where a silhouette blends into sky the span closes quickly. Limit
  // feathering to the ray footprint to keep the reflection from sparkling.
  float reach=min(3.2,.48*fwidth(inside));
  float alpha=smoothstep(-.64-reach,.36+reach,inside);
  sum+=vec3(layer.ba,1.)*alpha*(1.-sum.z);
}
vec4 mirroredBanks(vec3 origin,vec3 eye,vec2 slope,vec2 bend){
  vec3 N=normalize(vec3(slope.x*.51,1.,slope.y*.51));
  vec3 direction=reflect(-eye,N);
  direction.y=max(direction.y,.015);
  // Broadside ripples bend the view both across and along each crest.
  // Varying the ray reach breaks the fixed rings of the sparse horizon.
  direction.xz+=vec2(-eye.z,eye.x)*bend.x+eye.xz*bend.y;
  vec3 sum=vec3(0.);
  reflectedObject(sum,origin,direction,1.65);
  reflectedObject(sum,origin,direction,4.);
  reflectedObject(sum,origin,direction,7.75);
  reflectedObject(sum,origin,direction,13.25);
  reflectedObject(sum,origin,direction,21.);
  vec2 paint=sum.xy/max(.001,sum.z);
  float blue=.04+.19*paint.y+.57*max(0.,paint.y-paint.x);
  return vec4(paint,blue,sum.z);
}
#endif
`;
