// Each place started as whoever plays starts it: no flags, sound on, the title, then into the game. Headless. What is
// written out for each: whether it came up or said it could not start, and any error on the page. (Every other tool
// here starts the game with ?capture&nosound, which leaves out the title and all of the sound: this one is what
// finds a place that cannot start for them.)
//   node tools/start-check.mjs [--url http://127.0.0.1:5550/]                         (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';
const args = process.argv.slice(2), url = args.includes('--url') ? args[args.indexOf('--url') + 1] : 'http://127.0.0.1:5550/';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
for (const q of ['', '?map=vale', '?map=shibuya']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push('console: ' + m.text().slice(0, 500)); });
  await p.goto(url + q);
  let state = '';
  for (let i = 0; i < 90; i++) { await p.waitForTimeout(1000); state = await p.evaluate(() => { const l = document.querySelector('.failed'); if (l) return 'FAILED: ' + l.textContent; return window.lab?.ready === true || (window.lab && document.body.classList.contains('titled')) ? 'ready' : ''; }).catch(() => ''); if (state) break; }
  // (and then some seconds of it running, and into the game)
  await p.waitForTimeout(4000); await p.keyboard.press('Enter').catch(() => {}); await p.mouse.click(640, 500).catch(() => {}); await p.waitForTimeout(8000);
  const text = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /could not|loading|reload/i.test(e.textContent || '')).map((e) => e.textContent.slice(0, 80)).slice(0, 4));
  console.log(JSON.stringify(q || '(default)'), state || 'neither after 90 s', JSON.stringify(text), errors.length ? '\n  ' + [...new Set(errors)].join('\n  ') : 'no errors');
  await p.screenshot({ path: `shots/start${q.replace(/\W/g, '-') || '-default'}.png` });
  await p.close();
}
await b.close();
