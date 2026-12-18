import * as THREE from 'three';

// Three splits RGBA updateRanges into one texSubImage2D per row. A single
// crater can touch hundreds of rows on two atlases. Instead give Three a
// source rectangle over the same typed array, once, before the next render.
// The source is never bound as a sampler, so it has no second GPU allocation.
export function terrainUploads(scene, renderer, map) {
  const flags = new URLSearchParams(globalThis.location?.search);
  if (!renderer?.copyTextureToTexture || flags.get('groundfast') === '0' || flags.get('groundupload') === '0') return null;
  const maps = new Map();
  let pending = false;
  const previous = scene.onBeforeRender;
  scene.onBeforeRender = function (r) {
    previous?.apply(this, arguments);
    if (!pending) return;
    pending = false;
    for (const [tex, { source, boxes }] of maps) {
      if (!boxes.length) continue;
      if (r !== renderer) tex.needsUpdate = true;
      // A pending full upload supersedes all local edits, e.g. on reset.
      if (tex.userData.uploaded === tex.version) {
        for (const box of boxes) r.copyTextureToTexture(source, tex, box, box.min);
      }
      boxes.length = 0;
    }
  };
  return function dirty(tex, box, contactOnly = false) {
    // Texture.version controls Three's own uploads. Local copies bypass
    // those, so give CPU cullers and water contacts a shared edit number.
    const info = tex.userData;
    // A contact-only write changes neither height nor the culling bounds.
    if (contactOnly) {
      if (info.uploaded !== tex.version) return; // already covered by a full upload
    } else info.terrainRevision = (info.terrainRevision ?? tex.version) + 1;
    if (!box || info.uploaded !== tex.version) {
      tex.needsUpdate = true;
      return;
    }
    const { data, width, height } = tex.image, scale = width / map.size;
    const x = Math.max(0, Math.floor((box[0] - map.x0) * scale) - 1);
    const z = Math.max(0, Math.floor((box[1] - map.z0) * scale) - 1);
    const endX = Math.min(width, Math.ceil((box[2] - map.x0) * scale) + 2);
    const endZ = Math.min(height, Math.ceil((box[3] - map.z0) * scale) + 2);
    if (x >= endX || z >= endZ) return;
    let packet = maps.get(tex);
    if (!packet) {
      const source = new THREE.DataTexture(data, width, height, tex.format, tex.type);
      maps.set(tex, packet = { source, boxes: [] });
    }
    pending = true;
    // Keep spatially separate hits independent. Merge nearby tree roots,
    // shadows and craters instead of dispatching one call for every root.
    const { boxes } = packet;
    for (const b of boxes) {
      if (x > b.max.x + 4 || z > b.max.y + 4 || endX < b.min.x - 4 || endZ < b.min.y - 4) continue;
      b.min.set(Math.min(x, b.min.x), Math.min(z, b.min.y));
      b.max.set(Math.max(endX, b.max.x), Math.max(endZ, b.max.y));
      return;
    }
    if (boxes.length >= 48) tex.needsUpdate = true;
    else boxes.push(new THREE.Box2(new THREE.Vector2(x, z), new THREE.Vector2(endX, endZ)));
  };
}
