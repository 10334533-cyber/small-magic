// The game started as whoever plays starts it: no flags, sound on, the way in (launch.js: what, whom, where), the
// loading, then into the game. Headless. Each of the ways in is gone through once, and every place twice: the four to
// be fought, the rival, the sandbox. What is written out for each: whether it came up or said it could not start,
// what the one to be fought went through in its first seconds (he is to be called, and come), and any error on the page. (Every other tool here starts the
// game with ?capture&nosound, which leaves out the way in, the title and all of the sound: this one is what finds a
// place that cannot start for them.) A picture of the way in, and one of each start, are left in shots/.
//   node tools/start-check.mjs [--url http://127.0.0.1:5550/] [--only lize,rival] [--wait 120]   (dist/ as served; --wait: seconds each way has to come up)
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
guard(chromium);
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
  let shot = false;
  if (way.foe) {
    let fightTicks = 0;
    const shotAt = way.foe === 'mahoraga' ? 8 : 1;
    for (let i = 0; i < 80; i++) {
      await p.waitForTimeout(200);
      const ph = await p.evaluate(({ foe, aim }) => {
        const L = window.lab, o = foe === 'mahoraga' ? L?.mahoraga?.wild : L?.[foe];
        const cur = o?.phase ?? null;
        if (cur === 'fight' && L?.summoner && (L.summoner.most < 2000 || L.summoner.life < L.summoner.most * 0.5)) {
          L.summoner.clear();
          L.summoner.most = 3000;
        }
        if (aim && cur === 'fight') {
          const at = o?.at, f = L?.player?.feet;
          if (at && f && L?.follow) {
            const dx = at.x - f.x, dz = at.z - f.z;
            L.follow.yaw = Math.atan2(dx, dz);
            L.follow.pitch = Math.max(-0.8, Math.min(0.8, -Math.atan2((at.y + 1.2) - (f.y + 1.66), Math.max(1, Math.hypot(dx, dz)))));
          }
        }
        return cur;
      }, { foe: way.foe, aim: !shot && fightTicks + 1 >= shotAt }).catch(() => null);
      if (ph && phases.at(-1) !== ph) phases.push(ph);
      if (ph === 'fight') {
        fightTicks++;
        if (!shot && fightTicks >= shotAt) {
          await p.waitForTimeout(120);
          await p.screenshot({ path: `shots/start-${way.name}.png` });
          shot = true;
        }
      }
      if (shot && fightTicks >= 8 && i >= 30) break;
    }
  } else if (way.name === 'rival') {
    await p.waitForTimeout(350);
    const f0 = await p.evaluate(() => {
      const L = window.lab, at = L?.rival?.feet, f = L?.player?.feet;
      if (!L?.rival?.present || !at || !f || !L?.follow) return null;
      const f0 = { x: f.x, z: f.z, third: L.third };
      L.third = false;
      const dx = at.x - f.x, dz = at.z - f.z, d = Math.hypot(dx, dz);
      if (d > 7 && L.teleport) L.teleport(at.x - (dx / d) * 7, at.z - (dz / d) * 7, at.x, at.z);
      const f2 = L.player.feet;
      L.follow.yaw = Math.atan2(at.x - f2.x, at.z - f2.z);
      L.follow.pitch = Math.max(-0.8, Math.min(0.8, -Math.atan2((at.y + 1.0) - (f2.y + 1.66), Math.max(1, Math.hypot(at.x - f2.x, at.z - f2.z)))));
      return f0;
    }).catch(() => null);
    await p.waitForTimeout(150);
    await p.screenshot({ path: `shots/start-${way.name}.png` });
    shot = true;
    if (f0) await p.evaluate((p0) => { const L = window.lab, at = L?.rival?.feet; if (!L) return; L.third = p0.third; if (L.teleport && at) L.teleport(p0.x, p0.z, at.x, at.z); }, f0).catch(() => {});
    await p.waitForTimeout(6000);
  } else {
    await p.waitForTimeout(8000);
  }
  const seen = await p.evaluate((foe) => {
    const lab = window.lab ?? {};
    const text = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /could not|reload/i.test(e.textContent || '')).map((e) => e.textContent.slice(0, 80)).slice(0, 4);
    return { search: location.search, rival: lab.rival ? { present: lab.rival.present, dummy: lab.rival.dummy } : null, title: !document.getElementById('title') || document.getElementById('title').hidden || document.getElementById('title').classList.contains('gone') ? 'gone' : 'up', text };
  }, way.foe ?? null).catch((e) => ({ error: String(e).slice(0, 200) }));
  const wrong = state !== 'ready' || errors.length || seen.title !== 'gone' || (way.foe && !phases.includes('fight'));
  if (wrong) bad++;
  console.log(`${wrong ? 'WRONG' : 'ok   '} ${way.name}: ${state || `neither after ${wait} s`} ${way.foe ? phases.join('>') + ' ' : ''}${JSON.stringify(seen)}${errors.length ? '\n  ' + [...new Set(errors)].join('\n  ') : ' | no errors'}`);
  if (!shot) await p.screenshot({ path: `shots/start-${way.name}.png` });
  await p.close();
}
await b.close();
console.log(bad ? `${bad} of ${WAYS.length} went wrong` : `all ${WAYS.length} started`);
process.exit(bad ? 1 : 0);
