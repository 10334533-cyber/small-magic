// What every painted thing in this world shares: the sun, the sky's light, the air between, the wind, and the maps
// of the ground.
//
// The look is a painter's: the sun is warm and the sky's light is blue, so whatever the sun does not reach goes
// cool, never grey; and the air is thick and blue, so that each thing further off is paler and bluer than the one
// before it, and the land falls into layers.
//
// The ground is known to everything through three pictures of it, laid over the same square:
//   tHeight  how high it is;
//   tKind    what it is: r bare earth (the path), g shore, b how thick flowers grow, a how well grass grows;
//   tState   what has been done to it, which is what magic writes: r burnt, g frozen, b burning now, a overgrown.
// Trees have their own small picture, tTrees, one point a tree: r how much of it has burnt away, g frost, b burning now.
// (Sixty-three trees in the meadow, a row of points; in the Vale every tree of its woods is one too, some nine
// thousand, so its picture is a square of them: TREES across, and as many rows as are needed.)
// And whatever is alight or aglow is a lamp: four of them, which everything painted is also lit by.
// And there is one clock, uNow, which everything that moves is a function of: it can be slowed, stopped or run back.
import * as THREE from 'three';
import { SIGIL } from './sigil.js';
import { CITY, VALE } from './place.js';

// CLEAR_ROUND  whether a place that a boss's domain has made its own may take the world out of it (map-builder, 2026-12-06):
//   true   `air.clearRound` (and `world.clearRound`, its alias) hides, in the illusion only, whatever the world draws and
//          stands on the land (grass and flowers, bushes and trees, stones, every piece of what is built, the lamps'
//          halos), inside a round, as ink takes paper; and the night a domain puts on the air is put on all of it
//          that is still seen (`uDuskMul`, as `uG1` and `uHaze` are). Nothing of it is made or collides differently.
//   false  the world as it was before this: no shader line, no uniform read, the same pictures to the pixel.
export const CLEAR_ROUND = true;
export const SUN = new THREE.Vector3(-0.5, 0.56, -0.66).normalize();
// (the square the ground's pictures are laid over: the meadow's, or the Vale's, thirty times it)
/** How many trees a row of tTrees holds, how many rows it has; and how many parts of trees tParts has room for. */
export const TREES = VALE ? 128 : 64, TREE_ROWS = VALE ? 128 : 1, PARTS = VALE ? 16384 : 512;
export const MAP = VALE ? { x0: -1024, z0: -1024, size: 2048 } : { x0: -192, z0: -192, size: 384 };
const lin = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

