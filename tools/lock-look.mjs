// The eye held on a foe, watched (headless, the clock stepped by hand): Sister Lize is called and left to fight; the
// middle button is pressed; and as it goes, how far off the middle of the view she is, how fast the eye is turning at
// most, and which shoulder it is over, are written out, with stills through the game's own eye (shots/lock-*.png).
//   node tools/lock-look.mjs [width]          (dist/ as served: npm run serve)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
mkdirSync('shots', { recursive: true });
const W = Number(process.argv[2] ?? 1280), H = Math.round(W * 9 / 16);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.goto('http://127.0.0.1:5550/?capture&nopad&noruin');
await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready, null, { timeout: 180000 });
await p.addStyleTag({ content: 'body > *:not(#view):not(#lockon) { display: none !important; }' });
const ev = (f, a) => p.evaluate(f, a);
await ev(() => {
  const L = window.lab;
  document.body.classList.remove('titled', 'blurred');
  L.teleport(10, 40, 10, 20);
  const none = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, resetHold: 0, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false, view: false, duel: null, lock: false };
  window.T = {
    input: { ...none }, once: null,
    set(o) { this.input = { ...none, ...o }; },
    /** Steps `s` seconds; says how far off the middle of the view she was at most and at the end (degrees), and how fast the eye turned at most (degrees a second). */
    run(s) {
      let off = 0, turn = 0, was = L.walker.yaw, end = 0; const d = new L.THREE.Vector3(), f = new L.THREE.Vector3();
      for (let i = 0; i < Math.round(s * 60); i++) {
        L.step(1 / 60, 1);
        const m = L.lize.at; d.set(m.x, m.y + 1.2, m.z).sub(L.camera.position).normalize(); L.camera.getWorldDirection(f);
        end = Math.acos(Math.min(1, d.dot(f))) * 57.3; if (L.lize.debug.veil < 0.5) off = Math.max(off, end);
        let dy = L.walker.yaw - was; dy -= Math.round(dy / 6.2832) * 6.2832; turn = Math.max(turn, Math.abs(dy) * 60 * 57.3); was = L.walker.yaw;
      }
      return { off: +off.toFixed(1), end: +end.toFixed(1), turn: Math.round(turn), act: L.lize.debug.act.split(' ')[0] };
    },
  };
  L.setInput(() => { const o = { ...window.T.input, move: { ...window.T.input.move }, look: { x: 0, y: 0 }, ...(window.T.once ?? {}) }; window.T.once = null; return o; });
  const f = L.walker.feet; L.lize.skip({ x: f.x + 9, y: L.world.ground(f.x + 9, f.z), z: f.z + 5 }, f); L.lize.still = true; L.step(1 / 60, 60);
});
const shot = async (name, o) => { await p.screenshot({ path: `shots/lock-${name}.png` }); console.log(name, JSON.stringify(o)); };
await shot('0-before', await ev(() => window.T.run(0.1)));
await shot('1-taken', await ev(() => { window.T.once = { lock: true }; return window.T.run(0.7); }));
await shot('2-strafe-right', await ev(() => { window.T.set({ move: { x: 1, y: 0 } }); return window.T.run(1.6); }));
await shot('3-strafe-left', await ev(() => { window.T.set({ move: { x: -1, y: 0 } }); return window.T.run(2.2); }));
await ev(() => { window.T.set({}); window.lab.lize.still = false; });
for (let i = 0; i < 8; i++) await shot(`4-fight-${i}`, await ev(() => window.T.run(1.2)));
await shot('5-let-go', await ev(() => { window.T.once = { lock: true }; return window.T.run(0.8); }));
console.log('errors', errors);
await b.close();
