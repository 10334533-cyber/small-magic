// node tools/mobile-page-check.mjs
// Compile the real page shaders against an isolated test pattern without
// starting a game, exposing a server, or loading any restricted assets.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    if (url.pathname === '/') return route.fulfill({contentType:'text/html', body:
      '<!doctype html><link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script>'});
    if (!/^\/(src|node_modules\/three\/build)\/[a-zA-Z0-9./-]+\.js$/.test(url.pathname)) return route.abort();
    return route.fulfill({ contentType:'application/javascript', body:await readFile(new URL('..' + url.pathname, import.meta.url)) });
  });
  const probe = async () => {
    const T = await import('three'), { createPage } = await import('/src/page.js');
    const r = new T.WebGLRenderer({preserveDrawingBuffer:true});
    r.setSize(400,225);
    r.autoClear = false;
    const gl = r.getContext(), pixels = new Uint8Array(400 * 225 * 4);
    const camera = new T.PerspectiveCamera(60,400/225,.12,6000);
    camera.position.set(0,0,5);
    camera.updateMatrixWorld();
    const world = new T.Scene(), sun = new T.Vector3(0,0,1);
    world.add(new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
      depthTest:false, depthWrite:false,
      vertexShader:'varying vec2 t; void main(){ t=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader:`
        varying vec2 t;
        void main() {
          float f = t.x > .5 ? t.x : t.x + t.y;
          vec3 c = mix(vec3(.02,.03,.08),vec3(.78,.6,.34),step(.5,fract(f*9.)));
          gl_FragColor=vec4(c,1.);
        }`,
    })));
    const boss = location.search.includes('boss');
    const results = [];
    for (const forceByte of [false,true]) {
      const has = r.extensions.has;
      if (forceByte) r.extensions.has = name => !name.includes('color_buffer_') && has.call(r.extensions,name);
      const pg = createPage(r,0,boss ? null : 'low',true);
      r.extensions.has = has;
      const at = new T.Vector3();
      pg.cleave({a:at,b:at,C:at,N:at,mode:0,age:0,haze:0,circle:0,split:0,fringe:0,focus:0});
      pg.aura(camera,null,0,0,null,0);
      pg.sear(camera);
      pg.dust(camera);
      pg.holeLook();
      await pg.compile(world,camera,null,() => Promise.resolve());
      const capture = () => {
        pg.render(world,camera,null,sun);
        gl.readPixels(0,0,400,225,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let hash = 0, diagonal = 0, straight = 0;
        for (let i=0; i<pixels.length; i+=4) {
          hash = (Math.imul(hash,31) + pixels[i]) | 0;
          const x = (i/4)%400, d = pixels[i]-pixels[i+4];
          if (x > 20 && x < 180) diagonal += d*d;
          if (x > 220 && x < 380) straight += d*d;
        }
        return {hash,diagonal,straight};
      };
      if (boss) {
        // Priming draws the original spell pass. A quiet night must look
        // identical, even when the sky flashes and the torchlight blooms.
        let path;
        const render = r.render;
        r.render = function(scene, cam) {
          if (scene !== world) path = scene.children.find(m => m.visible)?.material?.defines?.FIGHT_PAGE;
          return render.call(this,scene,cam);
        };
        pg.doom = .72; pg.doomTint(.86,.06,.05,.27);
        pg.heat = .24; pg.blaze = .15; pg.white = .12;
        capture();
        const first = pixels.slice();
        capture();
        const lit = path, steady = pixels.slice();
        let maxDiff = 0;
        for (let i=0;i<pixels.length;i++) maxDiff = Math.max(maxDiff, Math.abs(pixels[i]-first[i]));
        pg.ink = 1;
        const ink = capture(), spellPath = path;
        pg.ink = 0;
        const restored = capture();
        r.render = render;
        results.push({hdr:pg.hdr,lit,spellPath,maxDiff,ink,restored,
          same:steady.every((v,i) => v === pixels[i]),gl:gl.getError()});
        continue;
      }
      const full = capture(), daylight = capture();
      const linked = r.info.programs.length;
      pg.purpleLens(camera,{lens:1,centre:at,pinch:0,radius:1,clock:.2,impulse:.1,wave:.01},false);
      const purple = capture();
      pg.purpleLens(camera,null,false);
      const restored = capture();
      results.push({hdr:pg.hdr,full,daylight,purple,restored,relit:r.info.programs.length-linked,gl:gl.getError()});
    }
    r.dispose();
    return results;
  };
  await page.goto('http://localhost/?sandbox&boss=night&touch');
  for (const result of await page.evaluate(probe)) {
    assert.equal(result.gl, 0);
    assert.equal(result.lit, 1);
    assert.equal(result.spellPath, undefined);
    assert(result.maxDiff <= 1, 'Boss lighting drifted by ' + result.maxDiff + ' levels');
    assert.notEqual(result.ink.hash, result.restored.hash);
    assert(result.same);
    console.log('PASS mobile boss tint', result.hdr ? 'HDR' : 'RGBA8');
  }
  await page.goto('http://localhost/');
  const results = await page.evaluate(probe);
  assert.deepEqual(errors, []);
  assert.equal(results[1].hdr, false);
  for (const {hdr,full,daylight,purple,restored,relit,gl} of results) {
    assert.equal(gl, 0);
    assert.equal(relit, 0, 'Playing a spell had to link a new program');
    assert(daylight.diagonal > 0 && daylight.diagonal < full.diagonal * .9, 'No smoothing on diagonal edges');
    assert(daylight.straight >= full.straight * .95, 'Straight edges lost detail');
    assert.notEqual(purple.hash, daylight.hash);
    assert.deepEqual(restored, daylight);
    console.log('PASS mobile post', hdr ? 'HDR' : 'RGBA8');
  }
} finally {
  await browser.close();
}
