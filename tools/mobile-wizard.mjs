/**
 * Build only inside the local game. Neither wizard file belongs in Git.
 * The wizard.js shader reads just the original diffuse map. His right
 * fingers are posed around the staff, so wizard.js discards their tracks.
 */
import assert from 'node:assert/strict';

const GLB = 0x46546c67, JSON_CHUNK = 0x4e4f534a, BIN_CHUNK = 0x004e4942;
const align = n => Math.ceil(n / 4) * 4;

export function mobileWizard(source) {
  const jsonLength = source.readUInt32LE(12), bin = 28 + jsonLength;
  assert(source.readUInt32LE(0) === GLB && source.readUInt32LE(4) === 2 &&
    source.readUInt32LE(8) === source.length && source.readUInt32LE(16) === JSON_CHUNK &&
    source.readUInt32LE(bin - 4) === BIN_CHUNK && source.readUInt32LE(bin - 8) === source.length - bin);
  const doc = JSON.parse(source.toString('utf8', 20, bin - 8));
  assert(align(doc.buffers[0].byteLength) === source.length - bin);

  // Restrict this rewrite to the Blender export in tools/wizard.py. Unknown
  // extensions may reference accessors or buffer views in their own data.
  assert(doc.buffers.length === 1 && !doc.buffers[0].uri && doc.materials.length === 1);
  assert((doc.extensionsUsed ?? []).every(x => ['EXT_texture_webp', 'KHR_materials_specular'].includes(x)));
  const material = doc.materials[0];
  const base = material.pbrMetallicRoughness.baseColorTexture;
  const texture = doc.textures[base.index];
  assert(texture.extensions?.EXT_texture_webp?.source === undefined || texture.source === undefined);
  const sourceImage = texture.extensions?.EXT_texture_webp ?? texture;
  const image = doc.images[sourceImage.source];
  assert(image.bufferView !== undefined && !image.uri && (base.texCoord ?? 0) === 0);
  doc.materials = [{ name: material.name, doubleSided: material.doubleSided,
    pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }];
  doc.textures = [texture];
  doc.images = [image];
  sourceImage.source = 0;
  for (const key of ['extensionsUsed', 'extensionsRequired']) {
    if (!doc[key]) continue;
    doc[key] = doc[key].filter(x => x !== 'KHR_materials_specular');
    if (!doc[key].length) delete doc[key];
  }

  const views = [], accessors = [], viewIds = new Map(), accessorIds = new Map();
  let bytes = 0;
  function view(index) {
    if (viewIds.has(index)) return viewIds.get(index);
    const v = doc.bufferViews[index];
    assert(v.buffer === 0 && (v.byteOffset ?? 0) + v.byteLength <= doc.buffers[0].byteLength);
    const id = views.push({ ...v, byteOffset: bytes }) - 1;
    viewIds.set(index, id);
    bytes += align(v.byteLength);
    return id;
  }
  function use(index) {
    if (accessorIds.has(index)) return accessorIds.get(index);
    const a = doc.accessors[index];
    assert(!a.sparse && a.bufferView !== undefined);
    const id = accessors.push({ ...a, bufferView: view(a.bufferView) }) - 1;
    accessorIds.set(index, id);
    return id;
  }
  image.bufferView = view(image.bufferView);
  for (const mesh of doc.meshes) for (const p of mesh.primitives) {
    assert(p.material === 0 && !p.targets);
    if (p.indices !== undefined) p.indices = use(p.indices);
    for (const key in p.attributes) p.attributes[key] = use(p.attributes[key]);
  }
  for (const skin of doc.skins) skin.inverseBindMatrices = use(skin.inverseBindMatrices);
  for (const clip of doc.animations) {
    const kept = clip.channels.filter(c => !/RightHand(Thumb|Index|Middle|Ring|Pinky)/.test(doc.nodes[c.target.node].name));
    // GLTFLoader computes duration before wizard.js filters the finger tracks.
    // Keep every track if the removed keys would shorten the clip.
    const end = channels => Math.max(...channels.map(c => doc.accessors[clip.samplers[c.sampler].input].max?.[0]));
    if (kept.length && end(kept) === end(clip.channels)) clip.channels = kept;
    const samplers = [];
    for (const c of clip.channels) {
      const s = clip.samplers[c.sampler];
      c.sampler = samplers.push({ ...s, input: use(s.input), output: use(s.output) }) - 1;
    }
    clip.samplers = samplers;
  }
  const originals = doc.bufferViews;
  doc.bufferViews = views;
  doc.accessors = accessors;
  doc.buffers[0].byteLength = bytes;
  const json = Buffer.from(JSON.stringify(doc)), size = align(json.length);
  const out = Buffer.alloc(28 + size + bytes);
  [GLB, 2, out.length, size, JSON_CHUNK].forEach((v, i) => out.writeUInt32LE(v, i * 4));
  json.copy(out, 20);
  out.fill(32, 20 + json.length, 20 + size);
  out.writeUInt32LE(bytes, 20 + size);
  out.writeUInt32LE(BIN_CHUNK, 24 + size);
  for (const [index, id] of viewIds) {
    const start = bin + (originals[index].byteOffset ?? 0);
    source.copy(out, 28 + size + views[id].byteOffset, start, start + views[id].byteLength);
  }
  return out;
}

// No variant means the existing loader and preload both use wizard.glb.
export function buildMobileWizard(source) {
  let packed;
  try {
    packed = mobileWizard(source);
  } catch (e) {
    console.warn('Unrecognized wizard export, keeping the complete figure on mobile.', e.message);
    return null;
  }
  if (packed.length >= source.length) return null;
  console.log('Mobile wizard:', packed.length, 'bytes, saved', source.length - packed.length);
  return packed;
}
