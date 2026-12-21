// One opaque material shared by the whole district. Surface coordinates are
// in metres. Masonry courses span separate destructible panels on a façade.
import { PANE_PAINT } from './room-glass.js';
import { RUG_PAINT } from './rooms-rugs.js';
import { GLASS_PAINT } from './lamp-glass.js';
import { ROOM_VERTEX, ROOM_PAINT, FLOOR_SHADOW } from './interior-light.js';
import { BOOK_PAINT } from './architecture-bindings.js';
import { BED_PAINT } from './rooms-bedding.js';
import { shadowed } from '../air.js';
import { bindBrush } from './surfaces.js';
import { BRIDGE_PAINT } from './roads-surface.js';
import { ENAMEL, ESCAPEMENT } from './clock-enamel.js';
import { landscapes } from './architecture-art.js';
import { createPortraits, PORTRAIT_PAINT } from './room-portraits.js';

const materials = [
  'plain',
  'stone',
  'brick',
  'slate',
  'tile',
  'plaster',
  'wood',
  'plank',
  'thatch',
  'glass',
  'metal',
  'cloth',
  'grass',
  'glow',
  'log',
  'panel',
  'leaded',
  'emblem',
  'loaf',
  'candle',
  'spool',
  'book',
  'bottle',
  'mug',
  'fish',
  'apple',
  'anchor',
  'cobble',
  'rug',
  'awning',
  'flag',
  'sail',
  'stained',
  'wetstone',
  'clay',
  'casement',
  'tomes',
  'vellum',
  'copper',
  'weave',
  'lantern',
  'bouquet',
  'crust',
  'bolt',
  'firebox',
  'paperlamp',
  'binding',
  'moulding',
  'curtain',
  'baked',
  'wick',
  'portrait',
  'dial',
  'gear',
  'livery',
];
const materialIndex = new Map(materials.map((name, i) => [name, i]));
// Variants use spare fractions of existing surface types. Keep everything
// on the district's one instanced material, including on Low.
materialIndex.set('limestone', materialIndex.get('grass') + 0.25);
materialIndex.set('ensign', materialIndex.get('flag') + 0.25);
for (const [i, name] of ['watchGlass', 'moonGlass', 'silkGlass', 'guildGlass'].entries()) {
  materialIndex.set(name, materialIndex.get('lantern') + [0.125, 0.25, 0.375, 0.0625][i]);
}
materialIndex.set('rosePane', materialIndex.get('leaded') + .125);
materialIndex.set('windPane', materialIndex.get('leaded') + .25);
materialIndex.set('bottlePane', materialIndex.get('leaded') + .375);
materialIndex.set('quarryPane', materialIndex.get('leaded') + .0625);
materialIndex.set('lampCollar', materialIndex.get('lantern') + 0.4375);
materialIndex.set('kilim', materialIndex.get('rug') + 0.125);
materialIndex.set('windrose', materialIndex.get('rug') + 0.250);
materialIndex.set('blossom', materialIndex.get('rug') + 0.375);
materialIndex.set('fringe', materialIndex.get('rug') - 0.375);
materialIndex.set('roseRunner', materialIndex.get('rug') - 0.3125);
materialIndex.set('marinerRunner', materialIndex.get('rug') - 0.25);
materialIndex.set('astralRunner', materialIndex.get('rug') - 0.1875);
materialIndex.set('runner', materialIndex.get('rug') - 0.125);
materialIndex.set('linen', materialIndex.get('cloth') + 0.0625);
materialIndex.set('patchwork', materialIndex.get('cloth') + 0.125);
materialIndex.set('ticking', materialIndex.get('cloth') + 0.1875);
materialIndex.set('coverlet', materialIndex.get('cloth') + 0.25);
materialIndex.set('bindingBack', materialIndex.get('binding') + 0.25);
materialIndex.set('decking', materialIndex.get('plank') + 0.25);
materialIndex.set('endGrain', materialIndex.get('bolt') + 0.25);
materialIndex.set('bridgePlanks', materialIndex.get('plank') + 0.375);
materialIndex.set('bridgeSetts', materialIndex.get('cobble') + 0.25);
materialIndex.set('streetSetts', materialIndex.get('cobble') + 0.375);
materialIndex.set('flagstone', materialIndex.get('stone') + 0.25);
landscapes.forEach((name,i) => materialIndex.set(name, materialIndex.get('portrait')+i/16));
materialIndex.set('pinion', materialIndex.get('gear') + .25);
materialIndex.set('quayStone', materialIndex.get('wetstone') + .25);
materialIndex.set('cellarWest', materialIndex.get('cobble') + .0625);
materialIndex.set('cellarEast', materialIndex.get('cobble') + .125);
materialIndex.set('cellarBack', materialIndex.get('cobble') + .1875);
materialIndex.set('innDeck', materialIndex.get('plank') + .125);
materialIndex.set('miniatureSun', materialIndex.get('glow') + .25);
export function materialID(mat) {
  return materialIndex.get(mat) ?? 0;
}

// Width of a cut edge in metres. Deliberately leave large shared planes
// flat so there is no highlight along a seam between destructible panels.
export function edgeSize({ mat, role, w, h, d, parent, room }) {
  // The sign tags just the nonphysical ornaments of the common stair kit.
  if (role === 'trim' && room?.tall && parent?.includes('/step-')) return -.014;
  if (role === 'floor' || role === 'roof' || role === 'window') return 0;
  const small = Math.min(w, h, d);
  if (small < 0.023) return 0;
  if (role === 'wall' && small < 0.47 && Math.max(w, d) > 0.57 && h > 0.28) return 0;
  if (mat === 'moulding') return 0.012;
  if (mat === 'binding' || mat === 'bindingBack') return 0.010;
  if (mat === 'metal' || mat === 'copper') return Math.min(0.016, small * .145);
  if (mat === 'stone' || mat === 'brick') return Math.min(0.051, small * .132);
  if (mat === 'wood' || mat === 'plank' || mat === 'panel' || mat === 'log')
    return Math.min(0.035, small * .13);
  if (mat === 'cloth' || mat === 'plain' || mat === 'tomes') return Math.min(.025, small * .21);
  return 0;
}

// The authoring pass can supply a corner occlusion mask, in local X/Z
// order (--, +-, -+, ++). Generic pieces receive no extra shading.
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Analytic corner occlusion in the building frame. The shell encloses a
// room, with extra shade near the floor, walls and eaves. Computing it
// once at batch time avoids a screen-space pass and per-frame scene queries.
export function architectureAO(desc, model, low, high) {
  const room = desc.room;
  if (!room) return false;
  const { w, h, d, role, pitch = 0, roll = 0 } = desc;
  const dx = desc.x - room.x,
    dz = desc.z - room.z;
  const x = dx * room.c - dz * room.s,
    y = desc.y - room.y,
    z = dx * room.s + dz * room.c;
  const cr = Math.cos(roll),
    sr = Math.sin(roll);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const cy = Math.cos(desc.yaw - room.yaw),
    sy = Math.sin(desc.yaw - room.yaw);
  for (let i = 0; i < 8; i++) {
    const px = (i & 1 ? w : -w) * 0.5,
      py = (i & 4 ? h : -h) * 0.5,
      pz = (i & 2 ? d : -d) * 0.5;
    // Local YXZ rotation, including sloping handrails and roof sections.
    const u = px * cr - py * sr,
      v = px * sr + py * cr,
      b = v * sp + pz * cp;
    const height = y + v * cp - pz * sp;
    const edgeX = room.halfW - Math.abs(x + u * cy + b * sy);
    const edgeZ = room.halfD - Math.abs(z - u * sy + b * cy);
    const dx = clamp01(1 - edgeX * 0.94),
      dz = clamp01(1 - edgeZ * 0.94);
    const depth = Math.min(edgeX, edgeZ);
    const exposure = role === 'floor' ? 1 : clamp01((depth + 0.025) * 3.46);
    const indoor = exposure * clamp01((room.eave - height + 0.21) * 3.25);
    const above = height - (room.tall && height >= room.upper - 0.03 ? room.upper : 0);
    const foot = clamp01(1 - Math.abs(above) * 1.3);
    const contact = 0.12 * Math.max(dx, dz) + 0.15 * dx * dz + 0.12 * foot;
    const soffit = clamp01(1 - Math.abs(above - 3.17) * 2.4);
    const occlusion = indoor * (0.17 + contact + 0.06 * soffit) + (1 - indoor) * (0.14 * foot + 0.1 * soffit);
    (i < 4 ? low : high)[i & 3] = Math.max(0.41, 1 - occlusion);
  }
  return true;
}

