// The Penitent's moves, one after another, against whoever plays standing still: what each took from them, and whether
// he fed (headless, the clock stepped by hand).
//   node tools/penitent-try.mjs [lash,lashes,spear,sweep,devour,pounce,garden,thicket] [--far 7] [--url http://127.0.0.1:5550/]
//   node tools/penitent-try.mjs claws,maul,batter,skyward,grab:flail,grab:hoist,grab:drag,rush,greatmaul,garden --two     (as he is with the briar out as it will; `grab:hoist`: what follows the taking)     (dist/ as served: npm run serve)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2), val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const moves = (args[0] && !args[0].startsWith('--') ? args[0] : 'lash,lashes,spear,sweep,devour,pounce,claws').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.goto(`${val('url', 'http://127.0.0.1:5550/')}?capture&nopad&shot&noruin`);
await p.waitForFunction(() => window.lab?.ready && window.lab.briar?.ready, null, { timeout: 180000 });
for (const k of moves) {
  const out = await p.evaluate(([k, two, far]) => {
    const L = window.lab, B = L.briar, P = L.summoner;
    L.spells.reset?.(); B.clear(); P.clear(); L.teleport(10, 40, 10, 20); L.step(1 / 60, 20);
    const f = L.walker.feet; B.skip({ x: f.x + far, y: L.world.ground(f.x + far, f.z), z: f.z }, f); B.still = true; L.step(1 / 60, 90);
    if (two) { B.force('second'); let i = 0; while (!(B.debug.two && !B.debug.act.startsWith('ascend')) && i++ < 600) L.step(1 / 60, 1); L.step(1 / 60, 30); L.teleport(B.at.x - far, B.at.z, B.at.x, B.at.z); L.step(1 / 60, 20); }
    P.clear(); if (two) P.most = 300; const life0 = B.debug.life; let low = P.life, acts = new Set(), shake = 0, i = 0, hang = 0;
    const [kind, then] = k.split(':'); B.force(kind, then ? { then } : {});
    for (; i < 60 * 30; i++) { L.step(1 / 60, 1); low = Math.min(low, P.life); const d = B.debug; acts.add(d.stage || d.act.split(' ')[0]); shake = Math.max(shake, B.shake); hang = Math.max(hang, d.hang ?? 0); if (d.act === '-' && i > 20 && !d.garden) break; }
    return { move: k, hang: +hang.toFixed(1), took: +(P.most - low).toFixed(1), of: P.most, secs: +(i / 60).toFixed(2), fed: B.debug.fed, mended: Math.round(B.debug.life - life0), shake: +shake.toFixed(2), stages: [...acts].join(' ') };
  }, [k, args.includes('--two'), Number(val('far', 7))]);
  console.log(JSON.stringify(out));
}
console.log('errors', errors.slice(0, 8));
await b.close();
