import * as T from 'three';
import { AIR, foldAtShader, shadowed } from '../air.js';
import { noise, rng } from '../noise.js';
import { bindBark, barkShader } from './vegetation-bark.js';
import { crownAtlas, crownLayers } from './vegetation-crowns.js';

// Small cut-paper brush strokes. Keeping the alpha mask and detail paint in
// the same atlas lets a whole tree or a whole sunflower use a single draw.
function brushes() {
  const tile = 64,
    side = tile * 4,
    pixels = new Uint8Array(side * side * 4);
  const R = rng(9542),
    tau = Math.PI * 2;
  const cos = Math.cos,
    sin = Math.sin;
  function mark(n, x, y, halfWidth, halfLength, angle, light, shape = 0, channel = 0) {
    const ox = (n % 4) * tile,
      oy = (n >> 2) * tile;
    const ca = cos(angle),
      sa = sin(angle),
      s = halfWidth + halfLength;
    const x0 = Math.max(1, Math.floor(x - s)),
      x1 = Math.min(tile - 1, x + s);
    const y0 = Math.max(1, Math.floor(y - s)),
      y1 = Math.min(tile - 1, y + s);
    for (let j = y0; j < y1; j++)
      for (let i = x0; i < x1; i++) {
        const u = ((i - x) * ca - (j - y) * sa) / halfWidth,
          v = ((j - y) * ca + (i - x) * sa) / halfLength;
        if (u * u + v * v + shape * Math.abs(u * v) > 1) continue;
        const k = ((oy + j) * side + ox + i) * 4;
        pixels[k] = Math.min(255, light * (1 + 0.18 * v + (u < 0 ? 0.11 : -0.04)));
        pixels[k + 1] = channel;
        if (n < 14) pixels[k + 3] = 255;
      }
  }
  // A short twig ends in a fan of five leaves. Separate the little
  // silhouettes with slivers of sky and vary the light on each blade.
  // This paint has its own random stream, independent of the other tiles.
  const paint = rng(230597);
  function sprig(n, x, y, w, h, turn, light) {
    const bx = x - 0.61 * h * sin(turn),
      by = y - 0.61 * h * cos(turn);
    for (const j of [-2, 2, -1, 1, 0]) {
      const rank = Math.abs(j);
      const a = turn + j * (0.53 + 0.1 * paint()) + 0.16 * (paint() - 0.5);
      const stem = (0.44 - 0.18 * rank) * h,
        reach = h * (0.65 - 0.104 * rank + 0.095 * paint());
      const midX = bx + sin(turn) * stem + sin(a) * reach * 0.79;
      const midY = by + cos(turn) * stem + cos(a) * reach * 0.79;
      const tone = light * (0.86 + 0.38 * paint() - 0.077 * rank);
      mark(n, midX, midY, w * (0.365 + 0.16 * paint()), reach, a, tone, 0.48);
    }
    mark(n, x - 0.19 * h * sin(turn), y - 0.19 * h * cos(turn), 0.54, h * 0.71, turn, light * 0.73);
  }
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 21; i++) {
      const angle = (tau * (i + R() * 0.62)) / 8,
        dist = (i < 8 ? 18 : i < 16 ? 11 : 4) + 4 * R(),
        turn = angle + R() * 0.8 - 0.4,
        x = 32 + dist * sin(angle),
        y = 32 + dist * cos(angle);
      const light = 78 + R() * 102 + 0.94 * (y - 26);
      const w = 3.5 + 2.6 * R(),
        h = 5.2 + 4.75 * R();
      sprig(n, x, y, w, h, turn, light);
    }
  }
  // The fern and lupine moved to the larger pages. Keep the brush
  // sequence the same on the other plants, cliffs and tree shadows.
  for (let i = 0; i < 20; i++) R();
  for (let n = 4; n < 6; n++) {
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.39 + R() * 0.16;
      for (let i = 0; i < 9; i++) {
        // Keep a few gaps between the drooping sprays, particularly at
        // the lower edge where the tip is seen against a brighter bough.
        const d = 2 + i * (4.73 - Math.abs(j) * 0.88) + 1.26 * sin(j * 5 + i);
        for (const turn of [-1, 1]) {
          const b = a + turn * (0.28 + 0.68 * R());
          mark(
            n,
            32 + d * sin(a) + 5 * sin(b),
            54 - d * cos(a) - 5 * cos(b),
            1.57 + R() * 1.65,
            5.81 + R() * 4.7,
            -b,
            71 + R() * 74 + 33 * (1 - i / 9),
            0.95,
          );
        }
      }
    }
  }
  for (let i = 0; i < 45; i++) R();
  mark(7, 32, 32, 20, 30, -0.23, 134, 1.1);
  mark(7, 32, 29, 1, 26, -0.23, 185);
  for (let j = -2; j <= 2; j++)
    mark(8, 32 + j * 7, 28 - 3 * Math.abs(j), 2.2 + R() * 1.6, 29 - R() * 5, j * 0.16, 100 + R() * 90, 1.7);
  // Two rounded shoulders, a stem in the dimple and small waxy highlights.
  for (const sign of [-1, 1]) {
    mark(9, 31 + sign * 7, 29, 15, 21, sign * 0.23, 55);
    mark(9, 31 + sign * 8, 33, 14, 18, sign * 0.25, 85);
  }
  mark(9, 28, 31, 16, 17, 0.03, 112);
  mark(9, 21, 36, 12, 11, 0.12, 142);
  mark(9, 26, 30, 1.6, 12, -0.175, 140);
  mark(9, 31, 45, 6, 2, 0.14, 71);
  mark(9, 34, 51, 1.44, 8, 0.39, 104, 0, 255);
  mark(9, 44, 54, 4.2, 9, 1.22, 142, 0.58, 255);
  mark(9, 16, 39, 2.8, 4.1, 0.64, 216, 0, 117);
  mark(9, 22, 42, 1.6, 1.6, 0.13, 199, 0, 114);
  // Radiating daisy and sunflower petals. Narrow folds catch the light
  // where the tips curl, with a shadow ring under the pollen disk.
  for (let i = 0; i < 21; i++) {
    const a = (tau * i) / 21;
    const h = 9 + R() * 3, light = 110 + R() * 61;
    const x = 32 + 20 * sin(a), y = 32 + 20 * cos(a);
    mark(10, x, y, 4.72, h, a, light * .65, .93);
    mark(10, x + sin(a), y + cos(a), 3.46, h * .91, a, light, .73);
    mark(10, x + 4 * sin(a) - cos(a), y + 4 * cos(a) + sin(a), 1.21, h * .52, a, light * 1.32, .74);
  }
  mark(10, 32, 32, 15, 15, 0, 78, 0, 255);
  mark(10, 31, 33, 12, 12, 0, 112, 0, 255);
  for (let i = 0; i < 55; i++) {
    const a = 2.4 * i, d = 1.75 * Math.sqrt(i);
    mark(10, 32 + d * sin(a), 32 + d * cos(a), 1.15, 1.36, a, 112 + R() * 102, 0, 250 - d * 2.6);
  }
  // Long views use a silhouette with the same lower limbs, coloured edges
  // and high highlights as a nearby crown. Its lighting still follows the sun.
  function tuft(n, x, y, rx, ry, light, count) {
    mark(n, x, y, rx * 0.88, ry * 0.85, 0.1, light * 0.84);
    for (let i = 0; i < count; i++) {
      const a = tau * R(),
        d = Math.sqrt(R());
      const lum = light * (0.75 + 0.35 * R() + 0.34 * cos(a) * d);
      mark(n, x + rx * sin(a) * d, y + ry * cos(a) * d, 1 + R() * 2.8, 1 + R() * 3.4, a, lum, 1.3);
    }
  }
  // Rounded and trailing hedgerow shrubs. Seat each one on a cool,
  // very low mass of leaves instead of the fork of a tree.
  mark(11, 32, 13, 23, 11, -0.04, 82);
  tuft(11, 31, 31, 16, 16, 100, 330);
  for (const [x, y, rx, ry] of [
    [14, 21, 11, 8],
    [48, 26, 12, 8],
    [19, 35, 11, 10],
    [41, 41, 13, 10],
    [27, 48, 10, 11],
  ]) {
    tuft(11, x, y, rx, ry, 88 + y * 1.3, 90);
  }
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      w = (25 + 2 * sin(t * Math.PI)) * (1 - t) ** 0.72 + 1.5,
      y = 14 + t * 44.5;
    mark(12, 32, y - 1, w * 0.53, 4.5, 0, 74 + t * 22);
    for (const side of [-1, 1]) {
      const length = w * (0.88 + 0.19 * R());
      for (let j = 0; j < 20; j++) {
        const k = j / 20;
        const x = side * k * length;
        mark(
          12,
          32 + x,
          y - 8 * k * (1 - 0.5 * t) + 1.7 * R(),
          1.14 + R() * 2,
          1.26 + (1 - k) * 3,
          -0.66 * side,
          73 + 35 * R() + 64 * k + 18 * t,
          0.8,
        );
      }
    }
  }
  // Preserve a recognisable spire as the tree becomes a silhouette.
  for (let y = 44; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      if (Math.abs(x - 32) > (62 - y) * (0.71 + 0.14 * cos(y * 1.18))) {
        const p = ((192 + y) * side + x) * 4;
        pixels[p] = pixels[p + 3] = 0;
      }
    }
  mark(13, 32, 13, 24, 11, 0.05, 76);
  for (const [i, x] of [19, 45, 31, 43, 24].entries())
    tuft(13, x + R() * 3 - 1, 16 + i * 7, [15, 13, 19, 11, 12][i], 11, 99 + i * 11, 126);

  // Leaf and needle detail use only colour. Leave their alpha at zero so
  // the filtered mips cannot paint a solid line along a neighbouring crown.
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const leaf = ((192 + y) * side + (128 + x)) * 4;
      pixels[leaf] = 97;
      pixels[leaf + 256] = 79 + R() * 30;
    }
  for (let i = 0; i < 290; i++) {
    const x = 64 * R(),
      y = 64 * R(),
      w = 1 + R() * 3,
      h = 3 + R() * 3,
      a = tau * R(),
      light = 78 + R() * 114;
    sprig(14, x, y, w + 0.8, h, a, light);
    const angle = 2.5 + sin(a) * 0.26;
    for (const dir of [-1, 1]) mark(15, x + dir * w, y, 1.1 + 0.19 * w, 1.35 * h, dir * angle, light, 0.81);
  }
  // Reserve the unused blue channel for mineral seams. One sample gives
  // the broad bands of stone and a second supplies the finer moss patches.
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const grain = 78 * noise(x * 0.025, y * 0.047) + 43 * noise(x * 0.095, y * 0.17) + 16 * (R() - 0.5);
      pixels[(x + y * side) * 4 + 2] = Math.max(0, Math.min(255, 128 + grain));
    }
  const atlas = new T.DataTexture(pixels, side, side);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.magFilter = T.LinearFilter;
  atlas.minFilter = T.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.needsUpdate = true;
  return atlas;
}

