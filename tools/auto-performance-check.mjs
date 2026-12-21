// node tools/auto-performance-check.mjs [dist]
// Real local scenes. Simulate slow GPU completion under the launch cover,
// then slow visible frames in a separate scene. Never use real pointer lock.
import { chromium } from 'playwright-core';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { guard } from './no-pointer-lock.mjs';
import { localServer } from './serve.mjs';

guard(chromium);
const server = localServer(process.argv[2] || 'dist');
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({channel:'chrome', headless:true, args:['--mute-audio','--disable-background-networking']});
  const p = await browser.newPage({viewport:{width:1280,height:720}, serviceWorkers:'block'});
  p.setDefaultTimeout(15000);
  const errors = [], visits = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('framenavigated', frame => { if (frame === p.mainFrame()) visits.push(frame.url()) });
  await p.route('**/*', r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
  await p.routeWebSocket('**/*', s => s.close());
  await p.addInitScript(() => {
    window.events = [];
    window.patch = {track:(name, props) => events.push({name, props})};
    Object.defineProperty(navigator, 'deviceMemory', {value:2, configurable:true});
    const proto = WebGL2RenderingContext.prototype;
    const slowBoss = location.search.includes('boss=night');
    if (slowBoss) {
      // Force the legacy pre-building quality probe down to the bare arena.
      const read = proto.readPixels;
      proto.readPixels = function(...args) {
        const result = read.apply(this,args);
        if (!window.lab && args[2] === 1 && args[3] === 1 && args[6]?.byteLength === 4) {
          const end = performance.now() + 18;
          while (performance.now() < end) {}
        }
        return result;
      };
    }
    const fence = proto.fenceSync, wait = proto.clientWaitSync, release = new WeakMap();
    proto.fenceSync = function(...args) {
      const sync = fence.apply(this,args);
      if (sync && ((slowBoss && !window.lab) ||
          (window.lab?.timings.warm?.length === 7 && !lab.ready && !location.search.includes('meadow')))) {
        release.set(sync,performance.now()+95);
      }
      return sync;
    };
    proto.clientWaitSync = function(sync,...args) {
      return performance.now() < release.get(sync) ? this.TIMEOUT_EXPIRED : wait.call(this,sync,...args);
    };
    const frame = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => frame(t => {
      if (window.delayed) setTimeout(() => cb(t), 33);
      else cb(t);
    });
  });
  const ready = () => p.waitForFunction(() => window.lab?.ready, null, {timeout:100000});
  const visit = async route => {
    await p.goto(origin+'/?sandbox&nopad&nosound'+route, { waitUntil:'domcontentloaded' });
    await ready();
  };
  const state = () => p.evaluate(() => ({
    name:lab.grade.name, auto:lab.grade.auto, mode:lab.post.performanceMode, probes:lab.probes.length,
    saved:JSON.parse(localStorage.getItem('small-magic.settings')).quality,
    automatic:events.some(e => e.name === 'quality_picked' && e.props.quality_level === 'performance' && e.props.auto),
    lowCost:lab.timings.lowCost,
  }));
  const click = name => p.locator('[data-do="'+name+'"]:visible').first().click();
  const play = async () => { await p.mouse.click(760,410); await p.waitForTimeout(800) };
  await visit('');
  console.log('Slow launch', await state(), 'navigation count', visits.length);
  const s = await state();
  assert.equal(visits.length,2);
  assert.equal(s.name,'performance');
  assert(s.mode && s.auto && s.automatic && !s.probes);
  assert.equal(s.saved,'auto');
  await play();
  assert(await p.evaluate(() => events.some(e => e.name === 'sandbox_started' && e.props.auto && e.props.quality_level === 'performance')));
  await p.keyboard.press('p');
  await click('settings');
  assert.match(await p.locator('[data-do="quality"] small').innerText(), /auto.*performance/i);
  assert.equal(await p.locator('[data-do="restartQuality"]').count(),0);
  await visit('');
  assert.equal(visits.length,3);
  assert.equal((await state()).name,'performance');
  await visit('&map=meadow');
  console.log('Independent map',await state());
  assert.equal((await state()).name,'low');
  await play();
  await p.evaluate(() => { window.delayed = true });
  await p.waitForFunction(() => document.getElementById('grade-note').textContent.includes('Performance mode next'), null, {timeout:24000});
  assert.equal(visits.length,4,'Must not restart in play');
  assert.equal((await state()).name,'low');
  await p.keyboard.press('p');
  await click('restartQuality');
  await p.keyboard.press('Escape');
  await click('restartQuality');
  await Promise.all([p.waitForEvent('domcontentloaded',{timeout:45000}),click('applyQuality')]);
  await ready();
  assert.equal(visits.length,5);
  assert.equal((await state()).name,'performance');
  assert.equal((await state()).saved,'auto');
  console.log('PASS optional restart, retained Auto and independent caches');
  await play();
  await p.keyboard.press('p');
  await click('settings');
  await click('quality'); // Manual Performance
  await click('quality'); // Low
  await visit('');
  assert.equal((await state()).name,'low');
  assert.equal((await state()).auto,false);
  await visit('&q=high');
  assert.equal((await state()).name,'high');
  assert.equal(visits.length,7);
  await p.evaluate(() => localStorage.setItem('small-magic.settings',JSON.stringify({quality:'auto'})));
  await visit('&boss=night');
  const night = await state();
  console.log('Erebus',night);
  assert(night.auto && night.mode && night.automatic);
  assert(await p.evaluate(() => !!lab.nightFight && !lab.bare && !!lab.grade.buildings));
  assert.equal(visits.length,9);
  assert(!await p.evaluate(() => localStorage.getItem('small-magic.auto-performance.v1.hyperion')));
  await p.evaluate(() => localStorage.setItem('small-magic.settings',JSON.stringify({quality:'low'})));
  await visit('&boss=night');
  assert.equal((await state()).name,'low');
  assert.equal(visits.length,10);
  assert.deepEqual(errors,[]);
  console.log('PASS player and URL overrides, independent boss decisions and building retention');
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
}
