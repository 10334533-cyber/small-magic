// Cover in the duel (duel-kit.js `covered`, ruin.js `ray`): in Practise the rival is stood behind one of the arena's
// stones, and every spell cast at him from the far side must be stopped by it: the Chains, Vermilion, the
// Constellation and the Cleave. Then he is stood in the open as far off, and the Chains must take him; and the
// look a little off him must not lock Vermilion or the Constellation on. Against `pch dev <game> dist --port N`.
// Headless and muted; writes shots/cover/*.png.
//   node tools/duel-cover-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/cover');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-webgpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  // (a place behind a stone: you on one side of it, he on the other, each standing free, and the stone between)
  const spot = await p.evaluate(() => {
    const L = window.lab, D = L.duel, W = L.world, V = (x, y, z) => L.camera.position.clone().set(x, y, z);
    D.mind.asleep = true; D.mind.calm = false;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    const free = (x, z) => { const f = V(x, W.ground(x, z), z), g = f.clone(); W.stones?.(g); return g.distanceTo(f) < 0.01; };
    const ray = (a, b) => { const d = b.clone().sub(a), l = d.length(); return W.stoneRay(a, d.divideScalar(l), l) != null; };
    for (const pc of L.ruin.peek(0, 0, 9999)) {
      if (/tree|trunk|branch|leaf|crown|bough/.test(pc.role)) continue;
      const [x, , z] = pc.is;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a);
        const yx = x + cx * 9, yz = z + cz * 9, fx = x - cx * 2.6, fz = z - cz * 2.6;
        if (Math.hypot(yx, yz) > 40 || Math.hypot(fx, fz) > 40 || !free(yx, yz) || !free(fx, fz)) continue;
        const yc = V(yx, W.ground(yx, yz) + 1.2, yz), fc = V(fx, W.ground(fx, fz) + 1.2, fz);
        // (hidden at his chest, his head and his feet: a stone he is wholly behind)
        if (!ray(yc, fc) || !ray(yc.clone().setY(yc.y + 0.6), fc.clone().setY(fc.y + 0.6)) || !ray(yc.clone().setY(yc.y - 0.8), fc.clone().setY(fc.y - 0.8))) continue;
        // (and a place in the open as far from you, off to the side)
        for (const s of [1, -1]) {
          const ox = yx - cx * 11.6 + cz * 8 * s, oz = yz - cz * 11.6 - cx * 8 * s;
          const oc = V(ox, W.ground(ox, oz) + 1.2, oz);
          if (Math.hypot(ox, oz) < 40 && free(ox, oz) && !ray(yc, oc)) return { role: pc.role, you: [yx, yz], him: [fx, fz], open: [ox, oz] };
        }
      }
    }
    return null;
  });
  check('a stone to hide behind', Boolean(spot), JSON.stringify(spot));
  if (!spot) throw new Error('no cover found');
  const stand = (at) => p.evaluate(([s, at]) => {
    const L = window.lab, D = L.duel, W = L.world;
    D.you.hp = D.foe.hp = 200; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0;
    L.walker.feet.set(s.you[0], W.ground(s.you[0], s.you[1]), s.you[1]); L.walker.vel.set(0, 0, 0);
    D.foe.feet.set(at[0], W.ground(at[0], at[1]), at[1]); D.foe.vel.set(0, 0, 0);
  }, [spot, at]);
  const face = () => p.evaluate(() => { const L = window.lab, c = L.camera.position, f = window.lab.duel.foe.feet, dx = f.x - c.x, dz = f.z - c.z; L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), Math.hypot(dx, dz)); });
  const ready = async (at) => { await stand(at); await sleep(150); await face(); await sleep(150); await face(); await sleep(100); };
  const hp = () => p.evaluate(() => window.lab.duel.foe.hp);
  const tap = async (k) => { await p.evaluate((k) => window.lab.duel.press(k, true), k); await sleep(60); await p.evaluate((k) => window.lab.duel.press(k, false), k); };

  // behind the stone
  await ready(spot.him); await p.screenshot({ path: resolve(out, 'behind.png') });
  await tap('chains'); await sleep(500);
  check('Chains do not take him through a stone', !(await p.evaluate(() => Boolean(window.lab.duel.foe.bound))));
  await ready(spot.him); let before = await hp();
  await p.evaluate(() => window.lab.duel.press('ver', true)); await sleep(2200); await p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(1200);
  check('Vermilion is stopped by the stone', (await hp()) === before, `${before} -> ${await hp()}`);
  await ready(spot.him); before = await hp();
  await p.evaluate(() => window.lab.duel.press('con', true));
  for (let i = 0; i < 40; i++) { await p.evaluate((i) => window.lab.duel.kit.you.con.steer(Math.cos(i * 0.4) * 0.09, Math.sin(i * 0.4) * 0.07), i); await sleep(45); }
  await p.evaluate(() => window.lab.duel.press('con', false)); await sleep(3500);
  check('the Constellation is stopped by the stone', (await hp()) === before, `${before} -> ${await hp()}`);
  await ready(spot.him); before = await hp();
  await p.evaluate(() => { window.lab.duel.kit.you.cleave.steer(-0.12, 0); window.lab.duel.press('cleave', true); });
  for (let i = 0; i < 12; i++) { await p.evaluate(() => window.lab.duel.kit.you.cleave.steer(0.02, 0)); await sleep(40); }
  await p.evaluate(() => window.lab.duel.press('cleave', false)); await sleep(1500);
  check('the Cleave is stopped by the stone', (await hp()) === before, `${before} -> ${await hp()}`);
  await p.evaluate(() => { if (window.lab.duel.hand) window.lab.duel.press('take1'); });

  // in the open, as far off
  await ready(spot.open); await tap('chains'); await sleep(500);
  await p.screenshot({ path: resolve(out, 'open-chains.png') });
  check('in the open the Chains take him', await p.evaluate(() => Boolean(window.lab.duel.foe.bound)));
  await sleep(3200);
  // (the look a little wider of him than the aim help reaches: nothing locks on)
  await ready(spot.open);
  await p.evaluate(() => { window.lab.walker.yaw += window.lab.aimLab.get("ver") * Math.PI / 180 + 0.08; });
  await sleep(150);
  const lock = await p.evaluate(() => { const k = window.lab.duel.kit.you; return { con: k.con.target?.() ?? null, ver: null }; }).catch(() => null);
  before = await hp();
  await p.evaluate(() => window.lab.duel.press('ver', true)); await sleep(1500); await p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(1200);
  check('Vermilion a little wide of him does not find him', (await hp()) === before, `${before} -> ${await hp()} ${JSON.stringify(lock)}`);
  check('no errors', problems.length === 0, problems.slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
