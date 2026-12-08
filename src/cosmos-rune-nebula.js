// The chart breathes out a low cloud. Dust and the young stars it holds take the same currents over the land.
import * as THREE from 'three';
import { AIR } from './air.js';
import { GAS_DEPTH } from './cosmos-gas-depth.js';
import { FIRMAMENT_RETURN } from './cosmos-return.js';

export const CLOUD_NOISE = /* glsl */ `
  vec4 dustHash(vec4 n) {
    n = fract(n * 0.1031);
    n *= n + 33.33;
    return fract(n * (n + n));
  }
  float dust(vec3 p) {
    vec3 f = fract(p); f *= f * (3.0 - 2.0 * f);
    vec4 n = dot(floor(p), vec3(1.0, 57.0, 113.0)) + vec4(0.0, 1.0, 57.0, 58.0);
    vec4 z = mix(dustHash(n), dustHash(n + 113.0), f.z);
    return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
  }
`;

const FIELD = CLOUD_NOISE + /* glsl */ `
  uniform vec4 uMandala;
  uniform vec2 uBearing;
  uniform float uWater, uRuneNebula, uRuneNebulaAge;
  const vec3 RUNE_BOUNDS = vec3(15.8, 7.3, 14.8);

  mat2 runeAxes() {
    vec2 h = mat2(uBearing.x, -uBearing.y, uBearing.y, uBearing.x) * vec2(0.90, 0.43589);
    return mat2(h, -h.y, h.x);
  }
  float runeReach() {
    float age = max(uRuneNebulaAge, 0.0);
    return 0.90 + 5.85 * (1.0 - exp(-age * 0.42)) + 6.05 * smoothstep(1.7, 22.0, age);
  }
  float bank(vec2 q) { return exp(-dot(q,q)); }

  // (three banks are blown from the middle. Their eddies shear as they go, and a lane of clear air parts them.)
  vec4 runeCloud(vec2 local, float height, float reach) {
    vec2 uv = local / reach;
    float radius = length(uv * vec2(0.93, 1.07));
    if (radius > 1.15 || height < 0.02 || height > 4.15) return vec4(0.0);
    float age = uRuneNebulaAge;
    vec2 wind = local / max(length(local), 1.1);
    float roll = sin(local.y * 0.31 + local.x * 0.16 - age * 0.34);
    vec3 q = vec3(local.x, height * 1.28, local.y);
    q.xz -= wind * (0.17 * age) + vec2(-wind.y, wind.x) * (0.83 * roll + 0.062 * age);
    q.y -= 0.22 * roll;
    vec3 base = q * vec3(0.37, 0.48, 0.41) + vec3(3.7, 9.1, -6.3);
    float loft = dust(base);
    float drift = dust(base * 0.69 + vec3(7.6, -0.035 * age, 4.3));
    vec3 warped = base + vec3(1.50 * drift, 0.97 * loft, 1.62 * loft - 0.73 * drift);
    float fold = dust(warped * 2.13);
    float knurl = dust(warped * 4.49 + vec3(2.4 * fold, -0.053 * age, 1.5 * drift));
    float silk = dust(warped * 9.1 + vec3(knurl, 0.78 * fold, 3.2));
    float weather = 0.49 * loft + 0.29 * fold + 0.15 * knurl + 0.07 * silk;

    vec2 shore = uv + 0.23 * (vec2(drift, loft) - 0.5);
    float west = bank((shore - vec2(-0.49, 0.14)) * vec2(2.35, 2.25));
    float east = bank((shore - vec2(0.39, -0.36)) * vec2(2.02, 2.90));
    float north = bank((shore - vec2(0.22, 0.57)) * vec2(1.95, 4.10));
    float masses = west + 0.97 * east + 0.82 * north;
    float rim = 1.0 - smoothstep(0.86, 1.13, radius + 0.24 * (0.5 - drift));
    float eye = mix(0.055, 1.0, smoothstep(0.07, 0.43, length(shore)));
    float low = smoothstep(0.02, 0.38, height);
    float top = 0.82 + 1.20 * masses + 1.59 * loft + 0.43 * fold;
    float cap = 1.0 - smoothstep(0.37 * top, top + 0.21, height);
    float body = weather + 0.26 * masses - 0.052 * height;
    float tuft = smoothstep(0.49, 0.76, body);
    float gossamer = smoothstep(0.39, 0.64, body) * smoothstep(0.41, 0.71, fold);
    float clefts = smoothstep(0.29, 0.76, 0.47 * fold + 0.32 * knurl + 0.21 * silk);
    float density = (1.23 * tuft * (0.18 + 1.34 * clefts) + 0.19 * gossamer) * cap * low * rim * eye;
    if (density < 0.003) return vec4(0.0);

    // (the far side of each roll lies in shadow; the fine threads on its shoulder catch the light)
    float sunward = dust(base + vec3(-0.39, 0.47, 0.26));
    float shadowFold = dust(warped * 2.13 + vec3(-0.54, 0.68, 0.36));
    float relief = 0.83 * (loft - sunward) + 0.51 * (fold - shadowFold);
    float light = smoothstep(-0.19, 0.29, relief + 0.11 * height / max(top, 0.5));
    float crest = 1.0 - smoothstep(0.022, 0.149, abs(body - 0.635));
    float thread = smoothstep(0.31, 0.76, 0.56 * knurl + 0.44 * silk);
    float lining = (0.26 + 0.74 * crest) * thread * smoothstep(0.04, 0.34, relief);
    float warm = smoothstep(0.35, 0.71, 0.57 * drift + 0.27 * fold + 0.16 * loft + 0.14 * shore.x - 0.09 * shore.y);
    float sun = light * (0.52 + 0.48 * clefts);
    float bodyWeight = smoothstep(0.09, 0.91, density);
    vec3 veil = mix(vec3(0.28, 0.46, 0.67), vec3(0.55, 0.37, 0.56), warm) * (0.46 + 0.70 * sun);
    vec3 iris = mix(vec3(0.04, 0.034, 0.16), vec3(0.24, 0.18, 0.50), sun);
    vec3 wine = mix(vec3(0.16, 0.020, 0.13), vec3(0.76, 0.068, 0.40), sun);
    iris = mix(iris, wine, warm * (0.30 + 0.51 * thread));
    vec3 colour = mix(veil, iris, bodyWeight);

    // Two thin skins shear along the fold. The colder one catches light ahead of the warm wake.
    float foldAt = fold + 0.23 * (knurl - 0.5) + 0.10 * (silk - 0.5);
    float coldSkin = 1.0 - smoothstep(0.021, 0.131, abs(foldAt - 0.505));
    float warmSkin = 1.0 - smoothstep(0.035, 0.159, abs(foldAt - 0.684));
    float charged = smoothstep(0.12, 0.71, density) * (0.21 + 0.79 * thread);
    float cobalt = charged * coldSkin * (0.98 - 0.39 * warm);
    float crimson = charged * warmSkin * (0.44 + 0.56 * warm);
    colour = mix(colour, vec3(0.014, 0.071, 1.31) * (0.57 + 0.94 * sun), cobalt);
    colour = mix(colour, mix(vec3(0.67, 0.017, 0.23), vec3(1.28, 0.046, 0.64), sun), crimson);
    colour += lining * mix(vec3(0.20, 0.40, 0.89), vec3(0.88, 0.22, 0.51), warm)
            + coldSkin * cobalt * vec3(0.025, 0.47, 1.35) * (0.18 + 0.82 * light)
            + warmSkin * crimson * vec3(0.96, 0.095, 0.38) * (0.20 + 0.80 * light);
    return vec4(colour, density);
  }
`;

