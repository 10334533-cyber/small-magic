import * as THREE from 'three';

// All six fields of the Milky Way are stationary in sky space. Paint them once
// on a disc with equal area per solid angle, allowing a little below the horizon.
// The stars, eclipse, sky rotation, moon, aurora and cloud lighting stay live.
// Two 384px tiles in one RGBA8 texture take 1.125 MiB, with a spare channel for
// the original drifting cloud field. The texture is local to this fight.
export function cacheNightSky(renderer, material, noise) {
  const size = 384;
  const target = new THREE.WebGLRenderTarget(size, size * 2, { depthBuffer: false });
  target.texture.name = 'Erebus sky fields';
  material.uniforms.tNightFields = { value: target.texture };
  material.defines.CACHED_NIGHT = 1;
  function paint() {
    const shader = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: noise + /* glsl */ `
        void main() {
          vec2 uv = gl_FragCoord.xy / ${size}.0;
          vec2 disc = (fract(uv) - .5) / .48;
          float y = 1. - dot(disc, disc);
          vec3 d = vec3(disc.x, 0., disc.y) * sqrt(max(0., 1. + y));
          d.y = y;
          if (uv.y < 1.) {
            gl_FragColor = vec4(nFbm(d * 2.6 + 11.), nFbm(d * 6.5 + 2.),
                                nFbm(d * 17. + 5.), nFbm(d * 4.6 + vec3(9.,1.,4.)));
          } else {
            vec2 p = fract(uv) * vec2(16., 14.) - 7.;
            float cloud = fbm(p * .9 + 3.) + .22 * fbm(p * 3.3);
            gl_FragColor = vec4(nFbm(d * 5.2 + 20.), nFbm(d * 3.1 + 40.), cloud, 1.);
          }
        }`,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader);
    quad.frustumCulled = false;
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(quad, new THREE.Camera());
    } finally {
      renderer.setRenderTarget(previous);
      quad.geometry.dispose();
      shader.dispose();
    }
  }
  paint();
  renderer.domElement.addEventListener('webglcontextrestored', paint);
  material.addEventListener('dispose', () => {
    renderer.domElement.removeEventListener('webglcontextrestored', paint);
    target.dispose();
  });
}
