// The rival, easier to see while he can be seen, and never where he can't: everything here is hidden by whatever is
// before him (stone, tree, grass), as he is. In one of a few ways to try (Settings, Rival shown; `?rival=`):
//   rim:     a red light along his edges, faint close by and stronger the further he is, when he is small and lost in
//            the meadow;
//   mark:    a small red mark over his head, only at a distance;
//   both:    the rim and the mark;
//   outline: a thin red line round him;
//   off:     none of it.
// The rim and the line are copies of his body, moved by his bones: the rim drawn over him, the line before him and
// wider, so only its edge is left round him.
import * as THREE from 'three';

export const WAYS = { both: 'rim and mark', rim: 'rim light', mark: 'mark', outline: 'outline', off: 'off' };
/** Which way is on now: Settings (main.js) sets it, the duel reads it each frame. */
export const SEEN = { way: 'both' };

const VERT = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  uniform float uWide; uniform float uPow;
  varying float vF;
  void main() {
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    transformed += normalize(objectNormal) * uWide;
    #include <defaultnormal_vertex>
    #include <project_vertex>
    // (how far round from facing the eye: 0 face on, 1 at his edge; at each corner, so it runs smooth over his folds)
    vF = pow(1.0 - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz))), uPow);
  }`;
const FRAG = /* glsl */ `
  uniform vec3 uCol; uniform float uFlat;
  varying float vF;
  void main() { gl_FragColor = vec4(uCol * mix(vF, 1.0, uFlat), 1.0); }`;

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The ways of showing `figure` (a wizard's: wizard.js `make`), in red; the mark is put in `scene`, and shown only while
 *  nothing stands between: `ground(x, z)` is the height of the land, `skip` the figures that hide nothing. */
export function markFigure(figure, scene, ground, skip = [], colour = '#ff2a1f') {
  const bodies = [];
  figure.figure.traverse((o) => {
    if (!o.isSkinnedMesh || o.userData.shell || !o.geometry.attributes.normal) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (!mats.some((m) => m.transparent)) bodies.push(o);
  });
  const red = new THREE.Color(colour);
  const made = (flat, extra) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, toneMapped: false, fog: false, depthWrite: false,
    uniforms: { uWide: { value: 0 }, uPow: { value: 4 }, uCol: { value: red.clone() }, uFlat: { value: flat } }, ...extra,
  });
  // (over him, light added: drawn only where he is, and where he is seen)
  const rim = made(0, { blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // (a wider copy of him turned inside out, before him: he is drawn over all of it but its edge)
  const line = made(1, { side: THREE.BackSide });
  line.uniforms.uCol.value.multiplyScalar(1.8);
  const rims = [], lines = [];
  for (const o of bodies) {
    o.renderOrder = 2;
    for (const [mat, order, list] of [[rim, 3, rims], [line, 1, lines]]) {
      const s = new THREE.SkinnedMesh(o.geometry, mat);
      s.bind(o.skeleton, o.bindMatrix);
      s.userData.shell = true; s.frustumCulled = false; s.castShadow = s.receiveShadow = false; s.renderOrder = order;
      s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale);
      o.parent.add(s); list.push(s);
    }
  }
  // The mark: a small red point downward, as large on the screen near or far, behind what is before it as he is
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.beginPath(); g.moveTo(10, 14); g.lineTo(54, 14); g.lineTo(32, 52); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#3a0705'; g.stroke(); g.fillStyle = '#ff3326'; g.fill();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, sizeAttenuation: false, depthWrite: false, toneMapped: false, fog: false, transparent: true }));
  mark.center.set(0.5, 0); mark.renderOrder = 4; mark.visible = false;
  scene.add(mark);

  // Whether he could be seen from the eye: a line to his head and one to his chest, either clear of the stones, the trees
  // and the land. (What hides: whatever is solid and writes depth, but the land itself, the sky and the far hills, which
  // are measured by the land's height along the line; looked again ten times a second.)
  let hides = null;
  const rc = new THREE.Raycaster(), to = new THREE.Vector3(), dir = new THREE.Vector3();
  const mine = (o) => { for (let p = o; p; p = p.parent) if (skip.includes(p) || p === figure.figure) return true; return false; };
  const findHides = () => {
    hides = [];
    scene.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.isSprite || o.userData.shell || mine(o)) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.transparent || !m.depthWrite || o.geometry.attributes.position.count > 20000) return;
      hides.push(o);
    });
  };
  const clear = (eye, x, y, z) => {
    to.set(x, y, z); dir.subVectors(to, eye); const len = dir.length(); dir.divideScalar(len);
    for (let i = 1; i < 16; i++) { const k = (i / 16) * len, py = eye.y + dir.y * k; if (ground(eye.x + dir.x * k, eye.z + dir.z * k) > py) return false; }
    rc.set(eye, dir); rc.near = 0.5; rc.far = len - 0.4;
    for (const o of hides) if (o.visible && rc.intersectObject(o, false).length) return false;
    return true;
  };
  let seen = 0, seenAt = 0, could = true;
  const at = new THREE.Vector3(), size = new THREE.Vector3();
  let t = 0;
  return {
    /** Each frame, while he is `on` (alive and the round going): the way that is on, sized for how far he is; `feet`, where he stands. */
    update(camera, height, on, dt, feet) {
      const way = on ? SEEN.way : 'off';
      figure.body.getWorldPosition(at);
      const far = Math.max(1, at.distanceTo(camera.position)), perPx = (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
      const k = smooth(8, 30, far);
      for (const s of rims) s.visible = way === 'rim' || way === 'both';
      for (const s of lines) s.visible = way === 'outline';
      rim.uniforms.uCol.value.copy(red).multiplyScalar(0.25 + 1.35 * k);
      rim.uniforms.uPow.value = 4.5 - 2.5 * k;
      if (way === 'outline' && bodies.length) { bodies[0].getWorldScale(size); line.uniforms.uWide.value = Math.min(0.3, perPx * 1.6) / Math.max(1e-6, size.y); }
      const marking = way === 'mark' || way === 'both';
      if (marking && (seenAt -= dt) <= 0) {
        seenAt = 0.1; if (!hides) findHides();
        could = clear(camera.position, feet.x, feet.y + 1.75, feet.z) || clear(camera.position, feet.x, feet.y + 1.1, feet.z);
      }
      seen += ((marking && could ? 1 : 0) - seen) * Math.min(1, dt * 10);
      const shown = seen * smooth(10, 18, far);
      mark.visible = shown > 0.01;
      if (!mark.visible) return;
      t += dt;
      mark.material.opacity = shown;
      // (about 16 pixels across on a screen 720 high, whatever the screen)
      const across = (16 / 360) * Math.tan((camera.fov * Math.PI) / 360);
      mark.scale.set(across, across, 1);
      mark.position.set(feet.x, feet.y + 2.35 + 0.08 * Math.sin(t * 4) * far * across, feet.z);
    },
  };
}
