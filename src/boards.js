// The best wins over each of the five, kept on Patch and read back: who has brought each one down, how well (a score
// and its grade, how long it took, how much of their life it cost them, how often they were struck, whether Mahoraga
// stood with them), and where whoever plays stands among them all ("#17 of 342 players"). Asked for: "ajoute un
// leaderboard global des joueurs, genre top 17 sur nombre total de joueurs qui ont fait ce boss", and then "met
// plusieurs éléments dans le leaderboard, pas que le timer, regarde celui d'oddava" (his ranks a score out of 1000
// with a grade; this one is made after it, of what this game counts).
//
// The score of a won fight, out of 1000:
//   200  for the win
//   400  for the life kept: all of it with nothing lost, none of it with four whole bars lost (`UNHURT`)
//   400  for speed: all of it at the boss's fast par, none of it at its slow one (`PAR`, seconds)
//   and the last two count half if Mahoraga was called to their side (`WITH_ALLY`)
// Its grade: S from 850, A from 700, B from 550, C from 400, D under that.
//
// One stat a boss in the game's settings on Patch (`boss-mahoraga`, `boss-lize`, `boss-king`, `boss-briar`,
// `boss-carmilla`, and `boss-rival` for the rival, whose fight is fought once as theirs are: the higher the better, each player's best kept, written by the player's own game). Patch keeps one
// number a player, and a row is to show several things: so that number is all of them, written one after another in
// its digits (`pack`), the score first so that the board is in the order of the score, then the time (the less the
// better, so written as what is left of 99999 tenths), the life lost, the blows taken, and whether they fought alone:
//   SSSS TTTTT LLLL HH A      1000 × 10^12 at the most, which a number holds to the unit (2^53 is 9 × 10^15)
// Patch answers a page of a stat as { total, entries: [{ rank, player: { id, name }, value }] }, and with
// `around: 'me'` whoever plays' own place as `me`; `total` is how many players are on the board.
//
// `window.patch` is only there where the game is played on Patch (or with `pch dev`): anywhere else every call here
// answers quietly that there is no board, and the pages say that leaderboards appear on Patch. A guest's win cannot be
// kept there: it is kept in the page (grimoire.bests) and posted once they sign in. Nothing here ever throws.
//
//   createBoards()                      the boards: on, best(boss), look(boss, then), won(boss, run, then), post(...)
//   boardPage(boards, boss, name, draw) a board's page, for either menu
//   boardLine(boards, boss, draw)       what is said of a boss beside its name where it is chosen
//   clock(secs), lostText(lost)         a time and a loss of life as they are written: 3:24.6, 88%
const STATS = { mahoraga: 'boss-mahoraga', lize: 'boss-lize', king: 'boss-king', briar: 'boss-briar', carmilla: 'boss-carmilla', rival: 'boss-rival' };
const KEY = 'grimoire.bests';
/** A fight no shorter and no longer than this is one that was fought (s); a page read so long ago is read again (ms). */
const LEAST = 5, MOST = 3600, STALE = 20000;
/** Each one's pars (s): brought down this fast, all of the speed's part; this slow, none of it. Set from how much
    life each has in all (some 125 of it a second, and some 21): guesses, until people have played. */
const PAR = { mahoraga: [60, 360], lize: [100, 600], king: [100, 600], briar: [180, 1080], carmilla: [170, 1020], rival: [240, 1500] };
/** Against the rival their life is one bar that does not come back: so there it is one bar lost that leaves nothing
    of the life's part, and not four. */
const BARS = { rival: 1 };
/** The parts of a score; how many whole bars of life lost leave nothing of the life's part; what Mahoraga at their
    side leaves of the life's part and the speed's. */