const varyings = /* glsl */ `
// The material channel also holds the fractional seed for book bindings.
flat varying vec4 vHouseColor;
#ifdef VALE_COMPACT
// Direction only needs |x|-|z| and |y|-|z| for the two plane tests.
// Use the spare lanes of the two metre coordinates and the normal for
// those differences and AO. Never halve world coordinates or UVs.
varying vec4 vHousePoint;
varying vec4 vHouseTexel;
varying mediump vec4 vHouseNormalAO;
#define vHousePos vHousePoint.xyz
#define vHouseLocal vHouseTexel.xyz
#define vHouseN vHouseNormalAO.xyz
#define vHouseFace vec4(vHousePoint.w,vHouseTexel.w,0.,vHouseNormalAO.w)
varying mediump vec4 vChamfer;
varying mediump vec4 vRoom;
#else
varying vec3 vHousePos;
varying vec3 vHouseN;
varying vec4 vHouseFace;
varying vec3 vHouseLocal;
varying vec4 vChamfer;
varying vec4 vRoom;
#endif
flat varying vec4 vHouseLamp;
flat varying vec4 vHouseSize;
`;

const vertex = /* glsl */ `#include <begin_vertex>
  // Lambert's green channel is the directional shadow mask. Leave it white
  // until the final pigment and sky bounce are applied in the fragment.
  vColor.rgb = vec3(1.0);
  // Dynamic debris has a vec3 scale, so its default fourth component is 1.
  vHouseSize = vec4(max(aScale.xyz, vec3(0.001)), aScale.w < 0.1 ? abs(aScale.w) : 0.0);
  if (aScale.w < 0. && uRailMask.w > .5) {
    vec3 stop=uRailMask.xyz-cameraPosition;
    vec3 rail=instanceMatrix[3].xyz-cameraPosition;
    float t=clamp(dot(rail,stop)/max(dot(stop,stop),.037),0.,.85);
    vec3 axis=abs(rail-stop*t);
    float lateral=length(axis.xz);
    float skin=max(lateral,axis.y*.72);
    float fade=smoothstep(.66,1.05,skin);
    // Reduce section thickness locally, keeping bars attached at full
    // length. Subpixel remnants collapse to a degenerate primitive.
    if (vHouseSize.z > .37) transformed.xy*=fade;
    else if (vHouseSize.y > .37) transformed.xz*=fade;
    else transformed*=fade;
  }
  vChamfer = vec4(0.);
  if (vHouseSize.w > 0.) {
    vec3 light = (uSun*.67 + vec3(0.,.64,0.)) * mat3(instanceMatrix) / vHouseSize.xyz;
    vChamfer = abs(normal.y) > .5 ? vec4(position.xz,light.xz) :
      abs(normal.x) > .5 ? vec4(position.zy,light.zy) : vec4(position.xy,light.xy);
  }
  vHouseColor = vec4(instanceColor, aMat);
  if(aMat==36.0 || aMat==37.0) vHouseColor.w+=0.46*fract(dot(instanceMatrix[3].xyz,vec3(0.193,0.564,0.816)));
  if(aMat==54.0) {
    float t=3.1*uNow+1.93*position.x-3.74*position.y;
    float k=(.5-position.y);
    transformed.z+=.64*sin(t)*k*k;
    transformed.x+=.027*sin(t+1.71)*k;
  }
  if(aMat==50.0){
    // The flame grows from the wick. Pin the root while flexing the tip
    // and bias the volume down into a drop instead of a cone.
    float f=position.y+.5;
    float time=uNow*5.78+dot(instanceMatrix[3].xyz,vec3(6.71,9.56,11.3));
    float drift=sin(time)+.41*sin(time*1.97);
    transformed.xz*=1.13-1.05*f;
    transformed.x+=f*f*(.156*drift-.064);
    transformed.z+=f*f*(.086*cos(time*1.13));
    transformed.y+=f*(.094+.066*sin(time*1.417));
  }
  if(aMat==41.0){
    // The florist uses a single geometry. The two texture channels encode
    // leaf, bloom or pollen and the individual petal's pigment strength.
    vec3 leaf = mix(vec3(0.043,0.161,0.037),vec3(0.226,0.438,0.052),uv.y);
    vec3 flower = mix(instanceColor*0.68,instanceColor+vec3(0.17,0.104,0.090),uv.y);
    vHouseColor = vec4(uv.x<0.5 ? leaf : uv.x<1.5 ? flower : vec3(1.0,0.54,0.052),0.0);
  }
  vHouseLocal = position * vHouseSize.xyz;
  if(aMat==6.) {
    // Cut consecutive stair treads and short boards from different strips
    // of the same timber, even where all dimensions match.
    vec3 band=fract(instanceMatrix[3].zxy*vec3(.733,1.10,1.212));
    vHouseLocal+=band*vec3(3.17,1.99,3.42);
  }
  if(aMat==49.0) {
    // No surface coordinates are needed on the rolls. Use the smooth
    // interpolant for gradients from the crust to the pale scoring.
    vHouseLocal=mix(instanceColor*uv.x,vec3(.96,.664,.296),uv.y);
  }
  if ((aMat > 0.5 && aMat < 2.5) || (aMat > 4.5 && aMat < 5.5)
      || (aMat > 13.5 && aMat < 15.5) || (aMat>26.5 && aMat<27.5) || aMat==7.25 || aMat==7.125) {
    // Project the building's world position onto each of its three local axes.
    // This keeps adjacent stones and timbers aligned, even on a rotated street.
    vHouseLocal += (instanceMatrix[3].xyz * mat3(instanceMatrix)) / vHouseSize.xyz - 0.5*vHouseSize.xyz;
  }
  // The cobbled ramps bend along X. Retain distance to the bridge
  // centreline on Z for the faint, continuous pair of cart tracks.
  if(aMat==27.0) vHouseLocal.z=position.z*vHouseSize.z;
  // Only the buried faces change. Keep the taproom's original projected
  // masonry on the inside and the same decking on the underside and edges.
  if (aMat>27. && aMat<27.25) {
    bool bank = aMat==27.0625 ? normal.x<-.5 : aMat==27.125 ? normal.x>.5 : normal.z<-.5;
    vHouseColor.w = bank ? 27.0625 : 27.;
    if (bank) vHouseLocal = position*vHouseSize.xyz*vec3(.69,.74,.69);
    else vHouseLocal.z = position.z*vHouseSize.z;
  } else if (aMat==7.125) {
    vHouseColor.w = normal.y>.5 ? 7.375 : 7.25;
    if (normal.y>.5) {
      vHouseSize.xz *= .57;
      vHouseLocal = position*vHouseSize.xyz;
      vHouseColor.rgb *= vec3(.89,.96,1.07);
    }
  }
  #ifdef VALE_COMPACT
    vHouseN = mat3(modelMatrix) * (mat3(instanceMatrix) * (normal / (vHouseSize.xyz * vHouseSize.xyz)));
  #else
    vHouseN = mat3(modelMatrix) * mat3(instanceMatrix) * (normal / (vHouseSize.xyz * vHouseSize.xyz));
  #endif
  ${ESCAPEMENT}
  if(aMat>29.5 && aMat<31.5) {
    // Cloth is a purely visual child of the mast, unaffected by game state.
    float x=position.x+0.5, y=position.y+0.5;
    float wind=uNow*2.28+dot(instanceMatrix[3].xz,vec2(0.349,0.158));
    vec2 slope;
    if(aMat<30.5) {
      float t=wind-x*5.32+y*0.41;
      float ripple=0.064*sin(t)+0.018*sin(2.21*t+wind);
      transformed.z+=vHouseSize.x*x*ripple/vHouseSize.z;
      transformed.y-=x*x*(0.035+0.016*cos(t))/vHouseSize.y;
      slope=vec2(ripple-x*5.32*(0.064*cos(t)+0.0398*cos(2.21*t+wind)),0.0);
    } else {
      float t=wind*0.61+6.2832*x;
      float full=0.326+0.058*sin(t)+0.026*sin(wind);
      float swell=sin(3.14159*y);
      transformed.z+=swell*full/vHouseSize.z;
      slope=vec2(0.3644*cos(t)*swell/vHouseSize.x,3.14159*cos(3.14159*y)*full/vHouseSize.y);
    }
    vHouseN-=(normal.z/vHouseSize.z)*(mat3(modelMatrix)*mat3(instanceMatrix)*vec3(slope/vHouseSize.xy,0.0));
  }
  #ifdef VALE_COMPACT
    // Same order as Three's shadow coordinates. Reuse this position there.
    vHousePos = (modelMatrix * (instanceMatrix * vec4(transformed, 1.0))).xyz;
  #else
    vHousePos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
  #endif
  if (aMat == 27.25 || aMat == 27.375 || aMat == 7.375) {
    // Only intact walking faces inherit the street. Cut sides and moving
    // debris retain their local stone or timber surface coordinates.
    if (normal.y < 0.5 || aScale.w >= 0.1) vHouseColor.w = aMat == 27.375 ? 1.0 : aMat == 27.25 ? 27.0 : 7.0;
    else if (aMat > 26.5) {
      // Gate traffic follows local Z, angled decks follow local X.
      float across = aMat == 27.375 ? position.x * vHouseSize.x : position.z * vHouseSize.z;
      vHouseColor.w = 27.25;
      vHouseLocal = vec3(vHousePos.x, across, vHousePos.z);
    }
    else {
      vec2 along = instanceMatrix[2].zx * vec2(1.0, -1.0) / vHouseSize.z;
      vHouseLocal.x = dot(vHousePos.xz, along);
    }
  }
  if (aMat>2.5 && aMat<4.5) {
    // Across a pair of pitched roof slabs, both runs overlap downhill.
    float downX=instanceMatrix[0].y/vHouseSize.x, downZ=instanceMatrix[2].y/vHouseSize.z;
    if(abs(downZ)>abs(downX)) {
      vHouseLocal.xz=vHouseLocal.zx;
      vHouseSize.xz=vHouseSize.zx;
      downX=downZ;
    }
    if(downX>0.0)vHouseLocal.x=-vHouseLocal.x;
  }
  vec3 corner=clamp(position+0.5,0.0,1.0);
  vec4 xzWeight=vec4(1.0-corner.x,corner.x,1.0-corner.x,corner.x)
              *vec4(1.0-corner.z,1.0-corner.z,corner.z,corner.z);
  vec4 hFace = vec4(abs(normal),dot(xzWeight,mix(aAOLow,aAOHigh,corner.y)));
  // Round copper roofs need a single plane for the patina's pixel footprint.
  // Switching axes midway through a cone facet leaves dark, unpainted dots.
  if (aMat == 38.0 && aScale.w == 0.0) hFace.xyz = vec3(0., 1., 0.);
  #ifdef VALE_COMPACT
    vHousePoint.w = hFace.x-hFace.z;
    vHouseTexel.w = hFace.y-hFace.z;
    vHouseNormalAO.w = hFace.w;
  #else
    vHouseFace = hFace;
  #endif
  vHouseLamp = aLantern;
  ${ROOM_VERTEX}
`;

