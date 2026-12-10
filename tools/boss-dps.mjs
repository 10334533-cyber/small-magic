// What each of the great foes takes from whoever stands against them, a second: Mahoraga (untamed, put there with
// no ritual), Sister Lize (as she is first, and after she takes up her bident), Gilgamesh, Brother Ansel and Carmilla
// (each as they are first, and brought to half), against one who stands still and one who goes round them at a run. Headless, a frame at a time; they are made whole again whenever they are low.
//   node tools/boss-dps.mjs [--url http://127.0.0.1:5550/] [--secs 40] [--only mahoraga,awake,lize,lize2,king,king2,briar,briar2,carmilla,carmilla2] [--map shibuya|vale] [--at x,z]
// (awake: Mahoraga with two spells learned to their end; lize2, king2: brought to half first. Also said: how long their
// feet were kept, and the most the eye was shaken. --at: where the foe is put (whoever plays ten metres from it): in
// the Vale, to try them in its village, its woods, on its slopes; then how far over or under the ground the foe was.)
// Runs dist/ as served (npm run serve).
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), secs = Number(val('secs', '40')), only = val('only', 'mahoraga,lize,lize2').split(','), map = val('map', ''), [ax, az] = val('at', '10,30').split(',').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const errors = [];
for (const who of only) for (const how of ['still', 'round']) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.on('pageerror', (e) => errors.push(`${who}: ${e.message.slice(0, 300)}`));
  await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } });
  await p.goto(`${url}?capture&nopad&nosound${map ? `&map=${map}` : ''}`);
  await p.waitForFunction((n) => window.lab?.mahoraga?.ready && window.lab?.lize?.ready !== false && window.lab?.[n]?.ready !== false, who.replace('2', ''), { timeout: 400000 });
  await p.evaluate(({ who, ax, az }) => {
    const { lab, lab: { THREE } } = window;
    lab.summoner.clear(); lab.walker.place(ax, az + 10, Math.PI);
    if (who === 'mahoraga' || who === 'awake') { lab.mahoraga.wild.trial({ x: ax, z: az }, 0); if (who === 'awake') { lab.mahoraga.wild.adapt.teach('fire', 4); lab.mahoraga.wild.adapt.teach('cold', 4); } }
    else if (who.startsWith('briar') || who.startsWith('carmilla')) { const K = lab[who.replace('2', '')]; K.skip(new THREE.Vector3(ax, lab.ground(ax, az), az), new THREE.Vector3(ax, 0, az + 10)); if (who.endsWith('2')) { lab.step(1 / 60, 30); K.force('second'); } }
    else if (who === 'king' || who === 'king2') { lab.king.skip(new THREE.Vector3(ax, lab.ground(ax, az - 2), az - 2), new THREE.Vector3(ax, 0, az + 10)); if (who === 'king2') { lab.step(1 / 60, 30); lab.king.harm('blast', lab.king.debug.life * 0.55); } }
    else { lab.lize.skip(new THREE.Vector3(ax, lab.ground(ax, az), az), new THREE.Vector3(ax, 0, az + 10)); if (who === 'lize2') { lab.step(1 / 60, 30); lab.lize.harm('blast', lab.lize.debug.life * 0.62); } }
    lab.step(1 / 60, 5);
    window.__dps = { lost: 0, t: 0, was: lab.summoner.life, hits0: lab.summoner.hits, felled: 0, kept: 0, shake: 0, low: 0, high: 0, far: 0 };
  }, { who, ax, az });
  // (she takes up her bident in her own time: waited for, and not counted)
  // (Ansel and Carmilla come to their second halves in their own time too: waited for, whoever plays kept whole)
  if (who === 'briar2' || who === 'carmilla2') for (let i = 0; i < 80; i++) { const two = await p.evaluate((n) => { const P = window.lab.summoner; for (let k = 0; k < 30; k++) { if (P.life < 0.5 * P.most && !P.held) { const m = P.most; P.clear(); P.most = m; } window.lab.step(1 / 60, 1); } const d = window.lab[n].debug; return d.two && d.phase === 'fight'; }, who.replace('2', '')); if (two) break; }
  if (who === 'king2') for (let i = 0; i < 60; i++) { const two = await p.evaluate(() => { const P = window.lab.summoner; for (let k = 0; k < 30; k++) { if (P.life < 0.5 * P.most && !P.held) { const m = P.most; P.clear(); P.most = m; } window.lab.step(1 / 60, 1); } const d = window.lab.king.debug; return d.two && !d.act.startsWith('ascend'); }); if (two) break; }
  if (who === 'lize2') for (let i = 0; i < 60; i++) { const two = await p.evaluate(() => { const P = window.lab.summoner; for (let k = 0; k < 30; k++) { if (P.life < 0.5 * P.most && !P.held) { const m = P.most; P.clear(); P.most = m; } window.lab.step(1 / 60, 1); } return P.most; }); if (two > 100) break; }
  let out = null;
  for (let done = 0; done < secs * 60; done += 120) {
    out = await p.evaluate(({ how, who }) => {
      const { lab } = window, P = lab.summoner, w = lab.walker, d = window.__dps, other = who.startsWith('briar') ? lab.briar : who.startsWith('carmilla') ? lab.carmilla : null, boss = who === 'mahoraga' || who === 'awake' ? lab.mahoraga.wild.at : other ? other.at : who.startsWith('king') ? lab.king.at : lab.lize.at;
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
        if (lab.mahoraga.locked || lab.lize.locked || lab.king?.locked || other?.locked) d.kept++;
        d.shake = Math.max(d.shake, lab.mahoraga.shake * 0.75 + lab.lize.shake * 0.8 + (lab.king?.shake ?? 0) * 0.8);
        if (boss) { const up = boss.y - lab.ground(boss.x, boss.z); d.low = Math.min(d.low, up); d.high = Math.max(d.high, up); d.far = Math.max(d.far, Math.hypot(boss.x - w.feet.x, boss.z - w.feet.z)); }
      }
      return { low: d.low, high: d.high, far: d.far, lost: d.lost, t: d.t, most: P.most, hits: P.hits - d.hits0, felled: d.felled, kept: d.kept, shake: d.shake, phase: who === 'mahoraga' || who === 'awake' ? lab.mahoraga.wild.phase : other ? other.debug.phase : who.startsWith('king') ? lab.king.debug.phase : lab.lize.debug.phase };
    }, { how, who });
  }
  console.log(who.padEnd(9), how.padEnd(6), 'takes', (out.lost / out.t).toFixed(1), 'a second of', out.most, `(${((100 * out.lost) / out.t / out.most).toFixed(1)}% of their life a second)`, '| blows', out.hits, '| in', out.t.toFixed(0), 's | feet kept', (out.kept / 60).toFixed(1), 's | most shake', out.shake.toFixed(2), '| felled frames', out.felled, '|', out.phase, '| foe', out.low.toFixed(1), 'to', out.high.toFixed(1), 'm from the ground, at most', out.far.toFixed(0), 'm off');
  await p.close();
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
