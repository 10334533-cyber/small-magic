// Brief curls of condensed vapour betray the wind where the great clouds leave clear air.
import * as THREE from 'three';
import { AIR } from './air.js';
import { FIRMAMENT_RETURN } from './cosmos-return.js';

export function createWindRibbons(scene, uniforms, blend, groundY) {
  const groups = 72, perGroup = 3, cuts = 16;
  const tracks = new Float32Array(groups * perGroup * 4);
  const shapes = new Float32Array(tracks.length);
  let state = 0x37a1e5d9;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  for (let group = 0; group < groups; group++) {
    const band = (group + random()) / groups, radius = 0.85 + 160 * band * band;
    const angle = 6.2831853 * random(), salt = random(), bank = random() < 0.5 ? -1 : 1;
    const aloft = random() < 0.38 ? 0.15 + 0.52 * random() : 0.006 + 0.058 * random();
    const length = (3.4 + 0.104 * radius) * (0.73 + 0.75 * random());
    for (let k = 0; k < perGroup; k++) {
      const i = 4 * (perGroup * group + k);
      tracks.set([radius + length * 0.20 * random(), angle + (random() - 0.5) * 0.095,
        0.57 + radius * aloft + (0.24 + 0.01 * radius) * random(), salt + 0.089 * random()], i);
      shapes.set([length * (0.65 + 0.59 * random()), (0.085 + 0.0040 * radius) * (0.66 + 1.05 * random()),
        bank * (0.54 + 0.55 * random()), random()], i);
    }
  }
  const vertices = new Float32Array((cuts + 1) * 6), indices = [];
  for (let i = 0; i <= cuts; i++) {
    vertices.set([i / cuts, -1, 0, i / cuts, 1, 0], i * 6);
    if (i < cuts) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
  }
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('aTrack', new THREE.InstancedBufferAttribute(tracks, 4));
  geometry.setAttribute('aShape', new THREE.InstancedBufferAttribute(shapes, 4));
  geometry.instanceCount = groups * perGroup;
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    ...blend, side: THREE.DoubleSide, forceSinglePass: true, uniforms,
    vertexShader: AIR + groundY + FIRMAMENT_RETURN + /* glsl */ `
      uniform float uWater, uPx;
      attribute vec4 aTrack, aShape;
      varying vec2 vUV; varying vec3 vWisp;
      vec3 streamPoint(float u, out float arrival) {
        vec2 outward = vec2(cos(aTrack.y), sin(aTrack.y)), side = vec2(-outward.y, outward.x);
        float s = u - 0.23, salt = aTrack.w * 6.28318;
        float curl = 0.24 * sin(4.1 * s + salt) + 0.076 * sin(9.2 * s - salt);
        float r = max(0.25, aTrack.x + s * aShape.x);
        vec2 xz = uReturn.xz + outward * r + side * aShape.x * aShape.z * curl;
        float lift = aShape.x * (0.032 + 0.056 * aShape.w) * (1.0 + sin(5.4 * s + salt));
        float y = max(gY(xz), uWater) + aTrack.z + lift;
        vec3 rest = vec3(xz.x, y, xz.y);
        arrival = firmamentOrder(rest - uReturn.xyz);
        return rest + firmamentWind(rest);
      }
      void main() {
        vUV = position.xy; vWisp = vec3(0.0, aTrack.w, 0.0);
        if (uReturn.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float u = position.x, arrival, unused;
        vec3 w = streamPoint(u, arrival);
        float age = uReturn.w - arrival + 0.015 - 0.014 * aShape.w;
        float life = smoothstep(0.0, 0.063, age) * (1.0 - smoothstep(0.082, 0.245, age));
        life *= 1.0 - smoothstep(0.925, 1.0, uReturn.w);
        vWisp.z = age;
        vec3 tangent = streamPoint(u + 0.018, unused) - w;
        vec3 widthDir = cross(tangent, cameraPosition - w);
        widthDir *= inversesqrt(max(dot(widthDir, widthDir), 1e-8));
        float taper = sin(clamp(u, 0.0, 1.0) * 3.14159);
        float width = aShape.y * (0.09 + 0.91 * taper) * (0.72 + 0.62 * smoothstep(0.0, 0.19, age));
        float pixel = max(0.001, -(viewMatrix * vec4(w, 1.0)).z / max(uPx, 1.0));
        float shown = max(width, 0.64 * pixel);
        vec3 p = w + widthDir * position.y * shown;
        vWisp.x = life * (width / shown) * (0.54 + 0.46 * aShape.w) * smoothstep(1.6, 6.0, distance(w, cameraPosition));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUV; varying vec3 vWisp;
      void main() {
        float u = vUV.x, y = vUV.y, salt = vWisp.y * 24.7;
        float crest = sin(u * 7.7 + salt - 3.4 * vWisp.z);
        float filigree = 0.41 * sin(u * 15.1 - salt) + 0.59 * crest;
        float split = y - 0.17 * filigree;
        float lip = exp(-11.0 * split * split);
        float strand = exp(-29.0 * (y - 0.46 * crest) * (y - 0.46 * crest));
        float fringe = (1.0 - smoothstep(0.20, 1.0, abs(y))) * (0.27 + 0.43 * lip + 0.30 * strand);
        float ends = smoothstep(0.0, 0.22, u) * (1.0 - smoothstep(0.62, 1.0, u));
        float opacity = fringe * ends * (0.38 + 0.62 * smoothstep(-0.68, 0.77, filigree)) * vWisp.x;
        vec3 tint = mix(vec3(0.47, 0.78, 1.03), vec3(1.12, 0.94, 0.76), 0.45 * lip + 0.31 * vWisp.y);
        gl_FragColor = vec4(tint, 0.56 * opacity);
      }`,
  }));
  mesh.name = 'Firmament return wind';
  mesh.visible = false; mesh.frustumCulled = false; mesh.renderOrder = 10.5;
  scene.add(mesh);
  return mesh;
}
