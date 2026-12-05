// Carmilla aloft, her cup in her hand: does what she does from the air come to whoever plays, or to the ground under
// them? Headless, a frame at a time. She is brought to the Court and sent up (and sent up again whenever she is down);
// whoever plays stands, or runs round her, or is held in the air; their life is given back. Counted: each thing she
// begins, how many of them struck, and how long her ball stood each time. (--do: aloft, she is made to do that one
// thing over and over.)
//   node tools/carmilla-aloft.mjs [--how stand|run|air] [--do lash|spout|dive|needles] [--secs 90] [--far 11] [--high 6] [--speed 6] [--url http://127.0.0.1:5553/]
//   node tools/carmilla-aloft.mjs --snare      (her snare on someone who stands, five times: does it take them?)
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const how = val('how', 'stand'), secs = Number(val('secs', 90)), far = Number(val('far', 11)), high = Number(val('high', 6)), speed = Number(val('speed', 6)), what = val('do', ''), snare = args.includes('--snare');
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
await p.goto(`${val('url', 'http://127.0.0.1:5553/')}?capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.carmilla?.ready, null, { timeout: 400000 });
await p.evaluate((far) => {
  const { lab, lab: { THREE } } = window, K = lab.carmilla;
  const C = [lab.world.home?.[0] ?? 0, lab.world.home?.[1] ?? 0];
  lab.summoner.clear(); lab.walker.place(C[0], C[1] + far / 2, Math.PI);
  K.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - far / 2), C[1] - far / 2), new THREE.Vector3(C[0], 0, C[1] + far / 2));
  lab.step(1 / 60, 40); K.force('second'); lab.step(1 / 60, 240); lab.summoner.clear();
  window.__a = { t: 0, last: '-', lastT: 0, did: {}, hit: {}, cur: '-', curHit: false, life: null, orbs: [], orbT: 0, took: 0, asked: 0 };
}, far);
let out = null;
if (snare) {
  out = await p.evaluate(() => {
    const { lab } = window, K = lab.carmilla, P = lab.summoner, res = [];
    for (let n = 0; n < 5; n++) {
      K.still = true; for (let i = 0; i < 400 && K.debug.act !== '-'; i++) lab.step(1 / 60, 1);
      P.clear(); K.force('snare'); const st = [];
      for (let i = 0; i < 360; i++) { lab.step(1 / 60, 1); const s = K.debug.stage; if (s && st[st.length - 1] !== s) st.push(s); if (K.debug.act === '-' && i > 20) break; }
      res.push(st.join('>'));
    }
    return res;
  });
} else {
  for (let done = 0; done < secs * 60; done += 120) {
    out = await p.evaluate(([how, far, high, speed, what]) => {
      const { lab } = window, K = lab.carmilla, f = window.__a, P = lab.summoner, W = lab.walker, F = W.feet;
      for (let i = 0; i < 120; i++) {
        if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; f.life = null; }
        const d = K.debug;
        // (down, and doing nothing: up again)
        if (!d.aloft && d.act === '-' && f.t - f.asked > 1) { K.force('takeoff'); f.asked = f.t; f.took++; }
        else if (what && d.aloft > 2 && d.act === '-') K.force(what);
        const A = K.at;
        if (!P.held) {
          if (how === 'run') {
            // (round her at a run, six paces a second, so far off)
            // (by their own speed, which the walker eases toward none each frame: so it is set a little over)
            const th0 = Math.atan2(F.z - A.z, F.x - A.x), r0 = Math.hypot(F.x - A.x, F.z - A.z), r = r0 + Math.max(-0.1, Math.min(0.1, far - r0)), th = th0 + (speed / Math.max(r, 3)) / 60;
            const nx = A.x + Math.cos(th) * r, nz = A.z + Math.sin(th) * r, keep = Math.exp(-11 / 60); W.vel.x = (nx - F.x) * 60 / keep; W.vel.z = (nz - F.z) * 60 / keep;
          } else { W.vel.x = 0; W.vel.z = 0; }
          W.aloft = how === 'air' ? lab.ground(F.x, F.z) + high : null;
        }
        lab.step(1 / 60, 1); f.t += 1 / 60;
        const d2 = K.debug, [kind, at] = String(d2.act ?? '-').split(' '), tt = Number(at ?? 0);
        if (kind !== '-' && (kind !== f.last || tt < f.lastT - 1e-3)) { f.did[kind] = (f.did[kind] ?? 0) + 1; f.cur = kind; f.curHit = false; if (kind === 'orb') f.orbT = f.t; }
        if (f.last === 'orb' && kind !== 'orb') f.orbs.push(+(f.t - f.orbT).toFixed(1));
        f.last = kind; f.lastT = kind === '-' ? 0 : tt;
        if (f.life != null && P.life < f.life - 0.01 && !f.curHit) { f.curHit = true; f.hit[f.cur] = (f.hit[f.cur] ?? 0) + 1; }
        f.life = P.life;
      }
      return { secs: Math.round(f.t), sentUp: f.took, did: f.did, struck: f.hit, ballStood: f.orbs };
    }, [how, far, high, speed, what]);
  }
}
console.log(snare ? 'snare' : `aloft, ${how}`, JSON.stringify(out));
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
