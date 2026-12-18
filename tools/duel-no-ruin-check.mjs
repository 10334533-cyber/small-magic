// Nothing is destroyed in a duel: in an Arena practice, every spell a loadout may hold is cast at the rival, and none
// of them may change the ground (world.dig, gash, fault, cap, bare, scour, boil, pave), a tree (treeChanged), or move a
// stone of the arena (ruin.peek before and after). Marks on the grass (world.mark: scorch, frost) are counted apart.
// Against a server of dist/. Headless and muted.
//   node tools/duel-no-ruin-check.mjs [http://localhost:5550/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5550/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
const GROUPS = [['spear', 'chains', 'cleave', 'con', 'ward'], ['gaze', 'shield', 'earth', 'singularity', 'blue'], ['fire', 'blast', 'frost', 'wall', 'ward']];
try {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  await p.evaluate(() => {
    const L = window.lab, D = L.duel, W = L.world;
    // (every way the ground or a tree can be changed, counted)
    window.changed = {}; window.marked = 0;
    // (a tree swayed by a gust is not harmed: only one burnt, burning, frozen, stripped or felled counts)
    { const f = W.treeChanged.bind(W); window.trees = { swayed: 0, harmed: 0, by: {} }; W.treeChanged = (t) => { const hurt = (t.burnt ?? 0) > 0.01 || (t.burning ?? 0) > 0.01 || (t.frost ?? 0) > 0.01 || t.gone || t.fell || (t.clumps && t.clumps.length === 0); if (hurt) { window.trees.harmed++; const k = window.casting ?? '?'; window.trees.by[k] = (window.trees.by[k] ?? 0) + 1; } else window.trees.swayed++; return f(t); }; }
    for (const k of ['dig', 'gash', 'fault', 'cap', 'bare', 'scour', 'boil', 'pave']) if (typeof W[k] === 'function') { const f = W[k].bind(W); W[k] = (...a) => { window.changed[k] = (window.changed[k] ?? 0) + 1; return f(...a); }; }
    window.markBy = {}; if (W.mark) { const f = W.mark.bind(W); W.mark = (...a) => { window.marked++; const k = `${window.casting ?? '?'}:${a[3]}`; window.markBy[k] = (window.markBy[k] ?? 0) + 1; return f(...a); }; }
    window.stones = () => (L.ruin?.peek?.(0, 0, 9999) ?? []).map((q) => q.is.slice(0, 3));
    window.before = window.stones();
    D.mind.asleep = true; D.mind.calm = false;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    const y = D.you.feet, a = L.walker.yaw; D.foe.feet.x = y.x + Math.sin(a) * 10; D.foe.feet.z = y.z + Math.cos(a) * 10;
    window.face = () => { const c = L.camera.position, f = D.foe.feet, d = Math.hypot(f.x - c.x, f.z - c.z); L.walker.yaw = Math.atan2(f.x - c.x, f.z - c.z); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    window.keep = setInterval(() => window.face(), 16);
    window.fresh = () => { D.you.hp = D.foe.hp = 150; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; };
  });
  const cast = async (k) => {
    await p.evaluate((k) => { window.fresh(); window.casting = k; }, k); await sleep(200);
    if (k === 'cleave' || k === 'con') {
      await p.evaluate((k) => { window.lab.duel.kit.you[k].steer(-0.12, 0); window.lab.duel.press(k, true); }, k);
      for (let i = 0; i < 14; i++) { await p.evaluate(([k, i]) => window.lab.duel.kit.you[k].steer(k === 'con' ? Math.cos(i) * 0.09 : 0.02, k === 'con' ? Math.sin(i) * 0.07 : 0), [k, i]); await sleep(50); }
      await p.evaluate((k) => window.lab.duel.press(k, false), k);
    } else { await p.evaluate((k) => window.lab.duel.press(k, true), k); await sleep(k === 'chains' || k === 'blast' || k === 'wall' ? 80 : 1600); await p.evaluate((k) => window.lab.duel.press(k, false), k); }
    await sleep(2600);
  };
  for (const g of GROUPS) {
    await p.evaluate((g) => { window.lab.duel.loadout = g; }, g);
    for (const k of g) await cast(k);
  }
  await sleep(1500);
  const r = await p.evaluate(() => { const after = window.stones(); let moved = 0; for (let i = 0; i < Math.min(after.length, window.before.length); i++) for (let j = 0; j < 3; j++) moved = Math.max(moved, Math.abs(after[i][j] - window.before[i][j])); return { changed: window.changed, trees: window.trees, marked: window.marked, markBy: window.markBy, stones: after.length, moved, heard: window.lab.duel.game.heard.filter((h) => /^you /.test(h)).slice(-40).join(', ') }; });
  check('every spell was cast', ['you chains', 'you gaze', 'you shield up', 'you singularity', 'you blue', 'you wall'].every((h) => r.heard.includes(h)), r.heard.slice(0, 300));
  check('nothing changed the ground or a tree', Object.keys(r.changed).length === 0, JSON.stringify(r.changed));
  check('no tree burnt, frozen, stripped or felled', r.trees.harmed === 0, `${r.trees.harmed} harmed ${JSON.stringify(r.trees.by)}, ${r.trees.swayed} swayed by a gust`);
  check('no stone of the arena moved', r.stones > 50 && r.moved === 0, `${r.stones} stones, furthest moved ${r.moved.toFixed(3)} m`);
  console.log(`(marks on the grass: ${r.marked}, by spell and kind: ${JSON.stringify(r.markBy)})`);
  check('no errors', problems.length === 0, problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
