// What lies on the land and hangs in the air of Astral Firmament (cosmos.js): the chart of the heavens written on the
// ground about whoever called it, the wave of starlight that runs out from it, a mist the colour of the night lying in
// the hollows, dust of stars that glints as each grain turns, the three great rings that stand over it all, the shafts
// of light a constellation lets down where it strikes, and the falling star of Antares.
//
// Every line of it is a hairline, as wide as a pixel allows and no wider (`cLine`), and nothing of it is a plain round or
// a plain cone: what is not a line is noise. All of it is a function of a few numbers set by cosmos.js, and of one clock
// (`uCT`, the Firmament's own, which stops when it is held still). None of the air's own numbers are written to here,
// so there is nothing of this file's to give back.
import * as THREE from 'three';
import { AIR } from './air.js';
import { GAS_DEPTH, bindGasDepth } from './cosmos-gas-depth.js';
import { createWindRibbons } from './cosmos-wind-ribbons.js';
import { createRuneNebula } from './cosmos-rune-nebula.js';
import { FIRMAMENT_RETURN } from './cosmos-return.js';
import { createHelixEye } from './cosmos-helix-eye.js';
import { createSkyPillars, PILLAR_PALETTE } from './cosmos-sky-pillars.js';

// (light that is added, and light that is laid over: neither writes to the picture's alpha, where the figures' own mark
// is kept; a glow drawn across a figure with the common blending cut its silhouette in the ink frames)
export const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const OVER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/** How many sheets the mist is, how many grains the dust, how many shafts may stand at once. */
const LAYERS = 4, DUST = 3200, SHAFTS = 8;
/** How far out the chart on the ground is written (m), and how far the wave runs (m). */
export const MANDALA_R = 19.5, WAVE_R = 68;

const GROUND_Y = 'float gY(vec2 xz) { return texture2D(tHeight, (xz - uMap.xy) * uMap.z).r; }\n';
// (an angle that is never asked of nothing; a line no thinner than the picture can hold, and no brighter for being
// held wider than it is; the nearest of a stroke; a small star of four points; cloud)
export const COSMOS_TOOLS = /* glsl */ `
float cAtan(float y, float x) { return abs(x) < 1e-6 ? sign(y) * 1.5707963 : atan(y, x); }
float cLine(float d, float w, float px) { return (1.0 - smoothstep(w * 0.78, w * 0.78 + px, d)) * clamp(1.9 * w / (w + px), 0.20, 1.0); }
float cSeg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / max(dot(d, d), 1e-8), 0.0, 1.0)); }
float cGlint(vec2 q, float s) { q = abs(q) / max(s, 1e-5); return exp(-(q.x * 7.0 + q.y * 1.1)) + exp(-(q.y * 7.0 + q.x * 1.1)); }
vec2 cRot(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
float cFbmA(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * aNoise(p); p = vec2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y) * 2.07 + vec2(7.3, 11.1); a *= 0.5; } return s; }
`;

// The two banks of the wake carry their stars with them, even round a bend in the dwarf's course.
const HELIX_CURRENTS = /* glsl */ `
  vec3 helixUnit(vec3 d) { return d * inversesqrt(max(dot(d, d), 1e-8)); }
  vec3 helixAcross(vec3 tangent) {
    return helixUnit(cross(abs(tangent.y) < 0.94 ? vec3(0,1,0) : vec3(1,0,0), tangent));
  }
  vec3 helixSide(vec3 firstAcross, vec3 tangent) {
    vec3 side = firstAcross - tangent * dot(firstAcross, tangent);
    return dot(side, side) > 1e-5 ? helixUnit(side) : helixAcross(tangent);
  }
  vec3 helixBend(vec3 span, vec3 previous, vec3 next, float s) {
    vec3 incoming = helixUnit(span + previous), outgoing = helixUnit(span + next);
    vec3 tangent = mix(incoming, outgoing, s);
    return dot(tangent, tangent) > 1e-5 ? helixUnit(tangent) : span;
  }
  vec2 helixWind(float course, float time) {
    return vec2(0.69 * sin(course * 0.065 - time * 0.24) + 0.31 * sin(course * 0.15 + 1.6),
                sin(course * 0.091 + 2.18 - time * 0.16));
  }
  vec3 helixFlow(vec2 wind, float open, float age) {
    float expansion = min(age, 1.10) + 0.55 * (1.0 - exp(-max(age - 1.10, 0.0) / 0.55));
    return vec3(open * (vec2(1.4, -0.8) + vec2(3.0, 2.7) * wind), 2.0 + (5.85 + 1.75 * expansion) * open);
  }
  vec4 helixBanks(vec2 wind) {
    return vec4(-0.44 + 0.34 * wind.x, 0.12 + 0.32 * wind.y, 0.83 - 0.22 * wind.y, 0.32 * wind.x - 0.34);
  }
`;

const NEBULA_STAR_VERTEX = FIRMAMENT_RETURN + /* glsl */ `
  uniform float uPx, uCT;
  varying vec4 vStar; varying float vWarm;
  void lightNebulaStar(vec4 mv, vec3 lamp, float warm, float gain) {
    vec3 world = cameraPosition + transpose(mat3(viewMatrix)) * mv.xyz;
    mv.xyz += mat3(viewMatrix) * firmamentWind(world);
    gl_Position = projectionMatrix * mv;
    float magnitude = exp2(-3.24 + 3.94 * lamp.x * lamp.x);
    float bright = smoothstep(0.87, 0.995, lamp.x);
    float sight = uPx / max(1.0, -mv.z);
    float radius = clamp(0.54 + 0.37 * lamp.x + sight * (0.010 + 0.089 * bright), 0.54, 2.45);
    float size = clamp(2.4 * radius + 1.8 + bright * (2.8 + 0.12 * sight), 3.5, 15.0);
    float phase = 6.28318 * lamp.y;
    float pulse = 0.50 + 0.32 * sin(uCT * (1.23 + 2.66 * lamp.z) + phase)
                       + 0.18 * sin(uCT * (2.81 + 2.38 * lamp.y) - phase * 1.94);
    float twinkle = 0.25 + 1.44 * pulse * pulse + 0.45 * smoothstep(0.80, 0.97, pulse);
    gl_PointSize = size;
    vStar = vec4(size, radius, bright, magnitude * twinkle * gain * smoothstep(2.5, 7.0, -mv.z) * firmamentLight(world));
    vWarm = warm;
  }`;
const NEBULA_STAR_FRAGMENT = /* glsl */ `
  varying vec4 vStar; varying float vWarm;
  void main() {
    vec2 p = abs((gl_PointCoord - 0.5) * vStar.x);
    float core = 1.0 - smoothstep(vStar.y - 0.49, vStar.y + 0.49, length(p));
    float ray = exp(-3.9 * min(p.x, p.y) * min(p.x, p.y))
              * (1.0 - smoothstep(vStar.y * 0.48, vStar.x * 0.49, max(p.x, p.y)));
    float light = vStar.w * max(core, 0.73 * ray * vStar.z);
    vec3 tint = mix(vec3(0.91, 1.59, 2.18), vec3(2.03, 1.39, 0.87), vWarm);
    gl_FragColor = vec4(mix(tint, vec3(1.97, 1.93, 1.89), core * 0.51) * max(light, 1.0), min(light, 1.0));
  }`;

