// Use a preserved build on OLD_PORT for the independent pre-worker reference.
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { fitPlane } from '../src/meadow/fracture-math.js';
import assert from 'node:assert/strict';
guard(chromium);
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
async function check(port, mode) {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  try {
    await p.addInitScript((mode) => {
      window.received = new Set();
      window.Worker = class extends Worker {
        constructor(url, opt) {
          super(url, opt);
          if (opt?.name === 'Rift') {
            if (mode === 'fail') {
              this.terminate();
              throw Error('worker unavailable');
            }
            this.addEventListener('message', (e) => {
              if (e.data.type === 'fits') received.add(e.data.id);
            });
          }
        }
      };
    }, mode);
    await p.goto('http://127.0.0.1:' + port + '/?sandbox&hand=rift&capture&nopad&nosound');
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
    await p.addScriptTag({ content: 'window.fit=' + fitPlane.toString() });
    const results = await p.evaluate(async (mode) => {
      const w = lab.world,
        plan = w.planFault.bind(w);
      let planner;
      if (mode !== 'old') {
        w.planFault = (o, f, j) => {
          planner = j;
          return plan(o, f, j);
        };
        lab.step(1 / 60, 6);
        lab.spells.press();
        lab.step(1 / 60, 3);
        if (!planner) throw Error('missing planner');
        lab.rift.clear();
      }
      const hashes = [];
      let checked = 0;
      function verify(tile, x, z, size) {
        const expected = fit(w, x, x + size, z, z + size);
        if (!!expected !== !!tile) throw Error('collision occupancy mismatch');
        if (!expected) return;
        for (const k of ['a', 'bx', 'bz', 'off'])
          if (Math.abs(expected[k] - tile[k]) > 1e-11) throw Error('plane mismatch ' + [x, z, k, expected[k], tile[k]]);
        checked++;
        if (tile.children)
          tile.children.forEach((t, i) => verify(t, x + ((i % 2) * size) / 2, z + ((i >> 1) * size) / 2, size / 2));
      }
      for (const [x, z, h] of [
        [-16, 55, 3.1],
        [-16, 55, 2.31],
        [99, -92, 1.1],
      ]) {
        const o = { x, z, y: w.ground(x, z) },
          f = { x: Math.sin(h), z: Math.cos(h) };
        const target = received.size + (hashes.length ? 1 : 2);
        const t = plan(o, f, planner);
        if (mode === 'worker') {
          const stop = performance.now() + 15000;
          while (received.size < target && performance.now() < stop) await new Promise((r) => setTimeout(r, 10));
        }
        t.work(6);
        w.fault(t);
        if (mode === 'worker') {
          if (!t.fits) throw Error('no worker fits ' + JSON.stringify(planner.jobs));
          for (const [key, tile] of t.fits) {
            const [i, j] = key.split(',').map(Number);
            verify(tile, i * 4, j * 4, 4);
          }
        }
        const data = new Float64Array([...t.cells, ...t.heights, ...t.before, ...t.surface, ...t.depth]);
        const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data))).join('.');
        hashes.push(hash);
      }
      return { hashes, checked, jobs: planner?.jobs };
    }, mode);
    console.log(mode, results.checked, results.jobs);
    assert.deepEqual(errors, []);
    return results;
  } finally {
    await p.close();
  }
}
try {
  const current = process.env.PORT || 5608;
  const worker = await check(current, 'worker');
  assert(worker.checked > 100);
  const fallback = await check(current, 'fail');
  assert.equal(fallback.jobs.localTerrain, 3);
  assert.deepEqual(worker.hashes, fallback.hashes);
  if (process.env.OLD_PORT) assert.deepEqual(worker.hashes, (await check(process.env.OLD_PORT, 'old')).hashes);
  console.log('PASS');
} finally {
  await b.close();
}
