// How fast a boss fights: headless, a frame at a time, against whoever plays going round her at a walk and never
// struck down (their life is given back). Counted: how many things she begins in a minute, how much of the time she
// is doing nothing, how long she waits between one thing and the next (mean, longest), how far off she stands, and
// how often and how hard whoever plays is struck. Made to set one boss's pace beside another's.
//   node tools/boss-pace.mjs --boss carmilla|lize [--two] [--secs 90] [--far 8] [--url http://127.0.0.1:5553/]
// (--two: she is brought to half first, and is as she is then.)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const boss = val('boss', 'carmilla'), secs = Number(val('secs', 90)), far = Number(val('far', 8)), two = args.includes('--two');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.goto(`${val('url', 'http://127.0.0.1:5553/')}?capture&nopad&nosound`);
await p.waitForFunction((n) => window.lab?.[n]?.ready, boss, { timeout: 400000 });
await p.evaluate(([boss, far, two]) => {
  const { lab, lab: { THREE } } = window, K = lab[boss];
  const C = [lab.world.home?.[0] ?? 0, lab.world.home?.[1] ?? 0];
  lab.summoner.clear(); lab.walker.place(C[0], C[1] + far / 2, Math.PI);
  K.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - far / 2), C[1] - far / 2), new THREE.Vector3(C[0], 0, C[1] + far / 2));
  lab.step(1 / 60, 40);
  if (two) { if (boss === 'carmilla') K.force('second'); else K.harm('blast', 1900); lab.step(1 / 60, 240); lab.summoner.clear(); }
  window.__p = { t: 0, acts: 0, idle: 0, gap: 0, gaps: [], last: '-', lastT: 0, far: 0, hits: 0, harm: 0, life: null, kinds: {} };
}, [boss, far, two]);
let out = null;
for (let done = 0; done < secs * 60; done += 120) {
  out = await p.evaluate((boss) => {
    const { lab } = window, K = lab[boss], f = window.__p, P = lab.summoner, F = lab.walker.feet;
    for (let i = 0; i < 120; i++) {
      if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; f.life = null; }
      // (whoever plays goes round her at a walk, at whatever distance she leaves them)
      const A = K.at, th = Math.atan2(F.z - A.z, F.x - A.x) + 0.01, r = Math.hypot(F.x - A.x, F.z - A.z);
      if (lab.walker.grounded !== false && !P.held) { F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; }
      lab.step(1 / 60, 1); f.t += 1 / 60;
      const d = K.debug ?? {}, [kind, at] = String(d.act ?? '-').split(' '), tt = Number(at ?? 0);
      if (kind === '-') { f.idle += 1 / 60; f.gap += 1 / 60; }
      else if (kind !== f.last || tt < f.lastT - 1e-3) { f.acts++; f.kinds[kind] = (f.kinds[kind] ?? 0) + 1; if (f.acts > 1) f.gaps.push(f.gap); f.gap = 0; }
      f.last = kind; f.lastT = kind === '-' ? 0 : tt;
      f.far += Math.hypot(F.x - A.x, F.z - A.z) / 60;
      if (f.life != null && P.life < f.life - 0.01) { f.hits++; f.harm += f.life - P.life; }
      f.life = P.life;
    }
    const g = f.gaps, m = f.t / 60;
    return { secs: Math.round(f.t), actsPerMinute: +(f.acts / m).toFixed(1), idleShare: +(f.idle / f.t).toFixed(3), meanGap: +(g.reduce((s, x) => s + x, 0) / Math.max(1, g.length)).toFixed(2), longestGap: +Math.max(0, ...g).toFixed(2), meanFar: +(f.far / f.t).toFixed(1), hitsPerMinute: +(f.hits / m).toFixed(1), harmPerMinute: Math.round(f.harm / m), kinds: f.kinds, alive: K.entity?.alive ?? true };
  }, boss);
  if (!out.alive) break;
}
console.log(boss + (two ? ' (second)' : ''), JSON.stringify(out));
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
