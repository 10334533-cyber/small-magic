import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import assert from 'node:assert/strict';
guard(chromium);
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  const errors = [];
  p.on('pageerror', (e) => {
    console.log('error', e.message);
    errors.push(e.message);
  });
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log('console', m.text().slice(-200));
      errors.push(m.text());
    }
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const wait = (fn) => p.waitForFunction(fn, null, { timeout: 75000 });
  await p.goto('http://127.0.0.1:5608/?sandbox&hand=rift&nopad');
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(720, 405);
  await wait(() => document.getElementById('title').hidden && lab.spells.cast.key === 'rift');

  await p.mouse.down();
  await wait(() => lab.rift.phase === 'hold');
  await p.waitForTimeout(700);
  await p.evaluate(() => {
    window.trace = [];
    let now = performance.now(),
      prev = now,
      total = {},
      n = 0;
    for (const [obj, keys] of [
      [lab.ruin, ['update', 'blast', 'heave', 'crushBank']],
      [lab.world, ['fault', 'tellDug']],
      [lab.rift, ['update']],
    ]) {
      for (const k of keys) {
        const raw = obj[k];
        if (!raw) continue;
        const key = (obj === lab.rift ? 'rift.' : '') + k;
        obj[k] = function (...args) {
          const a = performance.now();
          const val = raw.apply(this, args);
          total[key] = (total[key] || 0) + performance.now() - a;
          return val;
        };
      }
    }
    function step() {
      const t = performance.now();
      trace.push([
        Math.round(t - now),
        +(t - prev).toFixed(1),
        lab.ruin.broken,
        ...['rift.update', 'fault', 'tellDug', 'crushBank', 'blast', 'heave', 'update'].map(
          (k) => +(total[k] || 0).toFixed(1),
        ),
      ]);
      prev = t;
      total = {};
      if (lab.rift.phase !== 'idle' && ++n < 2500) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
  await p.mouse.up();
  await wait(() => lab.rift.phase === 'idle');
  const rows = await p.evaluate(() => trace);
  const start = rows.findIndex((r) => r[2] > 0);
  for (let [name, list] of [
    ['in', rows.slice(2, start)],
    ['contact', rows.slice(start, start + 45)],
    ['rest', rows.slice(start + 45)],
  ]) {
    const sorted = list.map((r) => r[1]).sort((a, b) => a - b);
    console.log(name, list.length, ...[0.5, 0.95, 1].map((f) => sorted[Math.floor((sorted.length - 1) * f)]));
  }
  console.log('ms frame broken rift fault tell crush blast heave physics');
  for (const row of rows.slice(start - 2, start + 64).filter((r, i) => i < 7 || r[3] > 1 || r[1] > 39))
    console.log(row.join(' '));
  console.log('slowest', rows.sort((a, b) => b[1] - a[1])[0], errors);
} finally {
  await b.close();
}
