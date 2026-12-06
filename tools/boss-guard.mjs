// The combat guards every landing needs, in one tool: "did this change move a stage, a blow, a wait, a dodge or a limb of
// a boss that it was not meant to move, and did anything of the boss's reach whoever plays when another is her foe?"
// Five checks (a to e); each says WRONG and exits 1, or says ok with how much it looked at.
//   a  STAGES    every act of hers forced alone, as she is first and as the Court (phase 2), and in the strings her
//                choose() makes, the random seeded: the frame each stage begins, the frame each blow is judged (each
//                call of entities.harm by her, who it struck) and where she stands then. With --against the same table is
//                taken from the other build and DIFFED: a stage or a blow that moved a frame, or a blow whose bodies or
//                place changed, is WRONG, but for the cases named by --allow (they are printed as ALLOWED, never hidden).
//   b  FOES      Mahoraga (wild, then tamed) is her foe, whoever plays 70 m off at the start, her acts asked for over and over: frames
//                of locked / carried / filmed / fov / white / instant / shake on whoever plays must be 0 (counted while she
//                is against him, but not for two seconds after a blow of hers has landed on whoever plays, as the tamed one walks
//                to them and she follows; harm to them counts only while they are 25 m or more from her); and no body
//                struck twice in one frame by one of her blows (ONE BLOW A BODY). It must also have seen her act on him.
//   c  PACE      things a minute she begins outside her waltz, the longest wait, hits and harm a minute, N runs, mean and
//                spread; with --against a verdict "within spread" or "outside by X %". REAL LOOP by default (the page's own
//                frames, wall seconds: slow, and wants the machine to itself, see MACHINE on the board); --stepped for the
//                clock stopped and stepped (fast, repeatable, but the game's dt is always 1/60).
//   d  DODGE     for each act of hers that sets an aim (K.aims: the volta, the stoop, the ronde; the others are listed as NOT DRIVEN) and distance: whoever plays stands, walks, runs at the beat her aim is set, runs
//                0.1 s late; what each lost. WRONG if standing is never struck (nothing was measured) or if the run at the
//                beat loses as much as standing still (the act cannot be dodged). With --against the table is shown beside.
//   e  LIMBS     in every case of (a): the greatest turn of a joint in one frame, and of a forearm round its own length (the
//                roll flip), relative to her root. WRONG over --flip (default 90 degrees a frame: MINE, the animator's to
//                set; the audit's bad figures were 92 to 105, the clean build's greatest 72.6), and with --against, WRONG when worse than the other by 25.
// Stepped clock for a, b, d, e (a stopped clock, `?capture&nopad&nosound&sandbox=1`); real loop for c. Wipes the tamed
// Mahoraga save and sets it for the tamed half of b; sets nothing else of localStorage. MECHANICS ONLY: no sound, no
// launcher, no hand feel.
//   node tools/boss-guard.mjs --url http://127.0.0.1:5566/ --boss carmilla [--quick] [--only a,b,c,d,e]
//        [--against http://127.0.0.1:5551/] [--allow claws/second,lunge/first] [--phase 2] [--runs 3] [--secs 60]
//        [--stepped] [--flip 90] [--seed 7] [--acts claws,lunge] [--json shots/boss-guard/out.json]
//   --quick   a and b (and e, which rides on a) on the commonest strings and acts. For every landing. Measured 285 and 369 s
//             with the table taken from two builds, on a machine at 100 % CPU with sixty browsers (every page load took
//             150 s there and four are made; the four are made at once); never timed on a quiet machine, where it should be
//             about a third of that. The full mode (all acts, all strings, c, d) is for a release: about half an hour.
//   --phase 1|2 asks for the first form's or the Court's table only (default: both).
//   node tools/boss-guard.mjs --self-test stages|foes|pace|dodge|limbs|all --dist shots/dist-tools [--url ...]
//   Serves the build folder on a port of its own with ONE planted fault patched into the script as it is sent (nothing is
//   copied or written), runs that check against it and against the clean build, and exits 1 NAMING the fault when the
//   guard sees it (that is its job: 1 means "caught"), or 3 "BLIND" if it does not (the check cannot fail: not a guard).
// Drives today: carmilla. Any other boss exits 2 saying what it lacks. Exit codes: 0 ok, 1 WRONG, 2 cannot drive or bad
// flags, 3 self-test blind. Output under shots/boss-guard/ (json only when asked). Errors of the page last.
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const has = (n) => args.includes(`--${n}`);
const boss = val('boss', 'carmilla'), url = val('url', 'http://127.0.0.1:5550/'), against = val('against', null);
let quick = has('quick') || val('self-test', null) !== null, runsN = Number(val('runs', 3)), secsC = Number(val('secs', quick ? 40 : 60)), stepped = has('stepped'), dodgeOnly = (val('dodge', '') || '').split(',').filter(Boolean), flip = Number(val('flip', 90)), seed0 = Number(val('seed', 7));
const actsAsk = (val('acts', '') || '').split(',').filter(Boolean), only = (val('only', '') || '').split(',').filter(Boolean), allow = (val('allow', '') || '').split(',').filter(Boolean), jsonOut = val('json', null);
let phaseAsk = val('phase', null); const  selfTest = val('self-test', null), dist = val('dist', 'shots/dist-tools');
const want = (c) => (only.length ? only.includes(c) : c !== 'c' && c !== 'd' ? true : !quick);

