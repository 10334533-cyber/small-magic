import { BoxGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh } from 'three';

// Native spells address fixed array slots. Keep those arrays on the CPU
// and only submit active Earth pieces and clipped bodies to the GPU. Whole
// buildings use Bellwater's existing architecture batches and tree trunks
// are drawn by the grove's part texture.
export function createNativeOverlay(ctx, binding, earth, hidden) {
  const { mesh, ids, halves } = binding;
  const max = earth.length + 2 * (mesh.instanceMatrix.count - ids.length);
  const geo = new BoxGeometry();
  const draw = new InstancedMesh(geo, mesh.material, max);
  draw.name = 'Bellwater — native Earth and cut faces';
  draw.castShadow = draw.receiveShadow = true;
  draw.frustumCulled = false;
  draw.visible = false;
  draw.count = 0;
  draw.instanceMatrix.setUsage(DynamicDrawUsage);
  const src = [mesh.instanceMatrix],
    dst = [draw.instanceMatrix];
  for (const attr of ['aLook', 'aTint', 'aClip', 'aCut', 'aRound']) {
    const from = mesh.geometry.attributes[attr];
    const to = new InstancedBufferAttribute(new Float32Array(max * from.itemSize), from.itemSize);
    to.setUsage(DynamicDrawUsage);
    geo.setAttribute(attr, to);
    src.push(from);
    dst.push(to);
  }
  ctx.scene.add(draw);
  let n = 0;
  function copy(k) {
    for (let a = 0; a < src.length; a++) {
      const from = src[a].array,
        to = dst[a].array,
        width = src[a].itemSize;
      for (let j = 0; j < width; j++) to[n * width + j] = from[k * width + j];
    }
    n++;
  }
  function onMap(k) {
    const pos = binding.pos,
      i = k * 3;
    return pos[i + 2] > -60 && !(pos[i] > 395 && pos[i + 2] < -18);
  }
  function update() {
    n = 0;
    for (let i = 0; i < earth.length; i++) {
      const k = earth[i];
      if (onMap(k)) copy(k);
    }
    for (let i = 0; i < halves.length; i++) {
      const k = halves[i].src;
      if (hidden[k]) continue;
      if (binding.isOwner[k] && onMap(k)) copy(k);
      copy(ids.length + i);
    }
    draw.visible = n > 0;
    draw.count = n;
    if (!n) return;
    for (const attr of dst) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, n * attr.itemSize);
      attr.needsUpdate = true;
    }
  }
  return {
    draw,
    update,
    dispose() {
      ctx.scene.remove(draw);
      geo.dispose();
      draw.dispose();
    },
  };
}