const detail = /* glsl */ `
#ifdef VALE_COMPACT
const bool uValeFine = false;
#else
uniform bool uValeFine;
#endif
uniform sampler2D tValeBrush;
vec4 trowel(vec2 uv, float width) {
  // Explicit LOD since instances of different materials share a single
  // draw and the sample can be inside a nonuniform branch.
  return textureLod(tValeBrush,uv,log2(max(1.,width*435.2)))-.5;
}
float houseRand(vec2 c) {
  vec3 p = fract(c.xyx * vec3(0.1031, 0.103, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
${BRIDGE_PAINT}
float houseWash(vec2 uv) {
  vec2 cell=floor(uv), v=fract(uv);
  v = v*v*(3.0-2.0*v);
  return mix(mix(houseRand(cell),houseRand(cell+vec2(1,0)),v.x),
             mix(houseRand(cell+vec2(0,1)),houseRand(cell+1.0),v.x),v.y);
}
float houseJoint(vec2 uv, vec2 cell, float aa) {
  vec2 d = (0.5 - abs(fract(uv) - 0.5)) * cell;
  return 1.0 - smoothstep(0.0, 0.029 + aa, min(d.x,d.y));
}
// Gilded wayfinding marks read from both directions along a narrow lane.
// A shared little roundel replaces a texture atlas and lettering meshes.
float signRect(vec2 p,vec2 extent) {
  vec2 d=abs(p)-extent;
  return max(d.x,d.y);
}
float guildMark(vec2 p,float m) {
  vec2 q=abs(p);
  if(m<17.5) {
    float star=0.86*min(q.x,q.y)+0.26*max(q.x,q.y)-0.088;
    return max(star,0.059-length(q));
  } else if(m<18.5) {
    // A pretzel, with two lobes, a single curved heel and a crossed knot.
    float lobe=max(abs(length(vec2(q.x-0.114,p.y-0.069))-0.144)-0.032,0.065-p.y);
    float heel=max(abs(length(vec2(p.x,p.y-0.069))-0.258)-0.033,p.y-0.071);
    float knot=max(abs(q.x-0.735*abs(0.031-p.y))-0.035,max(p.y-0.076,-p.y-0.183));
    return min(lobe,min(heel,knot));
  } else if(m<19.5){
    float wax=signRect(p+vec2(0,0.087),vec2(0.085,0.134));
    float flame=length((p-vec2(0,0.182))*vec2(1.55,1.0))-0.106;
    return min(flame,min(wax,signRect(p+vec2(0,0.224),vec2(0.19,0.03))));
  } else if(m<20.5){
    float spool=min(signRect(q,vec2(0.141,0.207)),signRect(q-vec2(0,0.216),vec2(0.215,0.038)));
    float thread=abs(mod(p.y+0.051-p.x*0.16,0.102)-0.051);
    return max(spool,min(0.016-thread,0.156-q.y));
  } else if(m<21.5){
    float book=signRect(vec2(q.x,p.y-0.28*q.x),vec2(0.283,0.175));
    return max(book,0.021-q.x);
  } else if(m<22.5){
    float vial=length(p+vec2(0,0.087))-0.19;
    return min(vial,signRect(p-vec2(0,0.17),vec2(0.082,0.122)));
  } else if(m<23.5){
    float mug=signRect(p+vec2(0.046,0.006),vec2(0.164,0.198));
    return min(mug,abs(length(p-vec2(0.14,0))-0.10)-0.031);
  } else if(m<24.5){
    float fish=length((p-vec2(0.05,0))*vec2(0.54,1))-0.131;
    float tail=max(-p.x-0.30,q.y+p.x+0.141);
    return min(tail,max(fish,0.029-length(p-vec2(0.181,0.012))));
  } else if(m<25.5){
    float apple=length(vec2(q.x-0.066,p.y+0.053))-0.171;
    float stem=signRect(vec2(p.x-0.26*p.y,p.y-0.158),vec2(0.028,0.104));
    return min(apple,stem);
  }
  float hook=max(abs(length(p-vec2(0,0.01))-0.224)-0.035,p.y+0.032);
  float ring=abs(length(p-vec2(0,0.194))-0.074)-0.023;
  float stock=signRect(p-vec2(0,0.094),vec2(0.134,0.023));
  float fluke=signRect(vec2(q.x,p.y)-vec2(0.222,-0.079),vec2(0.056,0.019));
  return min(min(stock,fluke),min(ring,min(hook,signRect(p+vec2(0,0.051),vec2(0.028,0.183)))));
}
// A shallow brick reveal lets the fire stay flush to the existing wall.
// Burning coals and three tongues of flame share the game clock. The real
// lamp on the same piece warms the bread rack and vanishes when breached.
vec3 bakeFire(vec2 p,vec3 surround){
  float arch=max(length(vec2(p.x,max(0.0,p.y)))-0.457,-0.427-p.y);
  float t=uNow*3.76;
  vec2 tile=p*vec2(5.0,8.0);
  tile.x+=mod(floor(tile.y),2.0)*0.5;
  float mortar=houseJoint(tile,vec2(0.24,0.15),0.004);
  float falloff=1.0-smoothstep(0.04,0.76,length(p+vec2(0.0,0.235)));
  vec3 color=mix(vec3(0.125,0.043,0.021),vec3(1.36,0.356,0.038),falloff);
  color*=0.83+0.31*houseRand(floor(tile))-0.24*mortar;
  color*=0.42+0.63*smoothstep(-0.019,0.144,-arch);
  float y=p.y+0.262;
  float x=p.x+0.057*sin(5.8*y+t)*max(y,0.0)*2.43;
  float flare=0.476+0.063*sin(t*1.45)-abs(x+0.029)*3.19;
  float side=0.237+0.07*sin(t*2.11+x*7.32)-abs(abs(x)-0.18)*2.52;
  float plume=max(max(flare,side),0.23-abs(x)*0.69);
  float fire=plume-y+0.183*(houseWash(vec2(x*11.7,y*3.98-t))-0.48);
  float flame=smoothstep(-0.031,0.017,fire)*smoothstep(-0.057,0.017,y);
  vec3 hot=mix(vec3(2.93,0.574,0.018),vec3(4.82,2.85,0.52),smoothstep(0.013,0.209,fire));
  color=mix(color,hot,flame);
  float coal=1.0-smoothstep(-0.017,0.033,y-0.035*sin(x*34.63));
  float crack=houseWash(vec2(p.x*18.67,p.y*30.48-t*0.19));
  color=mix(color,mix(vec3(0.051,0.012,0.007),vec3(1.97,0.254,0.033),smoothstep(0.47,0.77,crack)),coal);
  return mix(color,surround,smoothstep(-0.016,0.021,arch));
}
${BOOK_PAINT}
${PORTRAIT_PAINT}
${ENAMEL}
${GLASS_PAINT}
${PANE_PAINT}
${RUG_PAINT}
vec3 housePaint(vec3 base, float m, vec2 uv, vec2 size, bool top, float aa) {
  vec2 p = uv + 0.5 * size;
  #ifdef VALE_COMPACT
  // Route the common stone, tile, plaster and timber directly past
  // the furniture, shop displays and sailcloth.
  if (m > 26.5) {
  #endif
  if(m>43.5) {
    if(m==54.0) {
      vec2 norm=uv/size;
      vec2 seam=abs(norm);
      float fork=norm.y+.5-.214*(1.-2.*seam.x);
      float d=min(fork,.5-seam.x);
      float stripe=min(abs(d-.041)-.017,abs(d-.09)-.004);
      float star=guildMark((norm-vec2(0.,.042))*vec2(1.76,2.66),17.);
      base*=.84+.21*cos(14.5*norm.x);
      base=mix(vec3(.987,.57,.147),base,smoothstep(-.004,.013,min(stripe,star)));
    } else if(m==47.){
      // Matched ogee shoulders catch a thin highlight on the inside edge.
      vec2 board = size.x >= size.y ? uv : uv.yx;
      float d=.5*min(size.x,size.y)-abs(board.y);
      float line=1.-smoothstep(.002,.005+aa,abs(d-.017));
      float bead=1.-smoothstep(.002,.005+aa,abs(d-.024));
      base*=1.-.64*line+.56*bead+.11*sin(board.y*191.+sin(board.x*5.));
      base*=.77+.42*houseWash(board*vec2(1.94,32.7));
    } else if(m==48.){
      vec2 q=uv/size;
      float v=abs(q.y+.067);
      float seam=abs(abs(q.y)-.420);
      float key=abs(fract(q.x*6.+.5)-.5);
      float braid=min(abs(seam-.015),abs(v-.022));
      float stitch=1.-smoothstep(.002,.005+aa,braid);
      float hem=1.-smoothstep(.021,.029+aa,v);
      float dotline=1.-smoothstep(.013,.029+aa,seam+.075*key);
      float fold=cos(q.x*19.15);
      base*=.89-.16*fold;
      if (uValeFine) {
        base*=.85+.31*houseWash(uv*vec2(67.,7.97));
      }
      base=mix(base,vec3(.71,.354,.062),.83*hem);
      base=mix(base,vec3(1.,.715,.247),max(stitch,.75*dotline));
    } else if(m>45.5 && m<46.5) {
      base=bindVolume(base,uv,size,top,vHouseFace.x>vHouseFace.z,aa,m);
    }
  } else if(m>42.5){
    if(m==43.25) {
      // The blade crosses the heart at different heights on neighbouring
      // planks. Most ends show only an arc from an off-centre growth ring.
      vec2 seed=fract(size.y*vec2(21.36,17.27)+vec2(.261,.554));
      vec2 p=uv-vec2((seed.x-.5)*.94,(seed.y-.5)*size.y*.96);
      float r=length(p*vec2(1.,.83))+.006*sin(uv.y*22.+seed.x*4.)
            +.0035*sin(uv.x*27.+uv.y*16.);
      float t=r*(21.+6.3*seed.y)+.17*sin(r*27.);
      float ring=1.-smoothstep(.05,.21+aa*6.,abs(fract(t)-.5));
      float ink=1.-smoothstep(.006,.033,aa);
      float heart=1.-smoothstep(.008,.033,r);
      base*=.976+.049*sin(8.3*t)-.236*ink*ring-.222*heart;
    }else if(top){
      // A rolled bolt shows the concentric folds of dyed cloth at both ends.
      vec2 q=uv/size;
      float radius=length(q);
      float spiral=fract(8.3*radius+atan(q.y,q.x+0.000001)*0.159155);
      base*=0.74+0.36*smoothstep(0.07,0.39,spiral);
      base=mix(vec3(0.094,0.036,0.017),base,smoothstep(0.057,0.094,radius));
    }else{
      float selvage=abs(abs(uv.y/size.y)-0.369);
      base*=0.86+0.18*sin(uv.y*36.0);
      base=mix(vec3(0.75,0.472,0.141),base,smoothstep(0.011,0.025,selvage));
    }
  }else if(m>41.5){
    vec2 q=vHouseLocal.xz/vHouseSize.xz;
    float slash=abs(fract(3.4*(q.x-0.25*q.y)+0.5)-0.5);
    float cut=max(slash-0.097,abs(q.y)-0.438);
    float crust=smoothstep(-0.182,0.379,vHouseLocal.y/vHouseSize.y);
    if(vHouseSize.y>2.5*vHouseSize.x){
      q=vHouseLocal.xy/vHouseSize.xy;
      slash=abs(fract(4.7*q.y-0.26*q.x+0.5)-0.5);
      cut=max(slash-0.065,abs(q.x)-0.336);
      crust=smoothstep(-0.41,0.36,vHouseLocal.z/vHouseSize.z);
    }
    base*=mix(vec3(0.62,0.41,0.23),vec3(1.26,1.19,0.95),crust);
    base=mix(base,vec3(1.0,0.71,0.30),(1.0-smoothstep(0.002,0.051,cut))*crust);
  }else if(m>39.5){
    // Iron mullions and warm glass share one light source.
    vec2 pane=abs(uv/size);
    float bar=min(pane.x,abs(pane.y-0.251));
    float edge=max(pane.x,pane.y);
    float lead=max(1.0-smoothstep(0.014,0.052,bar),smoothstep(0.418,0.455,edge));
    base*=mix(vec3(1.35,1.13,1.35),vec3(0.89,0.71,0.32),edge);
    base=mix(base,vec3(0.046,0.023,0.018),lead);
  }else if(m>38.5) {
    // Coils run around a skep. Upright binding wraps tie each pair together.
    vec2 radial=vHouseLocal.xz;
    float turn=atan(radial.x,radial.y+0.000001)*0.15915494;
    float spacing=max(5.0,floor(vHouseSize.x*23.0));
    vec2 coil=vec2(turn*spacing,(top?length(radial):p.y)*19.0);
    float dent=abs(fract(coil.y)-0.5);
    float wrap=abs(fract(coil.x+0.10*mod(floor(coil.y),2.0))-0.5);
    float bind=1.0-smoothstep(0.063,0.133,wrap);
    float strand=0.93+0.09*sin(193.0*p.y+coil.x*1.64);
    base*=mix(strand*(1.17-0.52*smoothstep(0.25,0.50,dent)),
              0.78+0.28*cos(47.0*wrap),bind);
  } else if(m>37.5) {
    // Project onto the wall height for continuous mineral runs on round
    // domes, taking the azimuthal tint from world position.
    float oxidation=houseWash(vHousePos.xz*1.42+vHousePos.y*0.21);
    float drip=houseWash(vHousePos.xz*vec2(5.51,4.67)-vHousePos.y*0.53);
    float patina=smoothstep(0.42,0.71,0.72*oxidation+0.28*drip);
    base=mix(base*(0.78+0.42*drip),vec3(0.068,0.302,0.246)*(0.75+0.5*drip),patina);
  } else if(m>36.5) {
    base=bindManuscript(base,uv,size,top,aa,m);
  } else if(m>35.5) {
    base=bindTomes(base,uv,size,top,aa,m);
  } else if (m > 33.5) {
    base *= 0.95 + 0.049 * sin(p.y * 74.0);
    if(top) base*=0.58;
  } else if (m > 31.5) {
    vec2 q=uv/size;
    float r=length(q);
    float angle=atan(q.y,q.x+0.000001);
    float spoke=abs(sin(angle*5.0))*r*0.20;
    float petal=abs(r-0.312+0.066*cos(10.0*angle));
    float line=min(min(spoke,petal),abs(r-0.112))-0.008;
    vec3 glass=mix(base,base.brg,0.28+0.25*cos(5.0*angle));
    base=mix(vec3(0.046,0.028,0.061),glass,smoothstep(0.0,aa+0.008,line));
  } else if(m > 29.5) {
    vec2 canvas=uv/size+0.5;
    if(m<30.5){
      float edge=min(canvas.y,1.0-canvas.y);
      base=mix(base,vec3(0.91,0.56,0.14),1.0-smoothstep(0.015,0.031,edge));
      if(m>30.0){
        float badge=guildMark(uv/(size.y*1.37),26.0);
        base=mix(vec3(1.0,0.815,0.46),base,smoothstep(-0.009,0.012,badge));
      }
      base*=0.88+0.145*sin(canvas.x*12.6-2.3*uNow+canvas.y);
    }else{
      float gap=abs(fract(canvas.x*8.0)-0.5);
      base*=0.99-0.23*smoothstep(0.437,0.50,gap)-0.09*cos(canvas.x*50.265);
      float seam=min(canvas.x,1.0-canvas.x);
      float bands=min(abs(seam-0.039)-0.011,abs(seam-0.083)-0.005);
      float ink=0.71*(1.0-smoothstep(-0.003,0.003,bands));
      if(size.x>6.0){
        // Paint with the sail so its guild mark follows the bellied cloth.
        vec2 seal=uv/min(size.x,size.y);
        float anchor=guildMark(seal,26.0);
        float crest=min(anchor,abs(length(seal)-0.327)-0.009);
        ink=max(ink,0.86*(1.0-smoothstep(-0.004,0.004,crest)));
      }
      base*=mix(vec3(1.0),vec3(0.654,0.104,0.048),ink);
    }
  } else if (m > 28.5) {
    // Tension between the canvas battens. A thin fold runs along each seam.
    vec2 uv01=uv/size+0.5;
    float crease=1.0-smoothstep(0.011,0.10,min(uv01.x,1.0-uv01.x));
    base*=0.94+0.08*sin(uv01.x*6.2832+0.58)-0.21*crease;
    base*=0.97+0.052*sin(p.y*12.0+uv.x);
  } else if (m > 27.5) {
    if(m==27.625) base=boundEdge(base,uv,size,top,aa);
    else if(m!=28.) base=top?cutPile(base,m,uv,size,aa):base*.49;
    else {
      vec2 q=abs(uv/size);
      float d=max(q.x,q.y);
      float border=min(abs(d-0.414)-0.012,abs(d-0.359)-0.008);
      float knot=abs(q.x+q.y-0.274)-0.012;
      float mark=min(border,min(knot,q.x+q.y-0.113));
      base=mix(vec3(0.74,0.45,0.14),base,smoothstep(-aa*0.4,aa*0.4,mark));
      base*=0.87+0.22*houseWash(uv*vec2(6.4,27.0));
    }
  } else if (m > 26.5) {
    // Hand-laid paving. Each course has a different width and offset, with
    // chipped, rounded stone edges sitting above darker mortar.
    vec2 pitch = top ? vec2(0.53,0.376) : vec2(0.62,0.34);
    if (uValeFine) {
      float flake=houseWash(p*4.18)-0.5;
      p+=flake*vec2(0.044,0.027);
      base*=1.0+0.21*flake;
    }
    float row=floor(p.y/pitch.y);
    pitch.x*=0.80+0.42*houseRand(vec2(row,2.7));
    vec2 cell=p/pitch;
    cell.x+=houseRand(vec2(row,9.8));
    vec2 v=(fract(cell)-0.5)*pitch;
    vec2 edge=abs(v)-pitch*0.5+0.051;
    float dist=0.051-length(max(vec2(0.0),edge))-min(0.0,max(edge.x,edge.y));
    float gap=1.0-smoothstep(0.002,0.023+aa,dist);
    float bevel=1.0-smoothstep(0.012,0.046+aa,dist);
    float tint=houseRand(floor(cell)+0.73);
    base*=mix(vec3(0.65,0.72,0.81),vec3(1.24,1.12,0.96),tint);
    base*=1.0-0.53*gap+0.38*bevel*(v.y-v.x);
    if(top && size.y>3.8){
      float ruts=abs(abs(uv.y)-0.85+0.027*sin(0.735*p.x)+0.051*(tint-0.5));
      float wear=(1.0-smoothstep(0.023,0.241,ruts))*(0.12+0.21*tint);
      base*=1.0+wear*vec3(1.0,0.91,0.74);
    }
  }
  #ifdef VALE_COMPACT
  }
  #endif
  else if (m > 0.5 && m < 2.5) {
    // Coursed fieldstone and brickwork with alternate rows in half bond.
    vec2 pitch = m < 1.5 ? (top ? vec2(0.82, 0.68) : vec2(0.76, 0.36)) : vec2(0.41, 0.18);
    vec2 q = p / pitch;
    vec4 chisel=trowel(p*vec2(.317,.378),aa*.378);
    // Chipped mortar turns down in the lee of each stone. Keep large
    // dressing marks legible when individual grains disappear.
    vec2 nick=vec2(.042*chisel.r+.014*chisel.a,.056*chisel.g+.031*chisel.r);
    q+=nick*(m<1.5?1.42:1.);
    base*=1.+.36*chisel.r+.21*chisel.g+.23*chisel.a;
    base*=1.+vec3(.16,.0,-.28)*chisel.g;
    float row = floor(q.y);
    q.x += m < 1.5 ? houseRand(vec2(row, 3.1)) : 0.5 * mod(row, 2.0);
    float block = houseRand(floor(q) + 5.2);
    float seam = houseJoint(q, pitch, aa);
    base *= 0.81 + 0.38 * block;
    base *= 0.85 + 0.18*smoothstep(0.02,0.16,fract(q.y));
    vec2 notch=(.5-abs(fract(q)-.5))*pitch;
    float rimDistance=min(min(notch.x,notch.y),notch.x+notch.y-(.017+.019*block));
    float rimLight=1.-smoothstep(.004,.032+aa,rimDistance);
    float ridge=(notch.x<notch.y?.23*sign(.5-fract(q.x)):sign(fract(q.y)-.5))*rimLight;
    float crease=1.-smoothstep(.0,.014+aa,rimDistance);
    base*=1.+(.19+.16*chisel.r)*ridge;
    if(m < 1.5) {
      base*=1.-.26*seam-.16*crease;
    } else {
      base=mix(base,vec3(.51,.38,.28),.29*seam+.12*crease);
    }
    if (uValeFine) {
      float scar=smoothstep(.26,.43,chisel.a+.29*chisel.g);
      base=mix(base,base.bgr*.31+vec3(.19,.139,.078),.28*scar);
    }
    if(m==1.25 && top){
      vec2 ledge=(.5-abs(fract(q)-.5))*pitch;
      float chamfer=min(min(ledge.x,ledge.y),ledge.x+ledge.y-.037);
      base*=mix(vec3(.83,.87,.98),vec3(1.35,1.11,.86),houseRand(floor(q)-3.2));
      if(vRoom.w>.5) {
        // Worn flags in the shops. Mortar must not spread into a dark
        // stripe when the far edge of a slab is seen at a grazing angle.
        float filterWidth=min(.026,.53*aa);
        float joint=1.-smoothstep(.003,.017+filterWidth,chamfer);
        float lip=(1.-smoothstep(.012,.044+filterWidth,chamfer))-joint;
        float slope=ledge.x<ledge.y?.56*sign(.5-fract(q.x)):sign(fract(q.y)-.5);
        base*=1.+.17*seam+.09*crease-.50*joint+lip*(.13+.44*slope);
      } else {
        float rim=1.-smoothstep(.014,.042+aa,chamfer);
        base*=1.-.48*(1.-smoothstep(.00,.022+aa,chamfer))
            +.16*rim*sign(fract(q.y)-.5);
      }
      if (uValeFine) {
        float scuff=.5+.83*chisel.r+.36*chisel.a;
        base*=.859+.28*scuff;
        base+=vec3(.087,.057,.021)*smoothstep(.614,.848,scuff);
      }
    }
  } else if (m < 4.5 && m > 2.5) {
    // Overlapping scalloped shingles, with the ridge along Z.
    vec2 pitch = m < 3.5 ? vec2(0.345, 0.29) : vec2(0.385, 0.34);
    vec2 q = p.yx / pitch;
    vec4 glaze=trowel(p*vec2(.32,.24),aa*.32);
    q+=glaze.rg*.042;
    base*=1.+glaze.a*.23+glaze.r*.41+vec3(.22,.34,.52)*glaze.g;
    q.x += mod(floor(q.y),2.0) * 0.5;
    float x = abs(fract(q.x) - 0.5);
    float y = fract(q.y+0.43*x*x);
    if(m>3.5)base*=1.0+0.27*cos(6.2831853*x+0.6);
    base *= 0.77 + 0.41 * houseRand(floor(q) + 15.8);
    base *= 0.61 + 0.61 * smoothstep(0.0,0.82,y);
    base *= 1.0 - 0.42 * smoothstep(0.84,1.0,y) - 0.18 * smoothstep(0.42,0.5,x);
  } else if (m > 7.5 && m < 8.5) {
    // Bent straw catches light on thin edges. Across flat tops its cut
    // ends bunch into short patches, on a roof it follows the fall line.
    vec2 stalk=top?(size.y>2.5?p.yx:p):p;
    stalk.x+=sin(stalk.y*9.3+stalk.x*4.39)*0.012;
    float fine=1.0-smoothstep(0.006,0.028,aa);
    float fiber=houseWash(stalk*vec2(55.5,top&&size.y<2.5?18.9:3.16));
    float patchwork=houseWash(stalk*vec2(9.83,2.85));
    base*=0.64+0.63*patchwork+fine*(0.80*fiber-0.35);
    base*=1.0+0.09*sin(stalk.x*229.0+stalk.y*2.63)*fine;
  } else if ((m > 5.5 && m < 7.5) || (m > 13.5 && m < 15.5)) {
    vec2 board = m==7.25 && top ? p.yx : size.x >= size.y ? p : p.yx;
    if (m > 14.5) board = p.yx;
    if (m > 13.5 && m < 14.5) board = p;
    float t = board.y / (m > 13.5 ? 0.31 : 0.21);
    if ((m > 6.5 && m < 7.5) || m > 13.5) {
      float f = abs(fract(t) - 0.5);
      float cap = m > 13.5 && m < 14.5 ? f*f*2.1 : smoothstep(0.39, 0.50, f)*0.44;
      base *= (0.83 + 0.34 * houseRand(vec2(floor(t), 6.8))) * (1.0 - cap);
    }
    if(m==7.25 && top) {
      // Staggered plank lengths and two old trenails on each joint.
      float len=1.94+.95*houseRand(vec2(1.72,floor(t)));
      float u=(board.x+4.11*houseRand(vec2(18.5,floor(t))))/len;
      float x=(.5-abs(fract(u)-.5))*len;
      float gap=1.0-smoothstep(.002,.008+aa,x);
      float side=abs(fract(t)-.5);
      base*=.854+.292*houseRand(vec2(floor(u),floor(t)));
      base*=1.-.49*gap+.18*smoothstep(.302,.372,side)*(1.-smoothstep(.38,.43,side));
      if (uValeFine) {
        float nail=length(vec2(x-.04,(side-.247)*.21));
        base*=1.-.73*(1.-smoothstep(.003,.009+aa,nail))*(1.-smoothstep(.006,.018,aa));
      }
    }
    float salt=m>6.5?houseRand(vec2(floor(t),17.7)):houseRand(size);
    vec4 timber=trowel(board*vec2(.309,.511)+vec2(2.72,.759)*salt,.473*aa);
    float fibre=timber.b;
    base*=.959+1.08*fibre+.21*timber.r+.18*timber.a;
    base*=1.+vec3(.127,.26,.49)*timber.g;
    if (uValeFine) {
      // Amber in the heartwood and grey-white scuffs across the grain.
      base+=vec3(.042,.026,.014)*smoothstep(.099,.238,fibre+.37*timber.a);
      base*=1.-.13*smoothstep(.21,.39,-fibre);
    }
  } else if (m >= 11.0625 && m <= 11.25) {
    ${BED_PAINT}
  } else if (m > 10.5 && m < 11.5) {
    base *= 0.92 + 0.10 * sin(p.x * 12.0 + p.y);
  } else if (m > 11.5 && m < 12.5) {
    float pigment = 0.82 + 0.34 * houseWash(uv * 2.0);
    if (uValeFine) {
      pigment *= 0.78 + 0.46*houseWash(p*vec2(6.0,15.0));
      float sprig = houseWash((p+vec2(5.4,-3.2))*vec2(16.0,14.0));
      pigment *= 0.78 + 0.45*sprig;
    }
    base *= m > 12.125 ? mix(1.0, pigment, 0.35) : pigment;
  } else if (m > 16.5 && top) {
    // Gilded guild star on the flat faces of a circular shop sign.
    vec2 q = uv.yx/size.yx;
    float border = abs(length(q)-0.424)-0.024;
    float edge = min(border,guildMark(q,m));
    base = mix(vec3(1.0,0.70,0.24),base*0.43,smoothstep(-aa,aa,edge));
  } else if (m > 4.5 && m < 5.5) {
    vec4 lime=trowel(p*vec2(.258,.294),.291*aa);
    float aged=houseWash(p*.853)-.5;
    base*=.953+.305*lime.r+.142*lime.a+vec3(.17,.3,.46)*lime.g+.242*aged;
    if (uValeFine) {
      // Patches of warm undercoat show through broken limewash.
      float peeled=lime.g+.47*lime.r+.21*lime.a+.52*aged;
      float chip=smoothstep(.314,.379,peeled);
      vec3 clay=vec3(.353,.169,.084);
      base=mix(base,base*.54+clay*.46,chip*.69);
      base+=vec3(.029,.022,.013)*smoothstep(.207,.43,lime.a+.16*lime.g);
    }
  }
  return base;
}
`;

