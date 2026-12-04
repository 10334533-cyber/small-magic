// The Divine General's mind: what he does next, and, more of the time, that he does nothing yet.
//
// He is not a runner nor a boxer. He stands, and looks; he walks, slowly, straight at whoever he is after; and then, all
// at once, he is on them, and after it he is planted a while and may be struck. Nothing is begun at a thing that will not
// be there when it lands. What he has not been hurt by he does nothing about; what he has, he guards against, then cuts
// aside, then walks through, and whoever cast it is punished for it.
//
// There is nothing here of how he looks or where anything is drawn: it is told what he senses (`senses`, one object kept
// and filled again) and answers with what to begin, so that it can be tried alone (tools/mahoraga-mind-test.mjs).
//
//   update(dt, senses)  each frame; answers an order ({ move, side, second, drawn }, kept and used again), or null
//   began(move), ended(move, hit)   told as each thing he does begins and is over
//   mend(full), punish(kind), plantFor(s), aborts(move, u, dist)
//
//   follow(move, hit, senses, n)   part-way through a blow: what it runs on into, if anything (his strings)
//
// His blows run on into one another: a cut comes back as a backhand, a backhand goes over into a chop, or under into a
// rising cut that takes whoever it finds off the ground, and then he is up after them. The more he has learned and the
// more he is hurt, the longer the string; and each blow of it is quicker than the one before (mahoraga.js).
//
// States: stalk, approach, commit, recover, read, guard, punish, mend.

/** How fast he walks (m/s), always; how near he comes. */
export const WALK = 2.9, NEAR = 3.4;
/** What each thing he does needs: when it lands (s), how far it reaches (m; and how near is too near for it, `near`), how squarely he must face, how far through it (0 to 1) it can still be held back, and how long he is planted after. */
export const MOVES = {
  swing: { at: 0.68, reach: 5.2, near: 2.2, arc: 0.6, commit: 0.36, plant: 0.35 },
  chop: { at: 1.0, reach: 5.3, near: 2.4, arc: 0.45, commit: 0.4, plant: 0.25 },
  punch: { at: 0.53, reach: 4.5, arc: 0.55, commit: 0.34, plant: 0.3, left: true },
  stomp: { at: 0.65, reach: 8, arc: 9, commit: 0.4, plant: 0.35 },
  grab: { at: 0.66, reach: 4.6, arc: 0.4, commit: 0.24, plant: 0.1, left: true },
  throw: { at: 1.6, reach: 70, arc: 9, commit: 0, plant: 0.4, left: true },
  worldcut: { at: 1.5, reach: 120, arc: 9, commit: 0, plant: 0.6 },
  // (the cut come back the other way; all the way round him; a thrust, driven a long way; a cut up off the ground, that
  // takes them into the air; and, once he has learned something of the Cleave, a cut thrown along the ground)
  backhand: { at: 0.42, reach: 5.3, near: 1.8, arc: 0.8, commit: 0.2, plant: 0.3 },
  whirl: { at: 0.75, reach: 5.6, arc: 9, commit: 0.3, plant: 0.5 },
  lunge: { at: 0.6, reach: 10.5, near: 4.4, arc: 0.6, commit: 0.3, plant: 0.45 },
  rise: { at: 0.55, reach: 4.9, near: 1.6, arc: 0.55, commit: 0.3, plant: 0.4 },
  wave: { at: 0.55, reach: 50, near: 8, arc: 0.5, commit: 0.3, plant: 0.3 },
  // (his foot, driven into them: it sends them a long way)
  // (two things learned to their end: he is somewhere else, of a sudden; and goes over in the air, throwing cuts as he goes)
  blink: { at: 0.2, reach: 70, arc: 9, commit: 0, plant: 0.1 },
  flip: { at: 0.45, reach: 44, near: 3, arc: 1.3, commit: 0, plant: 0.12 },
  kick: { at: 0.5, reach: 4.4, arc: 0.5, commit: 0.3, plant: 0.4 },
};
/** What each blow may run on into. */
const FOLLOWS = { swing: ['backhand', 'backhand', 'rise', 'kick'], backhand: ['chop', 'rise', 'whirl', 'swing', 'kick'], punch: ['rise', 'backhand', 'swing', 'kick'], lunge: ['backhand', 'whirl', 'rise'], rise: ['chop', 'backhand'], kick: ['lunge'] };
/** How far a burst carries him at most; how long he must be planted after one (with whatever he struck at the end of it). */
/** (`drawn`: the blade is drawn back as he comes, so much of the cut (s) done with when he is there: to back away from him is not enough. `step`: how far he drives on into it, m.) */
export const BURST = { far: 12, least: 2.6, coil: 0.35, takes: 0.5, plant: 0.8, every: 2.5, drawn: 0.4, step: 1.4 };
const LEAP_FROM = 18, ENRAGED = 0.65, MEND = 1.2, MEND_EVERY = 5, PUNISH_EVERY = 5;