const WIN = 200, UNHURT_MOST = 400, SPEED_MOST = 400, UNHURT = 4, WITH_ALLY = 0.5;
const GRADES = [['S', 850], ['A', 700], ['B', 550], ['C', 400], ['D', 0]];
const clamp01 = (x) => Math.max(0, Math.min(1, x));
/** A score's grade. */
export const gradeOf = (score) => GRADES.find(([, from]) => score >= from)[0];
/** A won fight's score and its parts: run is { time (s), lost (whole bars of life), hits, ally }. */
export function scoreOf(boss, run) {
  const [fast, slow] = PAR[boss] ?? [120, 720], k = run.ally ? WITH_ALLY : 1;
  const unhurt = Math.round(UNHURT_MOST * clamp01(1 - run.lost / (BARS[boss] ?? UNHURT)) * k), speed = Math.round(SPEED_MOST * clamp01((slow - run.time) / (slow - fast)) * k);
  return { score: WIN + unhurt + speed, parts: { won: WIN, unhurt, speed } };
}
/** A won fight as the one number Patch keeps of it, and that number read back (null if it is not one of these). */
export function pack(run, score) {
  const tenths = Math.min(99999, Math.max(0, Math.round(run.time * 10))), lost = Math.min(9999, Math.max(0, Math.round(run.lost * 100))), hits = Math.min(99, Math.max(0, Math.round(run.hits)));
  return Math.min(1000, Math.max(0, Math.round(score))) * 1e12 + (99999 - tenths) * 1e7 + (9999 - lost) * 1e3 + (99 - hits) * 10 + (run.ally ? 0 : 1);
}
export function unpack(value) {
  const v = Number(value);
  if (!Number.isSafeInteger(v) || v < 1e12 || v >= 1001e12) return null;
  const score = Math.floor(v / 1e12), rest = v - score * 1e12, last = rest % 10;
  if (last > 1) return null;
  return { score, grade: gradeOf(score), time: (99999 - Math.floor(rest / 1e7)) / 10, lost: (9999 - Math.floor((rest % 1e7) / 1e3)) / 100, hits: 99 - Math.floor((rest % 1e3) / 10), ally: last === 0 };
}
const patchNow = () => {
  const p = typeof window !== 'undefined' ? window.patch : null;
  return p && typeof p.leaderboard === 'function' && typeof p.score === 'function' ? p : null;
};
const clean = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
/** A time as it is written: minutes, seconds and tenths. */
export const clock = (secs) => { const t = Math.round(secs * 10); return `${Math.floor(t / 600)}:${String(Math.floor((t % 600) / 10)).padStart(2, '0')}.${t % 10}`; };
/** Life lost as it is written: so many hundredths of one whole bar (240%: two bars and two fifths). */
export const lostText = (lost) => `${Math.round(lost * 100)}%`;