function paint() {
  return /* glsl */ `
  // Promote before squaring the inverse-scaled normal of thin pieces.
  vec3 hN = vHouseN;
  hN = normalize(hN);
  // Cloth is cut in a single XY plane. Draping or wind can turn the
  // normals across a seam, but the painted border must remain continuous.
  bool hCloth = (vHouseColor.w>29.5 && vHouseColor.w<31.5) || vHouseColor.w==48. || vHouseColor.w==54.;
  bool hTop = !hCloth && vHouseFace.y > max(vHouseFace.x, vHouseFace.z);
  bool hEnd = !hCloth && vHouseFace.x > vHouseFace.z;
  vec2 hSize = hTop ? vHouseSize.xz : hEnd ? vHouseSize.zy : vHouseSize.xy;
  vec2 hP = hTop ? vHouseLocal.xz : hEnd ? vHouseLocal.zy : vHouseLocal.xy;
  bool hCasement = vHouseColor.w == 35.0;
  float hMat = hCasement ? 16.0 : vHouseColor.w;
  vec3 hBase = vHouseColor.rgb;
  if(hMat==49.0) { hBase=vHouseLocal; hMat=0.; }
  if(hMat>32.5 && hMat<33.5) {
    if(hMat==33.25 && !hTop) {
      // All the courses meet one another at the Bellbridge water line.
      float tide = vHousePos.y - 3. + .231*(houseWash(hP*1.78)-.5);
      float damp = 1.-smoothstep(.08,.63,tide);
      float moss = 1.-smoothstep(.103,.273,tide+.216*(houseWash(hP*4.37)-.5));
      hBase *= 1.-vec3(.57,.425,.311)*damp;
      hBase = mix(hBase,vec3(.081,.108,.037),moss*.82);
    } else if(!hTop){
      float dry=smoothstep(0.14,0.49,hP.y/hSize.y+0.5+0.15*(houseWash(hP*1.84)-0.5));
      hBase=mix(hBase*vec3(0.44,0.59,0.41),hBase,dry);
    }
    hMat=1.0;
  }
  // Whitewash covers the large faces. Narrow reveals in a doorway or a
  // blasted wall expose the brickwork that carries the plaster.
  if(hMat>4.5 && hMat<5.5 && min(vHouseSize.x,vHouseSize.z)<0.33 &&
     (hTop || (hEnd==(vHouseSize.x>vHouseSize.z)))) {
    hMat=2.0;
    hBase=mix(hBase,vec3(0.38,0.171,0.083),0.71);
  }
  vec2 hDx = dFdx(hP), hDy = dFdy(hP);
  vec2 hFilter=max(vec2(0.001),abs(hDx)+abs(hDy));
  float hAA = max(hFilter.x,hFilter.y);
  // Oblique paving and roofs keep their courses when detail along
  // the grazing axis is subpixel. Breached roofs reveal timber decking.
  bool roofFace=hTop && hMat>2.5 && hMat<4.5;
  // Down a jetty a pixel covers many more centimetres along a board
  // than across it. Retain the plank seams using the same bounded filter.
  if((hMat>26.5 && hMat<27.5) || roofFace || (hTop && hMat==7.25))
    hAA=mix(hAA,sqrt(hFilter.x*hFilter.y),0.84);
  if(roofFace && hN.y<0.0){
    hMat=7.0;
    hBase=vec3(0.167,0.083,0.042);
  }
  vec2 detailRange = uValeFine ? vec2(.055, .145) : vec2(.035, .085);
  float hNear = 1.0 - smoothstep(detailRange.x, detailRange.y, hAA);
  if (hMat==27.0625) {
    // Large ochre courses retain their joints at the damaged hill's scale.
    float soil = houseWash(hP*vec2(1.28,.83));
    float dry = smoothstep(-1.26,-.08,hP.y+.48*(soil-.5));
    hBase *= mix(vec3(.46,.59,.47),vec3(.81,.90,.94),dry)*(.76+.39*soil);
    hNear = 1.-smoothstep(.049,.175,hAA);
  }
  if (hMat == 27.25) {
    hBase = bridgeSetts(hP, hDx, hDy, vHouseLocal.y, hSize.y, hN);
    hNear = 0.0;
  } else if (hMat == 7.375) {
    hBase = bridgePlanks(hBase, hP, hFilter, hSize.y);
    hNear = 0.0;
  } else if (hNear > 0.01 && hMat > 0.5 && !(hMat>40. && hMat<40.5)) {
    hBase = mix(hBase, housePaint(hBase,hMat,hP,hSize,hTop,hAA), hNear);
  }
  // A clipped N.L flattens two adjoining sunlit faces into one tone.
  // Wrap just the terminator and keep the angle through the highlights.
  float azimuth=dot(hN,uSun);
  float hSun=smoothstep(-.118,.214,azimuth)*(.174+1.174*max(azimuth,0.))*outgoingLight.g;
  // Warm ground bounce and cooler upper walls, like the meadow's other stonework.
  vec3 hSky = mix(uSkyCol, vec3(dot(uSkyCol,vec3(0.33333))),0.36);
  vec3 hAmbient = hSky * (.886+.36*hN.y) + vec3(.123,.083,.048) * (.904-.693*hN.y);
  // Soft reflected light from the sunward half of the sky.
  hAmbient*=1.+vec3(.267,.193,.111)*dot(hN.xz,uSun.xz);
  #ifdef VALE_COMPACT
    // Both the room mix and the outer plinth shadow vanish beyond
    // these bounds, even on a tall two-storey house.
    if (vRoom.w > .5 && abs(vRoom.x) < 4.4 && abs(vRoom.z) < 5.4 && vRoom.y < 7.) {
  #endif
  ${ROOM_PAINT}
  #ifdef VALE_COMPACT
    }
  #endif
  vec3 hLight = uSunCol*hSun + hAmbient*vHouseFace.w;
  // One local warm source per piece, with the same position shared across
  // its faces. A broken lamp switches off via the destruction batch.
  if (vHouseLamp.w > 0.0) {
    vec3 dir = vHouseLamp.xyz-vHousePos;
    float r2 = dot(dir,dir);
    float lambert = max(dot(hN,dir)*inversesqrt(r2+0.031),0.0);
    float fade = (1.0-smoothstep(0.58,6.35,r2))/(1.0+0.82*r2);
    hLight += vec3(2.17,1.10,.346)*(.099+lambert)*fade*(1.-.75*min(1.,hSun))*vHouseLamp.w;
  }
  if (vHouseSize.w > 0.0 && hNear > .01) {
    // A narrow bevel reflects sky on the upper lip and deepens the edge
    // underneath. Project the light into the two axes of this face once
    // per vertex. Filter subpixel bevels rather than outlining every box.
    vec2 edgeDistance=(.5-abs(vChamfer.xy))*hSize;
    vec2 pixel=max(hFilter,vec2(.001));
    vec2 edge=(1.0-smoothstep(-.24*pixel,vec2(vHouseSize.w)+.43*pixel,edgeDistance))
        * min(vec2(1.),vHouseSize.w*1.55/pixel);
    float facing=dot(sign(vChamfer.xy)*vChamfer.zw,edge);
    float bevel=max(edge.x,edge.y);
    float gleam=clamp(0.32*bevel+0.71*facing,0.0,1.0);
    vec3 hue=mix(vec3(.77,.85,1.0),vec3(1.0,.79,.53),.54+.46*hSun);
    hLight*=1.+hNear*(.42*facing-.081*bevel);
    hLight+=hue*gleam*(.42+.76*hSun)*hNear;
    hBase+=hue*gleam*(.031+.026*hSun)*hNear;
  }
  vec3 hC = hBase * (hLight + lamps(vHousePos));
  #ifdef VALE_COMPACT
    // Skip the emissive, reflective and glazed finishes on masonry,
    // roof tiles, plaster, timber and paving.
    if (hMat > 8.5 && (hMat < 16.5 || hMat > 31.5)) {
  #endif
  if(hMat==52. && hTop) {
    vec2 disc=hP/hSize*vec2(2.,-2.);
    vec3 face=paintedDial(disc,hAA*.56);
    hC=face*(.38+.783*hLight+lamps(vHousePos));
  } else if(hMat>=51. && hMat<51.5 && !hEnd && !hTop) {
    vec2 picture=hP/hSize+.5;
    vec2 reveal=min(picture,1.-picture)*hSize;
    float rebate=smoothstep(0.,.047,min(reveal.x,reveal.y));
    float scene=floor((hMat-51.)*16.+.5);
    vec3 paint=paintPortrait(picture,scene);
    float linen=trowel(hP*1.413,hAA*1.413).a;
    vec3 daylight=.31+.78*(hLight+lamps(vHousePos));
    hC=paint*daylight*(.59+.41*rebate+.147*linen);
  } else if(hMat==50.){
    float y=clamp(vHouseLocal.y/vHouseSize.y+.5,0.,1.);
    float edge=abs(dot(hN,normalize(cameraPosition-vHousePos)));
    float center=pow(edge,1.64)*(1.-smoothstep(.21,.82,y));
    vec3 aura=mix(vec3(2.67,.414,.036),vec3(2.95,1.439,.101),edge);
    hC=mix(aura,vec3(4.68,3.56,1.67),center);
    hC*=.151+.849*smoothstep(.013,.193,y);
  } else if(hMat==44.0){
    if(hEnd)hC=bakeFire(hP/hSize,hC);
  } else if(hMat==45.0){
    // Parchment over reed hoops, softly shadowed at both caps.
    float y=vHouseLocal.y/vHouseSize.y;
    float rib=1.0-smoothstep(0.027,0.095,abs(fract(y*8.5+0.21)-0.5));
    float crown=smoothstep(0.412,0.441,abs(y));
    float towards=abs(dot(hN,normalize(cameraPosition-vHousePos)));
    float core=clamp(towards-.66*abs(y),0.,1.);
    float bond=abs(sin(atan(vHouseLocal.x,vHouseLocal.z+.00001)*8.));
    vec3 warm=mix(vec3(1.49,.401,.077),vec3(3.41,2.202,.823),core);
    float silk=trowel(hP*.91,hAA*.91).a;
    warm*=1.-hNear*(.32*rib+.198*(1.-smoothstep(.04,.18,bond)))+.142*silk;
    hC=mix(warm,vec3(.228,.083,.015),crown);
  } else if(hMat==40.4375){
    hC=shadeCollar(hBase,vHouseLocal/vHouseSize.xyz,hAA,vHouseSize.x,hN,normalize(cameraPosition-vHousePos));
  } else if(hMat>40. && hMat<40.5){
    hC=shadeGlass(hBase,hMat,vHouseLocal/vHouseSize.xyz,hAA,vHouseSize.x,hN,normalize(cameraPosition-vHousePos));
  } else if(hMat==40.0){
    vec2 rim=abs(hP/hSize);
    float light=max(.0,1.-dot(rim,rim)*3.19);
    float stripe=1.-smoothstep(.054,.18,rim.x);
    float wick=1.-smoothstep(.187,.404,length(vec2(rim.x*1.73,hP.y/hSize.y+.106)));
    hC=hBase*(1.35+.89*light+.18*stripe+.316*wick);
    hC+=smoothstep(.461,.72,hBase.r)*vec3(.588,.431,.161)*wick;
  } else if(hMat > 12.5 && hMat < 13.5) {
    if(hMat==13.25) {
      // A little Zenith set in enamel. Two warped readings of the existing
      // filtered brush, projected from a sphere in different directions.
      // No seam around the poles and no moving highlights painted on glass.
      vec3 view=cameraPosition-vHousePos;
      float width=.00147*length(view)/vHouseSize.x;
      vec2 field=hN.xy*vec2(.368,.337)+hN.z*vec2(.143,-.241);
      vec4 cloud=trowel(field+vec2(.15,.731),width*.43);
      vec2 eddy=hN.yz*vec2(.41,.46)+hN.x*vec2(-.48,.34);
      vec4 flame=trowel(eddy+cloud.gr*.114+vec2(.416,.753),width*.73);
      float heat=.45+dot(cloud.rga,vec3(.53,1.37,.31))+dot(flame.gra,vec3(.77,.51,.24));
      float limb=1.-clamp(dot(hN,normalize(view)),0.,1.);
      float rise=dot(hN,vec3(-.341,.863,-.372));
      heat+=.18*rise;
      vec3 fire=mix(vec3(.807,.084,.004),vec3(1.25,.385,.013),smoothstep(.095,.44,heat));
      fire=mix(fire,vec3(1.3,.728,.089),smoothstep(.43,.75,heat));
      fire=mix(fire,vec3(1.57,1.08,.56),smoothstep(.737,1.03,heat));
      fire*=.9+.18*rise;
      fire=mix(fire,vec3(1.46,.55,.049),smoothstep(.31,.82,limb)*.66);
      hC=mix(fire,vec3(1.56,1.13,.48),smoothstep(.6,.893,limb));
    } else hC=hBase*2.4;
  } else if(hMat>31.5 && hMat<32.5) {
    hC=hBase*(0.85+0.52*hSun);
  } else if ((hMat > 15.5 && hMat < 16.5) || (hMat > 8.5 && hMat < 9.5)) {
    float hSheen = 1.0 - abs(dot(normalize(cameraPosition-vHousePos),hN));
    float litPane=smoothstep(0.46,0.76,hBase.r)*(1.0-smoothstep(0.22,0.35,hBase.b));
    hC += hBase * (0.39+0.68*litPane) + hSky * hSheen*hSheen;
    if (hMat > 15.5) {
      vec2 hUV = hP/hSize+0.50;
      vec2 hCells = hCasement ? vec2(2.0) : max(vec2(1.0),floor(hSize / vec2(0.32,0.42)+0.50));
      vec2 hGrid = hUV*hCells;
      float hLead = houseJoint(hGrid,hSize/hCells,hAA);
      float hGlint = smoothstep(0.22,0.46,hUV.y-0.55*hUV.x);
      if(hSize.x>1.03){
        vec2 mullion=abs(hUV-0.5)*hSize;
        float crossbar=min(mullion.x,mullion.y);
        hLead=max(hLead,1.0-smoothstep(0.015,0.031+hAA,crossbar));
      }
      // Lead cames, a wavering reflection and a dark recess behind the lintel.
      float paneTint=houseRand(floor(hGrid));
      hC *= 0.76+0.27*paneTint;
      vec2 recess=min(hUV,1.0-hUV)*hSize;
      float rim=smoothstep(0.006,0.11,min(recess.x,recess.y));
      hC*=mix(0.57,1.0,rim);
      hC*=1.0-0.32*smoothstep(0.741,1.0,hUV.y);
      hC=mix(hC,hSky,(0.098+0.129*hUV.y)*hGlint*(1.0-0.57*litPane));
      if (uValeFine) {
        // Irregular blown glass catches streaks of daylight on the sky
        // side. Soft candle glow disperses through the lower panes.
        vec4 bloom=trowel(hP*vec2(.492,.338),hAA*.438);
        float shift=houseRand(floor(vec2(hSize.y*7.,hSize.x*5.)));
        vec2 lamp=(hUV-vec2(.31+shift*.33,.274))*vec2(2.18,1.66);
        float warmth=1.-smoothstep(.072,.826,length(lamp));
        float amber=litPane*rim;
        hC*=1.+hNear*(.128*bloom.r+.188*bloom.g+.048*bloom.a);
        hC*=1.-.33*litPane*smoothstep(.45,1.,hUV.y);
        hC+=vec3(1.209,.647,.274)*warmth*amber;
        vec2 pane=fract(hGrid);
        float facet=abs(pane.y-0.72*pane.x-0.14-0.09*paneTint);
        float reflection=1.0-smoothstep(0.039,0.191,facet);
        hC+=hSky*(0.088*reflection*hNear*rim);
      }
      if (hMat>16. && hSize.x>1. && hNear>.001)
        hC=mix(hC,quarries(hC,hP,hSize,hMat,hAA),hNear);
      else hC *= 1.0 - hLead*hNear*0.94;
    }
  } else if ((hMat > 9.5 && hMat < 10.5) || hMat==38.0) {
    // Tarnished metal still picks up the cool rim of the sky through
    // arches. A broad ground reflection keeps cast brass readable in shade.
    vec3 eyeDir=normalize(cameraPosition-vHousePos);
    vec3 reflected=reflect(-eyeDir,hN);
    float grazing=1.-clamp(dot(hN,eyeDir),0.,1.);
    float facing=dot(reflected,uSun);
    float key=pow(max(0.,facing),15.);
    float intensity=(.54+.46*hNear)*(hMat==38.? .42:1.);
    float tooth=trowel(hP*.68,.68*hAA).r;
    vec3 metal=mix(hBase,sqrt(max(hBase,vec3(.0))),.54);
    float pane=dot(reflected,vec3(.325,.6,-.731));
    float bank=smoothstep(-.39,.66,reflected.y);
    float rim=1.-smoothstep(.0,.322,abs(pane-.74));
    float hall=1.-smoothstep(.0,.263,abs(reflected.x+.372));
    vec3 env=mix(vec3(.23,.145,.091),hSky*1.69,bank);
    env+=vec3(1.,.766,.464)*(.87*rim+.26*hall);
    hC*=.789+tooth*.266;
    hC+=metal*env*(.49+.47*grazing*grazing)*intensity;
    hC+=mix(metal,vec3(.9,.76,.57),.33)*key*hSun;
    hC+=hSky*(.071+.146*hNear)*grazing*grazing;
  }
  #ifdef VALE_COMPACT
    }
  #endif
  gl_FragColor = vec4(air(hC, vHousePos), 1.0);`;
}

