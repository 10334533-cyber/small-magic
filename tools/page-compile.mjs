// How long the card takes to make the page's own programme (src/page.js: the one screen pass), alone: the step of the
// loading that says "Letting the light in" is mostly this, and it grows without a word when the shader does. Three
// commits to its impact frames took it from half a minute to two and a half (2026-12-06), and the start check, which
// allows two minutes, then failed every way in.
//   node tools/page-compile.mjs --url http://127.0.0.1:5550/ [--url <another build> ...] [--rounds 2] [--keep shots/page-frag]
// For each build: the programme's two sources are caught as the game gives them to the card (nothing is waited for),
// then made on a bare page in a browser of its own, new each time and so with nothing kept from before, and the while
// to its being linked is told, in seconds. Builds are taken turn about, --rounds times: the machine's other work moves
// these figures by half as much again, so compare builds within one run and read the least of each.
// --keep: the fragment source of each build is written there (<n>.frag), to be read or altered and timed again.
// What to look for when it has grown: the card's compiler lays every call of a function out in full, so a function
// called in four places is in the programme four times, and one that calls another five times holds five of that:
// ask for it in one place (settle what differs first; or one call in a loop whose length is not known beforehand).
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const args = process.argv.slice(2);
const urls = [], val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
for (let i = 0; i < args.length; i++) if (args[i] === '--url') urls.push(args[i + 1]);
if (!urls.length) urls.push('http://127.0.0.1:5550/');
const rounds = Number(val('rounds', 2)), keep = val('keep', null);
const launch = () => chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });

// the sources, as they are given to the card
const sources = [];
for (const url of urls) {
  const b = await launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.addInitScript(() => {
    window.__src = [];
    const P = WebGL2RenderingContext.prototype, was = P.shaderSource;
    P.shaderSource = function (sh, src) { window.__src.push({ f: this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER, src }); return was.call(this, sh, src); };
  });
  await p.goto(`${url}?nopad&nosound&sandbox=1&mode=dummy&map=meadow`);
  let got = null;
  for (let i = 0; i < 1200 && !got; i++) {
    got = await p.evaluate(() => {
      // (the page's: the one fragment source that reads the picture drawn and knows where the sun is)
      const s = window.__src, k = s.findIndex((x) => x.f && x.src.includes('tDrawn') && x.src.includes('uSunUv'));
      if (k < 0) return null;
      let v = k - 1; while (v >= 0 && s[v].f) v--;
      return v < 0 ? null : { f: s[k].src, v: s[v].src };
    }).catch(() => null);
    if (!got) await p.waitForTimeout(250);
  }
  await b.close();
  if (!got) { console.log(`${url}: the page's programme was not seen in five minutes`); process.exit(1); }
  sources.push(got);
  if (keep) { mkdirSync(keep, { recursive: true }); writeFileSync(`${keep}/${sources.length - 1}.frag`, got.f); }
  console.log(`${url}  fragment source ${got.f.length} characters`);
}

// and the while the card takes to make each
const took = urls.map(() => []);
for (let r = 0; r < rounds; r++) for (let n = 0; n < urls.length; n++) {
  const b = await launch(), p = await b.newPage({ viewport: { width: 640, height: 360 } });
  await p.goto('about:blank');
  const res = await p.evaluate(([v, f]) => {
    const c = document.createElement('canvas'); document.body.appendChild(c);
    const gl = c.getContext('webgl2'), t0 = performance.now();
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const vs = mk(gl.VERTEX_SHADER, v), fs = mk(gl.FRAGMENT_SHADER, f), pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    const ok = gl.getProgramParameter(pr, gl.LINK_STATUS);
    return { ok, secs: (performance.now() - t0) / 1000, log: ok ? '' : `${gl.getShaderInfoLog(fs)} ${gl.getProgramInfoLog(pr)}`.slice(0, 400) };
  }, [sources[n].v, sources[n].f]);
  await b.close();
  if (!res.ok) { console.log(`${urls[n]}: NOT MADE: ${res.log}`); process.exit(1); }
  took[n].push(res.secs);
}
for (let n = 0; n < urls.length; n++) console.log(`${urls[n]}  made in ${took[n].map((s) => s.toFixed(1)).join(', ')} s  (least ${Math.min(...took[n]).toFixed(1)} s)`);
