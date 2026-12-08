// The far clouds are rooted once about the calling. They rise at different rates and keep the open quarter of the Helix.
import * as THREE from 'three';
import { AIR } from './air.js';
import { GAS_DEPTH } from './cosmos-gas-depth.js';
import { FIRMAMENT_RETURN } from './cosmos-return.js';

// The far pillars and the closing hand are made of the same dust, lit by the same colours.
export const PILLAR_PALETTE = /* glsl */ `
  vec3 pillarGasColour(float billow, float curl, float grain, float packed, float lip, float threads, float lit, float closing) {
    vec3 soot = mix(vec3(0.025, 0.010, 0.020), vec3(0.24, 0.078, 0.039), smoothstep(0.29, 0.80, billow * 0.67 + grain * 0.33));
    vec3 mist = mix(vec3(0.085, 0.145, 0.34), vec3(0.12, 0.60, 0.66), smoothstep(0.24, 0.82, lit + (curl - 0.50) * 0.55));
    vec3 gold = vec3(1.49, 0.71, 0.25) * lip * (0.19 + 0.96 * threads) * (0.12 + 0.88 * lit);
    return mix(mist, soot, smoothstep(0.025, 0.77, packed)) + gold * (0.96 + 0.45 * closing);
  }
  vec3 pillarStarHue(float seed) {
    return mix(vec3(0.40, 0.77, 1.10), vec3(1.30, 0.80, 0.45), smoothstep(0.27, 0.91, seed));
  }
`;

const TOWERS = new Float32Array([
  // (bearing from the spell's first gaze, distance, height, breadth; wait, shape, warmth, veil)
   0.49, 126, 112, 14.2, 0.025, 0.19, 0.60, 0.91,
   0.69, 143, 166, 18.9, 0.057, 0.84, 0.79, 1.00,
   0.87, 118,  89, 11.6, 0.147, 0.41, 0.45, 0.77,
  -1.15, 128,  91, 13.4, 0.068, 0.58, 0.37, 0.80,
  -1.39, 144, 151, 18.0, 0.031, 0.28, 0.62, 0.98,
  -1.58, 117, 107, 12.6, 0.134, 0.93, 0.49, 0.77,
   2.22, 135, 120, 16.7, 0.080, 0.72, 0.54, 0.90,
   2.50, 124,  96, 13.8, 0.172, 0.13, 0.70, 0.81,
   2.68, 147, 158, 18.1, 0.106, 0.47, 0.67, 0.92,
]);

const CLOCK = /* glsl */ `
  uniform vec2 uSkyPillarsTime;
  uniform vec2 uBearing;
  uniform float uMandalaFold;
`;

const UPDRAFT = /* glsl */ `
  float towerLift(float time, float seed) {
    return 0.051 * smoothstep(0.7, 23.8, time) + 0.020 * smoothstep(1.0, 7.0, time) * sin(0.52 * time + 8.6 * seed);
  }
  float towerWorldHeight(float h, float lift) { return h * (1.0 + lift * h); }
  float towerGasHeight(float y, float lift) {
    return 2.0 * y / (1.0 + sqrt(max(1.0 + 4.0 * lift * y, 1e-5)));
  }
`;

const ROOTS = /* glsl */ `
  uniform vec4 uMandala;
  uniform float uWater;
  attribute vec4 aTower, aNature;
  float towerProgress() { return clamp((uSkyPillarsTime.y - aNature.x) / (1.0 - aNature.x), 0.0, 1.0); }
  float towerRise(float progress) { return 0.024 + 1.058 * mix(progress, smoothstep(0.0, 1.0, progress), 0.37); }
  vec2 towerRadial() {
    return mat2(uBearing.x, -uBearing.y, uBearing.y, uBearing.x) * vec2(sin(aTower.x), -cos(aTower.x));
  }
  vec3 towerRoot(vec2 radial) {
    vec2 site = uMandala.xy + radial * aTower.y;
    return vec3(site.x, max(uWater, gY(site)), site.y);
  }
  float towerSight(vec3 root) { return smoothstep(43.0, 94.0, length(root.xz - cameraPosition.xz)); }
  mat3 towerFrame(vec2 radial) {
    vec3 outward = vec3(radial.x, 0.0, radial.y);
    const vec3 up = vec3(0.0, 1.0, 0.0);
    return mat3(cross(up, outward), up, outward);
  }
`;

