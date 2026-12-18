// Loadouts between two players (duel-loadout.js, duel-more.js): A takes the Gaze, the Great Shield and Earth into a
// quick match; B's page must hear A's loadout, see each cast, and take what each does to B there (whoever a spell
// reaches says what it did). Against `pch dev <game> dist --port N`, whose ?test=N are its sandbox players. Headless
// and muted; writes shots/loadout/net-*.png.
//   node tools/duel-loadout-net-check.mjs [http://localhost:5898/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/loadout');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5898/';
// (--rig: against tools/rig.mjs, Patch's game host run here, where any two guests may meet in a room: url is its play page, http://localhost:5551/duel/)
const rig = process.argv.includes('--rig');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const open = async (q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage(), problems = [];
    p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
    await p.goto(`${url}${q}`);
    if (rig) {
      // (on tools/rig.mjs: the game is framed in the stand-in play page; what is asked of the page is asked of the frame,
      // but for the screen, the keys and the mouse)
      const game = () => p.frames().find((f) => f.url().includes('games.'));
      for (let i = 0; i < 240 && !(await game()?.evaluate(() => Boolean(window.lab?.ready)).catch(() => false)); i++) await new Promise((r) => setTimeout(r, 500));
      const f = game(), mine = new Set(['screenshot', 'keyboard', 'mouse']);
      return { p: new Proxy(f, { get: (t, k) => (mine.has(k) ? (typeof p[k] === 'function' ? p[k].bind(p) : p[k]) : (typeof t[k] === 'function' ? t[k].bind(t) : t[k])) }), problems };
    }
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
    return { p, problems };
  };
  const [A, B] = await Promise.all([open('?test=1&nopad&nosound'), open('?test=2&nopad&nosound')]);
  const until = async (x, fn, ms = 20000, arg = null) => { try { await x.p.waitForFunction(fn, arg, { timeout: ms }); return true; } catch { return false; } };
  // (A's loadout chosen before the match; B's left as made)
  await A.p.evaluate(() => { window.lab.duel.loadout = ['spear', 'gaze', 'shield', 'earth', 'ward']; });
  await B.p.evaluate(() => { window.lab.duel.loadout = ['spear', 'chains', 'cleave', 'con', 'ward']; });
  await A.p.evaluate(() => window.lab.net.quick());
  await until(A, () => window.lab.net.state.phase === 'waiting');
  await B.p.evaluate(() => window.lab.net.quick());
  check('both are in the duel', (await until(A, () => window.lab.net.state.phase === 'playing')) && (await until(B, () => window.lab.net.state.phase === 'playing')));
  for (const x of [A, B]) await x.p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    window.faceGround = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - f.y, d * 0.75); };
  });
  check('round 1 begins', (await until(A, () => window.lab.duel.game.phase === 'fight', 30000)) && (await until(B, () => window.lab.duel.game.phase === 'fight', 30000)));
  check("B's page hears A's loadout", await until(B, () => window.lab.duel.foeLoadout.join() === 'spear,gaze,shield,earth,ward', 5000), await B.p.evaluate(() => window.lab.duel.foeLoadout.join()));
  check("A's page hears B's (as made)", await A.p.evaluate(() => window.lab.duel.foeLoadout.join()) === 'spear,chains,cleave,con,ward');
  // (B walks up to A, about 16 m off, and stands)
  const near = async (m) => {
    for (let i = 0; i < 80; i++) {
      const d = await B.p.evaluate(() => { const D = window.lab.duel; return Math.hypot(D.foe.feet.x - D.you.feet.x, D.foe.feet.z - D.you.feet.z); });
      if (Math.abs(d - m) < 3) break;
      await B.p.evaluate((fwd) => { window.face(); window.lab.setInput(() => ({ move: { x: 0, y: fwd }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false })); }, d > m ? 1 : -1);
      await sleep(120);
    }
    await B.p.evaluate(() => window.lab.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false })));
  };
  const fresh = async () => { await B.p.evaluate(() => { window.lab.duel.you.hp = 100; window.face(); }); await A.p.evaluate(() => { const D = window.lab.duel; D.you.hp = 100; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; window.face(); }); await sleep(250); await A.p.evaluate(() => window.face()); await sleep(150); };
  const bHp = () => B.p.evaluate(() => window.lab.duel.you.hp);

  // the Gaze: opened over B by A; seen on B's page, and taking from B there
  await near(16); await fresh();
  let before = await bHp();
  await A.p.evaluate(() => window.lab.duel.press('gaze', true));
  check("gaze: seen on B's page", await until(B, () => window.lab.duel.foe.casting === 'gaze' && window.lab.duel.foe.kit.gaze?.phase === 'open', 4000));
  await sleep(900);
  await B.p.screenshot({ path: resolve(out, 'net-gaze-on-b.png') });
  await sleep(1200);
  await A.p.evaluate(() => window.lab.duel.press('gaze', false));
  await sleep(800);
  let after = await bHp();
  check("gaze: takes from B on B's page", after < before, `${before} -> ${after}`);

  // the Great Shield: up on A, seen on B's page; something taken; let go, thrown back at B
  await near(14); await fresh();
  await A.p.evaluate(() => window.lab.duel.press('shield', true));
  check("shield: seen up on B's page", await until(B, () => window.lab.duel.foe.sh?.up === true, 4000));
  await sleep(300);
  await B.p.screenshot({ path: resolve(out, 'net-shield-on-b.png') });
  // (B's spells on A, from before A: as A's page judges them)
  await A.p.evaluate(() => { const D = window.lab.duel; D.kit.more.guard(D.you, 14, D.foe); });
  check("shield: the caps B's page sees go as A's do", await until(B, () => window.lab.duel.foe.sh?.n === 5, 3000), String(await B.p.evaluate(() => window.lab.duel.foe.sh?.n)));
  before = await bHp();
  await A.p.evaluate(() => window.lab.duel.press('shield', false));
  await sleep(700);
  after = await bHp();
  check('shield: thrown back, it takes from B', after < before, `${before} -> ${after}`);
  check("shield: down on B's page", await B.p.evaluate(() => !window.lab.duel.foe.sh.up && window.lab.duel.foe.casting !== 'shield'));

  // Earth: A writes circles on the ground toward B and lets go; dragons rise on B's page and bite B there
  await near(18); await fresh();
  await A.p.evaluate(() => window.faceGround()); await sleep(200); await A.p.evaluate(() => window.faceGround());
  before = await bHp();
  await A.p.evaluate(() => window.lab.duel.press('earth', true));
  for (let i = 0; i < 16; i++) { await A.p.evaluate((i) => { window.lab.walker.yaw += (i < 8 ? 0.08 : -0.08); }, i); await sleep(80); }
  const wroteA = await A.p.evaluate(() => Math.round(window.lab.duel.kit.you.earth.charge * 8));
  const seenB = await until(B, (n) => Math.round((window.lab.duel.foe.kit.earth?.charge ?? 0) * 8) === n, 3000, wroteA);
  check("earth: A's circles are seen on B's page", wroteA >= 2 && seenB, `${wroteA} on A, ${await B.p.evaluate(() => Math.round((window.lab.duel.foe.kit.earth?.charge ?? 0) * 8))} on B`);
  await A.p.evaluate(() => window.lab.duel.press('earth', false));
  check("earth: the dragons rise on B's page", await until(B, () => (window.lab.duel.foe.kit.earth?.pillars.length ?? 0) > 0, 4000));
  await sleep(400);
  await B.p.screenshot({ path: resolve(out, 'net-earth-on-b.png') });
  await sleep(2500);
  after = await bHp();
  check("earth: they bite B on B's page", after < before, `${before} -> ${after}`);

  // A takes the Singularity and Blue instead, between rounds of nothing: B's page hears it
  await A.p.evaluate(() => { window.lab.duel.loadout = ['singularity', 'blue', 'shield', 'earth', 'ward']; });
  check("B's page hears A's new loadout", await until(B, () => window.lab.duel.foeLoadout.join() === 'singularity,blue,shield,earth,ward', 5000), await B.p.evaluate(() => window.lab.duel.foeLoadout.join()));

  // the Singularity: opened by A over B; on B's page it pulls B toward it, and its burst takes from B there
  await near(14); await fresh();
  before = await bHp();
  await A.p.evaluate(() => window.lab.duel.press('singularity', true));
  check("singularity: seen open on B's page", await until(B, () => window.lab.duel.foe.kit.singularity?.phase === 'open', 4000));
  // (B is put 7 m off the ground under it and stands: on B's own page, the hole alone moves B)
  const g0 = await B.p.evaluate(() => { const L = window.lab, D = L.duel, g = D.foe.kit.singularity.ground, w = L.walker.feet, dx = g.x - D.foe.feet.x, dz = g.z - D.foe.feet.z, l = Math.hypot(dx, dz) || 1; w.x = g.x - dz / l * 7; w.z = g.z + dx / l * 7; return Math.hypot(w.x - g.x, w.z - g.z); });
  await sleep(1400);
  const g1 = await B.p.evaluate(() => { const D = window.lab.duel, g = D.foe.kit.singularity.ground; return Math.hypot(D.you.feet.x - g.x, D.you.feet.z - g.z); });
  check("singularity: it pulls B on B's page", g1 < g0 - 0.5, `${g0.toFixed(2)} -> ${g1.toFixed(2)} m`);
  await B.p.screenshot({ path: resolve(out, 'net-singularity-on-b.png') });
  await A.p.evaluate(() => window.lab.duel.press('singularity', false));
  await until(B, () => /foe singularity bursts/.test(window.lab.duel.game.heard.join('|')), 3000);
  await sleep(300);
  after = await bHp();
  check("singularity: its burst takes from B on B's page", after < before, `${before} -> ${after}`);

  // Blue: led by A into B; on B's page it grinds B, and its burst takes from B
  await near(16); await fresh();
  before = await bHp();
  await A.p.evaluate(() => window.lab.duel.press('blue', true));
  check("blue: seen on B's page", await until(B, () => window.lab.duel.foe.casting === 'blue', 4000));
  for (let i = 0; i < 22; i++) { await A.p.evaluate(() => window.face()); await sleep(100); }
  await B.p.screenshot({ path: resolve(out, 'net-blue-on-b.png') });
  await A.p.evaluate(() => window.lab.duel.press('blue', false));
  await until(B, () => /foe blue bursts/.test(window.lab.duel.game.heard.join('|')), 3000);
  await sleep(300);
  after = await bHp();
  check("blue: it takes from B on B's page", after < before, `${before} -> ${after}`);
  // Classic's four, in the Arena: A takes them; on B's page each does what it does to B
  await A.p.evaluate(() => { window.lab.duel.loadout = ['fire', 'blast', 'frost', 'wall', 'ward']; });
  check("B's page hears Classic's four in A's loadout", await until(B, () => window.lab.duel.foeLoadout.join() === 'fire,blast,frost,wall,ward', 5000), await B.p.evaluate(() => window.lab.duel.foeLoadout.join()));
  await near(10); await fresh(); before = await bHp();
  await A.p.evaluate(() => { window.face(); window.lab.duel.press('fire', true); }); for (let i = 0; i < 8; i++) { await A.p.evaluate(() => window.face()); await sleep(100); }
  await A.p.evaluate(() => window.lab.duel.press('fire', false)); await sleep(1800);
  after = await bHp();
  check("fireball: it bursts on B on B's page", after < before, `${before} -> ${after}`);
  await fresh(); before = await bHp();
  await A.p.evaluate(() => { window.face(); window.lab.duel.press('blast', true); }); await sleep(80); await A.p.evaluate(() => window.lab.duel.press('blast', false));
  check("explosion: its circles are seen on B's page", await until(B, () => window.lab.duel.foe.gather >= 0, 2000));
  await sleep(2000); after = await bHp();
  check("explosion: it takes from B on B's page", after < before, `${before} -> ${after}`);
  await fresh(); before = await bHp();
  await A.p.evaluate(() => window.lab.duel.press('frost', true)); for (let i = 0; i < 15; i++) { await A.p.evaluate(() => window.face()); await sleep(100); }
  check("frost: seen poured on B's page", await B.p.evaluate(() => window.lab.duel.foe.frost >= 0));
  await A.p.evaluate(() => window.lab.duel.press('frost', false)); await sleep(300);
  after = await bHp();
  check("frost: it wears B down on B's page", after < before, `${before} -> ${after}`);
  await fresh();
  const walls0 = await B.p.evaluate(() => window.lab.duel.game.heard.filter((h) => /^foe wall/.test(h)).length);
  await A.p.evaluate(() => { window.lab.duel.press('wall', true); }); await sleep(80); await A.p.evaluate(() => window.lab.duel.press('wall', false)); await sleep(1200);
  check("wall: A's wall stands on B's page too", (await B.p.evaluate(() => window.lab.duel.game.heard.filter((h) => /^foe wall/.test(h)).length)) > walls0, `${walls0} before`);
  await B.p.screenshot({ path: resolve(out, 'net-classic-on-b.png') });

  if (rig) for (const x of [A, B]) x.problems = x.problems.filter((m) => !/Content-Security-Policy directive 'webrtc'/.test(m));
  check('no errors', A.problems.length + B.problems.length === 0, [...A.problems, ...B.problems].slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
