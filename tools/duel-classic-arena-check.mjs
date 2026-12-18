// Classic's spells in the Arena (duel-loadout.js POOL, duel.js): with the Fireball, the Explosion, Frost and the Wall
// in the loadout, in Practise, each is cast on its key at the rival as he stands and must do what it does there; the
// left button must still be Vermilion. Against a server of dist/. Headless and muted.
//   node tools/duel-classic-arena-check.mjs [http://localhost:5550/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5550/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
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
  await p.evaluate(() => {
    const L = window.lab, D = L.duel;
    D.loadout = ['fire', 'blast', 'frost', 'wall', 'ward'];
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    D.mind.asleep = true; D.mind.calm = false;
    const y = D.you.feet, a = L.walker.yaw; D.foe.feet.x = y.x + Math.sin(a) * 9; D.foe.feet.z = y.z + Math.cos(a) * 9;
    window.face = () => { const c = L.camera.position, f = D.foe.feet, d = Math.hypot(f.x - c.x, f.z - c.z); L.walker.yaw = Math.atan2(f.x - c.x, f.z - c.z); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    window.fresh = () => { D.you.hp = D.foe.hp = 200; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; };
    window.keep = setInterval(() => window.face(), 16);
  });
  check('the loadout holds Classic\'s four', await p.evaluate(() => window.lab.duel.loadout.join()) === 'fire,blast,frost,wall,ward');
  const hp = () => p.evaluate(() => window.lab.duel.foe.hp);
  const ready = async () => { await p.evaluate(() => window.fresh()); await sleep(300); };

  // the Fireball on Q: held, it grows; let go, it is thrown and bursts on him
  await ready(); let before = await hp();
  await p.keyboard.down('KeyQ'); await sleep(900);
  const grown = await p.evaluate(() => window.lab.duel.you.hold);
  await p.keyboard.up('KeyQ'); await sleep(1600);
  let after = await hp();
  check('Q held grows a fireball', grown > 0.5, grown.toFixed(2));
  check('let go, it is thrown and takes from him', after < before, `${before} -> ${after}`);
  // tapped: a small one, not lightning
  await ready(); await p.evaluate(() => { window.lab.duel.game.heard.length = 0; }); before = await hp();
  await p.keyboard.press('KeyQ'); await sleep(1600);
  after = await hp();
  check('Q tapped throws a small fireball, not lightning', after < before && before - after < 30 && !(await p.evaluate(() => window.lab.duel.game.heard.some((h) => /spark/.test(h)))), `${before} -> ${after}; heard ${await p.evaluate(() => window.lab.duel.game.heard.slice(-4).join(', '))}`);
  // the left button is still Vermilion
  await ready(); before = await hp();
  let held = false;
  await p.evaluate(() => { window.lab.duel.press('ver', true); });
  for (let i = 0; i < 6; i++) { await sleep(60); held ||= await p.evaluate(() => window.lab.duel.you.hold >= 0); }
  await p.evaluate(() => window.lab.duel.press('ver', false)); await sleep(700); after = await hp();
  check('the left button is still Vermilion, not fire', !held && after < before, `${before} -> ${after}, held fire: ${held}`);

  // the Explosion on E: one press, it gathers on him and goes off
  await ready(); before = await hp();
  await p.keyboard.press('KeyE'); await sleep(150);
  const gathering = await p.evaluate(() => window.lab.duel.you.gather);
  await sleep(2000); after = await hp();
  check('E gathers an explosion', gathering >= 0, gathering.toFixed(2));
  check('it goes off on him', after < before, `${before} -> ${after}`);

  // Frost on 1: held, poured on him
  await ready(); before = await hp();
  await p.keyboard.down('Digit1'); await sleep(1500);
  const pouring = await p.evaluate(() => window.lab.duel.you.frost);
  await p.keyboard.up('Digit1'); await sleep(300); after = await hp();
  check('1 held pours frost', pouring >= 0, pouring.toFixed(2));
  check('it wears him down', after < before, `${before} -> ${after}`);

  // the Wall on 2: one press raises one
  await ready();
  const walls0 = await p.evaluate(() => window.lab.duel.game.heard.filter((h) => /wall/.test(h)).length);
  await p.keyboard.press('Digit2'); await sleep(400);
  check('2 raises a wall', await p.evaluate(() => window.lab.duel.you.wait.wall > 0), await p.evaluate(() => `wait ${window.lab.duel.you.wait.wall.toFixed(1)}`));
  void walls0;

  // as made, none of them answer
  await p.evaluate(() => { window.lab.duel.loadout = ['spear', 'chains', 'cleave', 'con', 'ward']; window.fresh(); });
  await p.keyboard.down('Digit1'); await sleep(500); await p.keyboard.up('Digit1');
  check('without them in the loadout, 1 pours no frost', await p.evaluate(() => window.lab.duel.you.frost < 0 && window.lab.duel.you.wait.frost <= 0));
  check('no errors', problems.length === 0, problems.slice(0, 3).join(' | '));
} finally { await browser.close(); }
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
