// The dwarf is cradled in a tilted barrel of dust. Its near and far folds stand apart when the eye moves.
import * as THREE from 'three';
import { CLOUD_NOISE } from './cosmos-rune-nebula.js';
import { GAS_DEPTH } from './cosmos-gas-depth.js';

const EYE = /* glsl */ `
  uniform vec3 uHelixFrom, uHelixDir;
  uniform vec4 uHelixEye;
  uniform float uCT;
  const vec3 bounds = vec3(1.90, 1.83, 1.32);
  mat3 eyeFrame() {
    vec3 n = -uHelixDir;
    vec3 e = normalize(cross(vec3(0.0, 1.0, 0.0), n)), up = cross(n, e);
    vec3 across = 0.932327 * e + 0.361615 * up;
    vec3 rise = -0.361615 * e + 0.932327 * up;
    return mat3(across, 0.891568 * rise - 0.452886 * n, 0.452886 * rise + 0.891568 * n);
  }
  float sizeOfEye() { return 20.6 * uHelixEye.w; }
`;

const GAS = /* glsl */ `
  vec4 eyeGas(vec3 p) {
    float discharge = uHelixEye.z;
    vec2 xy = vec2(p.x - 0.13 * p.z, p.y * 1.07 + 0.08 * p.z);
    float r = length(xy);
    if (r > 1.76 || abs(p.z) > 1.18) return vec4(0.0);
    vec2 radial = xy / max(r, 0.001), tangent = vec2(-radial.y, radial.x);
    float side = dot(radial, vec2(0.53, 0.85));
    float curl = 0.15 * uHelixEye.y * (1.4 - min(r, 1.4)) + 0.071 * p.z;
    vec2 flow = xy - curl * tangent - radial * (0.13 * discharge + 0.024 * sin(uCT * 0.57 - 2.8 * r));
    vec3 field = vec3(flow * 2.64, p.z * 2.27 - 0.058 * uCT) + vec3(7.7, -4.8, 12.3);
    float cloud = dust(field);
    float drift = dust(0.65 * field + vec3(8.7, 3.2, 0.047 * uCT));
    vec3 foldAt = field * vec3(2.35, 2.68, 2.08) + vec3(1.67 * drift, 2.05 * cloud, cloud - drift);
    float fold = dust(foldAt);
    float grain = dust(foldAt * 2.65 + vec3(0.6, 1.37 * fold, 2.2 * drift));
    float layers = 0.52 * cloud + 0.31 * fold + 0.17 * grain;
    float axial = 1.0 - smoothstep(0.42, 0.94 + 0.41 * (drift - 0.5), abs(p.z + 0.13 * side));
    float wall = r - 0.84 - 0.30 * p.z * p.z - 0.084 * side * side
               + 0.39 * (cloud - 0.5) + 0.17 * (fold - 0.5) + 0.053 * (grain - 0.5);
    float skin = 1.0 - smoothstep(0.025, 0.245, abs(wall));
    float seam = exp(-17.0 * abs(wall + 0.055 + 0.037 * (grain - 0.5)));
    float outer = smoothstep(0.015, 0.24, wall) * (1.0 - smoothstep(0.24, 0.69, wall));
    float cavity = 1.0 - smoothstep(-0.25, -0.04, wall);
    float filigree = smoothstep(0.32, 0.76, 0.63 * fold + 0.37 * grain);
    float lace = dust(vec3(radial * (13.7 + 1.2 * fold) + 1.5 * p.z, p.z * 3.9 + r * 2.5)) * smoothstep(0.31, 0.63, r);
    float knots = smoothstep(0.60, 0.86, lace + 0.15 * (grain - 0.5)) * (1.0 - smoothstep(0.18, 0.41, abs(wall)));
    float bank = smoothstep(0.25, 0.74, layers);
    float wallDust = skin * (0.19 + 1.45 * bank) * (1.0 - 0.58 * knots);
    float veil = outer * filigree * (0.18 + 0.98 * bank);
    float inner = cavity * (0.17 + 0.71 * bank) * (0.22 + 0.78 * smoothstep(0.08, 0.71, r));
    float born = smoothstep(-0.12, 0.24, uHelixEye.x * 1.43 - r * 0.58 + 0.40 * (drift - 0.5));
    float density = (2.9 * wallDust + 1.85 * veil + 1.62 * inner + 0.95 * knots) * axial * born;
    if (density < 0.006) return vec4(0.0);

    float shadow = dust(foldAt + vec3(-0.49, 0.64, 0.47));
    float light = smoothstep(-0.23, 0.26, 0.86 * (fold - shadow) + 0.18 * side + 0.07 * p.z);
    vec3 thin = mix(vec3(0.12, 0.19, 0.38), vec3(0.34, 0.43, 0.58), light);
    vec3 oxygen = mix(vec3(0.014, 0.050, 0.32), vec3(0.030, 0.48, 1.13), light * (0.55 + 0.45 * filigree));
    vec3 mantle = mix(vec3(0.21, 0.023, 0.037), vec3(1.56, 0.34, 0.045), light * (0.52 + 0.48 * filigree));
    vec3 hue = mix(oxygen, mantle, smoothstep(-0.13, 0.105, wall + 0.10 * (drift - 0.5)));
    hue = mix(thin, hue, smoothstep(0.045, 0.67, density));
    hue *= 1.0 - 0.77 * knots;
    vec3 rim = mix(vec3(0.12, 0.78, 1.16), vec3(1.65, 0.75, 0.34), smoothstep(-0.089, 0.030, wall));
    float echo = exp(-18.0 * abs(r - 1.68 * discharge - 0.10 + 0.13 * (cloud - 0.5))) * smoothstep(0.0, 0.14, discharge);
    hue += rim * (seam * (0.13 + 0.97 * light) + 0.70 * echo) * (0.23 + filigree);
    // (starlight strikes the inner skin blue. Where it breaks through a fold the outer lip burns copper.)
    float ridge = fold + 0.24 * (grain - 0.5);
    float threads = exp(-13.0 * abs(ridge - 0.55)) * (0.23 + 0.77 * light);
    float blueLip = exp(-12.0 * abs(wall + 0.16)) * (0.44 + 0.56 * filigree);
    float copperLip = exp(-8.1 * abs(wall - 0.11 - 0.13 * (drift - 0.5))) * (0.35 + 0.65 * bank);
    float clear = (1.0 - 0.86 * knots) * smoothstep(0.13, 0.72, density);
    hue += clear * (vec3(0.07, 0.98, 1.96) * blueLip * (0.26 + 1.23 * threads)
                  + vec3(2.98, 0.85, 0.16) * copperLip * (0.26 * light + 1.61 * threads));
    return vec4(hue, density);
  }
`;

