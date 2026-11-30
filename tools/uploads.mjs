// What is sent to the card again each frame: every geometry attribute and texture whose version moves, with how
// many bytes of it go (the whole of it, unless only a range is marked), over a few seconds of play in a scene.
//   node tools/uploads.mjs [idle|walk|blue|rubble] [--url http://127.0.0.1:5550/]
// Runs a built dist/ as served, headless, the real loop.
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const scene = args.find((a) => !a.startsWith('--') && !a.startsWith('http')) ?? 'idle';
const url = args[args.indexOf('--url') + 1]?.startsWith('http') ? args[args.indexOf('--url') + 1] : 'http://127.0.0.1:5550/';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu', '--disable-gpu-vsync', '--disable-frame-rate-limit'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => { Element.prototype.requestPointerLock = function () { return Promise.resolve(); }; });
await p.goto(`${url}?nopad`);
await p.waitForFunction(() => window.__block?.ready && window.lab?.ready, null, { timeout: 180000 });
await p.mouse.click(640, 360);
await p.keyboard.down('KeyW'); await p.waitForTimeout(400); if (scene !== 'walk') await p.keyboard.up('KeyW');
if (scene === 'blue') await p.evaluate(() => { const { lab } = window; lab.teleport(0, 36, 0, 0); lab.spells.select(5); lab.spells.press(); });
if (scene === 'rubble') { await p.evaluate(() => { const { lab } = window; lab.teleport(-6, 26, 4, 6); lab.spells.select(6); }); for (let i = 0; i < 4; i++) { await p.evaluate(() => window.lab.spells.press()); await p.waitForTimeout(120); await p.evaluate(() => window.lab.spells.release()); await p.waitForTimeout(900); } }
await p.waitForTimeout(500);
const r = await p.evaluate(async () => {
  const { lab } = window, seen = new Map(), tex = new Map();
  const name = (o) => { const n = []; for (let q = o; q && n.length < 3; q = q.parent) n.push(q.name || q.type); return n.join('<'); };
  const look = () => {
    lab.scene.traverse((o) => {
      const g = o.geometry; if (!g) return;
      for (const [k, a] of Object.entries(g.attributes)) {
        const key = a; let e = seen.get(key);
        if (!e) { seen.set(key, e = { who: `${name(o)} .${k}`, v: a.version, n: 0, bytes: 0, size: a.array?.byteLength ?? 0, count: o.count ?? null }); continue; }
        if (a.version !== e.v) { e.n++; const rs = a.updateRanges ?? []; e.bytes += rs.length ? rs.reduce((s, r2) => s + r2.count * a.array.BYTES_PER_ELEMENT, 0) : e.size; e.v = a.version; }
      }
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) for (const u of Object.values(m.uniforms ?? {})) { const t = u.value; if (t?.isDataTexture) { let e = tex.get(t); if (!e) { tex.set(t, e = { who: `${name(o)} tex ${t.image.width}x${t.image.height}`, v: t.version, n: 0, size: t.image.data?.byteLength ?? 0 }); continue; } if (t.version !== e.v) { e.n++; e.v = t.version; } } }
    });
  };
  let frames = 0; const t0 = performance.now();
  await new Promise((done) => { const f = () => { look(); frames++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  const kb = (x) => +(x / 1024).toFixed(1);
  return { frames, attrs: [...seen.values()].filter((e) => e.n).sort((a, c) => c.bytes - a.bytes).slice(0, 15).map((e) => `${kb(e.bytes / frames)} KB/frame (${e.n} of ${frames} frames, ${kb(e.size)} KB whole)  ${e.who}`),
    textures: [...tex.values()].filter((e) => e.n).sort((a, c) => c.n * c.size - a.n * a.size).slice(0, 8).map((e) => `${kb(e.n * e.size / frames)} KB/frame (${e.n} of ${frames})  ${e.who}`) };
});
console.log(scene, r.frames, 'frames'); for (const a of r.attrs) console.log('  ', a); for (const t of r.textures) console.log('  tex', t);
await b.close();