// ---------------------------------------------------------------- what is driven today (data, not code)
// `first`/`second`: acts forced alone; `strings*`: what choose() can make, COPIED from src/carmilla.js choose() on 2026-12-06. THE
// LISTS ARE A HOLE: an act or a string added to the boss later is not looked at until it is added here (nothing reads the
// build's own list: the boss has no `moves` getter; asked of boss-engineer). An act in a list that never begins is reported
// 'did not begin', and more than half of them never beginning is WRONG.
const BOSSES = {
  carmilla: {
    first: ['claws', 'lunge', 'needles', 'rain', 'mist', 'waltz', 'ronde', 'stoop', 'volta'],
    second: ['claws', 'lunge', 'mist', 'waltz', 'bite', 'snare', 'lash', 'spout', 'needles', 'takeoff'],
    stringsFirst: [['claws', 'lunge'], ['claws', 'needles'], ['mist', 'lunge'], ['claws', 'mist', 'claws'], ['ronde', 'stoop'], ['ronde', 'volta', 'stoop'], ['claws', 'ronde'], ['lunge', 'claws'], ['needles', 'lunge'], ['rain', 'lunge', 'claws'], ['mist', 'claws', 'lunge'], ['stoop', 'lunge'], ['needles', 'stoop', 'claws'], ['volta', 'stoop'], ['rain', 'mist', 'claws'], ['lunge', 'needles', 'lunge'], ['mist', 'claws', 'needles'], ['volta', 'lunge'], ['rain', 'volta'], ['volta', 'mist', 'claws']],
    stringsSecond: [['claws', 'lash'], ['claws', 'snare'], ['mist', 'claws', 'spout'], ['lash', 'claws', 'lunge'], ['lunge', 'lash'], ['spout', 'lunge'], ['lash', 'snare'], ['needles', 'lunge', 'lash'], ['spout', 'lash'], ['needles', 'snare'], ['lash', 'takeoff'], ['spout', 'lunge', 'snare']],
    quickActs: { first: ['claws', 'lunge', 'needles', 'mist', 'waltz'], second: ['claws', 'lunge', 'lash'] },
    quickStrings: { first: [['claws', 'lunge'], ['mist', 'claws', 'lunge'], ['ronde', 'volta', 'stoop']], second: [['lash', 'claws', 'lunge']] },
    // (the telegraphed ones: [act, distance]; her `aims` say when the aim is set)
    dodge: [['volta', 9], ['volta', 12], ['volta', 18], ['stoop', 3.5], ['stoop', 6], ['stoop', 9], ['ronde', 2.5], ['ronde', 4]],
    // (acts that put nothing in her `aims`, so that there is no beat to run at: the dodge table cannot drive them. The lunge was tried: standing, walking and running lose the same 78. Asked of boss-engineer: an `aims` entry or a `tell` time for each)
    dodgeNot: ['lunge', 'claws', 'needles', 'rain', 'mist', 'waltz', 'bite', 'snare', 'lash', 'spout', 'dive'],
    versusActs: [['volta'], ['stoop'], ['ronde'], ['claws'], ['lunge'], ['needles'], ['mist'], ['rain'], ['waltz'], ['ronde', 'volta', 'stoop'], ['claws', 'lunge'], ['mist', 'claws', 'needles']],
  },
};
if (!selfTest && !BOSSES[boss]) {
  console.log(`boss-guard cannot drive ${boss} yet: there is no table of its acts and strings in BOSSES (this tool), and it needs on lab.${boss}: force(kind, {next}), skip(at, faceTo), clear(), still, entity, at, debug.{act,stage,foe,grounded}, and for the foe check locked, carried, filmed, fov, white, frame, shake. Drives today: ${Object.keys(BOSSES).join(', ')}. Nothing was run.`);
  process.exit(2);
}
const B = BOSSES[boss] ?? BOSSES.carmilla;

