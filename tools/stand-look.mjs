// The stand's bar (6), driven by hand: 1 calls it back; each move sent along a way drawn with the mouse (a curve up and to the right),
// stills to shots/stand-*.jpg (the way being drawn, the flight, the blow landing, the impact frame), and where the
// dummy is thrown. Runs dist/ as served at http://127.0.0.1:5550/, headless, the clock stepped by hand.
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
const dummy = () => p.evaluate(() => { const r = window.lab.rival; return r?.present ? r.feet.toArray().map((v) => +v.toFixed(2)) : null; });
await step(120);
await p.keyboard.press('Digit6');
await p.evaluate(() => { const u = window.lab.guardian.update.bind(window.lab.guardian); window.lab.guardian.update = (dt, o) => u(dt, { ...o, down: Boolean(window.__down) }); });
console.log('stand on:', await p.evaluate(() => window.lab.guardian.standOn));
// before the dummy, seven and a half metres off, facing it
await p.evaluate(() => { const { lab } = window, d = lab.rival.feet; lab.teleport(d.x - 7.5, d.z, d.x, d.z); });
await step(30);
await p.evaluate(() => { const r = window.lab.rival; window.__k = []; const k = r.knock.bind(r), w = r.warded.bind(r); r.knock = (v) => { window.__k.push(['knock', v.toArray().map((x) => +x.toFixed(1))]); return k(v); }; r.warded = (...a) => { window.__k.push(['hurt', a[0]]); return w(...a); }; });
const send = async (key, name, after) => {
  await p.keyboard.press(key);
  await p.evaluate(() => { window.__down = true; }); await step(2);
  // a curve: straight out, then a hook up and to the right at its end
  for (let i = 0; i < 24; i++) { await p.evaluate((i) => window.lab.guardian.steer(i < 18 ? 0.002 : 0.012, i < 18 ? 0 : -0.01), i); await step(1); }
  await shot(`${name}-drawn`);
  const before = await dummy();
  await p.evaluate(() => { window.__down = false; }); await step(8); await shot(`${name}-fly`);
  for (const [n, tag] of after) { await step(n); await shot(`${name}-${tag}`); }
  await step(40);
  console.log(name, 'dummy before', before, 'after', await dummy(), JSON.stringify(await p.evaluate(() => window.__k.splice(0))).slice(0, 400), await p.evaluate(() => [window.lab.guardian.blows, window.lab.guardian.lastBlow.toArray().map((v) => +v.toFixed(2)), window.lab.rival.present]));
};
try {
  await send('Digit2', 'punch', [[6, 'land'], [3, 'after']]);
  // left where the blow ended; 1 calls it back behind them
  const gap = () => p.evaluate(() => { const g = window.lab.guardian.at, f = window.lab.walker.feet; return +Math.hypot(g.x - f.x, g.z - f.z).toFixed(2); });
  await step(60); console.log('left out there:', await p.evaluate(() => window.lab.guardian.away), 'm from them:', await gap());
  await p.keyboard.press('Digit1'); await step(50); await shot('recalled');
  console.log('called back:', !(await p.evaluate(() => window.lab.guardian.away)), 'm from them:', await gap());
  await step(10);
  await send('Digit3', 'ora', [[30, 'rush'], [64, 'finish']]);
  await step(120);
  await send('Digit4', 'world', [[20, 'stop']]);
  console.log('time', await p.evaluate(() => window.lab.time.phase));
  await p.keyboard.press('Digit6');
  console.log('stand on after 6 again:', await p.evaluate(() => window.lab.guardian.standOn), 'spell bar shown:', await p.evaluate(() => document.getElementById('spells').style.display !== 'none'));
} finally { await b.close(); }