export function createAir() {
  const uniforms = {
    uNow: { value: 0 },
    uSun: { value: SUN.clone() },
    // (the city is seen by night: its sun is a moon, pale and cold; what the sky gives is the glow of the city itself
    // thrown back down, violet; and the air is dark, and a little clearer, so that the towers far off still show their lights)
    uSunCol: { value: CITY ? lin('#b4c2ff', 0.36) : lin('#fff0d2', 1.22) },
    uSkyCol: { value: CITY ? lin('#7a66e0', 0.36) : lin('#7c92ff', 0.72) },
    uHaze: { value: lin(CITY ? '#231a3a' : '#8fbdf6') },
    uHazeSun: { value: lin(CITY ? '#352b52' : '#e9e2d2') },
    // (the Vale is two kilometres across: its air is clearer, or nothing of it beyond the next hill would be seen)
    uAirK: { value: CITY ? 0.0031 : VALE ? 0.0013 : 0.0044 },
    uWind: { value: new THREE.Vector4(0.86, 0.5, 0.55, 0) },
    uPush: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] },
    uRide: { value: Array.from({ length: 16 }, () => new THREE.Matrix4()) },
    tHeight: { value: null }, tKind: { value: null }, tState: { value: null }, tTrees: { value: null }, tRunes: { value: null },
    uLamp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, 1)) }, uLampCol: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    uGust: { value: new THREE.Vector4(0, 0, 1, 0) }, uGustDir: { value: new THREE.Vector2(1, 0) }, uGustTail: { value: 0 }, uLampOn: { value: 0 }, uShock: { value: new THREE.Vector4(0, 0, 0, 0) }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, uTwist: { value: new THREE.Vector4(0, 0, 1, 0) },
    // (the Shrine's water: where its middle is, how far it has run, how much of it there is: what grows there is under it)
    uFlood: { value: new THREE.Vector4(0, 0, 1, 0) },
    // (a domain's rounds, three at most (the hall, the Court, one more): where each is (x, z), how far it is out (m) and how
    // much of the world is gone from it (0 to 1); its top (y), how wide its edge is thinned (m) and the height above which the
    // land itself is gone from it (y: 1e4 for none); how far out what a figure can collide with (what is built, trees) is gone (m, 0 for the round's own) and its edge; and whether any is on. What is still seen under a domain's night is multiplied by `uDuskMul`: white by day, her night's own while it lasts)
    uClear: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uClearT: { value: [0, 1, 2].map(() => new THREE.Vector3(1e4, 8, 1e4)) }, uClearS: { value: [0, 1, 2].map(() => new THREE.Vector2(0, 8)) }, uClearOn: { value: 0 }, uPitOn: { value: 0 },
    uDuskMul: { value: new THREE.Color(1, 1, 1) },
    // (the Cleave's cut: its sheet (normal, offset), its seam's glow and width, where it was cut from and how far, and the two ways its stretch is measured by)
    uCut: { value: new THREE.Vector4(0, 1, 0, -1e4) }, uCutGlow: { value: new THREE.Vector4(0, 0.07, 0, 0) }, uCutO: { value: new THREE.Vector4() }, uCutA: { value: new THREE.Vector4(1, 0, 0, 0) }, uCutB: { value: new THREE.Vector4(0, 0, 1, 0) },
    uSeal: { value: new THREE.Vector4(0, 0, 1, 0) }, uSealCol: { value: new THREE.Vector3(1, 1, 1) }, uSealSides: { value: 3 },
    // (and six more circles, each its own colour: a duel has several on the ground at once)
    uRing: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uRingCol: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3(1, 1, 1)) }, uRingSides: { value: [3, 3, 3, 3, 3, 3] },
    uMap: { value: new THREE.Vector4(MAP.x0, MAP.z0, 1 / MAP.size, MAP.size) },
    // the meadow's greens: fresh, yellow, straw, lush
    uG1: { value: lin('#56b23a') }, uG2: { value: lin('#8cc63a') }, uG3: { value: lin('#cfd058') }, uG4: { value: lin('#2a8c46') },
    uEarth: { value: lin('#d4a468') }, uSand: { value: lin('#d9c896') }, uAsh: { value: lin('#2a2622') }, uFrost: { value: lin('#dff2ff') },
  };
  // (the parts of trees: 512 of them at most, three rows: rest, now, turn. The Vale's woods have a part a tree: far more)
  const PW = PARTS, partData = new Float32Array(PW * 3 * 4);
  for (let i = 0; i < PW; i++) partData[(2 * PW + i) * 4 + 3] = 1;
  const partTex = new THREE.DataTexture(partData, PW, 3, THREE.RGBAFormat, THREE.FloatType);
  partTex.magFilter = partTex.minFilter = THREE.NearestFilter; partTex.needsUpdate = true;
  uniforms.tParts = { value: partTex };
  return {
    uniforms, parts: { data: partData, tex: partTex, W: PW }, share(s) { for (const k of Object.keys(uniforms)) s.uniforms[k] = uniforms[k]; },
    /** A domain takes the world out of its round, in the illusion only: all that the world draws within `r` m of (x, z), up
     *  to `top` (y, m), goes as ink takes paper, `k` 0 (drawn as ever) to 1 (gone), eased here; its edge is thinned over
     *  `edge` m beyond `r`, in patches, so that there is no line and no circle where it stops. `slot` 0 to 2 is whose it
     *  is (the hall's, the Court's, one to spare): each asks as long as it holds the round, and 0 gives it back. Nothing
     *  is changed of the world, its colliders, its physics or what breaks: this is only what is drawn. */
    clearRound(x, z, r, top, k, slot = 0, edge = 8, landTop = undefined) {
      if (!CLEAR_ROUND) return;
      const e = k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), c = uniforms.uClear.value[slot], t = uniforms.uClearT.value[slot], was = c.w;
      c.set(x, z, r, e); t.x = top; t.y = edge;
      if (landTop !== undefined) t.z = landTop ?? 1e4;
      else if (e === 0 && was > 0) t.z = 1e4;
      if (e === 0 && was > 0) uniforms.uClearS.value[slot].set(0, 8);
      let on = 0; for (let i = 0; i < 3; i++) if (uniforms.uClear.value[i].w > 0) on = 1;
      uniforms.uClearOn.value = on;
    },
    /** A round also takes the land itself out where it stands higher than `y` (m), within its `r`, as the scenery goes: so that
     *  a floor laid at `y` has nothing of the land standing through it, and need not be laid over its top. `null` gives it back
     *  (it is given back of itself when the round is). Asked of a round (`clearRound`) before or after: it is kept until then. */
    clearLand(slot, y) { if (CLEAR_ROUND) uniforms.uClearT.value[slot].z = y ?? 1e4; },
    /** What a figure can collide with (every piece of what is built, the trees) is taken out only to `r` m of the round's middle, thinned over
     *  `edge` m, where the rest of the world (the grass and flowers) goes as far as the round's own `r`: nothing that can stop whoever plays is
     *  hidden where they can reach it, and beyond it is drawn in the domain's night. 0 (the default) is the round's own. Given back with the round. */
    clearSolid(slot, r, edge = 8) { if (CLEAR_ROUND) uniforms.uClearS.value[slot].set(r, edge); },
    /** true when `clearLand` and the 8th argument of `clearRound` are answered */
    clearsLand: CLEAR_ROUND,
  };
}

