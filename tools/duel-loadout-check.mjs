// Loadouts in the duel (duel-loadout.js, duel-more.js): the profile's Spells tab chooses which spells go on Q, E, 1, 2
// and the right button, it is kept on the device, the bar shows them, the keys cast them; and each of the new spells
// (the Gaze, the Great Shield, Earth's dragons, the Singularity, Blue) is cast at the rival and takes from him, and is
// cast by him. The Great Shield on the right button puts the Ward where it was. Against
// `pch dev <game> dist --port N`. Headless and muted; writes shots/loadout/*.png.
//   node tools/duel-loadout-check.mjs [http://localhost:5898/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/loadout');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5898/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&nopad&nosound`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  await p.evaluate(() => localStorage.removeItem('small-magic.loadout'));

  // with no choice made: the kit as it was made, the Ward on the right button
  const MADE = 'spear,chains,cleave,con,ward';
  check('with nothing chosen, the made kit', await p.evaluate(() => window.lab.duel.loadout.join()) === MADE, await p.evaluate(() => window.lab.duel.loadout.join()));
  check('the title has no Spells of its own', await p.evaluate(() => !document.querySelector('#lobby button[data-do="spells"]')));
  // the profile (your picture, top right), and its Spells tab
  const openSpells = async () => { await p.click('#me'); await sleep(500); await p.click('#standings .tabs button[data-id="spells"]'); await sleep(300); };
  await openSpells();
  check('the profile has a Spells tab, signed out too', await p.evaluate(() => Boolean(document.querySelector('#standings .loadout .lo-slot'))));
  await p.screenshot({ path: resolve(out, 'book-made.png') });
  const L = '#standings .loadout';
  // (a spell dragged from the list onto a key, as a hand does: picked up, carried, let go over the key)
  const dragTo = async (k, i) => {
    const a = await p.locator(`${L} .lo-sp[data-k="${k}"] .lo-med`).boundingBox(), b = await p.locator(`${L} .lo-slot[data-slot="${i}"] .lo-med`).boundingBox();
    const [x, y, tx, ty] = [a.x + a.width / 2, a.y + a.height / 2, b.x + b.width / 2, b.y + b.height / 2];
    await p.mouse.move(x, y); await p.mouse.down();
    for (let j = 1; j <= 12; j++) { await p.mouse.move(x + (tx - x) * j / 12, y + (ty - y) * j / 12); await sleep(12); }
    await sleep(60); await p.mouse.up(); await sleep(120);
  };
  // E, then the Gaze; 1, then the Great Shield; 2, then Earth
  await dragTo('gaze', 1);
  await dragTo('shield', 2);
  await dragTo('earth', 3);
  await p.hover(`${L} .lo-sp[data-k="blue"]`);
  await sleep(200);
  await p.screenshot({ path: resolve(out, 'book-chosen.png') });
  const chosen = await p.evaluate(() => window.lab.duel.loadout.join());
  check('picked: the Gaze on E, the Shield on 1, Earth on 2', chosen === 'spear,gaze,shield,earth,ward', chosen);
  check('and kept on this device', await p.evaluate(() => localStorage.getItem('small-magic.loadout')) === JSON.stringify(['spear', 'gaze', 'shield', 'earth', 'ward']));
  // a spell already on a key changes places with the one it is put over
  await dragTo('gaze', 0);
  check('a spell put on another key changes places', await p.evaluate(() => window.lab.duel.loadout.join()) === 'gaze,spear,shield,earth,ward', await p.evaluate(() => window.lab.duel.loadout.join()));
  await dragTo('spear', 0);
  // the Great Shield onto the right button: the Ward goes where the Shield was
  await dragTo('shield', 4);
  check('the Shield on the right button puts the Ward on 1', await p.evaluate(() => window.lab.duel.loadout.join()) === 'spear,gaze,ward,earth,shield', await p.evaluate(() => window.lab.duel.loadout.join()));
  await p.screenshot({ path: resolve(out, 'book-swapped.png') });
  await dragTo('ward', 4);
  check('and back', await p.evaluate(() => window.lab.duel.loadout.join()) === 'spear,gaze,shield,earth,ward');
  await p.click('#standings .back-btn'); await sleep(400);
  check('back leaves the profile', await p.evaluate(() => !window.lab.standings.shown));

  // kept: a page loaded again has it
  await p.reload();
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  check('a page loaded again has the same', await p.evaluate(() => window.lab.duel.loadout.join()) === 'spear,gaze,shield,earth,ward');

  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  await sleep(300);
  const sockets = await p.evaluate(() => [...document.querySelectorAll('#duel .set.over .sp')].map((e) => e.textContent.trim()).join(' '));
  check('the bar shows them on their keys', /Q/.test(sockets) && /E/.test(sockets) && /1/.test(sockets) && /2/.test(sockets), sockets);
  await p.screenshot({ path: resolve(out, 'bar.png') });
  await p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    window.faceGround = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - f.y, d * 0.75); };
    D.mind.asleep = true; D.mind.calm = false;
    window.fresh = () => { D.you.hp = D.foe.hp = 100; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; };
    window.put = (dist) => { const y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, l = Math.hypot(dx, dz); f.x = y.x + dx / l * dist; f.z = y.z + dz / l * dist; };
  });
  const hp = () => p.evaluate(() => window.lab.duel.foe.hp);
  const ready = async () => { await p.evaluate(() => { window.fresh(); window.face(); }); await sleep(200); await p.evaluate(() => window.face()); await sleep(200); };

  // the Gaze, held on E: eyes open over him; he is struck as they open and at each beat, and slowed
  await p.evaluate(() => window.put(16));
  await ready();
  let before = await hp();
  await p.keyboard.down('KeyE');
  await sleep(1600);
  check('E held is the Gaze', await p.evaluate(() => window.lab.duel.you.casting === 'gaze' && window.lab.duel.kit.you.gaze.phase === 'open'));
  check('and it slows him under it', await p.evaluate(() => window.lab.duel.kit.slowOf(window.lab.duel.foe) < 1), String(await p.evaluate(() => window.lab.duel.kit.slowOf(window.lab.duel.foe))));
  await p.screenshot({ path: resolve(out, 'gaze.png') });
  await sleep(1200);
  await p.keyboard.up('KeyE');
  await sleep(900);
  let after = await hp();
  check('the Gaze takes from him', after < before, `${before} -> ${after}`);
  check('then a wait', await p.evaluate(() => window.lab.duel.you.wait.gaze > 5 && !window.lab.duel.you.casting));

  // the Great Shield, held on 1: up before you, the rival's Vermilion on it takes nothing from you; let go, it is thrown back at him
  await p.evaluate(() => window.put(14));
  await ready();
  await p.keyboard.down('Digit1');
  await sleep(700);
  check('1 held raises the Great Shield', await p.evaluate(() => window.lab.duel.you.casting === 'shield' && window.lab.duel.you.sh.up && window.lab.duel.kit.you.shield.n > 0), String(await p.evaluate(() => window.lab.duel.kit.you.shield.n)));
  const mine = await p.evaluate(() => window.lab.duel.you.hp);
  // (blows on you from him, from before you: as his spells' would be)
  await p.evaluate(() => { const D = window.lab.duel; D.kit.more.guard(D.you, 10, D.foe) > 0 || null; });
  const left = await p.evaluate(() => { const D = window.lab.duel; return [D.you.sh.n, D.you.sh.took]; });
  check('a blow from before you is taken by its caps', left[1] >= 10 && left[0] < 7, JSON.stringify(left));
  await p.screenshot({ path: resolve(out, 'shield.png') });
  before = await hp();
  await p.keyboard.up('Digit1');
  await sleep(500);
  after = await hp();
  check('let go, what it took is thrown back at him', after < before, `${before} -> ${after}`);
  check('your own life untouched', await p.evaluate(() => window.lab.duel.you.hp) === mine);
  check('then a wait', await p.evaluate(() => window.lab.duel.you.wait.shield > 5));
  // (a blow from behind you is not stopped)
  await p.evaluate(() => { window.fresh(); });
  await p.keyboard.down('Digit1'); await sleep(500);
  const behind = await p.evaluate(() => { const D = window.lab.duel, b = { chest: D.you.chest.clone().addScaledVector(D.you.aim, -6) }; return D.kit.more.guard(D.you, 10, b); });
  await p.keyboard.up('Digit1');
  check('a blow from behind gets past it', behind === 10, String(behind));

  // Earth, held on 2 looking over the ground toward him: circles written; let go, dragons go after him
  await p.evaluate(() => window.put(18));
  await p.evaluate(() => { window.fresh(); window.faceGround(); }); await sleep(300);
  before = await hp();
  await p.keyboard.down('Digit2');
  for (let i = 0; i < 12; i++) { await p.evaluate((i) => { window.lab.walker.yaw += (i < 6 ? 0.05 : -0.05); }, i); await sleep(80); }
  const circles = await p.evaluate(() => Math.round(window.lab.duel.kit.you.earth.charge * 8));
  check('2 held writes circles on the ground', circles >= 2, String(circles));
  await p.screenshot({ path: resolve(out, 'earth-write.png') });
  await p.keyboard.up('Digit2');
  let shotRise = false;
  for (let i = 0; i < 40; i++) {
    const n = await p.evaluate(() => window.lab.duel.kit.you.earth.pillars.length);
    if (n > 0 && !shotRise && i > 4) { shotRise = true; await p.screenshot({ path: resolve(out, 'earth-dragons.png') }); }
    await sleep(60);
  }
  await sleep(1500);
  after = await hp();
  check('dragons rise', shotRise);
  check('and bite him', after < before, `${before} -> ${after} ${await p.evaluate(() => window.lab.duel.game.heard.filter((h) => /dragon|earth/.test(h)).join(', '))}`);

  // the rival with them: given the same loadout, he casts each
  await p.evaluate(() => { const D = window.lab.duel; D.foeLoadout = ['gaze', 'shield', 'earth', 'spear']; D.mind.asleep = false; D.game.heard.length = 0; window.fresh(); window.put(16); });
  const seen = new Set(), shotFoe = new Set();
  for (let i = 0; i < 200 && seen.size < 3; i++) {
    await p.evaluate(() => { const D = window.lab.duel; D.you.hp = D.foe.hp = 150; });
    const [heard, cast, up] = await p.evaluate(() => { const D = window.lab.duel; return [D.game.heard.join('|'), D.foe.casting, Boolean(D.foe.sh?.up)]; });
    if (/foe gaze/.test(heard) || cast === 'gaze') seen.add('gaze'); if (/foe shield up/.test(heard) || up) seen.add('shield'); if (/foe earth loosed/.test(heard) || cast === 'earth') seen.add('earth');
    if (cast && !shotFoe.has(cast) && ['gaze', 'shield', 'earth'].includes(cast)) { shotFoe.add(cast); await p.evaluate(() => window.face()); await p.screenshot({ path: resolve(out, `rival-${cast}.png`) }); }
    // (something coming for him, now and then, that he may raise his shield against)
    if (i % 10 === 5) await p.evaluate(() => window.lab.duel.press('ver', true)); else await p.evaluate(() => window.lab.duel.press('ver', false));
    await sleep(150);
  }
  check('the rival casts the Gaze, the Shield and Earth', seen.size === 3, [...seen].join(' '));
  await p.evaluate(() => { window.lab.duel.foeLoadout = ['spear', 'chains', 'cleave', 'con', 'ward']; window.lab.duel.mind.asleep = true; });

  // the right button: the Great Shield there, held; the Ward, back on it
  const right = (down) => p.evaluate((down) => { const dom = window.lab.renderer.domElement; (down ? dom : window).dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button: 2, bubbles: true })); }, down);
  await p.evaluate(() => { window.lab.duel.loadout = ['spear', 'chains', 'cleave', 'con', 'shield']; window.fresh(); });
  await right(true); await sleep(500);
  check('the Shield on the right button: held, it is up', await p.evaluate(() => window.lab.duel.you.casting === 'shield' && window.lab.duel.you.sh.up && window.lab.duel.you.ward < 0));
  await right(false); await sleep(300);
  await p.evaluate(() => { window.lab.duel.loadout = ['spear', 'chains', 'cleave', 'ward', 'con']; window.fresh(); });
  await right(true); await sleep(200);
  check('with no Ward on the right button, it raises none', await p.evaluate(() => window.lab.duel.you.ward < 0));
  await right(false);
  await p.keyboard.down('Digit2'); await sleep(150);
  check('the Ward on 2 instead: held, it is up', await p.evaluate(() => window.lab.duel.you.ward >= 0));
  await p.keyboard.up('Digit2'); await sleep(200);

  // the Singularity, held on Q: a hole over him that pulls him toward the ground under it; let go, it bursts, and takes
  // more the nearer he is
  await p.evaluate(() => { window.lab.duel.loadout = ['singularity', 'chains', 'cleave', 'con', 'ward']; });
  await p.evaluate(() => window.put(14));
  await ready();
  const at0 = await p.evaluate(() => { const f = window.lab.duel.foe.feet; return [f.x, f.z]; });
  before = await hp();
  await p.keyboard.down('KeyQ');
  await sleep(300);
  check('Q held opens a Singularity', await p.evaluate(() => window.lab.duel.you.casting === 'singularity' && window.lab.duel.kit.you.singularity.phase === 'open'));
  // (he is put 8 m off the ground under it, beside it, and left standing: the hole alone moves him)
  // (on whichever side has no stone between it and the hole: a stone would stop the pull and the burst, as it should)
  const g = await p.evaluate(() => {
    const L = window.lab, D = L.duel, T = L.THREE, g = D.kit.you.singularity.ground, f = D.foe.feet, y = D.you.feet, dx = g.x - y.x, dz = g.z - y.z, l = Math.hypot(dx, dz) || 1;
    for (const side of [1, -1, 0.5, -0.5]) {
      const x = g.x - dz / l * 8 * side / Math.abs(side) * 1, z = g.z + dx / l * 8 * side / Math.abs(side) * 1, px = Math.abs(side) < 1 ? g.x - dx / l * 8 : x, pz = Math.abs(side) < 1 ? g.z - dz / l * 8 : z;
      const o = new T.Vector3(g.x, L.world.ground(g.x, g.z) + 1.2, g.z), to = new T.Vector3(px, L.world.ground(px, pz) + 1.2, pz), d = to.clone().sub(o), n = d.length();
      if (L.world.stoneRay?.(o, d.normalize(), n + 1) == null) { f.x = px; f.z = pz; break; }
    }
    return [g.x, g.z];
  });
  const at0b = await p.evaluate(() => { const f = window.lab.duel.foe.feet; return [f.x, f.z]; }); at0[0] = at0b[0]; at0[1] = at0b[1];
  await sleep(1500);
  const at1 = await p.evaluate(() => { const f = window.lab.duel.foe.feet; return [f.x, f.z]; });
  const nearer = Math.hypot(at1[0] - g[0], at1[1] - g[1]) < Math.hypot(at0[0] - g[0], at0[1] - g[1]) - 0.3;
  check('it pulls him toward it', nearer, `from ${Math.hypot(at0[0] - g[0], at0[1] - g[1]).toFixed(2)} to ${Math.hypot(at1[0] - g[0], at1[1] - g[1]).toFixed(2)} m`);
  await p.screenshot({ path: resolve(out, 'singularity.png') });
  await p.keyboard.up('KeyQ');
  for (let i = 0; i < 20; i++) { if (await p.evaluate(() => window.lab.duel.kit.you.singularity.phase === 'burst')) break; await sleep(60); }
  await p.screenshot({ path: resolve(out, 'singularity-burst.png') });
  await sleep(400);
  after = await hp();
  check('let go, it bursts and takes from him', after < before, `${before} -> ${after} ${await p.evaluate(() => { const D = window.lab.duel, g = D.kit.you.singularity.ground; return `at ${Math.hypot(D.foe.feet.x - g.x, D.foe.feet.z - g.z).toFixed(1)} m; ` + D.game.heard.filter((h) => /singularity/.test(h)).join(', '); })}`);
  check('then a long wait', await p.evaluate(() => window.lab.duel.you.wait.singularity > 12));

  // Blue, the ultimate, held on Q: the star led into him grinds him; let go, it bursts; then a long wait
  await p.evaluate(() => { window.lab.duel.loadout = ['blue', 'chains', 'cleave', 'con', 'ward']; });
  await p.evaluate(() => window.put(16));
  await ready();
  before = await hp();
  await p.keyboard.down('KeyQ');
  await sleep(300);
  check('Q held sends Blue out', await p.evaluate(() => window.lab.duel.you.casting === 'blue'));
  for (let i = 0; i < 24; i++) { await p.evaluate(() => window.face()); await sleep(100); }
  await p.screenshot({ path: resolve(out, 'blue.png') });
  const mid = await hp();
  await p.keyboard.up('KeyQ');
  for (let i = 0; i < 30; i++) { if (await p.evaluate(() => /you blue bursts/.test(window.lab.duel.game.heard.join('|')))) break; await sleep(60); }
  await sleep(150);
  await p.screenshot({ path: resolve(out, 'blue-burst.png') });
  await sleep(500);
  after = await hp();
  check('Blue led into him takes from him', after < before, `${before} -> ${mid} -> ${after}`);
  check('an ultimate: a long wait', await p.evaluate(() => window.lab.duel.you.wait.blue > 40), String(await p.evaluate(() => window.lab.duel.you.wait.blue)));

  // the rival with them
  await p.evaluate(() => { const D = window.lab.duel; D.foeLoadout = ['singularity', 'blue', 'cleave', 'con', 'ward']; D.mind.asleep = false; D.game.heard.length = 0; window.fresh(); window.put(18); });
  const seen2 = new Set();
  for (let i = 0; i < 260 && seen2.size < 2; i++) {
    await p.evaluate(() => { const D = window.lab.duel; D.you.hp = D.foe.hp = 150; });
    const [heard, cast] = await p.evaluate(() => { const D = window.lab.duel; return [D.game.heard.join('|'), D.foe.casting]; });
    if (i % 25 === 0 && !cast) await p.evaluate(() => window.put(18));
    if (/foe singularity/.test(heard) || cast === 'singularity') seen2.add('singularity'); if (/foe blue/.test(heard) || cast === 'blue') seen2.add('blue');
    if (cast && ['singularity', 'blue'].includes(cast) && !shotFoe.has(cast)) { shotFoe.add(cast); await p.evaluate(() => window.face()); await p.screenshot({ path: resolve(out, `rival-${cast}.png`) }); }
    await sleep(150);
  }
  check('the rival casts the Singularity and Blue', seen2.size === 2, [...seen2].join(' '));
  await p.evaluate(() => { window.lab.duel.foeLoadout = ['spear', 'chains', 'cleave', 'con', 'ward']; window.lab.duel.mind.asleep = true; });

  // and as made again: the keys are the kit's
  await p.evaluate(() => { window.lab.duel.loadout = ['spear', 'chains', 'cleave', 'con', 'ward']; window.lab.duel.mind.asleep = true; });
  await p.keyboard.press('Digit1');
  check('as made, 1 takes up the Cleave again', await p.evaluate(() => window.lab.duel.hand === 'cleave'));
  await p.keyboard.press('Digit1');
  check('no errors', problems.length === 0, problems.slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
