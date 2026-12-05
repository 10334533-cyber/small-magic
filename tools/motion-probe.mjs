// How a boss MOVES, as numbers, a frame at a time (headless, the clock stopped and stepped, `?capture&nopad&nosound`):
// "what is the greatest turn of a joint in one frame in this move, how many times a second does a limb pass 15 degrees
// a frame, how far does her facing turn in one frame, how fast does a hand go across the passage from one act to the
// next, how many metres does a foot slide while it is on the ground, how far does the body's place jump?" One boss is
// stood in an open place before whoever plays (kept whole, never struck), her bones read after each sixtieth of a second
// (each segment's turn is taken RELATIVE TO HER ROOT: yaw and whole-body lean out of it), and the acts are told apart by
// what her own `debug.act` says. Made from the audit's probe (shots/anim-audit/probe-motion.mjs, analyse.mjs).
//   node tools/motion-probe.mjs [--boss carmilla|lize|king|briar|mahoraga] [--phase 1|2] [--do claws | claws,lunge | idle]
//        [--secs 20] [--far 8] [--url http://127.0.0.1:5550/] [--json file] [--tail 6]
// With no `--do`: a whole free run, `--secs` of the game's seconds (default 20), she choosing her own acts while whoever
// plays goes round her at a walk. With `--do a,b,c`: each act asked for in turn by the boss's own `force()`, the next at
// the frame the last one ends (the passage between them is what the "passage" lines show), `--secs` being the longest
// allowed to each (default 6); `--do idle` asks for nothing and lets her stand (the case that must show no pop).
// `--phase 2` brings her to her second form first (the Court, for Carmilla). `--tail N` frames either side of a passage.
// Prints, per act: seconds seen, the greatest turn of a joint in one frame and which joint (swing of the bone's own axis),
// frames a second with a joint over 15 degrees (a pop at 60 fps), the greatest turn of her facing (yaw) and of her whole
// body in one frame, the fastest palm (m/s, relative to her root), metres slid per foot-second for feet that are on the
// ground, the greatest jump of her place in one frame; then each passage's hand speed frame by frame; then a last line of
// plain words. Exit 0 when something was measured; 1 when the page raised an error, nothing was looked at, or an act asked
// for never began; 2 for a boss it does not know (mahoraga: his body is his own, not the shared rig of the other four,
// there is no bone to read), or a flag it cannot use. It states no limit of its own: the numbers are for the animator
// to set against the audit's (shots/studio/<job>/audit-carmilla.md). Wipes and sets nothing of `localStorage`.
// Mechanics only: the stepped clock, whoever plays kept whole, no sound. The real loop is not looked at.
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const boss = val('boss', 'carmilla'), phase = Number(val('phase', 1)), far = Number(val('far', 8)), tail = Number(val('tail', 6));
const acts = val('do', null)?.split(',').filter(Boolean) ?? null;
const secs = Number(val('secs', acts ? 6 : 20)), url = val('url', 'http://127.0.0.1:5550/'), json = val('json', null);
if (['mahoraga'].includes(boss)) { console.log(`not known: ${boss}: his body is his own and not the shared rig (src/lize-body.js) of Carmilla, Lize, Gilgamesh and Ansel, so there are no bones here to read; nothing was run`); process.exit(2); }
if (!['carmilla', 'lize', 'king', 'briar'].includes(boss) || ![1, 2].includes(phase) || !(secs > 0)) { console.log(`not known: --boss ${boss} --phase ${phase} --secs ${secs}: boss is carmilla|lize|king|briar, phase 1|2`); process.exit(2); }

guard(chromium);
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message.slice(0, 400)));
p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });
await p.goto(`${url}?capture&nopad&nosound`);
await p.waitForFunction((n) => window.lab?.[n]?.ready, boss, { timeout: 400000 });

