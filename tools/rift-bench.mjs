import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import fs from 'node:fs';
import { cpus } from 'node:os';
guard(chromium);
let last = performance.now();
const gaps = [];
const timer = setInterval(() => {
  const now = performance.now();
  if (now - last > 23) gaps.push([Date.now(), now - last]);
  last = now;
}, 5);
timer.unref();
// Sample the whole machine independently of the browser's renderer.
const hostCpu = [];
function machine() {
  let idle = 0,
    total = 0;
  for (const { times } of cpus()) {
    idle += times.idle;
    total += times.user + times.sys + times.nice + times.irq + times.idle;
  }
  return { idle, total, at: Date.now() };
}
let prev = machine();
function sample() {
  const next = machine();
  if (next.total > prev.total)
    hostCpu.push({
      start: prev.at,
      end: next.at,
      busy: Math.round(100 * (1 - (next.idle - prev.idle) / (next.total - prev.total))),
    });
  prev = next;
}
setInterval(sample, 200).unref();
const label = process.argv[2] || 'bench';
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
try {
  const p = await b.newPage({
    viewport: { width: Number(process.env.WIDTH || 1440), height: (Number(process.env.WIDTH || 1440) * 9) / 16 },
  });
  p.on('pageerror', (e) => console.error(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(-450));
  });
  const wait = (fn) => p.waitForFunction(fn, null, { timeout: 95000 });
  await p.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window);
    window.rows = [];
    if (window.GPUQueue)
      for (const [proto, key] of [
        [GPUQueue.prototype, 'writeBuffer'],
        [GPUQueue.prototype, 'submit'],
        [GPUDevice.prototype, 'createBuffer'],
      ]) {
        const fn = proto[key];
        proto[key] = function (...args) {
          if (window.row) row[key] = (row[key] || 0) + 1;
          return fn.apply(this, args);
        };
      }
    const gl = WebGL2RenderingContext.prototype;
    for (const key of [
      'compileShader',
      'linkProgram',
      'getProgramParameter',
      'getUniformLocation',
      'getActiveUniform',
      'bufferData',
      'bufferSubData',
      'texImage2D',
      'texSubImage2D',
    ]) {
      const f = gl[key];
      gl[key] = function (...args) {
        if (!window.row) return f.apply(this, args);
        const a = performance.now(),
          ret = f.apply(this, args),
          dt = performance.now() - a;
        if (key === 'linkProgram' || dt > 1) row[key] = (row[key] || 0) + (key === 'linkProgram' ? 1 : dt);
        return ret;
      };
    }
    window.requestAnimationFrame = (fn) =>
      raf((ts) => {
        if (!window.logFrames) return fn(ts);
        const row = { start: performance.now(), wall: Date.now(), ts, phase: lab.rift.phase };
        window.row = row;
        fn(ts);
        if (row.sim != null) {
          row.cpu = performance.now() - row.start;
          row.broken = lab.ruin.broken;
          rows.push(row);
        }
        window.row = null;
      });
  });
  // A/B only in the instrumented Playwright page. Keep the disk build untouched.
  if (process.env.AB)
    await p.route('**/assets/index-*.js', async (route) => {
      const response = await route.fetch();
      const js = await response.text();
      const body = js
        .replace('if(this.releasing)return', 'if(globalThis.baselinePhysics||this.releasing)return')
        .replace('this.reuseSnapshot&&', '!globalThis.baselinePhysics&&this.reuseSnapshot&&');
      assert.equal(body.split('globalThis.baselinePhysics').length, 3);
      await route.fulfill({ response, body });
    });
  await p.goto(
    'http://127.0.0.1:' + (process.env.PORT || 5608) + '/?sandbox&hand=rift&nopad' + (process.env.OPTS || ''),
  );
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(720, 405);
  await wait(() => document.getElementById('title').hidden && lab.spells.cast.key === 'rift');
  console.log(
    await p.evaluate(() => {
      function wrap(o, name, key) {
        const f = o[name];
        if (!f) return;
        o[name] = function (...args) {
          if (!window.row) return f.apply(this, args);
          const a = performance.now();
          const res = f.apply(this, args);
          row[key] = (row[key] || 0) + (performance.now() - a);
          return res;
        };
      }
      wrap(lab.ruin, 'update', 'sim');
      if (lab.ruin.world) {
        wrap(lab.ruin.world.solver, 'uploadStatics', 'statics');
        wrap(lab.ruin.world, 'update', 'physics');
        rowStats();
      }
      function rowStats() {
        const f = lab.ruin.update;
        lab.ruin.update = function (...args) {
          const result = f.apply(this, args);
          if (window.row) {
            row.abed = this.abed;
            row.pieces = this.count;
            row.fraction = this.card.behind;
          }
          return result;
        };
      }
      wrap(lab.rift, 'update', 'rift');
      wrap(lab.rift, 'draw', 'pose');
      wrap(lab.post, 'render', 'render');
      wrap(lab.renderer, 'render', 'draw');
      const plan = lab.world.planFault.bind(lab.world);
      lab.world.planFault = (...args) => {
        const task = plan(...args);
        wrap(task, 'work', 'terrain');
        return task;
      };
      wrap(lab.world, 'planFault', 'setup');
      wrap(lab.ruin, 'bankSnapshot', 'bin');
      wrap(lab.world, 'fault', 'cut');
      wrap(lab.ruin, 'crushBank', 'crush');
      wrap(lab.ruin, 'wakeBank', 'wake');
      return [lab.grade.name, lab.renderer.domElement.width, lab.renderer.domElement.height];
    }),
  );
  const client = await p.context().newCDPSession(p);
  for (let run = 1; run <= Number(process.env.RUNS || 3); run++) {
    if (run > 1 && !process.env.IDLE) {
      await p.keyboard.press('r');
      await p.waitForTimeout(2150);
    }
    if (process.env.AB)
      await p.evaluate(
        (old) => {
          window.baselinePhysics = old;
        },
        run % 2 === 1,
      );
    if (process.env.CPU) await client.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
    const events = [];
    if (process.env.PROFILE && run === 1) {
      client.on('Tracing.dataCollected', (x) => events.push(...x.value));
      await client.send('Tracing.start', {
        categories: 'devtools.timeline,v8,blink.user_timing,disabled-by-default-v8.gc',
        transferMode: 'ReportEvents',
      });
    }
    await p.evaluate(() => {
      window.rows = [];
      window.logFrames = true;
      performance.mark('cast-start');
    });
    await p.waitForTimeout(650);
    if (process.env.IDLE || (process.env.CONTROL && run % 2 === 1)) await p.waitForTimeout(16700);
    else {
      await p.mouse.down();
      await wait(() => lab.rift.phase === 'hold');
      await p.waitForTimeout(800);
      await p.mouse.up();
      await wait(() => lab.rift.phase === 'after');
      if (process.env.DEBRIS) {
        await p.waitForTimeout(1500);
        await client.send('Performance.enable', { timeDomain: 'threadTicks' });
        const counters = async () =>
          Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
        const start = await counters(),
          first = await p.evaluate(() => rows.length);
        await p.waitForTimeout(8500);
        const last = await p.evaluate(() => rows.length),
          end = await counters();
        const data = { first, last };
        for (const k of ['ThreadTime', 'TaskDuration', 'ScriptDuration', 'V8CompileDuration'])
          data[k] = (end[k] - start[k]) * 1000;
        fs.writeFileSync('../rift/' + label + run + '.cpu', JSON.stringify(data));
        await client.send('Performance.disable');
      }
      if (process.env.SAMPLE) {
        await p.waitForTimeout(1350);
        await client.send('Profiler.enable');
        await client.send('Profiler.setSamplingInterval', { interval: 350 });
        await client.send('Profiler.start');
      }
      await wait(() => lab.rift.phase === 'idle');
      if (process.env.SAMPLE) {
        const { profile } = await client.send('Profiler.stop');
        fs.writeFileSync('../rift/' + label + run + '.cpuprofile', JSON.stringify(profile));
      }
      await p.waitForTimeout(400);
    }
    const list = await p.evaluate(() => {
      window.logFrames = false;
      rows.at(-1).jobs = lab.rift.jobs;

      return rows;
    });
    if (process.env.PROFILE && run === 1) {
      const stop = new Promise((r) => client.once('Tracing.tracingComplete', r));
      await client.send('Tracing.end');
      await stop;
      fs.writeFileSync('../rift/' + label + '-trace.json', JSON.stringify(events));
    }
    sample();
    const launch = list.find((r) => r.phase === 'after')?.start ?? list[0].start + 6400;
    for (let [i, r] of list.entries()) {
      r.ms = r.start - launch;
      r.host = Math.max(
        0,
        ...gaps.filter(([t, d]) => t > r.wall - 2 && t - d < (list[i + 1]?.wall || r.wall)).map((x) => x[1]),
      );
      r.dt = (list[i + 1]?.start || r.start) - r.start;
      const mid = r.wall + r.dt / 2;
      r.busy = hostCpu.find((c) => c.start <= mid && mid < c.end)?.busy ?? null;
      r.interval = (list[i + 1]?.ts || r.ts) - r.ts;
      r.other = r.cpu - (r.sim || 0) - (r.render || 0) - (r.rift || 0) - (r.pose || 0);
    }
    fs.writeFileSync('../rift/' + label + run + '.json', JSON.stringify(list));
    console.log(
      'buffer writes, allocations, submissions',
      ...['writeBuffer', 'createBuffer', 'submit'].map((k) => list.reduce((s, r) => s + (r[k] || 0), 0)),
    );
    console.log(
      'host spikes',
      list.filter((r) => r.host > 23).length,
      'links',
      list.filter((r) => r.linkProgram).map((r) => [Math.round(r.ms), r.linkProgram]),
    );
    console.log('run', run, list.length, list.at(-1).broken);
    for (const [k, select] of Object.entries({
      charge: (r) => r.ms < 0,
      hit: (r) => r.ms >= 0 && r.ms < 1500,
      after: (r) => r.ms >= 1500,
    })) {
      const a = list.filter(select),
        vals = a.map((r) => r.dt).sort((x, y) => x - y);
      console.log(
        k,
        ...[0.5, 0.95, 0.99, 1].map((q) => vals[Math.floor((vals.length - 1) * q)].toFixed(1)),
        'over32',
        vals.filter((x) => x > 32).length,
        'vsyncMiss',
        a.filter((r) => r.interval > 25).length,
      );
    }
    const fields = 'ms dt interval cpu sim rift pose render other host linkProgram getProgramParameter'.split(' ');
    console.log(fields.join(' '));
    for (const r of list.sort((a, b) => b.dt - a.dt).slice(0, 9))
      console.log(fields.map((k) => Math.round((r[k] || 0) * 10) / 10).join(' '));
  }
} finally {
  await b.close();
}
