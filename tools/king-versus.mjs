// Mahoraga and Gilgamesh in the one place, each against the other (headless, a frame at a time). What is counted: whom
// the king was against and for how long, how often he had Mahoraga held (his chains, his hand) and for how long, how
// often Mahoraga was cut in two, what of the king's he has learned and when he woke; and what of it whoever plays was
// given while it was Mahoraga the king was against (their feet kept, his chains on them, the picture gone white): all
// of those should be nothing.
//   node tools/king-versus.mjs [--secs 80] [--arms 2] [--part] [--shots]      (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '80')), armsN = Number(val('arms', '0'));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.mahoraga?.ready && window.lab?.king?.ready, null, { timeout: 400000 });
await p.evaluate(({ armsN, shots }) => {
  const { lab, lab: { THREE } } = window;
  lab.summoner.clear(); lab.walker.place(10, 110, Math.PI);
  lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0);
  lab.king.skip(new THREE.Vector3(20, lab.ground(20, 30), 30), new THREE.Vector3(4, 0, 30));
  lab.step(1 / 60, 5);
  if (armsN) { lab.king.force('sprout', { n: armsN }); lab.step(1 / 60, 90); }
  window.__f = { t: 0, onHim: 0, onYou: 0, held: 0, holds: 0, wasHeld: false, cuts: 0, wasCut: false, awakeAt: null, yours: { locked: 0, chained: 0, white: 0, shakeMost: 0 }, acts: {}, was: '' };
  if (shots) { const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide); }
}, { armsN, shots: args.includes('--shots') });
let out = null, shots = 0;
for (let done = 0; done < secs * 60; done += 120) {
  out = await p.evaluate(({ part, eye }) => {
    const { lab } = window, f = window.__f, K = lab.king, m = lab.mahoraga.wild, M = lab.mahoraga.entity, P = lab.summoner;
    let snap = false;
    for (let i = 0; i < 120; i++) {
      // (the Parting, once, when he has his blade and Mahoraga is before him)
      if (part && !f.parted && f.t > 12 && K.debug.arms >= 1 && K.debug.foe === 'Mahoraga') { f.parted = true; K.force('parting'); }
      lab.step(1 / 60, 1); f.t += 1 / 60;
      const d = K.debug, held = M.prey.held, cut = Boolean(m.sundered); f.pieces = Math.max(f.pieces ?? 0, m.pieces ?? 0);
      if (d.foe === 'Mahoraga') { f.onHim += 1 / 60; const y = f.yours; if (K.locked) y.locked++; if (K.chained) y.chained++; if (K.white > 0) y.white++; y.shakeMost = Math.max(y.shakeMost, +K.shake.toFixed(2)); } else f.onYou += 1 / 60;
      if (held) f.held += 1 / 60; if (held && !f.wasHeld) { f.holds++; snap = true; } f.wasHeld = held;
      if (cut && !f.wasCut) { f.cuts++; snap = true; } f.wasCut = cut;
      if (m.awake && f.awakeAt == null) f.awakeAt = Math.round(f.t);
      const k = d.act.split(' ')[0]; if (k !== f.was) { f.was = k; if (k !== '-') f.acts[k] = (f.acts[k] ?? 0) + 1; }
      if (eye) { const a = M.pos, c = K.at, mx = (a.x + c.x) / 2, mz = (a.z + c.z) / 2, dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1, R = Math.max(12, l * 0.9 + 8); lab.view([mx - (dz / l) * R, Math.max(a.y, c.y) + 5, mz + (dx / l) * R], [mx, (a.y + c.y) / 2 + 2.5, mz]); if (snap) break; }
    }
    const known = m.adapt?.known?.map((k) => `${k.kind}:${k.level}${k.level < 4 ? `+${k.toward.toFixed(2)}` : ''}`) ?? [];
    return { snap, t: Math.round(f.t), kingAlive: K.entity.alive, mahoAlive: M.alive, king: K.debug, mahoLife: Math.round(M.prey.life), kingOnHim: Math.round(f.onHim), kingOnYou: Math.round(f.onYou), holds: f.holds, heldFor: +f.held.toFixed(1), cutApart: f.cuts, mostPieces: f.pieces, heAwokeAt: f.awakeAt, heLearned: known, yours: f.yours, kingDid: f.acts, his: m.trace.act, youLife: Math.round(P.life) };
  }, { part: args.includes('--part'), eye: args.includes('--shots') });
  if (args.includes('--shots') && (out.snap || done % 1200 === 0) && shots < 10) await p.screenshot({ path: `shots/versus-${shots++}.png` });
  if (!out.kingAlive || !out.mahoAlive) break;
}
console.log(JSON.stringify(out, null, 1));
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
