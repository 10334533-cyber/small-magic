// What tells you that yours landed (duel-hud.js, sound.js, wizard.js): in Practise, Vermilion at the rival as he stands
// must whiten him for a moment, count what it took beside the crosshair and tick in the head; the Chains catching him
// must say Bound there and be heard as a catch. Then the same for the Chains in a room of two pages.
// Against `pch dev <game> dist --port N`. Headless and muted; writes shots/feel/*.png.
//   node tools/duel-feel-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/feel');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall|429/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  await p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    D.mind.asleep = true; D.mind.calm = false;
    window.fresh = () => { D.you.hp = D.foe.hp = 100; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; };
    // (what the page shows and says, every frame, kept for the test to read)
    window.felt = { flash: 0, tally: '', tallyOn: 0, saw: new Set() };
    const watch = () => { const F = window.felt, t = document.querySelector('#duel .aim .tally'); F.flash = Math.max(F.flash, D.foe.figure?.flash ?? 0); if (t && Number(t.style.opacity) > 0.5) { F.tally = t.textContent; F.saw.add(t.textContent); F.tallyOn = Math.max(F.tallyOn, Number(t.style.opacity)); } requestAnimationFrame(watch); };
    watch();
  });
  const ready = async () => { await p.evaluate(() => { window.fresh(); window.face(); window.felt = { flash: 0, tally: '', tallyOn: 0, saw: new Set() }; window.lab.duel.game.heard.length = 0; }); await sleep(200); await p.evaluate(() => window.face()); await sleep(200); };

  // Vermilion: a few of its lights at him
  await ready();
  const before = await p.evaluate(() => window.lab.duel.foe.hp);
  for (let i = 0; i < 4; i++) { await p.evaluate(() => { window.face(); window.lab.duel.press('ver', true); }); await sleep(70); await p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(220); }
  await sleep(80); await p.screenshot({ path: resolve(out, 'vermilion-tally.png') });
  await sleep(500);
  const v = await p.evaluate(() => ({ hp: window.lab.duel.foe.hp, felt: window.felt, heard: window.lab.duel.game.heard.join(', ') }));
  check('Vermilion takes from him', v.hp < before, `${before} -> ${v.hp}`);
  check('he whitens as it lands', v.felt.flash > 0.2, v.felt.flash.toFixed(2));
  check('what it took is counted beside the crosshair', Number(v.felt.tally) > 0 && Math.abs(Number(v.felt.tally) - (before - v.hp)) <= 1, `${v.felt.tally} for ${(before - v.hp).toFixed(1)}`);
  check('and heard as a hit', /\bhit\b/.test(v.heard), v.heard.slice(0, 120));
  await sleep(1500);
  check('the count goes a moment after', await p.evaluate(() => Number(document.querySelector('#duel .aim .tally').style.opacity) < 0.05));

  // the Chains: caught
  await ready();
  await p.evaluate(() => { window.lab.duel.press('chains', true); }); await sleep(60); await p.evaluate(() => window.lab.duel.press('chains', false));
  await sleep(120); await p.screenshot({ path: resolve(out, 'chains-bound.png') });
  await sleep(300);
  const c = await p.evaluate(() => ({ bound: Boolean(window.lab.duel.foe.bound), felt: { ...window.felt, saw: [...window.felt.saw] }, heard: window.lab.duel.game.heard.join(', ') }));
  check('the Chains catch him', c.bound);
  check('Bound beside the crosshair', c.felt.saw.includes('Bound'), c.felt.saw.join(' then '));
  check('and heard as a catch', /\bcaught\b/.test(c.heard), c.heard.slice(0, 120));
  check('no errors', problems.length === 0, problems.slice(0, 3).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