// ---------------------------------------------------------------- the browser
guard(chromium);
const launch = () => chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const mulberry = `(function(){window.__seed=(s)=>{let a=(s>>>0)||1;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};window.__seed(1);})();`;
async function open(base, { ally = null, real = false, size = [192, 108], tag = '' } = {}) {
  const p = await (await getBrowser()).newPage({ viewport: { width: size[0], height: size[1] } });
  p.on('pageerror', (e) => errors.push(`${tag}${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errors.push(`${tag}console: ${m.text().slice(0, 300)}`); });
  await p.addInitScript(mulberry);
  await p.addInitScript((own) => { try { if (own === true) localStorage.setItem('small-magic.mahoraga', JSON.stringify({ tamed: true, ritual: false })); else if (own === false) localStorage.removeItem('small-magic.mahoraga'); } catch { /* */ } }, ally);
  await p.goto(real ? `${base}?sandbox=1&nopad&nosound` : `${base}?capture&nopad&nosound&sandbox=1`);
  await p.waitForFunction(([n, real]) => window.lab?.[n]?.ready && (!real || window.lab?.ready === true), [boss, real], { timeout: 420000 });
  return p;
}
let browser = null;
const getBrowser = async () => (browser ??= await launch());
const norm = (u) => (u.endsWith('/') ? u : `${u}/`);

// ---------------------------------------------------------------- page side: one scene, one case
function pageFind() {
  const { lab, lab: { THREE } } = window; let C = [lab.world.home?.[0] ?? 4, lab.world.home?.[1] ?? 30], best = 1e9;
  const o = new THREE.Vector3(), dd = new THREE.Vector3();
  for (let x = -70; x <= 70; x += 7) for (let z = -70; z <= 70; z += 7) {
    const g = lab.ground(x, z); if (g < (lab.world.water ?? -9) + 0.4) continue;
    let bad = 0, rough = 0;
    for (let a = 0; a < 8; a++) { const cx = Math.cos(a * 0.785), cz = Math.sin(a * 0.785); if (lab.ruin?.ray && lab.ruin.ray(o.set(x, g + 1.5, z), dd.set(cx, 0, cz), 30) !== null) bad++; const g2 = lab.ground(x + cx * 16, z + cz * 16); if (g2 < (lab.world.water ?? -9) + 0.3) bad++; rough += Math.abs(g2 - g); }
    for (const c of lab.world.colliders ?? []) if (c.tree && !c.tree.down && Math.hypot(c.x - x, c.z - z) < 22) bad += 0.6;
    const cost = bad * 100 + rough + 0.02 * Math.hypot(x, z);
    if (cost < best) { best = cost; C = [x, z]; }
  }
  window.__C = C; return C;
}
// A case: she and whoever plays set down 6 m apart in the open (still: she does not walk), the act (and the string after it)
// asked for by her own force(); stepped a frame at a time till the last of it has ended. Returns what the table is made of.
async function pageCase(o) {
  const { lab, lab: { THREE } } = window, K = lab.carmilla, P = lab.summoner, F = lab.walker.feet, nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const C = window.__C, far = o.far ?? 6;
  K.clear(); lab.step(1 / 60, 2); P.clear(); P.most = 100; P.life = 100;
  lab.walker.place(C[0], C[1] + far / 2, Math.PI); K.still = true;
  K.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - far / 2), C[1] - far / 2), new THREE.Vector3(C[0], 0, C[1] + far / 2));
  for (let i = 0; i < 4; i++) { lab.step(1 / 60, 10); await nap(8); }
  if (o.second) { K.force('second'); for (let i = 0; i < 20; i++) { lab.step(1 / 60, 10); await nap(8); } }
  P.clear(); P.most = 100; P.life = 100; window.__seed(o.seed);
  let frame = 0; const calls = [], h0 = lab.entities.harm.bind(lab.entities);
  lab.entities.harm = (h) => { const res = h0(h); if (h.from === K.entity) calls.push({ f: frame, n: res.length, you: res.includes(P), ids: res.map((x) => x.name ?? (x === P ? 'you' : '?')).sort().join(',') }); return res; };
  const Bd = K.body, q = new THREE.Quaternion(), rqi = new THREE.Quaternion(), qq = new THREE.Quaternion();
  const SEG = ['LArm', 'LFore', 'RArm', 'RFore', 'LUpLeg', 'LLeg', 'RUpLeg', 'RLeg', 'Chest', 'Head'], END = ['LFore', 'LHand', 'RFore', 'RHand', 'LLeg', 'LFoot', 'RLeg', 'RFoot', 'Neck', 'HeadEnd'];
  let prev = null; const limb = { sw: 0, swJ: '', swF: 0, seg: 0, segJ: '', segF: 0, read: 0 };
  const ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.dot(b)))) * 57.2958;
  const read = (f) => {
    if (!Bd?.bones) return;
    Bd.root.updateMatrixWorld(true); Bd.root.getWorldQuaternion(q); rqi.copy(q).invert();
    const now = { seg: [], ax: [] };
    for (let k = 0; k < SEG.length; k++) { Bd.bones[SEG[k]].getWorldQuaternion(qq); now.seg.push(rqi.clone().multiply(qq)); const a0 = Bd.at(SEG[k], new THREE.Vector3()), a1 = Bd.at(END[k], new THREE.Vector3()); now.ax.push(a1.sub(a0).applyQuaternion(rqi).normalize()); }
    if (prev && K.debug.gone < 0.6) { limb.read++; for (let k = 0; k < SEG.length; k++) { const sw = Math.acos(Math.min(1, now.ax[k].dot(prev.ax[k]))) * 57.2958, sg = ang(now.seg[k], prev.seg[k]); if (sw > limb.sw) { limb.sw = sw; limb.swJ = SEG[k]; limb.swF = f; } if (sg > limb.seg) { limb.seg = sg; limb.segJ = SEG[k]; limb.segF = f; } } }
    prev = now;
  };
  K.force(o.kind, o.next?.length ? { next: o.next } : {});
  const want = 1 + (o.next?.length ?? 0), rows = []; let inst = 0, lastK = null, lastT = 0, over = 0, idle = 0, began = false, foeBad = 0;
  for (frame = 0; frame < (o.max ?? 900); frame++) {
    if (P.life < 0.4 * P.most && !P.felled) { const m = P.most; P.clear(); P.most = m; }
    lab.step(1 / 60, 1);
    const d = K.debug, [kind, at] = String(d.act).split(' '), t = Number(at ?? 0), A = K.at;
    if (kind !== '-' && (kind !== lastK || t < lastT - 1e-3)) { inst++; began = true; }
    if (kind === '-') idle++; else idle = 0;
    lastK = kind === '-' ? lastK : kind; lastT = kind === '-' ? 0 : t;
    if (d.foe !== 'you') foeBad++;
    rows.push({ f: frame, k: kind, s: d.stage, x: +A.x.toFixed(2), z: +A.z.toFixed(2), ph: d.two ? 2 : 1, i: inst });
    read(frame);
    if (began && kind === '-' && inst >= want && idle > 2) { over = frame; break; }
    if (inst > want) { rows.pop(); break; }
    if (began && idle > 40) break;
  }
  lab.entities.harm = h0;
  const stages = []; let pk = null;
  for (const r of rows) { const key = `${r.k}/${r.s || '-'}`; if (r.i > 0 && r.k !== '-' && key !== pk + '') { stages.push(`${key}@${r.f}`); } pk = r.k !== '-' ? key : pk; }
  const byF = new Map(rows.map((r) => [r.f, r]));
  const judged = calls.map((c) => { const r = byF.get(c.f); return { f: c.f, n: c.n, you: c.you, ids: c.ids, at: r ? [r.x, r.z] : null }; });
  return { began, instances: inst, wanted: want, frames: rows.length, ended: over > 0, stages, judged, limb: { ...limb, sw: +limb.sw.toFixed(1), seg: +limb.seg.toFixed(1) }, phase: rows[rows.length - 1]?.ph ?? 1, foeBad };
}

// ---------------------------------------------------------------- (a) the table and (e) the limbs, from one run
async function table(base, { cases, tag }) {
  const p = await open(base, { ally: false, tag });
  await p.evaluate(pageFind);
  const out = {};
  for (const c of cases) {
    const r = await p.evaluate(pageCase, c);
    out[c.id] = { ...c, ...r };
  }
  const built = await p.evaluate(() => window.lab.carmilla.debug.two).catch(() => null);
  await p.close();
  return { out, built };
}
function makeCases() {
  const cases = []; let s = seed0;
  const A = quick ? B.quickActs : { first: B.first, second: B.second }, S = quick ? B.quickStrings : { first: B.stringsFirst, second: B.stringsSecond };
  const keep = (c) => !actsAsk.length || actsAsk.includes(c.kind);
  for (const ph of ['first', 'second']) {
    if (phaseAsk === '2' && ph === 'first') continue;
    if (phaseAsk === '1' && ph === 'second') continue;
    for (const a of A[ph]) cases.push({ id: `${a}/${ph}`, kind: a, second: ph === 'second', seed: s++ });
    for (const st of S[ph]) cases.push({ id: `${st.join('+')}/${ph}`, kind: st[0], next: st.slice(1), second: ph === 'second', seed: s++ });
  }
  return cases.filter(keep);
}
const allowed = (id) => allow.some((a) => id === a || id.startsWith(`${a}/`) || id.split('/')[0] === a);
function diffTable(T, U) {
  const bad = [], note = []; let stages = 0, judged = 0;
  for (const id of Object.keys(T)) {
    const a = T[id], b = U[id]; if (!b) { bad.push(`${id}: missing in the other build`); continue; }
    stages += a.stages.length; judged += a.judged.length;
    const sink = (msg) => (allowed(id) ? note.push(`ALLOWED ${id}: ${msg}`) : bad.push(`${id}: ${msg}`));
    if (a.began !== b.began) { sink(`began here ${a.began}, there ${b.began}`); continue; }
    const n = Math.max(a.stages.length, b.stages.length);
    for (let i = 0; i < n; i++) if (a.stages[i] !== b.stages[i]) { sink(`stage ${i}: ${a.stages[i] ?? 'none'} here, ${b.stages[i] ?? 'none'} there`); break; }
    const m = Math.max(a.judged.length, b.judged.length);
    for (let i = 0; i < m; i++) {
      const x = a.judged[i], y = b.judged[i];
      if (!x || !y) { sink(`blow ${i}: ${x ? `f${x.f}` : 'none'} here, ${y ? `f${y.f}` : 'none'} there`); break; }
      if (x.f !== y.f) { sink(`blow ${i} judged at f${x.f} here, f${y.f} there`); break; }
      if (x.n !== y.n || x.you !== y.you) { sink(`blow ${i} at f${x.f} struck ${x.n} here, ${y.n} there`); break; }
      if (x.at && y.at && Math.hypot(x.at[0] - y.at[0], x.at[1] - y.at[1]) > 0.03) { sink(`blow ${i} at f${x.f}: she stood at ${x.at} here, ${y.at} there`); break; }
    }
  }
  return { bad, note, stages, judged };
}
async function checkStages(base, other) {
  const cases = makeCases();
  const t0 = Date.now(), [A, B2first] = await Promise.all([table(base, { cases, tag: 'a: ' }), other ? table(other, { cases, tag: 'a (against): ' }) : null]);
  const res = { id: 'a', lines: [], bad: [], looked: 0, A };
  const began = Object.values(A.out).filter((r) => r.began);
  for (const [id, r] of Object.entries(A.out)) {
    if (!r.began) { res.lines.push(`   ${id}: did not begin (not an act she makes in this state, or not forced)`); continue; }
    res.looked += r.stages.length + r.judged.length;
    res.lines.push(`   ${id}: ${r.frames} frames, ${r.stages.length} stages, blows judged at ${r.judged.length ? r.judged.map((j) => `f${j.f}(${j.n})`).join(' ') : 'none'}${r.frames >= 899 ? ' [did not end in 900 frames]' : ''}`);
  }
  const unbegun = Object.entries(A.out).filter(([, r]) => !r.began).map(([id]) => id);
  const asked = Object.keys(A.out).length;
  if (!began.length) res.bad.push('a: no act began: nothing was looked at');
  if (unbegun.length > asked / 2) res.bad.push(`a: ${unbegun.length} of ${asked} cases never began (${unbegun.slice(0, 6).join(', ')}...): the scene or the table is wrong`);
  const unended = began.filter((r) => !r.ended && r.frames >= 899).map((r) => r.id);
  for (const id of unended) res.bad.push(`a: ${id} did not end in 900 frames`);
  if (other) {
    const B2 = B2first;
    const d = diffTable(A.out, B2.out); res.diff = d;
    res.bad.push(...d.bad.map((x) => `a: ${x}`)); res.lines.push(...d.note.map((x) => `   ${x}`));
    res.lines.push(`   diffed against ${other}: ${d.stages} stages and ${d.judged} judged blows compared, ${d.bad.length} differ`);
    res.B2 = B2;
  }
  res.secs = Math.round((Date.now() - t0) / 1000);
  // the limbs (e) ride on the same run
  const lim = { id: 'e', lines: [], bad: [], looked: 0 };
  for (const [id, r] of Object.entries(A.out)) {
    if (!r.began) continue;
    lim.looked += r.limb.read;
    const w = Math.max(r.limb.sw, r.limb.seg);
    lim.lines.push(`   ${id}: joint ${r.limb.sw} deg a frame (${r.limb.swJ} f${r.limb.swF}), turn ${r.limb.seg} (${r.limb.segJ} f${r.limb.segF}) over ${r.limb.read} frames`);
    if (r.limb.read === 0) lim.bad.push(`e: ${id}: no limb was read`);
    if (w > flip && !allowed(id)) lim.bad.push(`e: ${id}: ${r.limb.seg > r.limb.sw ? 'turn' : 'joint'} ${w} deg in one frame (${r.limb.seg > r.limb.sw ? r.limb.segJ : r.limb.swJ}, f${r.limb.seg > r.limb.sw ? r.limb.segF : r.limb.swF}) over ${flip}: a flip`);
    if (res.B2) { const o2 = res.B2.out[id]; if (o2?.began) { const w2 = Math.max(o2.limb.sw, o2.limb.seg); if (w > w2 + 25 && !allowed(id)) lim.bad.push(`e: ${id}: ${w} deg here against ${w2} there: worse by ${(w - w2).toFixed(0)}`); } }
  }
  if (!lim.looked) lim.bad.push('e: nothing was looked at');
  return [res, lim];
}

// ---------------------------------------------------------------- (b) her foes
async function pageVersus(o) {
  const { lab, lab: { THREE } } = window, K = lab.carmilla, m = window.__m, M = m.entity, P = lab.summoner, nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const f = { t: 0, onHim: 0, acts: 0, begun: {}, yours: { locked: 0, carried: 0, filmed: 0, fov: 0, white: 0, frame: 0, shakeMost: 0 }, twice: 0, twiceWhere: '', landedOnHim: 0, was: '', youLost: 0, moved: 0, near: 0, skipped: 0 };
  let frame = 0; const h0 = lab.entities.harm.bind(lab.entities);
  lab.entities.harm = (h) => { const res = h0(h); if (h.from === K.entity) { const seen = new Map(); for (const x of res) seen.set(x, (seen.get(x) ?? 0) + 1); if (res.length) { if (res.includes(M)) f.landedOnHim++; window.__landed = window.__landed ?? []; window.__landed.push({ f: frame, who: res.map((x) => (x === P ? 'you' : x === M ? 'him' : '?')), kind: h.kind, amount: h.amount }); } } return res; };
  window.__landed = []; window.__lastHers = undefined; const onYou = [], t0 = P.takes.bind(P);
  P.takes = (h) => { const l = P.life; const r = t0(h); if (h?.from === K.entity) window.__lastHers = frame; onYou.push({ foe: K.debug.foe, far: Math.hypot(lab.walker.feet.x - K.at.x, lab.walker.feet.z - K.at.z), by: h?.from?.name ?? h?.from?.kind ?? '?', hers: h?.from === K.entity, kind: h?.kind, amount: h?.amount, lost: +(l - P.life).toFixed(1), f: frame }); return r; };
  const SEQ = o.seq; let ix = 0;
  for (frame = 0; frame < o.frames; frame++) {
    const d0 = K.debug, F = lab.walker.feet, A = K.at;
    if (d0.act === '-' && d0.foe === 'Mahoraga' && d0.grounded) { const q = SEQ[ix++ % SEQ.length]; K.force(q[0], q.length > 1 ? { next: q.slice(1) } : {}); }
    const pl = P.life;
    lab.step(1 / 60, 1); f.t += 1 / 60;
    if (frame % 40 === 0) await nap(4);
    const d = K.debug, k = d.act.split(' ')[0];
    // (the tamed one walks to whoever plays and she follows: when they are close she may strike them as her foe or by standing in her blow; so a blow of hers on them
    // opens a window of two seconds in which nothing is counted, and harm is counted only while they are 25 m or more off)
    const dist = Math.hypot(lab.walker.feet.x - K.at.x, lab.walker.feet.z - K.at.z), farNow = dist > 25;
    if (window.__lastHers !== undefined && frame - window.__lastHers < 120) f.skipped++;
    if (!farNow) f.near++;
    if (P.life < pl && farNow && d.foe === 'Mahoraga') f.youLost += pl - P.life;
    if (d.foe === 'Mahoraga' && !(window.__lastHers !== undefined && frame - window.__lastHers < 120)) { f.onHim += 1 / 60; const y = f.yours; if (K.locked) y.locked++; if (K.carried) y.carried++; if (K.filmed) y.filmed++; if (Math.abs(K.fov) > 0.05) y.fov++; if (K.white > 0) y.white++; if (K.frame) y.frame++; y.shakeMost = Math.max(y.shakeMost, +K.shake.toFixed(2)); }
    if (k !== f.was) { f.was = k; if (k !== '-') f.begun[k] = (f.begun[k] ?? 0) + 1; }
    if (!K.entity.alive || !M.alive) break;
  }
  lab.entities.harm = h0; P.takes = t0;
  f.onYou = onYou.filter((x) => x.lost > 0 || x.amount > 0).slice(0, 8);
  // one blow a body: two landed calls on the same body in one frame
  const per = new Map(); for (const l of window.__landed) for (const w of l.who) { const key = `${l.f}:${w}`; per.set(key, (per.get(key) ?? 0) + 1); }
  for (const [key, n] of per) if (n > 1) { f.twice++; if (!f.twiceWhere) f.twiceWhere = key; }
  return { ...f, t: Math.round(f.t), onHim: +f.onHim.toFixed(1), youLost: +f.youLost.toFixed(1), youLife: Math.round(P.life), herAlive: K.entity.alive, himAlive: M.alive, landed: window.__landed.length, landedOnHim: f.landedOnHim };
}
async function checkFoes(base) {
  const res = { id: 'b', lines: [], bad: [], looked: 0 };
  const seq = quick ? B.versusActs.slice(0, 6).concat([B.versusActs[9]]) : B.versusActs;
  const one = async (ally) => {
    const res = { lines: [], bad: [], looked: 0 };
    const who = ally ? 'tamed' : 'wild';
    const p = await open(base, { ally, tag: `b ${who}: ` });
    await p.waitForFunction(() => window.lab?.mahoraga?.ready, null, { timeout: 420000 });
    await p.evaluate(({ ally }) => {
      const { lab, lab: { THREE } } = window; lab.summoner.clear();
      if (ally) { lab.walker.place(4, 44, Math.PI); window.__m = lab.mahoraga.ally; }
      else { lab.walker.place(10, 110, Math.PI); lab.mahoraga.wild.trial({ x: 4, z: 30 }, 0); window.__m = lab.mahoraga.wild; lab.carmilla.skip(new THREE.Vector3(14, lab.ground(14, 30), 30), new THREE.Vector3(4, 0, 30)); }
      lab.step(1 / 60, 5);
    }, { ally });
    if (ally) {
      let got = false;
      for (let i = 0; i < 300 && !got; i++) got = await p.evaluate(() => { const { lab } = window, him = window.__m; for (let k = 0; k < 6 && him.phase !== 'ally'; k++) { him.hold(him.phase === 'idle' || him.phase === 'ritual', 1 / 60, 1 / 60, lab.walker.feet, lab.walker.yaw, null); lab.step(1 / 60, 1); } return him.phase === 'ally'; });
      if (!got) { res.bad.push(`b ${who}: the tamed Mahoraga never came to their side: nothing was looked at`); await p.close(); return res; }
      await p.evaluate(() => { const { lab, lab: { THREE } } = window, him = window.__m; him.hold(false, 1 / 60, 1 / 60, lab.walker.feet, lab.walker.yaw, null); lab.step(1 / 60, 30); const M = him.entity.pos; lab.walker.place(M.x, M.z + 70, Math.PI); lab.step(1 / 60, 30); lab.carmilla.skip(new THREE.Vector3(M.x + 12, lab.ground(M.x + 12, M.z), M.z), new THREE.Vector3(M.x, 0, M.z)); lab.step(1 / 60, 5); });
    }
    const r = await p.evaluate(pageVersus, { seq, frames: Math.round(secsC * 60) });
    await p.close();
    res.looked += Math.round(r.t * 60);
    const y = r.yours, sum = y.locked + y.carried + y.filmed + y.fov + y.white + y.frame;
    res.lines.push(`   ${who}: ${r.t} s stepped, her foe was Mahoraga ${r.onHim} s, she did ${Object.entries(r.begun).map(([k, v]) => `${k} x${v}`).join(' ') || 'nothing'}; blows landed ${r.landed} (${r.landedOnHim} on him); on whoever plays: locked ${y.locked}, carried ${y.carried}, filmed ${y.filmed}, fov ${y.fov}, white ${y.white}, instant ${y.frame}, greatest shake ${y.shakeMost}; harm to them while far and she was against him ${r.youLost}; ${r.near} frames of them within 25 m of her, ${r.skipped} frames set aside after a blow of hers on them; bodies struck twice in a frame ${r.twice}`);
    if (r.onHim < 3 || !Object.keys(r.begun).length) res.bad.push(`b ${who}: she was against Mahoraga for ${r.onHim} s and did ${Object.keys(r.begun).length} kinds of act: nothing was looked at`);
    if (r.landedOnHim === 0) res.bad.push(`b ${who}: none of her blows landed on Mahoraga (${r.landed} landed at all): the scene did not put them together`);
    if (sum > 0 || y.shakeMost > 0) res.bad.push(`b ${who}: her blows on Mahoraga reached whoever plays: ${Object.entries(y).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    if (r.youLost > 0) { const mine = r.onYou.filter((x) => x.far > 25 && x.foe === 'Mahoraga'), src = mine.map((x) => `${x.by}${x.hers ? ' (hers)' : ''} ${x.kind} ${x.amount} f${x.f}`).join('; ') || 'no call of takes seen'; res.lines.push(`   ${who}: what struck whoever plays while far off: ${src}`); if (mine.some((x) => x.hers) || !mine.length) res.bad.push(`b ${who}: whoever plays lost ${r.youLost} life, 25 m or more off, while she was against Mahoraga (${src})`); else res.lines.push(`   NOTE ${who}: ${r.youLost} life lost to something that is not hers: not counted against her`); }
    if (r.twice > 0) res.bad.push(`b ${who}: one blow struck a body twice in one frame (${r.twiceWhere}, ${r.twice} times)`);
      return res;
  };
  const parts = await Promise.all([one(false), one(true)]);
  for (const x of parts) { res.lines.push(...x.lines); res.bad.push(...x.bad); res.looked += x.looked; }
  return res;
}

// ---------------------------------------------------------------- (c) pace
const stats = (xs) => { const m = xs.reduce((s, x) => s + x, 0) / xs.length, sd = Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, xs.length - 1)); return { mean: m, sd, min: Math.min(...xs), max: Math.max(...xs) }; };
// (one page for all the runs of a build: each run clears her, sets her down again and seeds the random the same)
async function paceOpen(base, real) { const p = await open(base, { ally: false, real, size: [320, 180], tag: 'c: ' }); if (real) { await p.evaluate(() => { window.lab.begin?.(); }); await p.mouse.click(160, 90); await p.waitForTimeout(1500); const t = await p.evaluate(() => { const e = document.getElementById('title'); return !e || e.hidden ? 'gone' : 'up'; }); if (t !== 'gone') errors.push('c: the title was still up after begin(): the game was not running'); } return p; }
async function paceRun(p, { second, real, secs, seed }) {
  await p.evaluate(({ second, real, seed }) => {
    const { lab, lab: { THREE } } = window, K = lab.carmilla, C = [lab.world.home?.[0] ?? 0, lab.world.home?.[1] ?? 0], far = 8;
    K.clear(); if (!real) lab.step(1 / 60, 2);
    window.__seed(seed);
    lab.summoner.clear(); lab.walker.place(C[0], C[1] + far / 2, Math.PI);
    K.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - far / 2), C[1] - far / 2), new THREE.Vector3(C[0], 0, C[1] + far / 2));
    if (!real) lab.step(1 / 60, 40);
    window.__P = { second };
  }, { second, real, seed });
  if (real) await p.waitForTimeout(1500);
  if (second) { await p.evaluate(() => { window.lab.carmilla.force('second'); }); if (real) await p.waitForTimeout(4500); else await p.evaluate(() => window.lab.step(1 / 60, 240)); await p.evaluate(() => window.lab.summoner.clear()); }
  // the sampler: once a frame (stepped: the loop steps; real: requestAnimationFrame), same reading
  await p.evaluate(({ real, secs }) => {
    const { lab } = window, K = lab.carmilla, P = lab.summoner, F = lab.walker.feet;
    const f = window.__pace = { t: 0, acts: 0, idle: 0, gap: 0, gaps: [], last: '-', lastT: 0, hits: 0, harm: 0, life: null, kinds: {}, done: false, frames: 0, waltz: 0 };
    let prevT = performance.now();
    const tick = (dtReal) => {
      if (P.life < 0.4 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; f.life = null; }
      // (round her at 0.6 rad a second whatever the frames: a walk that depends on the frame rate made two runs of one build differ by a third)
      const A = K.at, th = Math.atan2(F.z - A.z, F.x - A.x) + 0.6 * dtReal, r = Math.hypot(F.x - A.x, F.z - A.z);
      if (lab.walker.grounded !== false && !P.held) { F.x = A.x + Math.cos(th) * r; F.z = A.z + Math.sin(th) * r; }
      return dtReal;
    };
    const sample = (dt) => {
      f.t += dt; f.frames++;
      const d = K.debug ?? {}, [kind, at] = String(d.act ?? '-').split(' '), tt = Number(at ?? 0);
      if (kind === 'waltz') f.waltz += dt;
      if (kind === '-') { f.idle += dt; f.gap += dt; }
      else if (kind !== f.last || tt < f.lastT - 1e-3) { f.acts++; f.kinds[kind] = (f.kinds[kind] ?? 0) + 1; if (f.acts > 1) f.gaps.push(f.gap); f.gap = 0; }
      f.last = kind; f.lastT = kind === '-' ? 0 : tt;
      if (f.life != null && P.life < f.life - 0.01) { f.hits++; f.harm += f.life - P.life; }
      f.life = P.life;
    };
    if (real) {
      const loop = () => { const now = performance.now(), dt = Math.min(0.1, (now - prevT) / 1000); prevT = now; tick(dt); sample(dt); if (f.t < secs && K.entity?.alive) requestAnimationFrame(loop); else f.done = true; };
      requestAnimationFrame(loop);
    } else {
      window.__stepChunk = (n) => { for (let i = 0; i < n && f.t < secs; i++) { tick(1 / 60); lab.step(1 / 60, 1); sample(1 / 60); } if (f.t >= secs) f.done = true; return f.t; };
    }
  }, { real, secs });
  if (real) await p.waitForFunction(() => window.__pace.done, null, { timeout: (secs + 60) * 1000, polling: 500 });
  else while (!(await p.evaluate(() => { window.__stepChunk(120); return window.__pace.done; }))) await sleep(2);
  const o = await p.evaluate(() => { window.lab.carmilla.clear(); const f = window.__pace, g = f.gaps, m = f.t / 60; return { secs: f.t, frames: f.frames, acts: f.acts, waltz: f.waltz, actsPerMin: (f.acts) / m, longest: Math.max(0, ...g), mean: g.reduce((s, x) => s + x, 0) / Math.max(1, g.length), hitsPerMin: f.hits / m, harmPerMin: f.harm / m, kinds: f.kinds }; });
  return o;
}
async function checkPace(base, other) {
  const res = { id: 'c', lines: [], bad: [], looked: 0 };
  const real = !stepped, secs = secsC, rows = {};
  const pm = await paceOpen(base, real), po = other ? await paceOpen(other, real) : null;
  for (const ph of phaseAsk === '2' ? [true] : phaseAsk === '1' ? [false] : [false, true]) {
    const mine = [], theirs = [];
    for (let i = 0; i < runsN; i++) { mine.push(await paceRun(pm, { second: ph, real, secs, seed: 21 + i })); if (other) theirs.push(await paceRun(po, { second: ph, real, secs, seed: 21 + i })); }
    const tag = ph ? 'Court' : 'first';
    const pick = (rs, k) => rs.map((r) => r[k]);
    const metrics = [['things begun a minute', 'actsPerMin'], ['longest wait s', 'longest'], ['hits a minute', 'hitsPerMin'], ['harm a minute', 'harmPerMin']];
    for (const [name, k] of metrics) {
      const s = stats(pick(mine, k)); res.looked += mine.reduce((n, r) => n + r.frames, 0) / metrics.length;
      let line = `   ${tag} ${name}: ${s.mean.toFixed(2)} (sd ${s.sd.toFixed(2)}, ${s.min.toFixed(2)} to ${s.max.toFixed(2)}, ${runsN} runs of ${secs} s ${real ? 'real loop' : 'stepped'})`;
      if (other) {
        const t = stats(pick(theirs, k)), diff = s.mean - t.mean, se = Math.sqrt((s.sd ** 2 + t.sd ** 2) / runsN) || 1e-9, pct = t.mean ? (diff / t.mean) * 100 : 0;
        // (outside only if the two means are more than three standard errors apart AND a fifth apart: a rate counted over a few dozen seconds is noisy)
        const within = !(Math.abs(diff) > 3 * se && Math.abs(pct) >= 20);
        line += `  against ${t.mean.toFixed(2)} (sd ${t.sd.toFixed(2)}): ${within ? 'within spread' : `outside by ${Math.abs(pct).toFixed(0)} %`}`;
        if (!within) res.bad.push(`c: ${tag} ${name}: ${s.mean.toFixed(2)} here against ${t.mean.toFixed(2)} there, outside the spread by ${Math.abs(pct).toFixed(0)} % (${pct > 0 ? 'more' : 'less'} here)`);
      }
      res.lines.push(line);
    }
    rows[tag] = { mine, theirs };
    if (mine.some((r) => r.acts < 3)) res.bad.push(`c: ${tag}: she began fewer than 3 things in ${secs} s: nothing was looked at`);
  }
  await pm.close(); if (po) await po.close();
  res.rows = rows; return res;
}

