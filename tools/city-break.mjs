// Whether the city's towers break under what is thrown at them: a blast at the foot of a wall, a cone of force into
// one, and a small thing boring into one, each at a tower by the crossing (a piece to every bay of every floor) and
// at one far out (a piece four floors high); how many of the tower's pieces have left their places a few seconds
// after. Headless, the clock stepped by hand, a few frames at a time so that the physics' card can answer between.
//   node tools/city-break.mjs [--url http://127.0.0.1:5550/] [--secs 5]
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '5'));
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
for (const what of ['blast', 'cone', 'bore']) for (const where of ['near', 'far']) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
  await p.goto(`${url}?capture&nopad&nosound&map=shibuya`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 400000 });
  for (let i = 0; i < 6; i++) { await p.evaluate(() => window.lab.step(1 / 60, 5)); await p.waitForTimeout(30); }
  const said = await p.evaluate(({ what, where }) => {
    const { lab, lab: { THREE } } = window, R = lab.ruin, s = R.structure;
    // (a wall at a man's height, its thin way along x: of a tower at the crossing, or of one far out)
    const walls = s.pieces.filter((q) => !q.fixed && /^(shop)?wall/.test(q.role) && q.size[0] < 1 && q.pos[2] - q.size[2] / 2 < 1.5 && (where === 'far' ? Math.hypot(q.pos[0], q.pos[1]) > 190 && q.size[2] > 10 : Math.hypot(q.pos[0], q.pos[1]) < 75 && q.size[2] < 4));
    const t = walls[Math.floor(walls.length * 0.4)], own = s.pieces.filter((q) => q.group === t.group && !q.fixed), mid = own.reduce((a, q) => a + q.pos[0], 0) / own.length, out = t.pos[0] < mid ? -1 : 1;
    window.__t = t.group;
    // (from outside it: the side of it away from the middle of its tower)
    const at = (dx) => new THREE.Vector3(t.pos[0] + dx, 2.2, -t.pos[1]);
    let n = 0;
    if (what === 'blast') n = R.blast(at(out * 1.2), 5, 3);
    else if (what === 'cone') n = R.cone(at(out * 9), new THREE.Vector3(-out, 0.05, 0).normalize(), 0.5, 22, 1.4);
    else { const b0 = R.bores; R.erase(at(0), 1.3); n = R.bores - b0; }
    return { tower: t.group, wall: t.size.map((v) => +v.toFixed(1)), reached: n };
  }, { what, where });
  for (let i = 0; i < secs * 6; i++) { await p.evaluate(() => window.lab.step(1 / 60, 10)); await p.waitForTimeout(20); }
  const after = await p.evaluate(() => { const s = window.lab.ruin.structure; let moved = 0, all = 0; s.pieces.forEach((q, i) => { if (q.group !== window.__t || q.fixed) return; all++; const b = s.bodies[i].position; if (b[2] > -100 && Math.hypot(b[0] - q.pos[0], b[1] - q.pos[1], b[2] - q.pos[2]) > 0.5) moved++; }); return { moved, all, broken: s.joints.filter((j) => !j).length }; });
  console.log(what.padEnd(6), where.padEnd(5), JSON.stringify(said), '->', JSON.stringify(after));
  await p.close();
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
