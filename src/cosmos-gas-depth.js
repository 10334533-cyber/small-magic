// The air takes its light only from the stretch between the eye and the first solid thing.
import * as THREE from 'three';

export const GAS_DEPTH = /* glsl */ `
  uniform sampler2D uGasDepth;
  uniform vec2 uGasProjection;
  bool gasDepthAvailable() { return uGasProjection.y < 0.0; }
  float gasOpaqueDistance(vec3 worldRay) {
    if (!gasDepthAvailable()) return 1e8;
    float z = texelFetch(uGasDepth, ivec2(gl_FragCoord.xy), 0).r;
    if (z >= 1.0) return 1e8;
    float axial = -uGasProjection.y / max(1e-8, 1.0 - 2.0 * z - uGasProjection.x);
    return axial / max(1e-5, -(mat3(viewMatrix) * worldRay).z);
  }
  float marchDepth(vec3 firstGas, vec2 projection) {
    if (gasDepthAvailable()) return 0.0;
    float depth = -(viewMatrix * vec4(firstGas, 1.0)).z;
    return clamp(0.5 + 0.5 * (-projection.x + projection.y / max(depth, 1e-5)), 0.0, 1.0);
  }
`;

export function bindGasDepth(uniforms, clouds) {
  const plate = new THREE.WebGLRenderTarget(1, 1, {
    format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const projection = new THREE.Vector2();
  uniforms.uGasProjection = { value: projection };
  uniforms.uGasDepth = { value: plate.depthTexture };
  let lastFrame = -1, lastTarget = null, lastCamera = null;
  function readSolids(renderer, scene, camera) {
    const target = renderer.getRenderTarget(), frame = renderer.info.render.frame;
    if (frame === lastFrame && target === lastTarget && camera === lastCamera) return;
    lastFrame = frame; lastTarget = target; lastCamera = camera;
    projection.set(0, 0);
    if (!camera.isPerspectiveCamera || !target?.depthTexture || target.depthTexture.format !== THREE.DepthFormat) return;

    // Take the depth of this very drawing, after its figures. Keep the copy off the framebuffer being sampled.
    const gl = renderer.getContext(), state = renderer.state, props = renderer.properties;
    const source = props.get(target);
    const from = source.__webglMultisampledFramebuffer || source.__webglFramebuffer;
    if (!from) return;
    if (plate.depthTexture.type !== target.depthTexture.type) {
      plate.dispose(); plate.depthTexture.type = target.depthTexture.type;
    }
    plate.setSize(target.width, target.height);
    if (!props.get(plate).__webglFramebuffer) {
      renderer.initRenderTarget(plate);
      state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    }
    const to = props.get(plate).__webglFramebuffer;
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to);
    gl.blitFramebuffer(0, 0, target.width, target.height, 0, 0, target.width, target.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, from);
    const p = camera.projectionMatrix.elements;
    projection.set(p[10], p[14]);
  }
  for (const mesh of clouds) mesh.onBeforeRender = readSolids;
}
