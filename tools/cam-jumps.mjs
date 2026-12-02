// Where the eye jumps in the fight with Sister Lize (headless, the clock stepped by hand): she is called, her Vigil
// is raised, and whoever called her walks about; every frame the eye moves or turns more than it could have by their
// own going is written out with what she was at. Then again with her bident, and her second Vigil.
//   node tools/cam-jumps.mjs [seconds each] [lock]      (dist/ as served: npm run serve; `lock`: the eye held on her)
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const SECS = Number(process.argv[2] ?? 30), LOCK = process.argv[3] === 'lock';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
for (const two of [false, true]) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  await p.goto('http://127.0.0.1:5550/?capture&nopad&noruin&shot');
  await p.waitForFunction(() => window.lab?.ready && window.lab.lize?.ready, null, { timeout: 180000 });
  const out = await p.evaluate(([SECS, LOCK, two]) => {
    const L = window.lab, V3 = L.THREE.Vector3;
    document.body.classList.remove('titled', 'blurred');
    L.teleport(10, 40, 10, 20);
    const none = { move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, dash: false, resetHold: 0, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false, view: false, duel: null, lock: false };
    let frame = 0, once = null;
    // (they walk about: a way held a while, then another; a jump now and again)
    L.setInput(() => { const t = frame / 60, o = { ...none, move: { x: Math.sin(t * 0.7) > 0 ? 1 : -1, y: Math.sin(t * 0.31) }, sprint: Math.sin(t * 0.5) > 0.3, jump: frame % 240 === 100, look: { x: 0, y: 0 }, ...(once ?? {}) }; once = null; return o; });
    const f = L.walker.feet; L.lize.skip({ x: f.x + 9, y: L.world.ground(f.x + 9, f.z), z: f.z + 4 }, f); L.step(1 / 60, 30);
    if (two) { L.lize.still = true; L.lize.harm('blow', L.lize.debug.life * 0.55); let i = 0; while (!(L.lize.debug.two && !L.lize.debug.act.startsWith('ascend')) && i++ < 600) L.step(1 / 60, 1); L.lize.still = false; }
    if (LOCK) { once = { lock: true }; L.step(1 / 60, 30); }
    L.lize.force('vigil');
    const was = new V3().copy(L.camera.position), wasF = new V3(), fwd = new V3(), feet = new V3().copy(L.walker.feet), jumps = [], seen = {};
    L.camera.getWorldDirection(wasF);
    let worstMove = 0, worstTurn = 0;
    for (frame = 0; frame < SECS * 60; frame++) {
      L.summoner.most = 3000;     // (they are not to die of it: it is the eye that is looked at)
      L.step(1 / 60, 1);
      const cam = L.camera.position, moved = cam.distanceTo(was), own = L.walker.feet.distanceTo(feet); L.camera.getWorldDirection(fwd);
      const turned = Math.acos(Math.min(1, fwd.dot(wasF))) * 57.3, d = L.lize.debug;
      const key = `${d.act.split(' ')[0]}/${d.stage}/${d.ph}`;
      if (moved - own > 0.6 || own > 1.2 || turned > 9) {
        seen[key] = (seen[key] ?? 0) + 1;
        if (jumps.length < 40) jumps.push({ t: +(frame / 60).toFixed(2), at: key, eye: +moved.toFixed(2), they: +own.toFixed(2), turned: +turned.toFixed(1), vigil: d.vigil, view: +(L.lize.view?.k ?? 0).toFixed(2) });
      }
      worstMove = Math.max(worstMove, moved - own); worstTurn = Math.max(worstTurn, turned);
      was.copy(cam); wasF.copy(fwd); feet.copy(L.walker.feet);
    }
    return { jumps, seen, worstMove: +worstMove.toFixed(2), worstTurn: +worstTurn.toFixed(1) };
  }, [SECS, LOCK, two]);
  console.log(two ? '---- with her bident' : '---- as she is first', LOCK ? '(the eye held on her)' : '', 'worst: the eye', out.worstMove, 'm in a frame beyond their own going; turned', out.worstTurn, 'degrees in a frame');
  console.log(JSON.stringify(out.seen));
  for (const j of out.jumps) console.log(JSON.stringify(j));
  console.log('errors', errors);
  await p.close();
}
await b.close();
