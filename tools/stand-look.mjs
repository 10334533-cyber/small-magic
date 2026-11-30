// The stand's bar (8), driven by hand: it stands behind them; the right button a great blow (the dummy thrown 30 m,
// through what is in its way), held the rush and its last great blow; the left button stops time. Stills to
// shots/stand-*.jpg, and where the dummy went. Runs dist/ as served at http://127.0.0.1:5550/, headless, stepped by hand.
//   node tools/stand-look.mjs
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&asleep');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const shot = (name) => p.screenshot({ path: `shots/stand-${name}.jpg`, quality: 85 });
const dummy = () => p.evaluate(() => window.lab.rival.feet.toArray().map((v) => +v.toFixed(2)));
const button = (which, v) => p.evaluate(([which, v]) => { window['__' + which] = v; }, [which, v]);
// before the dummy, so far off, facing it
const before = (d) => p.evaluate((d) => { const { lab } = window, f = lab.rival.feet; lab.teleport(f.x - d, f.z, f.x, f.z); }, d);
try {
  await step(120);
  await p.keyboard.press('Digit8');
  await p.evaluate(() => { const u = window.lab.guardian.update.bind(window.lab.guardian); window.lab.guardian.update = (dt, o) => u(dt, { ...o, alt: Boolean(window.__alt), down: Boolean(window.__down) }); });
  console.log('stand on:', await p.evaluate(() => window.lab.guardian.standOn));
  await before(4); await step(40); await shot('rest');
  // a tap of the right button: the great blow
  let was = await dummy();
  await button('alt', true); await step(4); await button('alt', false); await step(14); await shot('punch');
  await step(150); console.log('punch: dummy from', was, 'to', await dummy(), 'm:', +Math.hypot((await dummy())[0] - was[0], (await dummy())[2] - was[2]).toFixed(1), 'crashes', await p.evaluate(() => window.lab.guardian.crashes));
  // back to it, and the right button held: the rush, and let go, its last blow
  await step(240); await before(4); await step(40);
  was = await dummy();
  await button('alt', true); await step(50); await shot('rush'); await step(40); await button('alt', false); await step(20); await shot('finish');
  await step(150); const now = await dummy(); console.log('rush: dummy from', was, 'to', now, 'm:', +Math.hypot(now[0] - was[0], now[2] - was[2]).toFixed(1));
  // the left button: time stopped
  await button('down', true); await step(2); await button('down', false); await step(30); await shot('stop');
  console.log('time', await p.evaluate(() => window.lab.time.phase));
  await p.keyboard.press('Digit8');
  console.log('stand on after 8 again:', await p.evaluate(() => window.lab.guardian.standOn));
} finally { await b.close(); }