// ---------------------------------------------------------------- (d) the dodge table
async function pageDodge(o) {
  const { lab, lab: { THREE } } = window, K = lab.carmilla, P = lab.summoner, F = lab.walker.feet, nap = (ms) => new Promise((r) => setTimeout(r, ms));
  const C = [4 + 40 * (o.k % 2), -20 + 25 * o.k];
  K.clear(); lab.step(1 / 60, 2); P.clear(); P.most = 100; P.life = 100;
  lab.walker.place(C[0], C[1] + o.far / 2, Math.PI); K.still = true;
  K.skip(new THREE.Vector3(C[0], lab.ground(C[0], C[1] - o.far / 2), C[1] - o.far / 2), new THREE.Vector3(C[0], 0, C[1] + o.far / 2));
  for (let i = 0; i < 4; i++) { lab.step(1 / 60, 10); await nap(8); }
  P.clear(); P.most = 100; P.life = 100; window.__seed(o.seed);
  K.force(o.move); let dir = null, setAt = -1, f = 0, began = false; const sp = o.mode === 'walk' ? 4.2 : 6.6, side = o.k % 2 ? 1 : -1;
  for (; f < 260; f++) {
    const d = K.debug; if (d.act.startsWith(o.move)) began = true; else if (began || f > 6) break;
    if (setAt < 0 && K.aims?.some((s) => s.settled)) setAt = f;
    const go = o.mode === 'walk' ? f > 2 : o.mode !== 'stand' && setAt >= 0 && f >= setAt + (o.mode === 'late' ? 6 : 0);
    if (go) { if (!dir) { const A = K.at, dx = F.x - A.x, dz = F.z - A.z, l = Math.hypot(dx, dz) || 1; dir = [(-dz / l) * side, (dx / l) * side]; } F.x += dir[0] * sp / 60; F.z += dir[1] * sp / 60; }
    lab.step(1 / 60, 1);
    if (f % 10 === 0) await nap(4);
  }
  for (let i = 0; i < 40; i++) lab.step(1 / 60, 1);
  return { lost: +(100 - P.life).toFixed(0), began, setAt };
}
async function dodgeTable(base, tag) {
  const p = await open(base, { ally: false, tag });
  const rows = [], n = 3; let s = seed0 * 100;
  for (const [move, far] of B.dodge.filter((c) => !dodgeOnly.length || dodgeOnly.includes(c[0]))) {
    const row = { move, far, setAt: -1, began: true };
    for (const mode of ['stand', 'walk', 'beat', 'late']) {
      const lost = [];
      for (let k = 0; k < n; k++) { const r = await p.evaluate(pageDodge, { move, far, mode, k, seed: s++ }); lost.push(r.lost); if (!r.began) row.began = false; if (mode === 'beat' && r.setAt >= 0) row.setAt = r.setAt; }
      row[mode] = lost;
    }
    rows.push(row);
  }
  await p.close(); return rows;
}
async function checkDodge(base, other) {
  const res = { id: 'd', lines: [], bad: [], looked: 0 };
  const T = await dodgeTable(base, 'd: '), U = other ? await dodgeTable(other, 'd (against): ') : null;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  T.forEach((r, i) => {
    res.looked += 12;
    res.lines.push(`   ${r.move} at ${r.far} m (aim set at f${r.setAt}): lost standing ${r.stand.join('/')}, walking ${r.walk.join('/')}, run at the beat ${r.beat.join('/')}, run 0.1 s late ${r.late.join('/')}${U ? `   | against: stand ${U[i].stand.join('/')} beat ${U[i].beat.join('/')} late ${U[i].late.join('/')}` : ''}`);
    if (!r.began) res.bad.push(`d: ${r.move} at ${r.far} m never began`);
    else if (sum(r.stand) === 0) res.bad.push(`d: ${r.move} at ${r.far} m: standing still is never struck: nothing was measured`);
    else if (r.setAt < 0) res.bad.push(`d: ${r.move} at ${r.far} m: her aim was never set (no tell to run at)`);
    else if (sum(r.beat) >= sum(r.stand)) res.bad.push(`d: ${r.move} at ${r.far} m: a run at the beat loses ${sum(r.beat)} against ${sum(r.stand)} standing: it cannot be dodged`);
    if (U && U[i].began && sum(r.beat) > sum(U[i].beat) + 20) res.bad.push(`d: ${r.move} at ${r.far} m: the run at the beat loses ${sum(r.beat)} here against ${sum(U[i].beat)} there: harder to dodge`);
  });
  if (!T.length) res.bad.push('d: no case');
  res.lines.push(`   NOT DRIVEN (nothing in her aims to run at the beat of): ${B.dodgeNot.join(', ')}`);
  return res;
}

