// A thing to break: a ruined watchtower and a length of wall, of dressed stone, every block a rigid body welded to
// the blocks it touches (Patch's destruction block: three-avbd by Steven Bobyn, MIT, and Timberfall's builder).
//
// The physics runs on a graphics device of its own (WebGPU compute), apart from the meadow's renderer (WebGL): it
// draws nothing. Every frame the blocks' poses are read back and the meadow draws them itself, as it paints
// everything else, so they take its sun, its shade, its haze and the light of its fires. Where there is no WebGPU
// there is no ruin, and the meadow is as it was.
//
// The physics has z up and its own origin at the foot of the tower: `toPhys` and the mesh's base matrix go between.
import * as THREE from 'three';
import { World } from 'three-avbd';
import { MAP, shadowed } from './air.js';
import { conj, qmul, rotate } from './physics/builder.ts';
import { plan } from './structures.js';
import { CITY, VALE } from './place.js';
import { DT, GRAVITY, GROUND_GROUP, ITERATIONS, Structure } from './physics/structure.ts';
import { MATS } from './physics/materials.ts';

const sleep = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

/** What each piece is painted as, and its colour: 0 stone, 1 timber, 2 plaster, 3 tile (8 the same, lying the other way), 4 boards, 5 brick, 6 paving, 7 hay, 9 cloth.
 *  (The city's: 13 lit glass, 14 a light, 15 a wall of windows, 16 the same over a shop, 17 a screen, 18 a sign, 19 a car, 20 a light that winks.) */
function lookOf(p) {
  const r = p.role, m = p.mat;
  // (broken out of the city's ground: slabs of road, and lumps of what is under it)
  if (m === 'earth') return [r === 'sod' ? 11 : 12, CITY ? (r === 'sod' ? '#5a5b60' : '#77756f') : '#80603f'];
  if (r === 'paving') return [6, '#b7ab96'];
  // (the city's: place.js, structures.js buildCity)
  if (r === 'slab' || r === 'concrete') return [2, r === 'slab' ? '#8e8c88' : '#a9a7a2'];
  if (r === 'facade') return [2, '#c9c6bf'];
  if (r === 'window-warm') return [13, '#ffcf8a'];
  if (r === 'window-cool') return [13, '#a9d8ff'];
  if (r === 'window-shop') return [13, '#fff1d6'];
  if (r === 'window-dark') return [9, '#28323d'];
  if (r?.startsWith('screen')) return [17, ['#7fe0ff', '#ff7fb0', '#ffd27f', '#9dff7f', '#b07fff', '#ffffff'][Number(r.slice(6)) || 0]];
  if (r === 'frame') return [2, '#5a5c60'];
  if (r?.startsWith('neon-')) return [18, { pink: '#ff4fb4', cyan: '#4ff2ff', green: '#5cf07a', yellow: '#ffe14f', sign: '#ff5a4f', violet: '#b06aff', orange: '#ff9a3a', white: '#f2f5ff' }[r.slice(5)] ?? '#ffffff'];
  if (r?.startsWith('wall') || r?.startsWith('shopwall')) return [r[0] === 's' ? 16 : 15, ['#b9b6ae', '#a39a8c', '#6f747c', '#8c97a6'][Number(r.slice(-1))] ?? '#b0b0b0'];
  if (r === 'plant') return [2, '#77797c'];
  if (r === 'beacon') return [20, '#ff2a1c'];
  if (r?.startsWith('vend')) return [14, ['#eaf4ff', '#ff5a52', '#58b8ff'][Number(r.slice(4))] ?? '#ffffff'];
  if (r === 'pole') return [2, '#3c4046'];
  if (r === 'lamp') return [14, '#ffd9a0'];
  if (r === 'signal-red' || r === 'signal-green') return [14, r === 'signal-red' ? '#ff3a2a' : '#3aff9a'];
  if (r === 'car-glass') return [9, '#1c232c'];
  if (r === 'bus-glass') return [13, '#ffe9b8'];
  if (r?.startsWith('car') || r?.startsWith('bus')) return [19, ['#d8dadd', '#16181c', '#b01e22', '#1d3f8a', '#e8c21a', '#5a5f66'][Number(r.slice(3))] ?? '#888888'];
  if (r === 'pillar') return [0, '#7d6c58'];
  if (r === 'footing') return [0, '#8d877b'];
  // (the golem's eyes and the core in its breast: a light behind them, red)
  if (r === 'eye' || r === 'core') return [10, r === 'core' ? '#ff6a22' : '#ff2a14'];
  if (m === 'stone') return [0, { fieldstone: '#9a9488', kerb: '#9a9488', base: '#958e80', band: '#8f897c', quoin: '#d8cfb9', ashlar: '#cdc3ac', drum: '#d2c8b1', foot: '#c3b9a2', cap: '#8f8a80', golem: '#7c776e', 'golem-dark': '#5d5852', 'golem-light': '#a29a8b' }[r] ?? '#b3a995'];
  if (m === 'timber') return [1, r === 'spar' || r === 'pole' ? '#6f5236' : '#553a26'];
  if (m === 'plaster') return [2, '#ece2c8'];
  if (m === 'tile') return [r.endsWith('-x') ? 8 : 3, r === 'ridge' ? '#9c4a2b' : '#c2643a'];
  if (m === 'brick') return [5, '#a45840'];
  if (r === 'pane') return [10, '#ffc66a'];
  if (r === 'sail' || r === 'sack') return [9, r === 'sack' ? '#d9cfb4' : '#efe6cf'];
  if (r === 'banner') return [9, '#b8322a'];
  if (r === 'hay') return [7, '#d8b85a'];
  return [4, { crate: '#b98a52', barrel: '#75502f', door: '#5f4128', shutter: '#3f6f60', floor: '#9c774a', cladding: '#8a6844' }[r] ?? '#8a6844'];
}

