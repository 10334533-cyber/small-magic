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
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 240));
  });
  p.setDefaultTimeout(12000);
  await p.goto((process.argv[2] || 'http://127.0.0.1:5587/') + '?nopad');
  const wait = async (fn) => {
    try {
      await p.waitForFunction(fn, null, { timeout: 30000 });
    } catch (error) {
      console.log(
        String(fn),
        await p.evaluate(() => [
          document.body.className,
          document.hasFocus(),
          Boolean(document.pointerLockElement),
          lab.spells?.cast.key,
          lab.purple?.phase,
          lab.book?.shown,
        ]),
      );
      await p.screenshot({ path: 'shots/red-failure.jpg' });
      throw error;
    }
  };
  await wait(() => window.lab?.ready);
  assert.equal(await p.evaluate(() => lab.purple), null);
  await p.click('#lobby button[data-do="sandbox"]', { timeout: 60000 });
  await p.waitForURL(/sandbox/);
  await wait(() => Boolean(window.lab?.ready && lab.purple && lab.spells));
  await p.waitForTimeout(1200);
  await p.mouse.click(960, 540);
  await wait(() => document.getElementById('title').hidden);
  await wait(() => lab.spells.cast.key === 'purple');
  console.log('fresh sandbox defaults to Purple');
  await p.keyboard.press('7');
  await wait(() => lab.spells.cast.key === 'cleave');
  await p.waitForTimeout(500);
  await p.keyboard.press('Tab');
  await wait(() => lab.book.shown);
  await p.evaluate(() => document.fonts.ready.then(() => true));
  await p.waitForTimeout(1000);
  for (const name of ['Red', 'Purple']) {
    await p.evaluate((name) => {
      const entries = [...document.querySelectorAll('#book .ent')];
      const target = entries.find((e) => e.querySelector('.nm').textContent === name);
      if (!target) throw Error(document.querySelector('#book').innerText);
      const rect = target.firstElementChild.getBoundingClientRect();
      const { x, y } = lab.book.point;
      lab.book.steer(rect.x + rect.width / 2 - x, rect.y + rect.height / 2 - y, null);
    }, name);
    await p.waitForTimeout(650);
    const art = p.locator('#book .drawing');
    assert.match(await art.getAttribute('src'), new RegExp('study-' + name.toLowerCase()));
    await art.evaluate((e) => e.decode());
    await p.screenshot({ path: 'shots/book-' + name + '.png' });
    console.log(name, 'study OK');
  }
  await p.keyboard.press('7');
  await p.keyboard.press('Tab');
  await wait(() => !lab.book.shown);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.bar'))[6]), 'purple');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.bar'))[0]), 'cleave');
  await p.reload();
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(960, 540);
  await wait(() => document.getElementById('title').hidden);
  await wait(() => lab.spells.cast.key === 'cleave');
  await p.keyboard.press('7');
  await wait(() => lab.spells.cast.key === 'purple');
  await p.mouse.down();
  await wait(() => lab.purple.phase === 'pin');
  await p.keyboard.press('6');
  await wait(() => lab.purple.phase === 'idle' && lab.spells.cast.key === 'lodestar');
  await p.mouse.up();
  console.log('cancel and Blue switch OK');
  await p.keyboard.press('7');
  await wait(() => lab.spells.cast.key === 'purple');
  await p.evaluate(() => {
    lab.walker.pitch = 0.012;
    lab.walker.yaw = Math.PI;
    lab.third = false;
  });
  await p.mouse.click(960, 540);
  await wait(() => lab.purple.phase === 'wind' && lab.purple.charge > 0.37);
  await wait(() => lab.purple.phase === 'flight');
  console.log('tap OK', await p.evaluate(() => lab.purple.centre));
  await wait(() => lab.purple.phase === 'idle');
  console.log('returned to idle');
  const felled = await p.evaluate(() => lab.world.woods.trees.filter((t) => t.gone).length);
  console.log('distant trees down', felled);
  assert(felled > 0);
  await p.keyboard.press('r');
  await p.waitForTimeout(1800);
  assert(
    await p.evaluate(() => lab.world.woods.trees.every((t) => !t.gone) && lab.air.uniforms.uPurpleHeat.value.x === 0),
  );
  await wait(() => lab.spells.cast.key === 'purple' && lab.purple.phase === 'idle');
  await p.mouse.down();
  await wait(() => lab.purple.charge > 0.23);
  await p.screenshot({ path: 'shots/purple-first.jpg' });
  await wait(() => lab.purple.phase === 'pin');
  await p.screenshot({ path: 'shots/purple-held.jpg' });
  await p.keyboard.press('6');
  await p.mouse.up();
  // Preserve an existing pre-Red loadout, including its selected first slot.
  const saved = ['gaze', 'smite', 'domain', 'doom', 'tornado', 'lodestar', 'red', 'gather', 'zenith'];
  await p.evaluate((keys) => localStorage.setItem('small-magic.bar', JSON.stringify(keys)), saved);
  await p.reload();
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(960, 540);
  await wait(() => document.getElementById('title').hidden);
  await wait(() => lab.spells.cast.key === 'gaze');
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.bar'))), saved);
  console.log('saved Gaze loadout preserved');
  assert.deepEqual(errors, []);
  await p.goto((process.argv[2] || 'http://127.0.0.1:5587/') + '?sandbox&hand=purple&nopad');
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(960, 540);
  await wait(() => document.getElementById('title').hidden && lab.spells.cast.key === 'purple');
  await p.mouse.down();
  await wait(() => lab.purple.charge > 0.24);
  await p.keyboard.press('Tab');
  await wait(() => lab.book.shown && lab.purple.phase === 'idle');
  await p.mouse.up();
  await p.keyboard.press('Tab');
  await wait(() => !lab.book.shown);
  await p.waitForTimeout(3100);
  assert.equal(await p.evaluate(() => lab.purple.phase), 'idle');
  assert.deepEqual(errors, []);
  console.log('preview link and book cancellation PASS');
} finally {
  await b.close();
}