// The world's hush (see CLEAR_ROUND): the round, the ink it is taken out in, and what is seen beyond it. Standing alone, with
// names of its own, so that a shader that is not painted with the rest (the lamps' halos) may have it by itself.
export const CLEAR_GLSL = /* glsl */ `
uniform vec4 uClear[3]; uniform vec3 uClearT[3]; uniform vec2 uClearS[3]; uniform float uClearOn; uniform vec3 uDuskMul;
float clrH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float clrN(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(clrH(i), clrH(i + vec3(1, 0, 0)), f.x), mix(clrH(i + vec3(0, 1, 0)), clrH(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(clrH(i + vec3(0, 0, 1)), clrH(i + vec3(1, 0, 1)), f.x), mix(clrH(i + vec3(0, 1, 1)), clrH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// how much is taken out at a place (0 to 1): all of it within a round, thinned beyond it over its edge, and over its top
float clearHold(vec3 w) {
  float t = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 c = uClear[i];
    if (c.w > 0.0) t = max(t, c.w * (1.0 - smoothstep(c.z, c.z + uClearT[i].y, distance(w.xz, c.xy))) * (1.0 - smoothstep(uClearT[i].x, uClearT[i].x + 3.0, w.y)));
  }
  return t;
}
// the same for what a figure can collide with: out to the round's solid reach alone (clearSolid), the round's own if none was given
float clearHoldS(vec3 w) {
  float t = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 c = uClear[i];
    if (c.w > 0.0) {
      bool own = uClearS[i].x > 0.0; float r = own ? uClearS[i].x : c.z, e = own ? uClearS[i].y : uClearT[i].y;
      t = max(t, c.w * (1.0 - smoothstep(r, r + e, distance(w.xz, c.xy))) * (1.0 - smoothstep(uClearT[i].x, uClearT[i].x + 3.0, w.y)));
    }
  }
  return t;
}
// how much of the LAND is taken out at a place: where it stands higher than a round's landTop, within its round
float clearHoldLand(vec3 w) {
  float t = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 c = uClear[i];
    if (c.w > 0.0 && w.y > uClearT[i].z + 0.02) t = max(t, c.w * (1.0 - smoothstep(c.z, c.z + uClearT[i].y, distance(w.xz, c.xy))));
  }
  return t;
}
// the ink: where it takes first, in patches of a metre or two with smaller ones in them (0 to 0.97)
float clearInk(vec3 w) { return smoothstep(0.2, 0.8, clrN(w * 0.55) * 0.62 + clrN(w * 1.7 + 11.0) * 0.38) * 0.97; }
// drawn at all? (a fragment: gone, or not)
bool clearGoneLand(vec3 w) { if (uClearOn < 0.5) return false; float t = clearHoldLand(w); return t > 0.0 && clearInk(w) < t; }
// (what is painted with the world and can be collided with, a fragment of it: gone, or not)
bool clearGone(vec3 w) { if (uClearOn < 0.5) return false; float t = clearHoldS(w); return t > 0.0 && clearInk(w) < t; }
// (a thing that is made smaller as it goes, as a blade of grass or a halo: 1 it stays, 0 it is gone)
float clearKeep(vec3 w) { if (uClearOn < 0.5) return 1.0; float t = clearHold(w); if (t <= 0.0) return 1.0; float k = clearInk(w); return 1.0 - smoothstep(k - 0.05, k + 0.03, t); }
float clearKeepS(vec3 w) { if (uClearOn < 0.5) return 1.0; float t = clearHoldS(w); if (t <= 0.0) return 1.0; float k = clearInk(w); return 1.0 - smoothstep(k - 0.05, k + 0.03, t); }
`;
// (and the air between the eye and a place, of what is painted with the world: under a domain's night all of it is darker)
const AIR_S = /* glsl */ `
vec3 airS(vec3 col, vec3 world) { return air(col * uDuskMul, world); }
`;
// (what is put before the painting of whatever the world draws on the land: out of the round it goes)
const CLEAR_FRAG = '  if (uClearOn > 0.5 && clearGone(vWorld)) discard;\n';
// (what pieces and trees give their own light is not dimmed by a domain's night, only what the sun and the sky light: the dusk is put on
// the lit colour before the lamps' light and the glows are added. Where a material's source holds the place, the multiplication is put
// there; else it is put on the whole colour, in the air)
const DUSK_AT = { piece: ['  pC += pAlb * lamps(vWorld)', '  pC *= uDuskMul;\n  pC += pAlb * lamps(vWorld)'] };
// (what is never hidden: the stone pillars the Earth spell raises (the one stone of that red-brown tint among the pieces' own), and the
// earth thrown out of the ground by a spell (the looks 11 and 12): they are the spell's, never the world's)
const CLEAR_EXEMPT = { piece: 'vLook.x < 0.5 && vTint.b < vTint.r * 0.56 || vLook.x > 10.5 && vLook.x < 12.5' };

