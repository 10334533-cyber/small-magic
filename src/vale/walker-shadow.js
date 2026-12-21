import * as THREE from 'three';
import { performanceDetail } from './environment-quality.js';

// A 192² tile covers 3.7 m. On Performance group vertices inside 12 mm
// bind-pose cells (~0.62 texel), only if the strongest joint, significant
// second joint and a narrow weight band agree. Choose an original vertex
// per cell once, so the mapping stays fixed as the wizard moves.
function shadowGeometry(g) {
  const { position, skinIndex, skinWeight } = g.attributes;
  if (!g.index || g.index.count < 12000 || !skinIndex || !skinWeight ||
      g.drawRange.start || g.drawRange.count < g.index.count || g.morphAttributes.position) return g;
  const cells = new Map(), remap = new Uint32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    const x = Math.round(position.getX(i) / .012);
    const y = Math.round(position.getY(i) / .012);
    const z = Math.round(position.getZ(i) / .012);
    const first = skinIndex.getX(i);
    const second = skinWeight.getY(i) > .02 ? skinIndex.getY(i) + 1 : 0;
    const band = Math.round(skinWeight.getX(i) * 16);
    // This packing is exact for the wizard. Pass unfamiliar rigs through.
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) >= 512 || first >= 128 || second >= 128) return g;
    const joints = first + 128 * (second + 128 * band);
    const key = x + 1024 * (y + 1024 * (z + 1024 * joints));
    const kept = cells.get(key);
    if (kept === undefined) cells.set(key, i);
    remap[i] = kept ?? i;
  }
  const source = g.index.array, indices = new source.constructor(source.length);
  let count = 0;
  for (let i = 0; i < source.length; i += 3) {
    const a = remap[source[i]], b = remap[source[i + 1]], c = remap[source[i + 2]];
    if (a === b || b === c || c === a) continue;
    indices[count++] = a;
    indices[count++] = b;
    indices[count++] = c;
  }
  if (!count || count === source.length) return g;
  // Share the actual GPU buffers. Only the depth pass uses this new index.
  const proxy = new THREE.BufferGeometry();
  proxy.setAttribute('position', position);
  proxy.setAttribute('skinIndex', skinIndex);
  proxy.setAttribute('skinWeight', skinWeight);
  proxy.setIndex(new THREE.BufferAttribute(indices.slice(0, count), 1));
  return proxy;
}

// At Low and Medium, sun depth for the scenery is deliberately reused for
// two or three frames. A moving figure baked into it shadows its own next
// pose and leaves a trail on the path. Draw only its casters into a small,
// body-relative depth tile each frame. Vertex buffers and bones stay shared.
export function walkerShadow(renderer, body, sun) {
  const size = 192;
  const scene = new THREE.Scene();
  const eye = new THREE.OrthographicCamera(-1.85, 1.85, 1.85, -1.85, .1, 30);
  const depth = new THREE.MeshDepthMaterial({ side:THREE.DoubleSide, colorWrite:false });
  const center = new THREE.Vector3();
  const casters = [];
  body.traverse(source => {
    if (!source.isMesh || !source.castShadow) return;
    const proxy = source.isSkinnedMesh
      ? new THREE.SkinnedMesh(performanceDetail ? shadowGeometry(source.geometry) : source.geometry, depth)
      : new THREE.Mesh(source.geometry, depth);
    // matrixWorld and bindMatrixInverse are updated by the real actor.
    proxy.matrixAutoUpdate = proxy.matrixWorldAutoUpdate = false;
    proxy.matrixWorld = source.matrixWorld;
    if (source.isSkinnedMesh) {
      proxy.skeleton = source.skeleton;
      proxy.bindMatrix = source.bindMatrix;
      proxy.bindMatrixInverse = source.bindMatrixInverse;
    }
    proxy.frustumCulled = false;
    scene.add(proxy);
    casters.push({ source, proxy });
  });
  const shadow = new THREE.Matrix4();
  const uniform = { value:false };
  // A comparison sampler must have a real depth texture even if the
  // receiving shader skips the lookup (High, first person and warmup).
  const map = new THREE.DepthTexture(size, size, THREE.UnsignedShortType);
  map.compareFunction = THREE.LessEqualCompare;
  map.minFilter = map.magFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(size, size, { depthTexture:map, generateMipmaps:false });
  renderer.initRenderTarget(target);
  let separate = false;
  function tier(enabled) {
    if (separate === enabled) return;
    separate = enabled;
    for (const { source } of casters) source.castShadow = !enabled;
    renderer.shadowMap.needsUpdate = true;
    uniform.value = false;
  }
  function draw(camera) {
    uniform.value = separate && body.visible && casters.length > 0;
    if (!uniform.value) return;
    body.updateMatrixWorld(true);
    for (const { source, proxy } of casters) {
      let visible = source.material.visible;
      for (let obj = source; obj && obj !== body; obj = obj.parent) visible &&= obj.visible;
      proxy.visible = visible;
    }
    center.setFromMatrixPosition(body.matrixWorld);
    center.y += 1.03;
    eye.position.copy(center).addScaledVector(sun, 5);
    eye.lookAt(center);
    eye.updateMatrixWorld();
    camera.updateMatrixWorld();
    shadow.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).multiply(camera.matrixWorld);
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.clearDepth();
    renderer.render(scene, eye);
    renderer.setRenderTarget(previous);
  }
  return { tier, draw, uniforms: {
    uWalkerOn:uniform, uWalkerView:{value:shadow}, tWalkerDepth:{value:map},
  } };
}

// One hardware-filtered comparison on receivers inside the tile. Keep
// displacement from the existing material by using its final view position.
export function receiveWalker(shader, light) {
  Object.assign(shader.uniforms, light.uniforms);
  shader.vertexShader = 'varying vec3 vWalkerClip; uniform mat4 uWalkerView; uniform bool uWalkerOn;\n' +
    shader.vertexShader.replace('#include <fog_vertex>', `#include <fog_vertex>
      vWalkerClip = uWalkerOn ? (uWalkerView * mvPosition).xyz : vec3(2.);
    `);
  shader.fragmentShader = 'varying vec3 vWalkerClip; uniform highp sampler2DShadow tWalkerDepth;\n' +
    shader.fragmentShader.replace('#include <opaque_fragment>', `
      if (all(lessThan(abs(vWalkerClip), vec3(1.)))) {
        vec3 uvw = vWalkerClip * .5 + .5;
        uvw.z -= .00065;
        outgoingLight.g = min(outgoingLight.g, texture(tWalkerDepth, uvw));
      }
      #include <opaque_fragment>`);
}