// Two more pages of the existing filtered array, one per macro subject.
// The brush is in card coordinates. Red is petal or leaf value, green
// picks out the bare stems and blue holds the cream edges and stamens.
// Alpha is coverage, so distant flowers filter to their local average.
function paintGarden(texture) {
  const { data, width: size, depth } = texture.image;
  const { sin, cos } = Math;
  const R = rng(40837);
  let offset = (depth - 2) * size * size * 4, sx = size / 64 * 1.2;
  const sy = size / 64;
  function touch(x, y, w, h, angle, value, pearl = 0, stem = 0, point = .25) {
    const c = cos(angle), s = sin(angle);
    const cx = size / 2 + (x - 32) * sx, cy = y * sy;
    const dx = (Math.abs(c) * w + Math.abs(s) * h) * sx;
    const dy = (Math.abs(s) * w + Math.abs(c) * h) * sy;
    const right = Math.min(size - 2, cx + dx), top = Math.min(size - 2, cy + dy);
    for (let j = Math.max(2, Math.floor(cy - dy)); j <= top; j++) {
      const b = (j + .5 - cy) / sy;
      for (let i = Math.max(2, Math.floor(cx - dx)); i <= right; i++) {
        const a = (i + .5 - cx) / sx;
        const u = (a * c - b * s) / w, v = (b * c + a * s) / h;
        const d = u * u + v * v + point * Math.abs(u * v);
        if (d > 1) continue;
        const k = offset + 4 * (j * size + i);
        const light = .98 - .17 * u + .21 * v - .22 * d;
        data[k] = Math.min(255, value * light);
        data[k + 1] = stem;
        data[k + 2] = pearl * light;
        data[k + 3] = 255;
      }
    }
  }
  for (const i of [-1, 1, 0]) {
    const top = [46, 58.12, 48][i + 1], foot = top - 26;
    const stalk = y => 32 + i * (5.1 + y * .234) + .5 * sin(y * .167 + i);
    for (let y = 2; y < foot; y += .5)
      touch(stalk(y), y, .86, .7, 0, 24, 0, 172);
    // A dark central cone closes the seams behind the little hooded blooms.
    for (let y = foot; y < top - 1; y += .5)
      touch(stalk(y), y, 1.1 + (top - y) * .079, .8, 0, 46 + y - foot);
    for (let j = 0; j < 8; j++) {
      const t = j / 8, rankY = foot + 3.23 * j;
      const w = 3.16 - 1.74 * t;
      for (const side of [-1, 1]) {
        const y = rankY + .64 * side + (R() - .5) * 1.1;
        const x = stalk(y) + side * (.97 * w + .5 * R());
        const lean = side * (.94 - .47 * t + .26 * R());
        const light = 103 + 43 * t + R() * 42 - side * 14;
        // Shadowed keel underneath an upswept petal and a thin rolled lip.
        touch(x, y, 1.88, w * 1.18, lean, light * .42);
        touch(x + .11 * side, y + .58, 1.66, w * 1.23, lean, light, 0, 0, .43);
        touch(x + side * .45, y + 1.33, .73, w * .91, lean, light * 1.31, 24 + 58 * t);
        touch(x - side * .5, y + .37, .41, w * .73, lean, light * .74);
      }
      // Forward-facing standards overlap the side petals. A few
      // catch a warm speck of pollen even when their base is in shade.
      const x = stalk(rankY) + .78 * sin(i + j * 2.45), y = rankY + R() * .5;
      const light = 104 + 47 * t + R() * 38;
      touch(x, y - 1, w * .92, 1.7, 0, light * .33);
      touch(x, y - .58, w * .85, 1.51, -.06, light * .77);
      touch(x - w * .22, y + .09, w * .68, 1.02, -.21, light * 1.19, 27);
      touch(x + w * .15, y + .45, w * .39, .63, .08, light * .63);
      touch(x - .39, y + .62, .69, .49, .18, 109, 149);
    }
    // Hold the same middle bud directly beneath the landing point.
    touch(stalk(top), top - 1.57, 1.74, 2.05, .19 * i, 146, 42, 0, .55);
    touch(stalk(top) - .68, top - 1.26, .83, 1.55, .24, 175, 117, 0, .61);
  }

  // Curved fern pinnae. Offset the leaflets on the two sides of the
  // central rib. Each has a shaded underside, lit blade and fine vein.
  offset += size * size * 4;
  sx = size / 64 * 1.4;
  const stem = y => 29 + 6 * (y / 61) ** 2;
  for (let i = 0; i < 10; i++) {
    const t = i / 10, length = 9 * (1 - t) ** .64 + 1;
    for (const side of [-1, 1]) {
      const y = 8 + i * 5.14 + side * 1.12, w = 2.07 - t * .74;
      const a = side * (1.23 - .57 * t + .09 * sin(i * 1.75));
      const x = stem(y) + .85 * length * sin(a);
      const cy = y + .85 * length * cos(a);
      const light = 96 + 61 * t + 28 * R() - 12 * side;
      touch(x, cy, w, length, a, light * .55, 0, 0, .89);
      touch(x + side * .38, cy + .66, w * .76, length * .98, a, light * 1.19, 0, 0, 1.26);
      touch(x + side * 1.25, cy + 1.17, .41, length * .73, a, light * 1.5, 7, 0, .26);
      touch(x, cy, .39, length * .8, a, light * .58);
    }
  }
  for (let y = 3; y < 59; y += .5) {
    const x = stem(y);
    touch(x, y, 1.02 - y * .006, .81, 0, 54 + y);
    touch(x - .3, y, .39, .76, 0, 153 + y, 4);
  }
  touch(35, 57.63, 1.87, 4.52, .36, 122, 0, 0, .97);
  touch(34.57, 58, .9, 3.85, .36, 215, 7, 0, .93);

  // Close single-texel pinholes between strokes, without closing the
  // larger spaces between leaves or touching the transparent gutter.
  const row = 4 * size;
  for (let k = offset - row * size + row; k < data.length - row; k += 4) {
    if (!data[k + 3] && data[k - 1] && data[k + 7] && data[k - row + 3] && data[k + row + 3]) {
      for (let c = 0; c < 4; c++) data[k + c] = (data[k - 4 + c] + data[k + 4 + c]) >> 1;
    }
  }
}

