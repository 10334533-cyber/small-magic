// Every way into the game loads and runs a few seconds without an error: the title, the sandbox, Hyperion's and
// Erebus's fights, versus, and the duel's Practise. Real Chrome, headless and muted, WebGPU on; stills in shots/modes.
//   node tools/modes-smoke.mjs [http://localhost:5897/]
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const out = resolve(fileURLToPath(import.meta.url), '..', '..', 'shots/modes');
mkdirSync(out, { recursive: true });
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
const MODES = [['title', '?nosound&nopad'], ['sandbox', '?sandbox&nosound&nopad'], ['hyperion', '?sandbox&boss&nosound&nopad'], ['erebus', '?sandbox&boss=night&nosound&nopad'], ['versus', '?sandbox&versus&nosound&nopad'], ['practise', '?test=1&bot=1&nosound&nopad']];
let fails = 0;
for (const [name, q] of MODES) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const p = await ctx.newPage(), problems = [];
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 240)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|GPU stall|Failed to load resource/.test(m.text())) problems.push(m.text().slice(0, 240)); });
  let ready = false;
  try { await p.goto(`${url}${q}`); await p.waitForFunction(() => window.lab?.ready, null, { timeout: 120000 }); ready = true; } catch { /* said below */ }
  if (ready) { await p.mouse.click(640, 360).catch(() => {}); await new Promise((r) => setTimeout(r, 6000)); }
  const ruin = ready ? await p.evaluate(() => (window.lab.ruin ? (window.lab.ruin.still ? 'still' : 'physics') : 'none')) : '-';
  await p.screenshot({ path: resolve(out, `${name}.png`) });
  const ok = ready && problems.length === 0;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${ready ? 'ready' : 'never ready'}, stones ${ruin}${problems.length ? ` | ${problems.slice(0, 3).join(' | ')}` : ''}`);
  await ctx.close();
}
await browser.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