export const createSenses = () => ({
  any: false, player: false, general: false, dist: 0, face: 0, up: 0, tx: 0, tz: 0, vx: 0, vz: 0, flying: false,
  casting: false, fleeing: false, hidden: false, threat: null, threatLevel: 0, threatIn: 9, hurt: 0, learned: 0, slash: 0, armOff: false, busy: false, tamed: false, nearOwn: false,
});

export function createMind({ random = Math.random } = {}) {
  let relentless = false;
  const cool = { burst: 1.5, leap: 3, throw: 9, stomp: 0, grab: 6, guard: 0, cut: 6, parry: 0, dodge: 0, lunge: 2, whirl: 2, rise: 3, wave: 4, blink: 2, flip: 3 };
  const order = { move: '', side: 1, second: false, drawn: 0 };
  let state = 'stalk', think = 0, plant = 0, read = 0, mending = 0, full = false, mendWait = 0, struck = 0, most = 1, waiting = 0, punishing = 0, punishWait = 0, punishKind = '', burstNext = false, dealt = null, last = '', held = 0;
  const recent = ['', ''];
  const give = (move, side = 1, second = false) => { order.move = move; order.side = side; order.second = second; order.drawn = 0; return order; };
  /** How far off whoever he is after will be, in so many seconds, if they go on as they are. */
  const distAt = (s, T) => Math.hypot(s.tx + s.vx * T, s.tz + s.vz * T);
  const lands = (move, s, drawn = 0, step = 0) => {
    const m = MOVES[move];
    if (m.left && s.armOff) return false;
    return s.face < m.arc && s.dist < m.reach + 1.5 && distAt(s, m.at - drawn) < m.reach + step && (s.general || distAt(s, m.at - drawn) > (m.near ?? 0));
  };
  /** Which blow, of those that would land, and not the last again if there is another. */
  function blow(s, list) {
    for (const again of [false, true]) {
      let n = 0, pick = '';
      for (const m of list) { if ((m === last && !again) || (m === 'stomp' && cool.stomp > 0) || (m === 'rise' && cool.rise > 0) || !lands(m, s)) continue; n++; if (random() * n < 1) pick = m; }
      if (pick) return pick;
    }
    return '';
  }
  const pause = (s) => {
    const rage = s.hurt > ENRAGED, bold = Math.min(1, s.learned / 16 + s.hurt * 0.5);
    return (rage ? 0.35 + 0.3 * random() : (0.7 + 0.5 * random()) * (1 - 0.4 * bold)) * (s.general ? 0.5 : 1) * (s.tamed ? 1.3 : 1);
  };
  function decide(s) {
    if (!s.any) { state = 'stalk'; return null; }
    // what is coming at him, once he has been shown it: once for each
    if (s.threat && s.threat !== dealt && s.threatLevel > 0 && s.threatLevel < 4 && s.threatIn < 0.75 && plant <= 0) {
      if (cool.guard <= 0 && (s.threatLevel >= 3 || random() < 0.65 || mending > 0)) { dealt = s.threat; state = 'guard'; return give('guard'); }
      if (mending <= 0 && cool.dodge <= 0) { dealt = s.threat; return give('dodge', random() < 0.5 ? -1 : 1); }
    }
    if (mending > 0 && full) { state = 'mend'; return null; }
    if (plant > 0) { state = 'recover'; return null; }
    const punished = punishing > 0;
    if (mending > 0) { state = 'approach'; return null; }
    if (read > 0 && !punished && !burstNext) { state = 'read'; return null; }
    // out of a burst: one blow, and planted
    if (burstNext) {
      burstNext = false;
      const m = s.up < 2 && !s.fleeing && random() < 0.4 ? blow(s, s.player && cool.grab <= 0 ? ['punch', 'grab'] : ['punch']) : '';
      if (m) return give(m);
      if (s.up < 2.5 && lands('swing', s, BURST.drawn, BURST.step)) { const o = give('swing'); o.drawn = BURST.drawn; return o; }
      plant = BURST.plant; state = 'recover';
      return null;
    }
    // (to where they will be when he gets there, if that is not too far for him)
    const canBurst = cool.burst <= 0 && s.up < 2.5 && s.dist > NEAR + BURST.least && Math.max(s.dist, distAt(s, BURST.coil + BURST.takes)) < NEAR + BURST.far + 1.2 && s.face < 0.6;
    if (punished) {
      state = 'punish';
      if (punishKind === 'slash' && s.slash >= 4 && cool.cut <= 0 && s.dist < MOVES.worldcut.reach) { punishing = 0; cool.cut = 20; return give('worldcut'); }
      const m = s.up < 2 ? blow(s, s.player && cool.grab <= 0 && !s.armOff ? ['grab', 'swing'] : ['swing']) : '';
      if (m) { punishing = 0; return give(m); }
      if (canBurst) { punishing = 0; return give('burst'); }
    }
    // (the Cleave learned to its end: he turns it on the world of his own accord, from as far off as he likes)
    if (!s.tamed && s.slash >= 4 && cool.cut <= 0 && s.dist > 8 && s.dist < MOVES.worldcut.reach && s.face < 1.2 && s.up < 8) { cool.cut = 16; return give('worldcut'); }
    // (two things learned to their end, he is not to be kept off: of a sudden he is beside them; or he goes over in
    // the air, back from them or on toward them, and throws cuts at them as he turns)
    if (s.awake && !s.tamed && s.up < 8 && !s.nearOwn) {
      // (hardly ever where he was: from a little way off already, and again as soon as a breath has gone by)
      // (and now and then not beside them but over them, in the air, to come down on them)
      if (s.player && s.dist > 5 && s.dist < 34 && cool.leap <= 0 && !s.armOff && random() < 0.3) { cool.leap = 5; return give('skyrush'); }
      if (s.dist > 6.5 && cool.blink <= 0 && !s.armOff) { cool.blink = 2.6 + 1.8 * random(); return give('blink'); }
      if (s.dist > 3.5 && s.dist < MOVES.flip.reach && s.face < 1.3 && cool.flip <= 0 && random() < 0.85) { cool.flip = 2 + 1.6 * random(); return give('flip'); }
    }
    // over his head, or far off: up after them, or the meadow thrown at them
    if (s.up > 3.5) {
      // (whoever plays, he goes up to, and fights there as he does on the ground)
      if (s.player && s.up < 45 && s.dist < 34 && cool.leap <= 0 && !s.nearOwn) { cool.leap = s.awake ? 2.8 : 4.5; return give('skyrush'); }
      if (s.up < 17 && s.dist < LEAP_FROM && cool.leap <= 0 && !s.nearOwn) return give('leap');
      if (cool.throw <= 0 && lands('throw', s)) { cool.throw = 14; return give('throw'); }
      state = 'approach';
      return null;
    }
    if (s.dist > LEAP_FROM) {
      state = 'approach';
      if (s.slash >= 2 && cool.wave <= 0 && !s.hidden && lands('wave', s)) return give('wave');
      if (s.dist > 22 && cool.throw <= 0 && waiting > 2.5 && lands('throw', s)) { cool.throw = 16; return give('throw'); }
      if (cool.leap <= 0 && !s.nearOwn && (waiting > 2 || s.fleeing)) return give('leap');
      return null;
    }
    // they draw something in, or back away, or have kept him off too long: he is on them
    // (nor is going round him keeping off him: whoever runs, he goes after the sooner)
    const moving = Math.hypot(s.vx, s.vz) > 3;
    if (canBurst && (s.casting || s.fleeing || waiting > (s.tamed ? 3.5 : moving ? 1.1 : 2.4))) return give('burst');
    // behind him, or close about his feet: all the way round, or his foot down
    if (s.dist < 5.4 && s.face > 1.1 && !s.nearOwn) {
      if (cool.whirl <= 0) return give('whirl');
      if (s.dist < 4.5 && cool.stomp <= 0) return give('stomp');
    }
    // (a little way off, and before him: the point of the blade, driven at them; or, further, a cut thrown along the ground)
    if (cool.lunge <= 0 && s.up < 2 && lands('lunge', s) && (s.fleeing || moving || random() < 0.45)) return give('lunge');
    if (s.slash >= 2 && cool.wave <= 0 && !s.hidden && s.dist > 9 && lands('wave', s) && random() < 0.5) return give('wave');
    const rises = s.player && cool.rise <= 0 ? ['rise'] : [];
    const m = blow(s, s.player && cool.grab <= 0 && s.dist < 4.6 ? ['swing', 'chop', 'punch', 'grab', 'kick', ...rises] : s.dist < 4.6 ? s.dist < 2.4 ? ['punch', 'stomp', 'swing', 'chop', 'kick', ...rises] : ['swing', 'chop', 'punch', 'kick', ...rises] : ['swing', 'chop']);
    if (m) return give(m);
    if ((s.hidden || s.dist > 5) && s.dist < 7.5 && cool.stomp <= 0 && lands('stomp', s) && !s.nearOwn && (s.hidden || random() < 0.12)) return give('stomp');
    state = s.dist > 26 && !s.fleeing && waiting < 1 ? 'stalk' : 'approach';
    return null;
  }
  const api = {
    cool, recent,
    get state() { return state; },
    /** Whether he may walk now: he is still while he reads them, is planted, guards, or is mended. */
    get walks() { return (state === 'approach' || state === 'punish') && plant <= 0 && (mending <= 0 || !full); },
    /** Whether he may begin something (for whoever begins it for him: a duel with another of him). */
    get ready() { return plant <= 0 && read <= 0 && mending <= 0; },
    get mending() { return mending > 0 && full; },
    get enraged() { return held > ENRAGED; },
    get dealt() { return dealt; },
    /**
     * Without let-up (mahoraga.js: four phenomena learned half way, each): what he waits on between one thing and the
     * next goes by more than twice as fast, the time he stands planted after a blow, the time he spends reading
     * them, and what each of his moves waits before it can be done again; and he makes up his mind twice as often.
     * As Gilgamesh is, once his gates are open: there is no breath between one blow and the next.
     */
    set relentless(v) { relentless = Boolean(v); }, get relentless() { return relentless; },
    update(dt, s) {
      const q = relentless ? 2.4 : 1;
      // (the meadow thrown at them waits as long as it ever did: it is not what he does without let-up)
      for (const k in cool) cool[k] = Math.max(0, cool[k] - dt * (k === 'throw' ? 1 : q));
      const wasMend = mending;
      plant = Math.max(0, plant - dt * q); mending = Math.max(0, mending - dt); mendWait = Math.max(0, mendWait - dt); punishing = Math.max(0, punishing - dt); punishWait = Math.max(0, punishWait - dt);
      // (what he reads, he reads while nothing else holds him)
      if (!s.busy && plant <= 0 && mending <= 0) read = Math.max(0, read - dt * q * (relentless ? 1.5 : 1));
      if (wasMend > 0 && mending <= 0 && full) { punishing = Math.max(punishing, 1.5); read = 0; full = false; }
      held = s.hurt;
      if (s.any && !s.busy && s.dist > 5) waiting += dt; else if (s.dist <= 5) waiting = 0;
      if (s.busy) return null;
      think -= dt;
      if (think > 0) return null;
      think = relentless ? 0.05 : 0.1;
      return decide(s);
    },
    began(move) {
      state = move === 'guard' ? 'guard' : 'commit';
      if (move !== 'guard' && move !== 'dodge' && move !== 'stagger' && move !== 'thrown') last = move;
      if (move === 'burst') { cool.burst = BURST.every * (held > ENRAGED ? 0.67 : 1) + BURST.coil + BURST.takes; waiting = 0; }
      if (move === 'leap') { cool.leap = 6; waiting = 0; }
      if (move === 'guard') cool.guard = 2.5;
      if (move === 'dodge') cool.dodge = 3;
      if (move === 'grab') cool.grab = 9;
      if (move === 'stomp') cool.stomp = 3;
      if (move === 'lunge') cool.lunge = 2.6;
      if (move === 'whirl') cool.whirl = 5;
      if (move === 'rise') cool.rise = 5;
      if (move === 'wave') cool.wave = held > ENRAGED ? 3.5 : 6;
      if (move === 'flip') cool.flip = Math.max(cool.flip, 1.8);
      if (move === 'blink') cool.blink = Math.max(cool.blink, 2.2);
    },
    /**
     * Part-way through a blow: what it runs on into, if anything. `n`: how many he has strung together already (this
     * one is the first: 0). The more he has learned and the more he is hurt, the longer he goes on; one that found
     * nothing is the less likely to be followed.
     */
    follow(move, hit, s, n) {
      const next = FOLLOWS[move];
      if (!next || !s.any || s.up > 3 || (s.tamed && s.nearOwn) || mending > 0) return null;
      const bold = Math.min(1, s.learned / 12 + s.hurt * 0.8);
      if (n + 1 >= 3 + Math.round(3 * bold) + (s.awake ? 1 : 0)) return null;
      if (s.awake && n >= 1 && cool.flip <= 0 && random() < 0.5) { cool.flip = 2.4; return give('flip', 1, true); }
      if (!hit && random() > 0.5 + 0.45 * bold) return null;
      let pick = '', k = 0;
      for (const m of next) {
        const M = MOVES[m];
        if ((m === 'rise' && (cool.rise > 0 || !s.player)) || (m === 'whirl' && cool.whirl > 0) || (M.left && s.armOff)) continue;
        // (he turns after them as he goes: not so squarely before him as a first blow must be)
        // (nor so near: he comes on after them into it, mahoraga.js)
        const ok = m === 'whirl' ? s.dist < M.reach + 3 : s.face < M.arc + 0.9 && s.dist < M.reach + 6 && (s.general || s.dist > (M.near ?? 0) - 0.8);
        if (!ok) continue;
        k++; if (random() * k < 1) pick = m;
      }
      // (backed out of all of it: the point, after them)
      if (!pick && move !== 'lunge' && s.dist > 8 && s.dist < MOVES.lunge.reach + 4 && s.face < 0.9) pick = 'lunge';
      return pick ? give(pick, 1, true) : null;
    },
    /** Something he did is over: he is planted, and then he reads them. `s`: what he sensed last. */
    ended(move, hit, s, afterBurst = false, n = 0) {
      if (move === 'burst') { burstNext = true; think = 0; return null; }
      if (move === 'guard' || move === 'dodge' || move === 'stagger' || move === 'thrown') { think = 0; state = 'approach'; return null; }
      // (what a blow runs on into is asked part-way through it: `follow`. The longer the string, the longer he is planted after it)
      plant = (afterBurst ? BURST.plant : MOVES[move]?.plant ?? 0.5) + Math.min(0.5, 0.12 * n);
      if (move === 'leap') { plant = 0.25; read = 0; think = 0; state = 'recover'; return null; }
      struck++;
      if (afterBurst || struck >= most) { read = pause(s); struck = 0; most = random() < 0.5 ? 1 : 2; } else read = Math.max(read, 0.5 * (s.general ? 0.5 : 1));
      state = 'recover';
      return null;
    },
    /** Whether what he has begun is held back: not past where he commits to it, and they are gone out of its reach. */
    aborts(move, u, dist) { const m = MOVES[move]; return Boolean(m && u < m.commit && dist > m.reach + 3); },
    plantFor(t) { plant = Math.max(plant, t); },
    /** The wheel has turned: he stands for it, all of it, or (if he stood for one a moment ago) only holds his hand. Says which. */
    mend(whole) {
      const all = whole || mendWait <= 0;
      if (all) { full = true; mending = MEND; mendWait = MEND_EVERY; state = 'mend'; burstNext = false; } else if (!(mending > 0 && full)) { full = false; mending = Math.max(mending, 0.4); }
      return all;
    },
    /** What was thrown at him he has learned: whoever threw it is to answer for it. */
    // (and then not again for a while: thrown at him over and over, it would keep him from ever standing still)
    punish(kind) { if (punishWait > 0) return; punishWait = PUNISH_EVERY; punishing = 2.5; punishKind = kind; read = 0; },
    saw(kind) { if (recent[0] !== kind) { recent[1] = recent[0]; recent[0] = kind; } },
    clear(tamed = false) {
      Object.assign(cool, { burst: 1.5, leap: 3, throw: 5, stomp: 0, grab: 4, guard: 0, cut: 6, parry: 0, dodge: 0, lunge: 2, whirl: 2, rise: 3, wave: 4, blink: 2, flip: 3 });
      if (tamed) for (const k in cool) cool[k] = 0;
      state = 'stalk'; plant = read = mending = mendWait = waiting = punishing = punishWait = struck = held = 0; full = burstNext = false; dealt = null; last = ''; most = 1; recent[0] = recent[1] = '';
    },
  };
  return api;
}