const VOLUME = /* glsl */ `
  varying vec3 vBound;
  flat varying vec2 vDepth;
  flat varying vec3 vRoot, vExtent;
  flat varying vec4 vField, vNature;
  flat varying mat3 vFrame;
`;

const DUST = /* glsl */ `
  vec4 dustHash(vec4 n) {
    n = fract(n * 0.1031);
    n *= n + 33.33;
    return fract(n * (n + n));
  }
  float dustNoise(vec3 p) {
    vec3 f = fract(p); f *= f * (3.0 - 2.0 * f);
    vec4 n = dot(floor(p), vec3(1.0, 57.0, 113.0)) + vec4(0.0, 1.0, 57.0, 58.0);
    vec4 c = mix(dustHash(n), dustHash(n + 113.0), f.z);
    return mix(mix(c.x, c.y, f.x), mix(c.z, c.w, f.x), f.y);
  }
  // (each trunk bows before it forks. Its crown hooks back, and the hood of dust hangs on the other side.)
  vec2 towerSpine(float h, float seed) {
    float hook = smoothstep(0.62, 0.99, h), bend = sin(3.21 * h) * h;
    float hand = 2.0 * seed - 1.0;
    float shelf = smoothstep(0.18, 0.49, h) - smoothstep(0.55, 0.81, h);
    return vec2(hand * (1.14 * bend - 0.73 * hook + 0.27 * shelf) + h * 0.23 * sin(h * 8.7 + seed * 10.1),
                h * (0.34 * sin(h * 6.35 + seed * 7.3) + 0.21 * hand) + hook * (0.49 - 0.27 * seed));
  }
  float towerWidth(float h, float seed) {
    float root = exp(-h * h * 14.0);
    float neck = 0.51 + 0.57 * root + 0.09 * sin(18.9 * h + seed * 7.5);
    float shoulder = exp(-abs(h - 0.70 - 0.10 * (seed - 0.5)) * 6.3);
    float taper = 1.0 - 0.81 * smoothstep(0.81, 1.06, h);
    return max((neck + 0.33 * shoulder) * taper, 0.085);
  }
  vec2 towerBough(float h, float seed) {
    float hand = seed > 0.5 ? 1.0 : -1.0;
    return vec2(0.51 * hand, -0.35 + 0.22 * seed) * smoothstep(0.17, 0.67, h);
  }
  vec2 towerCap(float seed) {
    float hand = seed > 0.5 ? 1.0 : -1.0;
    return vec2(-0.39 * hand - 0.18 * seed, 0.33 - 0.11 * seed);
  }
  vec3 towerLobes(vec2 section, float h, float seed) {
    float body = length(section / vec2(1.10, 0.88)) / towerWidth(h, seed);
    float bough = length(vec3((section - towerBough(h, seed)) / vec2(0.62, 0.50), (h - 0.53 - 0.12 * seed) * 4.3));
    float cap = length(vec3((section - towerCap(seed)) / vec2(0.71, 0.56), (h - 0.88 - 0.051 * seed) * 9.5));
    return vec3(body, bough, cap);
  }
  float joinDust(float a, float b) {
    float overlap = max(0.0, 0.24 - abs(a - b));
    return min(a, b) - 1.04167 * overlap * overlap;
  }
  // (air rises through a planted foot. The upper folds turn over and broaden in the wind.)
  vec4 towerCurrent(float h, float rise, float seed, float time, float fall) {
    float rooted = smoothstep(0.028, 0.43, h), crown = smoothstep(0.25, 0.97, h);
    float phase = 7.63 * h - time * 0.53 + 9.91 * seed;
    vec2 roll = vec2(cos(phase), sin(phase));
    float swell = sin(1.59 * phase - 0.78);
    float flowing = smoothstep(-0.25, 0.035, rise - h) * (1.0 - smoothstep(0.07, 0.37, rise - h));
    vec2 lean = (0.12 + 0.20 * crown) * roll + vec2(0.14, -0.07) * swell;
    vec2 ebb = fall * crown * vec2(-0.31 + 0.62 * seed, 0.43);
    float turn = rooted * (0.34 * roll.x + 0.22 * crown * swell);
    float spread = 1.0 + rooted * (0.18 * swell + 0.19 * flowing + 0.22 * fall);
    return vec4(towerSpine(h, seed) + rooted * (lean + ebb), turn, spread);
  }
  vec2 towerTurn(vec2 p, float shear) {
    return vec2(p.x - shear * p.y, p.y + shear * p.x) * inversesqrt(1.0 + shear * shear);
  }
  // (ragged heads of vapor run out of the side of each rising fold.)
  float towerArrival(vec2 p, float h, float rise, float seed, float time, float roll, float curl) {
    float phase = 6.54 * h - 0.50 * time + 10.1 * seed;
    float crest = 0.076 * sin(phase + 2.2 * p.x - 0.78 * p.y) + 0.036 * sin(1.67 * phase - 1.63 * p.y);
    float flanks = 0.072 * clamp(0.68 * p.x - 0.46 * p.y, -1.0, 1.0);
    float weather = crest + flanks + 0.204 * (roll - 0.5) + 0.084 * (curl - 0.5);
    float open = smoothstep(0.032, 0.25, h) * (1.0 - 0.38 * smoothstep(0.83, 1.08, rise));
    return smoothstep(-0.071, 0.115, rise - h + weather * open);
  }
  vec3 dustFlow(vec2 p, vec2 offset, float h, float seed, float time) {
    vec2 crosswind = mix(p, offset, 0.27);
    float coil = 12.1 * h - time * 0.44 + seed * 8.7;
    return vec3(crosswind.x * 2.10 + seed * 18.9 + 0.47 * cos(coil),
                h * 12.15 - time * 0.37 + 0.67 * crosswind.x - 0.36 * crosswind.y,
                crosswind.y * 2.55 + seed * 9.7 + 0.58 * sin(coil));
  }
  vec3 dustFolds(vec3 air, float roll, float time) {
    return air * vec3(2.73, 2.21, 2.54) + vec3(2.44 * roll, -time * 0.072, roll * 1.92);
  }
`;

