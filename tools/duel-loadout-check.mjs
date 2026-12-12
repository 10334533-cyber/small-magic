// Loadouts in the duel (duel-loadout.js, duel-more.js): the spell book's page chooses which spells go on Q, E, 1 and 2,
// it is kept on the device, the bar shows them, the keys cast them; and each of the new spells (the Gaze, the Great
// Shield, Earth's dragons) is cast at the rival and takes from him, and is cast by him. Against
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
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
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

  // with no choice made: the kit as it was made
  check('with nothing chosen, the made kit', await p.evaluate(() => window.lab.duel.loadout.join() === 'spear,chains,cleave,con'), await p.evaluate(() => window.lab.duel.loadout.join()));
  // the title's Spells opens the book's page
  await p.click('#lobby button[data-do="spells"]');
  await sleep(400);
  check('Spells on the title opens the spell book', await p.evaluate(() => window.lab.loadoutPick.shown && !document.getElementById('loadout').hidden));
  await p.screenshot({ path: resolve(out, 'book-made.png') });
  // E, then the Gaze; 1, then the Great Shield; 2, then Earth
  await p.click('#loadout .slot[data-slot="1"]'); await p.click('#loadout .sp[data-k="gaze"]');
  await p.click('#loadout .slot[data-slot="2"]'); await p.click('#loadout .sp[data-k="shield"]');
  await p.click('#loadout .slot[data-slot="3"]'); await p.click('#loadout .sp[data-k="earth"]');
  await p.hover('#loadout .sp[data-k="earth"]');
  await sleep(200);
  await p.screenshot({ path: resolve(out, 'book-chosen.png') });
  const chosen = await p.evaluate(() => window.lab.duel.loadout.join());
  check('picked: the Gaze on E, the Shield on 1, Earth on 2', chosen === 'spear,gaze,shield,earth', chosen);
  check('and kept on this device', await p.evaluate(() => localStorage.getItem('small-magic.loadout')) === JSON.stringify(['spear', 'gaze', 'shield', 'earth']));
  // a spell already on a key changes places with the one it is put over
  await p.click('#loadout .slot[data-slot="0"]'); await p.click('#loadout .sp[data-k="gaze"]');
  check('a spell put on another key changes places', await p.evaluate(() => window.lab.duel.loadout.join()) === 'gaze,spear,shield,earth', await p.evaluate(() => window.lab.duel.loadout.join()));
  await p.click('#loadout .slot[data-slot="0"]'); await p.click('#loadout .sp[data-k="spear"]');
  await p.click('#loadout button[data-done]');
  check('Done puts it away', await p.evaluate(() => !window.lab.loadoutPick.shown));

  // kept: a page loaded again has it
  await p.reload();
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 });
  check('a page loaded again has the same', await p.evaluate(() => window.lab.duel.loadout.join()) === 'spear,gaze,shield,earth');

  await p.click('#lobby button[data-do="practise"]');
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
  await p.evaluate(() => { window.lab.duel.foeLoadout = ['spear', 'chains', 'cleave', 'con']; });

  // and as made again: the keys are the kit's
  await p.evaluate(() => { window.lab.duel.loadout = ['spear', 'chains', 'cleave', 'con']; window.lab.duel.mind.asleep = true; });
  await p.keyboard.press('Digit1');
  check('as made, 1 takes up the Cleave again', await p.evaluate(() => window.lab.duel.hand === 'cleave'));
  await p.keyboard.press('Digit1');
  check('no errors', problems.length === 0, problems.slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
