// The four from the meadow in the duel (duel-kit.js): in Practise, each of the Cleave, the Constellation, Zeus's Spear
// and the Chains are cast at the rival as he stands, and each must take from him; then he is woken and fights, and must
// cast them too. Against `pch dev <game> dist --port N`. Headless and muted; writes shots/kit/*.png.
//   node tools/duel-kit-check.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..'), out = resolve(here, 'shots/kit');
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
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
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 30000 });
  await p.evaluate(() => {
    const L = window.lab, D = L.duel;
    L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    window.face = () => { const c = L.camera.position, f = D.foe.feet, dx = f.x - c.x, dz = f.z - c.z, d = Math.hypot(dx, dz); L.walker.yaw = Math.atan2(dx, dz); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
    // (the rival stands where he is, and nobody falls: each spell is tried on him in turn)
    D.mind.asleep = true; D.mind.calm = false;
    window.fresh = () => { D.you.hp = D.foe.hp = 100; for (const k of Object.keys(D.you.wait)) D.you.wait[k] = 0; };
  });
  const hp = () => p.evaluate(() => window.lab.duel.foe.hp);
  const ready = async () => { await p.evaluate(() => { window.fresh(); window.face(); }); await sleep(200); await p.evaluate(() => window.face()); await sleep(200); };

  // the Cleave: taken up with 1, then the left button held, the brush drawn across him, let go
  await ready();
  let before = await hp();
  await p.keyboard.press('Digit1');
  {
    // (a flat cut passing over his head by `over` metres, the arc's ends 0.3 rad either side of him)
    const near = (over) => p.evaluate((over) => { const D = window.lab.duel, f = D.foe.feet, eye = D.you.chest.clone(); eye.y = f.y + 1.6 + over;
      const to = f.clone().sub(eye).setY(0).normalize(), rot = (a) => to.clone().applyAxisAngle(to.clone().set(0, 1, 0), a);
      return D.kit.crosses({ eye, e1: rot(-0.3), e2: rot(0.3), n: to.clone().set(0, 1, 0), reach: 40 }, f); }, over);
    const [a, b, c] = [await near(0.1), await near(0.75), await near(1.4)];
    check('the Cleave takes in a body it only grazes, not one well clear', a && b && !c, `${a} ${b} ${c}`);
  }
  check('1 takes up the Cleave', await p.evaluate(() => window.lab.duel.hand === 'cleave'));
  await p.keyboard.press('Digit1');
  check('1 again puts it away', await p.evaluate(() => window.lab.duel.hand === null));
  await p.keyboard.press('Digit2');
  check('2 takes up the Constellation', await p.evaluate(() => window.lab.duel.hand === 'con'));
  await p.keyboard.press('Digit1');
  check('and 1 then the Cleave in its place', await p.evaluate(() => window.lab.duel.hand === 'cleave'));
  await p.evaluate(() => { window.lab.duel.kit.you.cleave.steer(-0.12, 0); window.lab.duel.press('cleave', true); });
  await sleep(100);
  check('the left button draws it, and is not lightning', await p.evaluate(() => window.lab.duel.you.hold < 0 && window.lab.duel.you.casting === 'cleave'));
  for (let i = 0; i < 12; i++) { await p.evaluate(() => window.lab.duel.kit.you.cleave.steer(0.025, 0)); await sleep(50); }
  check('the Cleave is drawn', await p.evaluate(() => window.lab.duel.kit.you.cleave.phase === 'draw' && window.lab.duel.you.casting === 'cleave'));
  await p.screenshot({ path: resolve(out, 'cleave-draw.png') });
  await p.evaluate(() => window.lab.duel.press('cleave', false));
  await sleep(120); await p.screenshot({ path: resolve(out, 'cleave-cut.png') });
  await sleep(1200);
  let after = await hp();
  check('the Cleave takes from him', after < before, `${before} -> ${after}`);
  check('the view is its own again', await p.evaluate(() => !window.lab.duel.kit.you.cleave.locked && !window.lab.duel.you.casting));
  check('and the hand is back to lightning', await p.evaluate(() => window.lab.duel.hand === null));

  // the Constellation: held, circles written as the look moves, let go
  await ready(); before = await hp();
  await p.evaluate(() => window.lab.duel.press('con', true));
  for (let i = 0; i < 24; i++) { await p.evaluate((i) => window.lab.duel.kit.you.con.steer(Math.cos(i * 0.5) * 0.09, Math.sin(i * 0.5) * 0.07), i); await sleep(50); }
  const written = await p.evaluate(() => window.lab.duel.kit.you.con.written);
  check('the Constellation writes circles', written > 4, `${written}`);
  await p.screenshot({ path: resolve(out, 'con-draw.png') });
  await p.evaluate(() => window.lab.duel.press('con', false));
  await sleep(350); await p.screenshot({ path: resolve(out, 'con-fire.png') });
  await sleep(2500);
  after = await hp();
  check('its shots take from him', after < before, `${before} -> ${after}`);

  // the Cleave again, by clicks: a click begins it, the line goes on with the button up, a click cuts
  await ready(); before = await hp();
  await p.evaluate(() => { window.lab.duel.kit.you.cleave.steer(-0.12, 0); window.lab.duel.press('cleave', true); });
  await sleep(80); await p.evaluate(() => window.lab.duel.press('cleave', false));
  for (let i = 0; i < 12; i++) { await p.evaluate(() => window.lab.duel.kit.you.cleave.steer(0.025, 0)); await sleep(50); }
  check('a click begins the Cleave, and it is drawn with the button up', await p.evaluate(() => window.lab.duel.kit.you.cleave.phase === 'draw'));
  await p.evaluate(() => window.lab.duel.press('cleave', true)); await sleep(80); await p.evaluate(() => window.lab.duel.press('cleave', false));
  await sleep(1400);
  after = await hp();
  check('and a click cuts', after < before, `${before} -> ${after}`);
  check('and that click looses nothing', await p.evaluate(() => window.lab.duel.kit.you.ver.left === window.lab.duel.kit.you.ver.clip));

  // Zeus's Spear: Q held, thrown at him, the sky answers
  await ready(); before = await hp();
  await p.keyboard.down('KeyQ');
  await sleep(1300); await p.screenshot({ path: resolve(out, 'spear-charge.png') });
  check('Q held is the Spear', await p.evaluate(() => window.lab.duel.you.casting === 'spear' && window.lab.duel.you.hold < 0));
  const up = await p.evaluate(() => { const L = window.lab; return L.walker.feet.y - L.world.ground(L.walker.feet.x, L.walker.feet.z); });
  check('and it carries you up', up > 6, `${up.toFixed(1)} m`);
  // (from up there the look is aimed down at him again, as a hand would)
  await p.evaluate(() => window.face()); await sleep(100); await p.evaluate(() => window.face()); await sleep(100);
  await p.keyboard.up('KeyQ');
  let plantShot = false;
  for (let i = 0; i < 70; i++) {
    const ph = await p.evaluate(() => window.lab.duel.kit.you.smite.phase);
    if (ph === 'planted' && !plantShot) { plantShot = true; await p.screenshot({ path: resolve(out, 'spear-planted.png') }); }
    if (ph === 'after') { await sleep(80); await p.screenshot({ path: resolve(out, 'spear-strike.png') }); break; }
    await sleep(100);
  }
  await sleep(600);
  after = await hp();
  check('the Spear planted and the sky struck', plantShot);
  check("the Spear's sky takes from him", after < before, `${before} -> ${after}`);

  // stuck in him, it goes where he goes: he walks 6 m off while it stands, and the sky still finds him
  await ready(); before = await hp();
  await p.keyboard.down('KeyQ'); await sleep(1300);
  await p.evaluate(() => window.face()); await sleep(100); await p.evaluate(() => window.face()); await sleep(100);
  await p.keyboard.up('KeyQ');
  for (let i = 0; i < 40 && (await p.evaluate(() => window.lab.duel.kit.you.smite.phase)) !== 'planted'; i++) await sleep(50);
  const stuck = await p.evaluate(() => window.lab.duel.game.heard.some((h) => h === 'you spear in foe'));
  await p.evaluate(() => { window.lab.duel.foe.feet.x += 6; });
  const planted = await hp();
  for (let i = 0; i < 50 && (await p.evaluate(() => window.lab.duel.kit.you.smite.phase)) !== 'after'; i++) await sleep(100);
  await sleep(600); after = await hp();
  check('a Spear planted at his feet is stuck in him', stuck);
  check('and the sky finds him 6 m away', after < planted - 15, `${before} -> ${planted} -> ${after}`);

  // a long Constellation takes no more than its most (he is put back where he stood: 6 m off he can be behind a stone)
  await p.evaluate(() => { window.lab.duel.foe.feet.x -= 6; });
  await ready(); before = await hp();
  await p.evaluate(() => window.lab.duel.press('con', true));
  for (let i = 0; i < 70; i++) { await p.evaluate((i) => window.lab.duel.kit.you.con.steer(Math.cos(i * 0.4) * 0.09, Math.sin(i * 0.4) * 0.07), i); await sleep(45); }
  const many = await p.evaluate(() => window.lab.duel.kit.you.con.written);
  await p.evaluate(() => window.lab.duel.press('con', false));
  await sleep(3000); after = await hp();
  check('a long Constellation takes no more than 18', before - after <= 18.01 && before - after > 0, `${many} circles, ${before} -> ${after}`);

  // the Chains: E pressed with him in the look, 18 m off; he is taken, hauled up, held, bitten, and let go
  await p.evaluate(() => { const D = window.lab.duel, y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, l = Math.hypot(dx, dz); f.x = y.x + dx / l * 18; f.z = y.z + dz / l * 18; });
  await ready();
  const would = await p.evaluate(() => window.lab.duel.kit.chainsWould());
  await p.evaluate(() => { window.lab.walker.yaw += 0.4; }); await sleep(100);
  const wouldOff = await p.evaluate(() => window.lab.duel.kit.chainsWould());
  await p.evaluate(() => { const D = window.lab.duel, y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, l = Math.hypot(dx, dz); f.x = y.x + dx / l * 30; f.z = y.z + dz / l * 30; });
  await ready(); const wouldFar = await p.evaluate(() => window.lab.duel.kit.chainsWould());
  await p.evaluate(() => { const D = window.lab.duel, y = D.you.feet, f = D.foe.feet, dx = f.x - y.x, dz = f.z - y.z, l = Math.hypot(dx, dz); f.x = y.x + dx / l * 18; f.z = y.z + dz / l * 18; });
  check('the crosshair says the Chains would take him: on him in reach, and not looking away or too far', would && !wouldOff && !wouldFar, `${would} ${wouldOff} ${wouldFar}`);
  await ready(); await p.screenshot({ path: resolve(out, 'chains-would.png'), clip: { x: 540, y: 260, width: 200, height: 200 } });
  before = await hp();
  await p.evaluate(() => { window.lab.duel.press('chains', true); }); await sleep(60); await p.evaluate(() => window.lab.duel.press('chains', false));
  await sleep(650); await p.screenshot({ path: resolve(out, 'chains-held.png') });
  const held = await p.evaluate(() => { const D = window.lab.duel, f = D.foe; const g = window.lab.world.ground(f.feet.x, f.feet.z); f.dashes = 3; f.wants.dash = true; f.wants.way = [1, 0]; return { bound: Boolean(f.bound), up: f.feet.y - g, held: D.kit.you.chains.held, wait: D.you.wait.chains }; });
  await sleep(80);
  const dashedHeld = await p.evaluate(() => window.lab.duel.foe.dash > 0);
  check('the Chains take him', held.bound && held.held >= 4, JSON.stringify(held));
  check('and haul him up off the ground', held.up > 0.6, `${held.up.toFixed(2)} m`);
  check('and he cannot dash while held', !dashedHeld);
  await sleep(2600);
  after = await hp();
  const gone = await p.evaluate(() => ({ bound: Boolean(window.lab.duel.foe.bound), busy: window.lab.duel.kit.you.chains.busy }));
  check('they bite a little', before - after > 0 && before - after <= 8, `${before} -> ${after}`);
  check('and give, and let him go', !gone.bound, JSON.stringify(gone));
  check('then a long wait', held.wait > 10, held.wait.toFixed(1));
  // (cast at no one: nothing taken, a short wait)
  await ready();
  await p.evaluate(() => { const L = window.lab; L.walker.yaw += Math.PI; });
  await sleep(150); await p.evaluate(() => window.lab.duel.press('chains', true)); await sleep(60); await p.evaluate(() => window.lab.duel.press('chains', false)); await sleep(200);
  const miss = await p.evaluate(() => ({ bound: Boolean(window.lab.duel.foe.bound), wait: window.lab.duel.you.wait.chains }));
  check('looking away they take no one, and wait only a little', !miss.bound && miss.wait > 0 && miss.wait < 2, JSON.stringify(miss));
  await sleep(1600);
  // (held and not struggling, he is there for Zeus's Spear thrown straight into him)
  await ready(); before = await hp();
  await p.evaluate(() => { const D = window.lab.duel; D.mind.drill = false; D.foe.feet.y += 0; window.lab.duel.game.heard.length = 0; });
  await p.evaluate(() => window.lab.duel.press('chains', true)); await sleep(60); await p.evaluate(() => window.lab.duel.press('chains', false));
  await sleep(250);
  await p.keyboard.down('KeyQ'); await sleep(700);
  await p.evaluate(() => window.face()); await sleep(60); await p.evaluate(() => window.face());
  await p.keyboard.up('KeyQ');
  let into = false, stillHeld = false;
  for (let i = 0; i < 40 && !into; i++) { await sleep(50); const s = await p.evaluate(() => ({ into: window.lab.duel.game.heard.includes('you spear in foe'), held: Boolean(window.lab.duel.foe.bound) })); into = s.into; stillHeld = s.held; }
  const why = await p.evaluate(() => ({ heard: window.lab.duel.game.heard.slice(-12), phase: window.lab.duel.kit.you.smite.phase, d: window.lab.duel.you.feet.distanceTo(window.lab.duel.foe.feet).toFixed(1) }));
  check("held, Zeus's Spear thrown at once goes into him", into && stillHeld, `into ${into}, still held ${stillHeld} ${JSON.stringify(why)}`);
  for (let i = 0; i < 50 && (await p.evaluate(() => window.lab.duel.kit.you.smite.phase)) !== 'after'; i++) await sleep(100);
  await sleep(2500);

  // Vermilion: the left button held at him, its lights one after another, and no lightning
  await ready(); before = await hp();
  await p.evaluate(() => window.lab.duel.press('ver', true));
  await sleep(100);
  check('the left button is Vermilion, not lightning', await p.evaluate(() => window.lab.duel.you.hold < 0 && window.lab.duel.kit.you.ver.left < window.lab.duel.kit.you.ver.clip));
  await sleep(600); await p.screenshot({ path: resolve(out, 'ver-shots.png') });
  await sleep(700);
  await p.evaluate(() => window.lab.duel.press('ver', false));
  await sleep(800);
  after = await hp();
  const spent = await p.evaluate(() => window.lab.duel.kit.you.ver.left);
  check('Vermilion looses its eleven', spent === 0, `left ${spent}`);
  check('Vermilion takes from him', after < before, `${before} -> ${after}`);

  // three dashes, one after another, and then none
  await ready();
  const dashed = [];
  // (each the moment a dash is over: the first comes back 1.2 s after it was spent)
  for (let i = 0; i < 3; i++) { await p.evaluate(() => window.lab.duel.press('dash')); await sleep(40); dashed.push(await p.evaluate(() => window.lab.duel.you.dashes)); if (i < 2) await sleep(500); }
  await p.evaluate(() => window.lab.duel.press('dash')); await sleep(40);
  check('three dashes, then none', dashed.join() === '2,1,0', dashed.join());
  check('and asking for a fourth shakes the bar', await p.evaluate(() => window.lab.duel.you.noDash > 0 || document.querySelector('#duel .dashes.no') !== null));
  await sleep(1600);
  check('one comes back', await p.evaluate(() => window.lab.duel.you.dashes >= 1));

  // he wakes, and casts them too
  await p.evaluate(() => { const D = window.lab.duel; D.mind.asleep = false; D.mind.calm = false; window.seen = new Set(); window.took = {}; window.leapt = 0; const f = () => { if (D.foe.kit.smite.lifts) window.leapt = Math.max(window.leapt, D.foe.lift); requestAnimationFrame(f); }; f(); });
  const t0 = Date.now(), shots = new Set();
  while (Date.now() - t0 < 60000) {
    const s = await p.evaluate(() => {
      const D = window.lab.duel; window.fresh(); D.foe.hp = 100;
      if (D.foe.casting) window.seen.add(D.foe.casting);
      if (D.you.bound) window.seen.add('chains');
      if (window.leapt > 6) window.seen.add('leap');
      if (D.foe.kit.ver.count) window.seen.add('ver');
      if (D.foe.hold >= 0 || D.foe.gather >= 0 || D.foe.frost >= 0) window.seen.add('an old one');
      for (const h of D.game.heard.splice(0)) { const m = h.match(/^foe (spear plant|spear strike|cleave|draws a constellation|draws a cleave|chains)/); if (m) window.seen.add(m[1]); }
      return { casting: D.foe.casting, seen: [...window.seen], phase: D.game.phase };
    });
    if (s.seen.includes('chains') && !shots.has('chains')) { shots.add('chains'); await sleep(500); await p.screenshot({ path: resolve(out, 'rival-chains.png') }); }
    if (s.casting && !shots.has(s.casting)) { shots.add(s.casting); await sleep(s.casting === 'spear' ? 900 : 300); await p.screenshot({ path: resolve(out, `rival-${s.casting}.png`) }); }
    if (['cleave', 'con', 'spear', 'chains', 'ver', 'leap'].every((k) => s.seen.includes(k))) break;
    await sleep(150);
  }
  const seen = await p.evaluate(() => [...window.seen]);
  for (const k of ['cleave', 'con', 'spear', 'chains', 'ver']) check(`the rival casts ${k}`, seen.includes(k), seen.join(', '));
  check('and none of lightning, fire, the explosion or frost', !seen.includes('an old one'), seen.join(', '));
  check('he leaps with his Spear', seen.includes('leap'), seen.join(', '));
  check('no errors', problems.length === 0, problems.slice(0, 4).join(' | '));
} finally {
  await browser.close();
}
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
