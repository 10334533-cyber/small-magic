// Friends in the sandbox: one opens a room from the sandbox, the other comes by the invite (the title first, handed to
// the sandbox), each sees the other where they are, and what one casts is cast on the other's page from the same place.
// Against `pch dev <game> dist --port N`, whose ?test=N are its sandbox players. Headless and muted. Screens in shots/together/.
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5898/', out = 'shots/together';
import { mkdirSync } from 'node:fs'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const open = async (q) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message.slice(0, 200))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); }); await p.goto(url + q); await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 }); return { p, ctx, errs }; };
let fails = 0;
const ok = (n, v, d = '') => { if (!v) fails++; console.log((v ? 'ok   ' : 'FAIL ') + n + (d ? ': ' + JSON.stringify(d).slice(0, 300) : '')); };
const A = await open('?sandbox&test=1&nopad&nosound');
ok('sandbox has friends', await A.p.evaluate(() => Boolean(window.lab.togetherNet?.available)), A.errs);
await A.p.evaluate(() => window.lab.togetherNet.host());
await A.p.waitForFunction(() => window.lab.togetherNet.here, null, { timeout: 30000 }).catch(() => {});
const code = await A.p.evaluate(() => window.lab.togetherNet.state.code);
ok('A opened a room', Boolean(code), code);
// B comes by the invite: the title first, which joins the room and is handed to the sandbox
const B = await open('?test=2&nopad&nosound');
await B.p.evaluate((c) => window.lab.net.join(c), code);
let inSandbox = false; for (let i = 0; i < 120 && !inSandbox; i++) { await sleep(1000); inSandbox = await B.p.evaluate(() => location.search.includes('together') && window.lab?.ready && window.lab.togetherNet?.here).catch(() => false); }
ok('B, by the link, is handed to the sandbox and joins', inSandbox, await B.p.evaluate(() => location.search).catch(() => '?'));
await B.p.waitForFunction(() => window.lab.together.count > 0, null, { timeout: 30000 }).catch(() => {});
ok('B sees A', await B.p.evaluate(() => window.lab.together.count), B.errs);
await A.p.waitForFunction(() => window.lab.together.count > 0, null, { timeout: 30000 }).catch(() => {});
ok('A sees B', await A.p.evaluate(() => window.lab.together.count));
for (const x of [A, B]) { await x.p.mouse.click(640, 360); await sleep(800); }
ok('both have begun', await A.p.evaluate(() => window.lab.begun ?? null) !== false);
// B looks at A: A's walker, from B's
await sleep(2000);
const aAt = await A.p.evaluate(() => [window.lab.walker.feet.x, window.lab.walker.feet.y, window.lab.walker.feet.z]);
await B.p.evaluate((a) => { const w = window.lab.walker; w.yaw = Math.atan2(a[0] - w.feet.x, a[2] - w.feet.z); w.pitch = 0.05; }, aAt);
await sleep(1500); await B.p.screenshot({ path: out + '/1-b-sees-a.png' });
const seen = await B.p.evaluate(() => window.lab.together.friends.map((f) => ({ name: f.name, at: [f.body.feet.x, f.body.feet.y, f.body.feet.z].map((v) => Math.round(v * 10) / 10), vis: f.wiz?.body.visible })));
ok('A is where A is, seen from B', seen.length && Math.hypot(seen[0].at[0] - aAt[0], seen[0].at[2] - aAt[2]) < 1, { seen, aAt });
// A casts: picks a spell and throws fire at the ground ahead, then an explosion
for (const key of ['fire', 'explosion', 'purple']) {
  const idx = await A.p.evaluate((k) => { const i = window.lab.SPELLS.findIndex((s) => s.key === k); return i >= 0 ? i : null; }, key);
  console.log(key, 'index', idx);
  if (idx == null) continue;
  await A.p.evaluate((j) => { window.lab.spells.select(j); window.lab.walker.pitch = 0.35; }, idx);
  await sleep(600);
  await A.p.evaluate(() => window.lab.spells.press());
  await sleep(key === 'explosion' ? 4200 : key === 'purple' ? 2500 : 900);
  await A.p.evaluate(() => window.lab.spells.release());
  await sleep(700);
  await B.p.screenshot({ path: out + '/2-b-sees-' + key + '.png' });
  await A.p.screenshot({ path: out + '/2-a-casts-' + key + '.png' });
  const rs = await B.p.evaluate(() => { const f = window.lab.together.friends[0]; return { sel: f?.kit.spells.selected, casting: f?.kit.spells.casting, busy: f?.kit.spells.busy }; });
  ok(`B's copy of A's kit holds ${key}`, rs.sel === idx, rs);
  await sleep(2500);
}
const real = (e) => e.filter((x) => !/Failed to load resource/.test(x));
ok('no errors on either page', !real(A.errs).length && !real(B.errs).length, { A: real(A.errs).slice(0, 4), B: real(B.errs).slice(0, 4) });
await b.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
