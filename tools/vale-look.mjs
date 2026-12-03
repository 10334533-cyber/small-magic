// The Vale, looked at (headless): that it loads, how long that takes, and what it is to see from a few places: the
// ford at its middle, the village's square, the lake's shore, the gorge, the tableland, and from high over all of
// it. Stills are kept (shots/vale-<place>.png); what is written out: errors on the page, how high the ground is at
// each place, how long a frame takes there (the middle of sixty), how much is drawn.
//   node tools/vale-look.mjs [--only ford,village,...] [--dig] [--url http://127.0.0.1:5550/]   (dist/ as served)
// (--dig: a hole is dug before each still, to see the land take it.)
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const url = val('url', 'http://127.0.0.1:5550/'), dig = args.includes('--dig');
const PLACES = {
  ford: { at: [0, 30], eye: [14, 7, 46], to: [0, 1.5, 4] },
  village: { at: [0, 160], eye: [-34, 22, 118], to: [10, 4, 170] },
  street: { at: [-60, 160], eye: [-92, 3.2, 166], to: [-40, 5, 163] },
  lake: { at: [520, 44], eye: [470, 16, 90], to: [640, 0, -40] },
  gorge: { at: [150, 520], eye: [118, 40, 600], to: [150, 0, 520] },
  table: { at: [400, -400], eye: [250, 90, -250], to: [430, 40, -430] },
  high: { at: [0, 100], eye: [-320, 420, -620], to: [0, 0, 120] },
  far: { at: [-330, 180], eye: [-250, 120, 60], to: [-470, 60, 440] },
};
const only = val('only', Object.keys(PLACES).join(',')).split(',');
mkdirSync('shots', { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
const t0 = Date.now();
await p.goto(`${url}?map=vale&capture&nopad&nosound`);
await p.waitForFunction(() => window.lab?.ready !== false && window.lab?.world && window.lab?.step, null, { timeout: 600000 }).catch((e) => errors.push(`never ready: ${e.message.slice(0, 200)}`));
console.log('loaded in', ((Date.now() - t0) / 1000).toFixed(1), 's');
if (errors.length) { console.log(`ERRORS:\n${[...new Set(errors)].join('\n')}`); }
await p.evaluate(() => { const hide = document.createElement('style'); hide.textContent = 'body > *:not(#view) { display: none !important; }'; document.head.appendChild(hide); });
for (const name of only) {
  const P = PLACES[name]; if (!P) continue;
  const out = await p.evaluate(({ P, dig }) => {
    const { lab } = window, [x, z] = P.at;
    // (what is looked at is a little over the ground there, and the eye never under it: the game's own eye comes in toward what it looks at when the ground is between)
    P.to[1] = lab.ground(P.to[0], P.to[2]) + 1.6; P.eye[1] = Math.max(P.eye[1], lab.ground(P.eye[0], P.eye[2]) + 3);
    lab.summoner?.clear?.(); lab.walker.place(x, z, 0); lab.step(1 / 60, 3);
    if (dig) { lab.world.dig(x + 6, z + 6, 5, 3); lab.world.dig(x - 9, z + 4, 3, 2); }
    lab.view(P.eye, P.to); lab.step(1 / 60, 2);
    const times = [];
    for (let i = 0; i < 60; i++) { lab.view(P.eye, P.to); const t = performance.now(); lab.step(1 / 60, 1); times.push(performance.now() - t); }
    times.sort((a, c) => a - c);
    const info = lab.renderer?.info; lab.view(P.eye, P.to); lab.step(1 / 60, 1);
    return { ground: +lab.ground(x, z).toFixed(2), feet: +lab.walker.feet.y.toFixed(2), frame: +times[30].toFixed(1), worst: +times[58].toFixed(1), calls: info?.render?.calls, tris: info?.render?.triangles };
  }, { P, dig }).catch((e) => ({ error: e.message.slice(0, 300) }));
  await p.screenshot({ path: `shots/vale-${name}${dig ? '-dug' : ''}.png` });
  console.log(name.padEnd(8), JSON.stringify(out));
}
console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
await b.close();