export function createBoards() {
  // (each one's best, as the number Patch keeps of it)
  let bests = {};
  try { const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}'); if (kept && typeof kept === 'object') bests = kept; } catch { /* nothing kept */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(bests)); } catch { /* nowhere to keep it */ } };
  const seen = new Map(), asked = new Set();
  let player, playerAt = -1e9;
  /** Whoever plays, signed in with Patch, or null (a guest, or no Patch). `signIn`: they are asked to, first. */
  async function who(signIn = false) {
    const p = patchNow(); if (!p) return null;
    if (!signIn && performance.now() - playerAt < 15000) return player ?? null;
    try { player = (await p.getPlayer(signIn ? { signIn: true } : undefined)) ?? null; } catch { player = null; }
    playerAt = performance.now();
    return player;
  }
  /** The head of a board and whoever plays' own place on it: { rows, mine, total, signedIn }, or null if it cannot be
      read. A row: { rank, name, me, score, grade, time, lost, hits, ally }. */
  async function read(boss, limit = 10) {
    const p = patchNow(), stat = STATS[boss]; if (!p || !stat) return null;
    let v = null;
    try {
      const me = await who(), id = me?.id ?? null;
      const row = (r) => { const run = unpack(r?.value); return run && { rank: Number(r?.rank ?? 0), name: clean(String(r?.player?.name ?? r?.player?.handle ?? 'A wizard').slice(0, 22)), me: Boolean(id && r?.player?.id === id), ...run }; };
      const page = await p.leaderboard(stat, { limit }), rows = (page?.entries ?? []).map(row).filter(Boolean);
      let mine = rows.find((r) => r.me) ?? null;
      if (!mine && id) { try { const about = await p.leaderboard(stat, { around: 'me', limit: 1 }), r = about?.me ? row(about.me) : null; if (r) mine = { ...r, me: true }; } catch { mine = null; } }
      v = { rows, mine, total: Number(page?.total ?? rows.length), signedIn: Boolean(id) };
    } catch (e) { console.info('leaderboard not read:', e?.code ?? e?.message ?? e); }
    seen.set(boss, { at: performance.now(), v });
    return v;
  }
  /** Their best over a boss, posted to Patch: { state: 'posted' | 'guest' | 'offline' | 'none' | 'failed' }. `then` is
      called again a while after, when the board has had time to take it in (a page can be fifteen seconds old). */
  async function post(boss, signIn = false, then = null) {
    const p = patchNow(), mine = bests[boss];
    if (!p || !STATS[boss]) return { state: 'offline' };
    if (!unpack(mine)) return { state: 'none' };
    if (!(await who(signIn))) return { state: 'guest' };
    try {
      const kept = Number(await p.score(STATS[boss], mine));
      // (a better one of theirs was there already, from another place they play: that is their best)
      if (unpack(kept) && kept > mine) { bests[boss] = kept; keep(); }
      await read(boss);
      setTimeout(() => { read(boss).then(() => then?.()); }, 16500);
      return { state: 'posted' };
    } catch (e) { return { state: (e?.code ?? e?.message) === 'not_signed_in' ? 'guest' : 'failed' }; }
  }
  /** What a fight just won is worth, before anything is kept or posted: { time, lost, hits, ally, score, grade, parts }. */
  function tell(boss, run) {
    const r = { time: Math.round(run.time * 10) / 10, lost: Math.round(Math.max(0, run.lost) * 100) / 100, hits: Math.max(0, Math.round(run.hits)), ally: Boolean(run.ally) };
    const { score, parts } = scoreOf(boss, r);
    return { ...r, score, grade: gradeOf(score), parts };
  }
  return {
    /** Whether there are boards here at all (on Patch). */
    get on() { return Boolean(patchNow()); },
    /** Whose boards there are. */
    has: (boss) => Boolean(STATS[boss]),
    /** Their best win over a boss, as this page keeps it ({ score, grade, time, lost, hits, ally }), or null. */
    best: (boss) => unpack(bests[boss]),
    who,
    /** What was last read of a board: undefined (not read yet), null (it could not be), or { rows, mine, total,
        signedIn }. Read again if that is old; `then` is called when it has come. */
    look(boss, then) {
      const held = seen.get(boss);
      if (patchNow() && STATS[boss] && (!held || performance.now() - held.at > STALE) && !asked.has(boss)) { asked.add(boss); read(boss).finally(() => { asked.delete(boss); then?.(); }); }
      return held?.v;
    },
    tell,
    /** A fight won: kept here if it is their best, and their best posted. Answers what `tell` does, with `better`
        and `state` (as `post` says; 'unkept' for a time no fight takes). */
    async won(boss, run, then = null) {
      const r = tell(boss, run);
      if (!STATS[boss] || !(r.time >= LEAST && r.time <= MOST)) return { ...r, better: false, state: 'unkept' };
      const value = pack(r, r.score), better = !unpack(bests[boss]) || value > bests[boss];
      if (better) { bests[boss] = value; keep(); }
      return { ...r, better, ...(await post(boss, false, then)) };
    },
    post,
  };
}

const BACK = { do: 'back', text: 'Back' };
/** A grade as it is drawn (a letter, in its own colour: never said in another tongue). */
export const gradeMark = (grade) => `<em class="g g-${grade}" data-keep>${grade}</em>`;
/** A board's page, for either menu: its ten best, whoever plays' own row (under them if it is further down), how many
    have won, and their own best. `draw`: the menu drawn again, when a board has been read. The names on it are players'
    own: they are written as they are, in no other tongue (data-keep). */