function eyeStars(uniforms, blend) {
  const count = 146, positions = new Float32Array(count * 3), lamps = new Float32Array(count * 2);
  let seed = 0xb371ac;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < count; i++) {
    const theta = random() * Math.PI * 2, z = (random() - 0.5) * 1.23;
    const branch = i % 4, r = (branch === 0 ? 0.23 : 0.62) + (0.32 + 0.32 * random()) * random() + 0.24 * z * z;
    positions.set([r * Math.cos(theta) + z * 0.13, (r * Math.sin(theta) - z * 0.08) / 1.07, z], i * 3);
    lamps.set([random(), random()], i * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aLamp', new THREE.BufferAttribute(lamps, 2));
  const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({
    ...blend, blendDst: THREE.OneFactor, uniforms,
    vertexShader: EYE + CLOUD_NOISE + /* glsl */ `
      uniform float uPx; attribute vec2 aLamp;
      varying vec3 vLight;
      void main() {
        vec3 world = uHelixFrom + eyeFrame() * position * sizeOfEye();
        vec4 mv = viewMatrix * vec4(world, 1.0);
        gl_Position = projectionMatrix * mv;
        float pick = smoothstep(0.64, 0.99, aLamp.x);
        float size = clamp(2.7 + uPx * (0.21 + 0.74 * pick) / max(1.0, -mv.z), 3.2, 8.6);
        gl_PointSize = size;
        float glint = 0.5 + 0.5 * sin(uCT * (1.72 + 2.01 * aLamp.y) + 47.8 * aLamp.x);
        float knots = dust(position * 8.1 + 4.1);
        float born = smoothstep(0.19 + 0.19 * aLamp.y, 0.63 + 0.22 * aLamp.y, uHelixEye.x);
        vLight = vec3(size, pick, born * (0.14 + 0.71 * glint * glint) * (0.23 + 0.77 * knots));
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vLight;
      void main() {
        vec2 p = abs((gl_PointCoord - 0.5) * vLight.x);
        float core = 1.0 - smoothstep(0.34 + 0.30 * vLight.y, 1.08 + 0.26 * vLight.y, length(p));
        float rays = exp(-4.3 * min(p.x, p.y) * min(p.x, p.y)) * (1.0 - smoothstep(0.45, vLight.x * 0.49, max(p.x, p.y)));
        gl_FragColor = vec4(vec3(1.36, 1.50, 1.72), max(core, 0.49 * vLight.y * rays) * vLight.z);
      }`,
  }));
  stars.name = 'Firmament Helix cluster'; stars.frustumCulled = false; stars.renderOrder = 2;
  return stars;
}

