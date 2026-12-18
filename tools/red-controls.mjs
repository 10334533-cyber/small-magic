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
  await p.goto((process.argv[2] || 'http://127.0.0.1:5550/') + '?nopad');
  const wait = async (fn) => {
    try {
      await p.waitForFunction(fn, null, { timeout: 30000 });
    } catch (error) {
      console.log(String(fn), await p.evaluate(() => [document.body.className, document.hasFocus(), Boolean(document.pointerLockElement), lab.spells?.cast.key, lab.red?.phase, lab.book?.shown]));
      await p.screenshot({ path: 'shots/red-failure.jpg' });
      throw error;
    }
  };
  await wait(() => window.lab?.ready);
  assert.equal(await p.evaluate(() => lab.red), null);
  await p.click('#lobby button[data-do="sandbox"]', {timeout:60000});
  await p.waitForURL(/sandbox/);
  await wait(() => Boolean(window.lab?.ready && lab.red && lab.spells));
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
  for (const name of ['Earth', 'Chains', 'Red']) {
    await p.evaluate(name => {
      const entries = [...document.querySelectorAll('#book .ent')];
      const target = entries.find(e => e.querySelector('.nm').textContent === name);
      if (!target) throw Error(document.querySelector('#book').innerText);
      const rect = target.firstElementChild.getBoundingClientRect();
      const { x, y } = lab.book.point;
      lab.book.steer(rect.x + rect.width / 2 - x, rect.y + rect.height / 2 - y, null);
    }, name);
    await p.waitForTimeout(650);
    const art = p.locator('#book .drawing');
    assert.match(await art.getAttribute('src'), new RegExp('study-' + name.toLowerCase()));
    await art.evaluate(e => e.decode());
    await p.screenshot({path: 'shots/book-' + name + '.png'});
    console.log(name, 'study OK');
  }
  await p.keyboard.press('7');
  await p.keyboard.press('Tab');
  await wait(() => !lab.book.shown);
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.bar'))[6]), 'red');
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.bar'))[0]), 'purple');
  await p.reload();
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(960, 540);
  await wait(() => document.getElementById('title').hidden);
  await wait(() => lab.spells.cast.key === 'purple');
  await p.keyboard.press('7');
  await wait(() => lab.spells.cast.key === 'red');
  await p.mouse.down();
  await wait(() => lab.red.phase === 'pin');
  await p.keyboard.press('6');
  await wait(() => lab.red.phase === 'idle' && lab.spells.cast.key === 'lodestar');
  await p.mouse.up();
  console.log('cancel and Blue switch OK');
  await p.keyboard.press('7');
  await wait(() => lab.spells.cast.key === 'red');
  await p.evaluate(() => {
    lab.walker.pitch = 0.16;
    lab.walker.yaw = Math.PI;
    lab.third = false;
  });
  await p.mouse.click(960, 540);
  await wait(() => lab.red.phase === 'wind' && lab.red.charge > 0.37);
  await wait(() => lab.red.phase === 'burst');
  console.log('tap OK', await p.evaluate(() => lab.red.centre));
  await wait(() => lab.red.phase === 'idle');
  console.log('returned to idle');
  await p.keyboard.press('r');
  await p.waitForTimeout(1800);
  await wait(() => lab.spells.cast.key === 'red' && lab.red.phase === 'idle');
  await p.mouse.down();
  await wait(() => lab.red.charge > 0.23);
  await p.screenshot({ path: 'shots/red-first.jpg' });
  await wait(() => lab.red.phase === 'pin');
  await p.screenshot({ path: 'shots/red-held.jpg' });
  await p.keyboard.press('6');
  await p.mouse.up();
  // Preserve an existing pre-Red loadout, including its selected first slot.
  const saved = ['gaze', 'smite', 'domain', 'doom', 'tornado', 'lodestar', 'cleave', 'gather', 'zenith'];
  await p.evaluate(keys => localStorage.setItem('small-magic.bar', JSON.stringify(keys)), saved);
  await p.reload();
  await wait(() => window.lab?.ready);
  await p.waitForTimeout(1200);
  await p.mouse.click(960, 540);
  await wait(() => document.getElementById('title').hidden);
  await wait(() => lab.spells.cast.key === 'gaze');
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('small-magic.bar'))), saved);
  console.log('saved Gaze loadout preserved');
  assert.deepEqual(errors, []);
  console.log('live sandbox PASS');
} finally {
  await b.close();
}
