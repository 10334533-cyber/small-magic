// node --test tools/desktop-post-check.mjs
// Inspect the real materials selected for each frame without a WebGL context.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';

globalThis.location = { search: '?sandbox&boss=night&q=performance' };
const { createPage } = await import('../src/page.js');
const { performanceDetail } = await import('../src/vale/environment-quality.js');
const { mobileDevice, touchBoss } = await import('../src/mobile-device.js');

for (const hdr of [true, false]) test(`desktop boss lighting and spell transitions (${hdr ? 'HDR' : 'RGBA8'})`, () => {
  assert(!mobileDevice && !touchBoss && performanceDetail);
  const camera = new PerspectiveCamera(), world = new Scene(), sun = new Vector3(0, 0, -1);
  let pass, probes = 0;
  const renderer = {
    getDrawingBufferSize: v => v.set(1280, 720),
    extensions: { has: () => hdr },
    getContext: () => ({
      isContextLost: () => false, FRAMEBUFFER_COMPLETE: 1,
      checkFramebufferStatus() { probes++; return 1; },
    }),
    setRenderTarget() {}, setClearColor() {}, clear() {},
    render(scene) {
      if (scene === world) return;
      const visible = scene.children.filter(m => m.visible);
      assert.equal(visible.length, 1);
      pass = visible[0].material;
    },
  };
  const page = createPage(renderer, 4, null, performanceDetail);
  const at = new Vector3(0, 0, -5);
  page.cleave({ a: at, b: at, C: at, N: at, mode: 0, age: 0, haze: 0, circle: 0, split: 0, fringe: 0, focus: 0 });
  page.sear(camera);
  page.dust(camera);
  function heat(target) {
    target.aura(camera, at, 3, .6, null, 1);
    target.haze(camera, [{ x: 0, y: 0, z: -5, r: 1, k: 1, seed: 4 }], 1, 1);
  }
  function draw() {
    page.render(world, camera, null, sun);
    return pass;
  }
  assert.equal(page.samples, 0);
  assert.equal(page.sunSteps, 4);
  assert.equal(page.hdr, hdr);
  heat(page);
  const spell = draw(); // Prime the full spell program during loading.
  assert.equal(spell.defines.PERFORMANCE_PAGE, 1);
  assert.equal(spell.defines.QUIET_PAGE, undefined);
  assert.equal(spell.uniforms.uPuffC.value.x, 0);
  assert.equal(spell.uniforms.uAura.value.z, 0);
  page.doom = .72;
  page.white = .12;
  page.blaze = .15;
  const lit = draw();
  assert.equal(lit.defines.FIGHT_PAGE, 1);
  assert.equal(lit.uniforms, spell.uniforms);
  page.ink = 1;
  assert.equal(draw(), spell);
  page.ink = 0;
  assert.equal(draw(), lit);
  const standard = createPage(renderer, 4);
  heat(standard);
  standard.render(world, camera, null, sun);
  assert.equal(pass.defines.PERFORMANCE_PAGE, undefined);
  assert.equal(pass.defines.QUIET_PAGE, undefined);
  assert.equal(pass.uniforms.uPuffC.value.x, 1);
  assert(pass.uniforms.uAura.value.z > 0);
  assert.equal(standard.samples, 4);
  assert.equal(probes, hdr ? 1 : 0);
});
