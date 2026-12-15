// A sheet of Zeus's Spear or the Gaze as cast in the duel (shots/duel-<spell>.jpg), seen from beside the wizard as
// tools/smite-film.mjs sees the sandbox's: so that his body, the spear in his hand and his throw can be judged.
//   node tools/duel-spear-film.mjs [spear|gaze] [http://localhost:5897/]
// Against `pch dev <game> dist --port N`. Headless and muted, the clock stepped by hand.
import { mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const spell = process.argv.find((a) => a === 'spear' || a === 'gaze') ?? 'spear', url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const near = !process.argv.includes('--player'), dir = `shots/film-duel-${spell}`;
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
const errors = [];
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  await p.goto(`${url}?test=1&capture&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
  await p.evaluate(() => { for (const id of ['hint']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } });
  for (let i = 0; i < 400 && !(await p.evaluate(() => window.lab.duel.game.phase === 'fight')); i++) await p.evaluate(() => window.lab.step(1 / 60, 6));
  await p.evaluate(() => { const L = window.lab, D = L.duel; D.mind.asleep = true; L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const c = L.camera.position, f = D.foe.feet, d = Math.hypot(f.x - c.x, f.z - c.z); L.walker.yaw = Math.atan2(f.x - c.x, f.z - c.z); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    for (let i = 0; i < 6; i++) { window.face(); L.step(1 / 60, 2); } });
  let n = 0;
  const frames = async (count, aim = true) => { for (let i = 0; i < count; i++) { await p.evaluate(({ near, aim }) => { const L = window.lab, D = L.duel; if (aim) window.face(); if (near) { const f = D.you.feet, o = D.foe.feet, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1; L.view([f.x - dx / d * 2.2 - dz / d * 4.5, f.y + 1.6, f.z - dz / d * 2.2 + dx / d * 4.5], [f.x + dx / d * 6, f.y - 0.9, f.z + dz / d * 6]); } L.step(1 / 60, 2); }, { near, aim }); await p.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.jpg`, quality: 88 }); } };
  await frames(6);
  await p.evaluate((s) => window.lab.duel.press(s, true), spell);
  await frames(spell === 'spear' ? 36 : 75);
  const let0 = n;
  await p.evaluate((s) => window.lab.duel.press(s, false), spell);
  await frames(60, false);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-start_number', spell === 'spear' ? String(let0 - 18) : '4', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-vf', `select='not(mod(n,${spell === 'spear' ? 3 : 5}))',scale=480:-1,tile=6x3`, '-frames:v', '1', `shots/duel-${spell}.jpg`]);
} finally { await b.close(); }
rmSync(dir, { recursive: true, force: true });
console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no errors', `shots/duel-${spell}.jpg`);
