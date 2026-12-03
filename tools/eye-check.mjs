// The eye behind whoever plays, turned all the way round at places hard by what is built and on slopes (headless, a
// frame at a time): how often it was under the ground, inside what is built, or had either between it and their head.
// All three should be nothing; what is also said is how near it came in at the nearest, and how often their own
// figure was put away for it. Stills of the worst places are kept (shots/eye-<map>-N.png).
//   node tools/eye-check.mjs [--map shibuya] [--places 10] [--url http://127.0.0.1:5550/]   (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), map = val('map', ''), places = Number(val('places', '10'));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
await p.waitForFunction(() => window.lab?.lize?.ready && window.lab?.ruin && window.lab?.walker, null, { timeout: 400000 });
await p.waitForTimeout(1500);
const spots = await p.evaluate((places) => {
  const { lab, lab: { THREE } } = window;
  lab.third = true; lab.step(1 / 60, 10);
  // (places with something built within a few paces, or on a slope)
  const out = [], o = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i < 4000 && out.length < places; i++) {
    const x = (Math.random() - 0.5) * 180, z = (Math.random() - 0.5) * 180, g = lab.world.ground(x, z);
    if (g < (lab.world.water ?? -9) + 0.2 || lab.ruin.touches(o.set(x, g + 1, z), 0.7)) continue;
    let near = 99;
    for (let a = 0; a < 8; a++) { const h = lab.ruin.ray(o.set(x, g + 1.4, z), d.set(Math.cos(a * 0.785), 0, Math.sin(a * 0.785)), 4); if (h !== null) near = Math.min(near, h); }
    const slope = Math.abs(lab.world.ground(x + 2, z) - g) + Math.abs(lab.world.ground(x, z + 2) - g);
    if (near < 2.6 || (out.length % 3 === 2 && slope > 1.6)) out.push([x, z, +near.toFixed(1), +slope.toFixed(1)]);
  }
  return out;
}, places);
let n = 0; const tot = { frames: 0, under: 0, inside: 0, hidden: 0, shut: 0, nearest: 99, figureAway: 0 };
for (const s of spots) {
  const r = await p.evaluate((s) => {
    const { lab, lab: { THREE } } = window, W = lab.walker, C = lab.camera, o = new THREE.Vector3(), d = new THREE.Vector3();
    W.place(s[0], s[1], 0); lab.step(1 / 60, 20);
    const r = { frames: 0, under: 0, inside: 0, shut: 0, nearest: 99, figureAway: 0, worst: null };
    for (let i = 0; i < 240; i++) {
      // (all the way round, looking a little up and a little down as it goes)
      W.yaw = (i / 240) * Math.PI * 2; if ('pitch' in W) W.pitch = 0.35 * Math.sin(i * 0.11);
      lab.step(1 / 60, 1); r.frames++;
      const head = o.set(W.feet.x, W.feet.y + 1.66, W.feet.z), far = C.position.distanceTo(head);
      const under = C.position.y < lab.world.ground(C.position.x, C.position.z) + 0.2, inside = lab.ruin.touches(C.position, 0.12);
      d.copy(C.position).sub(head).normalize(); const h = far > 0.5 ? lab.ruin.ray(head, d, far - 0.15) : null;
      if (under) r.under++; if (inside) r.inside++; if (h !== null) r.shut++;
      if ((under || inside || h !== null) && !r.worst) r.worst = W.yaw;
      r.nearest = Math.min(r.nearest, far); if (lab.me && !lab.me.body.visible) r.figureAway++;
    }
    if (r.worst !== null) { W.yaw = r.worst; lab.step(1 / 60, 2); }
    return r;
  }, s);
  for (const k of ['frames', 'under', 'inside', 'shut', 'figureAway']) tot[k] += r[k];
  tot.nearest = Math.min(tot.nearest, r.nearest);
  if (r.worst !== null && n < 6) await p.screenshot({ path: `shots/eye-${map || 'meadow'}-${n++}.png` });
}
console.log(`${map || 'meadow'}: ${spots.length} places, ${tot.frames} frames | under the ground ${tot.under} | inside what is built ${tot.inside} | something between it and their head ${tot.shut} | nearest it came ${tot.nearest.toFixed(2)} m | their figure put away ${tot.figureAway} frames`);
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
