import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import fs from 'node:fs';
guard(chromium);
const b = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
try {
  const movie = !!process.env.FILM,
    sound = movie || !!process.env.AUDIO,
    base = '../rift/' + (process.argv[2] || 'take');
  fs.mkdirSync(base, { recursive: true });
  const p = await b.newPage({ viewport: movie ? { width: 1600, height: 900 } : { width: 1120, height: 630 } });
  let errors = 0;
  p.on('pageerror', (e) => console.log('error', e.stack?.slice(0, 450)));
  p.on('console', (e) => {
    if (e.type() === 'error' && ++errors < 6) console.log(e.text().slice(-900));
  });
  p.on('response', (r) => {
    if (r.status() >= 400) console.log('missing', r.url());
  });
  await p.goto('http://127.0.0.1:5608/?sandbox&hand=rift&capture&nopad&' + (sound ? 'sound=23' : 'nosound'));
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 50000 });
  await p.addStyleTag({ content: 'body > :not(#view),#view > :not(canvas){visibility:hidden!important}' });
  console.log(
    await p.evaluate(() => {
      const l = lab;
      l.step(1 / 60, 6);
      return [
        l.spells.cast.key,
        l.walker.feet,
        l.walker.yaw,
        Object.keys(l.me.bones).filter((k) => k.includes('RightHand')),
        l.me.held.group.getWorldScale(new l.THREE.Vector3()),
        l.world.fov,
      ];
    }),
  );
  const key = (process.env.KEYS || '0 21 49 88 156 205 211 218 230 245 266 295 360 465').split(' ').map(Number);
  for (let i = 0; i <= (movie ? 515 : Math.max(...key)); i++) {
    const info = await p.evaluate(
      async ({ i, sound, aim, tour }) => {
        const l = lab;
        if (i === 7) l.spells.press();
        if (aim && i >= 115 && i < 190) {
          const turn = i < 148 ? 0.012 : -0.00943;
          l.rift.steer(turn, turn * 0.65, 1 / 30);
        }
        if (i === 197) l.spells.release();
        if (i === 520 || i === 560 || i === 610) {
          const h = l.walker.yaw;
          function point(x, y, d) {
            return [-16 + Math.sin(h) * d - Math.cos(h) * x, 2.38 + y, 55 + Math.cos(h) * d + Math.sin(h) * x];
          }
          l.view(i === 520 ? point(3, 5, 5) : i === 560 ? point(1, 1, 24) : point(-5, 11, 12), point(-4, -4, 32));
        }
        if (i === 630 || i === 640 || i === 650 || i === 660) {
          const h = l.walker.yaw;
          const at = (x, y, z) => [
            -16 + Math.sin(h) * z - Math.cos(h) * x,
            2.38 + y,
            55 + Math.cos(h) * z + Math.sin(h) * x,
          ];
          if (i === 630) l.view(at(-14, 17, 22), at(-14, 1, 32));
          if (i === 640) l.view(at(-9, 4.8, 32), at(-19, 1, 32));
          if (i === 650) l.view(at(-21, 6, 33), at(-11, 0, 32));
          if (i === 660) l.view(at(-15, 28, 30), at(-14, 1, 32));
        }
        if (tour && i >= 380) {
          const h = l.walker.yaw,
            u = (i - 380) / 135;
          const at = (x, y, z) => [
            -16 + Math.sin(h) * z - Math.cos(h) * x,
            2.38 + y,
            55 + Math.cos(h) * z + Math.sin(h) * x,
          ];
          l.view(at(1 - 16 * u, 11 + 5 * Math.sin(Math.PI * u), 14 + 11 * u), at(-7 - 10 * u, -3 + 5 * u, 32));
        }
        if (sound) await l.stepSound(1 / 30);
        else l.step(1 / 30, 1);
        return [l.rift.phase, l.rift.fold.x.toFixed(2), l.ruin?.broken];
      },
      { i, sound, aim: !!process.env.AIM, tour: !!process.env.TOUR },
    );
    if (key.includes(i) || i % 60 === 0) console.log(i, ...info);
    if (movie || key.includes(i))
      await p.screenshot({ path: base + '/f' + String(i).padStart(4, '0') + '.jpg', quality: 93 });
  }
  if (sound) {
    const { wav, peak } = await p.evaluate(() => lab.sound.finish());
    console.log({ peak });
    fs.writeFileSync(base + '/audio.wav', Buffer.from(wav, 'base64'));
  }
  console.log('errors', errors);
} finally {
  await b.close();
}