function createHelixTrailStars(scene, uniforms) {
  const groups = 96, perGroup = 5, count = groups * perGroup;
  const seeds = new Float32Array(count * 3), lamps = new Float32Array(count * 4);
  let state = 0x72bfa939;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  for (let group = 0; group < groups; group++) {
    const along = (group + random()) / groups, bank = random() < 0.54 ? 0 : 1;
    const angle = random() * Math.PI * 2, radius = 0.78 * Math.sqrt(random());
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius, spread = 0.13 + 0.46 * random();
    for (let member = 0; member < perGroup; member++) {
      const i = group * perGroup + member, offset = random() * Math.PI * 2, distance = spread * Math.sqrt(random());
      const birth = THREE.MathUtils.clamp(along + 0.032 * (random() - 0.5), 0.001, 0.999);
      seeds.set([24 * birth, x + Math.cos(offset) * distance, y + Math.sin(offset) * distance], 3 * i);
      lamps.set([bank, random(), random(), random()], 4 * i);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  geometry.setAttribute('aLamp', new THREE.BufferAttribute(lamps, 4));
  const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({
    ...ADD, uniforms,
    vertexShader: HELIX_CURRENTS + NEBULA_STAR_VERTEX + /* glsl */ `
      uniform vec4 uHelixTrail[25]; uniform int uHelixTrailCount;
      uniform vec3 uHelixFx; uniform float uHelixAfterwake;
      attribute vec4 aLamp;
      void main() {
        int j = int(position.x);
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vStar = vec4(0.0); vWarm = aLamp.x;
        if (j + 1 >= uHelixTrailCount || position.x >= 24.0 * uHelixFx.x) return;
        vec4 a = uHelixTrail[j], b = uHelixTrail[j + 1];
        // The last mark still travels with the head; only its laid fraction may bear stars.
        float laid = clamp(24.0 * uHelixFx.x - float(j), 1e-5, 1.0);
        float fraction = fract(position.x) / laid;
        vec4 mark = mix(a, b, fraction);
        float behind = max(0.0, uHelixTrail[uHelixTrailCount - 1].w - mark.w);
        vec3 tangent = helixUnit(b.xyz - a.xyz);
        vec3 incoming = tangent, outgoing = tangent;
        if (j > 0) incoming = helixUnit(a.xyz - uHelixTrail[j - 1].xyz);
        if (j + 2 < uHelixTrailCount) outgoing = helixUnit(uHelixTrail[j + 2].xyz - b.xyz);
        tangent = helixBend(tangent, incoming, outgoing, fraction);
        vec3 first = helixUnit(uHelixTrail[1].xyz - uHelixTrail[0].xyz);
        vec3 side = helixSide(helixAcross(first), tangent);
        vec2 wind = helixWind(-mark.w, uCT);
        vec3 flow = helixFlow(wind, smoothstep(0.0, 29.0, behind), uHelixFx.z);
        vec4 banks = helixBanks(wind);
        vec2 offset = flow.xy + flow.z * (mix(banks.xy, banks.zw, aLamp.x) + position.yz);
        vec3 world = mark.xyz + side * offset.x + cross(tangent, side) * offset.y;
        vec4 mv = viewMatrix * vec4(world, 1.0);
        vec3 fromBank = side * position.y + cross(tangent, side) * position.z;
        float veil = mix(0.53, 1.0, smoothstep(-0.74, 0.69, dot(fromBank, helixUnit(cameraPosition - world))));
        float gain = max(uHelixFx.y, uHelixAfterwake) * smoothstep(0.6, 5.0, behind)
                   * (1.0 + 0.25 * exp(-behind / 18.0));
        lightNebulaStar(mv, aLamp.yzw, aLamp.x, gain * veil);
      }`,
    fragmentShader: NEBULA_STAR_FRAGMENT,
  }));
  stars.name = 'Firmament Helix trail stars'; stars.frustumCulled = false; stars.renderOrder = 8.5;
  stars.visible = false; scene.add(stars);
  return stars;
}

export function createCosmosAir({ air, world, scene }) {
  const U = air.uniforms, R = Math.random;
  const own = {
    uReturn: { value: new THREE.Vector4(0, 0, 0, 0) },
    uCT: { value: 0 }, uWater: { value: world.water ?? -99 }, uPx: { value: 720 },
    uBearer: { value: new THREE.Vector4() }, uBearing: { value: new THREE.Vector2(1, 0) },
    uRuneNebula: { value: 0 }, uRuneNebulaAge: { value: 0 },
    uSkyPillarsTime: { value: new THREE.Vector2() },
    uHelixFrom: { value: new THREE.Vector3() }, uHelixAt: { value: new THREE.Vector3() }, uHelixFx: { value: new THREE.Vector3() },
    uHelixEye: { value: new THREE.Vector4(0, 0, 0, 1) }, uHelixDir: { value: new THREE.Vector3(0, 0, -1) },
    uHelixTrail: { value: Array.from({ length: 25 }, () => new THREE.Vector4(0, 0, 0, 0)) }, uHelixTrailCount: { value: 0 },
    uHelixAfterwake: { value: 0 },
    uPillarsAt: { value: new THREE.Vector4() }, uPillarsFx: { value: new THREE.Vector3() },
    uPillarsLights: { value: new THREE.Vector3() },
    uButterflyAt: { value: new THREE.Vector4() }, uButterflyFx: { value: new THREE.Vector2() },
    // (the chart: where its middle is (x, z), how far out it is written, how bright; how much of it is written yet, from
    // the middle outward; how much of it is wound in again, from the rim inward)
    uMandala: { value: new THREE.Vector4(0, 0, MANDALA_R, 0) }, uMandalaT: { value: 0 }, uMandalaFold: { value: 0 },
    // (the wave: its middle, how far it has run; how bright)
    uWave: { value: new THREE.Vector4(0, 0, 0, 0) }, uWaveK: { value: 0 },
    // (the mist: where its middle is (x, z), how far it lies, how thick)
    uMist: { value: new THREE.Vector4(0, 0, 64, 0) },
    // (the dust: how much of it; how high off the land it has risen yet (0 to 1); where the light it glints in comes from)
    uDust: { value: 0 }, uDustLift: { value: 0 }, uDustFall: { value: 0 }, uGlintDir: { value: new THREE.Vector3(0.5, 0.6, -0.6).normalize() },
    // (the rings overhead: their middle, how bright; how much of each is drawn)
    uArm: { value: new THREE.Vector4(0, 0, 0, 0) }, uArmT: { value: 0 },
    // (Antares come down: where, how great; the way it falls; how bright)
    uNova: { value: new THREE.Vector4(0, -500, 0, 1) }, uNovaV: { value: new THREE.Vector3(0, -1, 0) }, uNovaK: { value: 0 },
  };
  const uniforms = { ...U, ...own };
  const returnWind = createWindRibbons(scene, uniforms, ADD, GROUND_Y);
  const runeNebula = createRuneNebula({ scene, uniforms, blend: OVER, groundY: GROUND_Y });
  const helixEye = createHelixEye(scene, uniforms, OVER);
  const skyPillars = createSkyPillars({ scene, uniforms, blend: OVER, groundY: GROUND_Y });

  // (the two drawings that go with whoever called the Firmament, each turned in the world at the calling)
  const BEARER = FIRMAMENT_RETURN + /* glsl */ `
    uniform vec4 uBearer; uniform vec2 uBearing; uniform float uCT;
    vec3 carried(vec3 p) {
      vec2 xz = mat2(uBearing.x, -uBearing.y, uBearing.y, uBearing.x) * p.xz;
      return uBearer.xyz + vec3(xz.x, p.y, xz.y);
    }
  `;

  const curtainGeo = new THREE.InstancedBufferGeometry();
  const curtainPlane = new THREE.PlaneGeometry(2, 1, 64, 8);
  curtainGeo.setIndex(curtainPlane.index);
  curtainGeo.setAttribute('position', curtainPlane.getAttribute('position'));
  // (bearing, distance, height of the foot, how far the veil reaches either way)
  curtainGeo.setAttribute('aFold', new THREE.InstancedBufferAttribute(new Float32Array([
    -0.22, 38, 17, 1.15, 0.96, 48, 23, 0.79, 2.85, 44, 21, 1.18, -1.72, 43, 19, 0.96,
  ]), 4));
  curtainGeo.instanceCount = 4;
  const aurora = new THREE.Mesh(curtainGeo, new THREE.ShaderMaterial({
    ...ADD, side: THREE.DoubleSide, forceSinglePass: true, uniforms,
    vertexShader: BEARER + /* glsl */ `
      attribute vec4 aFold; varying vec2 vUV; varying float vNear; flat varying float vSeed;
      void main() {
        float u = position.x, h = position.y + 0.5, seed = aFold.x;
        float a = aFold.x + u * aFold.w + 0.15 * sin(u * 4.1 + uCT * 0.27 + seed + h * 0.9);
        float r = aFold.y + 6.7 * sin(u * 4.6 - uCT * 0.41 + seed) + 2.3 * sin(u * 10.1 + uCT * 0.53 + seed);
        float foot = aFold.z + 3.8 * sin(u * 2.7 + seed + uCT * 0.19) + 1.7 * sin(u * 6.9 - uCT * 0.25);
        float height = h * (15.0 + 5.2 * sin(u * 3.52 + seed + uCT * 0.39));
        float fold = r + 5.7 * h * h + 1.8 * sin(h * 4.2 + u * 5.6 + seed);
        vec3 p = carried(vec3(sin(a) * fold, foot + height, -cos(a) * fold));
        vUV = vec2(u, h); vSeed = seed;
        vNear = smoothstep(6.0, 20.0, length(p - cameraPosition)) * firmamentLight(p);
        gl_Position = projectionMatrix * viewMatrix * vec4(p + firmamentWind(p), 1.0);
      }`,
    fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
      uniform vec4 uBearer; uniform float uCT; varying vec2 vUV; varying float vNear; flat varying float vSeed;
      void main() {
        float u = vUV.x, y = vUV.y, t = uCT, seed = vSeed;
        float swell = cFbmA(vec2(u * 3.3 - t * 0.20, seed * 5.0 + 0.32 * y));
        float pleat = aNoise(vec2(u * 46.0 - t * 0.9 + 3.7 * swell, seed * 17.0 + 0.8 * y));
        float silk = aNoise(vec2(u * 96.0 + 3.2 * swell - t * 0.68, 0.56 * y + 9.0 * seed));
        float hem = 0.09 + 0.25 * swell + 0.06 * pleat;
        float up = y - hem;
        float veils = smoothstep(-0.15, 0.05, up) * (1.0 - smoothstep(0.04, 0.67, up));
        float fibres = 0.37 + 0.43 * pleat + 0.20 * silk;
        float edge = exp(-abs(up) * (11.0 + 7.0 * silk)) * smoothstep(0.18, 0.74, swell);
        float ends = 1.0 - smoothstep(0.64 - 0.09 * swell, 1.0, abs(u));
        float glow = (0.25 * veils * fibres + 0.24 * edge) * ends * smoothstep(0.0, 0.14, y) * (1.0 - smoothstep(0.70, 1.0, y));
        vec3 lower = mix(vec3(0.055, 0.90, 0.38), vec3(0.05, 0.68, 0.94), smoothstep(0.27, 0.74, swell));
        vec3 col = mix(lower, vec3(0.38, 0.14, 0.78), smoothstep(0.08, 0.54, up));
        gl_FragColor = vec4(col, glow * uBearer.w * vNear);
      }`,
  }));
  aurora.name = 'Firmament auroras';
  aurora.frustumCulled = false; aurora.renderOrder = 2; aurora.visible = false; scene.add(aurora);

  const cloudGeo = new THREE.InstancedBufferGeometry();
  const cloudSphere = new THREE.SphereGeometry(1, 20, 12);
  cloudGeo.setIndex(cloudSphere.index);
  cloudGeo.setAttribute('position', cloudSphere.getAttribute('position'));
  cloudGeo.setAttribute('aCloud', new THREE.InstancedBufferAttribute(new Float32Array([
    -10, 7.0, -17, 0.2, 12, 9.3, -23, 2.3, 21, 5.1, -8, 3.9,
    -23, 9.9, 2, 5.7, -8, 11.6, 21, 6.9, 16, 5.4, 17, 8.3,
  ]), 4));
  cloudGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(new Float32Array([
    8.5, 4.8, 6.0, 9.6, 5.1, 6.8, 7.5, 3.5, 6.8,
    9.0, 5.5, 5.4, 8.6, 4.3, 7.0, 8.0, 4.0, 5.5,
  ]), 3));
  cloudGeo.instanceCount = 6;
  const nebulae = new THREE.Mesh(cloudGeo, new THREE.ShaderMaterial({
    ...ADD, side: THREE.BackSide, uniforms,
    vertexShader: BEARER + /* glsl */ `
      attribute vec4 aCloud; attribute vec3 aScale;
      varying vec3 vSurface; flat varying vec3 vEye, vScale, vShove; flat varying float vSeed;
      void main() {
        float s = aCloud.w, t = uCT;
        vec3 wander = vec3(2.2 * sin(t * 0.16 + s), 1.3 * sin(t * 0.22 + s * 2.2), 1.8 * cos(t * 0.19 + s));
        vec3 c = carried(aCloud.xyz + wander);
        vShove = firmamentWind(c);
        c += vShove; vScale = aScale + 0.29 * abs(vShove);
        vSurface = position; vEye = (cameraPosition - c) / vScale; vSeed = s;
        gl_Position = projectionMatrix * viewMatrix * vec4(c + vScale * position, 1.0);
      }`,
    fragmentShader: AIR + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
      uniform vec4 uBearer; uniform float uCT;
      varying vec3 vSurface; flat varying vec3 vEye, vScale, vShove; flat varying float vSeed;
      void main() {
        vec3 ray = normalize(vSurface - vEye + vec3(1e-5));
        float b = dot(vEye, ray), d = sqrt(max(1.0 - dot(vEye, vEye) + b * b, 0.0));
        float front = max(0.0, -b - d), back = -b + d;
        vec3 worldStep = ray * vScale;
        float metres = max(length(worldStep), 1e-5);
        back = min(back, gasOpaqueDistance(worldStep / metres) / metres);
        if (back <= front) discard;
        float travel = (back - front) * 0.25;
        float seed = vSeed, t = uCT;
        float opacity = 0.0; vec3 light = vec3(0.0);
        for (int i = 0; i < 4; i++) {
          vec3 q = vEye + ray * (front + (float(i) + 0.5) * travel);
          vec2 p = vec2(q.x + q.z * 0.64, q.y - q.z * 0.49);
          float drift = aNoise(p * 2.25 + vec2(seed * 3.9 - t * 0.17, t * 0.12 + q.z));
          float curl = aNoise(p * 5.4 + vec2(drift * 2.8 + q.z * 0.83, seed * 8.0 + 0.08 * t));
          float knot = drift * 0.69 + curl * 0.31;
          float edge = 1.0 - smoothstep(0.22, 0.85, length(q) + 0.55 * (0.5 - curl));
          float density = smoothstep(0.29, 0.77, knot) * edge * travel * (1.0 - opacity);
          density *= firmamentLight(cameraPosition - vShove + worldStep * (front + (float(i) + 0.5) * travel));
          vec3 cool = mix(vec3(0.07, 0.33, 0.62), vec3(0.34, 0.12, 0.63), fract(seed * 0.69));
          vec3 hot = mix(vec3(0.26, 0.61, 0.81), vec3(0.89, 0.23, 0.47), smoothstep(0.2, 0.8, fract(seed * 0.47)));
          light += density * mix(cool, hot, smoothstep(0.45, 0.77, knot));
          opacity += density * 0.52;
        }
        float nearEye = smoothstep(0.36, 1.1, length(vEye));
        gl_FragDepth = gasDepthAvailable() ? 0.0 : gl_FragCoord.z;
        gl_FragColor = vec4(light, min(0.72, nearEye * uBearer.w * 1.10));
      }`,
  }));
  nebulae.name = 'Firmament local nebulae';
  nebulae.frustumCulled = false; nebulae.renderOrder = 3; nebulae.visible = false; scene.add(nebulae);

  // (the eye gives up a star. Its mantle hangs where the star has passed; the land turns the falling dust back out.)
  const HELIX_VOLUME = HELIX_CURRENTS + /* glsl */ `
    uniform vec3 uHelixFrom, uHelixAt, uHelixFx;
    uniform vec4 uHelixTrail[25]; uniform int uHelixTrailCount;
    uniform float uHelixAfterwake;
    varying vec3 vSlab;
    flat varying vec2 vDepth;
    flat varying vec3 vHead, vExtent, vOffset;
    flat varying mat3 vFrame;
    flat varying float vFlown;
    flat varying vec3 vTrailAcross;
  `;
  const helix = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    ...OVER, side: THREE.BackSide, uniforms,
    vertexShader: HELIX_VOLUME + FIRMAMENT_RETURN + /* glsl */ `
      void main() {
        vec3 flight = uHelixAt - uHelixFrom;
        vFlown = length(flight) * uHelixFx.x;
        vec3 forward = dot(flight, flight) > 1e-8 ? helixUnit(flight) : vec3(0.0, -1.0, 0.0);
        vec3 across = helixAcross(forward);
        vFrame = mat3(across, cross(forward, across), forward);
        vHead = mix(uHelixFrom, uHelixAt, uHelixFx.x);
        vec3 low = vec3(-18.0), high = vec3(18.0);
        vTrailAcross = across;
        if (uHelixTrailCount >= 2) {
          vFlown = uHelixTrail[uHelixTrailCount - 1].w;
          vec3 first = helixUnit(uHelixTrail[1].xyz - uHelixTrail[0].xyz);
          if (dot(first, first) > 0.5) vTrailAcross = helixAcross(first);
          // (include each turn of the path, even where the quarry has since left it.)
          for (int i = 0; i < 25; i++) {
            if (i >= uHelixTrailCount) break;
            vec3 p = transpose(vFrame) * (uHelixTrail[i].xyz - vHead);
            low = min(low, p - 23.0); high = max(high, p + 23.0);
          }
        }
        if (uHelixFx.z > 0.0 && uHelixFx.z < 1.67) {
          // (the dust has turned along the ground. Keep its full breadth when the star falls at a slant.)
          float rim = 1.36 * (4.0 + 23.0 * (1.0 - exp(-uHelixFx.z * 1.6)));
          vec3 up = vec3(vFrame[0].y, vFrame[1].y, vFrame[2].y);
          vec3 reach = rim * sqrt(max(vec3(0.0), 1.0 - up * up)) + 11.5 * abs(up);
          vec3 centre = transpose(vFrame) * (uHelixAt - vHead) + 10.0 * up;
          low = min(low, centre - reach); high = max(high, centre + reach);
        }
        vExtent = 0.5 * (high - low) + vec3(firmamentWindBound()); vOffset = 0.5 * (high + low);
        vSlab = position * vExtent + vOffset;
        vDepth = vec2(projectionMatrix[2].z, projectionMatrix[3].z);
        gl_Position = projectionMatrix * viewMatrix * vec4(vHead + vFrame * vSlab, 1.0);
      }`,
    fragmentShader: HELIX_VOLUME + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
      uniform float uCT;
      vec4 helixHash(vec4 n) {
        n = fract(n * 0.1031);
        n *= n + 33.33;
        return fract(n * (n + n));
      }
      float helixNoise(vec3 p) {
        vec3 f = fract(p); f *= f * (3.0 - 2.0 * f);
        vec4 n = dot(floor(p), vec3(1.0, 57.0, 113.0)) + vec4(0.0, 1.0, 57.0, 58.0);
        vec4 z = mix(helixHash(n), helixHash(n + 113.0), f.z);
        return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
      }
      float helixIntegral(float x) {
        float cap = clamp(x, -4.5, 4.5), sq = cap * cap;
        return sign(cap) * sqrt(max(0.0, 1.0 - exp(-sq * (1.2732395 + 0.147 * sq) / (1.0 + 0.147 * sq))));
      }
      // (the star's light is integrated only along the part of its limb that the eye can see.)
      vec2 helixLight(vec3 eye, vec3 ray, vec3 scale, float start, float end) {
        vec3 p = eye / scale, d = ray / scale;
        float speed = max(dot(d, d), 1e-8);
        float at = -dot(p, d) / speed;
        vec3 q = p + d * at;
        float rate = sqrt(1.5 * speed);
        float lit = 0.5 * (helixIntegral((end - at) * rate) - helixIntegral((start - at) * rate));
        return vec2(exp(-dot(q, q) * 1.5) * lit, clamp(at, start, end));
      }
      // (the dwarf has a sunlit face and a fine limb. Its four rays belong to the eye that beholds it.)
      vec4 dwarfLight(vec3 eye, vec3 ray, float radius, float start, float end, float time) {
        float at = -dot(eye, ray);
        vec3 closest = eye + ray * at;
        float r = length(closest) / radius, pixel = clamp(fwidth(r), 0.008, 0.55);
        float chord = sqrt(max(1.0 - r * r, 0.0));
        float halfDepth = radius * max(chord, 0.25 * pixel);
        float clear = clamp((min(at + halfDepth, end) - max(at - halfDepth, start)) /
                            max(0.001, 2.0 * halfDepth), 0.0, 1.0);
        float face = (1.0 - smoothstep(1.0 - 0.52 * pixel, 1.0 + 0.52 * pixel, r)) * clear;
        vec3 normal = closest / radius - ray * chord;
        float flame = 0.0;
        if (face > 0.0) {
          vec3 skin = normal * 3.7 + vec3(0.13 * time, 3.2, 1.9);
          float convection = helixNoise(skin);
          float cell = helixNoise(skin * 2.45 + vec3(convection * 1.28, 1.7, -0.07 * time));
          float lane = exp(-18.0 * abs(cell + 0.32 * convection - 0.62));
          flame = smoothstep(0.19, 0.96, 0.75 * chord + 0.40 * convection
                           + 0.19 * (cell - 0.5) - 0.24 * lane);
        }

        vec3 sight = helixUnit(mat3(viewMatrix) * (vFrame * eye));
        vec3 right = helixUnit(cross(abs(sight.y) < 0.99 ? vec3(0,1,0) : vec3(1,0,0), sight));
        vec3 offset = mat3(viewMatrix) * (vFrame * closest) / radius;
        vec2 p = vec2(dot(offset, right), dot(offset, cross(sight, right)));
        p = mat2(0.978, -0.208, 0.208, 0.978) * p;
        vec2 footprint = max(fwidth(p), vec2(0.008));
        vec2 width = sqrt(vec2(0.0090, 0.0144) + 0.23 * footprint * footprint);
        vec2 blade = exp(-0.80 * (p / width) * (p / width)) * vec2(0.095, 0.120) / width;
        vec2 reach = 1.0 - smoothstep(vec2(0.9), vec2(9.4, 6.7), abs(p));
        float glint = dot(blade.yx, reach * reach * vec2(1.0, 0.70)) * (1.0 - 0.66 * face);
        glint *= smoothstep(start - radius, start + radius, at) * smoothstep(-radius, radius, end - at);
        return vec4(face, flame, glint, clamp(at - halfDepth, start, end));
      }
      // (wind carries the faint veil ahead of the heavier knots. Two neighbouring folds catch different starlight.)
      vec4 helixDust(vec3 base, vec3 lamp, float bank, float warm, float radiance, float charge, float stride) {
        if (bank < 0.015) return vec4(0.0);
        float loft = helixNoise(base), drift = helixNoise(base * 0.65 + vec3(7.6, 3.1, -6.9));
        vec3 twisted = base + vec3(1.37 * drift, 1.17 * loft, 1.44 * loft - 0.66 * drift);
        vec3 pleats = 2.12 * twisted;
        float fold = helixNoise(pleats);
        float knurl = helixNoise(4.29 * twisted + vec3(1.66 * fold, -1.32 * drift, 1.8 * loft));
        float silk = helixNoise(8.70 * twisted + vec3(knurl, fold, 2.83));
        // The small folds give up their contrast when one step sees several of them.
        knurl = mix(knurl, 0.5, smoothstep(0.68, 1.75, stride * 0.83));
        silk = mix(silk, 0.5, smoothstep(0.62, 1.55, stride * 1.70));
        float weather = 0.45 * loft + 0.29 * fold + 0.18 * knurl + 0.08 * silk;
        float body = weather + 0.31 * bank;
        float heft = smoothstep(0.50, 0.79, body);
        float cleft = smoothstep(0.29, 0.73, 0.51 * fold + 0.31 * knurl + 0.18 * silk);
        float thread = smoothstep(0.34, 0.74, 0.60 * knurl + 0.40 * silk);
        float vapor = smoothstep(0.37, 0.63, body) * (0.25 + 0.75 * thread);
        float density = bank * (0.255 * heft * (0.15 + 0.85 * cleft) + 0.043 * vapor);
        if (density < 0.0007) return vec4(0.0);

        float sunward = helixNoise(base + 0.49 * lamp);
        float shadowFold = helixNoise(pleats + 0.76 * lamp);
        float relief = 0.89 * (loft - sunward) + 0.54 * (fold - shadowFold);
        float light = smoothstep(-0.19, 0.28, relief);
        float sun = light * (0.40 + 0.60 * cleft);
        float copper = smoothstep(0.29, 0.77, warm + 0.38 * (drift - 0.5) + 0.22 * (fold - 0.5));
        vec3 veil = mix(vec3(0.22, 0.42, 0.60), vec3(0.61, 0.36, 0.39), copper) * (0.48 + 0.61 * sun);
        vec3 ash = mix(vec3(0.023, 0.050, 0.15), vec3(0.176, 0.044, 0.048), copper);
        vec3 lit = mix(vec3(0.13, 0.41, 0.89), vec3(0.70, 0.19, 0.075), copper);
        float weight = smoothstep(0.018, 0.16, density);
        vec3 excited = mix(vec3(0.023, 0.34, 1.31), vec3(1.19, 0.21, 0.043), copper);
        vec3 gas = mix(veil, mix(ash, mix(lit, excited, charge), sun), weight);
        gas *= 1.0 - 0.40 * charge * weight * (1.0 - light);
        float seam = fold + 0.21 * (knurl - 0.5) + 0.09 * (silk - 0.5);
        float blue = (1.0 - smoothstep(0.021, 0.13, abs(seam - 0.49))) * (0.88 - 0.55 * copper);
        float ember = (1.0 - smoothstep(0.028, 0.135, abs(seam - 0.66))) * (0.24 + 0.76 * copper);
        float skin = (0.19 + 0.81 * thread) * (0.25 + 0.75 * light) * smoothstep(0.008, 0.11, density);
        // (only the raised lip goes cyan or gold; its lee keeps the colour of the colder dust.)
        float crest = smoothstep(0.44, 0.86, 0.56 * light + 0.44 * thread);
        vec3 azure = mix(vec3(0.042, 0.69, 1.60), mix(vec3(0.012, 0.44, 2.12), vec3(0.042, 1.51, 2.30), crest), charge);
        vec3 flame = mix(vec3(1.73, 0.48, 0.17), mix(vec3(2.29, 0.32, 0.055), vec3(2.55, 1.09, 0.10), crest), charge);
        gas += (azure * blue + flame * ember) * skin * radiance;
        return vec4(gas, density);
      }

      vec2 helixSpan(vec3 rel, vec3 ray, float bound) {
        float at = dot(rel, ray);
        vec3 side = rel - ray * at;
        float sq = bound * bound - dot(side, side);
        if (sq < 0.0) return vec2(1e8, -1e8);
        return at + vec2(-1.0, 1.0) * sqrt(sq);
      }
      // A ray has its own phase; no rank of neighbours sees the same thin fold at once.
      // The grains of light lie in the gas itself. Each bank has a breadth, a depth and a place
      // along the flight; its thickness along the sightline has a closed Gaussian integral.
      vec4 helixFold(vec3 local, vec3 flow, vec2 weather, float opening, float mass, float warmth,
                     float course, float along, float head, float time) {
        vec3 smoke = vec3((local.xy - 0.73 * flow.xy) * vec2(0.145, 0.16), 0.098 * course);
        smoke.xy += vec2(0.59 * weather.y, -0.67 * weather.x) * opening;
        smoke.z -= 0.22 * time + 0.38 * sin(0.34 * time + course * 0.064 + local.x * 0.09);
        vec3 lamp = helixUnit(vec3(-0.4, 0.51, -0.72));
        vec4 fold = helixDust(smoke + vec3(2.4, 8.6, -6.7), lamp, mass, warmth,
                              2.6 + 1.6 * along + 2.3 * head, 0.59 + 0.41 * along, 0.80);
        float billow = helixNoise(smoke * 0.68 + vec3(3.1, -2.7, 1.9));
        float curl = helixNoise(smoke * 1.25 + vec3(1.45 * billow, -0.67 * billow, 3.8));
        float cover = smoothstep(0.22, 0.80, 0.62 * billow + 0.38 * curl);
        float hue = smoothstep(0.18, 0.84, warmth + 0.28 * (billow - 0.50));
        vec3 broad = mix(vec3(0.085, 0.44, 1.25), vec3(1.61, 0.29, 0.097), hue);
        broad *= 0.31 + 0.97 * cover + 0.28 * head;
        broad += vec3(0.14, 0.08, 0.19) * (1.0 - hue) * smoothstep(0.36, 0.79, curl);
        return vec4(mix(broad, fold.rgb, 0.52), mix(mass * (0.045 + 0.088 * cover), fold.a, 0.44));
      }

      vec4 helixWake(vec3 ray, float start, float end, float age, float time, float landed, inout float front) {
        if (uHelixTrailCount < 2 || vFlown < 0.001) return vec4(0.0);
        int last = uHelixTrailCount - 1;
        vec3 tip = uHelixTrail[last].xyz, heading = helixUnit(tip - uHelixTrail[last - 1].xyz);
        tip += firmamentWind(tip);
        float opticalDepth = 0.0;
        vec3 emission = vec3(0.0);
        for (int j = 0; j < 24; j++) {
          if (j >= last) break;
          vec4 a = uHelixTrail[j], b = uHelixTrail[j + 1];
          float lengthAlong = b.w - a.w;
          if (lengthAlong < 0.0001) continue;
          float mark = 0.5 * (a.w + b.w), back = vFlown - mark;
          float opening = smoothstep(0.0, 29.0, back), along = mark / vFlown, head = exp(-back / 14.0);
          vec3 rest = 0.5 * (a.xyz + b.xyz);
          float life = max(1.0 - smoothstep(0.09, 1.36, age - 0.34 * along), 0.94 * uHelixAfterwake)
                     * firmamentLight(rest);
          if (life < 0.002) continue;
          vec2 weather = helixWind(-mark, time);
          vec3 flow = helixFlow(weather, opening, age);
          vec4 lobes = helixBanks(weather);
          vec3 tangent = helixUnit(b.xyz - a.xyz), side = helixSide(vTrailAcross, tangent);
          mat3 basis = mat3(side, cross(tangent, side), tangent);
          vec3 sight = transpose(basis) * ray;
          vec3 eye = transpose(basis) * (cameraPosition - (rest + firmamentWind(rest)));
          float axial = 0.96 * clamp(lengthAlong, 2.0, 5.4);
          for (int lobe = 0; lobe < 2; lobe++) {
            float right = float(lobe);
            vec2 centre = mix(lobes.xy, lobes.zw, right) * flow.z + flow.xy;
            vec3 scale = vec3(flow.z * mix(vec2(1.06, 0.79), vec2(0.79, 0.98), right), axial);
            vec3 ro = (eye - vec3(centre, 0.0)) / scale, rd = sight / scale;
            float variance = max(dot(rd, rd), 1e-6);
            float nearest = -dot(ro, rd) / variance;
            vec3 offset = ro + rd * nearest;
            float radius2 = dot(offset, offset);
            if (radius2 > 8.5) continue;
            float sigma = inversesqrt(variance);
            float near = max(start, nearest - 2.9 * sigma), far = min(end, nearest + 2.9 * sigma);
            if (far <= near) continue;
            float interval = 0.5 * (helixIntegral((far - nearest) / sigma) - helixIntegral((near - nearest) / sigma));
            float column = sigma * exp(-radius2) * interval * lengthAlong / axial * life;
            vec3 at = cameraPosition + ray * clamp(nearest, near, far) - uHelixAt;
            float figure = smoothstep(0.55, 3.2, max(length(at.xz), 0.70 * abs(at.y - 0.8)));
            column *= smoothstep(3.0, 11.5, nearest) * mix(1.0, figure, landed);
            float mass = 0.51 + 0.49 * exp(-0.53 * radius2);
            float optical = 0.0;
            // Take the colour of the closest fold and the dust on either side of it.
            for (int fold = 0; fold < 3; fold++) {
              float d = clamp(nearest + float(fold - 1) * 0.91 * sigma, near, far);
              vec3 local = eye + sight * d;
              float warmth = smoothstep(-0.74, 0.85, (local.x - flow.x) / flow.z + 0.35 * right);
              vec4 gas = helixFold(local, flow, weather, opening, mass, warmth, -(mark + local.z), along, head, time);
              float beyond = dot(cameraPosition + ray * d - tip, heading);
              float cap = 1.0 - smoothstep(-0.4, 1.9, beyond);
              float weight = (fold == 1 ? 0.5 : 0.25) * column * cap * gas.a;
              optical += weight;
              emission += weight * gas.rgb;
            }
            opticalDepth += optical;
            if (optical > 0.006) front = min(front, mix(near, far, 0.3));
          }
        }
        float opacity = 1.0 - exp(-opticalDepth);
        return vec4(emission * (opacity / max(opticalDepth, 1e-5)), opacity);
      }
      vec4 helixEjecta(vec3 at, float extent, float age, float stride) {
        float radius = length(at.xz);
        if (radius > extent * 1.36 || at.y < -1.4 || at.y > 21.0) return vec4(0.0);
        vec2 bearing = vFrame[2].xz;
        bearing = dot(bearing, bearing) > 1e-5 ? normalize(bearing) : vec2(0.0, 1.0);
        vec2 flank = vec2(-bearing.y, bearing.x);
        vec2 ground = vec2(dot(at.xz, bearing), dot(at.xz, flank));
        vec2 u = ground / extent;
        float rise = 1.0 - exp(-1.7 * age);
        float curl = sin(4.0 * u.x - 2.2 * u.y + 0.60 * age);
        // (the downrush rolls into three banks. Their lips climb at different rates, leaving open air between.)
        vec2 forward = (u - vec2(0.55, -0.12 + 0.10 * curl)) * vec2(1.70, 3.12);
        vec2 farWing = (u - vec2(0.06, 0.61)) * vec2(2.72, 1.98);
        vec2 lee = (u - vec2(-0.52, -0.38)) * vec2(2.55, 2.22);
        float high = (at.y - 1.38 - rise * (3.3 + 3.8 * u.x)) / (1.67 + 2.92 * rise);
        float low = (at.y - 0.92 - rise * (2.53 + 1.29 * curl)) / (1.39 + 2.27 * rise);
        float sail = (at.y - 1.05 - rise * (5.4 - 2.7 * u.x)) / (1.71 + 3.24 * rise);
        float bankA = exp(-1.21 * (dot(forward, forward) + high * high));
        float bankB = exp(-1.32 * (dot(farWing, farWing) + low * low));
        float bankC = exp(-1.25 * (dot(lee, lee) + sail * sail));
        float bank = min(1.0, bankA + bankB + bankC);
        bank *= smoothstep(-1.4, 0.55, at.y) * (1.0 - smoothstep(1.12, 1.36, radius / extent));
        vec2 stream = ground / max(radius, 1.1);
        vec2 shear = vec2(-stream.y, stream.x) * (0.87 * curl + 0.24 * at.y);
        vec2 carried = (ground - stream * (0.34 * extent) - shear * rise) / (1.0 + 0.32 * rise);
        vec3 fumes = vec3(carried * vec2(0.22, 0.25), (at.y - 3.5 * rise) * 0.31);
        float hot = (bankA + 0.38 * bankC) / max(bankA + bankB + bankC, 1e-5);
        return helixDust(fumes + vec3(3.6, 1.7, 9.3), helixUnit(vec3(-0.44 * stream, 0.74)), bank, hot, 1.12 + 0.87 * (1.0 - rise), 0.0, stride);
      }
      void main() {
        float energy = clamp(max(uHelixFx.y, uHelixAfterwake), 0.0, 1.18);
        if (energy < 0.004) discard;
        float travel = uHelixFx.x, age = uHelixFx.z, time = uCT;
        vec3 eye = transpose(vFrame) * (cameraPosition - vHead);
        vec3 ray = helixUnit(vSlab - eye);
        vec3 inv = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) / max(abs(ray), vec3(1e-5));
        vec3 lo = (vOffset - vExtent - eye) * inv, hi = (vOffset + vExtent - eye) * inv;
        vec3 nearSide = min(lo, hi), farSide = max(lo, hi);
        float start = max(0.20, max(nearSide.x, max(nearSide.y, nearSide.z)));
        float end = min(gasOpaqueDistance(vFrame * ray), min(farSide.x, min(farSide.y, farSide.z)));
        if (end <= start) discard;
        vec3 worldRay = vFrame * ray;
        float landed = smoothstep(0.86, 1.0, travel);
        float after = smoothstep(0.0, 0.13, age) * (1.0 - smoothstep(0.77, 1.67, age));
        float spread = 4.0 + 23.0 * (1.0 - exp(-age * 1.6));
        float front = end;
        vec4 acc = helixWake(worldRay, start, end, age, time, landed, front);
        if (after > 0.001) {
          vec2 blast = helixSpan(uHelixAt - cameraPosition + vec3(0.0, 10.0, 0.0), worldRay, length(vec2(1.36 * spread, 11.5)));
          float near = max(start, blast.x), far = min(end, blast.y);
          if (far > near) {
            float stride = (far - near) / 32.0;
            vec4 ejecta = vec4(0.0);
            for (int i = 0; i < 32; i++) {
              float d = near + (float(i) + 0.5) * stride;
              vec3 p = cameraPosition + worldRay * d - uHelixAt;
              vec4 gas = helixEjecta(p, spread, age, stride);
              float mask = smoothstep(0.55, 3.2, max(length(p.xz), abs(p.y - 0.8) * 0.70)) * smoothstep(3.0, 11.5, d);
              float opacity = (1.0 - exp(-stride * after * gas.a * mask)) * (1.0 - ejecta.a);
              ejecta += vec4(gas.rgb, 1.0) * opacity;
              if (opacity > 0.003) front = min(front, d);
            }
            acc = ejecta + (1.0 - ejecta.a) * acc;
          }
        }

        float burst = smoothstep(0.0, 0.058, age) * (1.0 - smoothstep(0.078, 0.32, age));
        float starLife = 1.0 - smoothstep(0.055, 0.51, age);
        if (starLife > 0.001) {
          vec3 starEye = eye - transpose(vFrame) * vec3(0.0, landed * (1.8 + 4.2 * age), 0.0);
          float pulse = 0.96 + 0.07 * sin(time * 6.1) + 0.028 * sin(time * 13.7);
          float size = (0.58 + 0.54 * energy + 0.66 * burst) * pulse;
          vec4 dwarf = dwarfLight(starEye, ray, 1.28 * size, start, end, time);
          float corona = helixLight(starEye, ray, vec3(2.85, 3.05, 4.25) * size, start, end).x;
          float light = (0.96 * dwarf.x + 0.75 * dwarf.z + 0.18 * corona) * starLife;
          light *= smoothstep(4.4, 13.5, dwarf.w) * mix(1.0, 0.63 + 0.29 * burst, landed);
          light = min(0.98, light);
          if (light > 0.003) {
            vec3 photosphere = mix(vec3(0.12, 0.32, 0.95), vec3(0.65, 0.86, 1.19), dwarf.y);
            photosphere += vec3(4.63, 3.78, 2.71) * smoothstep(0.58, 0.99, dwarf.y);
            vec3 whiteHot = mix(vec3(0.23, 0.64, 1.85), photosphere, dwarf.x)
                         + vec3(2.35, 2.21, 1.87) * dwarf.z * (1.0 - dwarf.x) + vec3(0.83, 0.36, 0.12) * burst;
            float behind = smoothstep(-1.75, 4.5, dwarf.w - front);
            float throughGas = behind * mix(0.84, 0.38, dwarf.x);
            acc.rgb = acc.rgb * (1.0 - light * (1.0 - behind)) + whiteHot * light * (1.0 - throughGas * acc.a);
            acc.a += light * (1.0 - acc.a);
            front = min(front, dwarf.w);
          }
        }
        float alpha = min(0.86, acc.a * energy);
        if (alpha < 0.004) discard;
        gl_FragDepth = marchDepth(vHead + vFrame * (eye + ray * front), vDepth);
        gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-5), alpha);
      }`,
  }));
  helix.name = 'Firmament Helix strike'; helix.frustumCulled = false; helix.renderOrder = 8; helix.visible = false; scene.add(helix);
  const helixStars = createHelixTrailStars(scene, uniforms);

  // (each finger is a bent spine wrapped in dust; its bounds only tell the ray where it may meet the cloud)
  const pillarGeo = new THREE.InstancedBufferGeometry(), pillarBounds = new THREE.BoxGeometry(2, 2, 2);
  pillarGeo.setIndex(pillarBounds.index);
  pillarGeo.setAttribute('position', pillarBounds.getAttribute('position'));
  const fingers = new Float32Array([
    -1.17, 9.4, 18.0, 2.85, -0.34, 10.6, 24.5, 3.34, 0.49, 10.1, 21.3, 3.02, 1.30, 8.7, 15.8, 2.46, 2.74, 7.6, 12.9, 2.92,
  ]);
  pillarGeo.setAttribute('aFinger', new THREE.InstancedBufferAttribute(fingers, 4));
  pillarGeo.instanceCount = fingers.length / 4;
  const PILLAR_TAPER = /* glsl */ `
    const vec4 SPINE_CUTS = vec4(0.30, 0.44, 0.65, 0.78);
    float taper(float section, float seed) {
      float billow = 0.78 + 0.27 * (1.0 - section) + 0.12 * sin(section * 18.0 + seed);
      return billow * mix(1.0, 0.72, smoothstep(0.76, 1.0, section));
    }
    float widthAtRise(float rise) {
      return mix(0.36, 1.0, smoothstep(0.05, 0.86, rise));
    }
  `;
  const PILLAR_CURVES = AIR + GROUND_Y + /* glsl */ `
      uniform vec4 uPillarsAt; uniform vec3 uPillarsFx; uniform float uWater, uCT;
      attribute vec4 aFinger;
      vec3 link(vec3 inward, float lengthAlong, float angle) {
        return lengthAlong * (inward * sin(angle) + vec3(0.0, cos(angle), 0.0));
      }
      float spine(out vec3 a, out vec3 b, out vec3 c, out vec3 d, out vec3 e, out vec3 f) {
        float seed = aFinger.x, bearing = seed + uPillarsAt.w, thumb = step(2.0, seed);
        float lag = 0.125 * (sin(seed * 1.7) + 1.0);
        float rise = smoothstep(lag, 0.90 + 0.10 * fract(seed * 2.61), uPillarsFx.x);
        // (the short finger goes first, and the thumb waits across from all the others)
        float delay = mix(clamp((aFinger.z - 15.8) * 0.021, 0.0, 0.19), 0.32, thumb);
        float close = clamp((uPillarsFx.y - delay) / (1.0 - delay), 0.0, 1.0);
        a = uPillarsAt.xyz + vec3(sin(bearing), 0.0, cos(bearing)) * aFinger.y;
        a.y = max(gY(a.xz), uWater) - 1.35;

        float reach = max(0.09, (aFinger.z + 0.45) * rise * (0.81 + 0.19 * rise));
        float l1 = reach * mix(0.37, 0.29, thumb), l2 = reach * mix(0.35, 0.40, thumb), l3 = reach - l1 - l2;
        float rootAngle = mix(0.22, 0.32, thumb);
        float tipRad = 1.72 + 0.42 * sin(seed * 2.2) + 0.44 * thumb;
        float tipHeight = clamp(uPillarsAt.y - a.y + 1.3 + 0.52 * cos(seed * 1.6) - 0.42 * thumb, 2.1, 2.1 + reach * 0.62);
        vec2 goal = vec2(aFinger.y - tipRad, tipHeight) - l1 * vec2(sin(rootAngle), cos(rootAngle));
        float bendReach = clamp(length(goal), abs(l2 - l3) + 1e-4, l2 + l3 - 1e-4);
        float bendAngle = atan(goal.x, abs(goal.y) < 1e-5 ? 1e-5 : goal.y)
                        - acos(clamp((bendReach * bendReach + l2 * l2 - l3 * l3) / (2.0 * l2 * bendReach), -1.0, 1.0));
        float hookAngle = acos(clamp((bendReach * bendReach - l2 * l2 - l3 * l3) / (2.0 * l2 * l3), -1.0, 1.0));

        // (the first joint leans, the second folds about it, and only then does the end hook towards the palm)
        float sway = sin(uCT * 1.46 + seed * 2.5);
        float turn = bearing + (0.34 * sin(seed * 2.1) + 0.13 * sway) * (1.0 - close);
        vec3 inward = -vec3(sin(turn), 0.0, cos(turn));
        float first = mix(-0.09 + 0.07 * sway, rootAngle, min(close * 1.2, 1.0));
        float second = first + mix(0.14 + 0.12 * sin(rise * 4.8 + seed), bendAngle - rootAngle, close);
        float last = second + mix(0.08 * sin(uCT * 1.1 - seed * 2.4) - 0.06, hookAngle, clamp((close - 0.28) / 0.72, 0.0, 1.0));
        vec3 knuckle = a + link(inward, l1, first);
        vec3 bend = knuckle + link(inward, l2, second);
        f = bend + link(inward, l3, last);
        // (round both joints through the dust, whilst keeping the straight parts of the three bones)
        b = mix(knuckle, a, 0.19); c = mix(knuckle, bend, 0.19);
        d = mix(bend, knuckle, 0.20); e = mix(bend, f, 0.20);
        return rise;
      }
  `;
  const pillars = new THREE.Mesh(pillarGeo, new THREE.ShaderMaterial({
    ...OVER, side: THREE.BackSide, uniforms,
    vertexShader: PILLAR_CURVES + PILLAR_TAPER + FIRMAMENT_RETURN + /* glsl */ `
      varying vec3 vBound;
      flat varying vec3 vA, vB, vC, vD, vE, vF, vCenter, vExtent;
      flat varying vec4 vField;
      flat varying vec2 vGrowth;
      void main() {
        float rise = spine(vA, vB, vC, vD, vE, vF);
        float width = aFinger.w * widthAtRise(rise);
        vec3 low = min(min(vA, vB), min(min(vC, vD), min(vE, vF)));
        vec3 high = max(max(vA, vB), max(max(vC, vD), max(vE, vF)));
        vCenter = (low + high) * 0.5; vExtent = (high - low) * 0.5 + width * 1.88 + vec3(firmamentWindBound());
        vBound = vCenter + vExtent * position;
        vField = vec4(aFinger.x, width, projectionMatrix[2].z, projectionMatrix[3].z);
        vGrowth = vec2(rise, max(2.4, aFinger.z * rise * 0.44));
        gl_Position = projectionMatrix * viewMatrix * vec4(vBound, 1.0);
      }`,
    fragmentShader: PILLAR_TAPER + PILLAR_PALETTE + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
      uniform vec3 uPillarsFx; uniform float uCT;
      varying vec3 vBound; flat varying vec3 vA, vB, vC, vD, vE, vF, vCenter, vExtent;
      flat varying vec4 vField;
      flat varying vec2 vGrowth;
      void nearest(vec3 p, vec3 a, vec3 b, float low, float high, inout float best, inout float section, inout vec3 off) {
        vec3 ab = b - a, rel = p - a;
        float u = clamp(dot(rel, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
        vec3 q = rel - ab * u;
        float sd = dot(q, q);
        if (sd < best) { best = sd; section = mix(low, high, u); off = q; }
      }
      vec4 lattice(vec4 n) {
        n = fract(n * 0.1031);
        n *= n + 33.33;
        return fract(n * (n + n));
      }
      float dustNoise(vec3 p) {
        vec3 u = fract(p); u = u * u * (3.0 - 2.0 * u);
        float k = dot(floor(p), vec3(1.0, 57.0, 113.0));
        vec4 n = vec4(0.0, 1.0, 57.0, 58.0) + k;
        vec4 f = mix(lattice(n), lattice(n + 113.0), u.z);
        return mix(mix(f.x, f.y, u.x), mix(f.z, f.w, u.x), u.y);
      }
      void main() {
        vec3 eye = cameraPosition - vCenter;
        vec3 ray = normalize(vBound - cameraPosition + vec3(1e-6));
        vec3 inv = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) / max(abs(ray), vec3(1e-5));
        vec3 lo = (-vExtent - eye) * inv, hi = (vExtent - eye) * inv;
        vec3 nearSide = min(lo, hi), farSide = max(lo, hi);
        float start = max(0.17, max(nearSide.x, max(nearSide.y, nearSide.z)));
        float end = min(gasOpaqueDistance(ray), min(farSide.x, min(farSide.y, farSide.z)));
        if (end <= start) discard;
        float stride = (end - start) / 22.0;
        vec4 acc = vec4(0.0);
        float front = end;
        vec3 salt = vec3(vField.x * 11.6, 1.9 - uCT * 0.22, vField.x * 5.8);
        for (int i = 0; i < 22; i++) {
          float dist = start + stride * (float(i) + 0.5);
          vec3 blown = cameraPosition + ray * dist;
          vec3 point = firmamentWindSource(blown);
          float best = 1e9, section = 0.0; vec3 off = vec3(0.0);
          nearest(point, vA, vB, 0.0, SPINE_CUTS.x, best, section, off);
          nearest(point, vB, vC, SPINE_CUTS.x, SPINE_CUTS.y, best, section, off);
          nearest(point, vC, vD, SPINE_CUTS.y, SPINE_CUTS.z, best, section, off);
          nearest(point, vD, vE, SPINE_CUTS.z, SPINE_CUTS.w, best, section, off);
          nearest(point, vE, vF, SPINE_CUTS.w, 1.0, best, section, off);
          float width = vField.y * taper(section, vField.x);
          float r = sqrt(best) / max(width, 1e-5);
          if (r > 1.63) continue;
          vec3 q = vec3(off.x * 0.75, section * vGrowth.y + off.y * 0.34, off.z * 0.75) + salt;
          float billow = dustNoise(q * 0.61);
          float curl = dustNoise(q * 1.48 + vec3(billow * 2.8, 2.9, 0.0));
          float grain = dustNoise(q * 3.17 + vec3(0.0, curl * 2.9, billow * 3.0));
          float fold = r + 0.72 * (0.52 - billow) + 0.42 * (0.50 - curl) + 0.22 * (0.50 - grain);
          float packed = 1.0 - smoothstep(0.58, 1.02, fold);
          float threads = smoothstep(0.38, 0.77, curl * 0.70 + grain * 0.30);
          float lip = exp(-12.0 * abs(fold - 0.84));
          float drifting = (1.0 - smoothstep(0.89, 1.58, fold)) * (0.047 + 0.25 * threads);
          float lit = 0.5 + 0.5 * dot(off / max(sqrt(best), 1e-5), vec3(-0.49, 0.72, -0.49));
          float knots = smoothstep(0.29, 0.72, billow * 0.71 + curl * 0.22 + grain * 0.07);
          float formed = smoothstep(0.06, 0.55, vGrowth.x) * (1.0 - smoothstep(0.48, 0.99, section) * (1.0 - vGrowth.x));
          float anchored = smoothstep(vA.y + 0.55, vA.y + 2.35, blown.y);
          float density = ((packed * mix(0.13, 0.88, knots) + 0.31 * lip * threads) * formed + drifting)
                          * smoothstep(1.6, 5.0, dist) * anchored * firmamentLight(point);
          float a = (1.0 - exp(-stride * density)) * (1.0 - acc.a);
          vec3 colour = pillarGasColour(billow, curl, grain, packed, lip, threads, lit, uPillarsFx.y);
          if (acc.a < 0.047) front = dist;
          acc += vec4(colour * a, a);
          if (acc.a > 0.98) break;
        }
        float alpha = acc.a * uPillarsFx.z;
        if (alpha < 0.004) discard;
        gl_FragDepth = marchDepth(cameraPosition + ray * front, vField.zw);
        gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-5), alpha);
      }`,
  }));
  pillars.name = 'Pillars of Creation'; pillars.frustumCulled = false; pillars.renderOrder = 12; pillars.visible = false; scene.add(pillars);

  // (three shoals of young stars lie within each finger, and go with their gas when it is folded in)
  const grainsPerFinger = 24, grains = grainsPerFinger * pillarGeo.instanceCount;
  const places = new Float32Array(grains * 3), lamps = new Float32Array(grains * 2), roots = new Float32Array(grains * 4);
  let seed = 894351;
  const grainRand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < grains; i++) {
    const finger = Math.floor(i / grainsPerFinger), knot = i % 3, angle = grainRand() * 6.2831853;
    const radius = 0.17 + 0.56 * Math.sqrt(grainRand()) * grainRand(), loosen = grainRand();
    const along = 0.29 + 0.28 * knot + 0.046 * Math.sin(finger * 4.3 + knot) + (loosen - 0.5) * 0.11;
    places.set([along, radius * Math.cos(angle), radius * Math.sin(angle)], i * 3);
    lamps.set([0.048 + 0.24 * grainRand() * grainRand(), grainRand()], i * 2);
    roots.set(fingers.subarray(finger * 4, finger * 4 + 4), i * 4);
  }
  const clusterGeo = new THREE.BufferGeometry();
  clusterGeo.setAttribute('position', new THREE.BufferAttribute(places, 3));
  clusterGeo.setAttribute('aStar', new THREE.BufferAttribute(lamps, 2));
  clusterGeo.setAttribute('aFinger', new THREE.BufferAttribute(roots, 4));
  const pillarStars = new THREE.Points(clusterGeo, new THREE.ShaderMaterial({
    ...ADD, uniforms,
    vertexShader: PILLAR_CURVES + PILLAR_TAPER + FIRMAMENT_RETURN + /* glsl */ `
      uniform float uPx; uniform vec3 uPillarsLights;
      attribute vec2 aStar; varying vec4 vStar;
      void main() {
        vec3 a, b, c, d, e, f;
        float rise = spine(a, b, c, d, e, f), u = position.x, seed = aStar.y;
        // (each light lies on the same section of the spine as the dust, with its bearing kept as the finger folds)
        vec3 lower, upper;
        vec2 span;
        if (u < SPINE_CUTS.x) { lower = a; upper = b; span = vec2(0.0, SPINE_CUTS.x); }
        else if (u < SPINE_CUTS.y) { lower = b; upper = c; span = SPINE_CUTS.xy; }
        else if (u < SPINE_CUTS.z) { lower = c; upper = d; span = SPINE_CUTS.yz; }
        else if (u < SPINE_CUTS.w) { lower = d; upper = e; span = SPINE_CUTS.zw; }
        else { lower = e; upper = f; span = vec2(SPINE_CUTS.w, 1.0); }
        vec3 p = mix(lower, upper, (u - span.x) / (span.y - span.x));
        vec3 axis = normalize(upper - lower + vec3(1e-5));
        float turn = aFinger.x + uPillarsAt.w;
        vec3 flank = vec3(cos(turn), 0.0, -sin(turn));
        vec3 lat = normalize(flank - axis * dot(flank, axis) + vec3(1e-5));
        vec3 across = cross(axis, lat);
        float radius = aFinger.w * taper(u, aFinger.x) * widthAtRise(rise);
        p += (lat * position.y + across * position.z) * radius;

        // (each light turns in from the loose dust until it is caught in the finger)
        vec3 outward = vec3(sin(turn), 0.0, cos(turn));
        float salt = fract(seed * 19.47), grain = fract(seed * 52.13);
        float gathered = smoothstep(0.18 * salt + 0.08 * u, 0.74 + 0.26 * grain, uPillarsLights.x);
        float loose = 1.0 - gathered;
        float spiral = seed * 6.2831853 + gathered * (2.05 + grain * 0.96) + uCT * 0.53 * loose;
        vec3 waiting = a + vec3(0.0, 2.9 + aFinger.z * u * (0.50 + 0.51 * grain), 0.0);
        vec3 orbit = outward * (1.6 + 0.82 * cos(spiral)) + flank * sin(spiral);
        p = mix(waiting, p, gathered) + orbit * (3.15 + 4.65 * salt) * loose;
        p.y += sin(spiral + seed * 3.8) * (1.1 + 1.4 * grain) * loose;

        // (at the last, they loosen from the curled fingers and fare out once more)
        float peel = smoothstep((1.0 - u) * 0.16 + 0.27 * grain, 0.78 + 0.22 * salt, uPillarsLights.y);
        float curl = peel * (1.2 + 1.36 * grain) + seed * 6.2831853;
        vec3 stream = outward * (0.58 + 0.32 * cos(curl)) + flank * (0.92 * sin(curl));
        p += stream * peel * (7.2 + 8.8 * salt);
        p.y += peel * (2.4 + 7.3 * grain) + sin(peel * 3.14159265) * 2.1;

        vec4 eye = viewMatrix * vec4(p + firmamentWind(p), 1.0);
        gl_Position = projectionMatrix * eye;
        float pixels = uPx * (0.084 + 1.08 * aStar.x) / max(-eye.z, 0.45);
        gl_PointSize = clamp(pixels, 2.35, 13.0);
        float beat = 0.5 + 0.5 * sin(uCT * (3.15 + 4.35 * seed) + seed * 67.0);
        float wink = smoothstep(0.73, 1.0, beat);
        float born = smoothstep(0.23 + u * 0.36, 0.57 + u * 0.32, rise);
        float breath = mix(0.50 + 0.23 * grain, born, gathered) * (1.0 - 0.65 * smoothstep(0.30, 0.98, peel));
        breath *= (1.0 - smoothstep(0.76, 1.0, uPillarsLights.y)) * firmamentLight(p);
        vStar = vec4(seed, aStar.x, min(1.0, pixels * 0.65) * breath * smoothstep(2.0, 6.0, -eye.z), wink);
      }`,
    fragmentShader: PILLAR_PALETTE + /* glsl */ `
      uniform vec3 uPillarsLights; varying vec4 vStar;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0); float r = dot(p, p);
        float core = exp(-8.0 * r);
        float rays = exp(-p.x * 16.0 - p.y * 3.1) + exp(-p.y * 16.0 - p.x * 3.1);
        float flash = vStar.w * smoothstep(0.115, 0.24, vStar.y);
        float glow = (core * (0.16 + 0.58 * vStar.w) + 0.54 * rays * flash) * (1.0 - smoothstep(0.32, 1.0, r));
        vec3 hue = pillarStarHue(vStar.x);
        gl_FragColor = vec4(hue, glow * vStar.z * uPillarsLights.z * 0.78);
      }`,
  }));
  pillarStars.name = 'Pillars of Creation star clusters'; pillarStars.frustumCulled = false; pillarStars.renderOrder = 13;
  pillarStars.visible = false; scene.add(pillarStars);

  // (from the bright waist of the star, two uneven clouds are blown out and rend at their edges as they cool)
  const BUTTERFLY = /* glsl */ `
    uniform vec4 uButterflyAt; uniform vec2 uButterflyFx;
    mat3 butterflyTurn() {
      float a = uButterflyAt.w;
      vec3 side = vec3(cos(a), 0.0, -sin(a)), up = vec3(0.0, 1.0, 0.0);
      const float c = 0.9781476, s = 0.2079117;
      return mat3(side * c + up * s, up * c - side * s, vec3(sin(a), 0.0, cos(a)));
    }
    const vec3 BUTTERFLY_SIZE = vec3(24.4, 13.8, 15.4);
    vec3 butterflyProxy(vec3 size) {
      return size * vec3(1.16, 1.50, 1.24);
    }
  `;
  const WING_FIELD = /* glsl */ `
      vec4 nebulaHash(vec4 n) {
        n = fract(n * 0.1031);
        n *= n + 33.33;
        return fract(n * (n + n));
      }
      float nebulaNoise(vec3 p) {
        vec3 u = fract(p); u *= u * (3.0 - 2.0 * u);
        float n = dot(floor(p), vec3(1.0, 57.0, 113.0));
        vec4 corners = n + vec4(0.0, 1.0, 57.0, 58.0);
        vec4 f = mix(nebulaHash(corners), nebulaHash(corners + 113.0), u.z);
        return mix(mix(f.x, f.y, u.x), mix(f.z, f.w, u.x), u.y);
      }
      vec2 wingSpine(float s, float side) {
        return vec2((0.26 + 0.11 * side) * s + 0.29 * s * s + 0.086 * sin(s * 6.9 + side * 1.8) * s,
                    s * (0.18 * sin(s * 4.9 + side * 1.8) + (2.0 * side - 1.0) * (0.14 + 0.22 * s)));
      }
      // (three different plumes occupy each wing. Their cross-sections turn as they get farther from the heart.)
      mat2 wingTwist(float s, float side) {
        float twist = (0.37 + 0.61 * s) * sin(5.2 * s + 1.9 * side);
        float c = cos(twist), s0 = sin(twist);
        return mat2(c, s0, -s0, c);
      }
      void wingLobes(float s, float side, out vec2 spread, out vec4 crown, out vec4 wake) {
        float flare = smoothstep(0.015, 0.48, s) * (1.0 - 0.92 * smoothstep(0.61 + 0.09 * side, 1.02, s));
        float swell = 0.90 + 0.10 * cos(s * 12.3 + side * 1.7);
        spread = vec2(0.067, 0.087) + flare * swell * mix(vec2(0.36, 0.45), vec2(0.46, 0.39), side);
        float split = smoothstep(0.15, 0.60, s), turn = 2.0 * side - 1.0;
        crown.xy = vec2(0.26 + 0.064 * sin(9.1 * s + side), 0.49 * turn) * split;
        wake.xy = vec2(-0.15 + 0.12 * sin(11.0 * s + 2.3 * side), -0.51 * turn) * split;
        float plume = smoothstep(0.12, 0.58, s) * (1.0 - 0.95 * smoothstep(0.71, 1.03, s));
        crown.zw = vec2(0.066, 0.056) + vec2(0.27, 0.235) * plume;
        wake.zw = vec2(0.044, 0.075) + vec2(0.21, 0.29) * plume;
      }
      float wingFront(float t, float side) {
        return 0.11 + 0.97 * smoothstep(0.006 + 0.025 * side, 0.40 + 0.033 * side, t);
      }
      float wingVeil(float s, float t, float grain) {
        float holds = smoothstep(0.13, 0.83, s + 0.09 * (grain - 0.5));
        return 1.0 - smoothstep(mix(0.46, 0.68, holds), mix(0.67, 1.01, holds), t + 0.055 * (grain - 0.5));
      }
      vec3 wingCloud(vec3 q, float s, float side, float t) {
        return vec3(6.1 * s - 1.23 * t, 6.0 * q.y + 3.8 * side, 7.8 * q.z + 7.3 * side);
      }
  `;
  const butterfly = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    ...OVER, side: THREE.BackSide, uniforms,
    vertexShader: BUTTERFLY + FIRMAMENT_RETURN + /* glsl */ `
      varying vec3 vBound; flat varying vec2 vDepth;
      void main() {
        vBound = position * (butterflyProxy(BUTTERFLY_SIZE) + vec3(firmamentWindBound()));
        vDepth = vec2(projectionMatrix[2].z, projectionMatrix[3].z);
        gl_Position = projectionMatrix * viewMatrix * vec4(uButterflyAt.xyz + butterflyTurn() * vBound, 1.0);
      }`,
    fragmentShader: AIR + GROUND_Y + BUTTERFLY + WING_FIELD + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
      uniform float uWater; varying vec3 vBound; flat varying vec2 vDepth;
      void main() {
        if (uButterflyFx.y < 0.004) discard;
        mat3 turn = butterflyTurn();
        vec3 size = BUTTERFLY_SIZE;
        vec3 proxy = butterflyProxy(size) + vec3(firmamentWindBound());
        vec3 eye = transpose(turn) * (cameraPosition - uButterflyAt.xyz);
        vec3 delta = vBound - eye;
        vec3 ray = delta * inversesqrt(max(dot(delta, delta), 1e-8));
        vec3 inv = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) / max(abs(ray), vec3(1e-5));
        vec3 lo = (-proxy - eye) * inv, hi = (proxy - eye) * inv;
        vec3 nearSide = min(lo, hi), farSide = max(lo, hi);
        float start = max(0.18, max(nearSide.x, max(nearSide.y, nearSide.z)));
        float opaque = gasOpaqueDistance(turn * ray);
        float farEdge = min(farSide.x, min(farSide.y, farSide.z));
        float end = min(opaque, farEdge);
        if (end <= start) discard;
        // The dust is sampled on the same planes on either side of a branch, a stone, or the figure.
        vec3 sight = -vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
        float facing = max(0.15, dot(turn * ray, sight));
        float spacing = max(0.35, (farEdge - start) * facing / 126.0);
        float stride = spacing / facing;
        float axis = dot(cameraPosition - uButterflyAt.xyz, sight) / spacing;
        float cell = (floor(axis + start / stride) - axis) * stride;
        float scatter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float t = uButterflyFx.x;
        float floorY = min(uButterflyAt.y - 0.45, max(gY(uButterflyAt.xz), uWater));
        float swell = smoothstep(0.01, 0.25, t);
        float unravel = smoothstep(0.46, 0.97, t);
        float fade = uButterflyFx.y * mix(0.63, 1.0, swell);
        vec4 acc = vec4(0.0);
        float front = end;
        for (int i = 0; i < 128; i++) {
          float left = cell + float(i) * stride;
          if (left >= end) break;
          float lower = max(left, start), segment = min(end, left + stride) - lower;
          if (segment <= 0.0) continue;
          float dist = lower + segment * (0.32 + 0.36 * scatter);
          vec3 current = eye + ray * dist;
          vec3 world = uButterflyAt.xyz + turn * current;
          vec3 point = current + transpose(turn) * (firmamentWindSource(world) - world);
          vec3 q = point / size;
          float side = step(0.0, q.x), s = abs(q.x) * mix(0.94, 1.045, side);
          vec2 section = wingTwist(s, side) * (q.yz - wingSpine(s, side)), spread;
          vec4 crown, wake;
          wingLobes(s, side, spread, crown, wake);
          vec3 folds = vec3(length(section / spread), length((section - crown.xy) / crown.zw), length((section - wake.xy) / wake.zw));
          float nearest = min(folds.x, min(folds.y, folds.z));
          float approach = wingFront(t, side) - s;
          vec3 waist = (point - vec3(0.0, 0.95, 0.0)) * vec3(0.56, 1.85, 1.4);
          float heart = exp(-dot(waist, waist) * 1.55) * smoothstep(0.69, 1.42, abs(point.x)) * (1.0 - smoothstep(0.43, 0.61, t));
          if ((s > 1.09 || nearest > 1.90 || approach < -0.22) && heart < 0.003) continue;
          // (the brighter jets are swept outward first; the thicker dust follows and rolls behind them.)
          vec2 fan = section / (0.30 + 0.97 * s);
          vec3 flow = vec3(2.56 * s - 1.44 * t, 3.8 * fan.x + side * 3.8, 4.6 * fan.y + side * 7.3);
          float roll = nebulaNoise(flow + vec3(9.3, 2.2, 0.8));
          vec3 cloudPoint = wingCloud(q, s, side, t);
          float billow = nebulaNoise(cloudPoint);
          float sunward = nebulaNoise(cloudPoint + vec3(-0.18, 0.47, 0.42));
          vec3 ribbon = flow + vec3(0.26 * (billow - 0.5), 1.55 * (roll - 0.5) + 0.78 * (billow - 0.5), 1.76 * (billow - 0.5));
          float strand = nebulaNoise(ribbon * vec3(1.51, 2.07, 1.66) + vec3(2.1, 3.7, 0.0));
          float curl = nebulaNoise(ribbon * vec3(2.65, 4.23, 3.21) + vec3(0.0, strand * 0.82, 5.3));
          float grain = nebulaNoise(ribbon * vec3(5.3, 9.2, 7.4));
          float cloud = 0.42 * billow + 0.26 * roll + 0.20 * strand + 0.12 * curl;
          float dust = smoothstep(0.31, 0.74, cloud);
          float pocket = smoothstep(0.28, 0.67, 0.72 * billow + 0.28 * strand);
          float tear = (0.49 - billow) * 0.76 + (0.49 - strand) * 0.28;
          vec3 clouds = 1.0 - smoothstep(vec3(0.37, 0.32, 0.37), vec3(1.33, 1.39, 1.44), folds + tear);
          float slow = 0.09 * (1.0 - roll) + 0.04 * abs(section.y);
          float wakeIn = smoothstep(-0.10, 0.18, approach - slow);
          float crownIn = smoothstep(-0.12, 0.23, approach + 0.12 * (billow - 0.5));
          float leading = smoothstep(-0.19, 0.02, approach + 0.09 * (curl - 0.5)) * (1.0 - smoothstep(0.08, 0.37, approach));
          float reach = 0.90 + 0.20 * roll;
          float edge = 1.0 - smoothstep(reach - 0.23, reach, s);
          // (the dust is blown clear of the waist first. The heavy knots at the ends outlast it.)
          float fray = wingVeil(s, t, cloud) * mix(1.0, smoothstep(0.33, 0.77, cloud + 0.15 * curl), unravel);
          float filament = exp(-25.0 * abs(strand - (0.66 + 0.18 * (billow - 0.5)))) * smoothstep(0.34, 0.72, curl);
          float sparks = smoothstep(0.35, 0.86, 0.62 * grain + 0.38 * billow);
          float ion = filament * sparks * smoothstep(0.27, 0.63, roll);
          float wisps = smoothstep(0.56, 0.83, 0.66 * strand + 0.34 * curl) * smoothstep(0.27, 0.70, billow);
          vec3 boundsFade = 1.0 - smoothstep(vec3(0.84), vec3(0.99), abs(point) / proxy);
          float wing = edge * smoothstep(0.037, 0.16, s) * fray * boundsFade.x * boundsFade.y * boundsFade.z;
          float depthMass = clouds.x * wakeIn * (0.36 + 0.64 * pocket) + clouds.y * crownIn * (0.31 + 0.68 * roll)
                          + clouds.z * wakeIn * (0.25 + 0.64 * curl);
          float flowVeil = min(1.0, clouds.x + 0.72 * clouds.y + 0.68 * clouds.z);
          float grounded = smoothstep(floorY - 0.7, floorY + 1.55, world.y);
          float density = (wing * (depthMass * dust * mix(0.41, 0.91, curl) + flowVeil * (0.13 * leading * dust + crownIn * (0.09 * wisps + 0.08 * ion))) + 0.14 * heart)
                          * grounded * smoothstep(1.9, 6.2, dist);
          // (lilac at the heart, a red fold in each wing, and copper where the dust wears thin)
          float inner = 1.0 - smoothstep(0.14, 0.43, s);
          float outer = smoothstep(0.49, 0.95, s);
          float lit = smoothstep(0.29, 0.77, 0.52 * curl + 0.27 * strand + 0.21 * grain);
          vec3 soot = mix(vec3(0.018, 0.004, 0.022), vec3(0.039, 0.008, 0.008), outer);
          vec3 wine = mix(vec3(0.22, 0.030, 0.17), vec3(0.17, 0.023, 0.026), outer);
          vec3 dark = mix(soot, wine, dust);
          vec3 magenta = mix(vec3(0.25, 0.019, 0.12), vec3(0.64, 0.073, 0.32), lit);
          vec3 lilac = mix(vec3(0.27, 0.071, 0.40), vec3(0.74, 0.35, 0.82), lit);
          vec3 veil = mix(mix(magenta, lilac, inner), vec3(0.38, 0.064, 0.022), 0.83 * outer);
          vec3 copper = mix(vec3(1.72, 0.20, 0.065), vec3(2.55, 0.89, 0.19), smoothstep(0.35, 0.75, curl));
          vec3 heat = mix(mix(vec3(1.53, 0.31, 0.63), vec3(1.36, 0.82, 1.62), inner), copper, smoothstep(0.26, 0.80, s));
          float daylight = smoothstep(-0.18, 0.26, billow - sunward);
          float foldLight = smoothstep(-0.46, 0.33, section.y + 0.22 * section.x);
          vec3 colour = mix(dark * (0.49 + 0.61 * daylight), veil, lit * (0.33 + 0.48 * daylight + 0.18 * foldLight));
          colour += heat * ((0.30 + 1.02 * daylight) * ion + (0.34 + 0.62 * foldLight) * wisps * (0.52 + 0.59 * sparks));
          colour = mix(colour, vec3(1.17, 0.88, 1.58), clamp(heart * 1.7, 0.0, 1.0));
          density *= firmamentLight(uButterflyAt.xyz + turn * point);
          float a = (1.0 - exp(-segment * density)) * (1.0 - acc.a);
          if (a > 0.0025 && acc.a < 0.036) front = min(front, dist);
          acc += vec4(colour * a, a);
          if (acc.a > 0.97) break;
        }

        float alpha = acc.a * fade;
        if (alpha < 0.004) discard;
        gl_FragDepth = marchDepth(uButterflyAt.xyz + turn * (eye + ray * front), vDepth);
        gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-5), alpha);
      }`,
  }));
  butterfly.name = 'Firmament Butterfly Nebula'; butterfly.frustumCulled = false; butterfly.renderOrder = 14;
  butterfly.visible = false; scene.add(butterfly);

  // The stars gather in small knots through the depth of all three plumes of either wing.
  const wingGroups = 76, starsPerKnot = 4;
  const wingSeeds = new Float32Array(wingGroups * starsPerKnot * 3);
  const wingLamps = new Float32Array(wingGroups * starsPerKnot * 4);
  let wingSeed = 0xb81d7e71;
  const wingRandom = () => { wingSeed = (Math.imul(1664525, wingSeed) + 1013904223) >>> 0; return wingSeed / 4294967296; };
  for (let group = 0; group < wingGroups; group++) {
    const side = group % 2 ? 1 : -1;
    const along = 0.095 + 0.88 * (Math.floor(group / 2) + wingRandom()) / (wingGroups / 2);
    const branch = wingRandom(), angle = wingRandom() * 2 * Math.PI, radius = 0.76 * Math.sqrt(wingRandom());
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    for (let member = 0; member < starsPerKnot; member++) {
      const i = group * starsPerKnot + member, offset = wingRandom() * Math.PI * 2, spread = 0.36 * Math.sqrt(wingRandom());
      wingSeeds.set([side * (along + 0.046 * (wingRandom() - 0.5)), x + Math.cos(offset) * spread, y + Math.sin(offset) * spread], 3 * i);
      wingLamps.set([wingRandom(), wingRandom(), wingRandom(), branch], 4 * i);
    }
  }
  const wingStarsGeo = new THREE.BufferGeometry();
  wingStarsGeo.setAttribute('position', new THREE.BufferAttribute(wingSeeds, 3));
  wingStarsGeo.setAttribute('aLamp', new THREE.BufferAttribute(wingLamps, 4));
  const butterflyStars = new THREE.Points(wingStarsGeo, new THREE.ShaderMaterial({
    ...ADD, uniforms,
    vertexShader: NEBULA_STAR_VERTEX + BUTTERFLY + WING_FIELD + /* glsl */ `
      attribute vec4 aLamp;
      uniform sampler2D tHeight; uniform vec4 uMap; uniform float uWater;
    ` + GROUND_Y + /* glsl */ `
      void main() {
        float side = step(0.0, position.x), s = abs(position.x), t = uButterflyFx.x;
        vec2 spread; vec4 crown, wake;
        wingLobes(s, side, spread, crown, wake);
        vec4 lobe = aLamp.w < 0.52 ? vec4(0.0, 0.0, spread) : (aLamp.w < 0.79 ? crown : wake);
        vec2 section = lobe.xy + lobe.zw * position.yz;
        vec2 drift = 0.076 * sin(vec2(8.7 * s, -6.3 * s) + vec2(3.2, 2.4) * t + side);
        vec3 q = vec3(position.x / mix(0.94, 1.045, side), wingSpine(s, side) + transpose(wingTwist(s, side)) * (section + lobe.zw * drift));
        float billow = nebulaNoise(wingCloud(q, s, side, t));
        vec3 world = uButterflyAt.xyz + butterflyTurn() * (BUTTERFLY_SIZE * q);
        float floorY = min(uButterflyAt.y - 0.45, max(gY(uButterflyAt.xz), uWater));
        float rise = smoothstep(0.014, 0.16, wingFront(t, side) - s + 0.085 * (billow - 0.5));
        float dusk = wingVeil(s, t, billow) * mix(1.0, smoothstep(0.25, 0.68, billow), smoothstep(0.46, 0.97, t));
        float bank = (0.32 + 0.78 * smoothstep(0.19, 0.76, billow)) * (1.0 - smoothstep(0.76, 1.18, length(position.yz)));
        float gain = uButterflyFx.y * rise * dusk * bank * smoothstep(floorY - 0.7, floorY + 1.55, world.y);
        lightNebulaStar(viewMatrix * vec4(world, 1.0), aLamp.xyz, smoothstep(0.29, 0.83, s + 0.28 * (billow - 0.5)), gain);
      }`,
    fragmentShader: NEBULA_STAR_FRAGMENT,
  }));
  butterflyStars.name = 'Firmament Butterfly stars'; butterflyStars.frustumCulled = false; butterflyStars.renderOrder = 14.5;
  butterflyStars.visible = false; scene.add(butterflyStars);

  // ---- the chart on the ground: a celestial astrolabe laid polar upon the land's own height. From the center outward:
  // a starlight heart, twelve gothic rose arches, a turning ring of arcane runes, two wanderers' ellipses, an off-center
  // ecliptic, eight medallions of the moon's phases, a zodiacal dial, and a soft halo of stardust that dissolves outward.
  // A gentle light-veil stands a little over it to bathe tall grass without doubling any line.
  const mandala = (() => {
    const pos = [], idx = [];
    const ring = (radN, segN, layer) => {
      const b = pos.length / 3;
      for (let i = 0; i <= radN; i++) {
        const r = Math.pow(i / radN, layer ? 1.05 : 1.12);
        for (let j = 0; j <= segN; j++) {
          const a = (j / segN) * Math.PI * 2;
          pos.push(Math.cos(a) * r, layer, Math.sin(a) * r);
        }
      }
      for (let i = 0; i < radN; i++) {
        for (let j = 0; j < segN; j++) {
          const a = b + i * (segN + 1) + j, c = a + segN + 1;
          idx.push(a, c, a + 1, a + 1, c, c + 1);
        }
      }
    };
    ring(72, 160, 0);
    ring(32, 96, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uMandala; uniform float uWater; varying vec2 vQ; varying vec3 vW; varying float vL;
        void main() {
          vec2 xz = uMandala.xy + position.xz * uMandala.z; vQ = position.xz; vL = position.y;
          vW = vec3(xz.x, max(gY(xz), uWater) + (position.y < 0.5 ? 0.14 : 0.42), xz.y);
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + FIRMAMENT_RETURN + /* glsl */ `
        uniform sampler2D tRunes;
        uniform vec4 uMandala; uniform float uMandalaT, uCT, uRuneNebulaAge;
        varying vec2 vQ; varying vec3 vW; varying float vL;
        float cGlyph(float id, vec2 uv) {
          if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
          float g = mod(floor(id), 32.0);
          return texture2D(tRunes, (vec2(mod(g, 8.0), 3.0 - floor(g / 8.0)) + uv) / vec2(8.0, 4.0)).r;
        }
        // (a star of the faint figures: one to each twelfth of the round, where its own number puts it)
        vec2 chartStar(float k) { float h1 = aHash(vec2(k, 3.7)), h2 = aHash(vec2(k, 9.1)); float a = (k + 0.5 + 0.42 * (h1 - 0.5)) * 0.5235988, r = 0.595 + 0.195 * h2; return vec2(cos(a), sin(a)) * r; }
        void main() {
          float r = length(vQ); if (r > 1.0) discard;
          float a = cAtan(vQ.y, vQ.x), px = 0.7 * length(vec2(fwidth(vQ.x), fwidth(vQ.y))) + 0.0007;
          float turn = uRuneNebulaAge;
          float sh = 0.5 + 0.5 * sin(a * 3.0 - uCT * 0.35 + r * 7.0);
          vec3 col = vec3(0.0);

          if (vL > 0.5) {
            // (upper veil: soft diffuse starlight bloom + faint rising dust motes over the rings, zero crisp lines)
            float wisp = cFbmA(vQ * 3.8 + vec2(uCT * 0.08, -uCT * 0.06));
            float ringsBloom = exp(-abs(r - 0.892) * 28.0) * 0.55 + exp(-abs(r - 0.570) * 34.0) * 0.45 + exp(-abs(r - 0.445) * 38.0) * 0.42 + exp(-r * r * 14.0) * 0.65;
            vec2 pg = vec2(a * 14.0, r * 22.0 + uCT * 0.35), pi = floor(pg), pf = fract(pg) - 0.5;
            float mh = aHash(pi + 19.3), tw = 0.5 + 0.5 * sin(uCT * (4.0 + 6.0 * mh) + mh * 40.0);
            float mote = step(0.88, mh) * exp(-dot(pf, pf) * 42.0) * tw * smoothstep(0.08, 0.25, r) * (1.0 - smoothstep(0.84, 0.96, r));
            float veilEnv = (0.45 + 0.75 * wisp) * (1.0 - smoothstep(0.80, 0.96, r));
            col = (mix(vec3(0.16, 0.42, 1.15), vec3(1.15, 0.92, 0.58), exp(-abs(r - 0.48) * 14.0) * 0.65) * ringsBloom * veilEnv + vec3(1.25, 1.30, 1.50) * mote) * 0.36;
          } else {
            float blue = 0.0, gold = 0.0, white = 0.0;
            float washN = cFbmA(vQ * 3.6 + vec2(uCT * 0.03, -uCT * 0.025)) * 0.65 + cFbmA(vQ * 7.8 - vec2(uCT * 0.05, 4.0)) * 0.35;
            float washEnv = (0.55 * exp(-r * r * 7.0) + 0.45 * smoothstep(0.10, 0.35, r) * (1.0 - smoothstep(0.75, 0.98, r))) * smoothstep(0.28, 0.78, washN);

            // (1. the heart: soft sapphire-white glow, 8-point spinning star, double hairline meridian)
            float heartTurn = 0.31 * turn, heartCounter = 0.7853982 - 0.23 * turn;
            float smallEbb = 0.57 + 0.43 * smoothstep(0.08, 0.33, abs(sin(4.0 * (a + heartTurn))));
            float largeEbb = 0.57 + 0.43 * smoothstep(0.10, 0.37, abs(sin(6.0 * (a + heartCounter))));
            blue += largeEbb * cLine(abs(r - 0.125), 0.0016, px) + smallEbb * 0.65 * cLine(abs(r - 0.112), 0.0012, px) + 0.12 * exp(-abs(r - 0.125) * 65.0);
            white += 0.75 * cGlint(cRot(vQ, heartTurn), 0.085) + 0.50 * cGlint(cRot(vQ, heartCounter), 0.05) + 0.42 * exp(-r * r * 140.0) + 0.22 * exp(-r * r * 42.0);

            // (2. sacred-art rose-window lotus arches: 12 curved vesica-piscis petals + scalloped inner trefoil)
            { float a2 = a - turn * 0.152, band = smoothstep(0.122, 0.128, r) * (1.0 - smoothstep(0.442, 0.448, r));
              float f1 = mod(a2 + 0.5235988, 1.0471976) - 0.5235988; vec2 p1 = vec2(cos(f1), abs(sin(f1))) * r;
              float dArch1 = abs(length(p1 - vec2(0.285, -0.142)) - 0.214);
              float f2 = mod(a2, 1.0471976) - 0.5235988; vec2 p2 = vec2(cos(f2), abs(sin(f2))) * r;
              float dArch2 = abs(length(p2 - vec2(0.285, -0.142)) - 0.214);
              gold += (cLine(dArch1, 0.0018, px) + 0.12 * exp(-dArch1 * 45.0)) * band;
              blue += (0.85 * cLine(dArch2, 0.0015, px) + 0.09 * exp(-dArch2 * 48.0)) * band;
              gold += 0.42 * cLine(abs(r - (0.312 + 0.036 * cos(a2 * 6.0))), 0.0014, px) * band;
              blue += 0.35 * cLine(cSeg(p1, vec2(0.125, 0.0), vec2(0.444, 0.0)), 0.0011, px) * band;
              // (12 crisp diamond star-drops at the arch peaks)
              float sa12 = mod(a2 + 0.2617994, 0.5235988) - 0.2617994;
              vec2 lTip = vec2(sa12 * r, r - 0.444);
              white += 0.65 * (1.0 - smoothstep(0.007, 0.007 + px * 1.4, abs(lTip.x) + abs(lTip.y))) + 0.45 * cGlint(lTip, 0.032); }

            // (3. rotating celestial rune script band r = 0.450..0.570 with tRunes glyphs)
            blue += cLine(abs(r - 0.450), 0.0017, px) + cLine(abs(r - 0.570), 0.0017, px) + 0.14 * exp(-abs(r - 0.510) * 18.0);
            if (r > 0.456 && r < 0.564) {
              float rk = (a + turn * 0.126) * 3.8197186, id = mod(floor(rk), 24.0), cu = fract(rk);
              float gly = cGlyph(id * 5.0 + 7.0, vec2((cu - 0.16) / 0.68, (r - 0.464) / 0.092));
              gold += gly * 0.95; white += gly * 0.35;
            }

            // (4. off-center ecliptic, two wanderers' orbits, 8 lunar phase medallions, faint etched stars)
            { vec2 q = cRot(vQ, -turn * 0.103) - vec2(0.085, 0.0); float de = length(q), ea = cAtan(q.y, q.x);
              blue += 0.85 * cLine(abs(de - 0.685), 0.0016, px) + 0.08 * exp(-abs(de - 0.685) * 65.0);
              gold += 0.65 * cLine(abs(fract(ea * 3.8197186) - 0.5) * 0.2617994 * de, 0.0012, px) * smoothstep(0.665, 0.668, de) * (1.0 - smoothstep(0.683, 0.686, de)); }
            for (int i = 0; i < 2; i++) {
              float fi = float(i), sq = i == 0 ? 1.95 : 1.65, A = i == 0 ? 0.785 : 0.740, way = i == 0 ? 1.0 : -1.0;
              vec2 pr = cRot(vQ, way * turn * 0.094 * (1.0 + 0.45 * fi) + fi * 1.15);
              float e = length(vec2(pr.x, pr.y * sq)), gl = length(vec2(pr.x, pr.y * sq * sq)) / max(e, 1e-4);
              blue += 0.72 * cLine(abs(e - A) / max(gl, 0.3), 0.0014, px);
              float th = -way * turn * 0.28 + fi * 2.2; vec2 l = pr - vec2(A * cos(th), A * sin(th) / sq);
              white += 0.85 * (1.0 - smoothstep(0.008, 0.008 + px * 1.4, abs(l.x) + abs(l.y))) + 0.55 * cGlint(l, 0.036);
            }
            // (8 lunar phase medallions around r = 0.702)
            { float moonTurn = turn * 0.073, aM = a + moonTurn, mk = floor(aM * 1.2732395), ma = (mk + 0.5) * 0.7853982;
              vec2 mp = cRot(vQ, moonTurn) - vec2(cos(ma), sin(ma)) * 0.702; float dm = length(mp);
              if (dm < 0.065) {
                float ph = mod(mk, 8.0) * 0.7853982, rm = dm / 0.031;
                blue += 0.90 * cLine(abs(dm - 0.044), 0.0014, px);
                float disc = 1.0 - smoothstep(0.88, 1.04, rm);
                vec2 shOff = vec2(cos(ph) * 0.68, sin(ph) * 0.26);
                float darkMask = (mod(mk, 8.0) > 3.5 && mod(mk, 8.0) < 4.5) ? 0.0 : (1.0 - smoothstep(0.84, 1.06, length(mp / 0.031 - shOff)));
                float crescent = max(0.0, disc - darkMask * 0.92);
                gold += crescent * 1.05 + 0.25 * exp(-rm * rm * 2.4);
                white += crescent * 0.55;
              }
            }
            { float starTurn = -turn * 0.052, k0 = floor((a + starTurn) * 1.9098593); vec2 fixedStars = cRot(vQ, starTurn);
              for (int j = -1; j <= 0; j++) {
                float k = mod(k0 + float(j), 12.0); vec2 s0 = chartStar(k), s1 = chartStar(mod(k + 1.0, 12.0));
                if (aHash(vec2(k, 21.3)) > 0.32) blue += 0.38 * cLine(cSeg(fixedStars, s0, s1), 0.0012, px);
              }
              vec2 l = fixedStars - chartStar(mod(k0, 12.0));
              white += 0.62 * (1.0 - smoothstep(0.006, 0.006 + px * 1.4, length(l))) + 0.38 * cGlint(l, 0.028); }

            // (5. outer zodiacal dial r = 0.832..0.892 + soft noise-broken stardust dissolution outward)
            blue += cLine(abs(r - 0.892), 0.0020, px) + 0.85 * cLine(abs(r - 0.862), 0.0013, px) + cLine(abs(r - 0.832), 0.0016, px);
            blue += 0.16 * exp(-abs(r - 0.892) * 58.0);
            { float scale = a + turn * 0.182, rim = a - turn * 0.112;
              float t72 = abs(fract(scale * 11.459156) - 0.5) * 0.0872665 * r, t12 = abs(fract(rim * 1.9098593) - 0.5) * 0.5235988 * r;
              gold += 0.82 * cLine(t72, 0.0012, px) * smoothstep(0.834, 0.837, r) * (1.0 - smoothstep(0.860, 0.863, r));
              gold += cLine(t12, 0.0018, px) * smoothstep(0.860, 0.864, r) * (1.0 - smoothstep(0.890, 0.893, r));
              float s = (fract(rim * 1.9098593) - 0.5) * 0.5235988; vec2 l = vec2(s * r, r - 0.892);
              white += 0.95 * (1.0 - smoothstep(0.0085, 0.0085 + px * 1.5, abs(l.x) + abs(l.y))) + 0.85 * cGlint(l, 0.048); }
            float dustHalo = exp(-max(r - 0.892, 0.0) * 26.0) * step(0.885, r) * (0.45 + 0.65 * washN);
            vec2 dg = vec2(a * 24.0, r * 32.0), di = floor(dg), df = fract(dg) - 0.5; float dh = aHash(di + 5.7);
            float dustPts = step(0.84, dh) * exp(-dot(df, df) * 55.0) * smoothstep(0.86, 0.91, r) * (1.0 - smoothstep(0.94, 0.995, r));

            vec3 washCol = mix(vec3(0.10, 0.28, 0.85), vec3(0.45, 0.20, 0.72), sh) * 0.16 * washEnv;
            col = washCol + mix(vec3(0.20, 0.46, 1.32), vec3(0.68, 0.42, 1.25), sh * 0.30) * (blue + dustHalo * 0.35) + vec3(1.28, 1.00, 0.60) * gold + vec3(1.25, 1.32, 1.50) * (white + dustPts * 0.85);
          }

          float got = uMandalaT * 1.06, stays = firmamentLight(vW);
          float there = smoothstep(0.0, 0.08, got - r) * stays;
          float q1 = (got - r - 0.025) * 20.0;
          float tip = exp(-q1 * q1) * step(uMandalaT, 0.985) + 0.66 * stays * (1.0 - stays);
          col += vec3(1.25, 1.32, 1.50) * tip * 0.42 * (1.0 - 0.65 * vL);
          float k = uMandala.w * there * (0.88 + 0.12 * sin(uCT * 1.25 - r * 8.0)) * smoothstep(0.4, 2.4, distance(vW, cameraPosition)) * (1.0 - smoothstep(0.95, 0.995, r));
          gl_FragColor = vec4(min(col, vec3(2.1)) * k * mix(0.66, 0.48, vL), 1.0);
        }`,
    }));
    m.name = 'Firmament ground rune'; m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m;
  })();

  // ---- the wave of starlight that runs out over the land as it opens: thin as gauze, combed outward, and behind it,
  // for a moment, small lights left in the grass
  const wave = (() => {
    const N = 128, K = 8, pos = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= K; j++) pos.push(i / N, j / K, 0);
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = i * (K + 1) + j, c = a + K + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uWave; uniform float uWater; varying float vK; varying float vA; varying float vRad; varying vec3 vW;
        void main() {
          float a = position.x * 6.2831853, k = position.y, trail = min(11.0, uWave.w * 0.7);
          float rad = max(0.05, uWave.w - (1.0 - k) * trail); vec2 xz = uWave.xz + vec2(cos(a), sin(a)) * rad;
          vW = vec3(xz.x, max(gY(xz), uWater) + 0.22 + 0.55 * k * k, xz.y); vK = k; vA = a; vRad = rad;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
        uniform float uWaveK; uniform float uCT; varying float vK; varying float vA; varying float vRad; varying vec3 vW;
        void main() {
          float lead = pow(max(vK, 1e-5), 3.4) * (1.0 - smoothstep(0.93, 1.0, vK));
          float wisp = aNoise(vec2(vA * 26.0, vRad * 0.22 - uCT * 0.6)) * 0.6 + aNoise(vec2(vA * 71.0 + 3.0, vRad * 0.5)) * 0.4;
          float hair = cLine(abs(vK - 0.915), 0.012, fwidth(vK) + 0.002);
          vec2 g = vec2(vA * vRad, vRad) * 1.7, id = floor(g), f = fract(g) - 0.5 - (vec2(aHash(id + 3.1), aHash(id + 7.7)) - 0.5) * 0.6; float h = aHash(id);
          float mote = step(0.9, h) * exp(-dot(f, f) * 90.0) * (0.5 + 0.5 * sin(uCT * (6.0 + 9.0 * h) + h * 50.0)) * smoothstep(0.0, 0.3, vK) * (1.0 - vK);
          vec3 col = mix(vec3(0.20, 0.50, 1.40), vec3(1.30, 1.10, 0.80), smoothstep(0.6, 0.95, vK));
          float near = smoothstep(2.0, 6.0, distance(vW, cameraPosition));
          gl_FragColor = vec4((col * (lead * (0.3 + 0.7 * smoothstep(0.32, 0.8, wisp)) + hair * 0.55) + vec3(1.2, 1.25, 1.45) * mote * 1.4) * uWaveK * near, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 8; m.visible = false; scene.add(m); return m;
  })();

  // ---- the night's own mist on the land: sheets of it one over another, laid on the land's height and a little over
  // the mean of the land about, so that the swells stand out of it and it lies thick in the hollows
  const mist = (() => {
    const RAD = 40, SEG = 64, pos = [], idx = [];
    for (let l = 0; l < LAYERS; l++) { const b = pos.length / 3; for (let i = 0; i <= RAD; i++) for (let j = 0; j <= SEG; j++) { const r = (i / RAD) ** 1.5, a = (j / SEG) * Math.PI * 2; pos.push(Math.cos(a) * r, l / (LAYERS - 1), Math.sin(a) * r); } for (let i = 0; i < RAD; i++) for (let j = 0; j < SEG; j++) { const a = b + i * (SEG + 1) + j, c = a + SEG + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...OVER, side: THREE.DoubleSide, uniforms,
      vertexShader: AIR + GROUND_Y + /* glsl */ `
        uniform vec4 uMist; uniform float uWater; varying vec3 vW; varying float vL; varying float vD; varying float vHollow;
        void main() {
          vec2 xz = uMist.xy + position.xz * uMist.z; float g = max(gY(xz), uWater);
          float mean = 0.25 * (max(gY(xz + vec2(7.0, 0.0)), uWater) + max(gY(xz - vec2(7.0, 0.0)), uWater) + max(gY(xz + vec2(0.0, 7.0)), uWater) + max(gY(xz - vec2(0.0, 7.0)), uWater));
          vHollow = clamp((mean - g) * 0.6, 0.0, 1.0);
          vec3 p = vec3(xz.x, max(g, mean - 0.3) + 0.12 + 1.4 * position.y * position.y + 0.15 * position.y, xz.y);
          vW = p; vL = position.y; vD = length(position.xz); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: AIR + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
        uniform vec4 uMist; uniform float uCT; varying vec3 vW; varying float vL; varying float vD; varying float vHollow;
        void main() {
          vec3 fromEye = vW - cameraPosition;
          float distanceToMist = length(fromEye);
          float beneath = gasOpaqueDistance(fromEye / max(distanceToMist, 1e-5)) - distanceToMist;
          float contact = smoothstep(0.0, 0.52, beneath);
          vec3 source = firmamentWindSource(vW);
          float n = aNoise(source.xz * 0.07 + vec2(uCT * 0.035, -uCT * 0.02) + vL * 3.0) * 0.55 + aNoise(source.xz * 0.21 - vec2(uCT * 0.05, uCT * 0.03) + vL * 9.0) * 0.3 + aNoise(source.xz * 0.6 + uCT * 0.04) * 0.15;
          float a = smoothstep(0.38 + 0.26 * vL - 0.14 * vHollow, 0.84, n) * (1.0 - smoothstep(0.7, 1.0, vD + 0.2 * (n - 0.5))) * (1.0 - 0.55 * vL) * (0.65 + 0.6 * vHollow);
          // (not in the eye: it thins out close by, or it would be a sheet across the view)
          a *= smoothstep(0.6, 5.0, distanceToMist) * contact * firmamentLight(source);
          vec3 c = mix(vec3(0.030, 0.040, 0.130), vec3(0.110, 0.100, 0.300), n) + vec3(0.10, 0.16, 0.36) * pow(max(n, 1e-5), 3.0) * 0.6;
          gl_FragColor = vec4(c, clamp(a * 0.5 * uMist.w, 0.0, 0.6));
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 4; m.visible = false; scene.add(m); return m;
  })();

  // ---- dust of stars: grains too fine to see but when one turns its face to the light of the great cloud, and then it
  // is a small star of four points. It goes with the eye (a box of it, wrapped), and rises, slowly, as if it weighed nothing
  const dust = (() => {
    const p = new Float32Array(DUST * 3), s = new Float32Array(DUST * 4);
    for (let i = 0; i < DUST; i++) { p.set([R(), R(), R()], i * 3); s.set([R(), R(), R(), R()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 4));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      ...ADD, uniforms,
      vertexShader: AIR + GROUND_Y + FIRMAMENT_RETURN + /* glsl */ `
        uniform float uCT; uniform float uDust; uniform float uDustLift; uniform float uDustFall; uniform float uPx; uniform float uWater; uniform vec3 uGlintDir; attribute vec4 aS; varying vec3 vC; varying float vSp;
        void main() {
          vec3 box = vec3(34.0, 16.0, 34.0), q = position * box + vec3(sin(uCT * 0.31 + aS.x * 40.0) * 0.6, uCT * (0.10 + 0.22 * aS.y), cos(uCT * 0.27 + aS.z * 40.0) * 0.6);
          vec3 lo = cameraPosition - box * 0.5, w = lo + mod(q - lo, box), e = abs(w - cameraPosition) / (box * 0.5);
          w.y -= uDustFall * (1.1 + 4.2 * aS.y);
          float h = w.y - max(gY(w.xz), uWater), top = uDustLift * 19.0;
          float here = smoothstep(0.0, 0.4, h) * (1.0 - smoothstep(top - 3.0, top, h)) * smoothstep(0.5, 1.6, distance(w, cameraPosition)) * (1.0 - smoothstep(0.75, 1.0, max(e.x, max(e.y, e.z))));
          // (each turns as it drifts, and flashes only at one turn of it)
          vec3 n = normalize(vec3(sin(aS.x * 60.0 + uCT * (1.1 + aS.w)), 1.2 + cos(aS.y * 50.0 + uCT * 1.5), cos(aS.z * 70.0 + uCT * (0.9 + aS.x)))), v = normalize(cameraPosition - w + 1e-5);
          float sp = pow(max(abs(dot(normalize(v + uGlintDir + 1e-4), n)), 1e-5), 70.0);
          vec3 tint = aS.w < 0.5 ? vec3(0.55, 0.78, 1.25) : aS.w < 0.82 ? vec3(1.15, 1.18, 1.30) : vec3(1.25, 1.02, 0.66);
          vC = (tint * 0.20 + (tint + vec3(0.6)) * sp * 2.6) * here * uDust * firmamentLight(w); vSp = sp;
          vec4 c = viewMatrix * vec4(w + firmamentWind(w), 1.0); gl_Position = projectionMatrix * c; gl_PointSize = clamp(uPx * (0.006 + 0.005 * aS.w + 0.016 * sp) / max(-c.z, 0.2), 1.2, 7.0);
          if (here * uDust < 0.01) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
        }`,
      fragmentShader: 'varying vec3 vC; varying float vSp; void main() { vec2 q = abs(gl_PointCoord * 2.0 - 1.0); float core = exp(-dot(q, q) * 8.0), star = exp(-(q.x * 8.0 + q.y)) + exp(-(q.y * 8.0 + q.x)); float a = clamp(core + star * (0.25 + 0.5 * vSp), 0.0, 1.0) * (1.0 - smoothstep(0.7, 1.0, max(q.x, q.y))); gl_FragColor = vec4(vC * (0.7 + core), a); }',
    }));
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m); return m;
  })();

  // ---- the rings overhead: an armillary of three, each tilted its own way and turning slowly against the others. Each
  // is two bands of one ring, one lying in its plane and one standing across it, so that it is a line from any side;
  // on each band two hairline tracks, the strokes of its degrees, and a small star at every so many of them. Each is
  // drawn round from one point of it, and wound back the same way.
  const armillary = (() => {
    const SEG = 180, pos = [], ring = [], idx = [];
    for (let i = 0; i < 3; i++) for (let kind = 0; kind < 2; kind++) { const b = pos.length / 3; for (let j = 0; j <= SEG; j++) for (const v of [-1, 1]) { pos.push(j / SEG, v, kind); ring.push(i); } for (let j = 0; j < SEG; j++) { const a = b + j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aRing', new THREE.Float32BufferAttribute(ring, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `
        uniform vec4 uArm; uniform float uCT; attribute float aRing; varying vec2 vS; varying float vRing; varying float vKind; varying float vAng; varying vec3 vW;
        void main() {
          float Rr = aRing < 0.5 ? 26.0 : aRing < 1.5 ? 30.0 : 34.0, tilt = aRing < 0.5 ? 0.50 : aRing < 1.5 ? -0.34 : 0.19;
          float yaw = aRing * 2.1 + 0.4 + uCT * (aRing < 0.5 ? 0.050 : aRing < 1.5 ? -0.036 : 0.024);
          float a = position.x * 6.2831853, wv = position.y * 0.85;
          vec3 p = position.z < 0.5 ? vec3(cos(a) * (Rr + wv), 0.0, sin(a) * (Rr + wv)) : vec3(cos(a) * Rr, wv, sin(a) * Rr);
          float ct = cos(tilt), st = sin(tilt); p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
          float cy = cos(yaw), sy = sin(yaw); p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
          vW = uArm.xyz + p; vS = vec2(a * Rr, wv); vAng = position.x; vRing = aRing; vKind = position.z;
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + FIRMAMENT_RETURN + /* glsl */ `
        uniform vec4 uArm; uniform float uArmT; uniform float uCT; varying vec2 vS; varying float vRing; varying float vKind; varying float vAng; varying vec3 vW;
        void main() {
          float s = vS.x + uCT * (vRing < 0.5 ? 0.9 : vRing < 1.5 ? -0.7 : 0.5), v = vS.y, pxs = fwidth(vS.x) + 0.002, pxv = fwidth(vS.y) + 0.002;
          float tr = cLine(abs(abs(v) - 0.74), 0.016, pxv) + 0.38 * cLine(abs(v), 0.010, pxv) * (1.0 - vKind) + 0.075 * exp(-abs(abs(v) - 0.74) * 9.0);
          float d1 = abs(fract(s / 1.5) - 0.5) * 1.5, d2 = abs(fract(s / 7.5) - 0.5) * 7.5;
          float tk = 0.6 * cLine(d1, 0.014, pxs) * step(0.42, abs(v)) * step(abs(v), 0.74) + 0.9 * cLine(d2, 0.022, pxs) * step(abs(v), 0.74);
          vec2 b = vec2((fract(s / 15.0) - 0.5) * 15.0, v);
          float bead = (1.0 - smoothstep(0.10, 0.10 + pxs + pxv, abs(b.x) + abs(b.y))) + 0.9 * cGlint(b, 0.7);
          // (drawn round from its own point, the bright end of the stroke going before)
          float T = clamp(uArmT * 1.5 - vRing * 0.25, 0.0, 1.0), Tq = T * 1.04, da = abs(fract(vAng + 0.5 - (0.13 + 0.31 * vRing)) - 0.5) * 2.0;
          float drawn = 1.0 - smoothstep(Tq - 0.03, Tq, da), q = (da - Tq + 0.03) * 40.0, tip = exp(-q * q) * step(0.001, T) * step(T, 0.999);
          vec3 tint = vRing < 0.5 ? vec3(0.24, 0.52, 1.40) : vRing < 1.5 ? vec3(1.25, 0.98, 0.62) : vec3(0.82, 0.74, 1.30);
          vec3 col = tint * tr + vec3(1.20, 1.00, 0.70) * tk * 0.8 + vec3(1.25, 1.30, 1.50) * (bead + tip * 2.0);
          float k = uArm.w * drawn * 0.55 * smoothstep(4.0, 14.0, distance(vW, cameraPosition)) * firmamentLight(vW);
          gl_FragColor = vec4(min(col, vec3(2.0)) * k, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m); return m;
  })();

  // ---- shafts of starlight, let down from a constellation to where it strikes: a column of gauze that is seen by its
  // middle and not at all by its edges, streaked with what falls down it, gone at both its ends. Never a cone of light
  const shafts = (() => {
    const N = 24, H = 10, pos = [], idx = [];
    for (let j = 0; j <= H; j++) for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2; pos.push(Math.cos(a), j / H, Math.sin(a)); }
    for (let j = 0; j < H; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, c = a + N + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const top = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4), bot = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4), col = new THREE.InstancedBufferAttribute(new Float32Array(SHAFTS * 4), 4);
    for (const a of [top, bot, col]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aTop', top); g.setAttribute('aBot', bot); g.setAttribute('aCol', col); g.instanceCount = SHAFTS;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `
        attribute vec4 aTop; attribute vec4 aBot; attribute vec4 aCol; varying vec3 vW; varying vec3 vN; varying vec3 vAx; varying vec3 vA; varying vec4 vCol; varying float vEnds;
        void main() {
          if (aCol.w <= 0.003) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
          vec3 ax = aBot.xyz - aTop.xyz; float L = max(length(ax), 1e-3); ax /= L;
          vec3 X = normalize(cross(ax, abs(ax.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), Z = cross(X, ax);
          vec3 o = X * position.x + Z * position.z; float h = position.y;
          vW = mix(aTop.xyz, aBot.xyz, h) + o * mix(aTop.w, aBot.w, h); vN = o; vAx = ax; vA = vec3(position.x, position.z, h * L); vCol = aCol;
          // (gone at both its ends: it neither begins nor lands as an edge)
          vEnds = smoothstep(0.0, 0.28, h) * pow(max(1.0 - h, 1e-4), 0.75) * (1.0 - smoothstep(0.86, 1.0, h));
          gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
        }`,
      fragmentShader: AIR + /* glsl */ `
        uniform float uCT; varying vec3 vW; varying vec3 vN; varying vec3 vAx; varying vec3 vA; varying vec4 vCol; varying float vEnds;
        void main() {
          vec3 v = cameraPosition - vW; v -= vAx * dot(v, vAx); float f = abs(dot(normalize(vN), normalize(v + 1e-4)));
          float h = vA.z;
          float s1 = aNoise3(vec3(vA.xy * 3.6 + 9.0, h * 0.10 - uCT * 1.4)) * 0.6
                   + aNoise3(vec3(vA.xy * 11.0 - 4.0, h * 0.22 - uCT * 2.3)) * 0.4;
          float outer = pow(max(f, 1e-4), 3.0) * (0.35 + 0.75 * smoothstep(0.3, 0.8, s1)), core = pow(max(f, 1e-4), 9.0) * 0.6;
          gl_FragColor = vec4(mix(vCol.rgb, vec3(1.2, 1.25, 1.4), clamp(core * 1.3, 0.0, 1.0)) * (outer * 0.22 + core * 0.16) * vCol.w * vEnds * smoothstep(2.0, 8.0, length(cameraPosition - vW)), 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m);
    const ends = new Float32Array(SHAFTS);
    return {
      mesh: m, n: SHAFTS,
      /** One of them: from where, to where, how wide at each end (m), its colour, how bright (0: none). It is gone at both its ends. */
      set(i, a, b, ra, rb, c, k) {
        const j = i * 4;
        top.array[j] = a.x; top.array[j + 1] = a.y; top.array[j + 2] = a.z; top.array[j + 3] = ra;
        bot.array[j] = b.x; bot.array[j + 1] = b.y; bot.array[j + 2] = b.z; bot.array[j + 3] = rb;
        col.array[j] = c[0]; col.array[j + 1] = c[1]; col.array[j + 2] = c[2]; col.array[j + 3] = k;
        ends[i] = k;
        top.needsUpdate = bot.needsUpdate = col.needsUpdate = true;
      },
      off(i) { if (ends[i] === 0) return; ends[i] = 0; col.array[i * 4 + 3] = 0; col.needsUpdate = true; },
      get any() { for (let i = 0; i < SHAFTS; i++) if (ends[i] > 0.003) return true; return false; },
      clear() { ends.fill(0); for (let i = 0; i < SHAFTS; i++) col.array[i * 4 + 3] = 0; col.needsUpdate = true; },
    };
  })();

  // ---- Antares come down: a small sun falling, with its fire seen through the depth of the cloud and its tail laid
  // back along the way it came. Its edge is cloud; fire runs back along it and dark threads pass before its heart
  const nova = (() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 1, 1), new THREE.ShaderMaterial({
      ...ADD, side: THREE.DoubleSide, uniforms,
      vertexShader: /* glsl */ `
        uniform vec4 uNova; uniform vec3 uNovaV; varying vec2 vP; varying vec3 vWorld; flat varying vec3 vFace;
        void main() {
          vec3 toCam = normalize(cameraPosition - uNova.xyz + 1e-5), back = -uNovaV - toCam * dot(-uNovaV, toCam); float bl = length(back);
          vec3 upv = bl > 1e-3 ? back / bl : normalize(cross(toCam, vec3(1.0, 0.0, 0.001))), rt = normalize(cross(upv, toCam));
          vec2 q = vec2(position.x, position.y * 2.0 + 1.0); vP = q;
          vec3 w = uNova.xyz + (rt * q.x + upv * (q.y > 0.0 ? q.y * max(bl, 0.3) : q.y)) * uNova.w;
          vWorld = w; vFace = toCam;
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: AIR + COSMOS_TOOLS + GAS_DEPTH + /* glsl */ `
        uniform vec4 uNova; uniform float uNovaK; uniform float uCT;
        varying vec2 vP; varying vec3 vWorld; flat varying vec3 vFace;
        void main() {
          vec2 p = vP; float t = uCT, yy = max(p.y, 0.0), wid = mix(0.62, 0.05, smoothstep(0.0, 3.0, yy));
          vec2 hp = vec2(p.x, min(p.y, 0.0)); float a = cAtan(p.y, p.x);
          float n1 = cFbmA(vec2(a * 1.6 + t * 0.8, length(p) * 2.2 - t * 3.0)), n2 = cFbmA(vec2(p.x * 3.0, p.y * 1.6 - t * 5.0) + n1 * 1.5);
          float body = length(vec2(p.x * 0.62 / max(wid, 1e-3), hp.y)), edge = 0.60 + 0.22 * (n2 - 0.5) + 0.10 * (n1 - 0.5);
          float shell = 1.0 - smoothstep(edge - 0.30, edge, body), heart = 1.0 - smoothstep(0.0, 0.45, body + 0.25 * (n1 - 0.5) + yy * 0.25);
          float flare = pow(max(aNoise(vec2(a * 5.0, t * 1.7)), 1e-5), 3.0) * exp(-max(length(hp) - 0.5, 0.0) * 4.0) * step(p.y, 0.4) * smoothstep(0.35, 0.6, length(p));
          float tail = 1.0 - smoothstep(1.1, 3.0, yy + 0.8 * (n2 - 0.5));
          float heat = clamp(heart * 0.93 + shell * (0.33 + 0.46 * n2), 0.0, 1.45) * tail + flare * 0.39;
          // (through the depth of the head: hot hollows show through the thinner parts of the fire before them)
          float rho = length(p - vec2(0.0, 0.04));
          vec3 fromEye = vWorld - cameraPosition;
          float distanceToSheet = length(fromEye);
          vec3 ray = fromEye / max(distanceToSheet, 1e-5);
          float gap = gasOpaqueDistance(ray) - distanceToSheet;
          float throughSheet = smoothstep(0.0, 0.49, gap);
          heat *= throughSheet;
          if (rho < 0.83) {
            float span = sqrt(max(0.69 - rho * rho, 0.0));
            float throughHead = gap * max(dot(-ray, vFace), 0.16) / max(uNova.w, 1e-5);
            float frontFraction = clamp(0.5 + throughHead / max(2.0 * span, 1e-5), 0.0, 1.0);
            heat += (frontFraction - throughSheet) * smoothstep(0.0, 0.25, span) * heart * 0.93 * tail;
            float T = 1.0, glow = 0.0;
            for (int j = 0; j < 6; j++) {
              float slice = span / 3.0;
              float sliceFront = span - slice * float(j);
              float seen = clamp((throughHead + sliceFront) / max(slice, 1e-5), 0.0, 1.0);
              vec3 q = vec3(p, sliceFront - 0.5 * slice * seen);
              vec3 w = q * 5.2 + vec3(5.2, -t * 2.7, t * 1.33);
              float n = aNoise3(w) * 0.71 + 0.29 * aNoise3(w * 2.7);
              float m = 1.0 - smoothstep(0.18, 0.79, length(q) + 0.24 * (n - 0.5));
              float density = m * smoothstep(0.24, 0.68, n) * span * 0.61 * seen;
              glow += T * density * (0.7 + 0.7 * n);
              T *= 1.0 - density * 0.57;
            }
            heat += glow * 0.62;
          }
          if (heat * uNovaK < 0.002) discard;
          vec3 col = mix(vec3(0.55, 0.04, 0.02), vec3(1.60, 0.42, 0.10), smoothstep(0.15, 0.6, heat));
          col = mix(col, vec3(1.90, 1.25, 0.60), smoothstep(0.55, 0.95, heat)); col = mix(col, vec3(2.20, 2.10, 2.00), smoothstep(0.95, 1.35, heat));
          col *= 1.0 - 0.5 * smoothstep(0.55, 0.75, cFbmA(p * 4.0 + vec2(0.0, -t * 2.0))) * (1.0 - heart);
          gl_FragDepth = gasDepthAvailable() ? 0.0 : gl_FragCoord.z;
          gl_FragColor = vec4(col * clamp(heat, 0.0, 1.0) * uNovaK, 1.0);
        }`,
    }));
    m.frustumCulled = false; m.renderOrder = 10; m.visible = false; scene.add(m); return m;
  })();

  bindGasDepth(uniforms, [nebulae, helixEye, helix, pillars, butterfly, runeNebula, skyPillars, mist, nova]);

  const api = {
    own, shafts, meshes: [mandala, wave, mist, dust, armillary, shafts.mesh, nova, aurora, nebulae, helixEye, helix, helixStars, pillars, pillarStars, butterfly, butterflyStars, runeNebula, skyPillars, returnWind],
    /** Every thing of it gone at once. */
    clear() {
      own.uMandala.value.w = own.uMandalaT.value = own.uMandalaFold.value = 0; own.uWaveK.value = 0; own.uMist.value.w = own.uBearer.value.w = 0;
      own.uDust.value = own.uDustLift.value = own.uDustFall.value = 0; own.uArm.value.w = own.uArmT.value = 0; own.uNovaK.value = 0; shafts.clear();
      own.uHelixFx.value.set(0, 0, 0); own.uPillarsFx.value.set(0, 0, 0); own.uButterflyFx.value.set(0, 0);
      own.uHelixEye.value.set(0, 0, 0, 1);
      own.uHelixAfterwake.value = 0;
      own.uReturn.value.set(0, 0, 0, 0);
      own.uHelixTrailCount.value = 0;
      own.uPillarsLights.value.set(0, 0, 0); own.uRuneNebula.value = own.uRuneNebulaAge.value = 0;
      own.uSkyPillarsTime.value.set(0, 0);
      for (const m of api.meshes) m.visible = false;
    },
    /** Once a frame while it stands: the Firmament's clock, and what is to be seen of all this. */
    update(camera, clock, height = 720) {
      own.uCT.value = clock; own.uPx.value = height / (2 * Math.tan((camera.fov * Math.PI) / 360)); own.uWater.value = world.water ?? -99;
      returnWind.visible = own.uReturn.value.w > 0 && own.uReturn.value.w < 1;
      aurora.visible = nebulae.visible = own.uBearer.value.w > 0.004;
      own.uRuneNebula.value = THREE.MathUtils.smoothstep(own.uBearer.value.w, 0.10, 0.87) * (1 - 0.75 * own.uButterflyFx.value.y);
      runeNebula.visible = own.uRuneNebula.value > 0.004;
      skyPillars.visible = own.uSkyPillarsTime.value.y > 0.001 && own.uMandalaFold.value < 1;
      helixEye.visible = own.uHelixEye.value.x > 0.004;
      helix.visible = Math.max(own.uHelixFx.value.y, own.uHelixAfterwake.value) > 0.004;
      helixStars.visible = helix.visible && own.uHelixTrailCount.value >= 2;
      pillars.visible = own.uPillarsFx.value.z > 0.004;
      pillarStars.visible = own.uPillarsLights.value.z > 0.004;
      butterfly.visible = own.uButterflyFx.value.y > 0.004;
      butterflyStars.visible = butterfly.visible;
      mandala.visible = own.uMandala.value.w > 0.004 && own.uMandalaT.value > 0.001; wave.visible = own.uWaveK.value > 0.004;
      mist.visible = own.uMist.value.w > 0.004; dust.visible = own.uDust.value > 0.004 && own.uDustLift.value > 0.001;
      armillary.visible = own.uArm.value.w > 0.004 && own.uArmT.value > 0.001; shafts.mesh.visible = shafts.any; nova.visible = own.uNovaK.value > 0.004;
    },
  };
  return api;
}