export function createHelixEye(scene, uniforms, blend) {
  const varying = 'varying vec3 vLocal; flat varying mat3 vFrame; flat varying vec2 vProjection;\n';
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    ...blend, side: THREE.BackSide, uniforms,
    vertexShader: EYE + varying + /* glsl */ `
      void main() {
        vFrame = eyeFrame(); vLocal = position * bounds;
        vProjection = vec2(projectionMatrix[2].z, projectionMatrix[3].z);
        gl_Position = projectionMatrix * viewMatrix * vec4(uHelixFrom + vFrame * vLocal * sizeOfEye(), 1.0);
      }`,
    fragmentShader: EYE + varying + CLOUD_NOISE + GAS + GAS_DEPTH + /* glsl */ `
      void main() {
        if (uHelixEye.x < 0.004) discard;
        float scale = sizeOfEye();
        vec3 eye = transpose(vFrame) * (cameraPosition - uHelixFrom) / scale;
        vec3 ray = normalize(vLocal - eye + vec3(1e-8));
        vec3 inv = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) / max(abs(ray), vec3(1e-5));
        vec3 a = (-bounds - eye) * inv, b = (bounds - eye) * inv;
        vec3 lo = min(a, b), hi = max(a, b);
        float start = max(0.01, max(lo.x, max(lo.y, lo.z)));
        float end = min(gasOpaqueDistance(vFrame * ray) / scale, min(hi.x, min(hi.y, hi.z)));
        if (end <= start) discard;
        float stride = (end - start) / 40.0;
        vec4 acc = vec4(0.0); float front = end;
        for (int i = 0; i < 40; ++i) {
          float t = start + (float(i) + 0.5) * stride;
          vec4 gas = eyeGas(eye + ray * t);
          float amount = (1.0 - exp(-gas.a * stride)) * (1.0 - acc.a);
          if (acc.a < 0.045 && amount > 0.001) front = t;
          acc += vec4(gas.rgb, 1.0) * amount;
          if (acc.a > 0.982) break;
        }
        float alpha = acc.a * uHelixEye.x;
        if (alpha < 0.003) discard;
        gl_FragDepth = marchDepth(cameraPosition + vFrame * ray * (front * scale), vProjection);
        gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-5), min(0.92, alpha));
      }`,
  }));
  mesh.name = 'Firmament Helix eye';
  mesh.renderOrder = 1; mesh.frustumCulled = false; mesh.visible = false;
  mesh.add(eyeStars(uniforms, blend));
  scene.add(mesh);
  return mesh;
}
