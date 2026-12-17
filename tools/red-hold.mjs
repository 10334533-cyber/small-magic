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
const dir = 'shots/red-hold';
fs.mkdirSync(dir, { recursive: true });
try {
  const p = await b.newPage({ viewport: { width: movie ? 1280 : 960, height: movie ? 720 : 540 } });
  let errors = [];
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
  await p.goto((process.argv[2] || 'http://127.0.0.1:5550/') + '?sandbox&capture&nopad&nomusic&sound=15');
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
  console.log(
    await p.evaluate(() => {
      const l = lab;
      l.third = true;
      l.walker.yaw = Math.PI;
      l.walker.pitch = 0.086;
      l.step(1 / 60, 8);
      return [l.red.phase, l.spells.bar, l.spells.cast.key, l.walker.feet, l.ruin?.broken];
    }),
  );
  for (let i = 0; i < 420; i++) {
    const data = await p.evaluate(async (i) => {
      const l = lab;
      if (i === 212) l.third=false;
      if (i === 10 || i === 216) l.spells.press();
      if (i === 110 || i === 335) l.spells.release();
      if (i >= 16 && i <= 109) {
        let d = l.wizard.body.position.clone().sub(l.walker.feet);
        l.walker.yaw = Math.atan2(d.x, d.z) + 0.62 / d.length();
        l.walker.pitch = Math.atan2(0.73 - d.y, d.length());
      }
      if (i === 110) window.initial = l.drill.at.clone();
      if (i === 165) console.log('pushed', l.drill.at.distanceTo(window.initial));
      if (i >= 171 && i <= 210) {
        let t = (i - 171) / 39;
        window.old ??= l.walker.yaw;
        let to = Math.atan2(22.5, -15.5);
        if (window.old < 0) to -= 2 * Math.PI;
        l.walker.yaw = window.old + (to - window.old) * t * t * (3 - 2 * t);
        l.walker.pitch = 0.012;
      }
      await l.stepSound(1 / 60);
      await l.stepSound(1 / 60);
      return [
        l.red.phase,
        l.red.centre.toArray().map((x) => Math.round(x * 10) / 10),
        l.ruin?.broken,
        l.drill.at.toArray().map((x) => x.toFixed(1)),
        l.drill.down,
      ];
    }, i);
    if (i % 10 === 0 || (i >= 60 && i <= 72)) console.log(i, ...data);
    if (movie || [12, 22, 34, 50, 61, 64, 66, 68, 71, 77, 87, 116, 160].includes(i))
      await p.screenshot({ path: dir + '/f' + String(i).padStart(3, '0') + '.jpg', quality: 92 });
  }
  const { wav, peak } = await p.evaluate(() => lab.sound.finish());
  fs.writeFileSync(dir + '/shot.wav', Buffer.from(wav, 'base64'));
  console.log('peak', peak);
  const results = await p.evaluate(() => [lab.drill.at.distanceTo(window.initial), lab.ruin.broken, lab.red.phase]);
  console.log(results);
  assert(peak > 0 && peak < 1 && results[0] > 1 && results[1] > 0 && results[2] === 'idle');
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
