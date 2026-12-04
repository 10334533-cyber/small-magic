// Films for a reel of what is new (headless, a still to every frame: shots/<out>/f_NNNNN.jpg, and events.txt beside
// them: when each thing begins, in the film's own seconds). One scene to a run:
//   spells   a tornado, a singularity and the Explosion on Mahoraga, each doing to his body what it does
//   zenith   the sun made over the staff, whoever cast it carried up, thrown, come down on him
//   doom     the red hole opened over him, and shut
//   fight    Mahoraga, four things half learned, without let-up: whoever plays goes round him
//   wflip    the world-cutting slash thrown from the air as he goes over: its line shown, and stepped out of
//   wlevel   the level one: its line shown, and jumped
//   rival    the rival in red, casting; brought low, it calls Mahoraga to its side
//   sky      Sky Manipulation: the rival's sun taken out of the air and sent back at it
//   ansel    Mahoraga and Brother Ansel, each against the other
//   node tools/update-film.mjs --scene zenith [--url http://127.0.0.1:5550/] [--rate 60] [--w 1920 --h 1080] [--out up-zenith] [--secs n]
import { chromium } from 'playwright-core';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const scene = val('scene', 'zenith'), url = val('url', 'http://127.0.0.1:5550/'), rate = Number(val('rate', '60')), W = Number(val('w', '1920')), H = Number(val('h', '1080')), most = Number(val('secs', '40'));
const out = `shots/${val('out', `up-${scene}`)}`; rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const versus = scene === 'rival' || scene === 'sky';
const b = await chromium.launch({ executablePath: process.env.CHROME, headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
const errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)));
await p.addInitScript(() => { try { localStorage.removeItem('small-magic.mahoraga'); localStorage.removeItem('grimoire.bar'); } catch { /* */ } });
await p.goto(`${url}?capture&nopad&nosound${scene === 'sky' ? '' : '&shot'}${versus ? '&sandbox=1&mode=rival&map=meadow' : ''}`);
await p.waitForFunction((s) => window.lab?.ready && window.lab.mahoraga?.ready && (s !== 'ansel' || window.lab.briar?.ready), scene, { timeout: 400000 });
// (nothing written over the view but the film's own black bars; and, where a spell says what it is doing, that)
await p.addStyleTag({ content: `body > *:not(#view):not(#film)${scene === 'sky' ? ':not(#skyui)' : ''} { display: none !important; }` });
await p.evaluate(({ rate, scene }) => {
  const L = window.lab, T = L.THREE, M = L.mahoraga.wild, dt = 1 / rate;
  const S = window.__S = { t: 0, log: [], done: false, eye: null, tgt: null, once: {} };
  const V = (x, y, z) => new T.Vector3(x, y, z), ground = (x, z) => L.world.ground(x, z);
  const say = (what) => S.log.push(`${S.t.toFixed(2)}:${what}`);
  /** Once, when the film has come to `time`. */
  const at = (time, key, fn) => { if (S.t >= time && S.once[key] === undefined) { S.once[key] = S.t; say(key); fn(); } };
  /** Once, the first time `cond` holds; says how long ago that was (s), or -1. */
  const first = (key, cond, fn) => { if (S.once[key] === undefined && cond) { S.once[key] = S.t; say(key); fn?.(); } return S.once[key] === undefined ? -1 : S.t - S.once[key]; };
  const you = () => L.walker.feet, him = () => L.mahoraga.entity.pos;
  const pick = (key) => L.spells.select(L.SPELLS.findIndex((s) => s.key === key));
  /** They look at p (and up or down to it). */
  const lookAt = (p) => { const y = you(), d = Math.hypot(p.x - y.x, p.z - y.z); L.walker.yaw = Math.atan2(p.x - y.x, p.z - y.z); L.walker.pitch = Math.max(-1.2, Math.min(1.2, Math.atan2(y.y + 1.66 - p.y, d))); };
  /** The eye, eased to where the scene wants it; or their own (`own`). */
  const look = (e, g, ease = 4) => {
    e.y = Math.max(e.y, ground(e.x, e.z) + 0.6);
    if (!S.eye) { S.eye = e.clone(); S.tgt = g.clone(); } else { S.eye.lerp(e, Math.min(1, dt * ease)); S.tgt.lerp(g, Math.min(1, dt * ease)); }
    L.view(S.eye.toArray(), S.tgt.toArray());
  };
  const own = () => { S.eye = null; L.view(); };
  /** Where to stand `far` from c: ground as level with its as there is about, nothing built there nor between. */
  const spot = (c, far) => {
    const g0 = ground(c.x, c.z); let best = null;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, x = c.x + Math.sin(a) * far, z = c.z + Math.cos(a) * far;
      let d = Math.abs(ground(x, z) - g0);
      for (let q = 1; q <= 8; q++) { const px = c.x + Math.sin(a) * far * q / 8, pz = c.z + Math.cos(a) * far * q / 8, gy = ground(px, pz); d = Math.max(d, Math.abs(gy - g0)); if (q > 1 && L.ruin?.touches?.(V(px, gy + 1.6, pz), 3)) d += 20; }
      if (!best || d < best.d) best = { x, z, d };
    }
    return best;
  };
  /** Whether the eye at e sees g: no ground, nothing built and no tree between. */
  const sees = (e, g) => {
    for (let q = 1; q < 12; q++) { const u = q / 12, x = g.x + (e.x - g.x) * u, y = g.y + (e.y - g.y) * u, z = g.z + (e.z - g.z) * u; if (ground(x, z) > y - 1) return false; if (L.ruin?.touches?.(V(x, y, z), 1)) return false; if (L.world.trees.some((t, k) => k && !t.gone && Math.hypot(t.x - x, t.z - z) < 3.2 && y < t.y + (t.h ?? 7) + 1)) return false; }
    return true;
  };
  /** An eye going slowly round `to`, so far off and so high, that sees it: the next place round that does. */
  const orbit = (to, R, up, speed = 0.22) => {
    let e = null;
    for (let k = 0; k < 12 && !e; k++) {
      const a = 0.9 + S.t * speed + (S.turned ?? 0) + k * 0.5, x = to.x + Math.sin(a) * R, z = to.z + Math.cos(a) * R, c = V(x, Math.max(to.y, ground(x, z)) + up, z);
      if (sees(c, to)) { e = c; if (k) S.turned = (S.turned ?? 0) + k * 0.5; }
    }
    look(e ?? V(to.x, to.y + R, to.z + 4), to, 3.2);
  };
  /** An eye beside the two of them, off to whichever side sees them, so far and so high. */
  const beside = (a, b, far, up, ease = 3) => {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, dx = b.x - a.x, dz = b.z - a.z, dl = Math.hypot(dx, dz) || 1, g = V(mx, Math.max(ground(mx, mz), (a.y + b.y) / 2) + 2.6, mz);
    S.side ??= [1, -1].find((sd) => sees(V(mx - (dz / dl) * far * sd, g.y + up, mz + (dx / dl) * far * sd), g)) ?? 1;
    look(V(mx - (dz / dl) * far * S.side, g.y + up, mz + (dx / dl) * far * S.side), g, ease);
  };
  /** Mahoraga called, standing; whoever plays `far` from him, on ground as level with his as there is about. */
  const boss = (far, still = true) => {
    L.summoner?.clear?.(); L.walker.place(10, 45 + far, Math.PI); M.trial({ x: 10, z: 45 }, 0); L.step(dt, Math.round(rate * 0.7)); M.still = true; L.step(dt, Math.round(rate * 3));
    const m = him(), g0 = ground(m.x, m.z); let best = null;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, x = m.x + Math.sin(a) * far, z = m.z + Math.cos(a) * far;
      let d = Math.abs(ground(x, z) - g0); for (let q = 1; q < 6; q++) d = Math.max(d, Math.abs(ground(m.x + Math.sin(a) * far * q / 6, m.z + Math.cos(a) * far * q / 6) - g0));
      if (L.ruin?.touches?.(V(x, ground(x, z) + 1, z), 2.5)) d += 9;
      if (!best || d < best.d) best = { x, z, d };
    }
    L.walker.place(best.x, best.z, Math.atan2(m.x - best.x, m.z - best.z)); L.step(dt, 10); M.still = still;
  };
  /** The way from him to them, level (f), and across it (s). */
  const ways = () => { const y = you(), m = him(), dx = y.x - m.x, dz = y.z - m.z, d = Math.hypot(dx, dz) || 1; return { y, m, d, fx: dx / d, fz: dz / d, sx: -dz / d, sz: dx / d }; };
  const whole = () => { const P = L.summoner; if (P && P.life < 0.45 * P.most && !P.held && !P.felled) { const k = P.most; P.clear(); P.most = k; } };

  const SCENES = {
    spells: {
      init() { boss(30); },
      tick() {
        const m = him(), S2 = L.spells;
        at(0.5, 'tornado', () => S2.twister.begin(V(m.x + 1.2, m.y, m.z)));
        at(5.4, 'tornado-off', () => S2.twister.release());
        at(7.4, 'singularity', () => S2.hole.begin(V(m.x - 5, m.y, m.z), L.camera.position));
        at(13.0, 'singularity-off', () => S2.hole.release());
        at(15.2, 'explosion', () => { S2.blast.begin(him().clone()); S.gather = true; });
        if (S.gather && S2.blast.gather(dt)) { S.gather = false; S2.blast.fire(); S.once.boom = S.t; say('boom'); }
        if (S.t < 7.2) look(V(m.x + 6, m.y + 3.6, m.z + 12.5), V(m.x, m.y + 3.6, m.z), 3);
        else if (S.t < 14.8) look(V(m.x + 6, m.y + 4, m.z + 15), V(m.x - 2.5, m.y + 5.5, m.z), 3);
        else look(V(m.x + 13, m.y + 7, m.z + 28), V(m.x, m.y + 5, m.z), 2.5);
        if (S.once.boom !== undefined && S.t > S.once.boom + 5) S.done = true;
      },
    },
    zenith: {
      init() { boss(38); pick('zenith'); },
      tick() {
        const { m, sx, sz, fx, fz } = ways(), z = L.zenith, ph = z.phase;
        at(0.6, 'press', () => L.spells.press());
        if (S.once.thrown === undefined) {
          lookAt(V(m.x, m.y + 2.5, m.z)); own();
          first('aloft', ph === 'aloft');
          if (S.once.aloft !== undefined && (z.state.big >= 0.9 || S.t - S.once.aloft > 7)) first('thrown', true, () => { z.aim.set(m.x, m.y, m.z); z.release(); L.spells.release(); });
        } else {
          // (from beside him and off a way, the sun coming down the sky to him)
          look(V(m.x + sx * 50 + fx * 22, m.y + 13, m.z + sz * 50 + fz * 22), V(m.x, m.y + 8, m.z), 3);
          const since = first('landed', ph === 'after');
          if (since > 5.5 || S.t - S.once.thrown > 12) S.done = true;
        }
      },
    },
    doom: {
      init() { boss(44); },
      tick() {
        const { y, m, sx, sz, fx, fz } = ways(), D = L.doom;
        at(0.7, 'open', () => D.begin(V(m.x, m.y, m.z)));
        if (S.once.open !== undefined && S.once.shut === undefined) D.hold(dt);
        at(7.2, 'shut', () => D.release());
        const c = D.phase !== 'idle' ? D.centre : V(m.x, m.y + 30, m.z);
        look(V(m.x + fx * 30 + sx * 9, m.y + 3.2, m.z + fz * 30 + sz * 9), V((m.x + c.x) / 2, m.y + 3 + (c.y - m.y - 3) * 0.55, (m.z + c.z) / 2), 2.5);
        if (S.t > 12) S.done = true;
      },
    },
    fight: {
      init() { boss(11, false); const A = L.mahoraga.entity.adaptation; A.teach('fire', 3); A.teach('cold', 3); A.teach('wind', 2); A.teach('slash', 2); },
      tick() {
        const P = L.summoner, w = you(), tr = M.trace; whole();
        // (round him at a run, eight or nine metres off, turning back every few seconds; unless they are held, thrown or down)
        if (L.walker.grounded && !P.locked) {
          const dx = w.x - tr.x, dz = w.z - tr.z, r = Math.hypot(dx, dz) || 1, way = Math.sin(S.t * 0.55) > 0 ? 1 : -1, pull = (8.5 - r) * 1.2 * dt;
          w.x += (-dz / r) * way * 5.2 * dt + (dx / r) * pull; w.z += (dx / r) * way * 5.2 * dt + (dz / r) * pull; L.walker.yaw = Math.atan2(tr.x - w.x, tr.z - w.z);
        }
        const dx = w.x - tr.x, dz = w.z - tr.z, far = Math.hypot(dx, dz);
        orbit(V(w.x - dx * 0.58, (w.y + 1.6) * 0.45 + (tr.y + 3.2) * 0.55, w.z - dz * 0.58), Math.max(10, Math.min(19, far * 0.7 + 8)), 4.5);
        const act = tr.act || '-'; if (act !== S.was) { S.was = act; if (act !== '-') say(act); }
      },
    },
    open: {
      init() { boss(15, false); },
      tick() {
        const { m } = ways(), D = L.spells.domain; whole();
        lookAt(V(m.x, M.trace.y + 2.8, m.z)); own();
        at(0.7, 'cast', () => D.cast('open', you().clone()));
        const ph = D.phase; if (ph !== S.ph) { S.ph = ph; say('domain ' + ph); }
        if (S.once.cast !== undefined && ph === 'idle' && S.t > 3) first('over', true);
        if (S.once.over !== undefined && S.t - S.once.over > 1.2) S.done = true;
      },
    },
    flit: {
      init() { boss(20); const A = L.mahoraga.entity.adaptation; A.teach('fire', 3); A.teach('cold', 3); S.m0 = him().clone(); },
      tick() {
        const { y, m } = ways(); whole();
        beside(S.m0, V(y.x, y.y, y.z), 12.5, 3.2);
        lookAt(V(m.x, m.y + 2.8, m.z));
        at(0.9, 'blink', () => M.force('blink'));
        at(3.4, 'blink2', () => { M.still = false; });
        if (S.t > 7.5) S.done = true;
        const act = M.trace.act || '-'; if (act !== S.was) { S.was = act; if (act !== '-') say(act); }
      },
    },
    airtp: {
      init() { boss(22); const A = L.mahoraga.entity.adaptation; A.teach('fire', 3); A.teach('cold', 3); },
      tick() {
        const { y, m } = ways(); whole();
        lookAt(V(m.x, M.trace.y + 2.6, m.z)); own();
        at(0.9, 'skyrush', () => M.force('skyrush'));
        if (S.t > 6.5) S.done = true;
        const act = (M.trace.act || '-') + ' ' + (M.trace.st || ''); if (act !== S.was) { S.was = act; say(act); }
      },
    },
    wflip: {
      init() { boss(9); },
      tick() {
        const { y, m, sx, sz } = ways(), a = M.cutAim;
        at(1.0, 'flip', () => M.force('flip', { N: 3 }));
        lookAt(V(m.x, M.trace.y + 3, m.z)); own();
        // (its line settled: a quarter of a second, and they run out from under it, across it)
        const since = first('settled', a.on && a.set && a.tilted, () => { S.sx = sx; S.sz = sz; });
        if (since > 0.25 && since < 0.75 && L.walker.grounded) { y.x += S.sx * 6.6 * dt; y.z += S.sz * 6.6 * dt; }
        const after = first('cut', S.once.settled !== undefined && !a.on);
        if (after > 3.2 || S.t > 14) S.done = true;
      },
    },
    wlevel: {
      init() { boss(17); },
      tick() {
        const { m } = ways(), a = M.cutAim;
        at(0.8, 'worldcut', () => M.force('worldcut'));
        lookAt(V(m.x, m.y + 2.6, m.z)); own();
        const since = first('settled', a.on && a.set && !a.tilted);
        if (since > 0.27) first('jump', true, () => { const w = L.walker; w.vel.y = 4.6; w.grounded = false; w.air = 0; });
        const after = first('cut', S.once.settled !== undefined && !a.on);
        if (after > 3.4 || S.t > 12) S.done = true;
      },
    },
    rival: {
      init() { const R = L.rival; R.dummy = false; L.life.dummy = false; L.life.harm = true; L.step(dt, 20); const f = R.feet, at = spot(f, 13); L.walker.place(at.x, at.z, Math.atan2(f.x - at.x, f.z - at.z)); L.step(dt, 10); R.training = { mode: 'still', spell: 'fire', every: 1.3 }; },
      tick() {
        const R = L.rival, f = R.feet;
        lookAt(V(f.x, f.y + 1.3, f.z));
        { const y = you(), fv = V(f.x, f.y + 1.3, f.z), dx = y.x - f.x, dz = y.z - f.z, d = Math.hypot(dx, dz) || 1, at = (sd, k = 1) => V(f.x + (dx / d) * 3.2 * k - (dz / d) * 3.4 * sd * k, f.y + 1.7, f.z + (dz / d) * 3.2 * k + (dx / d) * 3.4 * sd * k);
          S.sd ??= [1, -1].find((sd) => sees(at(sd), fv)) ?? 1;
          if (M.phase === 'fight' && L.mahoraga.entity.alive) { const m = him(); look(at(S.sd, 2.6).setY(f.y + 2.8), V(f.x + (m.x - f.x) * 0.45, (f.y + m.y) / 2 + 2.4, f.z + (m.z - f.z) * 0.45), 2.5); }
          else look(at(S.sd), fv, 3); }
        // (its staff's spells, one after another; then, brought low, it calls him to its side, and stands back)
        const turn = ['fire', 'zoltraak', 'wind', 'earth'][Math.floor(S.t / 2.2) % 4];
        if (R.training && R.training.spell !== turn) { R.training = { mode: 'still', spell: turn, every: 1.3 }; say('it casts ' + turn); }
        at(6.5, 'low', () => { R.training = null; L.life.hurt('rival', 50, 'film', 0); });
        const ph = M.phase; if (ph !== S.ph) { S.ph = ph; say('mahoraga ' + ph); }
        if (L.life.hp('you') < 40) L.life.heal?.('you', 100);
        const since = first('fight', ph === 'fight');
        if (since > 7 || S.t > 34) S.done = true;
        if (S.t % 1 < dt) say(`it is ${Math.hypot(f.x - you().x, f.z - you().z).toFixed(0)} m from them`);
      },
    },
    sky: {
      init() { const R = L.rival; R.dummy = false; L.life.dummy = false; L.life.harm = true; L.step(dt, 20); const f = R.feet, at = spot(f, 22); L.walker.place(at.x, at.z, Math.atan2(f.x - at.x, f.z - at.z)); L.step(dt, 10); R.training = { mode: 'still', spell: 'fire', every: 0.6 }; pick('sky'); },
      tick() {
        const R = L.rival, f = R.feet, Sk = L.spells.sky, w = you();
        const held = S.once.grab !== undefined ? S.t - S.once.grab : -1, sent = S.once.send !== undefined ? S.t - S.once.send : -1;
        // (the sky over it taken; its fire, thrown at them, caught as it comes; then drawn aside a little, and let go)
        if (sent < 0) { lookAt(V(f.x, f.y + 3, f.z)); if (S.once.four !== undefined) { const u = Math.min(1, (S.t - S.once.four) / 0.9); L.walker.yaw += 0.42 * u; L.walker.pitch -= 0.05 * u; } }
        else lookAt(V(f.x, f.y + 1.3, f.z));
        own();
        at(1.6, 'grab', () => L.spells.press());
        if (held > 0) { const n = Sk.holding.shots; if (n !== S.n) { S.n = n; say('holds ' + n); } first('four', n >= 4 || held > 4.5); }
        if (S.once.four !== undefined && S.t - S.once.four > 1.1) first('send', true, () => { R.training = null; L.spells.release(); });
        const hp = L.life.hp('rival'); if (hp !== S.hp) { S.hp = hp; say('rival ' + hp.toFixed(0)); }
        if (sent > 4.5 || S.t > 20) S.done = true;
      },
    },
    ansel: {
      init() {
        L.summoner.clear(); L.walker.place(10, 120, Math.PI); M.trial({ x: 4, z: 30 }, 0);
        L.briar.skip(V(18, ground(18, 30), 30), V(4, 0, 30)); L.step(dt, 5);
      },
      tick() {
        const m = him(), a = L.briar.entity.pos, far = Math.hypot(m.x - a.x, m.z - a.z);
        orbit(V((m.x + a.x) / 2, (m.y + a.y) / 2 + 3, (m.z + a.z) / 2), Math.max(11, Math.min(22, far * 0.75 + 9)), 5, 0.2);
        const act = (M.trace.act || '-'); if (act !== S.was) { S.was = act; if (act !== '-') say(act); }
      },
    },
  };
  const sc = SCENES[scene]; sc.init(); say('begin');
  window.__frame = () => { sc.tick(); L.step(dt, 1); S.t += dt; };
}, { rate, scene });
let n = 0;
for (;;) {
  const s = await p.evaluate(() => { window.__frame(); const S = window.__S; return { done: S.done, t: S.t, log: S.log }; });
  await p.screenshot({ path: `${out}/f_${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 92 });
  if (n % 300 === 0) { console.log(`${n} pictures | ${s.t.toFixed(1)} s`); writeFileSync(`${out}/events.txt`, s.log.join('\n') + '\n'); }
  if (s.done || s.t > most) { writeFileSync(`${out}/events.txt`, s.log.join('\n') + '\n'); break; }
}
console.log(`${out}: ${n} pictures at ${rate} to the second${errors.length ? ` | ERRORS: ${[...new Set(errors)].join(' ; ')}` : ' | no errors'}`);
await b.close();
