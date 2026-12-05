// Stills for a cover with Carmilla on it (shots/cover-carmilla-<wide|tall>-<name>.png, nothing drawn over the picture):
// her Crimson Court open about her, she aloft on her wings with the cup and what is in it, the red moon behind her,
// seen from low on the floor; or the ball of blood with its streams going out.
//   node tools/carmilla-cover.mjs [width] [height] [only: a,b,c...] [--url http://127.0.0.1:5550/]
// Runs the game as served, headless and muted, with the clock stepped by hand. For a cover, take them large (twice
// the size wanted) and bring them down: python tools/cover-title.py does not do that, tools/carmilla-cover.py does.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2), ui = args.indexOf('--url'), url = ui >= 0 ? args.splice(ui, 2)[1] : 'http://127.0.0.1:5550/';
mkdirSync('shots', { recursive: true });
const W = Number(args[0] ?? 2560), H = Number(args[1] ?? Math.round(W * 9 / 16)), only = args[2];
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const open = async () => {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 300)));
  await p.goto(`${url}?capture&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.carmilla?.ready, null, { timeout: 400000 });
  await p.addStyleTag({ content: 'body > *:not(#view) { display: none !important; }' });
  await p.evaluate(() => {
    const L = window.lab, { THREE } = L, K = L.carmilla;
    document.body.classList.remove('titled', 'blurred');
    // (an open place, wide enough for her floor: nothing built near, no tree near its middle, nearly level, dry)
    let C = [4, 30], best = 1e9; const o = new THREE.Vector3(), d = new THREE.Vector3();
    for (let x = -160; x <= 160; x += 8) for (let z = -160; z <= 160; z += 8) {
      const g = L.ground(x, z); if (g < (L.world.water ?? -9) + 0.4) continue;
      let bad = 0, rough = 0;
      for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (L.ruin.ray(o.set(x, g + 1.5, z), d.set(cx, 0, cz), 35) !== null) bad++; for (const far of [10, 22, 32]) { const g2 = L.ground(x + cx * far, z + cz * far); if (g2 < (L.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); } }
      for (const c of L.world.colliders ?? []) if (c.tree && !c.tree.down) { const far = Math.hypot(c.x - x, c.z - z); if (far < 34) bad += far < 16 ? 4 : 0.7; else if (far < 90) bad += 0.25; }
      const cost = bad * 100 + rough * 2 + 0.02 * Math.hypot(x, z);
      if (cost < best) { best = cost; C = [x, z]; }
    }
    L.summoner.clear(); L.third = true;
    // (she stands down-sun of whoever she is against: the eye, looking at her from their side, has the sun behind it and
    // no glare of it in the picture; and her own moon, which hangs behind her, has the sky to itself)
    const sun = L.air.uniforms.uSun.value, sl = Math.hypot(sun.x, sun.z) || 1, sx = sun.x / sl, sz = sun.z / sl;
    const px = C[0] + sx * 4.5, pz = C[1] + sz * 4.5, hx = C[0] - sx * 4.5, hz = C[1] - sz * 4.5;
    L.walker.place(px, pz, Math.atan2(hx - px, hz - pz));
    K.still = true; K.skip(new THREE.Vector3(hx, L.ground(hx, hz), hz), new THREE.Vector3(px, 0, pz));
    L.step(1 / 60, 40);
    window.T = {
      step(s) { L.step(1 / 60, Math.max(1, Math.round(s * 60))); },
      until(pred, max = 900) { let i = 0; while (!pred(K.debug) && i++ < max) L.step(1 / 60, 1); return i; },
      lay() { const m = K.at, e = L.walker.feet, dx = e.x - m.x, dz = e.z - m.z, l = Math.hypot(dx, dz) || 1; return { m, e, f: [dx / l, dz / l], r: [-dz / l, dx / l], l }; },
      /** An eye by her: `back` toward whoever she is against, `side` across, `up` over the ground under her; looking `ty` over that ground, `ts` across. */
      her(back, side, up, ty, ts = 0) { const { m, f, r } = this.lay(), g = L.world.ground(m.x, m.z); L.view([m.x + f[0] * back + r[0] * side, g + up, m.z + f[1] * back + r[1] * side], [m.x + r[0] * ts, g + ty, m.z + r[1] * ts]); L.step(1 / 600, 1); },
      /** The Court opened, and its night come. */
      court() { K.force('second'); this.step(4.2); L.summoner.clear(); },
      aloft() { K.force('takeoff'); this.until((q) => q.aloft > 2.6 && q.act === '-', 400); },
      go(kind) { K.force(kind); L.step(1 / 60, 1); },
    };
  });
  return p;
};
// (each: what is done before the picture, and the eye: back, side, up, how high it looks, how far across)
const tall = H > W;
const shots = {
  // (aloft, the cup in her hand, what is in it about her; the moon behind)
  a: ['T.court(); T.aloft(); T.step(1.9);', tall ? [4.6, 0.4, 1.0, 4.0, 0.1] : [4.3, 1.5, 1.1, 4.0, 1.15]],
  // (a lash reared over her, alight)
  b: ["T.court(); T.aloft(); T.step(1.2); T.go('lash'); T.step(0.33);", tall ? [4.0, 0.4, 1.6, 4.8, 0.1] : [3.6, 1.4, 1.9, 4.8, 1.0]],
  // (the ball, its streams going out of it)
  c: ["T.court(); T.aloft(); T.step(0.8); T.go('orb'); T.step(1.42);", tall ? [7.4, 0.6, 1.3, 4.8, 0.1] : [7.0, 2.4, 1.2, 4.6, 1.7]],
  // (on the floor, among her court: as she stands, her night behind her)
  d: ['T.court(); T.step(0.6);', tall ? [3.0, 0.3, 0.8, 1.55, 0.1] : [2.3, 1.15, 0.7, 1.55, 0.95]],
  // (her first domain, the Masquerade's closed hall: as she stands in it, its windows and hangings and lights behind
  // her; and with her mask lifted to her face)
  h: ["K.force('masquerade'); T.until((q) => q.stage === 'mask', 900); T.step(0.9);", tall ? [3.9, 0.35, 0.95, 1.8, 0.1] : [3.1, 1.5, 0.95, 1.85, 1.2]],
  i: ["K.force('masquerade'); T.until((q) => q.stage === 'mask', 900); T.step(1.2);", tall ? [3.9, 0.35, 0.95, 1.8, 0.1] : [3.1, 1.5, 0.95, 1.85, 1.2]],
  j: ["K.force('masquerade'); T.until((q) => q.stage === 'mask', 900); T.step(1.5);", tall ? [3.9, 0.35, 0.95, 1.8, 0.1] : [3.1, 1.5, 0.95, 1.85, 1.2]],
  k: ["K.force('masquerade'); T.until((q) => q.stage === 'mask', 900); T.step(1.8);", tall ? [3.9, 0.35, 0.95, 1.8, 0.1] : [2.95, 1.42, 0.92, 1.8, 1.12]],
  // (aloft, from further off: her wings, the floor and the seats under her)
  e: ['T.court(); T.aloft(); T.step(2.4);', tall ? [7.5, 0.8, 1.2, 4.0, 0.2] : [7.0, 2.6, 1.1, 3.9, 1.9]],
};
try {
  for (const [name, [doing, eye]] of Object.entries(shots)) {
    if (only && !only.split(',').includes(name)) continue;
    const p = await open();
    await p.evaluate(([doing, eye]) => { const T = window.T; new Function('T', 'K', doing)(T, window.lab.carmilla); T.her(...eye); }, [doing, eye]);
    const out = `shots/cover-carmilla-${tall ? 'tall' : 'wide'}-${name}.png`;
    await p.screenshot({ path: out }); console.log(out, JSON.stringify(await p.evaluate(() => { const q = window.lab.carmilla.debug; return { act: q.act, stage: q.stage, aloft: q.aloft, orb: q.orb, homers: q.homers, streams: q.streams }; })));
    await p.close();
  }
} finally { await b.close(); }
