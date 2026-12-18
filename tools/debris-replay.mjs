// node --experimental-transform-types tools/debris-replay.mjs ../rift/solver-before.ts
// Record real moving flags, body radii and joint exclusions. Replay the CPU
// calculation only. The fake GPU sink records bytes; it has no GPU timing.
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { registerHooks } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GpuSolver3D } from '../vendor/three-avbd/src/avbd3d/gpu/solver.ts';
const orig = readFileSync(process.argv[2], 'utf8');
const url = new URL('../vendor/three-avbd/src/avbd3d/gpu/solver.ts?before', import.meta.url).href;
const hook = registerHooks({
  load(id, ctx, next) {
    if (id === url) return { shortCircuit: true, format: 'module-typescript', source: orig };
    return next(id, ctx);
  },
});
const { GpuSolver3D: Old } = await import(url);
hook.deregister();
guard(chromium);
async function capture() {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 810 } });
    const wait = (f) => p.waitForFunction(f, null, { timeout: 120000 });
    await p.goto('http://127.0.0.1:5608/?sandbox&hand=rift&nopad');
    await wait(() => window.lab?.ready);
    await p.waitForTimeout(1200);
    await p.mouse.click(720, 405);
    await wait(() => document.getElementById('title').hidden && lab.spells.cast.key === 'rift');
    await p.mouse.down();
    await wait(() => lab.rift.phase === 'hold');
    await p.mouse.up();
    await wait(() => lab.rift.phase === 'after');
    await p.waitForTimeout(2800);
    await p.evaluate(() => {
      const s = lab.ruin.world.solver,
        orig = s.uploadStatics;
      const groups = (window.sequence = []);
      let group,
        frame = 0;
      s.uploadStatics = function () {
        if (this.noCollideDirty || this.radiiDirty) group = null;
        else if (this.motionDirty && frame++ % 3 === 0 && frame < 601) {
          if (!group) {
            group = {
              radii: this.bodies.slice(0, this.bodyCount).map((b) => b.radius),
              entries: this.entries.map((e) => e.slice()),
              steps: [],
            };
            groups.push(group);
          }
          group.steps.push(this.bodies.slice(0, this.bodyCount).flatMap((b, i) => (b.dynamic ? [i] : [])));
        }
        return orig.call(this);
      };
    });
    await wait(() => lab.rift.phase === 'idle');
    return await p.evaluate(() => sequence);
  } finally {
    await browser.close();
  }
}
const data = process.argv[3] ? JSON.parse(readFileSync(process.argv[3])) : await capture();
if (!process.argv[3]) writeFileSync('../rift/settling.json', JSON.stringify(data));
const total = data.reduce((n, g) => n + g.steps.length, 0);
assert(total > 10);
function make(C, g) {
  return Object.assign(Object.create(C.prototype), {
    bodyCount: g.radii.length,
    bodies: g.radii.map((radius) => ({ radius, dynamic: false })),
    radiiDirty: true,
    noCollideDirty: false,
    entries: g.entries,
    large: [],
    movingRadii: new Float64Array(0),
    allRadii: new Float64Array(0),
    staticBuffer: { size: 1 << 25 },
    device: {
      queue: {
        writeBuffer(dest, offset, src) {
          dest.data = src;
        },
      },
    },
  });
}
const cases = data.map((g) => [g, make(Old, g), make(GpuSolver3D, g)]);
function set(s, ids) {
  for (const b of s.bodies) b.dynamic = false;
  for (const i of ids) s.bodies[i].dynamic = true;
}
function state(s) {
  return [
    s.cellSize,
    s.maxSmallRadius,
    s.fineRadius,
    s.fineCellSize,
    s.coarseDynamic,
    s.large,
    s.largeCount,
    s.noCollideCount,
    s.staticBuffer.data,
  ];
}
for (const [g, a, b] of cases) {
  a.uploadStatics();
  b.uploadStatics();
  for (const ids of g.steps) {
    set(a, ids);
    set(b, ids);
    a.radiiDirty = true;
    b.motionDirty = true;
    a.uploadStatics();
    b.uploadStatics();
    assert.deepEqual(state(a), state(b));
  }
}
// Interleave on identical inputs. High-resolution wall time avoids coarse
// Windows thread ticks. Discard two warm-up passes, then take per-state medians.
const median = (a) => {
  a.sort((a, b) => a - b);
  return (a[5] + a[6]) / 2;
};
let old = 0,
  updated = 0;
for (const pair of cases)
  for (const ids of pair[0].steps) {
    const timings = [[], [], []];
    for (let r = 0; r < 14; r++) {
      for (const k of r % 2 ? [2, 1] : [1, 2]) {
        const s = pair[k];
        set(s, ids);
        if (k === 1) s.radiiDirty = true;
        else s.motionDirty = true;
        const before = performance.now();
        s.uploadStatics();
        const us = (performance.now() - before) * 1000;
        if (r >= 2) timings[k].push(us);
      }
    }
    old += median(timings[1]);
    updated += median(timings[2]);
  }
console.log(
  'PASS',
  total,
  'states',
  cases.length,
  'groups. Mean of per-state medians, microseconds:',
  old / total,
  updated / total,
);