await p.evaluate(([boss, far, phase2]) => {
  const { lab, lab: { THREE } } = window, K = lab[boss], B = K.body;
  const C = [lab.world.home?.[0] ?? 0, lab.world.home?.[1] ?? 0];
  lab.summoner.clear(); lab.third = true; lab.walker.place(C[0], C[1] + far / 2, Math.PI);
  K.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - far / 2), C[1] - far / 2), new THREE.Vector3(C[0], 0, C[1] + far / 2));
  K.still = true; lab.step(1 / 60, 40);
  // (the standing height of each foot over her root: "down" is within 4 cm of it)
  const fy = (n) => B.at(n, new THREE.Vector3()).y - K.at.y;
  const h0 = { L: fy('LFoot'), R: fy('RFoot') };
  if (phase2) { if (boss === 'lize') K.harm('blast', 1900); else K.force('second'); lab.step(1 / 60, 240); lab.summoner.clear(); }
  let ghosted = 0; const g0 = B.ghost?.bind(B); if (g0) B.ghost = () => { ghosted++; return g0(); };
  const SEG = ['LArm', 'LFore', 'RArm', 'RFore', 'LUpLeg', 'LLeg', 'RUpLeg', 'RLeg', 'Chest', 'Head'];
  const END = ['LFore', 'LHand', 'RFore', 'RHand', 'LLeg', 'LFoot', 'RLeg', 'RFoot', 'Neck', 'HeadEnd'];
  window.__m = { rows: [], h0, SEG, END, prev: null, ghost: () => { const n = ghosted; ghosted = 0; return n; } };
}, [boss, far, phase === 2]);

// one sixtieth of a second, read: the same body of code as the audit's, the player kept whole and (free run) going round her
const frames = (n, walkRound) => p.evaluate(([boss, n, walkRound]) => {
  const { lab, lab: { THREE } } = window, K = lab[boss], M = window.__m, P = lab.summoner, F = lab.walker.feet, B = K.body;
  const rq = new THREE.Quaternion(), rqi = new THREE.Quaternion(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; }
    if (walkRound) { const A = K.at, th = Math.atan2(F.z - A.z, F.x - A.x) + 0.01, r = Math.hypot(F.x - A.x, F.z - A.z); if (lab.walker.grounded !== false && !P.held) { F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; } }
    lab.step(1 / 60, 1);
    const d = K.debug ?? {}, [kind, at] = String(d.act ?? '-').split(' ');
    B.root.updateMatrixWorld(true); B.root.getWorldQuaternion(rq); rqi.copy(rq).invert();
    const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(rq);
    const now = { root: K.at.clone(), rq: rq.clone(), head: Math.atan2(fw.x, fw.z), seg: [], ax: [], palm: {}, foot: {} };
    for (let k = 0; k < M.SEG.length; k++) { const nm = M.SEG[k]; B.bones[nm].getWorldQuaternion(q); now.seg.push(rqi.clone().multiply(q)); const a0 = B.at(nm, new THREE.Vector3()), a1 = B.at(M.END[k], new THREE.Vector3()); now.ax.push(a1.sub(a0).applyQuaternion(rqi).normalize()); }
    for (const s of ['L', 'R']) { now.palm[s] = B.root.worldToLocal(B.palmAt(s, new THREE.Vector3())); const f = B.at(s + 'Foot', new THREE.Vector3()); now.foot[s] = { p: f, down: d.grounded !== false && (f.y - K.at.y) < M.h0[s] + 0.04 && !(d.aloft > 0) }; }
    const o = M.prev, ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 57.2958;
    const row = { act: kind, at: Number(at ?? 0), st: d.stage ?? '', gone: d.gone ?? 0, gh: M.ghost() };
    if (o) {
      let dy = (now.head - o.head) * 57.2958; dy = ((dy + 540) % 360) - 180;
      row.yaw = +Math.abs(dy).toFixed(2); row.rr = +ang(now.rq, o.rq).toFixed(2); row.rd = +now.root.distanceTo(o.root).toFixed(4);
      row.seg = now.seg.map((x, k) => +ang(x, o.seg[k]).toFixed(2));
      row.sw = now.ax.map((x, k) => +(Math.acos(Math.min(1, x.dot(o.ax[k]))) * 57.2958).toFixed(2));
      row.pL = +(now.palm.L.distanceTo(o.palm.L) * 60).toFixed(2); row.pR = +(now.palm.R.distanceTo(o.palm.R) * 60).toFixed(2);
      row.sL = now.foot.L.down && o.foot.L.down ? +Math.hypot(now.foot.L.p.x - o.foot.L.p.x, now.foot.L.p.z - o.foot.L.p.z).toFixed(4) : null;
      row.sR = now.foot.R.down && o.foot.R.down ? +Math.hypot(now.foot.R.p.x - o.foot.R.p.x, now.foot.R.p.z - o.foot.R.p.z).toFixed(4) : null;
      row.sp = +(Math.hypot(now.root.x - o.root.x, now.root.z - o.root.z) * 60).toFixed(2);
    }
    M.rows.push(row); M.prev = now;
  }
}, [boss, n, walkRound]);