const AIR_BASE = /* glsl */ `
uniform float uNow; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSkyCol; uniform vec3 uHaze; uniform vec3 uHazeSun; uniform float uAirK;
uniform vec4 uWind; uniform vec4 uPush[4]; uniform vec4 uGust; uniform vec2 uGustDir; uniform float uGustTail; uniform float uLampOn; uniform vec4 uShock; uniform vec4 uHole; uniform vec4 uTwist; uniform vec4 uFlood;
uniform vec4 uLamp[4]; uniform vec3 uLampCol[4]; uniform sampler2D tTrees;
// The Cleave's seam: a thin band of hot light where its cut lies, on whatever it cut (within its stretch only).
uniform vec4 uCut; uniform vec4 uCutGlow; uniform vec4 uCutO; uniform vec4 uCutA; uniform vec4 uCutB;
vec3 cutSeam(vec3 w) {
  if (uCutGlow.x <= 0.0) return vec3(0.0);
  // (wider further off, so that it is never thinner than a line on the screen)
  vec3 v = w - uCutO.xyz; float far = length(v), wd = uCutGlow.y * (1.0 + far * 0.035);
  float d = abs(dot(w, uCut.xyz) - uCut.w);
  if (d > wd) return vec3(0.0);
  float a = atan(dot(v, uCutB.xyz), dot(v, uCutA.xyz));
  float inside = step(-0.035, a) * step(a, uCutA.w + 0.035) * step(far, uCutO.w);
  float k = 1.0 - smoothstep(wd * 0.25, wd, d);
  return mix(mix(vec3(2.4, 0.9, 0.22), vec3(3.2, 2.6, 1.6), k * k), mix(vec3(2.6, 0.12, 0.06), vec3(3.4, 0.8, 0.5), k * k), uCutGlow.z) * k * uCutGlow.x * inside;
}
// Parts of trees, which can be moved: for each, where it was grown, where it is now (and whether it has moved at all), and how it is turned. (0: no part.)
uniform sampler2D tParts; uniform sampler2D tHeight; uniform vec4 uMap; uniform mat4 uRide[16];
vec3 partTurn(float part, vec3 n) { if (part < 0.5) return n; int i = int(part + 0.5); if (texelFetch(tParts, ivec2(i, 1), 0).w < 0.5) return n; vec4 q = texelFetch(tParts, ivec2(i, 2), 0); return n + 2.0 * cross(q.xyz, cross(q.xyz, n) + q.w * n); }
vec3 partAt(float part, vec3 p) {
  if (part < 0.5) return p;
  int i = int(part + 0.5); vec4 cur = texelFetch(tParts, ivec2(i, 1), 0);
  if (cur.w < 0.5) return p;
  vec3 v = p - texelFetch(tParts, ivec2(i, 0), 0).xyz; vec4 q = texelFetch(tParts, ivec2(i, 2), 0);
  vec3 r = cur.xyz + v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  // (a tree that lies is pressed against the ground: nothing of it goes under)
  if (cur.w > 1.5) r.y = max(r.y, texture2D(tHeight, (r.xz - uMap.xy) * uMap.z).r + 0.07);
  return r;
}
// how much of a part's leaves have been stripped from it (0 to 1)
float partStrip(float part) { return part < 0.5 ? 0.0 : texelFetch(tParts, ivec2(int(part + 0.5), 0), 0).w; }
float aHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float aNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(aHash(i), aHash(i + vec2(1, 0)), f.x), mix(aHash(i + vec2(0, 1)), aHash(i + vec2(1, 1)), f.x), f.y); }
float aHash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float aNoise3(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(aHash3(i), aHash3(i + vec3(1, 0, 0)), f.x), mix(aHash3(i + vec3(0, 1, 0)), aHash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(aHash3(i + vec3(0, 0, 1)), aHash3(i + vec3(1, 0, 1)), f.x), mix(aHash3(i + vec3(0, 1, 1)), aHash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// the air between the eye and a place
vec3 air(vec3 col, vec3 world) {
  vec3 v = world - cameraPosition; float d = length(v);
  float f = (1.0 - exp(-d * uAirK)) * 0.97;
  vec3 haze = mix(uHaze, uHazeSun, pow(max(dot(v / max(d, 1e-3), uSun), 0.0), 3.0) * 0.6);
  return mix(col, haze, f);
}
// the light of whatever is burning or aglow nearby, at a place
vec3 lamps(vec3 world) {
  vec3 s = vec3(0.0);
  if (uLampOn < 0.5) return s;
  for (int i = 0; i < 4; i++) { float d = distance(world, uLamp[i].xyz) / max(uLamp[i].w, 0.001); s += uLampCol[i] * (1.0 - smoothstep(0.6, 1.0, d)) / (1.0 + 7.0 * d * d); }
  return s;
}
// a thing's colour under so much sun (0 to 1) and so much open sky (0 to 1)
vec3 lit(vec3 albedo, float sun, float sky) { return albedo * (uSunCol * sun + uSkyCol * (0.42 + 0.58 * sky)); }
`;
// (after everything they use: airS is the air of what is painted with the world)
export const AIR = CLEAR_ROUND ? AIR_BASE + CLEAR_GLSL + AIR_S : AIR_BASE;

