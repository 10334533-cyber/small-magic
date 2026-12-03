// What each of the two great foes takes from whoever stands against them, a second: Mahoraga (untamed, put there with
// no ritual) and Sister Lize (as she is first, and after she takes up her bident), against one who stands still and
// one who goes round them at a run. Headless, a frame at a time; they are made whole again whenever they are low.
//   node tools/boss-dps.mjs [--url http://127.0.0.1:5550/] [--secs 40] [--only mahoraga,awake,lize,lize2,king,king2] [--map shibuya]
// (awake: Mahoraga with two spells learned to their end; lize2, king2: brought to half first. Also said: how long their
// feet were kept, and the most the eye was shaken.)
// Runs dist/ as served (npm run serve).
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '40')), only = val('only', 'mahoraga,lize,lize2').split(','), map = val('map', '');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
for (const who of only) for (const how of ['still', 'round']) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => errors.push(`${who}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
  await p.waitForFunction(() => window.lab?.mahoraga?.ready && window.lab?.lize?.ready !== false, null, { timeout: 180000 });
  await p.evaluate(({ who }) => {
    const { lab, lab: { THREE } } = window;
    lab.summoner.clear(); lab.walker.place(10, 40, Math.PI);
    if (who === 'mahoraga' || who === 'awake') { lab.mahoraga.wild.trial({ x: 10, z: 30 }, 0); if (who === 'awake') { lab.mahoraga.wild.adapt.teach('fire', 4); lab.mahoraga.wild.adapt.teach('cold', 4); } }
    else if (who === 'king' || who === 'king2') { lab.king.skip(new THREE.Vector3(10, lab.ground(10, 28), 28), new THREE.Vector3(10, 0, 40)); if (who === 'king2') { lab.step(1 / 60, 30); lab.king.harm('blast', lab.king.debug.life * 0.55); } }
    else { lab.lize.skip(new THREE.Vector3(10, lab.ground(10, 30), 30), new THREE.Vector3(10, 0, 40)); if (who === 'lize2') { lab.step(1 / 60, 30); lab.lize.harm('blast', 3600 * 0.62); } }
    lab.step(1 / 60, 5);
    window.__dps = { lost: 0, t: 0, was: lab.summoner.life, hits0: lab.summoner.hits, felled: 0, kept: 0, shake: 0 };
  }, { who });
  // (she takes up her bident in her own time: waited for, and not counted)
  if (who === 'king2') for (let i = 0; i < 60; i++) { const two = await p.evaluate(() => { const P = window.lab.summoner; for (let k = 0; k < 30; k++) { if (P.life < 0.5 * P.most && !P.held) { const m = P.most; P.clear(); P.most = m; } window.lab.step(1 / 60, 1); } const d = window.lab.king.debug; return d.two && !d.act.startsWith('ascend'); }); if (two) break; }
  if (who === 'lize2') for (let i = 0; i < 60; i++) { const two = await p.evaluate(() => { const P = window.lab.summoner; for (let k = 0; k < 30; k++) { if (P.life < 0.5 * P.most && !P.held) { const m = P.most; P.clear(); P.most = m; } window.lab.step(1 / 60, 1); } return P.most; }); if (two > 100) break; }
  let out = null;
  for (let done = 0; done < secs * 60; done += 120) {
    out = await p.evaluate(({ how, who }) => {
      const { lab } = window, P = lab.summoner, w = lab.walker, d = window.__dps, boss = who === 'mahoraga' || who === 'awake' ? lab.mahoraga.wild.at : who.startsWith('king') ? lab.king.at : lab.lize.at;
      if (!d.begun) { d.begun = true; d.was = P.life; d.hits0 = P.hits; }
      for (let i = 0; i < 120; i++) {
        if (P.life < 0.4 * P.most && !P.held && !P.felled) { const m = P.most; P.clear(); P.most = m; d.was = P.life; }
        // (round them at a run: six metres a second, eight metres off, unless they are held, thrown or down)
        if (how === 'round' && w.grounded && !P.locked && boss) {
          const dx = w.feet.x - boss.x, dz = w.feet.z - boss.z, r = Math.hypot(dx, dz) || 1, pull = (8 - r) * 0.02;
          w.feet.x += ((-dz / r) * 6) / 60 + (dx / r) * pull; w.feet.z += ((dx / r) * 6) / 60 + (dz / r) * pull;
        }
        lab.step(1 / 60, 1);
        if (P.life < d.was) d.lost += d.was - P.life;
        d.was = P.life; d.t += 1 / 60;
        if (P.felled) d.felled++;
        if (lab.mahoraga.locked || lab.lize.locked || lab.king?.locked) d.kept++;
        d.shake = Math.max(d.shake, lab.mahoraga.shake * 0.75 + lab.lize.shake * 0.8 + (lab.king?.shake ?? 0) * 0.8);
      }
      return { lost: d.lost, t: d.t, most: P.most, hits: P.hits - d.hits0, felled: d.felled, kept: d.kept, shake: d.shake, phase: who === 'mahoraga' || who === 'awake' ? lab.mahoraga.wild.phase : who.startsWith('king') ? lab.king.debug.phase : lab.lize.debug.phase };
    }, { how, who });
  }
  console.log(who.padEnd(9), how.padEnd(6), 'takes', (out.lost / out.t).toFixed(1), 'a second of', out.most, `(${((100 * out.lost) / out.t / out.most).toFixed(1)}% of their life a second)`, '| blows', out.hits, '| in', out.t.toFixed(0), 's | feet kept', (out.kept / 60).toFixed(1), 's | most shake', out.shake.toFixed(2), '| felled frames', out.felled, '|', out.phase);
  await p.close();
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