export function createSkyPillars({ scene, uniforms, blend, groundY }) {
  const bounds = new THREE.BoxGeometry(2, 2, 2);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(bounds.index);
  geometry.setAttribute('position', bounds.getAttribute('position'));
  const profiles = new THREE.InstancedInterleavedBuffer(TOWERS, 8);
  geometry.setAttribute('aTower', new THREE.InterleavedBufferAttribute(profiles, 4, 0));
  geometry.setAttribute('aNature', new THREE.InterleavedBufferAttribute(profiles, 4, 4));
  geometry.instanceCount = TOWERS.length / 8;
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    ...blend, side: THREE.BackSide, uniforms,
    vertexShader: AIR + groundY + CLOCK + UPDRAFT + ROOTS + VOLUME + FIRMAMENT_RETURN + /* glsl */ `
      void main() {
        float progress = towerProgress(), rise = towerRise(progress);
        vec2 radial = towerRadial();
        vRoot = towerRoot(radial);
        float inward = towerSight(vRoot);
        float waking = smoothstep(0.004, 0.115, progress);
        if (waking * inward < 0.001 || uMandalaFold >= 1.0) {
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
          return;
        }
        vFrame = towerFrame(radial);
        float stretch = towerLift(uSkyPillarsTime.x, aNature.y);
        float top = towerWorldHeight(min(1.16, rise + 0.416), stretch) + 0.012, bottom = -0.035;
        float broad = 0.74 + 0.26 * smoothstep(0.08, 0.58, rise);
        vExtent = vec3(aTower.w * 2.54 * broad, (top - bottom) * aTower.z * 0.5, aTower.w * 2.42 * broad);
        vBound = position * (vExtent + vec3(firmamentWindBound())) + vec3(0.0, (top + bottom) * aTower.z * 0.5, 0.0);
        vField = vec4(aTower.z, aTower.w, rise, waking * inward);
        vNature = aNature;
        vDepth = vec2(projectionMatrix[2].z, projectionMatrix[3].z);
        gl_Position = projectionMatrix * viewMatrix * vec4(vRoot + vFrame * vBound, 1.0);
      }`,
    fragmentShader: CLOCK + UPDRAFT + VOLUME + DUST + PILLAR_PALETTE + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
      void main() {
        vec3 eye = transpose(vFrame) * (cameraPosition - vRoot);
        vec3 delta = vBound - eye;
        vec3 ray = delta * inversesqrt(max(dot(delta, delta), 1e-8));
        vec3 inv = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) / max(abs(ray), vec3(1e-5));
        vec3 middle = vec3(0.0, vExtent.y - 0.035 * vField.x, 0.0);
        vec3 swept = vExtent + vec3(firmamentWindBound());
        vec3 a = (middle - swept - eye) * inv, b = (middle + swept - eye) * inv;
        vec3 lo = min(a, b), hi = max(a, b);
        float start = max(0.24, max(lo.x, max(lo.y, lo.z)));
        float end = min(gasOpaqueDistance(vFrame * ray), min(hi.x, min(hi.y, hi.z)));
        if (end <= start) discard;
        int taps = uReturn.w > 0.0 ? int(clamp(ceil((end - start) / 3.2), 32.0, 48.0)) : 32;
        float stride = (end - start) / float(taps);
        float detail = 1.0 - smoothstep(4.0, 10.0, stride);
        float time = uSkyPillarsTime.x, fold = uMandalaFold, seed = vNature.y;
        float stretch = towerLift(time, seed), fall = smoothstep(0.04, 0.94, fold);
        vec2 skyKey = mat2(uBearing.x, -uBearing.y, uBearing.y, uBearing.x) * vec2(-0.49, -0.41);
        vec3 key = transpose(vFrame) * vec3(skyKey.x, 0.77, skyKey.y);
        vec3 shadeStep = key * vec3(0.55, 0.27, 0.55);
        float front = end;
        vec4 acc = vec4(0.0);
        for (int i = 0; i < 48; i++) {
          if (i >= taps) break;
          float dist = start + stride * (float(i) + 0.5);
          vec3 inView = eye + ray * dist, world = vRoot + vFrame * inView;
          vec3 rest = firmamentWindSource(world);
          vec3 point = inView + transpose(vFrame) * (rest - world);
          float h = towerGasHeight(point.y / vField.x, stretch);
          if (h < 0.0 || h > 1.16 || h > vField.z + 0.412) continue;
          vec2 offset = point.xz / vField.y;
          vec4 wind = towerCurrent(h, vField.z, seed, time, fall);
          vec2 p = towerTurn((offset - wind.xy) / wind.w, -wind.z);
          vec3 lobes = towerLobes(p, h, seed);
          float nearest = joinDust(joinDust(lobes.x, lobes.y), lobes.z);
          if (nearest > 1.98) continue;
          vec3 air = dustFlow(p, offset, h, seed, time);
          float roll = dustNoise(air);
          vec3 folds = dustFolds(air, roll, time);
          float curl = dustNoise(folds);
          float uplift = towerArrival(p, h, vField.z, seed, time, roll, curl);
          if (uplift < 0.002) continue;
          float grain = dustNoise(air * vec3(6.11, 5.34, 6.35) + vec3(2.65 * curl, roll * 4.11, seed * 7.3));
          grain = mix(0.5, grain, detail);

          float taper = (1.0 - smoothstep(0.94 + 0.10 * (roll - 0.5), 1.13, h)) * smoothstep(0.008, 0.067, h);
          float margin = 1.0 - smoothstep(0.82, 0.99, max(abs(point.x) / vExtent.x, abs(point.z) / vExtent.z));
          // (winds cut back through the shoulders and darken the pockets behind them.)
          float bed = 0.59 * roll + 0.32 * curl + 0.09 * grain;
          float pocket = smoothstep(0.44, 0.73, 1.0 - bed + 0.10 * (lobes.x - nearest));
          float mouth = pocket * smoothstep(0.26, 0.93, nearest);
          float fractured = nearest + 1.13 * (0.50 - roll) + 0.48 * (0.50 - curl) + 0.23 * (0.50 - grain) + 0.39 * mouth;
          float soot = 1.0 - smoothstep(0.43, 1.08, fractured);
          float knots = smoothstep(0.17, 0.77, bed);
          float seams = smoothstep(0.37, 0.79, 0.70 * curl + 0.30 * grain);
          float scattered = (1.0 - smoothstep(0.72, 1.56, fractured)) * (0.13 + 0.87 * seams);
          float exposed = smoothstep(0.34, 0.77, fractured) * (1.0 - smoothstep(1.10, 1.62, fractured));
          float fluted = exp(-8.3 * abs(fractured - (0.82 + 0.19 * (curl - 0.5)))) * seams;
          float pigment = smoothstep(0.33, 0.72, 0.46 * roll + 0.27 * curl + 0.19 * grain + 0.22 * h);
          float plume = exposed * (0.16 + 0.84 * pigment) * (0.44 + 0.56 * knots);
          float embers = fluted * (0.20 + 0.80 * pigment);
          float dirt = 0.080 * soot * (0.31 + 0.69 * knots) * (1.0 - 0.75 * mouth);
          float vapor = 0.035 * scattered;
          float charged = 0.039 * plume + 0.028 * embers;
          float density = (dirt + vapor + charged) * uplift * firmamentLight(rest);
          float billow = 0.73 + 0.43 * smoothstep(0.27, 0.78, 0.67 * roll + 0.33 * curl);
          float support = taper * margin * billow * smoothstep(28.0, 53.0, dist) * (1.0 - smoothstep(1.63, 1.98, nearest));
          float a = (1.0 - exp(-stride * density * support)) * (1.0 - acc.a);
          if (a < 0.0007) continue;

          float sunward = dustNoise(folds + shadeStep);
          float skyFace = dot(p, key.xz) * 0.52 + 0.23 * h;
          float canyon = smoothstep(-0.21, 0.28, 1.22 * (curl - sunward) + skyFace);
          float lit = canyon * (0.49 + 0.51 * knots) * (1.0 - 0.73 * mouth);
          float lip = exp(-12.0 * abs(fractured - 0.84));
          vec3 colour = pillarGasColour(roll, curl, grain, soot, lip, seams, lit, 0.0);
          if (acc.a < 0.030) front = dist;
          acc += vec4(colour * a, a);
          if (acc.a > 0.96) break;
        }
        float alpha = min(acc.a * vNature.w * vField.w, 0.84);
        if (alpha < 0.004) discard;
        vec3 point = vRoot + vFrame * (eye + ray * front);
        gl_FragDepth = marchDepth(point, vDepth);
        gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-5), alpha);
      }`,
  }));
  mesh.name = 'Firmament distant Pillars of Creation';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  mesh.visible = false;

  // (the dust is first. When a fold has gathered, its stars shine through the thinner places.)
  const grains = new Float32Array(144 * 3);
  for (let i = 0; i < grains.length / 3; i++) grains[i * 3] = i;
  const starGeo = new THREE.InstancedBufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(grains, 3));
  starGeo.setAttribute('aTower', geometry.attributes.aTower);
  starGeo.setAttribute('aNature', geometry.attributes.aNature);
  starGeo.instanceCount = geometry.instanceCount;
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({
    ...blend, blendDst: THREE.OneFactor, uniforms,
    vertexShader: AIR + groundY + CLOCK + UPDRAFT + ROOTS + DUST + FIRMAMENT_RETURN + /* glsl */ `
      uniform float uPx;
      varying vec4 vStar;
      void main() {
        float progress = towerProgress(), rise = towerRise(progress);
        float seed = aNature.y, time = uSkyPillarsTime.x, fold = uMandalaFold;
        vec2 radial = towerRadial();
        vec3 root = towerRoot(radial);
        float sight = towerSight(root);
        if (progress < 0.06 || sight < 0.001 || fold >= 1.0) {
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
          return;
        }
        float i = position.x, group = floor(i / 24.0);
        vec4 cluster = dustHash(seed * 134.73 + group * 39.37 + vec4(3.21, 17.27, 24.52, 48.93));
        vec4 grain = dustHash(seed * 218.41 + i * 58.37 + vec4(17.39, 38.41, 52.13, 69.47));
        float h = clamp(0.15 + 0.146 * group + 0.08 * (cluster.x - 0.5) + 0.20 * (grain.x + grain.y - 1.0), 0.078, 0.972);
        float angle = 6.2831853 * cluster.y + (grain.z - 0.5) * (2.12 + 1.03 * cluster.w);
        vec2 along = vec2(cos(angle), sin(angle));
        float radius = 0.18 + 0.99 * sqrt(grain.w);
        vec2 p = towerWidth(h, seed) * radius * along * vec2(1.10, 0.89);
        if (cluster.z > 0.43 && h > 0.39 && h < 0.76) p = towerBough(h, seed) + 0.46 * radius * along;
        if (cluster.w > 0.36 && h > 0.78) p = towerCap(seed) + 0.49 * radius * along;
        vec2 wander = vec2(sin(0.48 * time + i * 2.75), cos(0.39 * time + i * 4.12));
        p += (0.025 + 0.045 * grain.y) * wander;
        float stretch = towerLift(time, seed), fall = smoothstep(0.04, 0.94, fold);
        vec4 wind = towerCurrent(h, rise, seed, time, fall);
        vec2 offset = wind.xy + towerTurn(p, wind.z) * wind.w;
        vec3 lobes = towerLobes(p, h, seed);
        float nearest = joinDust(joinDust(lobes.x, lobes.y), lobes.z);
        vec3 air = dustFlow(p, offset, h, seed, time);
        float roll = dustNoise(air), curl = dustNoise(dustFolds(air, roll, time));
        float dust = 0.62 * roll + 0.38 * curl;
        float within = 1.0 - smoothstep(0.80, 1.49, nearest + 0.94 * (0.5 - roll) + 0.31 * (0.5 - curl));
        float pockets = smoothstep(0.24, 0.61, dust);
        float arrived = towerArrival(p, h, rise, seed, time, roll, curl);
        float appeared = smoothstep(0.38 + 0.10 * grain.x, 0.93, arrived);
        float drifting = smoothstep(0.39 + 0.22 * grain.y, 0.98, fold);
        float opacity = appeared * within * (0.18 + 0.82 * pockets) * sight * aNature.w;
        if (opacity < 0.008) {
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
          return;
        }

        mat3 frame = towerFrame(radial);
        vec2 escape = normalize(along + 0.42 * wander);
        offset += escape * drifting * (0.19 + 0.70 * grain.w) + 0.22 * drifting * drifting * wander;
        float altitude = towerWorldHeight(h, stretch) + drifting * (0.016 + 0.073 * grain.x);
        vec3 rest = root + frame * vec3(offset.x * aTower.w, altitude * aTower.z, offset.y * aTower.w);
        vec3 world = rest + firmamentWind(rest);
        vec4 view = viewMatrix * vec4(world, 1.0);
        float depth = -view.z;
        float front = dot(p, (transpose(frame) * (cameraPosition - root)).xz) / max(length(cameraPosition.xz - root.xz), 1e-5);
        float buried = mix(0.53, 1.0, smoothstep(-0.49, 0.53, front));
        float shimmer = 0.5 + 0.5 * sin(i * 19.13 + time * (2.4 + 3.8 * grain.x) + seed * 76.4);
        float pulse = 0.48 + 0.52 * shimmer * shimmer;
        float flare = smoothstep(0.82, 0.995, grain.w);
        gl_PointSize = clamp(1.86 + uPx * (0.23 + 0.24 * grain.y + 0.73 * flare) / max(depth, 1.0), 2.25, 10.1);
        vStar = vec4(opacity * firmamentLight(rest) * buried * pulse * smoothstep(29.0, 51.0, depth), flare,
                     smoothstep(0.29, 0.85, 0.42 * roll + 0.26 * curl + 0.27 * grain.z + h * 0.20), grain.y);
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: PILLAR_PALETTE + /* glsl */ `
      varying vec4 vStar;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
        float d = dot(p, p);
        float core = exp(-d * (9.5 + 4.0 * vStar.w));
        float bloom = exp(-d * 4.6) * (0.18 + 0.15 * vStar.y);
        float rays = exp(-p.x * 17.0 - p.y * 3.7) + exp(-p.y * 17.0 - p.x * 3.7);
        float glow = (0.84 * core + bloom + rays * 0.58 * vStar.y) * (1.0 - smoothstep(0.60, 1.0, d));
        vec3 hue = pillarStarHue(vStar.z);
        gl_FragColor = vec4(hue * (1.13 + 1.08 * smoothstep(0.12, 0.77, core)), glow * vStar.x);
      }`,
  }));
  stars.name = 'Firmament distant Pillars star clusters';
  stars.frustumCulled = false;
  stars.renderOrder = 3;
  mesh.add(stars);
  scene.add(mesh);
  return mesh;
}