export const GROUND = /* glsl */ `
uniform sampler2D tKind; uniform sampler2D tState;
uniform vec3 uG1; uniform vec3 uG2; uniform vec3 uG3; uniform vec3 uG4; uniform vec3 uEarth; uniform vec3 uSand; uniform vec3 uAsh; uniform vec3 uFrost;
vec2 mapUv(vec2 xz) { return (xz - uMap.xy) * uMap.z; }
// (where the land has been cut away from under what stood on it (world.js: scoop, the two of Limitless made one), what
// the world draws there and does not fall, a stone, a bush, a lamp, is gone with it: it hung in the air over the hole)
uniform float uPitOn;
bool pitGone(vec3 w) { vec4 h = texture2D(tHeight, mapUv(w.xz)); return h.g < -2.5 && w.y > h.r + 0.3; }
// what has been done to the ground at a place (its edges are ragged: it is read a little to one side, differently everywhere)
vec4 stateAt(vec2 xz) { return texture2D(tState, mapUv(xz + vec2(sin(xz.y * 1.31 + sin(xz.x * 0.53) * 2.0), sin(xz.x * 1.17 + sin(xz.y * 0.61) * 2.0)) * 0.55 + vec2(sin(xz.y * 4.3), sin(xz.x * 3.9)) * 0.16)); }
// A seal: the circle a spell draws on the ground where it works. Rings, a three-cornered figure turning inside
// them, and runes round the rim, in light.
uniform vec4 uSeal; uniform vec3 uSealCol; uniform float uSealSides; uniform vec4 uRing[6]; uniform vec3 uRingCol[6]; uniform float uRingSides[6]; uniform sampler2D tRunes;
` + SIGIL + /* glsl */ `
float sealOf(vec2 xz, vec4 s, float sides) {
  if (s.w <= 0.0) return 0.0;
  vec2 q = (xz - s.xy) / s.z;
  if (dot(q, q) > 1.0) return 0.0;
  return min(sigil(q, sides, uNow * 0.45, 1.0, 0.014), 1.6) * s.w;
}
float seal(vec2 xz) { return sealOf(xz, uSeal, uSealSides); }
// the light of every circle there is at a place
vec3 sealLight(vec2 xz) { vec3 c = uSealCol * sealOf(xz, uSeal, uSealSides); for (int i = 0; i < 6; i++) c += uRingCol[i] * sealOf(xz, uRing[i], uRingSides[i]); return c; }
// the meadow's colour at a place: at the foot of its grass, and at the tips
void meadow(vec2 xz, out vec3 root, out vec3 tip) {
  float a = aNoise(xz * 0.03 + 3.0) * 0.65 + aNoise(xz * 0.09 + 31.0) * 0.35, lush = aNoise(xz * 0.07 + 17.0), dry = aNoise(xz * 0.016 + 40.0);
  tip = mix(uG1, uG2, smoothstep(0.3, 0.72, a));
  tip = mix(tip, uG3, smoothstep(0.6, 0.86, dry) * 0.45);
  tip = mix(tip, uG4, smoothstep(0.58, 0.9, lush) * 0.6);
  root = tip * vec3(0.2, 0.42, 0.5);
}
`;