function runeStars(uniforms, blend, groundY) {
  const count = 432, points = new Float32Array(count * 3), lamps = new Float32Array(count * 3);
  let seed = 746539;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const centres = [[-0.58, 0.15], [-0.38, 0.35], [-0.51, -0.13], [0.25, -0.45], [0.54, -0.30],
    [0.36, -0.09], [0.39, 0.49], [0.03, 0.56], [-0.16, -0.50]];
  for (let i = 0; i < count; i++) {
    const [x, z] = centres[i % centres.length], angle = random() * Math.PI * 2;
    const spread = 0.022 + 0.21 * Math.sqrt(random());
    points.set([x + spread * Math.cos(angle), 0.34 + 1.58 * random(), z + spread * Math.sin(angle)], i * 3);
    lamps.set([random(), random(), random()], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
  geo.setAttribute('aLamp', new THREE.BufferAttribute(lamps, 3));
  const stars = new THREE.Points(geo, new THREE.ShaderMaterial({
    ...blend, blendDst: THREE.OneFactor, uniforms,
    vertexShader: AIR + groundY + FIELD + FIRMAMENT_RETURN + /* glsl */ `
      uniform float uPx; attribute vec3 aLamp; varying vec4 vLamp; varying float vPixels;
      void main() {
        float age = uRuneNebulaAge, reach = runeReach();
        vec2 local = position.xz * reach;
        local += vec2(sin(0.24 * age + position.z * 9.0), cos(0.18 * age + position.x * 7.0)) * 0.22;
        float height = position.y + 0.19 * sin(0.39 * age + aLamp.x * 6.3);
        vec2 xz = uMandala.xy + runeAxes() * local;
        vec3 rest = vec3(xz.x, max(gY(xz), uWater) + height, xz.y);
        vec3 world = rest + firmamentWind(rest);
        vec4 mv = viewMatrix * vec4(world, 1.0);
        gl_Position = projectionMatrix * mv;
        vec4 cloud = runeCloud(local, height, reach);
        float chroma = max(cloud.r, cloud.b) - cloud.g;
        float brightBank = smoothstep(0.09, 0.51, chroma) * smoothstep(0.055, 0.62, cloud.a);
        float gather = smoothstep(aLamp.z * 0.74 - 0.19, aLamp.z * 0.74 + 0.14, brightBank);
        float born = smoothstep(1.35 + aLamp.y * 2.65, 3.8 + aLamp.y * 3.2, age);
        float beat = 0.5 + 0.5 * sin(age * (2.5 + 3.7 * aLamp.x) + 49.0 * aLamp.y);
        float strength = aLamp.x * aLamp.x;
        float pixels = uPx * (0.071 + 0.24 * strength) * (1.0 + 0.48 * strength * brightBank) / max(0.2, -mv.z);
        vPixels = clamp(pixels, 3.4 + 2.1 * aLamp.x + 1.9 * strength * brightBank, 17.0);
        gl_PointSize = vPixels;
        vLamp = vec4(aLamp.y, smoothstep(0.30, 1.0, beat), born * gather * smoothstep(0.038, 0.37, cloud.a)
          * min(1.0, 0.45 + pixels * 0.54) * smoothstep(1.5, 5.2, -mv.z) * uRuneNebula * (0.77 + 0.48 * brightBank) * firmamentLight(rest), aLamp.x);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vLamp; varying float vPixels;
      void main() {
        vec2 p = (gl_PointCoord - 0.5) * vPixels;
        float bright = smoothstep(0.54, 0.94, vLamp.w);
        float radius = 0.65 + 0.52 * bright + 0.19 * vLamp.y;
        float core = 1.0 - smoothstep(radius - 0.34, radius + 0.53, length(p));
        float angle = 0.30 * (vLamp.x - 0.5), c = cos(angle), s = sin(angle);
        vec2 q = abs(mat2(c, -s, s, c) * p);
        float arm = min(0.48 * vPixels, 1.4 + 4.7 * bright * (0.38 + 0.62 * vLamp.y));
        float rays = (1.0 - smoothstep(0.65, arm + 0.01, max(q.x, q.y))) * exp(-4.7 * min(q.x, q.y) * min(q.x, q.y));
        float light = max(core * (0.43 + 0.57 * vLamp.y), rays * bright * (0.12 + 0.60 * vLamp.y)) * vLamp.z;
        vec3 hue = mix(vec3(0.60, 0.87, 1.3), vec3(1.35, 0.87, 0.66), vLamp.x);
        vec3 col = mix(hue, vec3(1.06, 1.12, 1.2), core * 0.81) * (2.38 + 3.2 * vLamp.y + 0.92 * bright);
        gl_FragColor = vec4(col, min(1.0, light));
      }`,
  }));
  stars.name = 'Firmament rune cloud stars'; stars.frustumCulled = false; stars.renderOrder = 7;
  return stars;
}

export function createRuneNebula({ scene, uniforms, blend, groundY }) {
  const varyings = /* glsl */ `
    varying vec3 vBound; flat varying vec2 vSlope, vDepth; flat varying vec3 vExtent; flat varying float vGround;
  `;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    ...blend, side: THREE.BackSide, uniforms,
    vertexShader: AIR + groundY + FIELD + varyings + FIRMAMENT_RETURN + /* glsl */ `
      void main() {
        mat2 axes = runeAxes();
        vGround = max(uWater, gY(uMandala.xy));
        vec2 east = axes[0] * 6.0, north = axes[1] * 6.0;
        vSlope = clamp(vec2(gY(uMandala.xy + east) - gY(uMandala.xy - east),
                            gY(uMandala.xy + north) - gY(uMandala.xy - north)) / 12.0, vec2(-1.3), vec2(1.3));
        float reach = runeReach();
        vExtent = min(RUNE_BOUNDS, vec3(reach * 1.26, RUNE_BOUNDS.y, reach * 1.09));
        // The box follows the hillside; a sideways gust crosses height in that frame as well.
        vExtent += firmamentWindBound() * vec3(1.0, sqrt(1.0 + dot(vSlope, vSlope)), 1.0);
        vBound = position * vExtent;
        vec2 xz = uMandala.xy + axes * vBound.xz;
        float y = vGround + 1.3 + vBound.y + dot(vSlope, vBound.xz);
        vDepth = vec2(projectionMatrix[2].z, projectionMatrix[3].z);
        gl_Position = projectionMatrix * viewMatrix * vec4(xz.x, y, xz.y, 1.0);
      }`,
    fragmentShader: AIR + groundY + FIELD + varyings + GAS_DEPTH + FIRMAMENT_RETURN + /* glsl */ `
      void main() {
        if (uRuneNebula < 0.004) discard;
        mat2 axes = runeAxes();
        vec2 cameraXZ = transpose(axes) * (cameraPosition.xz - uMandala.xy);
        vec3 eye = vec3(cameraXZ.x, cameraPosition.y - vGround - 1.3 - dot(vSlope, cameraXZ), cameraXZ.y);
        vec3 ray = normalize(vBound - eye + vec3(1e-8));
        vec3 inv = mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), ray)) / max(abs(ray), vec3(1e-5));
        vec3 a = (-vExtent - eye) * inv, b = (vExtent - eye) * inv;
        vec3 lo = min(a, b), hi = max(a, b);
        float start = max(0.15, max(lo.x, max(lo.y, lo.z))), end = min(hi.x, min(hi.y, hi.z));
        vec2 xzDir = axes * ray.xz;
        vec3 worldRay = vec3(xzDir.x, ray.y + dot(vSlope, ray.xz), xzDir.y);
        float metres = length(worldRay);
        end = min(end, gasOpaqueDistance(worldRay / metres) / metres);
        if (end <= start) discard;
        int taps = uReturn.w > 0.0 ? int(clamp(ceil((end - start) * metres * 1.65), 40.0, 64.0)) : 40;
        float stride = (end - start) / float(taps), reach = runeReach();
        vec4 acc = vec4(0.0); vec2 face = vec2(0.0);
        for (int i = 0; i < 64; i++) {
          if (i >= taps) break;
          float d = start + (float(i) + 0.5) * stride;
          vec3 p = eye + ray * d;
          vec2 xz = uMandala.xy + axes * p.xz;
          float y = vGround + 1.3 + p.y + dot(vSlope, p.xz);
          vec3 world = vec3(xz.x, y, xz.y);
          vec3 rest = firmamentWindSource(world);
          vec2 local = p.xz + transpose(axes) * (rest.xz - xz);
          float ground = max(uWater, textureLod(tHeight, (rest.xz - uMap.xy) * uMap.z, 0.0).r);
          vec4 gas = runeCloud(local, rest.y - ground, reach);
          if (gas.a < 0.003) continue;
          float restY = p.y + (rest.y - y) - dot(vSlope, local - p.xz);
          float feather = 1.0 - smoothstep(0.76, 0.98, abs(restY) / RUNE_BOUNDS.y);
          if (uReturn.w > 0.0) {
            float bed = max(uWater, textureLod(tHeight, (xz - uMap.xy) * uMap.z, 0.0).r);
            feather *= smoothstep(0.0, 0.21, y - bed);
          }
          float tau = stride * metres * gas.a * feather * smoothstep(1.5, 5.0, d * metres) * firmamentLight(rest);
          float opacity = (1.0 - exp(-tau)) * (1.0 - acc.a);
          float foremost = opacity * (1.0 - smoothstep(0.025, 0.26, acc.a));
          face += vec2(d, 1.0) * foremost;
          acc += vec4(gas.rgb, 1.0) * opacity;
          if (acc.a > 0.97) break;
        }
        float alpha = acc.a * (0.78 - 0.16 * acc.a) * uRuneNebula;
        if (alpha < 0.003) discard;
        vec3 p = eye + ray * clamp(face.x / max(face.y, 1e-5) - 0.28 * stride, start, end);
        vec2 xz = uMandala.xy + axes * p.xz;
        gl_FragDepth = marchDepth(vec3(xz.x, vGround + 1.3 + p.y + dot(vSlope, p.xz), xz.y), vDepth);
        gl_FragColor = vec4(acc.rgb / max(acc.a, 1e-5), alpha);
      }`,
  }));
  mesh.name = 'Firmament rune nebula'; mesh.renderOrder = 6; mesh.frustumCulled = false; mesh.visible = false;
  mesh.add(runeStars(uniforms, blend, groundY));
  scene.add(mesh);
  return mesh;
}
