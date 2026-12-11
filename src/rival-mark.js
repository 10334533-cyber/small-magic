// The rival, seen when he would be lost, in one of a few ways to try (Settings, Rival; `?rival=`):
//   lost:    nothing while he can be seen. Where something stands between, the part of him behind it shows through it,
//            a red glow in his shape; out of view, an arrow at the edge of it points the way to him (duel-hud.js).
//   rim:     a soft red light along his edges, always; and the arrow.
//   outline: a thin red line round him, a mark over his head, and the arrow.
//   off:     none of it.
// Each is a copy of his body, moved by his bones, drawn in its own way: the glow through things before him (so only the
// world is there to be behind, not his own arms), the rim after him, the line before him and wider.
import * as THREE from 'three';

export const WAYS = { lost: 'when hidden', rim: 'rim light', outline: 'outline', off: 'off' };
/** Which way is on now: Settings (main.js) sets it, the duel and its HUD read it each frame. */
export const SEEN = { way: 'lost' };

const VERT = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  uniform float uWide;
  varying vec3 vN; varying vec3 vV;
  void main() {
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    transformed += normalize(objectNormal) * uWide;
    #include <defaultnormal_vertex>
    #include <project_vertex>
    vN = normalize(transformedNormal); vV = normalize(-mvPosition.xyz);
  }`;
// (how far round from facing the eye: 0 face on, 1 at his edge)
const FRAG = /* glsl */ `
  uniform vec3 uCol; uniform float uFlat; uniform float uPow;
  varying vec3 vN; varying vec3 vV;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);
    gl_FragColor = vec4(uCol * mix(f, 1.0, uFlat), 1.0);
  }`;

function copyOf(o, mat, order) {
  const s = new THREE.SkinnedMesh(o.geometry, mat);
  s.bind(o.skeleton, o.bindMatrix);
  s.userData.shell = true; s.frustumCulled = false; s.castShadow = s.receiveShadow = false; s.renderOrder = order;
  s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale);
  o.parent.add(s);
  return s;
}

/** The ways of showing `figure` (a wizard's: wizard.js `make`), in red. */
export function markFigure(figure, colour = '#ff2a1f') {
  const bodies = [];
  figure.figure.traverse((o) => {
    if (!o.isSkinnedMesh || o.userData.shell || !o.geometry.attributes.normal) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (!mats.some((m) => m.transparent)) bodies.push(o);
  });
  const red = new THREE.Color(colour);
  const made = (u, extra) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, toneMapped: false, fog: false, depthWrite: false,
    uniforms: { uWide: { value: 0 }, uCol: { value: red.clone().multiplyScalar(u.k) }, uFlat: { value: u.flat }, uPow: { value: u.pow } }, ...extra,
  });
  // (through what stands before him: only where the world is nearer than he is; light added, so stone and grass show under it)
  const glow = made({ k: 0.75, flat: 0.35, pow: 1.5 }, { depthFunc: THREE.GreaterDepth, blending: THREE.AdditiveBlending });
  // (along his edges, over him: light added, strongest where his skin turns away)
  const rim = made({ k: 1.4, flat: 0, pow: 6 }, { blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // (a wider copy of him turned inside out, before him: he is drawn over all of it but its edge)
  const line = made({ k: 1.8, flat: 1, pow: 1 }, { side: THREE.BackSide });
  const sets = { lost: [], rim: [], outline: [] };
  for (const o of bodies) {
    o.renderOrder = 2;
    sets.lost.push(copyOf(o, glow, 1));
    sets.rim.push(copyOf(o, rim, 3));
    sets.outline.push(copyOf(o, line, 1));
  }
  const at = new THREE.Vector3(), size = new THREE.Vector3();
  return {
    /** Each frame: the way that is on shown, and the line kept as wide on the screen as it is meant, however far he is. */
    update(camera, height, alive) {
      for (const [k, list] of Object.entries(sets)) { const on = alive && SEEN.way === k; for (const s of list) s.visible = on; }
      if (!alive || SEEN.way !== 'outline' || !bodies.length) return;
      figure.body.getWorldPosition(at);
      const far = Math.max(1, at.distanceTo(camera.position)), perPx = (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
      bodies[0].getWorldScale(size);
      line.uniforms.uWide.value = Math.min(0.3, perPx * 1.6) / Math.max(1e-6, size.y);
    },
  };
}
