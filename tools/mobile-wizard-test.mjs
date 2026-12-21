/** CPU-only regression check. Reads a local MISSING_ASSETS.md export, creates no asset files. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Scene, PerspectiveCamera, Vector3 } from 'three';
import { buildMobileWizard, mobileWizard } from './mobile-wizard.mjs';

const file = new URL('../public/people/wizard.glb', import.meta.url);
if (!existsSync(file)) {
  console.log('Skipped mobile wizard test. See MISSING_ASSETS.md for wizard.glb.');
  process.exit(0);
}
const full = readFileSync(file);
const mobile = buildMobileWizard(full);
assert(mobile, 'Expected a compact wizard for the standard local export');
assert(mobile.length < full.length);
assert.throws(() => mobileWizard(full.subarray(0, 100)));

globalThis.location = { search: '?sandbox' };
globalThis.self = globalThis;
globalThis.ProgressEvent ??= class extends Event {};
const { loadWizard } = await import('../src/wizard.js');
const eye = new PerspectiveCamera();
const uniforms = { uNow: { value: 0 }, uSun: { value: new Vector3(0, 1, 0) } };
const opts = { air: { uniforms }, world: {}, scene: new Scene() };
// Test the real relative URLs and GLTFLoader with no server or GPU.
const fetchAsset = globalThis.fetch, RequestImpl = globalThis.Request;
const calls = [];
let unavailable = false;
globalThis.Request = class extends RequestImpl {
  constructor(path, init) { super(new URL(path, 'https://local.invalid/'), init); }
};
globalThis.fetch = async req => {
  const url = new URL(req.url ?? req);
  if (url.protocol === 'blob:') return fetchAsset(req);
  calls.push(url.pathname);
  if (url.pathname === '/people/wizard.glb') return new Response(full);
  if (url.pathname === '/people/wizard-mobile.glb' && !unavailable) return new Response(mobile);
  return new Response(null, { status: 404 });
};
let images = 0;
globalThis.createImageBitmap = async blob => {
  images++;
  return { width: 1, height: 1, encoded: new Uint8Array(await blob.arrayBuffer()), close() {} };
};
const original = (await loadWizard(opts)).make();
const first = images;
const compact = (await loadWizard({ ...opts, mobile: true })).make();
assert.deepEqual(calls, ['/people/wizard.glb', '/people/wizard-mobile.glb']);
assert.equal(images - first, 1, 'Only the colour map should be decoded');
function mesh(w) {
  let result;
  w.figure.traverse(o => { if (o.isSkinnedMesh) result = o; });
  assert(result?.material?.own?.tFigure?.value?.image?.encoded?.length);
  return result;
}
const a = mesh(original), b = mesh(compact);
assert.deepEqual(a.material.own.tFigure.value.image.encoded, b.material.own.tFigure.value.image.encoded);
assert.deepEqual(a.geometry.index.array, b.geometry.index.array);
for (const [name, attr] of Object.entries(a.geometry.attributes)) {
  assert.deepEqual(attr.array, b.geometry.attributes[name].array);
}
assert.deepEqual(a.skeleton.boneInverses, b.skeleton.boneInverses);
assert.deepEqual(original.names, compact.names);
assert(original.names.length >= 16);
let checked = 0;
for (const name of original.names) {
  assert.equal(original.seconds(name), compact.seconds(name));
  for (let i = 0; i <= 12; ++i) {
    const t = original.seconds(name) * i / 12;
    for (const w of [original, compact]) {
      w.show(name, t);
      w.update(1 / 60, eye);
      w.body.updateMatrixWorld(true);
    }
    for (const [key, bone] of Object.entries(original.bones)) {
      assert.deepEqual(bone.matrixWorld.elements, compact.bones[key].matrixWorld.elements, name + ' ' + key);
    }
    assert.deepEqual(original.held.heart(new Vector3()), compact.held.heart(new Vector3()));
    checked++;
  }
}
unavailable = true;
const warn = console.warn;
console.warn = () => {};
try {
  assert.equal(buildMobileWizard(full.subarray(0, 100)), null, 'Unsupported exports use the full figure');
  const fallback = (await loadWizard({ ...opts, mobile: true })).make();
  assert.deepEqual(calls.slice(-2), ['/people/wizard-mobile.glb', '/people/wizard.glb']);
  assert.deepEqual(fallback.names, original.names);
} finally {
  console.warn = warn;
  globalThis.fetch = fetchAsset;
  globalThis.Request = RequestImpl;
}
console.log({ bytes: [full.length, mobile.length], decodedImages: [first, 1], clips: original.names.length, poses: checked });
