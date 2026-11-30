// Throws given while time is stopped (the stand's bar, 8): time stopped with the left button, three great blows with
// the right, time let go; how far the one struck went, after. Against the dummy (`asleep`), and against the rival
// awake, the dummy put away (`awake`). Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
//   node tools/timestop-throw.mjs [asleep|awake]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const who = process.argv[2] ?? 'asleep';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 400)));
await p.goto(`http://127.0.0.1:5550/?capture&nopad${who === 'asleep' ? '&asleep' : ''}`);
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 90000 });
const step = (n) => p.evaluate((n) => window.lab.step(1 / 60, n), n);
const foe = () => p.evaluate(() => window.lab.rival.feet.toArray().map((v) => +v.toFixed(2)));
const button = (which, v) => p.evaluate(([which, v]) => { window['__' + which] = v; }, [which, v]);
const knocks = () => p.evaluate(() => window.__k.splice(0));
try {
  await step(120);
  if (who === 'awake') { await p.evaluate(() => { window.lab.rival.dummy = false; }); await step(30); }
  await p.keyboard.press('Digit8');
  await p.evaluate(() => {
    const { lab } = window, u = lab.guardian.update.bind(lab.guardian); lab.guardian.update = (dt, o) => u(dt, { ...o, alt: Boolean(window.__alt), down: Boolean(window.__down) });
    window.__k = []; const r = lab.rival, k = r.knock.bind(r); r.knock = (v, ...more) => { window.__k.push([v.toArray().map((x) => +x.toFixed(1)), ...more]); return k(v, ...more); };
  });
  // before them, facing them (an awake rival is followed: put before them again just before each blow)
  const before = () => p.evaluate(() => { const { lab } = window, f = lab.rival.feet; lab.teleport(f.x - 6, f.z + 1.5, f.x, f.z); });
  await before(); await step(20);
  await button('down', true); await step(2); await button('down', false); await step(20);
  console.log(who, 'time', await p.evaluate(() => window.lab.time.phase));
  const was = await foe();
  for (let i = 0; i < 3; i++) { await before(); await step(2); await button('alt', true); await step(4); await button('alt', false); await step(45); }
  console.log(who, 'while stopped: foe', was, '->', await foe(), 'knocks given', (await knocks()).length);
  await button('down', true); await step(2); await button('down', false); await step(3);
  console.log(who, 'time', await p.evaluate(() => window.lab.time.phase), 'knock on going:', JSON.stringify(await knocks()));
  await step(150);
  const now = await foe();
  console.log(who, 'after: foe', now, 'thrown', +Math.hypot(now[0] - was[0], now[2] - was[2]).toFixed(1), 'm');
} finally { await b.close(); }