const transform = /* glsl */ `
attribute vec4 iRoot;
attribute vec4 iSize;
attribute vec4 iMagic;
attribute vec4 iFall;
attribute vec4 detail;
// A positive angle is a lightweight fallback fall. Only native trees
// currently in motion, stripped or cut need the part table. Unaffected
// trees retain the ordinary shader path without a vertex texture lookup.
float grovePart(){
  if(iFall.z>=0.)return 0.;
  float logSection=detail.x==0.?detail.z:0.;
  return -iFall.z+(logSection>0.?logSection-1.:2.);
}
float leafLoss(float part,float burn){
  return part>0. && detail.x>.5 ? max(burn,partStrip(part)) : burn;
}
mat2 treeYaw(float yaw) {
  float s = sin(yaw), c = cos(yaw);
  return mat2(c,-s,s,c);
}
vec3 groveMagic(){
  vec3 result=iMagic.xyz;
  if(iSize.y<2. && detail.x!=2.)result=texture2D(tState,(iRoot.xz-uMap.xy)*uMap.z).rgb;
  return result;
}
// Spread and slant belong to the tree, not the camera. Carry the same
// profile into its distant silhouette and the shadow map. No branch, bark
// vertex or stem is displaced by this crown-only adjustment.
vec2 crownShape(){
  return fract(iRoot.xz*vec2(.151,.227)+iRoot.zx*vec2(.221,.073))*2.-1.;
}
float pineGrowth(){
  return (floor(iSize.w)-3.)*.1;
}
vec3 grow(vec3 p, mat2 yaw, float burn, float part){
  if(iSize.w<0. && detail.x>.5) {
    vec2 shape=crownShape();
    // Shear the painted leader, leaving the bottom of its forks on the stem.
    float tip=smoothstep(.49,.92,p.y+(detail.x==5.?detail.w:0.));
    p.y+=.021+tip*(.104*shape.y+.092*shape.x*p.x);
    p.xz*=1.052+.122*shape.x;
    p.xz+=tip*vec2(.24*shape.y,.154*shape.x);
  }else if(iSize.w>=3. && detail.x>.5) {
    // The upper fans of mature pines spread into one another. Keep the
    // trunk and skirt at their planted heights in both the sun and eye pass.
    float growth=pineGrowth();
    // Profile 3. Local +X points to the cabin. Pull the long sprays
    // back progressively while leaving the trunk and far side alone.
    if(growth==0.)p.x-=.33*p.x*max(0.,p.x);
    p.xz*=1.+growth*smoothstep(.25,.49,p.y);
    p.y+=growth*.49*max(0.,p.y-.31);
  }
  // The original spell ray stops testing the crown at 90% burned. Keep
  // the charred trunk and branch structure, and strip the same crown here.
  if(detail.x>.5 && burn>.28) {
    p=mix(p,vec3(0.,iSize.y < 2. ? .03 : .6,0.),smoothstep(.28,.9,burn));
  }
  if(part>0. && p.y<0. && detail.x==0. && texelFetch(tParts,ivec2(int(part+.5),1),0).w>.5)p.y=0.;
  p *= iSize.xyz;
  p.xz = yaw * p.xz;
  if(iFall.z > 0.0) {
    float c=cos(iFall.z), s=sin(iFall.z);
    float d=dot(iFall.xy,p.xz);
    p.xz += iFall.xy * (s*p.y+(c-1.0)*d);
    p.y = p.y*c-s*d;
    p *= iFall.w;
  } else if(detail.x==1. || detail.x==5.) {
    p.xz+=iFall.xy*smoothstep(.4,.97,position.y);
  }
  vec3 at=partAt(part,iRoot.xyz+p);
  // Use the live position for spell forces, even as the whole crown
  // moves through a whirlwind. Solid stems stay on their rigid bodies.
  if(detail.x!=0. && detail.x!=2. && (iMagic.w>0. || uTwist.w>0. || uHole.w>0.)){
    float bend=detail.x==7.?max(0.,detail.w):max(0.,position.y);
    if(iMagic.w>0.){
      float seed=uv.x>0.?detail.y:position.y;
      at.xz+=uGustDir*iMagic.w*bend*(.55+.3*sin(uNow*11.+seed*30.+at.y));
      at.y+=iMagic.w*bend*.12*sin(uNow*17.+seed*50.);
    }
    if(uTwist.w>0.){
      vec2 offset=at.xz-uTwist.xy;
      float d=length(offset);
      at.xz+=(vec2(-offset.y,offset.x)*.8-offset*.5)/max(d,.1)*uTwist.w*bend*.9
        *(1.-smoothstep(4.,max(4.01,uTwist.z*1.5),d));
    }
    if(uHole.w>0.){
      vec3 delta=uHole.xyz-at;
      float d=length(delta);
      at+=delta/max(d,.1)*uHole.w*bend*1.5*(1.-smoothstep(10.,36.,d));
    }
  }
  return at;
}
`;
const varying = /* glsl */ `
varying vec4 vGroveColor;
varying vec4 vGrovePos;
varying vec3 vSunSky;
varying vec2 vMark;
flat varying vec3 vFlame;
`;
const vertex = /* glsl */ `
mat2 yaw = treeYaw(iRoot.w);
vec3 effect=groveMagic();
float part=grovePart(), lost=leafLoss(part,effect.x);
vec3 transformed = grow(position,yaw,lost,part);
vec3 n=normal;
n.xz=yaw*n.xz;
if(part>0.)n=partTurn(part,n);
bool blossom=detail.x==6.;
bool frond=detail.x==7.;
bool spire=detail.x==8.;
bool crown=detail.x==5. && uv.y>1.;
float type=blossom?3.:detail.x;
bool green=type==1.0 || type>2.5;
if(green || (type==0.0 && part==0.)) {
  float k=dot(iRoot.xz,vec2(.31,.15))+uNow*1.7;
  float wind=.78*sin(k)+.22*sin(6.1*k+position.x*3.0);
  float leaf=step(.001,uv.x)*.04*sin(uNow*4.32+detail.y*37.0);
  float sway=wind*uWind.z*min(iSize.x,.85)*.11+leaf;
  float lift=frond ? detail.w : max(position.y,0.0);
  transformed.xz += uWind.xy*sway*lift;
  if(uShock.w>0. && iSize.y<2.){
    vec2 delta=iRoot.xz-uShock.xy;
    float dist=length(delta);
    float push=1.-smoothstep(.0,2.,abs(dist-uShock.z));
    transformed.xz+=delta/max(.01,dist)*push*.23*uShock.w*lift;
  }
}
if(uv.x>0.0) {
  float cardScale=iFall.w<0.?1.:iFall.w;
  vec3 offs=vec3(detail.zw*iSize.x*cardScale,0.);
  float strip=crown?smoothstep(.28,.9,lost):smoothstep(.13+.55*detail.y,.35+.55*detail.y,lost);
  offs*=1.-strip;
  if(iFall.z>0. && type==1.){
    float burst=smoothstep(.01,.66,iFall.z)*iSize.x*.48;
    transformed+=burst*vec3(cos(detail.y*49.),.85+detail.y,sin(detail.y*49.));
  }
  vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
  if(frond){
    transformed += right*offs.x + n*offs.y;
  }else if(type==5.){
    vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 axis=mix(vec3(0,1,0),up,smoothstep(.3,.84,abs(viewMatrix[1][2])));
    if(part>0.){
      // A distant tree can lie, roll or fly. Orient its painted crown
      // in the plane of the image rather than leaving it upright.
      vec3 shaft=partTurn(part,vec3(0,1,0));
      vec2 a=vec2(dot(shaft,right),dot(shaft,up));
      if(dot(a,a)>.001){
        a=normalize(a);
        axis=right*a.x+up*a.y;
        right=right*a.y-up*a.x;
      }
    }
    float lift=detail.w;
    if(iSize.w<0.) {
      vec2 shape=crownShape();
      offs.x*=1.052+.122*shape.x;
      lift+=.055*shape.x*detail.z*dot(right.xz,yaw[0])*step(0.,detail.w);
    }else if(iSize.w>=4.){
      float growth=pineGrowth();
      offs.x*=1.+.59*growth;
      lift*=1.+.32*growth;
    }
    transformed += right*offs.x + axis*lift*iSize.y*cardScale*(1.-strip);
    transformed += vec3(0.,0.,(crown?.12:.31)*iSize.x*cardScale)*mat3(viewMatrix);
  }else{
    if(type==1. && uv.y>.25 && uv.y<.5) {
      // Let sprays spill off the tip of their branch in any view.
      if(iSize.w>=4.)offs.xy*=1.+.52*pineGrowth()*smoothstep(.25,.47,position.y);
      float s=.75*dot(n,right);
      float c=sqrt(1.-s*s);
      offs.xy=mat2(c,s,-s,c)*offs.xy;
    }else if(spire) {
      offs.xy*=step(1.,iSize.w);
    }else if(blossom){
      offs.xy*=step(1.,iSize.w);
      offs.z+=.015;
    }else if(type==3.0 && iSize.y<2.0) {
      offs.x *= .68+.32*iSize.w;
      offs.z += .046;
    }
    transformed += offs*mat3(viewMatrix);
  }
}
vec3 col=pigment;
if(frond)col*=.42+.69*detail.w;
if(blossom)col*=mix(vec3(1.,.96,.75),vec3(.64,.42,1.),fract(iSize.w));
if(spire) {
  col=mix(vec3(.28,.081,.64),vec3(.74,.19,.37),fract(iSize.w));
  if(iSize.w>2.)col=vec3(.91,.608,.023);
}
float sunny=dot(n,uSun);
float sky=.65+.35*n.y;
if(type==1.0 || type==5.) {
  float warmth=fract(iSize.w)*.7+.3*max(n.y,0.);
  col *= mix(vec3(.56,.81,1.17),vec3(1.41,1.064,.71),warmth);
  float tip=smoothstep(.45,.96,position.y)*max(.0,n.y*.63+sunny*.46);
  float broad=smoothstep(.21,.36,iSize.x/iSize.y);
  col=mix(col,vec3(1.03,.85,.075),tip*.315*warmth*broad);
  if(type==1. && uv.x>0. && uv.y<.25) {
    // The thin outer sprays glow even on the cool sides of a bough.
    // Deep green stays concentrated at the leaf junctions and inner crown.
    float rim=smoothstep(.51,1.07,length(position.xz));
    float glint=smoothstep(.49,.95,detail.y)*max(0.,.48+.52*sunny);
    col+=vec3(.212,.155,.012)*glint*(.68+1.67*rim);
    sunny=max(sunny,rim*(.16+.63*glint)-.36);
    col*=.79+detail.y*.33;
  }
  sunny=.32+.65*sunny;
} else if(type==2.0) {
  col *= .7+.43*iSize.w;
} else if(type>2.5) {
  sunny=.66+.34*sunny;
  sky=1.0;
}
vGroveColor=vec4(col,type);
vGrovePos=vec4(transformed,position.y);
vSunSky=vec3(clamp(sunny,.0,1.),sky,detail.y);
vMark=type==0.?vec2(uv.y,-uv.x)*iSize.xy*vec2(.63,.36)+fract(iRoot.xz*.137):uv;
if(type==0. && detail.w>.5)vMark=uv;
if(type==2.)vMark.y=smoothstep(.94,2.63,iSize.y);
if(spire || frond) {
  // Crop the clear sides of each card. Outside the painted area
  // the array samples a transparent edge, never an adjacent tile.
  vec2 local=fract(uv*4.);
  vMark=vec2(.5+(local.x-.5)*(spire?1.2:1.4),1.+local.y);
  vGrovePos.w=${crownLayers}.0+(spire?0.:1.);
}else if(type==5.){
  vec3 lightDir=mat3(viewMatrix)*uSun;
  vSunSky=vec3(.48+.26*lightDir.z,.7,lightDir.x);
  // Turn the silhouette over on alternate trees, not the light direction.
  if(fract(iRoot.x*.63+iRoot.z*.13)>.5){
    vMark.x-=(fract(vMark.x*4.)-.5)*.5;
    vSunSky.z=-vSunSky.z;
  }
  if(crown){
    // Yaw and root stay constant through tier and camera changes.
    float profile=uv.x>.25?8.:floor(fract(iRoot.w*.159154943)*8.);
    vec2 local=fract(vMark*4.);
    vMark=vec2(0.,1.)+local;
    float tint=fract(iSize.w);
    vGroveColor.rgb=pigment*mix(vec3(.76,.91,1.2),vec3(1.4,1.08,.8),tint);
    vGroveColor.rgb+=vec3(.157,.079,.002)*local.y*(.42+.58*tint);
    vSunSky.xy=vec2(.407+.213*lightDir.z,.45+.49*local.y);
    vGrovePos.w=profile;
  }else if(uv.y<.75 && fract(iRoot.w*.159154943)>.5){
    vMark+=vec2(-.5,.25);
  }
}
vFlame=effect;
if(effect.z>0. && type==1. && uv.x>0.){
  // The small leaf strokes char and glow in succession before dropping.
  float charred=clamp(effect.x*2.-detail.y,0.,1.);
  vFlame.x=charred;
  vFlame.z*=.12+smoothstep(.0,.12,charred)*(1.-smoothstep(.32,.65,charred));
}
`;
const fragment = /* glsl */ `
vec3 p=vGrovePos.xyz;
vec3 col=vGroveColor.rgb;
float type=floor(vGroveColor.w+.5);
float shade=clamp(outgoingLight.g,.0,1.);
float sunlight=vSunSky.x;
if(type>.5 && (type<1.5||type>2.5) && distance(p,cameraPosition)<.89)discard;
if(type>=5. && vMark.y>1.) {
  vec4 dab=texture(tCrown,vec3(vMark.x,vMark.y-1.,vGrovePos.w));
  if(dab.a<.34)discard;
  vec3 stroke=dab.rgb/dab.a;
  if(type==5.){
    float value=stroke.r;
    sunlight=clamp(sunlight+(stroke.g-.5)*vSunSky.z+(value-.47)*.92+(vMark.y-1.5)*.39,.04,1.);
    float glint=clamp((value-.62)*3.43,.0,1.);
    col*=(.27+1.38*value)*(vec3(.6,.73,.92)+vec3(.58,.45,.26)*value);
    col+=vec3(.437,.27,.008)*glint*glint;
    col=mix(col,vec3(.124,.061,.039),stroke.b);
  }else{
    col=col*(2.*stroke.r)+vec3(.14,.36,.032)*stroke.g+vec3(1.,.77,.55)*stroke.b;
  }
}else if(type>.5 && vMark.x>0.) {
  vec4 dab = texture2D(tBrush,vMark);
  if(dab.a < .29) discard;
  col *= dab.r*2./max(dab.a,.48);
  if(type==5.)col=mix(col,vec3(.125,.058,.025),dab.g);
  else if(type==3. && vMark.x<.5 && vMark.y>.5) {
    col=mix(col,vec3(.08,.18,.022),step(.68,dab.g));
    col+=vec3(.42,.2,.105)*step(.18,dab.g)*step(dab.g,.64);
  } else col *= mix(vec3(1.),vec3(.155,.095,.062),dab.g);
  if(type==5.){
    vec2 local=fract(vMark*4.)-.5;
    sunlight=clamp(sunlight+local.x*vSunSky.z*1.21+local.y*.72,.05,1.);
    col*=.98+.54*local.y;
  }else if(type==1.){
    // A spray represents many needles at different angles. When sunlight
    // grazes its flat carrier, an individual shadow texel can stretch all
    // the way across it. Resolve that streak towards the mean leaf light.
    float incidence=abs((mat3(viewMatrix)*uSun).z);
    shade=mix(.16+.42*vSunSky.y,shade,.15+.85*smoothstep(.045,.38,incidence));
  }
}else if(type>.5&&type<1.5){
  vec2 tc=vec2(dot(p,vec3(.64,.02,.72)),dot(p,vec3(.24,.77,-.46)));
  vec2 stroke=vMark.x<0.?abs(fract(vMark)*2.-1.):fract(tc*.5);
  vec2 sampleUv=vec2(vMark.x<0.?.505:.755,.755)+stroke*.24;
  col*=.21+1.71*texture2D(tBrush,sampleUv).r;
}
vec3 magic=vFlame;
if(type==2. || (type==0. && vGrovePos.w<.2)) {
  magic = max(magic,stateAt(p.xz).rgb * (type==2. ? 1.:.65));
}
if(type<.5) {
  vec4 grain=texture2D(tGroveBark,vMark);
  if(vMark.x<0.){
    // Pale sapwood and off-centre growth rings on exposed cuts. Fade
    // the fine rings before they narrow to subpixel stripes in motion.
    vec2 endFace=vec2(-vMark.x,vMark.y)*2.-1.;
    float r=length(endFace);
    float d=length(endFace*vec2(.97,1.07)+vec2(.12,-.047));
    float edge=smoothstep(.74,.92,r+.032*(grain.g-.5));
    float ring=.5+.5*cos(d*43.+grain.r*2.1);
    ring*=1.-smoothstep(.035,.125,fwidth(d));
    col*=.78+.48*grain.r+.19*smoothstep(.53,.8,r)-.3*ring*ring;
    col=mix(col,vec3(.112,.043,.017),edge);
    magic.x*=.39+.61*edge;
    magic.z*=.08+.35*edge;
  }else{
    col=paintBark(col,grain,1.-smoothstep(.0,.124,vGrovePos.w));
    magic.z*=.055+.59*smoothstep(.56,.75,grain.b);
    float dapples=smoothstep(.57,.738,grain.b);
    col *= mix(vec3(.98,1.,1.06),vec3(1.71,1.39,.98),dapples);
    sunlight *= .66+.63*dapples;
  }
} else if(type>1.5 && type<2.5){
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  sunlight=mix(sunlight,max(0.,dot(uSun,face)),.67);
  vec2 stoneUV=vec2(dot(p.xz,vec2(.84,.57)),p.y*1.25+dot(p.xz,vec2(.12,-.115)));
  float band=texture2D(tBrush,stoneUV*.048).b;
  // Paint each facet on its broadest plane. Keep the moss on the
  // shelves of tall cliffs, with a broken fringe over the edge.
  vec2 plane=abs(face.y)>.63?p.xz:vec2(abs(face.z)>.69?p.x:p.z,p.y);
  vec4 mineral=texture2D(tGroveBark,plane*vec2(.28,.43));
  col*=.436+.407*band+.235*mineral.r+.17*mineral.b+.17*vSunSky.z;
  float edge=vGrovePos.w+.17*band+.18*face.y+.21*mineral.g+.23*(mineral.b-.5);
  float moss=smoothstep(.71,.85,edge-.205*vMark.y);
  float speckle=.64*mineral.b+.36*band+.24*mineral.g;
  vec3 lichen=mix(vec3(.089,.178,.037),vec3(.388,.52,.054),smoothstep(.32,.69,speckle));
  col=mix(col,lichen*(.61+.74*band),moss*.89);
  col*=.72+.28*smoothstep(-.14,.36,vGrovePos.w+.084*(mineral.b-.5));
}
float ice=magic.y*(.62+.38*vSunSky.y);
col=mix(col,vec3(.046,.021,.013),magic.x);
col=mix(col,uFrost,min(ice,1.));
vec3 shadeCol=lit(col,shade*sunlight,vSunSky.y);
shadeCol+=col*lamps(p)+magic.z*vec3(2.,.31,.024)*(.43+.42*sin(uNow*13.+vSunSky.z*9.));
if(uCutGlow.x>0.)shadeCol+=cutSeam(p);
gl_FragColor=vec4(air(shadeCol,p),1.);
`;

