import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
guard(chromium);
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
const movie = !!process.env.FILM;
const dir = 'shots/purple5';
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: movie ? 1280 : 960, height: movie ? 720 : 540 } });
  const errors = [];
  p.on('pageerror', (e) => {
    errors.push(e.message);
    console.log('error', e.stack.slice(0, 480));
  });
  p.on('response', (r) => {
    if (r.status() === 404) console.log('missing', r.url());
  });
  p.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text().slice(0, 200));
      console.log(e.text().slice(0, 420));
    }
  });
  await p.goto((process.argv[2] || 'http://127.0.0.1:5587/') + '?sandbox&hand=purple&capture&nopad&sound=37');
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  console.log(
    await p.evaluate(() => {
      const l = lab;
      l.third = true;
      l.walker.yaw = Math.PI;
      l.walker.pitch = 0.086;
      l.step(1 / 60, 8);
      return [l.purple.phase, l.spells.bar, l.spells.cast.key, l.walker.feet, l.ruin?.broken];
    }),
  );
  for (let i = 0; i < 1080; i++) {
    const data = await p.evaluate(async (i) => {
      const l = lab;
      if (i === 552) l.third = false;
      if (i === 10 || i === 556) l.spells.press();
      if (i === 280 || i === 776) l.spells.release();
      if (i >= 16 && i <= 279) {
        let d = l.wizard.body.position.clone().sub(l.walker.feet);
        l.walker.yaw = Math.atan2(d.x, d.z) + 0.62 / d.length();
        l.walker.pitch = Math.atan2(0.73 - d.y, d.length());
      }
      if (i === 280) window.initial = l.drill.at.clone();
      if (i === 335) window.pushed = l.drill.at.distanceTo(window.initial);
      if (i >= 524 && i <= 550) {
        let t = (i - 524) / 26;
        window.old ??= l.walker.yaw;
        let to = Math.atan2(22.5, -15.5);
        if (window.old < 0) to -= 2 * Math.PI;
        l.walker.yaw = window.old + (to - window.old) * t * t * (3 - 2 * t);
        l.walker.pitch = 0.012;
      }
      await l.stepSound(1 / 60);
      await l.stepSound(1 / 60);
      return [
        l.purple.phase,
        l.purple.centre.toArray().map((x) => Math.round(x * 10) / 10),
        l.ruin?.broken,
        l.drill.at.toArray().map((x) => x.toFixed(1)),
        l.world.trees.filter((t) => t?.gone || t?.down).length,
        l.world.woods.trees.filter((t) => t.gone).length,
      ];
    }, i);
    if (i % 10 === 0 || (i >= 280 && i <= 295)) console.log(i, ...data);
    if (
      movie ||
      [
        29, 52, 66, 88, 102, 107, 117, 136, 149, 171, 183, 190, 215, 232, 269, 285, 296, 309, 325, 354, 452, 483, 533,
        388, 407, 420, 441, 455, 476, 499, 650, 720, 795, 820, 850, 877, 914, 951, 995, 1040, 1079,
      ].includes(i)
    )
      await p.screenshot({ path: dir + '/f' + String(i).padStart(3, '0') + '.jpg', quality: 92 });
  }
  const { wav, peak } = await p.evaluate(() => lab.sound.finish());
  fs.writeFileSync(dir + '/shot.wav', Buffer.from(wav, 'base64'));
  console.log('peak', peak);
  const results = await p.evaluate(() => [window.pushed, lab.ruin.broken, lab.purple.phase]);
  console.log(results);
  assert(peak > 0 && peak < 1 && results[0] > 1 && results[1] > 0 && results[2] === 'idle');
  const felled = await p.evaluate(() => lab.world.woods.trees.filter((t) => t.gone).length);
  assert(felled > 0);
  await p.evaluate(() => lab.world.woods.reset());
  assert.equal(await p.evaluate(() => lab.world.woods.trees.some((t) => t.gone)), false);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
