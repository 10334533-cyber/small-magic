// Vermilion shots the other player loosed arrive told (their page's), and a burst of them after a lag can be more
// than there are lights for them: the page must go on. Twenty of the rival's at once, then a second of the duel.
//   node tools/ver-burst-check.mjs [http://localhost:5897/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
let ok = false;
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  await p.goto(`${url}?test=1&capture&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.duel, null, { timeout: 180000 });
  for (let i = 0; i < 600 && !(await p.evaluate(() => window.lab.duel.game.phase === 'fight')); i++) await p.evaluate(() => window.lab.step(1 / 60));
  const r = await p.evaluate(() => {
    const L = window.lab, D = L.duel, v = D.kit.foe.ver, from = D.foe.chest.clone(), dir = D.you.chest.clone().sub(from).normalize();
    D.mind.asleep = true;
    for (let i = 0; i < 20; i++) v.shoot(from, dir, { last: i === 19, n: (i % 11) + 1 });
    const most = v.count;
    try { L.step(1 / 60, 60); return { most, ok: true }; } catch (e) { return { most, ok: false, e: String(e) }; }
  });
  ok = r.ok && !errors.length;
  console.log(ok ? 'ok  ' : 'FAIL', `twenty told shots (${r.most} in the air) and a second of the duel`, r.e ?? errors.join(' | '));
} finally { await b.close(); }
process.exit(ok ? 0 : 1);