let portraits, copies = 0;
// A single program lets settings and Auto change detail without compiling a
// second district shader mid-frame. The wheel and rubble share this flag.
export function createArchitectureMaterial(ctx) {
  const { air, quality } = ctx;
  const fine = ctx.architectureDetail ??= { value: quality !== 'low' };
  const compact = ctx.grade?.fixed && ctx.grade.name === 'performance' && !fine.value;
  portraits ??= createPortraits();
  const material = bindBrush(shadowed(air, {
    key: 'vale-architecture',
    vertexPars:
      varyings +
      `
      uniform vec4 uRailMask;
      attribute vec4 aInterior;
      attribute vec4 aScale; attribute float aMat;
      attribute vec4 aAOLow; attribute vec4 aAOHigh; attribute vec4 aLantern;
    `,
    vertex,
    fragmentPars: varyings + detail,
    fragment: paint(),
  }), shader => {
    shader.uniforms.uValeFine = fine;
    shader.uniforms.tPortraits = { value: portraits };
    shader.vertexShader = shader.vertexShader.replace('#include <shadowmap_vertex>', FLOOR_SHADOW);
    if (compact) {
      shader.vertexShader = shader.vertexShader.replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(vHousePos, 1.0);');
      // Instancing enables Lambert's colour varying automatically.
      // It would only multiply the shadow mask by constant white.
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
    }
  });
  // Performance is fixed for this page. Its shader can drop all the
  // fine-detail branches while Auto and manual tiers still switch live.
  if (compact) {
    material.defines = { ...material.defines, VALE_COMPACT: 1 };
  }
  copies++;
  material.addEventListener('dispose', function release() {
    material.removeEventListener('dispose', release);
    if (!--copies) {
      portraits.dispose();
      portraits = null;
    }
  });
  return material;
}
