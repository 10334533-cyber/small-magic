// Your own figure, the sorcerer, looked at in the game (headless, the clock stepped by hand): standing, from in
// front and behind; running, his cloak out behind him; in the air; a spell gathered (shots/mage-*.png).
//   node tools/mage-look.mjs [width]          (dist/ as served: npm run serve)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const W = Number(process.argv[2] ?? 1280), H = Math.round(W * 9 / 16);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text().slice(0, 200)}`); });
await p.goto('http://127.0.0.1:5550/?capture&nopad&shot&noruin');
await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
const ev = (f, a) => p.evaluate(f, a);
await ev(() => {
  const L = window.lab;
  document.body.classList.remove('titled', 'blurred');
  L.teleport(10, 40, 10, 20);
  const none = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, resetHold: 0, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false, view: false, duel: null };
  window.T = {
    input: { ...none },
    set(o) { this.input = { ...none, ...o }; },
    step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
    /** An eye by them: `back` behind them, `side` across, `up` over their feet; looking at them, `ty` up. */
    eye(back, side, up, ty = 1.1) { const e = L.walker.feet, y = L.walker.yaw, fx = Math.sin(y), fz = Math.cos(y); L.view([e.x - fx * back + fz * side, e.y + up, e.z - fz * back - fx * side], [e.x, e.y + ty, e.z]); L.step(1 / 600, 1); },
  };
  L.setInput(() => ({ ...window.T.input, move: { ...window.T.input.move }, look: { x: 0, y: 0 } }));
  window.T.step(1.5);
});
const shot = async (name) => { await p.screenshot({ path: `shots/mage-${name}.png` }); console.log(name, JSON.stringify(await ev(() => { const w = window.lab.walker; return { v: +Math.hypot(w.vel.x, w.vel.z).toFixed(1), up: +(w.feet.y - window.lab.world.ground(w.feet.x, w.feet.z)).toFixed(1), grounded: w.grounded }; }))); };
await ev(() => window.T.eye(-2.6, 0.9, 1.4)); await shot('1-stands-front');
await ev(() => window.T.eye(2.6, 0.8, 1.6)); await shot('2-stands-back');
await ev(() => window.T.eye(-1.5, 0.5, 1.6, 1.5)); await shot('3-face');
await ev(() => { const T = window.T; T.set({ move: { x: 0, y: 1 } }); T.step(1.2); T.eye(0.2, 2.7, 1.2); }); await shot('4-walks-side');
await ev(() => { const T = window.T; T.set({ move: { x: 0, y: 1 }, sprint: true }); T.step(1.4); T.eye(0.2, 2.9, 1.2); }); await shot('5-runs-side');
await ev(() => { const T = window.T; T.step(0.14); T.eye(2.9, 1.0, 1.8); }); await shot('6-runs-back');
await ev(() => { const T = window.T; T.step(0.12); T.eye(-2.8, 1.2, 1.3); }); await shot('7-runs-front');
await ev(() => { const T = window.T; T.set({ move: { x: 0, y: 1 }, sprint: true, jump: true, jumpHeld: true }); T.step(0.05); T.set({ move: { x: 0, y: 1 }, sprint: true, jumpHeld: true }); T.step(0.3); T.eye(0.2, 3.0, 1.2, 1.2); }); await shot('8-jump');
await ev(() => { const T = window.T; T.step(0.25); T.eye(3.0, 1.1, 1.8, 1.2); }); await shot('9-jump-back');
await ev(() => { const T = window.T; T.set({}); T.step(1.6); window.lab.spells.press(); T.step(0.7); T.eye(-2.5, 1.3, 1.5, 1.3); }); await shot('10-casts');
await ev(() => { const T = window.T; T.eye(2.6, 1.0, 1.8, 1.3); }); await shot('11-casts-back');
console.log('errors', errors.filter((e) => !/404/.test(e)));
await b.close();
