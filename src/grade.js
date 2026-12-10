// A boss fight's grade: S, A, B, C or D, a score out of 1000, and one line of what would raise it. The boards still rank
// by time (main.js `keepTime`); the grade is said to you alone, on the win and the fall, so that every fight, quick or
// not, has something in it to do better.
//
// After oddava's Boss Mode in Small Magic: Eclipse (oddava/small-magic, src/boss-mode.js `gradeOf` and `tipFor`, and
// the counting in src/hyperion.js), its parts weighed again for this fight, whose wins are much quicker.
//
//   score = won + time + unhurt + answers
//     won      150 for the win itself;
//     time     up to 400, all of it at `fast` (about the quickest on the boards), none at `slow` (slower than three in
//              four of them, December 10);
//     unhurt   up to 250, less for each point of your life he took (a life is 100);
//     answers  up to 200, from what was done that beats him: each move of his that never touched you (25), his thrown
//              sun cut out of the air (80), his supernova come through untouched (90).
//   A win is never a D unless it was both slow and without answers.

const PAR = { easy: { fast: 10, slow: 60 }, normal: { fast: 25, slow: 80 }, hard: { fast: 40, slow: 100 } };
const PARTS = { won: 150, time: 400, unhurt: 250, unhurtAt: 100, answers: 200, answersK: 150 };
const WEIGHT = { evaded: 25, sunCuts: 80, novaUnhurt: 90 };
export const GRADE_AT = [['S', 850], ['A', 720], ['B', 560], ['C', 400], ['D', 0]];
/** His moves by the names a player is told (titan-fight.js `strike`'s `by`). */
export const MOVES = { blow: 'Sun Fist', run: 'Charging Fist', throw: 'Thrown Sun', clap: 'Sun Clap', crack: 'Ground Crack', nova: 'Supernova', plant: 'Sun Fist' };
// (his states that are a move of his; and how long after one ends its fronts and rings may still reach you)
const ATTACKS = new Set(['blow', 'plant', 'clap', 'throw', 'nova']), AFTER = 1.6;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** What happens in one fight, counted as it goes: begun again with each fight. */
export function createTally() {
  let t, move, was, after;
  const settle = (m) => after.push({ t: AFTER, hit: m.hit, nova: m.nova });
  const api = {
    begin() { t = { hits: 0, damage: 0, byMove: {}, evaded: 0, sunCuts: 0, novaUnhurt: 0 }; move = null; was = 'walk'; after = []; },
    /** A frame of the fight, with his state (titan-fight.js `state`). */
    frame(state, dt) {
      if (ATTACKS.has(state) && (state !== was || !move)) { if (move) settle(move); move = { hit: false, nova: state === 'nova' }; }
      else if (!ATTACKS.has(state) && move) { settle(move); move = null; }
      was = state;
      for (const a of after) a.t -= dt;
      while (after.length && after[0].t <= 0) { const a = after.shift(); if (!a.hit) { t.evaded++; if (a.nova) t.novaUnhurt++; } }
    },
    /** So much of your life was taken, by one of his moves. */
    hurt(took, by) {
      if (!(took > 0)) return;
      t.hits++; t.damage += took; const m = MOVES[by] ? by : 'blow'; t.byMove[m] = (t.byMove[m] ?? 0) + 1;
      if (move) move.hit = true;
      for (const a of after) a.hit = true;
    },
    /** His thrown sun was cut out of the air. */
    sunCut() { t.sunCuts++; },
    /** What the fight came to, with its time and whether it was won. */
    result(won, time, level) {
      const most = Object.entries(t.byMove).sort((a, b) => b[1] - a[1])[0];
      return { ...t, won, time, level, most: most ? { move: most[0], name: MOVES[most[0]], n: most[1] } : null };
    },
  };
  api.begin();
  return api;
}

export function gradeFor(score) { for (const [g, at] of GRADE_AT) if (score >= at) return g; return 'D'; }

/** A fight's score and grade (none for a fall), its parts, and the one line of what would raise it. */
export function gradeOf(r) {
  const par = PAR[r.level] ?? PAR.normal, P = PARTS;
  const n = (r.evaded ?? 0) + (r.sunCuts ?? 0) + (r.novaUnhurt ?? 0);
  const points = Object.keys(WEIGHT).reduce((a, k) => a + WEIGHT[k] * (r[k] ?? 0), 0);
  const parts = {
    won: P.won,
    time: Math.round(P.time * clamp01((par.slow - r.time) / (par.slow - par.fast))),
    unhurt: Math.round(P.unhurt * clamp01(1 - (r.damage ?? 0) / P.unhurtAt)),
    answers: Math.round(P.answers * (1 - Math.exp(-points / P.answersK))),
  };
  const score = parts.won + parts.time + parts.unhurt + parts.answers;
  let grade = r.won ? gradeFor(score) : null;
  if (grade === 'D' && !(n < 3 && r.time > par.slow)) grade = 'C';
  return { score: r.won ? score : null, grade, parts, answers: n, tip: tipFor(r, r.won ? parts : null) };
}

/** One line: on a win, the weakest part and how to mend it; on a fall, what to do about what hit you most. */
export function tipFor(r, parts) {
  const most = r.most?.name ?? null;
  const next = (r.evaded ?? 0) < 5 ? 'Dash (Shift) clear of each blow: every one that misses you counts'
    : (r.sunCuts ?? 0) === 0 ? 'Cut his thrown sun out of the air with the Cleave'
      : (r.novaUnhurt ?? 0) === 0 ? 'Come through his Supernova untouched: dash away from the hole, then up over the blast'
        : most ? `Dash (Shift) clear of the ${most}` : 'Dash (Shift) clear of his blows';
  if (!parts) return most && r.most.n >= 2 ? `The ${most} hit you most. ${next === `Dash (Shift) clear of the ${most}` ? next : `Dash (Shift) clear of it as it lands`}.` : `${next}.`;
  if (gradeFor(parts.won + parts.time + parts.unhurt + parts.answers) === 'S') return '';
  const share = [['answers', parts.answers / PARTS.answers], ['unhurt', parts.unhurt / PARTS.unhurt], ['time', parts.time / PARTS.time]].sort((a, b) => a[1] - b[1]);
  const weak = share[0][0];
  const fix = weak === 'unhurt' && most ? `Dash (Shift) clear of the ${most}` : weak === 'time' ? 'Hit him with Zenith and Explosion while he stands still after a move' : next;
  return `${fix}.`;
}