// ---------------------------------------------------------------- the planted faults (self-test): patches to the script as it is served
// (patterns for the build's own text: the build is formatted by the bundler, tabs and `.3` for 0.3, and FLASH_OWN is inlined)
const PLANTS = {
  stages: { check: 'a', what: 'a stage one frame longer: the first wind of her claws, 0.26 s made 0.285 s', patches: [[/wind = a\.i === 0 \? \.26 :/, 'wind = a.i === 0 ? .285 :']] },
  foes: { check: 'b', what: 'an instant and a shake leaked onto whoever plays with Mahoraga as her foe: struckEye no longer asks whom the blow struck', patches: [[/if \(!\(who === true \|\| Array\.isArray\(who\) && who\.includes\(you\)\)\) return;/, 'if (false) return;']] },
  twice: { check: 'b', what: 'a blow dealt twice: her strike() deals each blow a second time in the same frame', patches: [[/(const c = bodyAt\(0, 1\.1, reach \* \.6, V\(\)\);\s*)(const hit = deal\((\{[^}]*\})\);)/, (m, a, b2, o) => `${a}deal(${o}); ${b2}`]] },
  pace: { check: 'c', what: 'a wait of 0.5 s added after every act of hers', patches: [[/idleFor = flight\.on \? Math\.min\(idle, \.05\) : comboQ\.length \? \.05 : Math\.min\(idle, \.14\) \* \(\.55 \+ \.45 \* life \/ lifeMax\);/, (m) => `idleFor = (${m.slice('idleFor = '.length, -1)}) + .5;`]] },
  dodge: { check: 'd', what: 'a tell shortened: her volta sets off 0.28 s sooner after its aim is set and flies 20 times faster, so a run at the beat no longer escapes it', patches: [[/(volta: \{\s*gather: \.42,\s*rise: \.22,\s*high: 3,\s*more: \.8,\s*top: 3\.8,\s*throw: )\.3,/, (m, a) => `${a}.02,`], [/(from: 2\.5,\s*speed: )18,(\s*least: )\.26,(\s*near: 4,\s*far: 24,\s*R: 3,)/, (m, a, b2, c) => `${a}360,${b2}.02,${c}`]] },
  limbs: { check: 'e', what: 'a roll flip: the pole of her right elbow thrown to the other side in every frame of the cut of her claws (bend x and z negated)', patches: [[/(const k = snapD, damp = 2 \* k \* \.8,[\s\S]*?spring\(P\[arm\]\.bend, PV\[arm\]\.bend, W\[arm\]\.bend \?\? \[\s*0,\s*-\.3,\s*-1\s*\]\);)/, (m) => `${m}\n\t\t\tif (act?.kind === "claws" && act.stage === "cut" && arm === "armR") { P[arm].bend[0] = -P[arm].bend[0]; P[arm].bend[2] = -P[arm].bend[2]; }`]] },
};
function serveWith(root, patches, port) {
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
  const hits = new Set();
  const srv = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = normalize(join(root, path)); if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
    const ext = extname(file).toLowerCase();
    if (ext === '.js' && patches.length) {
      let text = readFileText(file), changed = false;
      for (const [a, b2] of patches) if (typeof a === 'string' ? text.includes(a) : a.test(text)) { text = text.replace(a, b2); hits.add(String(a).slice(0, 50)); changed = true; }
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' }); res.end(changed ? text : text); return;
    }
    res.writeHead(200, { 'Content-Type': types[ext] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }); createReadStream(file).pipe(res);
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok({ srv, hits })));
}
import { readFileSync } from 'node:fs';
const readFileText = (f) => readFileSync(f, 'utf8');