let began = null; // per act asked for: the kind her debug said, or null
if (!acts) {
  await p.evaluate((b) => { window.lab[b].still = false; }, boss);
  for (let done = 0; done < secs * 60; done += 60) { await frames(60, true); await p.waitForTimeout(5); }
} else {
  began = [];
  for (const a of acts) {
    if (a !== 'idle' && a !== 'none') await p.evaluate(([b, a]) => { window.lab[b].force(a); }, [boss, a]);
    let kind = null, i = 0;
    for (; i < secs * 60; i += 3) {
      await frames(3, false);
      const r = await p.evaluate(() => { const m = window.__m.rows; return m[m.length - 1].act; });
      if (a === 'idle' || a === 'none') continue;
      if (r !== '-' && kind === null) kind = r;
      if (kind !== null && r === '-') break; // ended
    }
    if (a === 'idle' || a === 'none') kind = 'idle';
    if (kind !== null && a === acts[acts.length - 1] && a !== 'idle' && a !== 'none') await frames(30, false); // a half second of her standing after the last (not between: the passage is what is looked at)
    began.push({ asked: a, kind, frames: i });
  }
}
const M = await p.evaluate(() => ({ h0: window.__m.h0, rows: window.__m.rows }));
await b.close();

// ---------------------------------------------------------------------------------------------------- the reading
const NAMES = ['upperarm L', 'forearm L', 'upperarm R', 'forearm R', 'thigh L', 'shin L', 'thigh R', 'shin R', 'chest', 'head'];
const f = (x, n = 1) => (x == null ? '-' : Number(x).toFixed(n));
const R = M.rows; const vis = (r) => r.gone < 0.6;
const inst = []; let cur = null;
R.forEach((r, i) => {
  r.i = i;
  if (r.act === '-') { if (cur) { cur.end = i; cur = null; } r.n = -1; return; }
  if (!cur || cur.kind !== r.act || r.at < (R[i - 1]?.at ?? 0) - 1e-3) { if (cur) cur.end = i; cur = { kind: r.act, start: i, end: null }; inst.push(cur); }
  r.n = inst.length - 1;
});
if (cur) cur.end = R.length;
const kindOf = (r) => (r.act !== '-' ? r.act : ((r.sp ?? 0) > 0.5 ? '(coming on)' : '(standing)'));
const T = {};
let looked = 0;
for (const r of R) {
  if (!r.sw) continue;
  const e = T[kindOf(r)] ??= { fr: 0, joint: 0, jointN: '', jointAt: 0, pops: 0, yaw: 0, body: 0, palm: 0, slid: 0, down: 0, jump: 0, insts: new Set() };
  e.fr++; looked++; if (r.n >= 0) e.insts.add(r.n);
  if (vis(r)) {
    const m = Math.max(...r.sw), k = r.sw.indexOf(m);
    if (m > e.joint) { e.joint = m; e.jointN = NAMES[k]; e.jointAt = r.i; }
    if (m > 15) e.pops++;
    e.yaw = Math.max(e.yaw, r.yaw); e.body = Math.max(e.body, r.rr); e.palm = Math.max(e.palm, r.pL, r.pR);
  }
  for (const s of [r.sL, r.sR]) if (s != null) { e.down += 1 / 60; e.slid += s; }
  e.jump = Math.max(e.jump, r.rd);
}
const rows = Object.entries(T).sort((a, b) => b[1].joint - a[1].joint);
console.log(`motion-probe ${boss} phase ${phase} ${acts ? 'do ' + acts.join(',') : 'free run'}  url ${url}  ${R.length} frames (${f(R.length / 60)} s of the game), ${inst.length} act(s)`);
if (began) for (const x of began) console.log(`asked ${x.asked.padEnd(10)} began: ${x.kind ?? 'NEVER (nothing but standing for ' + (x.frames / 60).toFixed(1) + ' s)'}`);
console.log('\nper act:  s seen | worst joint turn in a frame (deg, which joint, at frame) | frames/s over 15 deg | yaw deg/frame | body turn deg/frame | palm m/s | slid m per foot-s | jump m/frame');
for (const [k, e] of rows) {
  const rate = e.fr ? e.pops / (e.fr / 60) : 0;
  console.log(`  ${k.padEnd(12)} ${f(e.fr / 60).padStart(5)} s | ${f(e.joint).padStart(5)} ${e.jointN.padEnd(10)} f${String(e.jointAt).padEnd(5)} | ${f(rate).padStart(5)}/s | yaw ${f(e.yaw).padStart(5)} | body ${f(e.body).padStart(5)} | palm ${f(e.palm).padStart(5)} | slid ${f(e.down ? e.slid / e.down : 0, 2).padStart(5)} m/foot-s (${f(e.down)} foot-s) | jump ${f(e.jump, 3)} m`);
}
// the passages: palm speed (rel. root, m/s) frame by frame, `tail` frames either side of where A ends and B begins
const pass = [];
for (let q = 0; q < inst.length - 1; q++) {
  const A = inst[q], Bn = inst[q + 1], a = Math.max(1, A.end - tail), z = Math.min(R.length, Bn.start + tail);
  if (z - a > 400) continue;
  const one = (r) => `${r.act === '-' ? '.' : r.act[0]}${f(Math.max(r.pL, r.pR), 0)}`;
  const mid = Math.min(Math.max(a + tail * 2, A.end + tail), Bn.start - tail), long = Bn.start - tail - mid > 4;
  const frs = long ? [...R.slice(a, mid).map(one), '...', ...R.slice(Bn.start - tail, z).map(one)] : R.slice(a, z).filter((r) => r.pL != null).map(one);
  pass.push({ from: A.kind, to: Bn.kind, gap: (Bn.start - A.end) / 60, frs, top: Math.max(0, ...R.slice(a, z).map((r) => Math.max(r.pL ?? 0, r.pR ?? 0))), joint: Math.max(0, ...R.slice(a, z).filter((r) => r.sw && vis(r)).map((r) => Math.max(...r.sw))) });
}
if (pass.length) {
  console.log(`\npassages (A ends -> B begins): gap s | fastest palm m/s | worst joint deg | palm m/s frame by frame (first letter of the act, . = between acts), ${tail} frames either side`);
  for (const x of pass.slice(0, 24)) console.log(`  ${(x.from + ' -> ' + x.to).padEnd(22)} gap ${f(x.gap, 2)} | palm ${f(x.top).padStart(5)} | joint ${f(x.joint).padStart(5)} | ${x.frs.join(' ')}`);
  if (pass.length > 24) console.log(`  (${pass.length - 24} more in --json)`);
}
if (json) writeFileSync(json, JSON.stringify({ boss, phase, acts, url, errors, began, table: Object.fromEntries(rows.map(([k, e]) => [k, { seconds: e.fr / 60, worstJointDeg: e.joint, worstJoint: e.jointN, popsPerSec: e.pops / Math.max(e.fr / 60, 1e-9), yawDegPerFrame: e.yaw, bodyDegPerFrame: e.body, palmMs: e.palm, slidPerFootSec: e.down ? e.slid / e.down : 0, jumpM: e.jump }])), passages: pass, rows: R }));

let bad = false; const why = [];
if (errors.length) { bad = true; why.push(`the page raised ${errors.length} error(s)`); }
if (looked < 30) { bad = true; why.push(`only ${looked} frames looked at`); }
if (began) for (const x of began) if (x.kind === null) { bad = true; why.push(`"${x.asked}" never began (not an act of ${boss}, or not allowed now)`); }
console.log(errors.length ? `\nERRORS:\n${[...new Set(errors)].join('\n')}` : '\nno errors on the page');
const worst = rows[0];
console.log(bad ? `WRONG: ${why.join('; ')}` : `ok   ${boss} phase ${phase}: ${looked} frames looked at over ${rows.length} kind(s) of moment; the worst joint turn was ${f(worst?.[1].joint)} degrees in one frame (${worst?.[1].jointN}, in ${worst?.[0]}); stepped clock, whoever plays kept whole, no sound.`);
process.exit(bad ? 1 : 0);
