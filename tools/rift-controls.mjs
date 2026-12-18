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
  await p.goto((process.argv[2] || 'http://127.0.0.1:5608/') + '?sandbox&hand=rift&nopad');
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(720, 405);
  await wait(() => document.getElementById('title').hidden && lab.spells.cast.key === 'rift');
  const sample = () =>
    p.evaluate(() => {
      const l = lab;
      return [
        l.rift.phase,
        l.ruin.broken,
        l.world.bared,
        l.rift.fold.w,
        !l.rift.locked,
        l.world.ground(-16 + 35 * Math.sin(0.59), 55 - 35 * Math.cos(0.59)),
        l.third,
        ...[-26, -18, -12, 11, 17, 26].map((x) =>
          l.world.ground(-16 + 35 * Math.sin(0.59) + x * Math.cos(0.59), 55 - 35 * Math.cos(0.59) + x * Math.sin(0.59)),
        ),
        l.rift.brace,
      ];
    });
  const joints = () => p.evaluate(() => lab.air.uniforms.uRibs.value.map((j) => j.toArray()));
  const phase=()=>p.evaluate(()=>lab.air.uniforms.uRiftPhase.value.toArray());
  const flat = await joints();
  assert.equal(flat.length, 9);
  assert(flat.flat().every((x) => x === 0));
  const original = await sample();
  console.log('initial', original);
  await p.mouse.down();
  await wait(() => lab.rift.charge > 0.49);
  await p.keyboard.press('Tab');
  await p.mouse.up();
  await wait(() => lab.book.shown && lab.rift.phase === 'idle');
  await p.waitForTimeout(1000);
  await p.screenshot({ path: '../rift/book.jpg' });
  await p.keyboard.press('Tab');
  await wait(() => !lab.book.shown);
  assert.deepEqual(await sample(), original);
  assert.deepEqual(await joints(), flat);
  assert.deepEqual(await phase(),[0,0,0,0]);
  await p.mouse.down();
  await wait(() => lab.rift.phase === 'hold');
  await p.waitForTimeout(1250);
  const [trees,sky,wave]=await phase();
  assert(trees>.99 && sky>.99 && wave===0);
  await p.screenshot({ path: '../rift/held.jpg' });
  assert((await sample()).at(-1) > 0.2);
  assert((await joints()).every(([spread, rise, , energy]) => spread > 12 && rise > 0 && energy === 0));
  await p.evaluate(() => {
    window.contacts = [];
    function record() {
      const n = lab.air.uniforms.uRibs.value.filter((j) => j.w > 0).length;
      if (contacts.at(-1) !== n) contacts.push(n);
      if (n < 9 && lab.rift.phase !== 'idle') requestAnimationFrame(record);
    }
    record();
  });
  await p.mouse.up();
  await wait(() => lab.rift.phase === 'after' && lab.ruin.broken > 100);
  console.log('released', await sample());
  await wait(()=>lab.air.uniforms.uRiftPhase.value.z>35);
  assert((await phase())[1]>.3);
  await wait(()=>lab.air.uniforms.uRiftPhase.value.z>118);
  assert.equal((await phase())[1],0);
  await wait(() => lab.rift.phase === 'idle');
  const contacts = await p.evaluate(() => window.contacts);
  console.log('contact progression', contacts);
  assert(
    contacts.length >= 4 &&
      contacts[0] === 0 &&
      contacts.at(-1) === 9 &&
      contacts.every((n, i) => !i || n > contacts[i - 1]),
  );
  const done = await sample();
  console.log('end', done);
  assert(done[1] > 4500 && done[2] > 0 && done[4] && done[5] < original[5] - 10);
  await p.keyboard.press('r');
  await p.waitForTimeout(1800);
  const reset = await sample();
  console.log('reset', reset);
  assert.deepEqual(reset, original);
  assert.deepEqual(await joints(), flat);
  assert.deepEqual(await phase(),[0,0,0,0]);
  await p.keyboard.press('v');
  await p.mouse.click(720, 405);
  await wait(() => lab.rift.phase === 'wind');
  await wait(() => lab.rift.phase === 'after' && lab.ruin.broken > 4000);
  console.log('repeat tap', await sample());
  await p.keyboard.press('r');
  await p.waitForTimeout(1650);
  const again = await sample();
  console.log('reset after tap', again);
  assert(
    again[0] === 'idle' && again[1] === 0 && again[3] === 0 && again[5] === original[5] && again[6] !== original[6],
  );
  assert.deepEqual(again.slice(7), original.slice(7));
  assert.deepEqual(errors, []);
  console.log('PASS');
} finally {
  await b.close();
}