// The cells a surface is cut into (for cracks in bark, facets of rock): how far to the nearest wall, three numbers
// that are the cell's own, and where its middle is.
export const CELLS = /* glsl */ `
vec3 cHash3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
void cells3(vec3 p, out float edge, out vec3 id, out vec3 centre) {
  vec3 n = floor(p), f = fract(p), mg = vec3(0.0), mr = vec3(0.0); float md = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = vec3(float(i), float(j), float(k)), r = g + cHash3(n + g) - f; float d = dot(r, r);
    if (d < md) { md = d; mr = r; mg = g; }
  }
  md = 8.0;
  for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec3 g = mg + vec3(float(i), float(j), float(k)), r = g + cHash3(n + g) - f, dr = r - mr;
    if (dot(dr, dr) > 1e-5) md = min(md, dot(0.5 * (mr + r), normalize(dr)));
  }
  edge = md; id = cHash3(n + mg + 17.0); centre = mr;
}
`;

/** A MeshLambertMaterial used only for what three.js knows how to do (shadows, and being drawn into them): in its
 *  fragment shader, outgoingLight.g is how much sun reaches the place, 0 to 1. The painting is ours. */
export function shadowed(air, { side = THREE.FrontSide, vertexPars = '', vertex = '', fragmentPars = '', fragment = '', key, vertexColors = false, alphaToCoverage = false, clear = CLEAR_ROUND, dusk = CLEAR_ROUND }) {
  const m = new THREE.MeshLambertMaterial({ side, vertexColors: false, alphaToCoverage });
  // (what the world draws on the land is taken out of a domain's round, and takes its night (CLEAR_ROUND): `clear` false
  // for what the round is made upon, the land itself, or what takes it out by its own means (the grass); `dusk` false
  // for what is painted of the night's own colours already (the grass, the land))
  const at = dusk && DUSK_AT[key], put = Boolean(at) && fragment.includes(at[0]), painted = put ? fragment.replace(at[0], at[1]) : fragment;
  const gone = clear && CLEAR_EXEMPT[key] ? `  if (uClearOn > 0.5 && !(${CLEAR_EXEMPT[key]}) && clearGone(vWorld)) discard;\n` : CLEAR_FRAG;
  m.onBeforeCompile = (s) => {
    air.share(s);
    s.vertexShader = AIR + GROUND + vertexPars + '\n' + s.vertexShader.replace('#include <begin_vertex>', vertex);
    s.fragmentShader = AIR + GROUND + (dusk && !put ? '#define air(c, w) airS(c, w)\n' : '') + fragmentPars + '\n' + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = directionalLights[0].direction;')
      .replace('#include <opaque_fragment>', painted)
      .replace('void main() {', clear ? 'void main() {\n' + gone + (key === 'piece' ? '' : '  if (uPitOn > 0.5 && pitGone(vWorld)) discard;\n') : 'void main() {');
  };
  m.customProgramCacheKey = () => key;
  return m;
}