// ---------------------------------------------------------------- main
const log = (s) => console.log(s);
async function runChecks(base, other) {
  // (a, e, b and d at once: they run on a stopped clock and need no quiet; the pace, real or not, is taken alone after them)
  const jobs = [];
  if (want('a') || want('e')) jobs.push(() => checkStages(base, other).then(([a, e]) => [...(want('a') ? [a] : []), ...(want('e') ? [e] : [])]));
  if (want('b')) jobs.push(() => checkFoes(base).then((r) => [r]));
  if (want('d')) jobs.push(() => checkDodge(base, other).then((r) => [r]));
  const out = has('serial') ? [] : (await Promise.all(jobs.map((j) => j()))).flat();
  if (has('serial')) for (const j of jobs) out.push(...(await j()));
  if (want('c')) out.push(await checkPace(base, other));
  return out.sort((x, y) => x.id.localeCompare(y.id));
}
const NAME = { a: 'STAGES (a)', b: 'FOES (b)', c: 'PACE (c)', d: 'DODGE (d)', e: 'LIMBS (e)' };
function report(results, base, other) {
  let bad = 0;
  log(`boss-guard ${boss}${quick ? ' --quick' : ''} on ${base}${other ? ` against ${other}` : ' (no --against: a, c and d only look at themselves)'}`);
  for (const r of results) {
    log(`${r.bad.length ? 'WRONG' : 'ok   '} ${NAME[r.id]}: looked at ${Math.round(r.looked)} ${r.id === 'a' ? 'stages and judged blows' : r.id === 'b' ? 'frames of her against Mahoraga' : r.id === 'c' ? 'frames' : r.id === 'd' ? 'runs' : 'frames of limbs'}`);
    for (const l of r.lines) log(l);
    for (const x of r.bad) log(`   WRONG ${x}`);
    bad += r.bad.length;
  }
  return bad;
}