// Rift uses the same hinge and launch as Meadow. Each instance
// already carries its actual root and identifier, including ids above
// the original 64-uniform budget. Apply it to the shadow pass as well.
function fold(s) {
  s.vertexShader = s.vertexShader.replace(
    '#include <project_vertex>',
    `if(uFold.w>0. || uRiftPhase.z>0.) transformed+=riftTreeAt(transformed,max(0.,-iFall.w),iRoot.xyz);
    #include <project_vertex>`,
  );
}
// Reuse the native transform in depth without declaring unrelated sky
// and lighting uniforms in a depth-only program.
const partShader = AIR.slice(AIR.indexOf('uniform sampler2D tParts;'), AIR.indexOf('float aHash('));

export function groveMaterials(air) {
  const atlas = brushes();
  const crowns = crownAtlas(2);
  paintGarden(crowns);
  const material = shadowed(air, {
    key: air.rift ? 'vale-grove-rift-v8' : 'vale-grove-v8',
    side: T.FrontSide,
    vertexPars: transform + (air.rift ? foldAtShader : '') + varying + 'attribute vec3 pigment;\n',
    vertex,
    fragmentPars: varying + 'uniform sampler2D tBrush; uniform sampler2DArray tCrown;\n' + barkShader,
    fragment,
  });
  const compile = material.onBeforeCompile;
  const bark = bindBark(material);
  material.onBeforeCompile = (s, r) => {
    compile(s, r);
    if (air.rift) fold(s);
    s.uniforms.tBrush = { value: atlas };
    s.uniforms.tCrown = { value: crowns };
    s.uniforms.tGroveBark = { value: bark };
  };
  // Only trunks and the large canopy masses are drawn in the depth pass.
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  depth.onBeforeCompile = (s) => {
    air.share(s);
    s.uniforms.tBrush = { value: atlas };
    // Each crown projects its own pattern through the entire depth of its
    // branches. The openings line up along the sunlight direction even
    // where two or three layers of that tree overlap in the shadow map.
    s.vertexShader =
      'uniform sampler2D tState; uniform vec3 uSun; varying vec3 vCanopy;\n' +
      'uniform vec2 uGustDir; uniform float uNow; uniform vec4 uTwist; uniform vec4 uHole;\n' +
      partShader +
      transform +
      (air.rift ? foldAtShader : '') +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
        float part=grovePart();
        vec3 transformed=grow(position,treeYaw(iRoot.w),leafLoss(part,groveMagic().x),part);
        vec2 projected=transformed.xz-transformed.y*uSun.xz/max(uSun.y,.1);
        vCanopy=vec3((projected+iRoot.xz)*.158,detail.x);
      `,
      );
    if (air.rift) fold(s);
    s.fragmentShader =
      'varying vec3 vCanopy; uniform sampler2D tBrush;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
        if(abs(vCanopy.z-1.)<.25 && texture2D(tBrush,vCanopy.xy).b>.566)discard;
      `,
      );
  };
  depth.customProgramCacheKey = () => air.rift ? 'vale-grove-depth-rift-v6' : 'vale-grove-depth-v6';
  return {
    material,
    depth,
    dispose() {
      material.dispose();
      depth.dispose();
      atlas.dispose();
      crowns.dispose();
    },
  };
}
