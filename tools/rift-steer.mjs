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
  const read = () => p.evaluate(() => [lab.rift.heading, lab.rift.fold.y, lab.walker.yaw]);
  await p.mouse.down();
  await wait(() => lab.rift.phase === 'hold');
  const first = await read();
  await p.mouse.move(1010, 515, { steps: 12 });
  await p.waitForTimeout(660);
  const right = await read();
  console.log('aim', first, right);
  assert(right[0] < first[0] - 0.18 && right[1] > first[1] + 0.04);
  await p.screenshot({ path: '../rift/right.jpg' });
  await p.mouse.move(465, 267, { steps: 24 });
  await p.waitForTimeout(800);
  const left = await read();
  console.log('reversed', left);
  assert(left[0] > first[0] + 0.17 && left[1] < first[1] - 0.07);
  await p.screenshot({ path: '../rift/left.jpg' });
  await p.mouse.move(395, 255, { steps: 4 });
  await p.mouse.up();
  await wait(() => lab.rift.phase === 'after');
  const end = await read();
  await p.mouse.move(1200, 542, { steps: 5 });
  await wait(() => lab.ruin.broken > 200 || lab.rift.phase === 'idle');
  const at = await read();
  console.log('locked', end, at);
  assert.equal(end[0], at[0]);
  const sample = () =>
    p.evaluate(
      ([a, b]) => [a, b].map((h) => lab.world.ground(-16 + 40 * Math.sin(h), 55 + 40 * Math.cos(h))),
      [end[0], first[0]],
    );
  console.log('cut', await sample());
  await wait(() => lab.rift.phase === 'idle');
  await p.screenshot({ path: '../rift/turned.jpg' });
  const after = await sample();
  await p.keyboard.press('r');
  await p.waitForTimeout(1950);
  const reset = await sample();
  console.log('after and reset', after, reset);
  assert(after[0] < reset[0] - 9 && after[1] > reset[1] - 7);
  assert.deepEqual(errors, []);
  console.log('PASS');
} finally {
  await b.close();
}
