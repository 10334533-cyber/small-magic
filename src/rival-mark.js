// The rival, seen at a glance: a line of his colour round his figure (a shell of it, a little wider, turned inside out,
// so only its edge shows past him), as wide on the screen near or far, so he is picked out of the grass and the
// stones at the far side of the ring as well as close by. The mark over him, and the arrow at the edge of the view
// when he is out of it, are the duel's HUD's (duel-hud.js, `drawRival`).
import * as THREE from 'three';

/** A line of `colour` round `figure` (a wizard's: wizard.js `make`), about `px` pixels wide at any distance: round his
 *  body, and not his staff (thin as it is, it would be filled with it) or the flat cards of light he carries. */
export function outlineFigure(figure, colour, px = 1.3) {
  const parts = [], shells = [];
  figure.figure.traverse((o) => {
    if (!o.isMesh || o.userData.shell || !o.geometry.attributes.normal) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (o.isSkinnedMesh && !mats.some((m) => m.transparent)) parts.push(o);
  });
  for (const o of parts) {
    // (in the body's own measure: a hundredth of the world's, as his bones have him)
    const wide = { value: 0 };
    const mat = new THREE.MeshBasicMaterial({ color: colour, side: THREE.BackSide, toneMapped: false, fog: false });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uWide = wide;
      // (each point moved out along its own way out, after the bones have moved it)
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uWide;')
        .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n#ifdef USE_SKINNING\ntransformed += normalize(objectNormal) * uWide;\n#else\ntransformed += normalize(normal) * uWide;\n#endif');
    };
    const s = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat);
    if (o.isSkinnedMesh) s.bind(o.skeleton, o.bindMatrix);
    s.userData.shell = true; s.frustumCulled = false; s.castShadow = s.receiveShadow = false;
    s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale);
    o.parent.add(s);
    shells.push({ s, o, wide });
  }
  const at = new THREE.Vector3(), size = new THREE.Vector3();
  return {
    /** Each frame: kept as wide on the screen as it is meant, however far he is. */
    update(camera, height) {
      figure.body.getWorldPosition(at);
      const far = Math.max(1, at.distanceTo(camera.position)), perPx = (2 * far * Math.tan((camera.fov * Math.PI) / 360)) / Math.max(1, height);
      const world = Math.min(0.3, perPx * px);
      for (const { o, wide } of shells) { o.getWorldScale(size); wide.value = world / Math.max(1e-6, size.y); }
    },
    set visible(v) { for (const { s } of shells) s.visible = v; },
  };
}