if (selfTest) {
  const names = selfTest === 'all' ? Object.keys(PLANTS) : selfTest.split(',');
  const root = resolve(dist);
  if (!existsSync(join(root, 'index.html'))) { log(`self-test: no build in ${root} (--dist)`); process.exit(2); }
  let blind = 0, caught = 0;
  const port = Number(val('port', 5700));
  for (const [i, nm] of names.entries()) {
    const plant = PLANTS[nm]; if (!plant) { log(`self-test: no plant called ${nm}: ${Object.keys(PLANTS).join(', ')}`); process.exit(2); }
    const { srv, hits } = await serveWith(root, plant.patches, port + i);
    const base = `http://127.0.0.1:${port + i}/`, clean = norm(url);
    Object.assign(globalThis, {});
    if (plant.check === 'c') { stepped = true; secsC = 40; runsN = 3; phaseAsk = '1'; }
    if (plant.check === 'd') dodgeOnly.push('volta');
    if (plant.check === 'e') { phaseAsk = '1'; if (!actsAsk.length) actsAsk.push('claws'); }
    only.length = 0; only.push(plant.check); if (plant.check === 'a') only.push('e');
    const res = await runChecks(base, ['a', 'c', 'd', 'e'].includes(plant.check) ? clean : null);
    srv.close();
    if (!hits.size) { log(`BLIND   self-test ${nm}: the patch did not match the script (hits 0): the planted fault was never planted`); blind++; continue; }
    if (has('verbose')) res.forEach((r) => r.lines.forEach((l) => log(l)));
    const mine = res.filter((r) => r.id === plant.check || (plant.check === 'a' && r.id === 'e')).flatMap((r) => r.bad);
    if (mine.length) { caught++; log(`WRONG   self-test ${nm}: planted: ${plant.what}`); mine.slice(0, 6).forEach((x) => log(`   named: ${x}`)); }
    else { blind++; log(`BLIND   self-test ${nm}: planted ${plant.what}: the guard said nothing: it cannot fail here`); }
  }
  log(errors.length ? `ERRORS:\n${[...new Set(errors)].slice(0, 6).join('\n')}` : 'no errors on the page');
  if (browser) await browser.close();
  log(blind ? `SELF-TEST BLIND: ${blind} of ${names.length} planted faults not seen` : `SELF-TEST: all ${caught} planted faults seen and named (exit 1 = caught)`);
  process.exit(blind ? 3 : 1);
}

const t0 = Date.now();
const results = await runChecks(norm(url), against ? norm(against) : null);
const bad = report(results, norm(url), against ? norm(against) : null);
if (jsonOut) { mkdirSync(resolve(jsonOut, '..'), { recursive: true }); writeFileSync(jsonOut, JSON.stringify(results.map((r) => ({ id: r.id, bad: r.bad, lines: r.lines, looked: r.looked })), null, 1)); }
log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
if (errors.length) log('(errors of the page are reported but do not by themselves fail a check)');
log(`${bad ? 'WRONG' : 'ok'}: ${results.length} checks (${results.map((r) => r.id).join(', ')}), ${bad} faults, ${Math.round((Date.now() - t0) / 1000)} s`);
if (browser) await browser.close();
process.exit(bad ? 1 : 0);
