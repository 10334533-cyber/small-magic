// Hyperion's stand, walk and run (public/boss/moves/*.fbx, from Mixamo, never committed): the three files load, he
// plays them, and he walks toward you. Against `pch dev <game> dist --port 5894`. Headless and muted; writes
// shots/boss-moves/*.png.
//   node tools/boss-moves-check.mjs [http://localhost:5894/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/boss-moves');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5894/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, channel: process.env.CHROME ? undefined : 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [], fbx = {};
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { const t = m.text(); if (/no titan moves/.test(t) || (m.type() === 'error' && !/GPU stall|404/.test(t))) problems.push(t.slice(0, 300)); });
  p.on('response', (r) => { const m = r.url().match(/boss\/moves\/([^/?]+\.fbx)/); if (m) fbx[m[1]] = r.status(); });
  await p.goto(`${url}?test=1&sandbox&boss&level=easy&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.bossHud && window.lab.titanMoves, null, { timeout: 120000 });
  await p.evaluate(() => { const L = window.lab; L.begin(); L.bossHud.meet(); });
  const seen = new Set(), at = [];
  let walked = 0;
  for (let k = 0; k < 40; k++) {
    await sleep(500);
    const s = await p.evaluate(() => { const L = window.lab, b = L.titan?.body ?? L.titan?.root; const M = L.titanMoves; return { id: M.now?.id ?? null, x: b?.position.x, z: b?.position.z, walking: M.gait.on && M.gait.speed > 0.1 }; });
    if (s.id) seen.add(s.id);
    if (s.walking) walked++;
    at.push(s);
    if (k === 6) await p.screenshot({ path: resolve(out, '1-early.png') });
    if (k === 20) await p.screenshot({ path: resolve(out, '2-mid.png') });
  }
  await p.screenshot({ path: resolve(out, '3-late.png') });
  const want = ['standing-idle.fbx', 'standing-walk-forward-in-place.fbx', 'mutant-run-in-place.fbx'];
  check('the three moves are served', want.every((f) => fbx[f] === 200), JSON.stringify(fbx));
  console.log('  moves played:', [...seen].join(', '));
  const has = await p.evaluate(() => { const M = window.lab.titanMoves; return { stand: M.has('standing-idle'), walk: M.has('standing-walk-forward-in-place'), run: M.has('mutant-run-in-place'), walkSpeed: M.gait.native, runSpeed: M.gait.runNative }; });
  check('his stand, walk and run are made ready', has.stand && has.walk && has.run && has.walkSpeed > 0, JSON.stringify(has));
  check('he walks between blows', walked >= 3, `${walked} of ${at.length} samples walking`);
  const moved = at.filter((s) => s.x != null).reduce((m, s, i, a) => (i ? m + Math.hypot(s.x - a[i - 1].x, s.z - a[i - 1].z) : 0), 0);
  check('he moves across the ground', moved > 3, `${moved.toFixed(1)} m in 20 s`);
  check('no errors', problems.length === 0, problems.join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