export async function createRuin({ air, meadow, scene, fx, say, turn, slowCard = 1, share0 = 2, rung0 = 0, lost = null }) {
  const gpu = navigator.gpu;
  if (!gpu) return null;
  const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (!adapter) return null;
  const most = 1 << 30;
  const requiredLimits = {
    maxStorageBufferBindingSize: Math.min(most, adapter.limits.maxStorageBufferBindingSize),
    maxBufferSize: Math.min(most, adapter.limits.maxBufferSize),
    maxStorageBuffersPerShaderStage: Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage),
  };
  // (with the card's own clock, where it has one that can be read: it times the physics' steps, below)
  const device = (adapter.features.has('timestamp-query') ? await adapter.requestDevice({ requiredLimits, requiredFeatures: ['timestamp-query'] }).catch(() => null) : null)
    ?? await adapter.requestDevice({ requiredLimits }).catch(() => null);
  if (!device) return null;
  device.lost?.then((info) => { if (info?.reason !== 'destroyed') lost?.(info?.message ?? ''); });

  // the physics' measures: x as the meadow's, y the meadow's z the other way about, z up; the same origin
  const ox = 0, oy = 0, oz = 0, toPhys = (p) => [p.x, -p.z, p.y];
  const { builder: built, floors, golem: gm } = plan((x, z) => meadow.ground(x, z), meadow.trees, meadow.parts);
  for (const f of floors) meadow.pave(f);
  // (the Vale's ground is laid in tiles about whoever walks, as well as where it is dug: room for more of them)
  const TILES = VALE ? 4608 : 2304, MAX = Math.ceil((built.pieces.length + 64 + TILES) / 256) * 256;
  const world = await World.create({ device, maxBodies: MAX, gravity: [0, 0, -GRAVITY], iterations: ITERATIONS, dt: DT });
  world.maxSubsteps = 2;
  // (room for a collapse's contacts up front: grown in doublings while everything comes down, each is a hitch)
  const solver = world.solver;
  solver.allocateContacts(Math.max(solver.contactCapacity, MAX * 40), Math.max(solver.pairCapacity, MAX * 12), Math.max(solver.manifoldCapacity, MAX * 8));

  const s = Structure.build(world, built, { strength: 0.6, density: 1, friction: 1 });
  // they are put up with welds that cannot break, left to stand, and then each weld is given its strength from what it carries
  // (the card's clock is read once now, while the walls are raised: the first reading of a session builds what turns
  // its ticks into time, and that was a long frame the first time the physics woke in play)
  if (device.features.has('timestamp-query')) solver.profileNextStep(() => {});
  for (let guard = 0; !s.settle(6) && guard < 1200; guard++) { if (guard % 6 === 0) say?.('Raising the walls'); await sleep(1); }
  // (every weld that has broken, in the order they went: the spell of time makes them again, last first)
  const breaks = s.order;
  // (welds seen broken within two seconds of the meadow being put back, between pieces that are held fast: made again, in `update`)
  const remend = [];
  let putBackAt = -1e9, remended = 0;
  world.onBreak((joint) => {
    const i = s.markBroken(joint);
    if (i >= 0 && performance.now() - putBackAt < 2000 && heldFast(s.welds[i].a) && heldFast(s.welds[i].b)) { remend.push(i); return; }
    // (a puff of dust where a joint in masonry lets go, now and then)
    if (i < 0 || !fx || Math.random() > 0.3) return;
    const w = s.welds[i], pc = s.pieces[w.a], p = s.position(w.a);
    if (pc.mat === 'stone' || pc.mat === 'brick' || pc.mat === 'plaster') fx.spawn({ kind: 2, x: p[0], y: p[2], z: -p[1], vx: fx.rnd(0.6), vy: 0.5 + Math.random(), vz: fx.rnd(0.6), life: 1.2 + Math.random(), size: [0.3, 1.3], colour: pc.mat === 'brick' ? [0.72, 0.56, 0.48] : [0.8, 0.76, 0.68], alpha: 0.3, drag: 0.8 });
  });
  world.readbackEvery = 1;
  const splinters = (x, y, z, n) => {
    if (!fx) return;
    for (let q = 0; q < n; q++) fx.spawn({ kind: 4, x: x + fx.rnd(0.5), y: y + fx.rnd(0.5), z: z + fx.rnd(0.5), vx: fx.rnd(6), vy: 1 + 5 * Math.random(), vz: fx.rnd(6), life: 1.2 + Math.random(), size: [0.05, 0.12], colour: Math.random() < 0.5 ? [0.85, 0.7, 0.46] : [0.4, 0.26, 0.16], grav: -7, drag: 0.6, rot: Math.random() * 6.283, spin: fx.rnd(14) });
  };

  // --- drawn the meadow's way: every piece a box, painted as what it is made of ---
  const ids = [], terraces = [];
  s.pieces.forEach((p, i) => { if (!p.fixed || p.role === 'tree') ids.push(i); else if (p.role === 'paving' || p.role === 'footing') terraces.push(i); });
  const material = shadowed(air, {
    key: 'piece', side: THREE.DoubleSide,
    vertexPars: 'attribute vec4 aBore0; attribute vec4 aBore1; attribute vec4 aBoreD; flat varying vec4 vBore0; flat varying vec4 vBore1; flat varying vec4 vBoreD; attribute float aLook; attribute vec3 aTint; attribute vec4 aCut; attribute vec4 aClip; flat varying vec4 vClip; flat varying vec3 vClipN; flat varying vec4 vCut; varying vec3 vLocal; flat varying vec3 vHalf; varying vec3 vNw; flat varying vec3 vNl; varying vec3 vWorld; flat varying vec3 vSeed; flat varying vec3 vTint; flat varying vec2 vLook;',
    vertex: /* glsl */ `#include <begin_vertex>
  vec3 pScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  vBore0 = aBore0; vBore1 = aBore1; vBoreD = aBoreD;
  vLocal = position * pScale; vHalf = pScale * 0.5; vNl = normal; vTint = aTint; vCut = aCut; vClip = aClip; vClipN = mat3(modelMatrix) * mat3(instanceMatrix) * (-aClip.xyz / pScale);
  vNw = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * (normal / pScale));
  vWorld = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
  // (which way is down a slab of roof: its tiles overlap that way)
  vec3 pSlope = mat3(modelMatrix) * mat3(instanceMatrix) * (aLook > 7.5 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0));
  vLook = vec2(aLook, pSlope.y < 0.0 ? 1.0 : -1.0);
  float pId = float(gl_InstanceID) + aLook * 31.0; vSeed = fract(sin(vec3(pId * 12.9898, pId * 78.233, pId * 37.719)) * 43758.5453);`,
    fragmentPars: 'flat varying vec4 vBore0; flat varying vec4 vBore1; flat varying vec4 vBoreD; flat varying vec4 vClip; flat varying vec3 vClipN; flat varying vec4 vCut; varying vec3 vLocal; flat varying vec3 vHalf; varying vec3 vNw; flat varying vec3 vNl; varying vec3 vWorld; flat varying vec3 vSeed; flat varying vec3 vTint; flat varying vec2 vLook;\nfloat pHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    fragment: /* glsl */ `
  // (a piece the Cleave passed through is drawn only on its own side of the cut, and the cut is closed: what is seen
  // of its far faces through the opening is drawn as the flat face of the cut. For a box that is exactly the face.)
  // (And what Hollow Purple went through is a hole in it, round as the thing that made it: a bore along its way (or,
  // where it stood and swelled, a ball), in the piece's own measure, so that it goes with the piece wherever that
  // goes. Up to two to a piece. Through the hole the piece's far faces are seen, from inside: the stuff of it, bare.)
  float pHole = 1e3;
  if (vBore0.w != 0.0) { vec3 q = vLocal - vBore0.xyz; if (vBore0.w > 0.0) { vec3 d = vec3(sin(vBoreD.x) * cos(vBoreD.y), sin(vBoreD.x) * sin(vBoreD.y), cos(vBoreD.x)); pHole = length(q - d * dot(q, d)) - vBore0.w; } else pHole = length(q) + vBore0.w; }
  if (vBore1.w != 0.0) { vec3 q = vLocal - vBore1.xyz; if (vBore1.w > 0.0) { vec3 d = vec3(sin(vBoreD.z) * cos(vBoreD.w), sin(vBoreD.z) * sin(vBoreD.w), cos(vBoreD.z)); pHole = min(pHole, length(q - d * dot(q, d)) - vBore1.w); } else pHole = min(pHole, length(q) + vBore1.w); }
  if (pHole < 0.0) discard;
  bool pBored = vBore0.w != 0.0;
  bool pClipped = dot(vClip.xyz, vClip.xyz) > 0.5;
  if (pClipped ? dot(vClip.xyz, vLocal) < vClip.w : (!gl_FrontFacing && !pBored)) discard;
  bool pCap = pClipped && !gl_FrontFacing, pIn = pBored && !pClipped && !gl_FrontFacing;
  vec3 pN = pCap ? normalize(vClipN) : pIn ? -normalize(vNw) : normalize(vNw), nl = abs(vNl);
  // the two ways across the face that is seen, in the piece's own measure (m); how near its edge; its long way, and the way across that
  vec2 uv = nl.x > 0.5 ? vLocal.yz : nl.y > 0.5 ? vLocal.xz : vLocal.xy;
  vec3 pE = vHalf - abs(vLocal);
  float pEdge = max(min(pE.x, pE.y), min(max(pE.x, pE.y), pE.z)), look = vLook.x;
  vec3 pLong = vHalf.x >= vHalf.y && vHalf.x >= vHalf.z ? vec3(1.0, 0.0, 0.0) : vHalf.y >= vHalf.z ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
  float along = dot(vLocal, pLong), across = dot(vLocal, max(vec3(1.0) - pLong - vec3(greaterThan(nl, vec3(0.5))), 0.0));
  vec3 pAlb = vTint * (0.9 + 0.2 * vSeed.y);
  float grey = 1.0, glow = 0.0;
  vec3 pGlow = vec3(1.9, 1.05, 0.42);
  // how far above the ground this is: the foot of a wall is damp, and green
  float pUp = vWorld.y - texture2D(tHeight, mapUv(vWorld.xz)).r, damp = 1.0 - smoothstep(0.0, 1.5, pUp + (aNoise(vWorld.xz * 1.7 + vWorld.y) - 0.5) * 0.9);
  if (look > 12.5) {
    // the city's lit glass (13): flat, a little brighter toward its top, the mullions dark down it; its neon and its
    // screens (14): all light, breathing a little
    // (how far along the piece's wider way across, and how wide that is; how high up it, from its foot)
    float pw = max(vHalf.x, vHalf.y) * 2.0, ph = vHalf.x > vHalf.y ? vLocal.x : vLocal.y, hgt = vLocal.z + vHalf.z;
    if (look < 13.5) { float mull = 1.0 - smoothstep(0.0, 0.035, abs(fract(along * 0.75 + 0.5) - 0.5)); pAlb = vTint * 0.3; glow = (0.7 + 0.3 * vSeed.x + 0.25 * smoothstep(-1.0, 1.0, uv.y)) * (1.0 - 0.85 * mull); pGlow = vTint * 1.55; }
    else if (look < 14.5) { pAlb = vTint * 0.45; glow = 1.35 + 0.15 * sin(uNow * 2.6 + vSeed.x * 6.28); pGlow = vTint * 1.5; }
    else if (look < 16.5) {
      // a wall of a tower, as many floors of it as the piece is high: each floor its sill, its row of windows and
      // the edge of the slab over them; every window lit or dark by its own chance, warm, cool, or (a few) rose;
      // some with a blind half down. At the street (16) its lowest floor is a shop: glass nearly to the ground, all lit.
      float fl = floor(hgt / 3.6), fy = hgt - fl * 3.6, nw = max(1.0, floor(pw / 2.6 + 0.5)), wx = (ph / pw + 0.5) * nw, ix = floor(wx), fw = fract(wx);
      float h1 = pHash(vec2(ix + vSeed.x * 91.0, fl + vSeed.y * 57.0)), h2 = pHash(vec2(ix * 3.1 + vSeed.z * 33.0, fl * 7.3 + 2.0));
      pAlb *= (0.9 + 0.12 * smoothstep(0.3, 0.7, aNoise(uv * 1.3 + vSeed.xy * 30.0))) * (1.0 - 0.22 * step(3.3, fy)) * (1.0 - 0.1 * step(fy, 0.12));
      if (nl.z < 0.5) {
        if (look > 15.5 && fl < 0.5) {
          if (fy > 0.35 && fy < 2.75 && fw > 0.02 && fw < 0.98) {
            // (its glass, in three lights to the bay; inside, shelves of goods)
            float sw = fract(wx * 3.0), goods = pHash(floor(vec2(wx * 9.0, fy * 1.7)) + floor(vSeed.xy * 50.0));
            pAlb = vec3(0.05, 0.06, 0.08);
            glow = (0.42 + 0.3 * goods * step(0.3, fract(fy * 1.7))) * (1.0 - 0.8 * (step(sw, 0.03) + step(0.97, sw))) * (0.82 + 0.18 * smoothstep(0.35, 2.75, fy));
            pGlow = mix(vec3(1.0, 0.92, 0.78), mix(vec3(0.72, 0.9, 1.0), vec3(1.0, 0.66, 0.86), step(0.5, vSeed.x)), step(0.6, vSeed.y)) * 1.2;
          } else if (fy > 2.85 && fy < 3.45) {
            // (and over it its board: its own colour, a row of marks along it)
            vec2 gc = floor(vec2(wx * 8.0, (fy - 2.85) * 5.0));
            vec3 sc = mix(0.5 + 0.5 * cos(6.2832 * (vSeed.z + vec3(0.0, 0.33, 0.67))), vec3(0.9), 0.3);
            pAlb = sc * 0.2; glow = mix(0.7, 0.08, step(0.5, pHash(gc + floor(vSeed.xy * 31.0))) * step(0.5, gc.y) * step(gc.y, 1.5)); pGlow = sc * 1.25;
          }
        } else if (fy > 1.0 && fy < 3.25 && fw > 0.07 && fw < 0.93) {
          // (a window: lit or dark by its own chance; lit, the lamps of its ceiling a brighter line along its top, and
          // darker toward its floor; a blind half down some; one bar down its middle. A piece is warm or cool all
          // through, a window here and there the other, and rarely rose.)
          float on = step(h1, 0.14 + 0.5 * vSeed.z), blind = step(fract(h2 * 7.0), 0.38) * step(2.0 + 0.9 * h1, fy), wy = (fy - 1.0) / 2.25;
          float warm = step(vSeed.x, 0.62); if (h2 > 0.82) warm = 1.0 - warm;
          pAlb = vec3(0.04, 0.052, 0.078);
          glow = on * (0.42 + 0.4 * h2) * (0.5 + 0.5 * smoothstep(0.0, 0.5, wy)) * (1.0 + 0.55 * step(0.84, wy) * step(0.3, fract(wx * 2.0 + h2))) * (1.0 - 0.55 * blind) * (1.0 - 0.85 * step(abs(fw - 0.5), 0.018));
          pGlow = (h2 > 0.965 ? vec3(1.0, 0.55, 0.75) : mix(vec3(0.72, 0.86, 1.0), vec3(1.0, 0.8, 0.52), warm)) * 1.15;
        }
      }
    } else if (look < 17.5) {
      // a great screen: a picture that moves, the same picture across every piece of it: fields of colour drifting,
      // bars of white crossing them, and every few seconds another picture, in a flash
      // (each screen its own, and changing in its own time: told apart by the tint its tower gave it)
      float k0 = fract(dot(vTint, vec3(7.3, 3.1, 5.9))), sT = uNow / 5.0 + k0 * 5.0;
      float s = nl.x > 0.5 ? vWorld.z : vWorld.x, sc = floor(sT) + floor(k0 * 97.0), k1 = pHash(vec2(sc, 3.0)), k2 = pHash(vec2(sc, 9.0));
      vec2 q = vec2(s, vWorld.y) * 0.16;
      float n1 = aNoise(q * (1.0 + 2.0 * k1) + vec2(uNow * 0.5, sc * 7.0)), n2 = aNoise(q * 3.0 - vec2(0.0, uNow * 0.8) + sc);
      vec3 pic = mix(0.5 + 0.5 * cos(6.2832 * (k1 + vec3(0.0, 0.33, 0.67))), 0.5 + 0.5 * cos(6.2832 * (k2 + vec3(0.2, 0.5, 0.9))), smoothstep(0.35, 0.65, n1));
      pic = mix(pic, vec3(1.0), step(0.75, fract(q.x * 0.9 - uNow * 0.35 + floor(q.y * 1.3) * 0.37)) * step(0.5, n2) * 0.7);
      vec2 px = fract(vec2(s, vWorld.y) * 3.0); pic *= 0.78 + 0.22 * step(0.16, px.x) * step(0.16, px.y);
      pic += vec3(0.7) * exp(-fract(sT) * 30.0);
      pAlb = pic * 0.25; glow = 1.0; pGlow = pic * 1.35;
    } else if (look < 18.5) {
      // a sign, standing out from a wall: a column of marks, dark on its light, one under another (no writing that
      // can be read: blocks, as a sign in a tongue not known looks from the far side of the street); some flicker
      float cellH = pw * 1.04, cell = floor(hgt / cellH), gy = fract(hgt / cellH), gx = ph / pw + 0.5;
      vec2 gc = floor(vec2(min(gx, 1.0 - gx) * 2.0, gy) * vec2(3.0, 6.0));
      float ink = step(0.42, pHash(gc + vec2(cell * 13.0 + 1.0, floor(vSeed.x * 40.0)))) * step(0.5, gc.y) * step(gc.y, 4.5) * step(0.08, min(gx, 1.0 - gx));
      float on = 0.9 + 0.1 * sin(uNow * 3.0 + vSeed.x * 6.28);
      if (vSeed.y > 0.86) on *= step(0.12, fract(uNow * 0.7 + vSeed.z)) * (0.6 + 0.4 * step(0.5, fract(uNow * 9.0 + vSeed.x)));
      pAlb = vTint * 0.28; glow = mix(1.25, 0.1, ink) * on; pGlow = vTint * 1.6;
    } else if (look < 19.5) {
      // a car: its paint; the dark under it, and its wheels; its lamps at either end, white before it and red behind
      float len = max(vHalf.x, vHalf.y), e = ph / len, zf = hgt / (2.0 * vHalf.z), across2 = abs(vHalf.x > vHalf.y ? vLocal.y : vLocal.x) / min(vHalf.x, vHalf.y);
      pAlb = vTint * (0.92 + 0.14 * vSeed.y) * (0.85 + 0.25 * smoothstep(0.3, 1.0, zf));
      pAlb = mix(pAlb, vec3(0.025), max(step(zf, 0.14), step(zf, 0.46) * (1.0 - smoothstep(0.1, 0.17, abs(abs(e) - 0.62)))));
      if ((vHalf.x > vHalf.y ? nl.x : nl.y) > 0.5 && zf > 0.52 && zf < 0.82 && across2 > 0.5 && across2 < 0.92) { glow = 1.0; pGlow = e * (vSeed.x - 0.5) > 0.0 ? vec3(1.9, 1.8, 1.5) : vec3(1.9, 0.1, 0.06); }
      grey = 0.0;
    } else {
      // the red light on a tall roof: it winks
      pAlb = vTint * 0.3; glow = 0.25 + 2.2 * step(0.55, fract(uNow * 0.55 + vSeed.x)); pGlow = vTint;
    }
  } else if (look > 10.5) {
    // earth broken out of the meadow: clods all through, a darker line of topsoil under the face that was uppermost,
    // and on a sod that face still has its turf, the green of the meadow where it lies
    pAlb = vTint * (0.78 + 0.4 * smoothstep(0.25, 0.75, aNoise3(vLocal * 3.2 + vSeed * 20.0))) * (0.9 + 0.2 * vSeed.x);
    float eTop = vHalf.z - vLocal.z + (aNoise(uv * 4.0 + vSeed.xy * 9.0) - 0.5) * 0.07;
    if (look < 11.5) {
      pAlb = mix(vec3(0.045, 0.028, 0.016), pAlb, smoothstep(0.07, 0.15, eTop));
      vec3 eRoot, eTip; meadow(vWorld.xz, eRoot, eTip);
      if (vNl.z > 0.5 && !pCap) pAlb = ${CITY ? 'vec3(0.1, 0.105, 0.12) * (0.75 + 0.5 * aNoise(vLocal.xy * 5.0 + vSeed.xy * 30.0))' : 'mix(eRoot * 1.5, eTip * 0.72, smoothstep(0.25, 0.75, aNoise(vLocal.xy * 6.0 + vSeed.xy * 30.0)))'} * (1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.06, pEdge)));
    }
    grey = 0.0;
  } else if (look > 9.5) {
    // a window with a light behind it: warm, brightest at its middle, crossed by its leading
    vec2 g = uv * vec2(7.0, 5.0); float lead = (1.0 - smoothstep(0.0, 0.07, min(fract(g.x), 1.0 - fract(g.x)))) + (1.0 - smoothstep(0.0, 0.07, min(fract(g.y), 1.0 - fract(g.y))));
    pAlb = vTint * 0.5; glow = (1.25 - 0.5 * length(uv * vec2(1.6, 3.0))) * (1.0 - 0.6 * min(lead, 1.0));
  } else if (look < 0.5) {
    // dressed stone: each its own shade, a few broad strokes across its face, worn darker along its edges, moss on what faces the sky
    pAlb = vTint * mix(0.78, 1.08, vSeed.x) * (0.9 + 0.2 * smoothstep(0.35, 0.65, aNoise(vec2(dot(vLocal, vec3(1.3, 1.1, 0.25)) * 2.4 + vSeed.z * 20.0, vLocal.z * 4.0 + vSeed.x * 9.0))));
    pAlb *= 0.9 + 0.1 * smoothstep(0.3, 0.7, aNoise(vWorld.xz * 2.5 + vWorld.y * 0.7));
    pAlb *= 1.0 - 0.42 * (1.0 - smoothstep(0.0, 0.045, pEdge));
    float pMoss = smoothstep(0.55, 0.9, pN.y) * smoothstep(0.42, 0.7, aNoise3(vWorld * 1.6 + vSeed.z * 5.0));
    pAlb = mix(pAlb, mix(uG4, uG2, aNoise3(vWorld * 3.0)) * 0.8, pMoss * 0.7);
    pAlb = mix(pAlb * (1.0 - 0.28 * damp), mix(uG4, uG2, 0.4) * 0.7, damp * smoothstep(0.35, 0.7, aNoise3(vWorld * 2.3 + 9.0)) * 0.6);
  } else if (look < 1.5) {
    // timber: its grain runs along it, dark in the furrow and pale beside it; darker at its edges
    float g = sin(across * 75.0 + sin(along * 5.0 + vSeed.x * 20.0) * 1.6 + vSeed.z * 30.0), furrow = smoothstep(0.7, 0.95, g);
    pAlb = mix(pAlb, vTint * 0.5, furrow * 0.7) + vTint * 0.2 * smoothstep(0.3, 0.7, g) * (1.0 - furrow);
    pAlb *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.025, pEdge));
    grey = 0.0;
  } else if (look < 2.5) {
    // plaster: limewash, laid on in broad strokes, a little stained toward the foot of each panel
    pAlb *= 0.92 + 0.1 * smoothstep(0.3, 0.7, aNoise(uv * 1.7 + vSeed.xy * 30.0));
    pAlb *= 0.9 + 0.1 * smoothstep(-0.9, 0.6, vLocal.z / max(vHalf.z, 0.01));
    pAlb *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.03, pEdge));
    pAlb = mix(pAlb, pAlb * vec3(0.78, 0.8, 0.7), damp * 0.7);
    grey = 0.3;
  } else if (look < 3.5 || look > 7.5 && look < 8.5) {
    // tiles: in rows down the slope, each row half a tile along from the last; every tile its own red, its foot rounded and in the shadow of the row above
    vec2 t = look > 7.5 ? vLocal.yx : vLocal.xy; float hs = look > 7.5 ? vHalf.x : vHalf.y;
    if (nl.z > 0.5 && hs > 0.3) {
      float row = (t.y * vLook.y + hs) / 0.3404, id = floor(row), fr = fract(row), col = t.x / 0.27 + 0.5 * mod(id, 2.0) + vSeed.x, fc = fract(col);
      pAlb = vTint * (0.78 + 0.42 * pHash(vec2(id + vSeed.y * 40.0, floor(col))));
      pAlb *= 1.0 - 0.5 * smoothstep(0.76, 0.9, fr + 0.17 * pow(abs(fc - 0.5) * 2.0, 2.0));
      pAlb *= 1.0 - 0.28 * (1.0 - smoothstep(0.0, 0.06, min(fc, 1.0 - fc))) * (1.0 - smoothstep(0.7, 0.9, fr));
      pAlb *= 1.0 + 0.16 * smoothstep(0.3, 0.0, fr);
    } else pAlb *= 0.8;
    grey = 0.0;
  } else if (look < 4.5) {
    // boards: planks side by side along its length, a dark line between them
    float pl = across / 0.2 + vSeed.x * 3.0, fp = fract(pl);
    pAlb *= 0.84 + 0.3 * pHash(vec2(floor(pl), vSeed.z * 50.0));
    pAlb *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.07, min(fp, 1.0 - fp)));
    pAlb *= 0.94 + 0.08 * sin(across * 140.0 + sin(along * 4.0) * 2.0);
    pAlb *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.02, pEdge));
    grey = 0.0;
  } else if (look < 5.5) {
    // brick, in bond, with its mortar
    float row = uv.y / 0.1 + 50.0, bx = uv.x / 0.27 + 0.5 * mod(floor(row), 2.0) + 20.0, fy = fract(row), fx2 = fract(bx);
    float mortar = 1.0 - smoothstep(0.06, 0.14, min(fy, 1.0 - fy)) * smoothstep(0.02, 0.06, min(fx2, 1.0 - fx2));
    pAlb = mix(vTint * (0.74 + 0.5 * pHash(vec2(floor(row), floor(bx)))), vec3(0.74, 0.7, 0.62), mortar * 0.85) * (1.0 - 0.25 * damp);
  } else if (look < 6.5) {
    // a terrace: flagstones on top, each its own grey and none square with the next; coursed stone down its sides
    vec2 c = nl.z > 0.5 ? uv / 0.95 : uv / vec2(0.9, 0.42); float row = floor(c.y); c.x += 0.5 * mod(row, 2.0) + 0.37 * pHash(vec2(row, 3.0));
    vec2 f = fract(c); float joint = min(min(f.x, 1.0 - f.x) * (nl.z > 0.5 ? 0.95 : 0.9), min(f.y, 1.0 - f.y) * (nl.z > 0.5 ? 0.95 : 0.42));
    pAlb = vTint * (0.8 + 0.34 * pHash(floor(c) + 7.0)) * (0.94 + 0.1 * smoothstep(0.3, 0.7, aNoise(vWorld.xz * 2.1)));
    pAlb *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.045, joint));
    pAlb = mix(pAlb, mix(uG4, uG2, 0.6) * 0.75, (1.0 - smoothstep(0.0, 0.03, joint)) * smoothstep(0.45, 0.6, aNoise(vWorld.xz * 0.9 + 5.0)) * 0.8 * step(0.5, nl.z));
  } else if (look < 7.5) {
    // hay: straw laid all one way, and the cord round the bale
    pAlb *= 0.8 + 0.4 * aNoise(vec2(across * 55.0, along * 2.5 + vSeed.x * 9.0));
    pAlb *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.02, abs(abs(along) - vHalf.y * 0.5)));
    grey = 0.0;
  } else {
    // cloth: plain, in soft folds
    pAlb *= 0.9 + 0.12 * sin(uv.x * 7.0 + vSeed.x * 6.0 + sin(uv.y * 3.0) * 1.2);
    grey = 0.0;
  }
  // (the face of a cut: the stuff of the piece, fresh, with none of its outside's weather or pattern)
  if (pCap || pIn) { pAlb = (look > 12.5 ? vec3(0.42, 0.42, 0.44) : vTint) * (look > 0.5 && look < 1.5 || look > 3.5 && look < 4.5 ? 1.3 : 1.1) * (0.93 + 0.12 * aNoise(vWorld.xz * 3.0 + vWorld.y * 2.0)); glow = 0.0; }
  // (the lip of a hole is seared: dark, and no light in it)
  if (pBored) { float lip = smoothstep(0.0, 0.28, pHole); pAlb *= mix(0.22, 1.0, lip); glow *= lip; }
  float pL = smoothstep(-0.05, 0.5, dot(pN, uSun)) * outgoingLight.g;
  // (in shade stone is grey with a little of the sky in it; wood and tile keep more of the sky's blue; all take some warmth up from the grass)
  vec3 pSky = mix(uSkyCol, vec3(dot(uSkyCol, vec3(0.3333))), 0.6 * grey);
  vec3 pC = pAlb * (uSunCol * pL + pSky * (0.7 + 0.5 * (pN.y * 0.5 + 0.5)) + vec3(0.07, 0.09, 0.03) * (1.0 - pN.y) * 0.8);
  pC += pAlb * lamps(vWorld) * (0.4 + 0.6 * max(dot(pN, normalize(uLamp[0].xyz - vWorld)), 0.0));
  pC += pGlow * glow;
  ${CITY ? '// (the city by night: what is near the street is lit from it, rose and amber, less the higher it stands)\n  pC += pAlb * mix(vec3(1.0, 0.62, 0.4), vec3(0.85, 0.45, 0.9), aNoise(vWorld.xz * 0.03)) * 0.42 * exp(-max(pUp, 0.0) / 11.0) * (1.0 - 0.45 * max(pN.y, 0.0));' : ''}
  // (the line of light where the cut was: it stands only while what was cut hangs over it, and is gone before that comes down through it)
  pC += cutSeam(vWorld);
  // (a face the Cleave cut glows hot, and cools: it goes with the piece, wherever it is thrown)
  if (dot(vCut.xyz, vCut.xyz) > 0.5) { float cf = (pCap ? 1.0 : pClipped ? 0.0 : smoothstep(0.5, 0.92, dot(vNl, vCut.xyz))) * exp(-max(uNow - vCut.w, 0.0) / 1.4); pC += mix(vec3(2.6, 0.75, 0.12), vec3(3.4, 2.4, 0.9), pCap ? 0.8 : smoothstep(0.0, 0.035, pEdge)) * cf; }
  gl_FragColor = vec4(air(pC, vWorld), 1.0);`,
  });
  const dress = (mesh, list, spare = 0) => {
    const n = list.length + spare, look = new Float32Array(n), tint = new Float32Array(n * 3), c = new THREE.Color();
    list.forEach((i, k) => { const [l, hex] = lookOf(s.pieces[i]); look[k] = l; c.set(hex); const v = 0.92 + 0.16 * (s.pieces[i].shade || 0.5); tint.set([c.r * v, c.g * v, c.b * v], k * 3); });
    mesh.geometry.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 1)); mesh.geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
    mesh.geometry.setAttribute('aCut', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    mesh.geometry.setAttribute('aClip', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    for (const name of ['aBore0', 'aBore1', 'aBoreD']) mesh.geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  // (a piece the Cleave passes through is shown as two: itself, on the side its middle is on, and its other half,
  // which is only drawn (HALVES of them at most, after the pieces), and goes wherever a piece on that side goes)
  const HALVES = 1600, halves = [];
  const mesh = dress(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, ids.length + HALVES), ids, HALVES);
  mesh.count = ids.length;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const base = new THREE.Matrix4().makeRotationX(-Math.PI / 2), m = new THREE.Matrix4();
  const P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), inv = new THREE.Quaternion(), loc = new THREE.Vector3(), dl = new THREE.Vector3();
  // the terraces they stand on do not move: set once
  const ground = terraces.length ? dress(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, terraces.length), terraces) : null;
  terraces.forEach((i, k) => { const pc = s.pieces[i]; ground.setMatrixAt(k, m.compose(P.set(...pc.pos), Q.set(0, 0, 0, 1), S.set(...pc.size)).premultiply(base)); });
  // (each piece's pose as last read, kept for aiming and for what a spell reaches)
  const pos = new Float32Array(ids.length * 3), rot = new Float32Array(ids.length * 4);
  // (pieces a spell has taken: carried by hand, out of the physics, until it lets them go)
  const cap = new Array(ids.length).fill(null);

  // ---- the city's small lights (place.js): a lamp, a signal, the red light on a tall roof, a machine at a door. Each
  // has a glow about it in the night's air, that goes where its piece goes (a lamp thrown down still burns where it
  // lies) and is out when the piece is no more ----
  let halo = null;
  if (CITY) {
    const of = { lamp: [5.2, '#ffd9a0', 0], 'signal-red': [2.0, '#ff3a2a', 0], 'signal-green': [2.0, '#3aff9a', 0], beacon: [9, '#ff2a1c', 1], vend0: [2.3, '#eaf4ff', 0], vend1: [2.3, '#ff5a52', 0], vend2: [2.3, '#58b8ff', 0] };
    const ks = []; ids.forEach((i, k) => { if (of[s.pieces[i].role]) ks.push(k); });
    const n = ks.length, at = new Float32Array(n * 3), dat = new Float32Array(n * 4), col = new Float32Array(n * 3), c = new THREE.Color();
    ks.forEach((k, j) => { const pc = s.pieces[ids[k]], [size, hex, wink] = of[pc.role]; at.set([pc.pos[0], pc.pos[2], -pc.pos[1]], j * 3); dat.set([size, wink, Math.random(), 1], j * 4); c.set(hex); col.set([c.r, c.g, c.b], j * 3); });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const aAt = new THREE.InstancedBufferAttribute(at, 3), aDat = new THREE.InstancedBufferAttribute(dat, 4);
    aAt.setUsage(THREE.DynamicDrawUsage); aDat.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aAt', aAt); g.setAttribute('aDat', aDat); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3)); g.instanceCount = n;
    const glow = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNow: air.uniforms.uNow, uAirK: air.uniforms.uAirK },
      vertexShader: /* glsl */ `attribute vec3 aAt; attribute vec4 aDat; attribute vec3 aCol; uniform float uNow; uniform float uAirK; varying vec2 vUv; varying vec3 vCol;
        void main() {
          vec4 mv = viewMatrix * vec4(aAt, 1.0);
          float on = aDat.w * (aDat.y > 0.5 ? step(0.55, fract(uNow * 0.55 + aDat.z)) : 0.92 + 0.08 * sin(uNow * 9.0 + aDat.z * 40.0));
          // (seen from right beside it the glow is nothing: or one lamp overhead would wash the whole view pale)
          vUv = position.xy; vCol = aCol * on * exp(-length(mv.xyz) * uAirK * 1.6) * smoothstep(3.5, 16.0, length(mv.xyz));
          mv.xy += position.xy * aDat.x; gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vCol; void main() { float d = dot(vUv, vUv); if (d > 1.0) discard; gl_FragColor = vec4(vCol * (0.3 * exp(-d * 4.5) * (1.0 - d) + 0.45 * exp(-d * 60.0)), 1.0); }`,
    }));
    glow.frustumCulled = false; glow.renderOrder = 5; scene.add(glow);
    halo = { frame() {
      let moved = false, lit = false;
      for (let j = 0; j < n; j++) {
        const k = ks[j], live = s.bodies[ids[k]] ? 1 : 0, x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
        if (dat[j * 4 + 3] !== live) { dat[j * 4 + 3] = live; lit = true; }
        if ((x !== 0 || y !== 0 || z !== 0) && (at[j * 3] !== x || at[j * 3 + 1] !== z || at[j * 3 + 2] !== -y)) { at[j * 3] = x; at[j * 3 + 1] = z; at[j * 3 + 2] = -y; moved = true; }
      }
      if (moved) aAt.needsUpdate = true; if (lit) aDat.needsUpdate = true;
    } };
  }

  // ================================================================================================================ the trees
  // A tree is not a thing of the physics. Its trunk stands in it, held fast, to be struck; but the tree is moved by rule, all of a piece: it falls about its foot and
  // lies on its trunk, its crown pressed against the ground and half its leaves shaken off; it is taken up whole and stripped bare as it is whirled; and when it is
  // destroyed its boughs go in leaves and splinters and its trunk is let go as logs, which the physics does well. The meadow draws it: it is told here where each part is.
  const kOf = new Map(); ids.forEach((i, k) => kOf.set(i, k));
  // ---- the golem (structures.js): its pieces, the bone each goes with, and where each is on its bone ----
  // While it lives (gLive) each piece it still carries (gOn) is held fast and slid each frame to where its bone takes
  // it (golem.drive), pushing what it meets, and drawn there; what is broken off it, or no longer joined by an unbroken
  // weld to the most of its pelvis, is the physics' again and falls. (Measures: the physics', from the golem's foot as built.)
  const gBone = new Int8Array(ids.length).fill(-1), gOn = new Uint8Array(ids.length), gL = new Float64Array(ids.length * 3), gQ0 = new Float64Array(ids.length * 4);
  const gT = new Float64Array(ids.length * 3), gR = new Float64Array(ids.length * 4), gPar = new Int32Array(ids.length), gKs = [], gWelds = [];
  let gLive = false;
  // (Its own welds, while it lives, are its will, not the physics': a weld between two of its pieces holds for it
  // until something cuts it (a spell: Structure.cut, by way of release or a cleave). The physics may break those it
  // finds stretched between two of its bones as they turn: those it still counts as holding. They are made again with
  // the rest when the meadow is put back, or when time is wound back over them.)
  const gCut = new Uint8Array(s.welds.length);
  { const cut = s.cut.bind(s), reweld = s.reweld.bind(s), all = s.remakeAll.bind(s); s.cut = (i) => { gCut[i] = 1; return cut(i); }; s.reweld = (i) => { gCut[i] = 0; return reweld(i); }; s.remakeAll = () => { gCut.fill(0); return all(); }; }
  if (gm) {
    for (const [id, b] of gm.pieces) { const k = kOf.get(id); if (k === undefined) continue; const pc = s.pieces[id]; gBone[k] = b; gKs.push(k); gL.set([pc.pos[0] - gm.O[0], pc.pos[1] - gm.O[1], pc.pos[2] - gm.O[2]], k * 3); gQ0.set(pc.rot, k * 4); gT.set(pc.pos, k * 3); gR.set(pc.rot, k * 4); }
    s.welds.forEach((w, i) => { const a = kOf.get(w.a), b = kOf.get(w.b); if (a !== undefined && b !== undefined && gBone[a] >= 0 && gBone[b] >= 0) gWelds.push([i, a, b]); });
  }
  const golemUp = () => { gLive = gKs.length > 0; for (const k of gKs) { gOn[k] = 1; gT[k * 3] = s.pieces[ids[k]].pos[0]; gT[k * 3 + 1] = s.pieces[ids[k]].pos[1]; gT[k * 3 + 2] = s.pieces[ids[k]].pos[2]; gR.set(s.pieces[ids[k]].rot, k * 4); } };
  golemUp();
  /** A piece is let go of by the golem: the physics' again, going as `vel` says (or as it was). */
  const golemDrop = (k, vel) => { if (!gOn[k]) return; gOn[k] = 0; const body = s.bodies[ids[k]]; if (!body) return; body.setFixed(false); if (vel) body.set({ velocity: [vel[0] + (Math.random() - 0.5), vel[1] + (Math.random() - 0.5), vel[2]] }); };
  /** What is no longer joined, by welds that hold, to the most of its pelvis falls off it. */
  const golemLink = (vel) => {
    for (const k of gKs) gPar[k] = k;
    const find = (k) => { while (gPar[k] !== k) { gPar[k] = gPar[gPar[k]]; k = gPar[k]; } return k; };
    for (const [i, a, b] of gWelds) if (!gCut[i] && gOn[a] && gOn[b]) { const ra = find(a), rb = find(b); if (ra !== rb) gPar[ra] = rb; }
    const hips = new Map();
    for (const k of gKs) if (gOn[k] && gBone[k] === 0) { const r = find(k); hips.set(r, (hips.get(r) ?? 0) + 1); }
    let best = -1, most = 0;
    for (const [r, n] of hips) if (n > most) { most = n; best = r; }
    for (const k of gKs) if (gOn[k] && find(k) !== best) golemDrop(k, vel);
  };
  // ---- for whoever walks: what is built, by the squares of ground it was built over ----
  // Only what still stands where it was built stops them, so each piece is looked for where it was built: the pieces
  // over each square of six metres are listed once, and a step looks at those of its own square, not at all of them
  // (the city is twenty thousand). A piece that lies square is in it; and, in the city, one turned about the upright
  // alone, as the round tower's walls and glass are (they were walked through). yawC, yawS: how each is turned.
  const yawC = new Float32Array(ids.length).fill(1), yawS = new Float32Array(ids.length), radK = new Float32Array(ids.length), STAND = 6;
  ids.forEach((i, k) => { const z = s.pieces[i].size; radK[k] = 0.5 * Math.hypot(z[0], z[1], z[2]); });
  const standKey = (x, y) => (Math.floor(x / STAND) + 4096) * 8192 + Math.floor(y / STAND) + 4096;
  // And every piece, wherever it has got to, is kept by the square of the ground it is over (eight metres), moved
  // from one to the next as it is drawn (`inSquare`, from `draw`): so that a line or a ball asked about (`ray`,
  // `touches`: the eye's way to whoever plays, every frame; where a spell is aimed; whatever a foe reaches with) is
  // tried against the pieces near it and not against all of them (twenty-two thousand in the Vale, for each asking).
  // The few great pieces (the squares of the ground under everything) are in no square: they are always tried.
  // What is found is what was found before: only what could not have been met is left out. (?raycheck: both ways are
  // gone, and how often they differ is counted: `rays`, below.)
  const SQ = 8, SQI = 1 / SQ, GREATER = 6, sqs = new Map(), sqOf = new Int32Array(ids.length).fill(-1), sqAt = new Int32Array(ids.length), greats = [], near = [];
  ids.forEach((i, k) => { if (radK[k] >= GREATER) { sqOf[k] = -2; greats.push(k); } });
  const rayCheck = new URLSearchParams(location.search).has('raycheck') ? { n: 0, wrong: 0 } : null;
  /** A piece is put in the square it is over now (it is drawn there). */
  function inSquare(k) {
    const was = sqOf[k]; if (was === -2) return;
    let key = (Math.floor(pos[k * 3] / SQ) + 4096) * 8192 + Math.floor(pos[k * 3 + 1] / SQ) + 4096;
    if (!(key >= 0 && key < 2147483647)) key = 0;
    if (key === was) return;
    if (was >= 0) { const l = sqs.get(was), i = sqAt[k], last = l.pop(); if (last !== k) { l[i] = last; sqAt[last] = i; } if (!l.length) sqs.delete(was); }
    let l = sqs.get(key); if (!l) sqs.set(key, l = []);
    sqAt[k] = l.length; l.push(k); sqOf[k] = key;
  }
  /** The pieces that could be within m of the line from (x0, y0) to (x1, y1) over the ground: into `near`. False: too wide a stretch to be worth it (all are to be tried). */
  function nearLine(x0, y0, x1, y1, m) {
    const i0 = Math.floor((Math.min(x0, x1) - m) / SQ), i1 = Math.floor((Math.max(x0, x1) + m) / SQ), j0 = Math.floor((Math.min(y0, y1) - m) / SQ), j1 = Math.floor((Math.max(y0, y1) + m) / SQ);
    if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 1600)) return false;
    near.length = 0;
    const dx = x1 - x0, dy = y1 - y0, ll = dx * dx + dy * dy, reach = m + SQ * 0.7072, r2 = reach * reach;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const l = sqs.get((i + 4096) * 8192 + j + 4096); if (!l) continue;
      // (a square whose middle is further from the line than it could matter is passed over)
      const cx = (i + 0.5) * SQ - x0, cy = (j + 0.5) * SQ - y0, t = ll > 1e-9 ? Math.max(0, Math.min(1, (cx * dx + cy * dy) / ll)) : 0, ex = cx - dx * t, ey = cy - dy * t;
      if (ex * ex + ey * ey > r2) continue;
      for (let n = 0; n < l.length; n++) near.push(l[n]);
    }
    for (let n = 0; n < greats.length; n++) near.push(greats[n]);
    return true;
  }
  let stood = null;
  const standing = () => {
    if (stood) return stood;
    stood = new Map();
    ids.forEach((i, k) => {
      const pc = s.pieces[i], q = pc.rot;
      if (pc.mat === 'earth' || pc.role === 'pillar' || pc.role === 'tree') return;
      if (pc.manual) {
        if (!CITY || Math.abs(q[0]) > 1e-4 || Math.abs(q[1]) > 1e-4 || Math.abs(q[3]) > 0.99999) return;
        yawC[k] = 1 - 2 * q[2] * q[2]; yawS[k] = 2 * q[2] * q[3];
      }
      const ex = Math.abs(yawC[k]) * pc.size[0] / 2 + Math.abs(yawS[k]) * pc.size[1] / 2 + 0.65, ey = Math.abs(yawS[k]) * pc.size[0] / 2 + Math.abs(yawC[k]) * pc.size[1] / 2 + 0.65;
      for (let a = Math.floor((pc.pos[0] - ex) / STAND); a <= Math.floor((pc.pos[0] + ex) / STAND); a++) for (let c = Math.floor((pc.pos[1] - ey) / STAND); c <= Math.floor((pc.pos[1] + ey) / STAND); c++) {
        const key = (a + 4096) * 8192 + c + 4096, l = stood.get(key);
        if (l) l.push(k); else stood.set(key, [k]);
      }
    });
    return stood;
  };
  /** Whether a piece (as the structure numbers them) is held fast: it is the ground, or its company has not been let go. */
  const heldFast = (id) => { const k = kOf.get(id); if (k === undefined) return true; const C = comps[compOf[k]]; return !C || !C.live; };
  const partOfK = new Int32Array(ids.length), logK = new Uint8Array(ids.length), groves = [], PT = air.parts, PW = PT.W, Ph = (v) => [v[0], -v[2], v[1]];
  const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const spinOf = (ax, ang) => { const sh = Math.sin(ang / 2); return [ax[0] * sh, ax[1] * sh, ax[2] * sh, Math.cos(ang / 2)]; };
  for (const t of meadow.trees) {
    if (!t || !t.kind || !t.parts?.length) continue;
    const trunks = t.parts.map((id) => meadow.parts[id]).filter((p) => p.kind === 'trunk'), foot = Ph(trunks[0].a), tip = Ph(trunks[trunks.length - 1].b);
    const g = { tree: t, n: groves.length, state: 'stand', pivot: foot, O: [...foot], Q: [0, 0, 0, 1], strip: 0, stripTo: 0, flag: 0, shown: false, H: t.h, L: Math.hypot(tip[0] - foot[0], tip[1] - foot[1], tip[2] - foot[2]), rest: t.clumps.map((c) => [...c]), x0: t.x, z0: t.z, y0: t.y, move: null,
      parts: t.parts.map((id) => { const p = meadow.parts[id], k = p.piece !== undefined ? kOf.get(p.piece) : undefined, pc = k !== undefined ? s.pieces[ids[k]] : null; return { id, k: k ?? -1, rest: pc ? [...pc.pos] : Ph(p.c), rot0: pc ? [...pc.rot] : [0, 0, 0, 1], log: false }; }) };
    groves.push(g);
    g.clumps0 = t.clumps.map((c) => [...c]); g.home = [t.x, t.y, t.z];
    for (const p of g.parts) { PT.data.set([p.rest[0], p.rest[2], -p.rest[1], 0], p.id * 4); if (p.k >= 0) partOfK[p.k] = p.id; }
  }
  for (let k = 0; k < ids.length; k++) if (partOfK[k]) mesh.setMatrixAt(k, m.makeScale(0, 0, 0));
  let stirred = true;
  /** Where a point of a tree (given as it was grown) now is. */
  const poseOf = (g, rest) => add3(g.O, rotate(g.Q, sub3(rest, g.pivot)));
  const put = (p, at, q, flag) => { PT.data.set([at[0], at[2], -at[1], flag], (PW + p.id) * 4); const dq = qmul(q, conj(p.rot0)); PT.data.set([dq[0], dq[2], -dq[1], dq[3]], (2 * PW + p.id) * 4); };
  /** The meadow is told where each part of a tree is, and how much of its leaves are gone. */
  const show = (g) => {
    if (g.state === 'stand' && !g.shown && g.strip === g.told) return;
    for (const p of g.parts) {
      if (g.state === 'stand') PT.data[(PW + p.id) * 4 + 3] = 0;
      else if (p.log) put(p, [pos[p.k * 3], pos[p.k * 3 + 1], pos[p.k * 3 + 2]], [rot[p.k * 4], rot[p.k * 4 + 1], rot[p.k * 4 + 2], rot[p.k * 4 + 3]], 1);
      else if (g.state === 'logs') PT.data.set([0, -999, 0, 1], (PW + p.id) * 4);
      else if (g.stump?.has(p.id)) PT.data[(PW + p.id) * 4 + 3] = 0;
      else put(p, poseOf(g, p.rest), qmul(g.Q, p.rot0), g.flag);
      PT.data[p.id * 4 + 3] = g.strip;
    }
    g.shown = g.state !== 'stand'; g.told = g.strip; stirred = true;
  };
  /** Its boughs, for whatever asks where they are (fire, aim, shade): where each now is. */
  const follow = (g) => {
    const t = g.tree; let sx = 0, sz = 0, sy = 0;
    t.clumps.forEach((c, i) => { const r = g.rest[i], v = poseOf(g, [r[0], -r[2], r[1]]); c[0] = v[0]; c[1] = v[2]; c[2] = -v[1]; sx += c[0]; sy += c[1]; sz += c[2]; });
    const n = Math.max(1, t.clumps.length);
    t.x = sx / n; t.z = sz / n; t.y = sy / n - t.h * 0.6;
  };
  const leafOf = (t) => (t.kind === 'pine' ? [0.1, 0.32 + 0.1 * Math.random(), 0.2] : [0.3 + 0.3 * Math.random(), 0.62, 0.12]);
  /** Leaves come off it: so many, from its boughs, going so (vx, vy, vz in the meadow's measures) and scattering. */
  const shed = (g, n, vx = 0, vy = 0, vz = 0, scatter = 2) => {
    const t = g.tree;
    if (!fx || !t.clumps.length || t.burnt > 0.8) return;
    for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const c = t.clumps[Math.floor(Math.random() * t.clumps.length)]; fx.spawn({ kind: 4, x: c[0] + fx.rnd(c[3]), y: c[1] + fx.rnd(c[3] * 0.6), z: c[2] + fx.rnd(c[3]), vx: vx + fx.rnd(scatter), vy: vy + fx.rnd(scatter * 0.6), vz: vz + fx.rnd(scatter), life: 2.2 + 1.6 * Math.random(), size: [0.13, 0.13], colour: leafOf(t), grav: -2.6, drag: 0.8, rot: Math.random() * 6.283, spin: fx.rnd(8) }); }
  };
  /** Its trunk in the physics is set aside (while the tree is moving), or put where the tree lies. */
  const park = (g) => { for (const p of g.parts) if (p.k >= 0 && !p.log && !g.stump?.has(p.id)) s.bodies[ids[p.k]]?.set({ position: [p.rest[0] + 700 + 90 * g.n, p.rest[1] + 700, p.rest[2] - 400] }); };
  const lay = (g) => { for (const p of g.parts) if (p.k >= 0 && !p.log && !g.stump?.has(p.id)) s.bodies[ids[p.k]]?.set({ position: poseOf(g, p.rest), rotation: qmul(g.Q, p.rot0) }); };
  /** It leaves the ground for the first time: the earth is torn where it stood. */
  const uproot = (g) => {
    const t = g.tree;
    if (t.down) return;
    t.down = true;
    meadow.bare(g.x0, g.z0, 1.5);
    if (!fx) return;
    for (let q = 0; q < 22; q++) { const a = Math.random() * 6.283, sp = 1 + 3 * Math.random(); fx.spawn({ kind: 2, x: g.x0 + Math.cos(a) * 0.7, y: g.y0 + 0.5, z: g.z0 + Math.sin(a) * 0.7, vx: Math.cos(a) * sp, vy: 1 + 2 * Math.random(), vz: Math.sin(a) * sp, life: 1.3 + Math.random(), size: [0.5, 2.2], colour: [0.42, 0.33, 0.25], alpha: 0.4, drag: 1 }); }
    for (let q = 0; q < 26; q++) { const a = Math.random() * 6.283, sp = 1.5 + 5 * Math.random(); fx.spawn({ kind: 4, x: g.x0, y: g.y0 + 0.4, z: g.z0, vx: Math.cos(a) * sp, vy: 2.5 + 5 * Math.random(), vz: Math.sin(a) * sp, life: 1.1 + Math.random(), size: [0.08, 0.12], colour: [0.3, 0.22, 0.15], grav: -9, drag: 0.5, rot: Math.random() * 6.283, spin: fx.rnd(10) }); }
  };
  /** A tree is cut through at c (the physics' measures): what is on the side of its top slides off along the cut and goes over; the rest stands where it grew. */
  const cutTree = (g, c, tipSide, side, slide, eye) => {
    wake();
    g.stump = new Set(g.parts.filter((p) => (side(p.rest) > 0) !== tipSide).map((p) => p.id));
    const tip = poseOf(g, add3(g.pivot, [0, 0, g.H]));
    // (it goes over the way it slid, or else away from the eye)
    let dx = slide[0], dy = slide[1];
    if (Math.hypot(dx, dy) < 0.25) { dx = c[0] - eye[0]; dy = c[1] - eye[1]; }
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    g.pivot = [...c]; g.O = [...c]; g.Q = [0, 0, 0, 1];
    g.L = Math.max(0.5, Math.hypot(tip[0] - c[0], tip[1] - c[1], tip[2] - c[2]));
    const top = meadow.ground(c[0] + dx * g.L, -(c[1] + dy * g.L)) + 0.3;
    g.state = 'fall'; g.flag = 2;
    g.move = { ax: [-dy, dx, 0], dx, dy, t: 0, dur: 1.5 + g.H * 0.05, max: Math.acos(Math.max(-0.6, Math.min(0.6, (top - c[2]) / g.L))), lift: 0, hit: false, slide: [slide[0] * 0.8, slide[1] * 0.8, slide[2] * 0.8], hop: 1.6 + 0.8 * Math.random() };
    park(g);
    shed(g, 40, 0, 1, 0, 2);
    if (fx) for (let q = 0; q < 24; q++) fx.spawn({ kind: 4, x: c[0], y: c[2], z: -c[1], vx: fx.rnd(2.5), vy: 1 + 3 * Math.random(), vz: fx.rnd(2.5), life: 1 + Math.random(), size: [0.04, 0.09], colour: [0.85, 0.7, 0.45], grav: -6, drag: 0.6 });
  };
  /** A tree that stands begins to fall, away along (dx, dy). */
  const fall = (g, dx, dy) => {
    wake();
    if (g.state !== 'stand') return;
    const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    // (how far over it goes: until its top is on the ground there, whatever the slope)
    const lift = 0.45, top = meadow.ground(g.pivot[0] + dx * g.L, -(g.pivot[1] + dy * g.L)) + 0.3;
    g.state = 'fall'; g.flag = 2;
    g.move = { ax: [-dy, dx, 0], dx, dy, t: 0, dur: 1.25 + g.H * 0.055, max: Math.acos(Math.max(-0.45, Math.min(0.45, (top - g.pivot[2] - lift) / g.L))), lift, hit: false };
    park(g); uproot(g);
  };
  /** A tree is taken up, to be carried whole (from wherever it is: standing, falling or lying). */
  const seize = (g, kind) => {
    if (g.state === 'stand') uproot(g);
    park(g);
    const c0 = poseOf(g, add3(g.pivot, [0, 0, g.H * 0.5])), ax = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], l = Math.hypot(...ax) || 1;
    g.state = 'held'; g.flag = 1;
    return (g.move = { kind, t: 0, c0, O0: [...g.O], Q0: [...g.Q], c: [...c0], v: [0, 0, 0], ax: ax.map((v) => v / l), spin: 0.35 + 0.6 * Math.random() });
  };
  /** A tree in hand is moved: its middle to C, turned by so much about its own axis since it was taken. */
  const carry = (g, C, dt) => {
    const o = g.move, Qs = spinOf(o.ax, o.spin * o.t);
    for (let a = 0; a < 3; a++) { if (dt > 0 && o.t > dt * 1.5) o.v[a] = (C[a] - o.c[a]) / dt; o.c[a] = C[a]; }
    g.Q = qmul(Qs, o.Q0); g.O = add3(C, rotate(Qs, sub3(o.O0, o.c0)));
  };
  /** A tree is destroyed: its boughs go in leaves and splinters, and each stretch of its trunk is a log, let go to the physics going as velOf(where it is) says. */
  const toLogs = (g, velOf) => {
    wake();
    if (g.state === 'logs') return;
    if (g.state === 'stand') uproot(g);
    follow(g);
    if (fx) {
      shed(g, 190 * (1 - g.strip), 0, 2, 0, 6);
      for (const c of g.tree.clumps) splinters(c[0], c[1], c[2], 7);
    }
    for (const p of g.parts) {
      if (p.k < 0) continue;
      const kept = g.stump?.has(p.id), body = s.bodies[ids[p.k]], at = kept ? [...p.rest] : poseOf(g, p.rest), q = kept ? [...p.rot0] : qmul(g.Q, p.rot0);
      p.log = true; logK[p.k] = 1; s.pieces[ids[p.k]].fixed = false;
      pos.set(at, p.k * 3); rot.set(q, p.k * 4); inSquare(p.k); changed[p.k] = drawNo + 1;
      if (!body) continue;
      body.setFixed(false);
      body.set({ position: at, rotation: q, velocity: velOf(at), angularVelocity: [(Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4] });
    }
    g.state = 'logs'; g.move = null; g.strip = g.stripTo = 1;
    g.tree.clumps.length = 0; g.tree.gone = true; g.tree.burning = 0;
  };
  /** The trees go on with whatever they are doing. */
  const grow = (dt) => {
    for (const g of groves) {
      const o = g.move;
      if (g.state === 'fall') {
        o.t += dt;
        const u = o.t / o.dur, after = o.t - o.dur, ang = u < 1 ? o.max * u ** 2.4 : o.max - 0.05 * Math.exp(-5 * after) * Math.abs(Math.sin(10 * after));
        g.Q = spinOf(o.ax, ang); g.O = add3(g.pivot, [0, 0, o.lift * Math.min(1, u * 1.5)]);
        // (cut through: first its top slides along the cut, then it goes over)
        if (o.slide) { const f = Math.min(1, (o.t / 0.7) ** 0.8), hu = Math.min(1, o.t / 1.1), hop = (o.hop ?? 0) * 4 * hu * (1 - hu); g.O = add3(g.O, [o.slide[0] * f, o.slide[1] * f, o.slide[2] * f + hop]); }
        // (as it goes over the air takes leaves off it; when it strikes, a great many, and dust along its whole length)
        if (u < 1) shed(g, 26 * dt * u, -o.dx * 2, 1, o.dy * 2, 1.5);
        else if (!o.hit) {
          o.hit = true; g.stripTo = Math.max(g.stripTo, 0.38 + 0.12 * Math.random());
          follow(g); shed(g, 150, o.dx * 3, 3.5, -o.dy * 3, 4.5);
          if (fx) for (let q = 0; q < 34; q++) { const f = Math.random(), at = poseOf(g, add3(g.pivot, [0, 0, g.H * f])), a = Math.random() * 6.283; fx.spawn({ kind: 2, x: at[0], y: meadow.ground(at[0], -at[1]) + 0.4, z: -at[1], vx: Math.cos(a) * 3, vy: 0.8 + 1.4 * Math.random(), vz: Math.sin(a) * 3, life: 1.5 + Math.random(), size: [0.7, 3.4], colour: [0.78, 0.72, 0.6], alpha: 0.3, drag: 1.2 }); }
        }
        if (after > 1.3) { g.state = 'lying'; g.move = null; lay(g); }
      }
      if (g.strip < g.stripTo) { const was = g.strip; g.strip = Math.min(g.stripTo, g.strip + dt * (g.state === 'held' ? 1 : 2.5) * Math.max(0.12, g.stripTo - g.strip)); if (g.state === 'held') shed(g, (g.strip - was) * 260, 0, 0, 0, 2); }
      if (g.state !== 'stand' && g.state !== 'logs') follow(g);
      show(g);
    }
    if (stirred) { PT.tex.needsUpdate = true; stirred = false; }
  };
  const middle = (g) => poseOf(g, add3(g.pivot, [0, 0, g.H * 0.45]));

  let replay = false, mendIn = 0, easing = 0, renewing = false;
  // What the Cleave has lifted off its cut and holds in the air (see `cleave` and `hang`).
  const hung = [], SNAP = 0.2, HANG = 1.0;
  // How many pieces may be in something's grip at once. With a castle and a village in reach a singularity took
  // 2,600 and gave them all back in one frame, packed together: the physics took 33 ms a frame over that, and 200 at
  // worst. With the hamlet alone it was about a thousand, and 11 ms. So it takes the nearest thousand and no more,
  // and gives them back a hundred and fifty a frame, the outermost first, so that they are never all in one place.
  const HOLD = 1000, OUT = 150, outgoing = [], moonWant = new Set();
  let holeAt = null, holeFar = Infinity, moonFar = null;
  const holding = () => { let n = 0; for (let k = 0; k < cap.length; k++) if (cap[k]) n++; return n; };
  // ---- no more of the physics than the card can carry ----
  // The physics is worked by the graphics card, which also draws the picture. A step of it with a thousand stones
  // loose is five milliseconds of a fast card's time and many times that of a slow one; and a frame that has taken
  // long asks for two steps, so a card that was behind fell further behind: a few frames a second, on some, for as
  // long as a Gather was held and for a minute after it. So the card's time for a step is measured (by its own clock
  // where it has one that can be read, one step in a dozen; else by how long it is before the card says it has
  // done; the middle of the last five timings is taken), and where the steps a frame asks for would take more than its share of the frame, the solver first makes fewer passes over each step (eight for twelve, then six: what is built still stands), and then the steps are made longer:
  // forty-five a second, or thirty, in place of sixty, each of more of the world's time, so that the world keeps its
  // pace; and what moves is drawn between one step and the next (`draw`), so that it is not seen to go in jumps.
  // Only if thirty a second are still too many is the world itself slowed: what falls then falls slower
  // on such a machine, and its frames come as fast as the picture can be drawn. A card that keeps up is asked nothing. (`slowCard`: the card's time is taken to be so many times what it is, for looking into it.)
  // (`share`: how much of a frame the physics may take: all it asks for while frames come on time, down to a half
  // while they come late; kept from one waking to the next, and begun lower on a machine that is given less of the meadow. `best`: the shortest the frames have lately been, which is what on time is measured by.)
  const cardClock = device.features.has('timestamp-query');
  let share = share0, best = 16.7;
  let stepMs = 0, frameMs = 16.7, frameAt = 0, timeIn = 0, timing = false, cardBehind = 0;
  // (what it may do to cost the card less, a rung at a time: fewer passes of the solver over each step, then longer
  // steps; which rung it is on; and for how long the rung below would have done)
  const RUNGS = [[ITERATIONS, DT], [8, DT], [8, 1 / 45], [6, 1 / 45], [6, 1 / 30]];
  let rung = Math.min(RUNGS.length - 1, Math.max(0, rung0)), easy = 0;
  // (`known`: the card's time is of the rung it is on now: after a change of rung three new timings are waited for, taken every third step)
  const took = [];
  let known = true;
  const stepTook = (ms) => { took.push(ms); if (took.length > 5) took.shift(); if (took.length >= 3) { stepMs = took.slice().sort((a, b) => a - b)[took.length >> 1]; known = true; } };
  /** The physics' steps for this frame: all that it asks for, or as many as the card has time for. */
  const stepPhysics = (dt) => {
    const T = stepMs * slowCard;
    // (a second of the world should cost the card no more than its share. Over it: up a rung, once the card's time
    // on this rung is known (a timing comes every dozen steps: five frames are waited). Well under it for two
    // seconds: down a rung, to find whether the card can now do more)
    { const need = T / (share * 1000), step = RUNGS[rung][1];
      if (need > step * 1.05) { if (known && rung < RUNGS.length - 1 && (easy -= 1) < -5) { rung++; easy = 0; took.length = 0; known = false; timeIn = 0; } }
      else if (rung > 0 && need < step * 0.55) { if (easy < 0) easy = 0; if (known && (easy += frameMs) > 2000) { rung--; easy = 0; took.length = 0; known = false; timeIn = 0; } }
      else easy = 0;
      if (solver.params.iterations !== RUNGS[rung][0]) solver.params.iterations = RUNGS[rung][0];
      if (world.dt !== RUNGS[rung][1]) world.dt = RUNGS[rung][1]; }
    // (how fast the world may go: its own pace, if a second of it costs the card no more than its share; else so much slower)
    const pace = T > 0 ? Math.min(1, (share * world.dt * 1000) / T) : 1;
    cardBehind += (1 - pace - cardBehind) * 0.05;
    if (cardClock) { if (--timeIn <= 0) { timeIn = known ? 12 : 3; solver.profileNextStep((p) => stepTook(p.collision + p.adjacency + p.coloring + p.solve)); } world.update(dt * pace); return; }
    const n = world.update(dt * pace);
    // (the wait itself is some milliseconds on any card: they are taken off)
    if (n > 0 && !timing) { timing = true; const t0 = performance.now(); device.queue.onSubmittedWorkDone().then(() => { stepTook(Math.max(0, performance.now() - t0 - 5) / n); timing = false; }, () => { timing = false; }); }
  };
  // (asleep: nothing has moved for a while, so the physics is not stepped. `wake()` at anything that could move a piece.)
  let quiet = 0, asleep = false, stir = 0;
  const wake = () => { quiet = 0; asleep = false; };
  const EASE = 1.6;
  // ---- only what is touched is live ----
  // Measured with the castle and village built (4,105 pieces): the physics cost 4.5 ms a frame with every piece
  // live, 1.7 ms with only those of one building live. So pieces are held fast (as a fixed body is) until they are
  // wanted. They are kept in companies: pieces joined to one another by welds that still hold, which is to say a
  // building, or what is left standing of one, or a single loose stone. A company is let go whole (a building
  // with only its near half live would leave the far half hanging in the air), when a spell reaches where it
  // stands, takes a piece of it, or something moving fast comes close to it. When the world has come to rest they
  // are sorted into companies afresh (what broke apart is now several) and all are held fast again.
  let comps = [], big = [];
  const compOf = new Int32Array(ids.length).fill(-1);
  // ---- and what has come to rest is put to rest ----
  // A company that has been let go stays live until the whole world is still, and after a great spell that is a
  // long time: twelve seconds after a Gather had landed a dozen timbers were still rolling, and for them the
  // card went on working eight hundred stones that had not moved since they fell (three milliseconds of a fast
  // card's time a step, for half a minute more). So a loose piece (one that no weld holds) that has all but
  // stopped for longer than a second is held fast where it lies, by itself. It is let go again when anything
  // near it moves, when a spell reaches where it lies (`rouse`), or when its company is let go for any reason.
  // (`SLOW`: how far a piece may go in a frame and be counted as stopped, m; `REST`: for how long, s; `BED`: the
  // width of the squares the resting are kept by, m.)
  const SLOW = 8e-3, REST = 1.2, BED = 3;
  const abed = new Uint8Array(ids.length), restFor = new Float32Array(ids.length), wasP = new Float32Array(ids.length * 3).fill(1e9), beds = new Map();
  let abedN = 0, bedDt = 0;
  // (a piece given back by what held it is where it was put only once the card has been read again: until so many
  // readings after, where it is read to be is still where it was parked while held, out of the world, and it is not to
  // be taken for one that has left the world and held fast: it was, and hung in the air where it had been let go)
  const backAt = new Int32Array(ids.length);
  const unbed = (k) => { if (!abed[k]) return; abed[k] = 0; abedN--; restFor[k] = 0; const C = comps[compOf[k]]; if (C) C.abed = Math.max(0, (C.abed ?? 0) - 1); if (!cap[k]) s.bodies[ids[k]]?.setFixed(false); };
  const bed = (k, body) => {
    for (const i of s.weldsOf[ids[k]]) if (s.joints[i]) { restFor[k] = 0; return; }
    body.setFixed(true); abed[k] = 1; abedN++;
    const C = comps[compOf[k]]; C.abed = (C.abed ?? 0) + 1;
    const key = (Math.floor(pos[k * 3] / BED) + 512) * 2048 + Math.floor(pos[k * 3 + 1] / BED) + 512, list = beds.get(key);
    if (list) list.push(k); else beds.set(key, [k]);
  };
  /** Whatever lies at rest within r of a place is let go again (z null: at any height). */
  const stirBeds = (x, y, z, r) => {
    if (!abedN) return;
    if (r > 45) { for (let k = 0; k < abed.length; k++) if (abed[k] && Math.abs(pos[k * 3] - x) <= r && Math.abs(pos[k * 3 + 1] - y) <= r && (z === null || Math.abs(pos[k * 3 + 2] - z) <= r)) unbed(k); return; }
    const i0 = Math.floor((x - r) / BED), i1 = Math.floor((x + r) / BED), j0 = Math.floor((y - r) / BED), j1 = Math.floor((y + r) / BED);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const key = (i + 512) * 2048 + j + 512, list = beds.get(key);
      if (!list) continue;
      let n = 0;
      for (let q = 0; q < list.length; q++) {
        const k = list[q];
        // (one let go since by other means is only struck off)
        if (!abed[k]) continue;
        if (Math.abs(pos[k * 3] - x) <= r && Math.abs(pos[k * 3 + 1] - y) <= r && (z === null || Math.abs(pos[k * 3 + 2] - z) <= r)) unbed(k); else list[n++] = k;
      }
      if (n) list.length = n; else beds.delete(key);
    }
  };
  const noBeds = () => { abed.fill(0); restFor.fill(0); beds.clear(); abedN = 0; calm.fill(0); };
  const sortOut = () => {
    const parent = Int32Array.from({ length: s.pieces.length }, (_, i) => i), find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    s.welds.forEach((w, i) => { if (s.joints[i] && !s.pieces[w.a].fixed && !s.pieces[w.b].fixed) parent[find(w.a)] = find(w.b); });
    const byRoot = new Map();
    comps = [];
    for (let k = 0; k < ids.length; k++) {
      compOf[k] = -1;
      if ((partOfK[k] && !logK[k]) || !s.bodies[ids[k]]) continue;
      const r = find(ids[k]);
      let c = byRoot.get(r);
      if (c === undefined) { c = comps.length; byRoot.set(r, c); comps.push({ ks: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], live: true }); }
      compOf[k] = c;
      const C = comps[c], sz = s.pieces[ids[k]].size, reach = Math.max(sz[0], sz[1], sz[2]) * 0.6;
      C.ks.push(k);
      for (let a = 0; a < 3; a++) { C.lo[a] = Math.min(C.lo[a], pos[k * 3 + a] - reach); C.hi[a] = Math.max(C.hi[a], pos[k * 3 + a] + reach); }
    }
    big = comps.filter((C) => C.ks.length >= 6);
  };
  const letGo = (C) => {
    if (!C || renewing) return;
    C.quiet = 0;
    if (C.live) { if (C.abed > 0) for (const k of C.ks) if (abed[k]) unbed(k); return; }
    C.live = true;
    const welds = new Set();
    for (const k of C.ks) { if (!cap[k] && !(gLive && gOn[k])) s.bodies[ids[k]]?.setFixed(false); for (const i of s.weldsOf[ids[k]]) welds.add(i); }
    // (its welds are given back what they carried when it was put to rest: held fast, they had forgotten)
    s.recall(welds);
  };
  /** All are sorted into companies and held fast (the world is at rest). */
  const holdAll = () => {
    // (what each weld carries is kept: of those that were live, and of all of them the first time)
    if (!comps.length) s.keep(); else { const welds = new Set(); for (const C of comps) if (C.live) for (const k of C.ks) for (const i of s.weldsOf[ids[k]]) welds.add(i); s.keep(welds); }
    sortOut(); noBeds();
    for (const C of comps) { C.live = false; for (const k of C.ks) if (!cap[k]) s.bodies[ids[k]]?.setFixed(true); }
  };
  /** Whatever stands within r of a place (in the physics' measures; z left out: at any height) is let go. */
  // (one that is live already, and has been still a while: it has not been still, if this reaches it; see `restSome`)
  const rouse = (x, y, z, r, list = comps) => { if (list === comps) stirBeds(x, y, z, r); for (const C of list) if ((!C.live || C.quiet > 0.4) && x + r > C.lo[0] && x - r < C.hi[0] && y + r > C.lo[1] && y - r < C.hi[1] && (z === null || (z + r > C.lo[2] && z - r < C.hi[2]))) { if (C.live) C.quiet = 0; else letGo(C); } };
  const rouseAll = () => { for (const C of comps) letGo(C); };
  // ---- and a company that has come to rest is held fast again, by itself ----
  // All were held fast again only once the whole world had come to rest, and while a foe is fought it never does.
  // In the city every tower a blow came near was let go, whole, and stayed live for as long as the fight went on: in
  // a minute and a half seventeen thousand of its eighteen thousand pieces, every one of them worked by the card at
  // every step and gone through by the page at every frame, to the end of the fight. So a company none of whose
  // pieces has stirred, that no spell has reached and that nothing has gone fast by, for as long as the whole world
  // must be still to be put to rest (`STILL`, `QUIET`: the same measures), is put to rest by itself. What its welds
  // carry is kept first (as `holdAll` keeps it: held fast they forget, and the world goes on meanwhile); once that is
  // had, if it has still not stirred, it is sorted afresh into what its welds still hold together, and each part of
  // six pieces or more is held fast: let go again as any is, by a spell's reach or by what moves fast near it. Its
  // smaller parts and its loose stones are left live, as they were: those are put to bed one by one, and woken by
  // what moves beside them. (Looked for every three quarters of a second, among the companies of six or more; one
  // keeping at a time. ?norest, for the tools: none is put to rest so, as it was, to measure what it saves.)
  // Measured in the city, Mahoraga fought for three minutes, whoever plays casting all the while: 15,700 pieces
  // live at the end without it, 5,000 or so with it, coming and going; the page's work a frame 4.6 ms for 3.6.
  const STILL = 1.5e-3, QUIET = 2.5, partOf = new Int32Array(ids.length), noRest = new URLSearchParams(location.search).has('norest');
  let restIn = 0, keeping = false, restedN = 0, restDt = 0, restRead = -1;
  const holdOne = (C) => {
    const ci = compOf[C.ks[0]];
    if (comps[ci] !== C) return false;
    const find = (k) => { while (partOf[k] !== k) { partOf[k] = partOf[partOf[k]]; k = partOf[k]; } return k; };
    for (const k of C.ks) partOf[k] = k;
    for (const k of C.ks) {
      // (not while a spell has hold of any of it, or the golem carries it)
      if (cap[k] || (gLive && gOn[k])) return false;
      for (const i of s.weldsOf[ids[k]]) {
        if (!s.joints[i]) continue;
        const w = s.welds[i], other = w.a === ids[k] ? w.b : w.a;
        if (s.pieces[other].fixed) continue;
        const o = kOf.get(other);
        // (joined to a piece of another company, by a weld the spell of time has made again: left as it is)
        if (o === undefined || compOf[o] !== ci) return false;
        const ra = find(k), rb = find(o);
        if (ra !== rb) partOf[ra] = rb;
      }
    }
    const parts = new Map();
    for (const k of C.ks) { const r = find(k), l = parts.get(r); if (l) l.push(k); else parts.set(r, [k]); }
    let c = ci;
    for (const ks of parts.values()) {
      const whole = ks.length >= 6, N = { ks, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], live: !whole, quiet: 0, abed: 0 };
      comps[c] = N;
      for (const k of ks) {
        compOf[k] = c;
        const sz = s.pieces[ids[k]].size, reach = Math.max(sz[0], sz[1], sz[2]) * 0.6;
        for (let a = 0; a < 3; a++) { N.lo[a] = Math.min(N.lo[a], pos[k * 3 + a] - reach); N.hi[a] = Math.max(N.hi[a], pos[k * 3 + a] + reach); }
        if (!whole) { if (abed[k]) N.abed++; continue; }
        if (abed[k]) { abed[k] = 0; abedN--; }
        restFor[k] = 0;
        s.bodies[ids[k]]?.setFixed(true);
      }
      c = comps.length;
    }
    return true;
  };
  const restSome = (dt) => {
    if (noRest) return;
    // (still is only known of what has been read: the time counts once a new reading has come and shown nothing stir,
    // and a quarter of a second of it at most for each, so that it is ten readings at the least)
    restDt += dt;
    if (readings === restRead) return;
    const seen = Math.min(restDt, 0.25); restDt = 0; restRead = readings;
    for (const C of big) if (C.live) C.quiet = (C.quiet ?? 0) + seen;
    if ((restIn -= seen) > 0 || keeping || asleep || renewing || mendIn > 0 || easing > 0 || hung.length || outgoing.length) return;
    restIn = 0.75;
    let due = null;
    for (const C of big) if (C.live && C.quiet > QUIET) (due ??= []).push(C);
    if (!due) return;
    const welds = new Set();
    for (const C of due) for (const k of C.ks) for (const i of s.weldsOf[ids[k]]) if (s.joints[i]) welds.add(i);
    keeping = true;
    s.keep(welds).then(() => {
      keeping = false;
      if (replay || asleep || renewing || mendIn > 0 || easing > 0 || hung.length || outgoing.length) return;
      let any = false;
      for (const C of due) if (C.live && C.quiet > QUIET && holdOne(C)) { any = true; restedN++; }
      if (any) big = comps.filter((X) => X.ks.length >= 6);
    }, () => { keeping = false; });
  };

  const seenP = new Float32Array(ids.length * 3).fill(1e9), seenQ = new Float32Array(ids.length * 4), hq = new THREE.Quaternion();
  // ---- drawn between the readings ----
  // The physics goes in steps of a sixtieth of a second on the card, and where each piece is has to be read back from
  // it, which takes a while: with the card busy drawing, a reading came back about seventeen times a second, some
  // fifty milliseconds after it was asked for, and not evenly. Drawn where they were last read, falling stones stood
  // still for several frames and then jumped. So the last few readings of every piece are kept, each with the step it
  // was taken at, and the pieces are drawn as they were a little while ago, on a clock that runs as steadily as the
  // physics' own: between the two readings either side of that moment. (How far behind is learnt from how late the
  // readings come, so that there is nearly always one on either side.) A piece set somewhere since it was last read,
  // or that went further between two readings than it could have by moving, is drawn where it is.
  // What stands still is passed over. Nearly every piece, nearly always, is held fast where it was built, or lies
  // where it came to rest: and for each of them, every frame, the loop below asked the physics where it was, worked
  // out where to draw it between its readings, found it had not moved, and went on to the next (three milliseconds a
  // frame in the Vale, whose village is twenty-two thousand pieces). So a piece is marked (`calm`) once all of this
  // is so: it is held fast; nothing has taken it up (a spell's hold, the golem); every reading kept of it says the
  // same, and that is where it was last drawn; and it is not part of a tree. From then it is passed over, for as
  // long as nothing has written to its body (the physics counts every write: `writes`; while that count has not
  // moved since the last frame no body has been touched at all, and none is looked at), no reading of it differs,
  // and it is neither taken up nor let out of its bed. The moment any of that is not so it is gone through as before,
  // that same frame. Nothing of the physics is changed by it, and nothing is drawn otherwise: it is only not asked.
  // (calm: 1 as read, 2 as read and abed, 3 where it was set and not yet read, 4 that and abed.)
  const readAt = world.readAt, snap = world.snapshot, quick = Boolean(readAt && snap && typeof world.writes === 'number') && !new URLSearchParams(location.search).has('nocalm');
  const calm = new Uint8Array(ids.length), wrote = new Float64Array(ids.length);
  // (and when each piece was last gone through: which drawing of them. Whoever keeps a record of where they are (the
  // spell of time, every frame) need look only at those gone through since it last looked: `memory.changed`, `memory.drawn`)
  const changed = new Uint32Array(ids.length);
  let drawNo = 1;
  let writesSeen = -1;
  /** Marks a piece that needs nothing more done for it, if that is what it is (see above). Where it is: x, y, z, and turned qx..qw. */
  function settle(k, x, y, z, qx, qy, qz, qw) {
    const body = s.bodies[ids[k]];
    if (!body || !body.fixed || cap[k] || (gLive && gOn[k]) || partOfK[k]) return;
    const bi = body.index, fresh = readAt[bi] >= body.written, k3 = k * 3, k4 = k * 4;
    let bx, by, bz, rx, ry, rz, rw;
    if (fresh) { const o = bi * 40; bx = snap[o]; by = snap[o + 1]; bz = snap[o + 2]; rx = snap[o + 4]; ry = snap[o + 5]; rz = snap[o + 6]; rw = snap[o + 7]; }
    else { const bp = body.position, br = body.rotation; bx = bp[0]; by = bp[1]; bz = bp[2]; rx = br[0]; ry = br[1]; rz = br[2]; rw = br[3]; }
    // (it is drawn where the physics has it)
    if (x !== Math.fround(bx) || y !== Math.fround(by) || z !== Math.fround(bz) || Math.abs(qx - rx) + Math.abs(qy - ry) + Math.abs(qz - rz) + Math.abs(qw - rw) > 1e-6) return;
    // (and every reading kept of it says so)
    let same = true;
    for (let n = 0; n < RING && same; n++) { if (ringStep[n] < -1e8) continue; const Pn = ringP[n], Qn = ringQ[n]; same = Pn[k3] === bx && Pn[k3 + 1] === by && Pn[k3 + 2] === bz && Qn[k4] === rx && Qn[k4 + 1] === ry && Qn[k4 + 2] === rz && Qn[k4 + 3] === rw; }
    if (!same) {
      // (where it was set, and not yet read: it is drawn where it was set for as long as the newest reading says otherwise, or there are not yet two)
      if (fresh) return;
      const PN = ringP[ringAt];
      if (readings >= 2 && bx === PN[k3] && by === PN[k3 + 1] && bz === PN[k3 + 2]) return;
    }
    wrote[k] = body.written; calm[k] = (fresh ? 1 : 3) + (abed[k] ? 1 : 0);
  }
  const RING = 4, ringP = Array.from({ length: RING }, () => new Float64Array(ids.length * 3)), ringQ = Array.from({ length: RING }, () => new Float64Array(ids.length * 4)), ringStep = new Float64Array(RING).fill(-1e9);
  let ringAt = -1, readings = 0, behind = 3;
  const simClock = () => world.stepCount + (world.owed ?? 0) / (world.dt || DT);
  {
    const read = world.read.bind(world);
    world.read = (bodies) => {
      if (world.reading) return read(bodies);
      const step = world.stepCount, p = read(bodies);
      p.then(() => {
        // (how far the clock is past the reading before this one: drawn that far behind, the moment drawn is always between two)
        if (readings > 0) behind += (Math.min(30, simClock() - ringStep[ringAt] + 0.5) - behind) * (simClock() - ringStep[ringAt] + 0.5 > behind ? 0.5 : 0.05);
        ringAt = (ringAt + 1) % RING; ringStep[ringAt] = step; readings++;
        const P = ringP[ringAt], Q = ringQ[ringAt], was = (ringAt - 1 + RING) % RING, had = readings > 1 && ringStep[was] > -1e8, P_ = ringP[was], Q_ = ringQ[was];
        // (the first of them: whatever was passed over is looked at afresh)
        if (!had) calm.fill(0);
        for (let k = 0; k < ids.length; k++) {
          const body = s.bodies[ids[k]]; if (!body) continue;
          const k3 = k * 3, k4 = k * 4, bi = body.index;
          // (out of the record itself where it is the newer, and not through an array made for every piece)
          if (quick && readAt[bi] >= body.written) { const o = bi * 40; P[k3] = snap[o]; P[k3 + 1] = snap[o + 1]; P[k3 + 2] = snap[o + 2]; Q[k4] = snap[o + 4]; Q[k4 + 1] = snap[o + 5]; Q[k4 + 2] = snap[o + 6]; Q[k4 + 3] = snap[o + 7]; }
          else { P.set(body.position, k3); Q.set(body.rotation, k4); }
          // (one passed over: no longer, if this reading is not the one before it; or if it was where it was set, and has now been read)
          if (calm[k] && (calm[k] > 2 || P[k3] !== P_[k3] || P[k3 + 1] !== P_[k3 + 1] || P[k3 + 2] !== P_[k3 + 2] || Q[k4] !== Q_[k4] || Q[k4 + 1] !== Q_[k4 + 1] || Q[k4 + 2] !== Q_[k4 + 2] || Q[k4 + 3] !== Q_[k4 + 3])) calm[k] = 0;
        }
      }, () => {});
      return p;
    };
  }
  let halvesNew = false;
  /** One of the other halves is no more (the last of them takes its place). `whole`: and the piece it was cut from is drawn whole again. */
  const dropHalf = (i, whole) => {
    const G = mesh.geometry.attributes, last = halves.length - 1, a = ids.length + i, z = ids.length + last;
    if (whole) G.aClip.setXYZW(halves[i].src, 0, 0, 0, 0);
    if (i !== last) {
      G.aClip.setXYZW(a, G.aClip.getX(z), G.aClip.getY(z), G.aClip.getZ(z), G.aClip.getW(z)); G.aCut.setXYZW(a, G.aCut.getX(z), G.aCut.getY(z), G.aCut.getZ(z), G.aCut.getW(z));
      G.aLook.setX(a, G.aLook.getX(z)); G.aTint.setXYZ(a, G.aTint.getX(z), G.aTint.getY(z), G.aTint.getZ(z));
      halves[i] = halves[last];
    }
    halves.pop();
  };
  /** Those of them that are to go, go: `which(h)` says. Says how many went. */
  const dropHalves = (which, whole) => {
    let n = 0;
    for (let i = halves.length - 1; i >= 0; i--) if (which(halves[i])) { dropHalf(i, whole); n++; }
    if (n) { const G = mesh.geometry.attributes; G.aClip.needsUpdate = G.aCut.needsUpdate = G.aLook.needsUpdate = G.aTint.needsUpdate = true; mesh.count = ids.length + halves.length; halvesNew = true; }
    return n;
  };
  // (where every piece was at the step before the last that has been read back, and at the last: while the steps are
  // longer than a frame, a piece is drawn between the two)
  const snapAP = new Float32Array(ids.length * 3), snapAQ = new Float32Array(ids.length * 4), snapBP = new Float32Array(ids.length * 3), snapBQ = new Float32Array(ids.length * 4), drawP = new Float32Array(ids.length * 3), drawQ = new Float32Array(ids.length * 4);
  let snapAt = -1e9, snapEvery = 33, smoothing = false;
  // (the stretches of pieces that have moved, to be sent to the card: one stretch from the first that moved to the
  // last was nearly all of them whenever two things moved far apart in their order, a stone here and a clod of the
  // street there: a megabyte, every frame a reading came. Now each run of them is sent by itself, runs nearer than
  // `GAP` pieces sent as one; `RUNS` of them at most, the last taking in all that is left.)
  const GAP = 192, RUNS = 24, runLo = new Int32Array(RUNS), runHi = new Int32Array(RUNS);
  // (`base` is a quarter turn about x: of its rows, only the second and third are not their own)
  const B22 = base.elements[5], B23 = base.elements[9], B32 = base.elements[6], B33 = base.elements[10], imA = mesh.instanceMatrix.array;
  const WAKE = 16, wakeSq = new Map(), wakeWide = [];
  let wakeNo = 0;
  let drawMs = 0, drawN = 0, drawWent = 0;
  function draw() {
    const drawT0 = performance.now();
    drawNo++;
    let lo = Infinity, hi = -1, runs = 0, sleepersLaid = false;
    stir = 0;
    // which two readings the moment drawn falls between, and how far along
    let A = ringAt, B = ringAt, t = 1;
    if (readings >= 2) {
      const at = simClock() - behind;
      for (let n = 0; n < RING - 1; n++) {
        const b = (ringAt - n + RING) % RING, a = (b - 1 + RING) % RING;
        if (ringStep[a] < -1e8) break;
        if (at >= ringStep[a] || n === RING - 2) { A = a; B = b; t = Math.max(0, Math.min(1, (at - ringStep[a]) / Math.max(1, ringStep[b] - ringStep[a]))); break; }
      }
      // (past the newest: drawn at the newest)
      if (at >= ringStep[ringAt]) { A = B = ringAt; t = 1; }
    }
    const P0 = ringP[A], P1 = ringP[B], Q0 = ringQ[A], Q1 = ringQ[B], PN = ringP[ringAt];
    for (let k = 0; k < ids.length; k++) {
      // (one that stands still, and nothing has touched: passed over; it only goes on resting)
      const c = calm[k];
      if (c !== 0) {
        if (!replay && abed[k] === ((c - 1) & 1) && !cap[k] && !(gLive && gOn[k])) {
          let still = world.writes === writesSeen;
          if (!still) { const body = s.bodies[ids[k]]; still = Boolean(body) && body.written === wrote[k] && body.fixed; }
          if (still) { if (c & 1) restFor[k] += bedDt; continue; }
        }
        calm[k] = 0;
      }
      drawWent++;
      const piece = s.pieces[ids[k]];
      const p3 = k * 3, q4 = k * 4;
      // (while time is gone back over they are drawn where they were, which the spell of time has written here)
      if (!replay) {
        const body = s.bodies[ids[k]], own = cap[k];
        if (own || !body) { pos.set(own ? own.p : piece.pos, k * 3); rot.set(own ? own.q : piece.rot, k * 4); }
        // (what the golem carries: where its bones put it, this frame, not where the card last said)
        else if (gLive && gOn[k]) { pos[k * 3] = gT[k * 3]; pos[k * 3 + 1] = gT[k * 3 + 1]; pos[k * 3 + 2] = gT[k * 3 + 2]; rot[k * 4] = gR[k * 4]; rot[k * 4 + 1] = gR[k * 4 + 1]; rot[k * 4 + 2] = gR[k * 4 + 2]; rot[k * 4 + 3] = gR[k * 4 + 3]; }
        else {
          // (where the physics has it: out of the record itself where that is the newer (as `settle` and the readings
          // take it), and not through an array made for every piece that moves, every frame: thousands of them)
          const a3 = k * 3, a4 = k * 4, o = body.index * 40, fresh = quick && readAt[body.index] >= body.written;
          let b0, b1, b2;
          if (fresh) { b0 = snap[o]; b1 = snap[o + 1]; b2 = snap[o + 2]; } else { const bp = body.position; b0 = bp[0]; b1 = bp[1]; b2 = bp[2]; }
          if (readings < 2 || A === B || b0 !== PN[a3] || b1 !== PN[a3 + 1] || b2 !== PN[a3 + 2] || Math.abs(P1[a3] - P0[a3]) + Math.abs(P1[a3 + 1] - P0[a3 + 1]) + Math.abs(P1[a3 + 2] - P0[a3 + 2]) > 3) {
            if (readings >= 2 && A !== B && b0 === PN[a3] && b1 === PN[a3 + 1] && b2 === PN[a3 + 2]) { pos[a3] = P1[a3]; pos[a3 + 1] = P1[a3 + 1]; pos[a3 + 2] = P1[a3 + 2]; rot[a4] = Q1[a4]; rot[a4 + 1] = Q1[a4 + 1]; rot[a4 + 2] = Q1[a4 + 2]; rot[a4 + 3] = Q1[a4 + 3]; }
            else if (fresh) { pos[a3] = b0; pos[a3 + 1] = b1; pos[a3 + 2] = b2; rot[a4] = snap[o + 4]; rot[a4 + 1] = snap[o + 5]; rot[a4 + 2] = snap[o + 6]; rot[a4 + 3] = snap[o + 7]; }
            else { pos[a3] = b0; pos[a3 + 1] = b1; pos[a3 + 2] = b2; rot.set(body.rotation, a4); }
          } else {
            pos[a3] = P0[a3] + (P1[a3] - P0[a3]) * t; pos[a3 + 1] = P0[a3 + 1] + (P1[a3 + 1] - P0[a3 + 1]) * t; pos[a3 + 2] = P0[a3 + 2] + (P1[a3 + 2] - P0[a3 + 2]) * t;
            // (turned the short way round, and made a turn again)
            const sg = Q0[a4] * Q1[a4] + Q0[a4 + 1] * Q1[a4 + 1] + Q0[a4 + 2] * Q1[a4 + 2] + Q0[a4 + 3] * Q1[a4 + 3] < 0 ? -1 : 1;
            const x = Q0[a4] + (Q1[a4] * sg - Q0[a4]) * t, y = Q0[a4 + 1] + (Q1[a4 + 1] * sg - Q0[a4 + 1]) * t, z = Q0[a4 + 2] + (Q1[a4 + 2] * sg - Q0[a4 + 2]) * t, w = Q0[a4 + 3] + (Q1[a4 + 3] * sg - Q0[a4 + 3]) * t;
            const l = Math.sqrt(x * x + y * y + z * z + w * w) || 1; rot[a4] = x / l; rot[a4 + 1] = y / l; rot[a4 + 2] = z / l; rot[a4 + 3] = w / l;
          }
        }
      }
      // (put to rest, or let go again: see `abed`, above; and what has left the world, held where it is)
      {
        if (!replay) {
          const body = s.bodies[ids[k]], own = cap[k];
          if (own || !body) { if (abed[k]) { abed[k] = 0; abedN--; } restFor[k] = 0; }
          else if (bedDt > 0 && !(partOfK[k] && !logK[k])) {
            const went = Math.abs(pos[p3] - wasP[p3]) + Math.abs(pos[p3 + 1] - wasP[p3 + 1]) + Math.abs(pos[p3 + 2] - wasP[p3 + 2]);
            wasP[p3] = pos[p3]; wasP[p3 + 1] = pos[p3 + 1]; wasP[p3 + 2] = pos[p3 + 2];
            if (abed[k]) { if (!body.fixed) { abed[k] = 0; abedN--; restFor[k] = 0; } }
            else if (went > SLOW) { restFor[k] = 0; if (abedN && went > 0.03 && went < 5) stirBeds(pos[p3], pos[p3 + 1], pos[p3 + 2], 1.2 + 0.6 * Math.max(piece.size[0], piece.size[1], piece.size[2])); }
            else if ((restFor[k] += bedDt) > REST && !body.fixed && comps[compOf[k]]?.live && !renewing) bed(k, body);
          }
        }
        // (what has left the world, thrown off the edge of the ground or flung out of it, moves for ever, and the physics would never rest: far enough gone, it is held where it is)
        if (!replay && !cap[k] && readings >= backAt[k] && (pos[p3 + 2] < -60 || pos[p3 + 2] > 900 || Math.abs(pos[p3]) > 520 || Math.abs(pos[p3 + 1]) > 520)) { const body = s.bodies[ids[k]]; if (body && !body.fixed) body.setFixed(true); } }
      // (where it is drawn: where it is, as read between its readings above; kept for what goes with it)
      let x = pos[p3], y = pos[p3 + 1], z = pos[p3 + 2], qx = rot[q4], qy = rot[q4 + 1], qz = rot[q4 + 2], qw = rot[q4 + 3];
      drawP[p3] = x; drawP[p3 + 1] = y; drawP[p3 + 2] = z; drawQ[q4] = qx; drawQ[q4 + 1] = qy; drawQ[q4 + 2] = qz; drawQ[q4 + 3] = qw;
      // (its square: found here, and the piece moved from one to another only when it has left the one it was in)
      { const was = sqOf[k]; if (was !== -2 && (Math.floor(x * SQI) + 4096) * 8192 + Math.floor(y * SQI) + 4096 !== was) inSquare(k); }
      changed[k] = drawNo;
      if (partOfK[k]) continue;
      // (most of them stand still: only one that has moved since it was last drawn is drawn again, and only that stretch of them is sent to the card)
      const moved = Math.abs(x - seenP[p3]) + Math.abs(y - seenP[p3 + 1]) + Math.abs(z - seenP[p3 + 2]);
      if (moved < 2e-5 && Math.abs(qx - seenQ[q4]) + Math.abs(qy - seenQ[q4 + 1]) + Math.abs(qz - seenQ[q4 + 2]) + Math.abs(qw - seenQ[q4 + 3]) < 2e-5) { if (quick && !replay) settle(k, x, y, z, qx, qy, qz, qw); continue; }
      seenP[p3] = x; seenP[p3 + 1] = y; seenP[p3 + 2] = z; seenQ[q4] = qx; seenQ[q4 + 1] = qy; seenQ[q4 + 2] = qz; seenQ[q4 + 3] = qw;
      // (its place, its turn and its size, turned as `base` turns them, written straight into what the card is given:
      // number for number what Matrix4.compose, premultiply and setMatrixAt made of them, without the three of them)
      {
        const sz = piece.size, sx = sz[0], sy = sz[1], sz2 = sz[2], x2 = qx + qx, y2 = qy + qy, z2 = qz + qz, xx = qx * x2, xy = qx * y2, xz = qx * z2, yy = qy * y2, yz = qy * z2, zz = qz * z2, wx = qw * x2, wy = qw * y2, wz = qw * z2, e = k * 16;
        let r1 = (xy + wz) * sx, r2 = (xz - wy) * sx;
        imA[e] = (1 - (yy + zz)) * sx; imA[e + 1] = B22 * r1 + B23 * r2; imA[e + 2] = B32 * r1 + B33 * r2; imA[e + 3] = 0;
        r1 = (1 - (xx + zz)) * sy; r2 = (yz + wx) * sy;
        imA[e + 4] = (xy - wz) * sy; imA[e + 5] = B22 * r1 + B23 * r2; imA[e + 6] = B32 * r1 + B33 * r2; imA[e + 7] = 0;
        r1 = (yz - wx) * sz2; r2 = (1 - (xx + yy)) * sz2;
        imA[e + 8] = (xz + wy) * sz2; imA[e + 9] = B22 * r1 + B23 * r2; imA[e + 10] = B32 * r1 + B33 * r2; imA[e + 11] = 0;
        imA[e + 12] = x; imA[e + 13] = B22 * y + B23 * z; imA[e + 14] = B32 * y + B33 * z; imA[e + 15] = 1;
      }
      if (hi >= 0 && k - hi > GAP && runs < RUNS) { runLo[runs] = lo; runHi[runs++] = hi; lo = k; }
      if (k < lo) lo = k; hi = k;
      if (moved > stir) stir = moved;
      if (moved > STILL) { const C = comps[compOf[k]]; if (C) C.quiet = 0; }
      // (it wakes what stands near it. Asked of the great companies that are held fast or have been still a while,
      // and of no others: those are the only ones `rouse` does anything to, and none becomes one while pieces are
      // being drawn. So they are found once a drawing, the first time a piece asks, and laid out by the squares of
      // the ground they stand over (`WAKE` m; reach and all); and a piece asks only those over its own square, not
      // all of them, hundreds, for every piece that moves, every frame. What `rouse` is asked is as it was.)
      if (moved > 0.05 && moved < 5 && compOf[k] >= 0 && comps[compOf[k]]?.live) {
        if (!sleepersLaid) {
          sleepersLaid = true; wakeNo++; wakeWide.length = 0;
          for (const C of big) {
            if (C.live && !(C.quiet > 0.4)) continue;
            const i0 = Math.floor((C.lo[0] - 1.4) / WAKE), i1 = Math.floor((C.hi[0] + 1.4) / WAKE), j0 = Math.floor((C.lo[1] - 1.4) / WAKE), j1 = Math.floor((C.hi[1] + 1.4) / WAKE);
            if (!(i1 >= i0 && j1 >= j0)) continue;
            // (one that lies over a great many squares, its pieces thrown far and wide: asked by every piece)
            if (!((i1 - i0 + 1) * (j1 - j0 + 1) <= 256)) { wakeWide.push(C); continue; }
            for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
              const key = (i + 4096) * 8192 + j + 4096; let e = wakeSq.get(key);
              if (!e) wakeSq.set(key, e = { no: wakeNo, list: [] }); else if (e.no !== wakeNo) { e.no = wakeNo; e.list.length = 0; }
              e.list.push(C);
            }
          }
        }
        const e = wakeSq.get((Math.floor(pos[p3] / WAKE) + 4096) * 8192 + Math.floor(pos[p3 + 1] / WAKE) + 4096);
        if (e && e.no === wakeNo && e.list.length) rouse(pos[p3], pos[p3 + 1], pos[p3 + 2], 1.4, e.list);
        if (wakeWide.length) rouse(pos[p3], pos[p3 + 1], pos[p3 + 2], 1.4, wakeWide);
      }
    }
    writesSeen = quick ? world.writes : -1;
    const im = mesh.instanceMatrix, moved = hi >= lo;
    if (moved) { im.clearUpdateRanges?.(); for (let r = 0; r < runs; r++) im.addUpdateRange?.(runLo[r] * 16, (runHi[r] - runLo[r] + 1) * 16); im.addUpdateRange?.(lo * 16, (hi - lo + 1) * 16); im.needsUpdate = true; }
    // (the other halves: each where the piece it goes with has carried it)
    if (halves.length && (moved || halvesNew)) {
      for (let i = 0; i < halves.length; i++) {
        const h = halves[i], sz = s.pieces[ids[h.src]].size;
        if (h.host < 0) { P.set(h.rp[0], h.rp[1], h.rp[2]); Q.set(h.rq[0], h.rq[1], h.rq[2], h.rq[3]); }
        else { const a = h.host * 3, b = h.host * 4; hq.set(drawQ[b], drawQ[b + 1], drawQ[b + 2], drawQ[b + 3]); P.set(h.rp[0], h.rp[1], h.rp[2]).applyQuaternion(hq); P.x += drawP[a]; P.y += drawP[a + 1]; P.z += drawP[a + 2]; Q.set(h.rq[0], h.rq[1], h.rq[2], h.rq[3]).premultiply(hq); }
        mesh.setMatrixAt(ids.length + i, m.compose(P, Q, S.set(sz[0], sz[1], sz[2])).premultiply(base));
      }
      if (!moved) im.clearUpdateRanges?.();
      if (halves.length) { im.addUpdateRange?.(ids.length * 16, halves.length * 16); im.needsUpdate = true; } halvesNew = false;
    }
    drawMs += performance.now() - drawT0; drawN++;
  }
  draw();
  // (as they stand now, newly raised: kept, so that all of it can be put back)
  const pos0 = pos.slice(), rot0 = rot.slice();
  let trees0 = null;
  // (they are raised and standing: all are held fast from the first, until something reaches them)
  holdAll(); asleep = true;

  // ================================================================================================ the ground, where it is dug
  // The physics' ground is flat squares, each at the height the meadow had there (structures.js). Where the meadow is
  // dug, the squares it was dug under are taken down below the hole, and the hole's own shape is laid over them in
  // tiles: each a box turned to lie along the ground there, big where the ground is even and small where it bends,
  // as many as follow it within a hand's breadth. So what falls into a hole rolls down its side and lies on its
  // floor. Filled again, the tiles are taken away and the squares put back.
  const lands = [], CELL = 4, SMALL = 1, NEAR = 0.05, THICK = 1.1, laid = new Map();
  s.pieces.forEach((pc, i) => { if (pc.mat === 'ground' && pc.role === 'ground' && s.bodies[i]) lands.push({ i, body: s.bodies[i], pos0: [...pc.pos], x0: pc.pos[0] - pc.size[0] / 2, x1: pc.pos[0] + pc.size[0] / 2, z0: -pc.pos[1] - pc.size[1] / 2, z1: -pc.pos[1] + pc.size[1] / 2, top: pc.pos[2] + pc.size[2] / 2, group: s.bodies[i].group, mask: s.bodies[i].collidesWith, down: false }); });
  let tiles = 0;
  const tileOpts = { fixed: true, friction: Math.min(1.5, MATS.ground.friction), group: 1 | GROUND_GROUP };
  /** One tile: over (x0..x1, z0..z1) of the meadow, its top through height `a` at the middle and sloping bx, bz. */
  const groundTile = (list, x0, x1, z0, z1, a, bx, bz) => {
    const nl = Math.hypot(bx, bz, 1), n = [-bx / nl, bz / nl, 1 / nl], k = Math.min(1.45, 1 / n[2]), ql = Math.hypot(n[1], n[0], 1 + n[2]);
    const body = world.addBox({ ...tileOpts, size: [(x1 - x0) * k, (z1 - z0) * k, THICK], position: [(x0 + x1) / 2 - n[0] * THICK / 2, -(z0 + z1) / 2 - n[1] * THICK / 2, a - n[2] * THICK / 2], rotation: [-n[1] / ql, n[0] / ql, 0, (1 + n[2]) / ql] });
    if (body) { list.push(body); tiles++; }
    return Boolean(body);
  };
  /** The ground over a stretch is laid in tiles: one if one lies near enough to all of it, else four stretches each laid so. */
  const layGround = (list, x0, x1, z0, z1, small) => {
    const n = Math.max(3, Math.round((x1 - x0) / 0.5) + 1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hs = [];
    let dug = false, sum = 0, sx = 0, sz = 0, sxx = 0, szz = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i / (n - 1)), z = z0 + (z1 - z0) * (j / (n - 1)), h = meadow.ground(x, z);
      if (Math.abs(meadow.dugAt(x, z)) > 0.05) dug = true;
      hs.push(h); sum += h; sx += h * (x - cx); sz += h * (z - cz); sxx += (x - cx) ** 2; szz += (z - cz) ** 2;
    }
    if (!dug) {
      // (ground nobody has dug: as it was for the physics, level, at the height of the square that lay here)
      let top = -1e9; for (const L of lands) if (cx > L.x0 && cx < L.x1 && cz > L.z0 && cz < L.z1) top = Math.max(top, L.top);
      if (top > -1e8) groundTile(list, x0, x1, z0, z1, top, 0, 0);
      return;
    }
    const a = sum / hs.length, bx = sx / sxx, bz = sz / szz;
    let off = 0;
    for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) off = Math.max(off, Math.abs(hs[q] - (a + bx * (x0 + (x1 - x0) * (i / (n - 1)) - cx) + bz * (z0 + (z1 - z0) * (j / (n - 1)) - cz))));
    if (off <= NEAR || x1 - x0 <= small + 1e-6 || tiles > TILES - 8) { groundTile(list, x0, x1, z0, z1, a, bx, bz); return; }
    layGround(list, x0, cx, z0, cz, small); layGround(list, cx, x1, z0, cz, small); layGround(list, x0, cx, cz, z1, small); layGround(list, cx, x1, cz, z1, small);
  };
  /**
   * The meadow was dug (or filled again) in these stretches of it, each (x0, z0, x1, z1): the physics' ground there is
   * laid again to fit it. Of each square of ground a stretch touches: all of it, the first time it is dug at all (or
   * when it is filled whole again); after that only the cells of it that a stretch touches, the rest lying as they
   * were laid. (Every cell of every square touched was laid again at every digging: the Shrine scores the ground a
   * score of times a second, each a hand's breadth of it, and each took down and laid sixteen cells, by a thousand
   * heights of the meadow: a third of all the page's work while it stood.)
   */
  /** How the meadow lies over one cell, in a number: what it was laid to, kept with its tiles (`groundCheck`). */
  const lieOf = (i, j) => { let v = 0; for (let b = 0; b <= 8; b++) for (let a = 0; a <= 8; a++) v += meadow.ground((i + a / 8) * CELL, (j + b / 8) * CELL) * (1 + ((a * 7 + b * 13) % 5)); return v; };
  const relay = (boxes, coarse = SMALL) => {
    if (typeof boxes[0] === 'number') boxes = [boxes];
    wake();
    const touched = (ax0, az0, ax1, az1, m = 0) => { for (const q of boxes) if (ax1 > q[0] - m && ax0 < q[2] + m && az1 > q[1] - m && az0 < q[3] + m) return true; return false; };
    const near = lands.filter((L) => touched(L.x0, L.z0, L.x1, L.z1)), cells = new Set();
    for (const L of near) {
      // (how low the ground now lies anywhere over it, and whether any of it has been moved at all)
      // (whether any of the ground over it has been moved. If so it is not taken away, since things are welded to
      // some of them: it stays where it is and nothing touches it any more, the tiles laid over it standing in for it)
      let moved = false;
      // (first where it has just been dug, which is nearly always where it is found; then all of it)
      for (const q of boxes) { if (moved) break; for (let z = Math.max(L.z0, q[1]); z <= Math.min(L.z1, q[3]) + 1e-6 && !moved; z += 0.5) for (let x = Math.max(L.x0, q[0]); x <= Math.min(L.x1, q[2]) + 1e-6; x += 0.5) if (Math.abs(meadow.dugAt(x, z)) > 0.05) { moved = true; break; } }
      for (let z = L.z0; z <= L.z1 + 1e-6 && !moved; z += 0.5) for (let x = L.x0; x <= L.x1 + 1e-6; x += 0.5) if (Math.abs(meadow.dugAt(x, z)) > 0.05) { moved = true; break; }
      const turned = moved !== L.down;
      if (moved !== L.down) { L.down = moved; if (moved) L.body.setCollisionGroups(0, 0); else L.body.setCollisionGroups(L.group, L.mask); }
      // (what was mortared to it over the hole is mortared to nothing now)
      // (a long piece is let go only if the ground is gone from under its ends as well as its middle: a wall nine metres
      // long with a trench three wide dug under it still stands on the rest of its foot, and hangs from its columns)
      if (moved) for (const wi of s.weldsOf[L.i]) {
        if (!s.joints[wi]) continue;
        const w = s.welds[wi], o = w.a === L.i ? w.b : w.a, pc = s.pieces[o], lx = pc.size[0] >= pc.size[1], h = 0.4 * (lx ? pc.size[0] : pc.size[1]);
        const gone = (u) => meadow.dugAt(pc.pos[0] + (lx ? u : 0), -(pc.pos[1] + (lx ? 0 : u))) < -0.12;
        if (gone(0) && (h < 1.2 || pc.rot[3] < 0.9999 || (gone(-h) && gone(h)))) s.release(o);
      }
      // (its cells: all of them if it has just been taken down or put back; else those dug in, and any that were never laid)
      for (let j = Math.floor(L.z0 / CELL); j * CELL < L.z1; j++) for (let i = Math.floor(L.x0 / CELL); i * CELL < L.x1; i++) {
        const key = i + ',' + j;
        if (turned || relayAll || !laid.has(key) || touched(i * CELL, j * CELL, (i + 1) * CELL, (j + 1) * CELL, 1)) cells.add(key);
      }
    }
    // (the oldest holes give up their small tiles first, if there are too many: their ground is laid coarser)
    let small = coarse;
    for (const key of cells) { const old = laid.get(key); if (old) { for (const b of old) b.remove(); tiles -= old.length; laid.delete(key); } }
    if (tiles > TILES * 0.75) small = Math.max(small, 2);
    for (const key of cells) {
      const [i, j] = key.split(',').map(Number), cx = (i + 0.5) * CELL, cz = (j + 0.5) * CELL;
      // (only where a square that lay here has been taken down)
      if (!lands.some((L) => L.down && L.x1 > i * CELL && L.x0 < (i + 1) * CELL && L.z1 > j * CELL && L.z0 < (j + 1) * CELL)) continue;
      const list = [];
      layGround(list, i * CELL, (i + 1) * CELL, j * CELL, (j + 1) * CELL, small);
      if (list.length) { laid.set(key, list); list.lay = lieOf(i, j); }
      void cx; void cz;
    }
    // (and whatever stands or lies there is let go, to find its new footing)
    for (const [x0, z0, x1, z1] of boxes) rouse((x0 + x1) / 2, -(z0 + z1) / 2, null, Math.max(x1 - x0, z1 - z0) / 2 + 2);
  };
  // (What is dug is told of as it is dug, a stretch at a time, many in a frame under a Cleave or the Shrine: they are
  // kept, and the ground is laid again for all of them together every few frames. `digsDue`, from `update`.)
  const dugs = [];
  // (?relayall, for the tools: as it was done before, at once and every cell, to set the one against the other: `groundCheck`)
  const relayAll = new URLSearchParams(location.search).has('relayall');
  let dugFrames = 0;
  function digsDue() {
    if (!dugs.length || (!relayAll && ++dugFrames < 4 && dugs.length < 48)) return;
    dugFrames = 0;
    const by = new Map();
    for (const [box, coarse] of dugs) { const l = by.get(coarse); if (l) l.push(box); else by.set(coarse, [box]); }
    dugs.length = 0;
    for (const [coarse, boxes] of by) { relay(boxes, coarse); if (roam) for (const q of boxes) roam.redo(q[0], q[1], q[2], q[3]); }
  }
  // ============================================================================================ the ground, about whoever walks
  // The Vale is too wide for all its ground to be laid in the physics (structures.js lays it about what is built and
  // about the old meadow, as squares). Everywhere else it is laid as they go: for some eighty metres about them, in
  // squares of eight, each fitted to the land as it is there, sloping as it slopes, cut smaller where it bends, and
  // in the hole's own shape where it has been dug; a few squares a frame, the nearest first, and taken up again
  // once they are a long way off. So what is thrown, felled or broken out there lands on the ground it is seen to
  // land on. What goes further than that falls through, out of sight.
  const roam = VALE ? (() => {
    const T = 8, REACH = 10, KEEP = 14, EACH = 10, side = Math.round(MAP.size), under = new Uint8Array(side * side), cells = new Map();
    // (where a square of the built ground lies, metre by metre: nothing is laid over those)
    for (const L of lands) { const i0 = Math.max(0, Math.floor(L.x0 - MAP.x0)), i1 = Math.min(side - 1, Math.ceil(L.x1 - MAP.x0) - 1), j0 = Math.max(0, Math.floor(L.z0 - MAP.z0)), j1 = Math.min(side - 1, Math.ceil(L.z1 - MAP.z0) - 1); for (let j = j0; j <= j1; j++) under.fill(1, j * side + i0, j * side + i1 + 1); }
    const built = (x0, z0) => { for (let v = 0.5; v < T; v += 3.5) for (let u = 0.5; u < T; u += 3.5) { const i = Math.floor(x0 + u - MAP.x0), j = Math.floor(z0 + v - MAP.z0); if (i < 0 || j < 0 || i >= side || j >= side || !under[j * side + i]) return false; } return true; };
    /** A stretch of the land as it is: one tile if one lies within a hand of all of it (or it is small enough), else four stretches each laid so. */
    const fit = (list, x0, x1, z0, z1, deep) => {
      const n = 5, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hs = [];
      let sum = 0, sx = 0, sz = 0, sxx = 0, szz = 0, dug = false;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = x0 + (x1 - x0) * (i / (n - 1)), z = z0 + (z1 - z0) * (j / (n - 1)), h = meadow.ground(x, z);
        if (!dug && Math.abs(meadow.dugAt(x, z)) > 0.05) dug = true;
        hs.push(h); sum += h; sx += h * (x - cx); sz += h * (z - cz); sxx += (x - cx) ** 2; szz += (z - cz) ** 2;
      }
      // (dug: as a hole is laid anywhere, finely)
      if (dug) { layGround(list, x0, x1, z0, z1, SMALL); return; }
      const a = sum / hs.length, bx = sx / sxx, bz = sz / szz;
      let off = 0;
      for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) off = Math.max(off, Math.abs(hs[q] - (a + bx * (x0 + (x1 - x0) * (i / (n - 1)) - cx) + bz * (z0 + (z1 - z0) * (j / (n - 1)) - cz))));
      if (off <= 0.2 || deep >= 2 || tiles > TILES - 8) { groundTile(list, x0, x1, z0, z1, a - 0.05, bx, bz); return; }
      fit(list, x0, cx, z0, cz, deep + 1); fit(list, cx, x1, z0, cz, deep + 1); fit(list, x0, cx, cz, z1, deep + 1); fit(list, cx, x1, cz, z1, deep + 1);
    };
    const lift = (key) => { const old = cells.get(key); if (old) { for (const b of old) b.remove(); tiles -= old.length; cells.delete(key); } };
    let wait = 0;
    return {
      get squares() { return cells.size; },
      /** Each frame: the squares about them that are not laid yet, the nearest first; and those far behind them taken up. */
      frame(dt) {
        const at = meadow.whereabouts;
        if (!at || (wait -= dt) > 0) return;
        wait = 0.08;
        const ci = Math.floor(at.x / T), cj = Math.floor(at.z / T), want = [];
        for (let j = cj - REACH; j <= cj + REACH; j++) for (let i = ci - REACH; i <= ci + REACH; i++) {
          const d = Math.hypot(i - ci, j - cj);
          if (d > REACH || cells.has(i * 4096 + j)) continue;
          want.push([d, i, j]);
        }
        if (want.length) {
          want.sort((a, b) => a[0] - b[0]);
          for (const [, i, j] of want.slice(0, EACH)) { const list = []; if (!built(i * T, j * T) && tiles < TILES - 64) fit(list, i * T, (i + 1) * T, j * T, (j + 1) * T, 0); cells.set(i * 4096 + j, list); }
        }
        for (const key of [...cells.keys()]) { const i = Math.floor(key / 4096 + 0.5), j = key - i * 4096; if (Math.hypot(i - ci, j - cj) > KEEP) lift(key); }
      },
      /** The land was dug (or filled again) somewhere: the squares over it are laid afresh. */
      redo(x0, z0, x1, z1) { for (let j = Math.floor(z0 / T); j <= Math.floor(z1 / T); j++) for (let i = Math.floor(x0 / T); i <= Math.floor(x1 / T); i++) lift(i * 4096 + j); wait = 0; },
    };
  })() : null;
  meadow.onDig = (box, coarse = SMALL) => { dugs.push([[box[0], box[1], box[2], box[3]], coarse]); };
  // (a tree that stood on a top the Cleave took off the land has nothing under it: it comes down as logs, going the way the top goes)
  meadow.onCap = (inCap, way) => { for (const g of groves) if (g.state === 'stand' && inCap(g.x0, g.z0)) toLogs(g, () => [way.x * 3, -way.z * 3, 1 + Math.random()]); };

  // ================================================================================================ the ground, broken
  // Sods and clods (structures.js): put where the ground is broken, at the height it was, and thrown. Sods are laid
  // over the place like paving that has cracked, each with a corner broken off it; clods anywhere among them.
  const sodKs = [], clodKs = [], rockKs = [];
  for (let k = 0; k < ids.length; k++) { const pc = s.pieces[ids[k]]; if (pc.mat === 'stone' && pc.role === 'pillar') rockKs.push(k); }
  let rockNext = 0;
  // (the weld from each rock to the one before it, in the chain they were built in)
  const rockWeld = rockKs.map((k, q) => (q === 0 ? -1 : s.weldsOf[ids[k]].find((i) => { const w = s.welds[i]; return w.a === ids[rockKs[q - 1]] || w.b === ids[rockKs[q - 1]]; }) ?? -1));
  for (let k = 0; k < ids.length; k++) { const pc = s.pieces[ids[k]]; if (pc.mat === 'earth') (pc.role === 'sod' ? sodKs : clodKs).push(k); }
  let sodNext = 0, clodNext = 0;
  const lookAttr = mesh.geometry.attributes.aLook, clipAttr0 = mesh.geometry.attributes.aClip;
  const throwOut = (k, at, yaw, vel, spin) => {
    const body = s.bodies[ids[k]];
    if (!body) return;
    cap[k] = null;
    if (compOf[k] >= 0 && comps[compOf[k]]) comps[compOf[k]].live = true;
    body.setFixed(false);
    body.set({ position: at, rotation: [0, 0, Math.sin(yaw / 2), Math.cos(yaw / 2)], velocity: vel, angularVelocity: spin });
  };

  /** A point (or a direction) of the physics' own, into a block's own frame. */
  const local = (k, v, out) => out.copy(v).applyQuaternion(inv.set(-rot[k * 4], -rot[k * 4 + 1], -rot[k * 4 + 2], rot[k * 4 + 3]));
  // ---- holes bored through pieces: what Hollow Purple passes through is not there afterwards, and of a piece wider
  // than itself that is a round hole, not the whole piece. Two to a piece at most, each: where (in the piece's own
  // frame, from its middle), how wide, and which way it runs (no way: a ball). Drawn by the pieces' shader; and
  // whoever walks, and whatever is aimed, goes through them. ----
  const bore = new Float32Array(ids.length * 14), bored = new Uint8Array(ids.length);
  const boreAttr = [mesh.geometry.attributes.aBore0, mesh.geometry.attributes.aBore1], boreWay = mesh.geometry.attributes.aBoreD;
  const boreInto = (k, c, d, r) => {
    let slot = -1;
    for (let q = 0; q < bored[k]; q++) {
      const o = k * 14 + q * 7, ex = c.x - bore[o], ey = c.y - bore[o + 1], ez = c.z - bore[o + 2];
      if (d && bore[o + 3] > 0) { const al = ex * bore[o + 4] + ey * bore[o + 5] + ez * bore[o + 6]; if (Math.abs(d.x * bore[o + 4] + d.y * bore[o + 5] + d.z * bore[o + 6]) > 0.995 && Math.hypot(ex - al * bore[o + 4], ey - al * bore[o + 5], ez - al * bore[o + 6]) < 0.6) slot = q; }
      else if (!d && bore[o + 3] < 0 && Math.hypot(ex, ey, ez) < 0.6) slot = q;
    }
    const same = slot >= 0;
    if (!same) {
      // (a third: the first is forgotten)
      if (bored[k] === 2) { bore.copyWithin(k * 14, k * 14 + 7, k * 14 + 14); slot = 1; } else slot = bored[k]++;
      bore.set([c.x, c.y, c.z, 0, d ? d.x : 0, d ? d.y : 0, d ? d.z : 1], k * 14 + slot * 7);
    }
    const o = k * 14 + slot * 7, was = Math.abs(bore[o + 3]), now = Math.max(was, r);
    if (same && now === was) return;
    bore[o + 3] = d ? now : -now;
    for (let q = 0; q < bored[k]; q++) { const b = k * 14 + q * 7; boreAttr[q].setXYZW(k, bore[b], bore[b + 1], bore[b + 2], bore[b + 3]); boreAttr[q].needsUpdate = true; }
    boreWay.setXYZW(k, Math.acos(Math.max(-1, Math.min(1, bore[k * 14 + 6]))), Math.atan2(bore[k * 14 + 5], bore[k * 14 + 4]), Math.acos(Math.max(-1, Math.min(1, bored[k] > 1 ? bore[k * 14 + 13] : 1))), Math.atan2(bore[k * 14 + 12], bore[k * 14 + 11]));
    boreWay.needsUpdate = true;
  };
  /** Whether a place in a piece's own frame is in one of its holes, further in than `slack` from its edge. */
  const inBore = (k, x, y, z, slack = 0) => {
    for (let q = 0; q < bored[k]; q++) {
      const o = k * 14 + q * 7, ex = x - bore[o], ey = y - bore[o + 1], ez = z - bore[o + 2], r = bore[o + 3];
      if (r > 0) { const al = ex * bore[o + 4] + ey * bore[o + 5] + ez * bore[o + 6]; if (Math.hypot(ex - al * bore[o + 4], ey - al * bore[o + 5], ez - al * bore[o + 6]) < r - slack) return true; }
      else if (Math.hypot(ex, ey, ez) < -r - slack) return true;
    }
    return false;
  };
  // ---- what has fallen does not lie for ever: a piece that is no longer where it was built (broken off, thrown, come
  // down with what it was part of; or earth thrown out of the ground) is gone half a minute after it left, in a breath
  // of dust. So a street fought over stays a street, and the physics has less and less to carry, not more and more.
  // (Not what a spell holds, nor the golem's own, nor a tree's logs, nor the rock a spell has raised. The spell of
  // time brings them back, as it does whatever else is gone; and so does putting the meadow back.) ----
  const LIES = 30, leftAt = new Float32Array(ids.length);
  let sweepNow = 0, sweepIn = 0;
  const sweep = (dt) => {
    sweepNow += dt;
    if ((sweepIn -= dt) > 0) return;
    sweepIn = 0.25;
    let n = 0, lx = 1e9, ly = 1e9, lz = 1e9, hx = -1e9, hy = -1e9, hz = -1e9;
    for (let k = 0; k < ids.length; k++) {
      const z = pos[k * 3 + 2];
      if (z < -60) { leftAt[k] = 0; continue; }
      const pc = s.pieces[ids[k]], x = pos[k * 3], y = pos[k * 3 + 1];
      if (pc.role === 'pillar' || partOfK[k] || (x === 0 && y === 0 && z === 0)) continue;
      if (Math.abs(x - pc.pos[0]) + Math.abs(y - pc.pos[1]) + Math.abs(z - pc.pos[2]) < 0.6 || cap[k] || (gLive && gOn[k])) { leftAt[k] = 0; continue; }
      if (!leftAt[k]) { leftAt[k] = sweepNow; continue; }
      if (sweepNow - leftAt[k] < LIES) continue;
      const body = s.bodies[ids[k]];
      if (!body) continue;
      leftAt[k] = 0;
      s.release(ids[k]); gOn[k] = 0;
      body.set({ position: [x, y, -200], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
      body.setFixed(true);
      if (fx && n < 14) fx.spawn({ kind: 2, x: ox + x, y: z + 0.2, z: oz - y, vx: (Math.random() - 0.5) * 0.8, vy: 0.4 + 0.6 * Math.random(), vz: (Math.random() - 0.5) * 0.8, life: 0.9 + 0.6 * Math.random(), size: [0.5, 1.6], colour: [0.72, 0.7, 0.68], alpha: 0.28, drag: 0.8 });
      n++; lx = Math.min(lx, x); ly = Math.min(ly, y); lz = Math.min(lz, z); hx = Math.max(hx, x); hy = Math.max(hy, y); hz = Math.max(hz, z);
    }
    // (what lay on them is woken, to come down in its turn)
    if (n) { wake(); rouse((lx + hx) / 2, (ly + hy) / 2, (lz + hz) / 2, Math.max(hx - lx, hy - ly, hz - lz) / 2 + 4); }
    // (and the other half of a piece a cut passed through, where it went with no piece and stayed where it was: when
    // the piece it was cut from is gone, so is it. They stayed for ever: after a fight in which the world was cut a
    // few times over, twelve hundred of them, slabs of floors and lengths of wall and signs, a hundred hanging in the
    // air over where their towers had stood, and no room left for any new one.)
    if (halves.length) dropHalves((h) => h.host < 0 && pos[h.src * 3 + 2] < -60, true);
  };
  // ---- how far a thing is from a piece. A spell that reaches so far reaches a small piece if its middle is so near; but
  // a wall of the city nine metres long and four floors high has its middle metres from where it is struck, and
  // nothing struck it at all. Of a great piece it is the nearest of the piece itself that is measured to. (nearV: the
  // way there from the place, each way.) ----
  const nearV = [0, 0, 0], nP = new THREE.Vector3(), nL = new THREE.Vector3(), nQ = new THREE.Quaternion(), GREAT = 1.6;
  const nearOf = (k, cx, cy, cz) => {
    const x = pos[k * 3] - cx, y = pos[k * 3 + 1] - cy, z = pos[k * 3 + 2] - cz;
    if (radK[k] < GREAT) { nearV[0] = x; nearV[1] = y; nearV[2] = z; return Math.hypot(x, y, z); }
    const h = s.pieces[ids[k]].size;
    nL.set(-x, -y, -z).applyQuaternion(nQ.set(-rot[k * 4], -rot[k * 4 + 1], -rot[k * 4 + 2], rot[k * 4 + 3]));
    nP.set(Math.max(-h[0] / 2, Math.min(h[0] / 2, nL.x)), Math.max(-h[1] / 2, Math.min(h[1] / 2, nL.y)), Math.max(-h[2] / 2, Math.min(h[2] / 2, nL.z)));
    nP.applyQuaternion(nQ.set(rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]));
    nearV[0] = x + nP.x; nearV[1] = y + nP.y; nearV[2] = z + nP.z;
    return Math.hypot(nearV[0], nearV[1], nearV[2]);
  };
  const boresGone = () => { if (!bored.some((n) => n)) return; bore.fill(0); bored.fill(0); for (const a of [...boreAttr, boreWay]) { a.array.fill(0); a.needsUpdate = true; } };
  const api = {
    mesh, world, structure: s, count: ids.length,
    /**
     * The golem, if it is here: drive(M, Q, vel) each frame while it lives, M and Q being each bone's place (a
     * Matrix4 from its own measures as built to the physics') and turn (a Quaternion), vel how fast it goes (the
     * physics' measures, for what falls off it); fall() and it lives no more, and all of it is the physics'.
     * counts() says how many pieces of each bone it still carries, and had.
     */
    golem: gKs.length ? {
      O: gm.O, get live() { return gLive; },
      counts() { const n = [], of = []; for (const k of gKs) { const b = gBone[k]; n[b] = (n[b] ?? 0) + gOn[k]; of[b] = (of[b] ?? 0) + 1; } return { n, of }; },
      /** Where (the physics' measures) one of its pieces of a bone is, still carried: for where its fist or foot is. */
      where(bone, out) { let x = 0, y = 0, z = 0, n = 0; for (const k of gKs) if (gOn[k] && gBone[k] === bone) { x += gT[k * 3]; y += gT[k * 3 + 1]; z += gT[k * 3 + 2]; n++; } return n ? out.set(x / n, y / n, z / n) : null; },
      drive(M, Q, vel) {
        if (!gLive || replay) return;
        wake();
        golemLink(vel);
        for (const k of gKs) {
          if (!gOn[k]) continue;
          const body = s.bodies[ids[k]];
          if (!body) continue;
          if (cap[k]) { gOn[k] = 0; continue; }
          const b = gBone[k], m = M[b].elements, q = Q[b], lx = gL[k * 3], ly = gL[k * 3 + 1], lz = gL[k * 3 + 2];
          const x = m[0] * lx + m[4] * ly + m[8] * lz + m[12], y = m[1] * lx + m[5] * ly + m[9] * lz + m[13], z = m[2] * lx + m[6] * ly + m[10] * lz + m[14];
          const ax = q.x, ay = q.y, az = q.z, aw = q.w, bx = gQ0[k * 4], by = gQ0[k * 4 + 1], bz = gQ0[k * 4 + 2], bw = gQ0[k * 4 + 3];
          const qx = aw * bx + ax * bw + ay * bz - az * by, qy = aw * by - ax * bz + ay * bw + az * bx, qz = aw * bz + ax * by - ay * bx + az * bw, qw = aw * bw - ax * bx - ay * by - az * bz;
          gT[k * 3] = x; gT[k * 3 + 1] = y; gT[k * 3 + 2] = z; gR[k * 4] = qx; gR[k * 4 + 1] = qy; gR[k * 4 + 2] = qz; gR[k * 4 + 3] = qw;
          if (!body.fixed) body.setFixed(true);
          body.moveTo([x, y, z], [qx, qy, qz, qw]);
        }
      },
      fall(vel) { if (!gLive) return; for (const k of gKs) golemDrop(k, vel); gLive = false; wake(); },
    } : null,
    get broken() { return s.broken; },
    /** How many blocks have moved more than half a metre from where they were built. */
    get fallen() { let f = 0; for (let k = 0; k < ids.length; k++) { const a = s.pieces[ids[k]].pos; if (Math.hypot(pos[k * 3] - a[0], pos[k * 3 + 1] - a[1], pos[k * 3 + 2] - a[2]) > 0.5) f++; } return f; },
    update(dt) {
      halo?.frame();
      digsDue();
      roam?.frame(dt);
      { const now = performance.now(); if (frameAt) frameMs += (Math.min(120, now - frameAt) - frameMs) * 0.08; frameAt = now; }
      // (on time: within an eighth of the shortest they have lately been. Late, the physics' share comes down a quarter to one a second; on time, it goes back up an eighth a second)
      if (frameMs < best) best = frameMs; else best += (frameMs - best) * 0.0005;
      if (asleep) { /* (kept as it was: a card that was behind will be behind again) */ } else if (frameMs > Math.max(8, best * 1.125)) share = Math.max(0.5, share - 0.004 * Math.min(4, frameMs / best)); else share = Math.min(2, share + 0.002);
      if (replay) { draw(); for (const g of groves) { if (g.state !== 'stand' && g.state !== 'logs') follow(g); show(g); } if (stirred) { PT.tex.needsUpdate = true; stirred = false; } return; }
      sweep(dt);
      if (easing > 0) { easing = Math.max(0, easing - dt); world.gravity = [0, 0, -GRAVITY * (1 - easing / EASE) ** 2]; }
      // (what a singularity held is given back to the physics, so many a frame: let go first, then set moving, as letting go stills a body)
      for (let n = 0; n < OUT && outgoing.length; n++) {
        const o = outgoing.pop(), own = cap[o.k], body = s.bodies[ids[o.k]];
        if (!own || !body) continue;
        body.setFixed(false);
        body.set({ position: [...own.p], rotation: [...own.q], velocity: o.vel, angularVelocity: own.ax.map((v) => v * own.spin) });
        cap[o.k] = null; backAt[o.k] = readings + 8;
      }
      if (dt > 0 && !(asleep && mendIn <= 0 && easing <= 0)) stepPhysics(dt); else cardBehind *= 0.95;
      // (welds seen broken just after everything was put back: made again, taken out of the tale of what has broken, and all given what they first carried once more)
      if (remend.length && dt > 0) { for (const i of remend.splice(0)) { if (s.reweld(i)) { remended++; const at = s.order.lastIndexOf(i); if (at >= 0) s.order.splice(at, 1); } } wake(); renewing = true; }
      if (renewing && dt > 0 && s.renew()) renewing = false;
      // (welds made again by the spell of time are unbreakable for a moment, then as strong as they were)
      if (dt > 0 && mendIn > 0 && (mendIn -= dt) <= 0 && s.rearm(350) > 0) mendIn = 1e-6;
      bedDt = dt; draw(); bedDt = 0; grow(dt);
      if (dt > 0) restSome(dt);
      if (dt > 0) { if (stir > 1.5e-3 || cap.some(Boolean)) wake(); else if ((quiet += dt) > 2.5 && !asleep && !renewing && !hung.length && mendIn <= 0 && easing <= 0 && !outgoing.length) { asleep = true; holdAll(); } }
    },
    /** Whether the physics is resting (nothing has moved for a while), and how far the piece that moved most went last frame. */
    get asleep() { return asleep; },
    /**
     * For the tools: whether the ground the physics has is the ground that is there. Of the cells laid again: how many
     * (`cells`), and how many were laid to a ground that has changed since (`stale`: there should be none once what is
     * dug has been told of, `due` 0). Of the squares of ground: how many are taken down that should not be or stand
     * that should not (`squares`), and how many cells of those taken down have no tiles (`bare`).
     */
    get groundCheck() {
      let stale = 0, squares = 0, bare = 0;
      for (const [key, list] of laid) { const [i, j] = key.split(',').map(Number); if (Math.abs(lieOf(i, j) - list.lay) > 1e-3) stale++; }
      for (const L of lands) {
        let moved = false;
        for (let z = L.z0; z <= L.z1 + 1e-6 && !moved; z += 0.5) for (let x = L.x0; x <= L.x1 + 1e-6; x += 0.5) if (Math.abs(meadow.dugAt(x, z)) > 0.05) { moved = true; break; }
        if (moved !== Boolean(L.down)) squares++;
        if (L.down) for (let j = Math.floor(L.z0 / CELL); j * CELL < L.z1; j++) for (let i = Math.floor(L.x0 / CELL); i * CELL < L.x1; i++) if (!laid.has(i + ',' + j)) bare++;
      }
      return { cells: laid.size, tiles, stale, squares, bare, due: dugs.length };
    },
    /** For the tools (?raycheck): how many lines and balls were asked about both ways, and how many came out otherwise (there should be none). */
    get rays() { return rayCheck; },
    /** For the tools: how many pieces are passed over as standing still; and how many of those are not, after all, where the physics has them (there should be none); `due`: those touched since the last frame, which the next goes through. */
    get calm() {
      let n = 0, wrong = 0, due = 0;
      for (let k = 0; k < ids.length; k++) {
        const c = calm[k];
        if (!c) continue; n++;
        const body = s.bodies[ids[k]], bp = body?.position, br = body?.rotation;
        // (one touched since the last frame was drawn: it will be gone through in the next, as it would have been)
        if (!body || body.written !== wrote[k] || !body.fixed || cap[k] || abed[k] !== ((c - 1) & 1) || (gLive && gOn[k])) { due++; continue; }
        if (pos[k * 3] !== Math.fround(bp[0]) || pos[k * 3 + 1] !== Math.fround(bp[1]) || pos[k * 3 + 2] !== Math.fround(bp[2]) || Math.abs(rot[k * 4] - br[0]) + Math.abs(rot[k * 4 + 1] - br[1]) + Math.abs(rot[k * 4 + 2] - br[2]) + Math.abs(rot[k * 4 + 3] - br[3]) > 1e-5 || Math.abs(seenP[k * 3] - pos[k * 3]) + Math.abs(seenP[k * 3 + 1] - pos[k * 3 + 1]) + Math.abs(seenP[k * 3 + 2] - pos[k * 3 + 2]) > 2e-5) wrong++;
      }
      return { n, of: ids.length, wrong, due };
    },
    /** For the tools: pieces held in the air with nothing welded under them to the ground (each company of pieces not welded, by an unbroken weld, to anything fixed, whose lowest piece is over 1.5 m above the ground), and how many of them are held fast. */
    floating() {
      const N = s.pieces.length, parent = Int32Array.from({ length: N }, (_, i) => i), find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
      const anchored = new Uint8Array(N);
      s.welds.forEach((w, i) => { if (!s.joints[i]) return; const fa = s.pieces[w.a].fixed, fb = s.pieces[w.b].fixed; if (!fa && !fb) parent[find(w.a)] = find(w.b); });
      s.welds.forEach((w, i) => { if (!s.joints[i]) return; const fa = s.pieces[w.a].fixed, fb = s.pieces[w.b].fixed; if (fa && !fb) anchored[find(w.b)] = 1; if (fb && !fa) anchored[find(w.a)] = 1; });
      const low = new Map(), held = new Map(), count = new Map();
      for (let k = 0; k < ids.length; k++) {
        if (!s.bodies[ids[k]] || (partOfK[k] && !logK[k]) || pos[k * 3 + 2] < -60) continue;
        const r = find(ids[k]); if (anchored[r]) continue;
        const g = meadow.ground(pos[k * 3], -pos[k * 3 + 1]), h = pos[k * 3 + 2] - g - s.pieces[ids[k]].size[2] / 2;
        low.set(r, Math.min(low.get(r) ?? 1e9, h)); count.set(r, (count.get(r) ?? 0) + 1); if (cap[k] === 0 && s.bodies[ids[k]].fixed) held.set(r, (held.get(r) ?? 0) + 1);
      }
      let n = 0, h = 0; for (const [r, lo] of low) if (lo > 1.5) { n += count.get(r); h += held.get(r) ?? 0; }
      return { pieces: n, held: h };
    },
    /** The card and the physics: its time for a step (ms), the frame's length (ms), and how far the physics is being held back for it (0 not at all, toward 1). */
    get card() { return { step: stepMs * slowCard, frame: frameMs, behind: cardBehind, clock: cardClock, every: world.dt, passes: solver.params.iterations, rung, share, best }; },
    get behind() { return cardBehind; },
    /** How many loose pieces have been put to rest by themselves. */
    get abed() { return abedN; },
    /** How many companies have been put to rest by themselves, the world still going. */
    get rested() { return restedN; },
    /** How many welds have been made again for being seen broken just after the meadow was put back. */
    get remended() { return remended; },
    /** Which they are (as the structure numbers its pieces): for looking into it. */
    get resting() { const out = []; for (let k = 0; k < abed.length; k++) if (abed[k]) out.push(ids[k]); return out; },
    /**
     * The ground about (x, z) is broken up and thrown out, as far as r: so many sods from where the turf was, laid as
     * it lay, and so many clods. `power`: how hard (1: a great blast). They go up and outward from the middle; what
     * was nearest the middle goes highest. (Call it once the hole is dug: they start from where the ground was.)
     */
    /**
     * A piece of rock off its shelf, set at p (the meadow's measures) lying along d, and held fast there as all that
     * stands is: until a spell reaches it, and then it falls as any stone does (earth.js raises its pillars of these).
     * The oldest is taken again once all have been used. Says which piece it is, or -1.
     */
    rock(p, d, join = false) {
      if (!rockKs.length) return -1;
      const q0 = rockNext++ % rockKs.length, k = rockKs[q0], body = s.bodies[ids[k]];
      if (!body) return -1;
      cap[k] = null;
      const P = toPhys(p), D = toPhys(d), l = Math.hypot(D[0], D[1], D[2]) || 1;
      let q = [-D[1] / l, D[0] / l, 0, 1 + D[2] / l];
      const ql = Math.hypot(...q); q = ql < 1e-4 ? [1, 0, 0, 0] : q.map((v) => v / ql);
      body.set({ position: P, rotation: q, velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
      body.setFixed(true);
      for (let a = 0; a < 3; a++) pos[k * 3 + a] = P[a];
      inSquare(k); changed[k] = drawNo + 1;
      for (let a = 0; a < 4; a++) rot[k * 4 + a] = q[a];
      // (it is that piece now, where it is: so a weld made to it is made as it lies)
      const pc = s.pieces[ids[k]]; pc.pos = [...P]; pc.rot = [...q];
      // (no longer joined to the next in the chain, which may be of some other pillar)
      const wn = rockWeld[(q0 + 1) % rockKs.length]; if (wn >= 0 && s.joints[wn]) s.cut(wn);
      // joined to the piece before it, if that is of the same pillar: welded where the two meet; else free of it
      const wp = rockWeld[q0];
      if (wp >= 0) {
        if (s.joints[wp]) s.cut(wp);
        if (join) { const half = (pc.size[2] / 2) / l; s.welds[wp].at = [P[0] - D[0] * half, P[1] - D[1] * half, P[2] - D[2] * half]; s.reweld(wp); }
      }
      const C = comps[compOf[k]];
      if (C) { C.live = false; for (let a = 0; a < 3; a++) { C.lo[a] = P[a] - 1; C.hi[a] = P[a] + 1; } }
      wake();
      return k;
    },
    /** Whether a piece has been let go (a spell reached it, or what it stood on). */
    loose(k) { const C = comps[compOf[k]]; return !C || C.live; },
    /** A piece is held fast again where it is (a pillar that smashed through something keeps its own pieces standing). */
    keep(k) { const C = comps[compOf[k]], body = s.bodies[ids[k]]; if (!C || !body || cap[k]) return; C.live = false; body.set({ velocity: [0, 0, 0], angularVelocity: [0, 0, 0] }); body.setFixed(true); },
    /** A piece is let go: what held it up is gone. */
    drop(k) { const C = comps[compOf[k]]; if (C && !C.live) { letGo(C); wake(); } },
    heave(x, z, r, { sods = 24, clods = 48, power = 1, up = 1 } = {}) {
      wake();
      const rnd = (v) => (Math.random() - 0.5) * 2 * v;
      for (let q = 0; q < sods && sodKs.length; q++) {
        const k = sodKs[sodNext++ % sodKs.length], sz = s.pieces[ids[k]].size;
        const a = q * 2.39996 + rnd(0.3), f = Math.sqrt((q + 0.5) / sods), rr = r * 0.92 * f, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
        const turf = meadow.grassAt(px, pz) > 0.2 || meadow.dugAt(px, pz) < -0.05, h = meadow.ground(px, pz) - Math.min(0, meadow.dugAt(px, pz));
        // (a corner broken off it: no two the same)
        const t = Math.random() * 6.283, mx = Math.cos(t), my = Math.sin(t), reach = (Math.abs(mx) * sz[0] + Math.abs(my) * sz[1]) / 2;
        clipAttr0.setXYZW(k, -mx, -my, rnd(0.25), -reach * (0.45 + 0.3 * Math.random()));
        lookAttr.setX(k, turf ? 11 : 12);
        const out = (1.5 + 6 * f) * power * (0.6 + 0.7 * Math.random()), lift = (5 + 6 * (1 - f)) * power * up * (0.6 + 0.7 * Math.random());
        throwOut(k, [px, -pz, h + sz[2] / 2 + 0.1], Math.random() * 6.283, [Math.cos(a) * out, -Math.sin(a) * out, lift], [rnd(4), rnd(4), rnd(2.5)]);
      }
      for (let q = 0; q < clods && clodKs.length; q++) {
        const k = clodKs[clodNext++ % clodKs.length];
        const a = Math.random() * 6.283, f = Math.sqrt(Math.random()), rr = r * f, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr, h = meadow.ground(px, pz) - Math.min(0, meadow.dugAt(px, pz));
        clipAttr0.setXYZW(k, 0, 0, 0, 0); lookAttr.setX(k, 12);
        const out = (2 + 9 * f) * power * (0.4 + Math.random()), lift = (6 + 9 * (1 - f)) * power * up * (0.4 + Math.random());
        throwOut(k, [px, -pz, h + 0.2 + 0.5 * Math.random()], Math.random() * 6.283, [Math.cos(a) * out, -Math.sin(a) * out, lift], [rnd(9), rnd(9), rnd(9)]);
      }
      lookAttr.needsUpdate = true; clipAttr0.needsUpdate = true;
    },
    /** How many tiles of dug ground are laid in the physics, and over how many squares. */
    get tiles() { return [tiles, laid.size, lands.filter((L) => L.down).length, roam?.squares ?? 0]; },
    /**
     * What the Cleave lifted is carried up off its cut (fast: it is there in a fifth of a second, by the clock on the
     * wall, not the world's slowed one), held, and after a second let go, turning over as it falls.
     */
    hang(realDt) {
      if (!hung.length) return 0;
      wake();
      for (let h = hung.length - 1; h >= 0; h--) {
        const H = hung[h];
        H.t += realDt;
        const u = Math.min(1, H.t / SNAP), e = 1 - (1 - u) ** 3, done = H.t >= HANG;
        if (!H.put || done) {
          for (let i = 0; i < H.ks.length; i++) {
            const k = H.ks[i], body = s.bodies[ids[k]];
            if (!body || cap[k]) continue;
            const p = [H.from[i][0] + H.D[0] * e, H.from[i][1] + H.D[1] * e, H.from[i][2] + H.D[2] * e];
            if (done) { body.setFixed(false); body.set({ position: p, rotation: H.q[i], velocity: H.v[i], angularVelocity: H.spin }); }
            else body.set({ position: p, rotation: H.q[i], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
          }
          if (u >= 1) H.put = true;
        }
        if (done) hung.splice(h, 1);
      }
      return hung.length;
    },
    /** For looking into it: everything is let go at once, to stand by its welds alone. */
    rouseAll() { wake(); rouseAll(); },
    get stir() { return stir; },
    /**
     * All of it as it was raised: every piece where it stood and held fast, whatever a spell had hold of let out of
     * it, every weld whole and carrying what it first carried, every tree standing. (Nothing is worked out from how
     * things came to be as they are: it is all simply put back.)
     */
    reset() {
      wake();
      outgoing.length = 0; holeAt = null; holeFar = Infinity; moonFar = null; moonWant.clear(); hung.length = 0;
      easing = 0; mendIn = 0; world.gravity = [0, 0, -GRAVITY];
      for (const g of groves) api.memory.setTree(g.n, trees0[g.n], true);
      pos.set(pos0); rot.set(rot0);
      for (let k = 0; k < ids.length; k++) {
        cap[k] = null; inSquare(k); changed[k] = drawNo + 1;
        const body = s.bodies[ids[k]];
        if (!body || partOfK[k]) continue;
        body.set({ position: [pos0[k * 3], pos0[k * 3 + 1], pos0[k * 3 + 2]], rotation: [rot0[k * 4], rot0[k * 4 + 1], rot0[k * 4 + 2], rot0[k * 4 + 3]], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
        body.setFixed(true);
      }
      const mended = s.remakeAll();
      golemUp();
      putBackAt = performance.now(); remend.length = 0;
      sortOut(); noBeds();
      for (const C of comps) C.live = false;
      // (the welds are given what they first carried once the physics has taken a step: until then nothing is let go)
      renewing = true;
      const cutAttr = mesh.geometry.attributes.aCut; cutAttr.array.fill(0); cutAttr.needsUpdate = true;
      const clipAttr = mesh.geometry.attributes.aClip; clipAttr.array.fill(0); clipAttr.needsUpdate = true;
      boresGone(); leftAt.fill(0);
      halves.length = 0; mesh.count = ids.length;
      seenP.fill(1e9); calm.fill(0);
      return { mended };
    },
    /** For the spell of time: where every piece is drawn (written to while time is gone back over), what has broken, and each tree as it is. */
    memory: {
      pos, rot, breaks, count: ids.length, changed, get drawn() { return drawNo; },
      /** Pieces built one inside another (boxes that lie square, by more than `by` every way): they burst apart when the physics starts. For looking into what goes wrong. */
      overlaps(by = 0.015, ground = false) {
        const P = s.pieces, sq = P.map((p) => Math.abs(p.rot[3]) > 0.9999), out = [];
        for (let i = 0; i < P.length; i++) if (sq[i] && (ground || P[i].mat !== 'ground')) for (let j = i + 1; j < P.length; j++) if (sq[j] && (ground ? (P[i].mat === 'ground') !== (P[j].mat === 'ground') : P[j].mat !== 'ground')) {
          let o = Infinity; for (let a = 0; a < 3; a++) o = Math.min(o, (P[i].size[a] + P[j].size[a]) / 2 - Math.abs(P[i].pos[a] - P[j].pos[a]));
          if (o > by) out.push(`${P[i].role}/${P[i].mat} in ${P[j].role}/${P[j].mat} by ${o.toFixed(2)} @${P[i].pos[0].toFixed(1)},${(-P[i].pos[1]).toFixed(1)},h${P[i].pos[2].toFixed(1)}`);
        }
        return out;
      },
      /** A trial: every piece further than r from (x, z) is held fast (or let go again), to see what the physics costs with only some of it live. */
      get live() { return comps.filter((C) => C.live).reduce((n, C) => n + C.ks.length, 0); },
      get companies() { return comps.length; },
      holdFar(x, z, r, on = true) { let n = 0; for (let k = 0; k < ids.length; k++) { const body = s.bodies[ids[k]]; if (!body || partOfK[k] || cap[k]) continue; if (Math.hypot(pos[k * 3] - x, -pos[k * 3 + 1] - z) > r) { body.setFixed(on); n++; } } wake(); return n; },
      /** What a piece is (for looking into what goes wrong). */
      what: (k) => { const p = s.pieces[ids[k]]; return `${p.role}/${p.mat}${p.manual ? '/manual' : ''} welds ${s.weldsOf[ids[k]].length} held ${s.weldsOf[ids[k]].filter((i) => s.joints[i]).length}`; },
      /** For looking into what is left hanging: the other halves of what a cut passed through, each with the piece it was cut from, the piece it goes with (-1: none, it stays where it is) and where it is drawn (the physics' measures); how many companies a cut still holds in the air; and how a piece is held. */
      /** (for the tools: the drawing of the pieces: how long it has taken in all (ms), how many times, how many pieces gone through) */
      get draws() { return { ms: drawMs, n: drawN, went: drawWent }; },
      get halves() { return halves.map((h, i) => { const e = mesh.instanceMatrix.array, o = (ids.length + i) * 16; return { src: ids[h.src], host: h.host < 0 ? -1 : ids[h.host], at: [e[o + 12], -e[o + 14], e[o + 13]] }; }); },
      get hung() { return hung.length; },
      why(id) { const k = kOf.get(id); if (k === undefined) return null; const C = comps[compOf[k]]; return { k, abed: abed[k], calm: calm[k], live: C ? C.live : null, of: C ? C.ks.length : 0, held: Boolean(cap[k]), still: +restFor[k].toFixed(1), left: leftAt[k] ? +(sweepNow - leftAt[k]).toFixed(0) : 0 }; },
      get replay() { return replay; },
      set replay(v) { replay = v; calm.fill(0); },
      // (a tree that stands as it stood when last asked is told of by the same words as then: in the Vale there are
      // nine thousand of them, asked every frame, and nearly all of them are doing nothing)
      trees() {
        return groves.map((g) => {
          const t = g.tree, k = g.kept;
          if (k && g.state === 'stand' && !g.move && !g.stump && k.strip === g.strip && k.stripTo === g.stripTo && k.flag === g.flag && k.burnt === t.burnt && k.frost === t.frost && k.burning === t.burning) return k;
          const o = { state: g.state, flag: g.flag, O: [...g.O], Q: [...g.Q], strip: g.strip, stripTo: g.stripTo, move: g.move ? JSON.parse(JSON.stringify(g.move)) : null, pivot: [...g.pivot], L: g.L, stump: g.stump ? [...g.stump] : null, burnt: t.burnt, frost: t.frost, burning: t.burning };
          g.kept = g.state === 'stand' && !g.move && !g.stump ? o : null;
          return o;
        });
      },
      /** A tree is put back as it was. `live`: time is let go again there, so its trunk in the physics is put back too. */
      setTree(n, o, live) {
        const g = groves[n], t = g.tree, logs = o.state === 'logs';
        g.state = o.state; g.flag = o.flag; g.O = [...o.O]; g.Q = [...o.Q]; g.strip = o.strip; g.stripTo = o.stripTo; g.move = o.move ? JSON.parse(JSON.stringify(o.move)) : null;
        // (a tree the Cleave cut: where it was cut, and what of it stood)
        if (o.pivot) { g.pivot = [...o.pivot]; g.L = o.L; g.stump = o.stump ? new Set(o.stump) : null; }
        for (const p of g.parts) if (p.k >= 0) { p.log = logs; logK[p.k] = logs ? 1 : 0; s.pieces[ids[p.k]].fixed = !logs; }
        t.burnt = o.burnt; t.frost = o.frost; t.burning = o.burning;
        if (logs) { t.clumps.length = 0; t.gone = true; }
        else {
          if (!t.clumps.length) for (const c of g.clumps0) t.clumps.push([...c]);
          t.gone = false;
          if (o.state === 'stand') { t.clumps.forEach((c, i) => { c[0] = g.clumps0[i][0]; c[1] = g.clumps0[i][1]; c[2] = g.clumps0[i][2]; }); t.x = g.home[0]; t.y = g.home[1]; t.z = g.home[2]; t.down = false; }
          else { t.down = true; follow(g); }
        }
        meadow.treeChanged(t);
        g.shown = true; show(g);
        if (!live) return;
        // (a tree that was in the air in something's grip has nothing holding it now: it comes down as logs)
        if (o.state === 'held') { const v = o.move?.v ?? [0, 0, 0]; toLogs(g, () => [v[0], v[1], v[2]]); return; }
        for (const p of g.parts) {
          const body = p.k >= 0 ? s.bodies[ids[p.k]] : null;
          if (!body || logs) continue;
          body.setFixed(true);
          if (o.state === 'stand') body.set({ position: [...p.rest], rotation: [...p.rot0] });
        }
        if (o.state === 'fall') park(g); else if (o.state === 'lying') lay(g);
      },
      /** The physics is put where the pieces are drawn, going as `vel` and `spin` say (three numbers a piece), and all but the first `kept` breaks are mended. */
      restore(vel, spin, kept) {
        wake();
        let set = 0, mended = 0, moving = 0;
        const put = [], made = new Set();
        for (let k = 0; k < ids.length; k++) {
          if (partOfK[k] && !logK[k]) continue;
          const body = s.bodies[ids[k]];
          if (!body) continue;
          const bp = body.position, bq = body.rotation, held = cap[k] !== null;
          const going = Math.abs(vel[k * 3]) + Math.abs(vel[k * 3 + 1]) + Math.abs(vel[k * 3 + 2]) + Math.abs(spin[k * 3]) + Math.abs(spin[k * 3 + 1]) + Math.abs(spin[k * 3 + 2]) > 1e-4;
          const moved = Math.abs(bp[0] - pos[k * 3]) + Math.abs(bp[1] - pos[k * 3 + 1]) + Math.abs(bp[2] - pos[k * 3 + 2]) > 1e-3 || Math.abs(bq[0] * rot[k * 4] + bq[1] * rot[k * 4 + 1] + bq[2] * rot[k * 4 + 2] + bq[3] * rot[k * 4 + 3]) < 0.99999;
          if (!held && !going && !moved) continue;
          if (held) cap[k] = null;
          if (going) moving++;
          letGo(comps[compOf[k]]);
          body.setFixed(false);
          body.set({ position: [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], rotation: [rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]], velocity: [vel[k * 3], vel[k * 3 + 1], vel[k * 3 + 2]], angularVelocity: [spin[k * 3], spin[k * 3 + 1], spin[k * 3 + 2]] });
          set++; put.push(ids[k]);
        }
        while (breaks.length > kept) { const i = breaks.pop(); for (const id of [s.welds[i].a, s.welds[i].b]) { const k = kOf.get(id); if (k !== undefined) letGo(comps[compOf[k]]); } if (s.reweld(i)) { mended++; made.add(i); } }
        // (a weld that holds remembers how far it has bent: those of every piece put back are made afresh, or they would snap at finding it unbent)
        for (const id of put) for (const i of s.weldsOf[id]) if (s.joints[i] && !made.has(i)) { made.add(i); if (s.remake(i)) mended++; }
        // Welds made again carry nothing at first. If the world is at rest where time was let go, its weight is let
        // down on them gently (as it is when the buildings are first raised), or tall slender things whip and shed
        // their poles; if things are in the air, weight stays as it is and they fall as they were falling.
        if (mended) { s.holdAbout(); easing = moving === 0 ? EASE : 0; mendIn = 4 + easing; }
        // (the golem, if it lives: all of it is taken up again, and what is still not joined to it falls off it at once)
        if (gLive) { for (const k of gKs) if (s.bodies[ids[k]] && pos[k * 3 + 2] > -60) gOn[k] = 1; golemLink(null); }
        return { set, mended };
      },
    },
    /** How many pieces have a hole bored in them. */
    get bores() { let n = 0; for (let k = 0; k < bored.length; k++) if (bored[k]) n++; return n; },
    /** How many trees no longer stand. */
    get treesDown() { return groves.filter((g) => g.state !== 'stand').length; },
    /** Whoever walks is kept out of what still stands where it was built (f: their feet, moved if need be). What has fallen, or is only set down, they walk through. */
    block(f) {
      const r = 0.3;
      const keep = (k) => {
        const pc = s.pieces[ids[k]], mine = gLive && gOn[k];
        if (partOfK[k]) return;
        const dx = f.x - pos[k * 3], dy = -f.z - pos[k * 3 + 1], c = yawC[k], sn = yawS[k], lx = dx * c + dy * sn, ly = dy * c - dx * sn, hx = pc.size[0] / 2 + r, hy = pc.size[1] / 2 + r;
        if (Math.abs(lx) >= hx || Math.abs(ly) >= hy) return;
        if (!mine && Math.abs(pos[k * 3] - pc.pos[0]) + Math.abs(pos[k * 3 + 1] - pc.pos[1]) + Math.abs(pos[k * 3 + 2] - pc.pos[2]) > 0.15) return;
        const top = pos[k * 3 + 2] + pc.size[2] / 2;
        if (top < f.y + 0.45 || top - pc.size[2] > f.y + 1.7) return;
        const px = hx - Math.abs(lx), py = hy - Math.abs(ly);
        // (through a hole bored in it they go, if their middle is well inside it)
        if (bored[k] && inBore(k, lx, ly, f.y + 0.9 - pos[k * 3 + 2], 0.3)) return;
        // (deep in something broad, a floor come down on or a roof fallen through: they are not thrown out of its
        // side, metres off, all at once. They are in it, and walk out of it.)
        if (!mine && Math.min(px, py) > 1.3) return;
        const ex = px < py ? Math.sign(lx || 1) * px : 0, ey = px < py ? 0 : Math.sign(ly || 1) * py;
        f.x += ex * c - ey * sn; f.z -= ex * sn + ey * c;
      };
      const list = standing().get(standKey(f.x, -f.z));
      if (list) for (let n = 0; n < list.length; n++) keep(list[n]);
      // (the golem's pieces go where it goes: they are not where they were built)
      if (gLive) for (const k of gKs) if (gOn[k]) keep(k);
    },
    /** What can be stood on at a place, by feet at height y: the top of the highest broad piece still standing there (a slab of a floor or a roof, the house on a roof, a car) that is not above a step up from them; or null. */
    floor(x, z, y) {
      const list = standing().get(standKey(x, -z));
      if (!list) return null;
      let best = null;
      for (let n = 0; n < list.length; n++) {
        const k = list[n], pc = s.pieces[ids[k]];
        if (yawS[k] !== 0 || pc.size[0] < 1.6 || pc.size[1] < 1.6 || Math.abs(x - pos[k * 3]) > pc.size[0] / 2 || Math.abs(-z - pos[k * 3 + 1]) > pc.size[1] / 2) continue;
        if (Math.abs(pos[k * 3] - pc.pos[0]) + Math.abs(pos[k * 3 + 1] - pc.pos[1]) + Math.abs(pos[k * 3 + 2] - pc.pos[2]) > 0.15) continue;
        const top = pos[k * 3 + 2] + pc.size[2] / 2;
        if (bored[k] && inBore(k, x - pos[k * 3], -z - pos[k * 3 + 1], pc.size[2] / 2)) continue;
        if (top <= y + 0.6 && (best === null || top > best)) best = top;
      }
      return best;
    },
    /** How far along a line from o (the meadow's own measures) the first block is, within `max`; or null. */
    ray(o, d, max) {
      const po = toPhys(o), some = nearLine(po[0], po[1], po[0] + d.x * max, po[1] - d.z * max, GREATER + 1.6), t = api.rayAmong(po, d, max, some ? near : null);
      if (rayCheck && some) { rayCheck.n++; if (api.rayAmong(po, d, max, null) !== t) rayCheck.wrong++; }
      return t;
    },
    /** @internal The same, among these pieces (null: all of them). */
    rayAmong(po, d, max, list) {
      const best = { t: max, any: false };
      for (let n = 0, N = list ? list.length : ids.length; n < N; n++) {
        const k = list ? list[n] : n;
        P.set(po[0] - pos[k * 3], po[1] - pos[k * 3 + 1], po[2] - pos[k * 3 + 2]);
        // (a quick look first: is the line anywhere near it)
        const along = -(P.x * d.x + P.y * -d.z + P.z * d.y);
        if (along < -1 - radK[k] || along > best.t + 1 + radK[k]) continue;
        // (nor is it turned to unless the line passes within its reach)
        if (P.x * P.x + P.y * P.y + P.z * P.z - (along * along) / (d.x * d.x + d.y * d.y + d.z * d.z || 1) > (radK[k] + 0.05) * (radK[k] + 0.05)) continue;
        // (what it is, only now: its size is not fetched for the many the line passes nowhere near)
        const h = s.pieces[ids[k]].size;
        local(k, P, loc); local(k, P.set(d.x, -d.z, d.y), dl);
        let t0 = 0, t1 = best.t, hit = true;
        for (let a = 0; a < 3 && hit; a++) {
          const lo = loc.getComponent(a), dd = dl.getComponent(a), half = h[a] / 2;
          if (Math.abs(dd) < 1e-6) { if (Math.abs(lo) > half) hit = false; continue; }
          let ta = (-half - lo) / dd, tb = (half - lo) / dd;
          if (ta > tb) { const tc = ta; ta = tb; tb = tc; }
          t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
          if (t0 > t1) hit = false;
        }
        // (a line that goes in at a hole and out at it has met nothing)
        if (hit && bored[k] && inBore(k, loc.x + dl.x * t0, loc.y + dl.y * t0, loc.z + dl.z * t0) && inBore(k, loc.x + dl.x * t1, loc.y + dl.y * t1, loc.z + dl.z * t1)) hit = false;
        if (hit) { best.t = t0; best.any = true; }
      }
      return best.any ? best.t : null;
    },
    /** Whether a ball of radius r at p touches any block. */
    touches(p, r) {
      const pp = toPhys(p), some = nearLine(pp[0], pp[1], pp[0], pp[1], GREATER + r + 0.1), hit = api.touchesAmong(pp, r, some ? near : null);
      if (rayCheck && some) { rayCheck.n++; if (api.touchesAmong(pp, r, null) !== hit) rayCheck.wrong++; }
      return hit;
    },
    /** @internal The same, among these pieces (null: all of them). */
    touchesAmong(pp, r, list) {
      for (let n = 0, N = list ? list.length : ids.length; n < N; n++) {
        const k = list ? list[n] : n;
        const qx = pp[0] - pos[k * 3], qy = pp[1] - pos[k * 3 + 1], qz = pp[2] - pos[k * 3 + 2], far = radK[k] + r;
        if (qx * qx + qy * qy + qz * qz > far * far) continue;
        const h = s.pieces[ids[k]].size;
        local(k, P.set(qx, qy, qz), loc);
        const dx = Math.max(Math.abs(loc.x) - h[0] / 2, 0), dy = Math.max(Math.abs(loc.y) - h[1] / 2, 0), dz = Math.max(Math.abs(loc.z) - h[2] / 2, 0);
        if (dx * dx + dy * dy + dz * dz < r * r) return true;
      }
      return false;
    },
    /** Something bursts at p: the blocks nearest are torn from their welds, and all within `radius` are thrown from it.
     * (Thrown hard: a block low in a wall is pinned by the weight on it, and at under 10 m/s it stops within a hand's breadth.) */
    blast(p, radius, power, { spare = false } = {}) {
      wake();
      const c = toPhys(p);
      rouse(c[0], c[1], c[2], radius + 3);
      let reached = 0;
      // (trees: those near are destroyed, their trunks thrown as logs; those further off are thrown down, away from it)
      for (const g of groves) {
        if (g.state === 'logs' || g.state === 'held') continue;
        const cg = middle(g), dx = cg[0] - c[0], dy = cg[1] - c[1], d = Math.hypot(dx, dy, (cg[2] - c[2]) * 0.5), f = 1 - d / (radius * 1.3);
        if (f > 0.5) toLogs(g, (at) => { const ex = at[0] - c[0], ey = at[1] - c[1], l = Math.hypot(ex, ey) || 1, sp = (7 + 12 * f) * (0.6 + 0.8 * Math.random()); return [(ex / l) * sp, (ey / l) * sp, 3 + 7 * Math.random()]; });
        else if (f > 0.06) fall(g, dx, dy);
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k])) continue;
        // (the golem's own blow does not break its own fist)
        if (spare && gLive && gOn[k]) continue;
        const d = nearOf(k, c[0], c[1], c[2] - 0.3), dx = nearV[0], dy = nearV[1], dz = nearV[2];
        if (d > radius) continue;
        const f = 1 - d / radius, mass = s.mass[ids[k]], v = (power * 12 * Math.pow(f, 1.5)) / Math.max(d, 0.3);
        if (f > 0.42) { s.release(ids[k]); golemDrop(k, null); }
        body.applyImpulse([dx * v * mass, dy * v * mass, dz * v * mass]);
        body.applyAngularImpulse([(Math.random() - 0.5) * mass * f, (Math.random() - 0.5) * mass * f, (Math.random() - 0.5) * mass * f]);
        reached++;
      }
      return reached;
    },
    /**
     * A cone of force goes out from p along d (half its angle `half`, so far): what is built in it is torn from its welds
     * near and thrown out along it, harder the nearer; the trees in it go over, away. Says how many it reached.
     */
    cone(p, d, half, range, power) {
      wake();
      const c = toPhys(p), D = toPhys(d), cosH = Math.cos(half);
      rouse(c[0] + D[0] * range * 0.5, c[1] + D[1] * range * 0.5, c[2] + D[2] * range * 0.5, range * 0.6 + 3);
      let reached = 0;
      for (const g of groves) {
        if (g.state === 'logs' || g.state === 'held') continue;
        const cg = middle(g), dx = cg[0] - c[0], dy = cg[1] - c[1], dz = cg[2] - c[2], l = Math.hypot(dx, dy, dz);
        if (l > range + 2 || (dx * D[0] + dy * D[1] + dz * D[2]) / Math.max(l, 1e-4) < Math.cos(half + 0.15)) continue;
        if (l < range * 0.45) toLogs(g, () => { const sp = 14 + 10 * Math.random(); return [D[0] * sp + (Math.random() - 0.5) * 4, D[1] * sp + (Math.random() - 0.5) * 4, Math.max(3, D[2] * sp + 3)]; });
        else fall(g, D[0], D[1]);
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k])) continue;
        let dx = pos[k * 3] - c[0], dy = pos[k * 3 + 1] - c[1], dz = pos[k * 3 + 2] - c[2], l = Math.hypot(dx, dy, dz);
        if (radK[k] >= GREAT) {
          // (a great piece: what of it is nearest the cone's own line, level with its middle along it)
          const t = Math.max(0, Math.min(range, dx * D[0] + dy * D[1] + dz * D[2])), ax = c[0] + D[0] * t, ay = c[1] + D[1] * t, az = c[2] + D[2] * t;
          nearOf(k, ax, ay, az); dx = ax + nearV[0] - c[0]; dy = ay + nearV[1] - c[1]; dz = az + nearV[2] - c[2]; l = Math.hypot(dx, dy, dz);
        }
        if (l > range || l < 1e-3 || (dx * D[0] + dy * D[1] + dz * D[2]) / l < cosH) continue;
        const f = 1 - l / range, mass = s.mass[ids[k]], v = power * (6 + 18 * f);
        if (f > 0.35) { s.release(ids[k]); golemDrop(k, null); }
        body.applyImpulse([(D[0] * 0.75 + (dx / l) * 0.25) * v * mass, (D[1] * 0.75 + (dy / l) * 0.25) * v * mass, ((D[2] * 0.75 + (dz / l) * 0.25) * v + 2 * f) * mass]);
        body.applyAngularImpulse([(Math.random() - 0.5) * mass * f, (Math.random() - 0.5) * mass * f, (Math.random() - 0.5) * mass * f]);
        reached++;
      }
      return reached;
    },
    /** Something draws them to it. Those within `reach` of c are taken, the nearest first: torn from their welds, lifted
     * out of the physics, and carried round it by hand, in the plane whose normal is n, between 1.5 and 4 of its radii
     * out, faster the nearer in. `shut` (0 to 1): it is closing, and they are drawn in and whipped round.
     * (Steering them with a push every step ran away: the solver takes a steady push for a gravity and adds to it.) */
    orbit(c, n, reach, radius, shut, dt) {
      wake();
      const pc = toPhys(c), N = [n.x, -n.z, n.y];
      // two ways across the plane
      let A = Math.abs(N[2]) < 0.9 ? [-N[1], N[0], 0] : [1, 0, 0]; const al = Math.hypot(...A); A = A.map((v) => v / al);
      const B = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]];
      // a tree is pulled out of the ground whole, goes round whole, and is stripped bare as it goes
      for (const g of groves) {
        let o = g.move;
        if (g.state !== 'held') {
          if (g.state === 'logs' || (g.state === 'fall' && !o.hit)) continue;
          const cg = middle(g), d = Math.hypot(cg[0] - pc[0], cg[1] - pc[1], cg[2] - pc[2]);
          if (d > reach || Math.random() > (shut > 0 ? 1 : dt * 1.6 * (1 - d / reach) ** 2)) continue;
          o = Object.assign(seize(g, 'orbit'), { rho: 2.2 + 1.6 * Math.random(), ang: Math.random() * 6.283, h: (Math.random() - 0.5) * 0.4, T: 2.4 + Math.random() });
        }
        if (o.kind !== 'orbit') continue;
        o.t += dt; o.ang += (dt * 3.2 * (1 + 7 * shut)) / o.rho ** 1.5;
        const r = radius * o.rho * (1 - 0.7 * shut), co = Math.cos(o.ang), si = Math.sin(o.ang), e = Math.min(1, o.t / o.T), ease = e * e * (3 - 2 * e);
        carry(g, [0, 1, 2].map((a) => o.c0[a] + (pc[a] + (A[a] * co + B[a] * si) * r + N[a] * o.h * radius - o.c0[a]) * ease), dt);
        g.stripTo = Math.min(1, g.stripTo + dt * 0.32);
      }
      const had = holding();
      if (had === 0 && (!holeAt || Math.hypot(holeAt[0] - pc[0], holeAt[1] - pc[1], holeAt[2] - pc[2]) > 1)) {
        const all = [];
        for (let k = 0; k < ids.length; k++) if (s.bodies[ids[k]] && !(partOfK[k] && !logK[k])) all.push(Math.hypot(pos[k * 3] - pc[0], pos[k * 3 + 1] - pc[1], pos[k * 3 + 2] - pc[2]));
        all.sort((a, b) => a - b);
        holeAt = [...pc]; holeFar = all.length > HOLD ? all[HOLD - 1] + 0.5 : Infinity;
      }
      reach = Math.min(reach, holeFar);
      let room = HOLD - had, reachNow = reach;
      if (shut > 0 && room > 0) {
        const ds = [];
        for (let k = 0; k < ids.length; k++) if (!cap[k] && s.bodies[ids[k]] && !(partOfK[k] && !logK[k])) { const d = Math.hypot(pos[k * 3] - pc[0], pos[k * 3 + 1] - pc[1], pos[k * 3 + 2] - pc[2]); if (d <= reach) ds.push(d); }
        if (ds.length > room) { ds.sort((a, b) => a - b); reachNow = ds[room - 1]; }
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k])) continue;
        let own = cap[k];
        // (what another spell holds, the Gather's ball or the whirlwind, is its own)
        if (own && (own.moon || own.tw)) continue;
        if (!own) {
          if (room <= 0) continue;
          const d = nearOf(k, pc[0], pc[1], pc[2]);
          if (d > reachNow || Math.random() > (shut > 0 ? 1 : dt * 3.2 * (1 - d / reach) ** 2)) continue;
          room--;
          letGo(comps[compOf[k]]);
          s.release(ids[k]);
          stirBeds(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], 2.5);
          const ax = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], l = Math.hypot(...ax) || 1;
          own = cap[k] = { t: 0, from: [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], q0: [rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]], p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0],
            rho: 1.5 + 2.5 * Math.random() ** 1.4, ang: Math.random() * 6.283, h: (Math.random() - 0.5) * 0.5, ax: ax.map((v) => v / l), spin: 1 + 3 * Math.random(), T: 1.3 + 0.9 * Math.random() };
          // (parked where it meets nothing)
          body.setFixed(true); body.set({ position: [400 + k * 3, 400, -200], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
        }
        own.t += dt; own.ang += (dt * 3.2 * (1 + 7 * shut)) / own.rho ** 1.5;
        const r = radius * own.rho * (1 - 0.7 * shut), co = Math.cos(own.ang), si = Math.sin(own.ang), e = Math.min(1, own.t / own.T), ease = e * e * (3 - 2 * e);
        for (let a = 0; a < 3; a++) {
          const there = pc[a] + (A[a] * co + B[a] * si) * r + N[a] * own.h * radius, was = own.p[a];
          own.p[a] = own.from[a] + (there - own.from[a]) * ease;
          if (dt > 0 && own.t > dt * 1.5) own.v[a] = (own.p[a] - was) / dt;
        }
        const half = own.spin * own.t * 0.5, sh = Math.sin(half);
        own.q = qmul([own.ax[0] * sh, own.ax[1] * sh, own.ax[2] * sh, Math.cos(half)], own.q0);
      }
    },
    /** A whirlwind (tw: where its foot is, how tall, how wide below and above, how it leans, how far it reaches). What
     * stands near its foot is taken, the nearest first, carried up and round it by hand, and thrown out when it has
     * climbed some way; what it throws lands, and may be taken again. `tw.on` false: all it carries is let go. */
    twist(tw, dt) {
      wake();
      let twRoom = HOLD - holding();
      const bx = tw.x - ox, by = -(tw.z - oz), bz = tw.y - oy;
      // a tree is torn up whole, carried up and round and stripped, and at the last thrown: and what is thrown is logs
      for (const g of groves) {
        let o = g.move;
        if (g.state !== 'held') {
          if (!tw.on || g.state === 'logs' || (g.state === 'fall' && !o.hit)) continue;
          const d = Math.hypot(g.O[0] - bx, g.O[1] - by), far = tw.reach + 1.5;
          if (d > far || Math.random() > dt * 1.5 * (1 - d / far)) continue;
          o = seize(g, 'twist');
          Object.assign(o, { hh: Math.max(1, o.c0[2] - bz), rise: 2.2 + 2 * Math.random(), top: tw.H * (0.42 + 0.3 * Math.random()), rho: 1.0 + 0.4 * Math.random(), ang: Math.atan2(o.c0[1] - by, o.c0[0] - bx), T: 1.4 });
        }
        if (o.kind !== 'twist') continue;
        let out = [0, 0];
        if (tw.on) {
          o.t += dt; o.hh += o.rise * dt;
          const h = Math.min(1, o.hh / tw.H), bend = h ** 1.6, sw = 1.4 * h * (1 - 0.3 * h), R = (tw.r0 + (tw.r1 - tw.r0) * h ** 1.8) * o.rho + 1.5;
          o.ang -= (dt * 9) / (1 + R * 0.5);
          out = [Math.cos(o.ang), Math.sin(o.ang)];
          const there = [bx + tw.lx * bend + Math.sin(h * 5 + tw.now * 0.9) * sw + out[0] * R, by - (tw.lz * bend + Math.cos(h * 4.2 + tw.now * 0.7) * sw) + out[1] * R, bz + o.hh], e = Math.min(1, o.t / o.T), ease = e * e * (3 - 2 * e);
          carry(g, [0, 1, 2].map((a) => o.c0[a] + (there[a] - o.c0[a]) * ease), dt);
          g.stripTo = Math.min(1, g.stripTo + dt * 0.28);
        }
        if (!tw.on || o.hh > o.top) { const v = [...o.v]; toLogs(g, () => [v[0] * 0.6 + out[0] * 6 + (Math.random() - 0.5) * 4, v[1] * 0.6 + out[1] * 6 + (Math.random() - 0.5) * 4, Math.min(v[2], 3) + 2 * Math.random()]); }
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k])) continue;
        let own = cap[k];
        if (own && own.moon) continue;
        if (!own) {
          if (!tw.on) continue;
          const up = pos[k * 3 + 2] - bz - (radK[k] >= GREAT ? s.pieces[ids[k]].size[2] / 2 : 0), d = radK[k] >= GREAT ? (nearOf(k, bx, by, pos[k * 3 + 2]), Math.hypot(nearV[0], nearV[1])) : Math.hypot(pos[k * 3] - bx, pos[k * 3 + 1] - by);
          if (twRoom <= 0 || d > tw.reach || up > 9 || Math.random() > dt * 4 * (1 - d / tw.reach) ** 1.5) continue;
          twRoom--;
          letGo(comps[compOf[k]]);
          s.release(ids[k]);
          stirBeds(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], 2.5);
          const ax = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], l = Math.hypot(...ax) || 1;
          own = cap[k] = { tw: true, t: 0, from: [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], q0: [rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]], p: [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], q: [0, 0, 0, 1], v: [0, 0, 0],
            hh: Math.max(0.4, up), rise: 2.5 + 3.5 * Math.random(), top: tw.H * (0.3 + 0.5 * Math.random()), rho: 0.9 + 0.6 * Math.random(), ang: Math.atan2(pos[k * 3 + 1] - by, pos[k * 3] - bx), ax: ax.map((v) => v / l), spin: 2 + 4 * Math.random(), T: 0.8 };
          body.setFixed(true); body.set({ position: [400 + k * 3, 400, -200], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
        }
        if (!own.tw) continue;
        let out = [0, 0];
        if (tw.on) {
          own.t += dt; own.hh += own.rise * dt;
          const h = Math.min(1, own.hh / tw.H), bend = h ** 1.6, sw = 1.4 * h * (1 - 0.3 * h), R = (tw.r0 + (tw.r1 - tw.r0) * h ** 1.8) * own.rho + 0.6;
          // (the other way round from the meadow's own measures: these have its z turned about)
          own.ang -= (dt * 13) / (1 + R * 0.5);
          const cx = bx + tw.lx * bend + Math.sin(h * 5 + tw.now * 0.9) * sw, cy = by - (tw.lz * bend + Math.cos(h * 4.2 + tw.now * 0.7) * sw);
          out = [Math.cos(own.ang), Math.sin(own.ang)];
          const there = [cx + out[0] * R, cy + out[1] * R, bz + own.hh], e = Math.min(1, own.t / own.T), ease = e * e * (3 - 2 * e);
          for (let a = 0; a < 3; a++) { const was = own.p[a]; own.p[a] = own.from[a] + (there[a] - own.from[a]) * ease; if (dt > 0) own.v[a] = (own.p[a] - was) / dt; }
          const half = own.spin * own.t * 0.5, sh = Math.sin(half);
          own.q = qmul([own.ax[0] * sh, own.ax[1] * sh, own.ax[2] * sh, Math.cos(half)], own.q0);
        }
        if (!tw.on || own.hh > own.top) {
          // thrown: given back to the physics going as it was going, and outward
          body.setFixed(false);
          body.set({ position: [...own.p], rotation: [...own.q], velocity: [own.v[0] + out[0] * 5, own.v[1] + out[1] * 5, Math.min(own.v[2], 4) + 1], angularVelocity: own.ax.map((v) => v * own.spin) });
          cap[k] = null;
        }
      }
    },
    /** For looking into it: how many blocks are held in an orbit. */
    get held() { return cap.filter(Boolean).length; },
    /** What it held is let go, thrown out from c at about `speed`, mostly level; and what lies loose near c is thrown too. */
    /**
     * The Cleave: everything the sheet crosses comes apart along it. The sheet passes through `eye` (the meadow's
     * measures) with normal `n` (facing up), and only so much of it is the cut: what lies between the directions e1 and
     * e1 turned by theta about n, within `reach`. Every weld it crosses there is cut, what stands above it is set
     * sliding along it (`slide`), what is below is barely moved, and a tree whose trunk it crosses loses all of it above
     * the cut, which slides off and goes over. Says how much it cut.
     */
    cleave({ eye, n, e1, e2, theta, reach, slide, hang = true }) {
      wake();
      const E = toPhys(eye), N = toPhys(n), A = toPhys(e1), B = toPhys(e2), SL = toPhys(slide);
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], d0 = dot(N, E);
      const side = (p) => dot(N, p) - d0;
      const inW = (p) => {
        const v = [p[0] - E[0], p[1] - E[1], p[2] - E[2]];
        if (Math.hypot(v[0], v[1], v[2]) > reach) return false;
        const a = Math.atan2(dot(v, B), dot(v, A));
        return a > -0.035 && a < theta + 0.035;
      };
      const at = (id) => { const k = kOf.get(id); return k !== undefined ? [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]] : s.position(id); };
      // (what the sheet passes through is let go: a building held at rest is let go whole; and each that it crosses is kept, to be moved)
      const crossed = new Set();
      for (let c = 0; c < comps.length; c++) {
        const C = comps[c];
        let lo = Infinity, hi = -Infinity, near = false;
        for (let q = 0; q < 8; q++) { const p = [q & 1 ? C.hi[0] : C.lo[0], q & 2 ? C.hi[1] : C.lo[1], q & 4 ? C.hi[2] : C.lo[2]], sd = side(p); lo = Math.min(lo, sd); hi = Math.max(hi, sd); near ||= inW(p); }
        if (lo < 0 && hi > 0 && (near || inW([(C.lo[0] + C.hi[0]) / 2, (C.lo[1] + C.hi[1]) / 2, (C.lo[2] + C.hi[2]) / 2]))) { letGo(C); crossed.add(c); }
      }
      let welds = 0, pieces = 0, trees = 0;
      s.welds.forEach((w, i) => {
        if (!s.joints[i]) return;
        const ka = kOf.get(w.a), kb = kOf.get(w.b);
        if ((ka !== undefined && partOfK[ka] && !logK[ka]) || (kb !== undefined && partOfK[kb] && !logK[kb])) return;
        const pa = at(w.a), pb = at(w.b), sa = side(pa), sb = side(pb);
        if (sa > 0 === sb > 0 || Math.abs(sa) > 3 || Math.abs(sb) > 3) return;
        if (!inW([(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2])) return;
        if (s.cut(i)) welds++;
      });
      // (how near the cut a piece is torn out of it: half its own thickness across the cut, and a little)
      const seamOf = (k) => { const sz = s.pieces[ids[k]].size; return Math.min(Math.max(sz[0], sz[1], sz[2]) * 0.5, 0.45) + 0.12; };
      // How far a piece reaches toward the cut from its middle (it is a box, turned as it is), and the cut's way in the piece's own frame.
      const cutAttr = mesh.geometry.attributes.aCut, clipAttr = mesh.geometry.attributes.aClip, nowT = air.uniforms.uNow.value, lv = new THREE.Vector3();
      const reachOf = (k) => { const sz = s.pieces[ids[k]].size; local(k, lv.set(N[0], N[1], N[2]), lv); return (Math.abs(lv.x) * sz[0] + Math.abs(lv.y) * sz[1] + Math.abs(lv.z) * sz[2]) * 0.5; };
      // A piece whose own face lies on the cut (the cut ran between two courses): that face glows, and the glow goes with the piece.
      for (let k = 0; k < ids.length; k++) {
        if (partOfK[k] && !logK[k]) continue;
        const p = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], sd = side(p);
        if (Math.abs(sd) > 1.6 || !inW(p) || clipAttr.getX(k) ** 2 + clipAttr.getY(k) ** 2 + clipAttr.getZ(k) ** 2 > 0.5) continue;
        const gap = Math.abs(sd) - reachOf(k);
        if (gap < 0 || gap > 0.07) continue;
        local(k, lv.set(-N[0] * Math.sign(sd), -N[1] * Math.sign(sd), -N[2] * Math.sign(sd)), lv);
        cutAttr.setXYZW(k, lv.x, lv.y, lv.z, nowT);
      }
      /**
       * A piece the cut passes through is shown as two halves with flat faces: itself on the side its middle is on,
       * and its other half drawn with whichever piece on the other side is nearest (`others`), to go where that goes.
       * (Its body is not cut: it is the whole box still, on its own side. What is seen is cut.)
       */
      const cleft = (k, others) => {
        if (halves.length >= HALVES || clipAttr.getX(k) ** 2 + clipAttr.getY(k) ** 2 + clipAttr.getZ(k) ** 2 > 0.5) return false;
        const p = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], sd = side(p), r = reachOf(k);
        if (Math.abs(sd) > r - 0.025) return false;
        const up = sd > 0, n = [lv.x, lv.y, lv.z];
        // (the nearest on the other side: within two and a half metres of its middle, or, of a great piece, a wall four
        // floors high or the slab of a floor, whatever of it comes within the piece's own reach. It was the middle of
        // each that was measured to, and a great piece's is metres from anything: its other half went with nothing,
        // and stayed drawn where it was, in the air, when all the tower had come down from under it.)
        const far = Math.max(2.5, radK[k] + 0.25);
        let host = -1, best = far;
        for (const o of others) {
          const dx = pos[o * 3] - p[0], dy = pos[o * 3 + 1] - p[1], dz = pos[o * 3 + 2] - p[2], most = far + radK[o];
          if (dx * dx + dy * dy + dz * dz > most * most) continue;
          const d = nearOf(o, p[0], p[1], p[2]);
          if (d < best) { best = d; host = o; }
        }
        // (its other half would be the upper one, and there is nothing above to carry it: it is left whole. And so is
        // one whose other half would be left by itself off the ground: only what stands on the ground leaves a stump)
        if (host < 0 && !up) return false;
        if (host < 0) { const sz = s.pieces[ids[k]].size; local(k, lv.set(0, 0, 1), lv); if (p[2] - (Math.abs(lv.x) * sz[0] + Math.abs(lv.y) * sz[1] + Math.abs(lv.z) * sz[2]) * 0.5 > meadow.ground(p[0], -p[1]) + 1.5) return false; }
        const q = [rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]];
        let rp = p, rq = q;
        if (host >= 0) {
          inv.set(-rot[host * 4], -rot[host * 4 + 1], -rot[host * 4 + 2], rot[host * 4 + 3]);
          loc.set(p[0] - pos[host * 3], p[1] - pos[host * 3 + 1], p[2] - pos[host * 3 + 2]).applyQuaternion(inv); rp = [loc.x, loc.y, loc.z];
          Q.set(q[0], q[1], q[2], q[3]).premultiply(inv); rq = [Q.x, Q.y, Q.z, Q.w];
        }
        // (in the piece's own frame the cut is n.x = -sd: it keeps the side its middle is on, its other half the other)
        const o = up ? 1 : -1, g = ids.length + halves.length, look = mesh.geometry.attributes.aLook, tint = mesh.geometry.attributes.aTint;
        clipAttr.setXYZW(k, n[0] * o, n[1] * o, n[2] * o, -sd * o); cutAttr.setXYZW(k, n[0], n[1], n[2], nowT);
        clipAttr.setXYZW(g, -n[0] * o, -n[1] * o, -n[2] * o, sd * o); cutAttr.setXYZW(g, n[0], n[1], n[2], nowT);
        look.setX(g, look.getX(k)); tint.setXYZ(g, tint.getX(k), tint.getY(k), tint.getZ(k));
        look.needsUpdate = tint.needsUpdate = true;
        halves.push({ src: k, host, rp, rq });
        return true;
      };
      // (room for these: the halves that went with a piece that is gone, and are drawn nowhere, are struck off)
      if (halves.length > HALVES - 500) dropHalves((h) => h.host >= 0 && pos[h.host * 3 + 2] < -60, false);
      // The halves. What is above the cut moves as one: it slides along the cut and tips over its far edge, every
      // piece given the velocity of one body turning (so its welds are not wrung); what is below is pressed a little
      // the other way. (Pushed alone it went a few centimetres: the stone's friction takes a metre a second at once.)
      // (which way it is lifted: straight off the cut, never downward; a steep cut parts its halves by less)
      const lz = Math.max(N[2], 0), ll = Math.hypot(N[0], N[1], lz) || 1, liftD = [N[0] / ll, N[1] / ll, lz / ll], liftL = 2.4 * (0.35 + 0.65 * Math.abs(N[2]));
      const steep = Math.abs(N[2]) < 0.5, tipAx = [N[1] * SL[2] - N[2] * SL[1], N[2] * SL[0] - N[0] * SL[2], N[0] * SL[1] - N[1] * SL[0]];
      for (const c of crossed) {
        const C = comps[c], up = [], down = [];
        for (const k of C.ks) {
          if (!s.bodies[ids[k]] || cap[k] || (partOfK[k] && !logK[k])) continue;
          const p = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
          if (!inW(p)) continue;
          (side(p) > 0 ? up : down).push(k);
        }
        // (it turns about the middle of what lies on the cut, pushed off toward the slide)
        let cx = 0, cy = 0, cz = 0, cn = 0;
        for (const k of up) if (side([pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]]) < 1.2) { cx += pos[k * 3]; cy += pos[k * 3 + 1]; cz += pos[k * 3 + 2]; cn++; }
        if (cn) { cx /= cn; cy /= cn; cz /= cn; }
        // (the violence of it: what is above is thrown up off the cut, sliding and turning over as it goes; the
        // stones along the cut itself are torn loose from both halves and burst out of it; what is below jumps)
        // (lifted 2 to 3.5 m: it hangs over where it stood, in the slowed time after the cut, before it comes down)
        const w = 0.22 + 0.2 * Math.random(), sp = 0.45 + 0.4 * Math.random();
        const spinAx = [tipAx[0] + (Math.random() - 0.5) * 0.6, tipAx[1] + (Math.random() - 0.5) * 0.6, tipAx[2] + (Math.random() - 0.5) * 0.6];
        // What is above is not thrown: it is lifted off the cut all at once, every building the cut crossed by the
        // same amount, and held there, still, in the air; then it is let go, tipping, and comes down (`hang`).
        const slab = { ks: [], from: [], q: [], v: [], spin: [spinAx[0] * w, spinAx[1] * w, spinAx[2] * w], t: 0, put: false };
        for (const k of up) {
          const p = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], r = [p[0] - cx, p[1] - cy, p[2] - cz];
          slab.ks.push(k); slab.from.push(p); slab.q.push([rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]]);
          slab.v.push([SL[0] * sp + (spinAx[1] * r[2] - spinAx[2] * r[1]) * w, SL[1] * sp + (spinAx[2] * r[0] - spinAx[0] * r[2]) * w, SL[2] * sp + 0.9 + (spinAx[0] * r[1] - spinAx[1] * r[0]) * w]);
          s.bodies[ids[k]].setFixed(true);
          pieces++;
        }
        if (slab.ks.length) {
          // (a domain's Cleaves, one on another: what each cuts falls at once, not lifted and held a second and let go late)
          if (hang) slab.D = [liftD[0] * liftL, liftD[1] * liftL, liftD[2] * liftL]; else { slab.D = [0, 0, 0]; slab.t = HANG; }
          hung.push(slab);
        }
        // (what is below is left exactly as it stands. And every piece the cut passed through is shown cut, clean:
        // none is torn out of it. A little dust comes off the cut.)
        for (const k of up) if (cleft(k, down)) pieces++;
        for (const k of down) if (cleft(k, up)) { pieces++; if (fx && Math.random() < 0.3) { const look = lookOf(s.pieces[ids[k]])[1], c = new THREE.Color(typeof look === 'string' ? look : '#b3a995'); fx.spawn({ kind: 2, x: pos[k * 3], y: pos[k * 3 + 2], z: -pos[k * 3 + 1], vx: fx.rnd(1.5), vy: 0.6 + 1.2 * Math.random(), vz: fx.rnd(1.5), life: 1.4 + Math.random(), size: [0.4, 1.8], colour: [c.r * 0.9 + 0.1, c.g * 0.9 + 0.1, c.b * 0.9 + 0.1], alpha: 0.26 }); } }
      }
      cutAttr.needsUpdate = clipAttr.needsUpdate = true;
      mesh.count = ids.length + halves.length; halvesNew = true;
      // the trees: one whose trunk it crosses is cut there
      for (const g of groves) {
        if (g.state !== 'stand') continue;
        const trunks = g.tree.parts.map((id) => meadow.parts[id]).filter((p) => p.kind === 'trunk');
        const tip = Ph(trunks[trunks.length - 1].b), tipSide = side(tip) > 0;
        let c = null;
        for (const tr of trunks) {
          const a = Ph(tr.a), b = Ph(tr.b), sa = side(a), sb = side(b);
          if (sa > 0 === sb > 0) continue;
          const u = sa / (sa - sb), x = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
          if (inW(x)) { c = x; break; }
        }
        if (!c) {
          // (through its crown only: its leaves are shorn along the line)
          if (g.tree.clumps.some((cl) => { const p = Ph(cl); return Math.abs(side(p)) < cl[3] && inW(p); })) shed(g, 70, 0, 1, 0, 2.5);
          continue;
        }
        trees++;
        cutTree(g, c, tipSide, side, SL, E);
      }
      return { welds, pieces, trees };
    },
    /**
     * Gather (gather.js): a ball is being made in the sky at c, of radius R, turned by `turn` ([axis x, y, z, angle],
     * the meadow's measures). Whatever stands within `reach` of the ground under it (g) is taken, a share of it each
     * second (`rate`), the nearest sooner: torn from its welds, lifted out of the physics and carried by hand,
     * slowly at first and then faster and faster, up and over to a place of its own on the ball, where it stays and
     * turns with it. `hurry`: what is on its way arrives at once (the ball is about to fall). Says how many it has.
     */
    moon(c, R, turn, g, reach, rate, dt, hurry = false, loose = 1, inner = 0, most = HOLD) {
      wake();
      // (`hurry`: true, what is on its way arrives at once; or how many times faster it comes. `loose`: R is the ball packed tight, and it is drawn so many times looser than that, outward from `inner`)
      const haste = hurry === true ? 6 : hurry || 1;
      const pc = toPhys(c), pg = toPhys(g), Qm = spinOf([turn[0], -turn[2], turn[1]], turn[3]), Qi = conj(Qm);
      if (moonFar === null) {
        const all = [];
        for (let k = 0; k < ids.length; k++) if (s.bodies[ids[k]] && !(partOfK[k] && !logK[k])) all.push(Math.hypot(pos[k * 3] - pg[0], pos[k * 3 + 1] - pg[1], pos[k * 3 + 2] - pg[2]));
        all.sort((a, b) => a - b);
        moonFar = all.length > HOLD ? all[HOLD - 1] + 0.5 : Infinity;
      }
      reach = Math.min(reach, moonFar);
      // where one that was taken is now: on its way, or in its place
      const fly = (o, at0) => {
        if (!o.docked) { o.e = Math.min(1, o.e + (dt / o.T) * haste); if (o.e >= 1) { o.docked = true; o.rad = Math.max(0.5, R - o.sink); } }
        const ur = rotate(Qm, o.u), rad = inner + ((o.docked ? o.rad : Math.max(0.5, R - o.sink)) - inner) * loose;
        const C = [pc[0] + ur[0] * rad, pc[1] + ur[1] * rad, pc[2] + ur[2] * rad];
        if (o.docked) return C;
        // (it falls to the ball as a thing falls: slowly, then faster and faster, and at the last it is whipped in)
        const k = o.e ** 4.2, a = (1 - k) ** 2, b = 2 * k * (1 - k), cc = k * k, lift = Math.max(3, (pc[2] - at0[2]) * 0.42);
        return [a * at0[0] + b * (at0[0] + o.side[0] * lift) + cc * C[0], a * at0[1] + b * (at0[1] + o.side[1] * lift) + cc * C[1], a * at0[2] + b * (at0[2] + lift) + cc * C[2]];
      };
      // (its place: mostly on the side it comes from, which is underneath; the ball's turning brings the rest round)
      const place = (at) => { const v = [at[0] - pc[0] + (Math.random() - 0.5) * 60, at[1] - pc[1] + (Math.random() - 0.5) * 60, at[2] - pc[2] + (Math.random() - 0.35) * 60], l = Math.hypot(...v) || 1; return rotate(Qi, v.map((x) => x / l)); };
      // a tree is pulled out of the ground whole and goes up whole, losing its leaves as it goes, and stands out of the ball
      for (const gr of groves) {
        let o = gr.move;
        if (gr.state !== 'held') {
          if (rate <= 0 || gr.state === 'logs' || (gr.state === 'fall' && !o.hit)) continue;
          const cg = middle(gr), d = Math.hypot(cg[0] - pg[0], cg[1] - pg[1], cg[2] - pg[2]);
          if (d > reach || Math.random() > dt * rate * 0.45 * (1 - d / reach) ** 2) continue;
          o = Object.assign(seize(gr, 'moon'), { e: 0, T: 3.4 + 1.6 * Math.random(), u: place(cg), sink: -gr.H * 0.22, side: [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5], docked: false, rad: 0 });
        }
        if (o.kind !== 'moon') continue;
        if (!o.docked) o.t += dt;
        carry(gr, fly(o, o.c0), dt);
        gr.stripTo = Math.min(0.85, gr.stripTo + dt * 0.22);
        // (as it comes near the ball it is broken up: its boughs go in leaves and splinters, its trunk in lengths, and those are snatched in at once, as the stones are)
        if (o.e > 0.8 || o.docked) {
          const ks = gr.parts.filter((p) => p.k >= 0).map((p) => p.k);
          toLogs(gr, (at) => { const h = [pc[0] - at[0], pc[1] - at[1], pc[2] - at[2]], l = Math.hypot(...h) || 1; return h.map((v) => (v / l) * 8); });
          for (const k of ks) moonWant.add(k);
        }
      }
      // (`most`: no more than so many are carried at once)
      let room = Math.min(HOLD, most) - holding(), have = 0;
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k])) continue;
        let own = cap[k];
        if (!own) {
          // (what a tree was broken into is taken whatever else is true)
          const want = moonWant.has(k);
          if (!want && (room <= 0 || rate <= 0)) continue;
          const d = nearOf(k, pg[0], pg[1], pg[2]);
          if (!want && (d > reach || Math.random() > dt * rate * (1 - d / reach) ** 2)) continue;
          if (want) moonWant.delete(k);
          room--;
          letGo(comps[compOf[k]]);
          s.release(ids[k]);
          stirBeds(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], 2.5);
          const ax = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5], l = Math.hypot(...ax) || 1, at = [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]], sz = s.pieces[ids[k]].size;
          own = cap[k] = { moon: true, t: 0, e: 0, T: want ? 0.5 + 0.4 * Math.random() : 1.5 + 1.3 * Math.random(), from: at, q0: [rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]], p: [...at], q: [rot[k * 4], rot[k * 4 + 1], rot[k * 4 + 2], rot[k * 4 + 3]], v: [0, 0, 0],
            u: place(at), sink: 0.1 + 0.45 * Math.random() * Math.max(sz[0], sz[1], sz[2]), side: [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5], ax: ax.map((v) => v / l), spin: 1.2 + 3 * Math.random(), docked: false, rad: 0, ql: null };
          // (parked where it meets nothing)
          body.setFixed(true); body.set({ position: [400 + k * 3, 400, -200], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
        }
        if (!own.moon) continue;
        have++;
        const was = own.p, at = fly(own, own.from);
        if (dt > 0) own.v = [(at[0] - was[0]) / dt, (at[1] - was[1]) / dt, (at[2] - was[2]) / dt];
        own.p = at;
        if (own.docked) { own.ql ??= qmul(Qi, own.q); own.q = qmul(Qm, own.ql); }
        else { own.t += dt; own.q = qmul(spinOf(own.ax, own.spin * own.t * Math.min(1, own.e * 4)), own.q0); }
      }
      return have;
    },
    /** The ball has struck the ground at c (or is let go, `speed` nothing): what it was made of is given back to the physics, going out from c, and its trees come out of it as logs. `keep`: how much of it is given back (1: all). */
    moonBurst(c, speed, keep = 1) {
      wake(); moonFar = null;
      const pc = toPhys(c);
      if (speed > 0) rouse(pc[0], pc[1], null, 30);
      const velOf = (at) => { let h = [at[0] - pc[0], at[1] - pc[1], at[2] - pc[2]]; const l = Math.hypot(...h) || 1, sp = speed * (0.35 + 0.9 * Math.random()); h = h.map((v) => v / l); return [h[0] * sp, h[1] * sp, Math.abs(h[2]) * sp * 0.6 + sp * 0.35]; };
      for (const gr of groves) if (gr.state === 'held' && gr.move.kind === 'moon') toLogs(gr, velOf);
      // (a thousand stones packed into a ball and half of it under the ground: given back so, the physics took 200 ms
      // over a frame pushing them apart. Each is put above the ground it is over, and a little further out, first)
      for (let k = 0; k < ids.length; k++) {
        const own = cap[k];
        if (!own?.moon) continue;
        // (`keep`: only so many of them in each hundred are given back: the rest stay where they were put aside, out of the world)
        if (speed > 0 && keep < 1 && Math.random() > keep) { cap[k] = null; continue; }
        if (speed > 0) { const hx = own.p[0] - pc[0], hy = own.p[1] - pc[1], f = 1.25 + 0.5 * Math.random(); own.p = [pc[0] + hx * f, pc[1] + hy * f, own.p[2]]; own.p[2] = Math.max(own.p[2], meadow.ground(own.p[0], -own.p[1]) + 0.5 + 3 * Math.random()); }
        outgoing.push({ k, d: Math.hypot(own.p[0] - pc[0], own.p[1] - pc[1], own.p[2] - pc[2]), vel: velOf(own.p) });
      }
      outgoing.sort((a, b) => a.d - b.d);
    },
    fling(c, speed) {
      wake();
      const pc = toPhys(c);
      rouse(pc[0], pc[1], pc[2], 17);
      // (the trees it held come out of it as logs; those that stood near are thrown down)
      for (const g of groves) {
        if (g.state === 'held' && g.move.kind === 'orbit') toLogs(g, (at) => { let hx = at[0] - pc[0], hy = at[1] - pc[1]; if (Math.hypot(hx, hy) < 0.3) { const a = Math.random() * 6.283; hx = Math.cos(a); hy = Math.sin(a); } const hr = Math.hypot(hx, hy), sp = speed * (0.5 + 0.7 * Math.random()); return [(hx / hr) * sp, (hy / hr) * sp, sp * (0.1 + 0.3 * Math.random())]; });
        else if (g.state === 'stand') { const cg = middle(g), dx = cg[0] - pc[0], dy = cg[1] - pc[1]; if (Math.hypot(dx, dy) < 26) fall(g, dx, dy); }
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]], own = cap[k];
        if (!body || (partOfK[k] && !logK[k])) continue;
        const from = own ? own.p : [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
        let hx = from[0] - pc[0], hy = from[1] - pc[1];
        const d = Math.hypot(hx, hy, from[2] - pc[2]);
        if (!own && d > 16) continue;
        if (Math.hypot(hx, hy) < 0.3) { const a = Math.random() * 6.283; hx = Math.cos(a); hy = Math.sin(a); }
        const hr = Math.hypot(hx, hy), sp = speed * (0.6 + 0.8 * Math.random());
        if (own) outgoing.push({ k, d, vel: [own.v[0] * 0.25 + (hx / hr) * sp, own.v[1] * 0.25 + (hy / hr) * sp, sp * (0.1 + 0.3 * Math.random())] });
        else body.applyImpulse([(hx / hr) * sp * s.mass[ids[k]], (hy / hr) * sp * s.mass[ids[k]], sp * 0.3 * s.mass[ids[k]]]);
      }
      // (the outermost go first)
      outgoing.sort((a, b) => a.d - b.d);
    },
    /** A gust of so much power (0 to 1) passes (x, z), going along (dx, dz), so wide: with enough in it, what trees stand in its way are thrown down (a pine sooner than a broad tree). */
    gust(x, z, dx, dz, wide, power) {
      wake();
      rouse(x, -z, null, wide + 3);
      for (const g of groves) if (g.state === 'stand' && power >= (g.tree.kind === 'pine' ? 0.5 : 0.8) && Math.hypot(g.x0 - x, g.z0 - z) < wide * 0.7 + 1) fall(g, dx, -dz);
    },
    /**
     * What is within r of p is not there any more (Hollow Purple): every block it reaches is torn from its welds and
     * taken out of the world, far under it, held fast; a tree it reaches is broken into logs, which go the same way
     * as it comes on. What stood on them is let go, and falls. Says how many blocks went. (Put back with the rest:
     * `reset` puts every piece where it was built, and the spell of time where it was.)
     */
    erase(p, r, how = null) {
      // (`how`, Hollow Purple's: what the ball does not hold whole is not taken whole. It is bored: a round hole the
      // ball's own width along `how.dir`, the way it goes; or, with no way, where it stands, the ball's own shape.)
      const c = toPhys(p), way = how?.dir ? dl.set(how.dir.x, -how.dir.z, how.dir.y).normalize().clone() : null;
      let n = 0;
      for (const g of groves) {
        if (g.state === 'logs' || g.state === 'held') continue;
        const cg = middle(g);
        if (Math.hypot(cg[0] - c[0], cg[1] - c[1], cg[2] - c[2]) < r + g.H * 0.5) toLogs(g, () => [0, 0, 0]);
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k]) || cap[k]) continue;
        const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
        if (z < -60) continue;
        const sz = s.pieces[ids[k]].size;
        const off = Math.hypot(x - c[0], y - c[1], z - c[2]), big = Math.max(sz[0], sz[1], sz[2]);
        if (how) {
          if (off > r + radK[k]) continue;
          // (how near the ball's middle the piece itself comes, in its own frame)
          local(k, P.set(c[0] - x, c[1] - y, c[2] - z), loc);
          const ex = Math.max(Math.abs(loc.x) - sz[0] / 2, 0), ey = Math.max(Math.abs(loc.y) - sz[1] / 2, 0), ez = Math.max(Math.abs(loc.z) - sz[2] / 2, 0);
          if (ex * ex + ey * ey + ez * ez >= r * r) continue;
          // (a small piece with its middle in the ball is gone; any other has a hole in it)
          if (!(big < 1.6 * r && off < r) && !(gLive && gOn[k])) { const at = loc.clone(); boreInto(k, at, way ? local(k, P.copy(way), dl).clone() : null, r); continue; }
        } else if (radK[k] >= GREAT && !(gLive && gOn[k])) {
          // (a great piece, struck by something small: it is not gone whole. A bite is out of it, the thing's own shape.)
          if (off > r + radK[k]) continue;
          local(k, P.set(c[0] - x, c[1] - y, c[2] - z), loc);
          const ex = Math.max(Math.abs(loc.x) - sz[0] / 2, 0), ey = Math.max(Math.abs(loc.y) - sz[1] / 2, 0), ez = Math.max(Math.abs(loc.z) - sz[2] / 2, 0);
          if (ex * ex + ey * ey + ez * ez < r * r) boreInto(k, loc.clone(), null, r * 1.15);
          continue;
        } else if (off > r + big * 0.35) continue;
        s.release(ids[k]); gOn[k] = 0;
        body.set({ position: [x, y, -200], velocity: [0, 0, 0], angularVelocity: [0, 0, 0] });
        body.setFixed(true);
        if (fx && n < 60) fx.spawn({ kind: 3, x: ox + x, y: z, z: oz - y, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2, life: 0.5 + 0.4 * Math.random(), size: [0.18, 0.05], colour: [0.85, 0.6, 1] });
        n++;
      }
      if (n) { wake(); rouse(c[0], c[1], c[2], r + 4); }
      return n;
    },
    /**
     * A cut through the air from a to b (the meadow's measures), `wide` to either side of it (a domain's: domain.js).
     * Every block it passes through is torn from its welds and the two sides of the cut are pushed apart across it, so
     * fast (m/s); a tree standing in its way goes over, away from it. Says how many blocks it touched.
     */
    /**
     * A net of cuts passes (grid.js): everything whose middle is within the square centred at c (the meadow's
     * measures), across r and up u, `half` either way, and no more than `deep` before or behind it along d, is cut
     * loose and parted (thrown a little across the nearest of its lines), and a tree standing in it goes over, away.
     * `cell`: how far apart its lines are. Says how many blocks it cut.
     */
    /**
     * A net of cuts passes (grid.js), cutting exactly along its lines: every weld within the square centred at c
     * (across r and up u, `half` either way, no more than `deep` along d) whose two pieces lie on either side of one
     * of its lines (they are `cell` apart) is cut, and what was joined across that line is parted along it; what lies
     * between two lines stays as it was. A tree standing in it goes over. Says how many welds it cut.
     */
    lattice(c, d, r, u, half, deep, cell, speed) {
      const C = toPhys(c), D = toPhys(d), Rr = toPhys(r), Uu = toPhys(u);
      const frame = (x, y, z) => [x * Rr[0] + y * Rr[1] + z * Rr[2], x * Uu[0] + y * Uu[1] + z * Uu[2], x * D[0] + y * D[1] + z * D[2]];
      for (const g of groves) {
        if (g.state !== 'stand') continue;
        const vx = g.x0 - c.x, vz = g.z0 - c.z;
        if (Math.abs(vx * d.x + vz * d.z) > deep + 0.4 || Math.abs(vx * r.x + vz * r.z) > half) continue;
        if (c.y - half > g.pivot[2] + g.H * 0.8 || c.y + half < g.pivot[2]) continue;
        fall(g, D[0], D[1]);
      }
      let n = 0;
      const touched = new Set();
      s.welds.forEach((w, i) => {
        if (!s.joints[i]) return;
        const ka = kOf.get(w.a), kb = kOf.get(w.b);
        if (ka === undefined || kb === undefined || (partOfK[ka] && !logK[ka]) || (partOfK[kb] && !logK[kb])) return;
        const a = frame(pos[ka * 3] - C[0], pos[ka * 3 + 1] - C[1], pos[ka * 3 + 2] - C[2]), b = frame(pos[kb * 3] - C[0], pos[kb * 3 + 1] - C[1], pos[kb * 3 + 2] - C[2]);
        const mr = (a[0] + b[0]) / 2, mu = (a[1] + b[1]) / 2, md = (a[2] + b[2]) / 2;
        if (Math.abs(md) > deep || Math.abs(mr) > half || Math.abs(mu) > half) return;
        // (across a line: the two lie in different columns of the net, or different rows)
        const col = (v) => Math.floor((v + half) / cell);
        const acrossR = col(a[0]) !== col(b[0]), acrossU = col(a[1]) !== col(b[1]);
        if (!acrossR && !acrossU) return;
        if (s.cut(i)) {
          n++;
          golemDrop(ka, null); golemDrop(kb, null);
          // (parted along the line it crossed: each pushed to its own side of it)
          for (const [k, p] of [[ka, a], [kb, b]]) {
            const body = s.bodies[ids[k]]; if (!body) continue;
            const ax = acrossR ? Rr : Uu, sgn = Math.sign((acrossR ? p[0] - mr : p[1] - mu) || 1), m = s.mass[ids[k]], v = speed * (0.4 + 0.4 * Math.random());
            body.applyImpulse([(ax[0] * sgn + D[0] * 0.3) * v * m, (ax[1] * sgn + D[1] * 0.3) * v * m, (ax[2] * sgn + D[2] * 0.3) * v * m]);
            touched.add(k);
          }
        }
      });
      if (n) { wake(); rouse(C[0], C[1], C[2], half + 3); }
      return n;
    },
    sweep(c, d, r, u, half, deep, cell, speed) {
      const C = toPhys(c), D = toPhys(d), Rr = toPhys(r), Uu = toPhys(u);
      let n = 0;
      for (const g of groves) {
        if (g.state !== 'stand') continue;
        const vx = g.x0 - c.x, vz = g.z0 - c.z;
        if (Math.abs(vx * d.x + vz * d.z) > deep + 0.4 || Math.abs(vx * r.x + vz * r.z) > half) continue;
        if (c.y - half > g.pivot[2] + g.H * 0.8 || c.y + half < g.pivot[2]) continue;
        fall(g, D[0], D[1]);
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k]) || cap[k]) continue;
        if (pos[k * 3 + 2] < -60) continue;
        nearOf(k, C[0], C[1], C[2]);
        const x = nearV[0], y = nearV[1], z = nearV[2];
        const a = x * D[0] + y * D[1] + z * D[2];
        if (Math.abs(a) > deep) continue;
        const pr = x * Rr[0] + y * Rr[1] + z * Rr[2], pu = x * Uu[0] + y * Uu[1] + z * Uu[2];
        if (Math.abs(pr) > half || Math.abs(pu) > half) continue;
        s.release(ids[k]); golemDrop(k, null);
        // (thrown a little across the nearest line of the net, and on the way it was going)
        const fr = pr / cell - Math.round(pr / cell), fu = pu / cell - Math.round(pu / cell), across = Math.abs(fr) < Math.abs(fu) ? Rr.map((v) => v * Math.sign(fr || 1)) : Uu.map((v) => v * Math.sign(fu || 1));
        const m = s.mass[ids[k]], v = speed * (0.5 + Math.random());
        body.applyImpulse([(across[0] * v + D[0] * v * 0.6) * m, (across[1] * v + D[1] * v * 0.6) * m, (across[2] * v + D[2] * v * 0.6 + 0.5) * m]);
        n++;
      }
      if (n) { wake(); rouse(C[0], C[1], C[2], half + 3); }
      return n;
    },
    slash(a, b, wide, speed) {
      const A = toPhys(a), Bp = toPhys(b), E = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], L2 = E[0] * E[0] + E[1] * E[1] + E[2] * E[2] || 1e-6;
      // across the cut: square to it and as level as may be
      let N = [-E[1], E[0], 0]; const nl = Math.hypot(...N); N = nl > 1e-4 ? N.map((v) => v / nl) : [1, 0, 0];
      let n = 0;
      for (const g of groves) {
        if (g.state !== 'stand') continue;
        // (its trunk, from its foot up: is the cut near it at a height the trunk is)
        const px = g.x0 - ox, py = -(g.z0 - oz), t = Math.max(0, Math.min(1, ((px - A[0]) * E[0] + (py - A[1]) * E[1]) / Math.max(1e-6, E[0] * E[0] + E[1] * E[1])));
        const qx = A[0] + E[0] * t, qy = A[1] + E[1] * t, qz = A[2] + E[2] * t;
        if (Math.hypot(qx - px, qy - py) > wide + 0.5 || qz < g.pivot[2] - 0.3 || qz > g.pivot[2] + g.H * 0.8) continue;
        const side = (px - qx) * N[0] + (py - qy) * N[1] >= 0 ? 1 : -1;
        fall(g, N[0] * side, N[1] * side);
      }
      // (the pieces near the line, in the order they are numbered, as all of them were gone through: see `nearLine`)
      const some = nearLine(A[0], A[1], Bp[0], Bp[1], wide + GREATER + 0.1), these = some ? near.slice().sort((p, q) => p - q) : null;
      for (let q = 0, Q = these ? these.length : ids.length; q < Q; q++) {
        const k = these ? these[q] : q;
        const body = s.bodies[ids[k]];
        if (!body || (partOfK[k] && !logK[k]) || cap[k]) continue;
        const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
        if (z < -60) continue;
        const t = Math.max(0, Math.min(1, ((x - A[0]) * E[0] + (y - A[1]) * E[1] + (z - A[2]) * E[2]) / L2)), dx = x - A[0] - E[0] * t, dy = y - A[1] - E[1] * t, dz = z - A[2] - E[2] * t;
        const sz = s.pieces[ids[k]].size;
        if (Math.hypot(dx, dy, dz) > wide + Math.max(sz[0], sz[1], sz[2]) * 0.5) continue;
        s.release(ids[k]); golemDrop(k, null);
        const side = dx * N[0] + dy * N[1] >= 0 ? 1 : -1, m = s.mass[ids[k]], v = speed * (0.6 + 0.8 * Math.random());
        body.applyImpulse([N[0] * side * v * m, N[1] * side * v * m, (0.3 + Math.random()) * v * 0.4 * m]);
        body.applyAngularImpulse([(Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2]);
        n++;
      }
      wake();
      rouse((A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2, (A[2] + Bp[2]) / 2, Math.sqrt(L2) / 2 + 3);
      return n;
    },
    /** Where some block within r of c is (the meadow's measures), or null: one picked at random. */
    someNear(c, r) {
      const pc = toPhys(c);
      for (let tries = 0; tries < 40; tries++) {
        const k = Math.floor(Math.random() * ids.length);
        if (partOfK[k] && !logK[k]) continue;
        const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
        if (z > -60 && Math.hypot(x - pc[0], y - pc[1]) < r) return { x: ox + x, y: z, z: oz - y };
      }
      return null;
    },
    /**
     * Gather's landing: a wall of air goes out from p over the ground and breaks what it meets. Where its front has
     * just passed (between `from` and `to` metres of p): trees are torn up and thrown as logs, or further off thrown
     * down; what is built is torn from its welds (all of it near; further off only what stands high, so that a far
     * tower loses its top and keeps its foot) and thrown outward with what lies loose, so fast (m/s) at p and less
     * further off; nothing past `far`.
     */
    wave(p, from, to, far, speed, hold = 0.32) {
      const cx = p.x - ox, cy = -(p.z - oz);
      let n = 0;
      for (const g of groves) {
        if (g.state === 'logs' || g.state === 'held') continue;
        const dx = g.x0 - p.x, dz = g.z0 - p.z, d = Math.hypot(dx, dz);
        if (d < from || d >= to || d > far) continue;
        const f = 1 - d / far;
        if (f > 0.5) toLogs(g, (at) => { const ex = at[0] - cx, ey = at[1] - cy, l = Math.hypot(ex, ey) || 1, sp = speed * f * (0.5 + 0.8 * Math.random()); return [(ex / l) * sp, (ey / l) * sp, 3 + 8 * Math.random()]; });
        else if (g.state === 'stand') fall(g, dx / (d || 1), -dz / (d || 1));
        n++;
      }
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || cap[k] || (partOfK[k] && !logK[k])) continue;
        const dx = pos[k * 3] - cx, dy = pos[k * 3 + 1] - cy, d = Math.hypot(dx, dy);
        if (d < from || d >= to || d > far) continue;
        const f = 1 - d / far, welded = s.weldsOf[ids[k]].some((i) => s.joints[i]);
        // (`hold`: how near, as a share of `far` taken from one, everything is torn down whatever its height)
        if (welded && f < hold && pos[k * 3 + 2] - meadow.ground(pos[k * 3], -pos[k * 3 + 1]) < 1 + 16 * (hold - f)) continue;
        letGo(comps[compOf[k]]);
        if (welded) s.release(ids[k]);
        const m = s.mass[ids[k]], v = speed * Math.pow(f, 0.8) * (0.55 + 0.6 * Math.random()) * (s.pieces[ids[k]].mat === 'earth' ? 0.07 : 1), l = d || 1;
        body.applyImpulse([(dx / l) * v * m, (dy / l) * v * m, (0.22 + 0.36 * Math.random()) * v * m]);
        body.applyAngularImpulse([(Math.random() - 0.5) * m * 2 * f, (Math.random() - 0.5) * m * 2 * f, (Math.random() - 0.5) * m * 2 * f]);
        n++;
      }
      if (n) wake();
      return n;
    },
    /** A blast goes off at p: every tree standing within r of it is thrown down, away from it. (Nothing else is touched.) */
    flatten(p, r) {
      let n = 0;
      for (const g of groves) {
        if (g.state !== 'stand') continue;
        const dx = g.x0 - p.x, dz = g.z0 - p.z, d = Math.hypot(dx, dz);
        if (d > r) continue;
        fall(g, dx / (d || 1), -dz / (d || 1)); n++;
      }
      if (n) wake();
      return n;
    },
    /**
     * A blast of air goes out from p over the ground: what lies loose where its front has just passed (between `from`
     * and `to` metres of p) is thrown outward, so fast (m/s) at p and less further off, nothing past `far`. What is
     * held by a weld, or held fast, is left as it is: this breaks nothing.
     */
    puff(p, from, to, speed, far) {
      const cx = p.x - ox, cy = -(p.z - oz);
      let n = 0;
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body || cap[k] || (partOfK[k] && !logK[k]) || !comps[compOf[k]]?.live) continue;
        const dx = pos[k * 3] - cx, dy = pos[k * 3 + 1] - cy, d = Math.hypot(dx, dy);
        if (d < from || d >= to || d > far) continue;
        if (s.weldsOf[ids[k]].some((i) => s.joints[i])) continue;
        // (earth just broken out of the ground is heavy, wet and low: the wind rolls it over, and does not carry it off)
        const f = speed * (1 - d / far) * s.mass[ids[k]] * (s.pieces[ids[k]].mat === 'earth' ? 0.07 : 1), l = d || 1;
        body.applyImpulse([(dx / l) * f, (dy / l) * f, 0.35 * f]);
        n++;
      }
      if (n) wake();
      return n;
    },
    /** Wind over the ground at (x, z), blowing along (dx, dz): what stands in it within `wide` is pushed so hard (m/s²). */
    push(x, z, dx, dz, wide, accel, dt) {
      wake();
      rouse(x, -z, null, wide + 3);
      for (let k = 0; k < ids.length; k++) {
        const body = s.bodies[ids[k]];
        if (!body) continue;
        const wx = ox + pos[k * 3], wz = oz - pos[k * 3 + 1], d = Math.hypot(wx - x, wz - z);
        if (d > wide || (partOfK[k] && !logK[k])) continue;
        const f = (1 - d / wide) * accel * dt * s.mass[ids[k]];
        body.applyImpulse([dx * f, -dz * f, 0.15 * f]);
      }
    },
  };
  trees0 = api.memory.trees();
  return api;
}
