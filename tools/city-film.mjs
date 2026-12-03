// Shibuya by night, filmed for a clip (tools/clip.py cuts it): each scene is its own film of stills, the game stepped a
// frame at a time and seen by an eye that moves as the scene says.
//   node tools/city-film.mjs --scene air1|air2|air3|cleave|slash|purple [--rate 120] [--w 1920 --h 1080] [--jpg] [--out shots/city-<scene>] [--secs s]
//     air1    from far and high, in over the towers toward the crossing
//     air2    down an avenue between them, low, to the crossing
//     air3    over the scramble crossing itself, turning, coming down
//     cleave  a Cleave across a tower at the crossing: its top comes off
//     slash   Mahoraga at the crossing makes ready, and the world-cutting slash: the street and the towers either side
//     purple  Hollow Purple gathered and let go down through the towers: a round hole through each
// What happens and when is written beside the stills (events.txt). Runs dist/ as served (npm run serve).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { LOTS } from '../src/city.js';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const scene = val('scene', 'air1'), rate = Number(val('rate', '120')), W = Number(val('w', '1920')), H = Number(val('h', '1080')), jpg = args.includes('--jpg');
const out = val('out', `shots/city-${scene}`), url = val('url', 'http://127.0.0.1:5550/');
const lot = (name) => LOTS.find((l) => l.name === name);
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);

// ---- the scenes: how long, where whoever plays stands (x, z, looking toward fx, fz), the eye at each moment (null: from behind them), and what is done when
const qfront = lot('qfront'), first = lot('es0001');
const SCENES = {
  air1: { secs: 5.2, at: [150, 150, 0, 0], eye: (t, T) => { const u = ease(t / T); return [mix([14, 205, -500], [5, 96, -170], u), mix([0, 30, -60], [0, 8, 10], u)]; }, acts: [] },
  air2: { secs: 5.2, at: [150, 150, 0, 0], eye: (t, T) => { const u = ease(t / T), z = 236 - 186 * u; return [[3.5 - 1.5 * u, 31 - 21 * u, z], [0, 13 + 3 * u, z - 90]]; }, acts: [] },
  air3: { secs: 4.8, at: [150, 150, 0, 0], eye: (t, T) => { const u = ease(t / T); return [mix([0.5, 128, 6], [-7, 27, 62], u), mix([0, 0, 0], [0, 7, -8], u)]; }, acts: [] },
  cleave: {
    secs: 9, at: [-3, 8, qfront.x, qfront.z],
    eye: (t, T) => { const u = ease(t / T); return [mix([-13, 3.6, 21], [-10, 5.5, 17], u), mix([qfront.x * 0.7, 19, qfront.z * 0.7], [qfront.x * 0.78, 15, qfront.z * 0.78], u)]; },
    acts: [[1.1, 'cleave', { x: qfront.x, y: 15, z: qfront.z, half: 17, tilt: 0.62 }]],
  },
  slash: {
    secs: 8.4, at: [0, 34, 0, 0], mahoraga: { x: 0, z: 2 },
    eye: (t, T) => { const u = ease(t / T); return [mix([-9, 3.4, 45], [-11.5, 8, 54], u), mix([1, 6.5, 6], [0, 5, 14], u)]; },
    acts: [[0.3, 'worldcut', {}]],
  },
  purple: {
    // (down a row of towers from the avenue: seen from behind whoever throws it, and then the eye goes forward after it, toward the hole it left)
    secs: 8.4, at: [-12, 60, first.x, first.z], clear: [-8, 60, 26],
    eye: (t) => { const u = ease((t - 3.9) / 3.4), v = ease(t / 3.9); return [[-17.4 + 0.6 * v + 17 * u, 3.3 + 1.4 * u, 61.9 - 1.5 * u], [50, 8 + 1.5 * u, 60.4]]; },
    acts: [[0.05, 'aim', { x: first.x, y: 8.5, z: 60.3 }], [0.3, 'press', { spell: 9 }], [3.85, 'aim', { x: first.x, y: 8.5, z: 60.3 }], [3.9, 'release', {}]],
  },
};
const S = SCENES[scene];
if (!S) { console.log('no such scene:', scene); process.exit(1); }
const secs = Number(val('secs', S.secs));

rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { const t = m.text(); if (/Shader Error|not compiled|program not valid/.test(t)) errors.push(t.slice(0, 600)); });
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound&map=shibuya`);
await p.waitForFunction(() => window.lab?.ready && (window.lab.mahoraga?.ready ?? true), null, { timeout: 400000 });
await p.evaluate(({ at, third, boss, clear }) => {
  const { lab } = window;
  document.body.classList.add('shot');
  // (nothing written over the picture: only the place)
  const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide);
  lab.summoner.clear(); lab.teleport(at[0], at[1], at[2], at[3]); lab.third = third;
  // (Mahoraga, where the scene has him: put there before it begins, standing, the Cleave learned to its end)
  if (boss) { const m = lab.mahoraga.wild; m.trial({ x: boss.x, z: boss.z }, 0); m.adapt.teach('slash', 4); m.still = true; }
  // (and no car standing between the eye and what it is to see: those within so far of a place are taken away)
  if (clear) { const s = lab.ruin.structure; s.pieces.forEach((q) => { if (!q.fixed && /^(car|bus)/.test(q.role) && Math.hypot(q.pos[0] - clear[0], -q.pos[1] - clear[1]) < clear[2]) lab.ruin.erase(new lab.THREE.Vector3(q.pos[0], q.pos[2], -q.pos[1]), 0.4); }); }
  lab.step(1 / 60, 40);
}, { at: S.at, third: true, boss: S.mahoraga ?? null, clear: S.clear ?? null });

const acts = S.acts.map(([t, what, o]) => ({ at: Math.round(t * rate), what, o })), told = [];
for (let i = 0; i < Math.round(secs * rate); i++) {
  const due = acts.filter((a) => a.at === i), view = S.eye(i / rate, secs);
  const seen = await p.evaluate(({ due, view, rate }) => {
    const { lab, lab: { THREE } } = window, w = lab.walker, said = [];
    const aim = (o) => { const e = lab.camera.position, d = new THREE.Vector3(o.x, o.y, o.z).sub(new THREE.Vector3(w.feet.x, w.feet.y + 1.66, w.feet.z)); w.yaw = Math.atan2(d.x, d.z); w.pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z)); return e; };
    for (const a of due) {
      if (a.what === 'aim') aim(a.o);
      else if (a.what === 'press') { lab.spells.select(a.o.spell); lab.spells.press(); }
      else if (a.what === 'release') lab.spells.release();
      else if (a.what === 'cleave') {
        aim(a.o);
        const eye = new THREE.Vector3(w.feet.x, w.feet.y + 1.66, w.feet.z), to = new THREE.Vector3(a.o.x, a.o.y, a.o.z).sub(eye), far = to.length(); to.normalize();
        const side = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize().applyAxisAngle(to, a.o.tilt);
        lab.spells.cleave.strike(eye, to.clone().addScaledVector(side, -a.o.half / far).normalize(), to.clone().addScaledVector(side, a.o.half / far).normalize(), {});
      } else if (a.what === 'worldcut') lab.mahoraga.wild.force('worldcut');
      said.push(a.what);
    }
    if (view) lab.view(view[0], view[1]); else lab.view(null);
    lab.step(1 / rate, 1);
    // (the instants on the picture: the Cleave's, and the world-cutting slash's)
    const mp = lab.mahoraga?.post, cut = Boolean(mp?.on && mp.mode > 0);
    if (cut && !window.__cut) said.push('CUT'); window.__cut = cut;
    return said;
  }, { due, view, rate });
  for (const s of seen) told.push(`${(i / rate).toFixed(2)}:${s}`);
  await p.screenshot(jpg ? { path: `${out}/f_${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 94 } : { path: `${out}/f_${String(i).padStart(4, '0')}.png` });
}
writeFileSync(`${out}/events.txt`, `${told.join('\n')}\n`);
console.log(`${Math.round(secs * rate)} stills in ${out} (${rate} to the second): ${told.join(' ')}`);
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