export function boardPage(boards, boss, name, draw) {
  // (their best: what this page keeps of it, or else what the board has of them, won in another place they play)
  const v = boards.look(boss, draw), best = boards.best(boss) ?? v?.mine ?? null;
  const cells = (r) => { const c = r.me ? ' class="me"' : ''; return `<i${c}>${r.rank}</i><span${c}><u data-keep>${r.name}</u>${r.ally ? '<small>with Mahoraga</small>' : ''}</span>${gradeMark(r.grade)}<b${c}>${r.score}</b><b${c}>${clock(r.time)}</b><b${c}>${lostText(r.lost)}</b><b${c}>${r.hits}</b>`; };
  const head = '<i class="h">#</i><span class="h">Player</span><em class="h">Grade</em><b class="h">Score</b><b class="h">Time</b><b class="h">Life lost</b><b class="h">Hits</b>';
  const gap = '<i class="gap">⋮</i><span></span><em></em><b></b><b></b><b></b><b></b>';
  let text;
  if (!boards.on) text = '<p class="small">Leaderboards appear when playing on Patch</p>';
  else if (v === undefined) text = '<p class="small">Reading the board…</p>';
  else if (v === null) text = '<p class="small">The board could not be read just now</p>';
  else if (!v.rows.length) text = '<p class="small">No one has won this fight on Patch yet</p>';
  else text = `<div class="board-wrap"><div class="board">${head}${v.rows.map(cells).join('')}${v.mine && !v.rows.some((r) => r.me) ? gap + cells(v.mine) : ''}</div></div><p class="small">${v.total === 1 ? '1 player has won this fight' : `${v.total} players have won this fight`}</p>`;
  if (best) text += `<p>Your best: ${best.score} (${best.grade}) · ${clock(best.time)}${v?.mine ? ` · #${v.mine.rank} of ${v.total} players` : ''}</p>`;
  text += `<p class="small">Score out of 1000 · 200 for the win · up to 400 for life kept · up to 400 for speed${boss === 'mahoraga' ? '' : ' · half of both with Mahoraga at your side'}</p>`;
  const guest = boards.on && boards.best(boss) && v && !v.signedIn;
  return { title: name, text, lines: [guest && { do: 'signin', boss, text: 'Sign in with Patch to post your score' }, BACK] };
}
/** What is said of a boss beside its name where it is chosen: their best, and their place among all who have won. */
export function boardLine(boards, boss, draw) {
  const v = boards.look(boss, draw), best = boards.best(boss) ?? v?.mine ?? null;
  return `${best ? ` · best ${best.score} (${best.grade})` : ''}${v?.mine ? ` · #${v.mine.rank} of ${v.total} players` : ''}`;
}
/** A fight just won, as the page that asks what next says it: its grade and score, what it was made of, and where it
    stands. `won`: what `boards.won` answers (or what `tell` does, with state 'posting', while that is awaited). */
export function wonText(boards, boss, won, draw) {
  if (!won) return '';
  const best = boards.best(boss), v = boards.look(boss, draw);
  const said = won.state === 'posting' ? 'Posting your score…' : won.state === 'offline' ? 'Leaderboards appear when playing on Patch' : won.state === 'failed' ? 'Your score could not be posted just now' : won.state === 'posted' && v?.mine ? `#${v.mine.rank} of ${v.total} players` : '';
  return `<p class="won">${gradeMark(won.grade)}<span>${won.score} points${won.better ? ' · a new best' : best && won.state !== 'unkept' ? ` · your best is ${best.score}` : ''}</span></p>`
    + `<p>Time ${clock(won.time)} · Life lost ${lostText(won.lost)} · Hits taken ${won.hits}${won.ally ? ' · with Mahoraga' : ''}</p>`
    + `<p class="small">Victory ${won.parts.won} · Life kept ${won.parts.unhurt} · Speed ${won.parts.speed}</p>${said ? `<p class="small">${said}</p>` : ''}`;
}
