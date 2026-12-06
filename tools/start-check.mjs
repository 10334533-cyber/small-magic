// The game started as whoever plays starts it: no flags, sound on, the way in (launch.js: what, whom, where), the
// loading, then into the game. Headless. Each of the ways in is gone through once, and every place twice: the four to
// be fought, the rival, the sandbox. What is written out for each: whether it came up or said it could not start,
// what the one to be fought went through in its first seconds (he is to be called, and come), and any error on the page. (Every other tool here starts the
// game with ?capture&nosound, which leaves out the way in, the title and all of the sound: this one is what finds a
// place that cannot start for them.) A picture of the way in, and one of each start, are left in shots/.
//   node tools/start-check.mjs [--url http://127.0.0.1:5550/] [--only lize,rival] [--wait 120]   (dist/ as served; --wait: seconds each way has to come up)
import { chromium } from 'playwright-core';
const args = process.argv.slice(2), val = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const url = val('url', 'http://127.0.0.1:5550/'), only = val('only', '').split(',').filter(Boolean);
const wait = Number(val('wait', 120)); // (seconds each way is given to come up: 120; more on a machine that is busy, say how much)
const WAYS = [
  { name: 'mahoraga', path: ['Fight a boss', 'Mahoraga', 'The meadow'], foe: 'mahoraga' },
  { name: 'lize', path: ['Fight a boss', 'Sister Lize', 'The Vale'], foe: 'lize' },
  { name: 'king', path: ['Fight a boss', 'Gilgamesh', 'Shibuya by night'], foe: 'king' },
  { name: 'briar', path: ['Fight a boss', 'Brother Ansel', 'The Vale'], foe: 'briar' },
  { name: 'carmilla', path: ['Fight a boss', 'Carmilla', 'The meadow'], foe: 'carmilla' },
  { name: 'rival', path: ['Rival', 'Shibuya by night'] },
  { name: 'sandbox', path: ['Sandbox', 'The meadow'] },
].filter((w) => !only.length || only.includes(w.name));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
let bad = 0, first = true;
for (const way of WAYS) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push('console: ' + m.text().slice(0, 500)); });
  await p.goto(url);
  await p.waitForSelector('#launch button', { timeout: 20000 });
  if (first) { first = false; await p.waitForTimeout(900); await p.screenshot({ path: 'shots/start-way-in.png' }); }
  for (const text of way.path) { await p.locator('#launch button', { hasText: text }).first().click(); await p.waitForTimeout(250); }
  let state = '';
  for (let i = 0; i < wait; i++) { await p.waitForTimeout(1000); state = await p.evaluate(() => { const l = document.querySelector('.failed'); if (l) return 'FAILED: ' + l.textContent; return window.lab?.ready === true ? 'ready' : ''; }).catch(() => ''); if (state) break; }
  // (and then into the game: a click begins it; some seconds of it running; with one to be fought, long enough for him to be called)
  await p.waitForTimeout(1500); await p.mouse.click(640, 500).catch(() => {});
  const phases = [];
  for (let i = 0; i < (way.foe ? 16 : 8); i++) { await p.waitForTimeout(1000); const ph = way.foe ? await p.evaluate((foe) => (foe === 'mahoraga' ? window.lab?.mahoraga?.wild : window.lab?.[foe])?.phase ?? null, way.foe).catch(() => null) : null; if (ph && phases.at(-1) !== ph) phases.push(ph); }
  const seen = await p.evaluate((foe) => {
    const lab = window.lab ?? {};
    const text = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /could not|reload/i.test(e.textContent || '')).map((e) => e.textContent.slice(0, 80)).slice(0, 4);
    return { search: location.search, rival: lab.rival ? { present: lab.rival.present, dummy: lab.rival.dummy } : null, title: !document.getElementById('title') || document.getElementById('title').hidden || document.getElementById('title').classList.contains('gone') ? 'gone' : 'up', text };
  }, way.foe ?? null).catch((e) => ({ error: String(e).slice(0, 200) }));
  const wrong = state !== 'ready' || errors.length || seen.title !== 'gone' || (way.foe && !phases.some((x) => !['idle', 'ritual'].includes(x)));
  if (wrong) bad++;
  console.log(`${wrong ? 'WRONG' : 'ok   '} ${way.name}: ${state || `neither after ${wait} s`} ${way.foe ? phases.join('>') + ' ' : ''}${JSON.stringify(seen)}${errors.length ? '\n  ' + [...new Set(errors)].join('\n  ') : ' | no errors'}`);
  await p.screenshot({ path: `shots/start-${way.name}.png` });
  await p.close();
}
await b.close();
console.log(bad ? `${bad} of ${WAYS.length} went wrong` : `all ${WAYS.length} started`);
process.exit(bad ? 1 : 0);
