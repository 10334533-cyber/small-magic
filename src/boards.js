// The fastest wins over each of the five, kept on Patch and read back: who has brought each one down, how fast, and
// where whoever plays stands among them all ("#17 of 342 players"). Asked for: "ajoute un leaderboard global des
// joueurs, genre top 17 sur nombre total de joueurs qui ont fait ce boss".
//
// One stat a boss in the game's settings on Patch (`boss-mahoraga`, `boss-lize`, `boss-king`, `boss-briar`,
// `boss-carmilla`: the lower the better, each player's best kept, written by the player's own game). Its value is the
// seconds a won fight took, to a tenth. Patch answers a page of it as { total, entries: [{ rank, player: { id, name },
// value }] }, and with `around: 'me'` whoever plays' own place as `me`; `total` is how many players are on the board.
//
// `window.patch` is only there where the game is played on Patch (or with `pch dev`): anywhere else every call here
// answers quietly that there is no board, and the pages say that leaderboards appear on Patch. A guest's time cannot be
// kept there: it is kept in the page (grimoire.best) and posted once they sign in. Nothing here ever throws.
//
//   createBoards()                      the boards: on, best(boss), look(boss, then), won(boss, secs, then), post(...)
//   boardPage(boards, boss, name, draw) a board's page, for either menu
//   clock(secs)                         a time as it is written: 3:24.6
const STATS = { mahoraga: 'boss-mahoraga', lize: 'boss-lize', king: 'boss-king', briar: 'boss-briar', carmilla: 'boss-carmilla' };
const KEY = 'grimoire.best';
/** A fight no shorter and no longer than this is one that was fought (s); a page read so long ago is read again (ms). */
const LEAST = 3, MOST = 3600, STALE = 20000;
const patchNow = () => {
  const p = typeof window !== 'undefined' ? window.patch : null;
  return p && typeof p.leaderboard === 'function' && typeof p.score === 'function' ? p : null;
};
const clean = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
/** A time as it is written: minutes, seconds and tenths. */
export const clock = (secs) => { const t = Math.round(secs * 10); return `${Math.floor(t / 600)}:${String(Math.floor((t % 600) / 10)).padStart(2, '0')}.${t % 10}`; };

export function createBoards() {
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
  /** The head of a board and whoever plays' own place on it: { rows, mine, total, signedIn }, or null if it cannot be read. */
  async function read(boss, limit = 10) {
    const p = patchNow(), stat = STATS[boss]; if (!p || !stat) return null;
    let v = null;
    try {
      const me = await who(), id = me?.id ?? null;
      const row = (r) => ({ rank: Number(r?.rank ?? 0), name: clean(String(r?.player?.name ?? r?.player?.handle ?? 'A wizard').slice(0, 26)), time: Number(r?.value ?? 0), me: Boolean(id && r?.player?.id === id) });
      const page = await p.leaderboard(stat, { limit }), rows = (page?.entries ?? []).map(row);
      let mine = rows.find((r) => r.me) ?? null;
      if (!mine && id) { try { const about = await p.leaderboard(stat, { around: 'me', limit: 1 }); if (about?.me) mine = { ...row(about.me), me: true }; } catch { mine = null; } }
      v = { rows, mine, total: Number(page?.total ?? rows.length), signedIn: Boolean(id) };
    } catch (e) { console.info('leaderboard not read:', e?.code ?? e?.message ?? e); }
    seen.set(boss, { at: performance.now(), v });
    return v;
  }
  /** Their best over a boss, posted to Patch: { state: 'posted' | 'guest' | 'offline' | 'none' | 'failed' }. `then` is
      called again a while after, when the board has had time to take it in (a page can be fifteen seconds old). */
  async function post(boss, signIn = false, then = null) {
    const p = patchNow(), t = bests[boss];
    if (!p || !STATS[boss]) return { state: 'offline' };
    if (!Number.isFinite(t)) return { state: 'none' };
    if (!(await who(signIn))) return { state: 'guest' };
    try {
      const kept = Number(await p.score(STATS[boss], t));
      // (a faster one of theirs was there already, from another place they play: that is their best)
      if (Number.isFinite(kept) && kept > 0 && kept < t) { bests[boss] = kept; keep(); }
      await read(boss);
      setTimeout(() => { read(boss).then(() => then?.()); }, 16500);
      return { state: 'posted' };
    } catch (e) { return { state: (e?.code ?? e?.message) === 'not_signed_in' ? 'guest' : 'failed' }; }
  }
  return {
    /** Whether there are boards here at all (on Patch). */
    get on() { return Boolean(patchNow()); },
    /** Whose boards there are. */
    has: (boss) => Boolean(STATS[boss]),
    /** Their fastest win over a boss, as this page keeps it (s), or null. */
    best: (boss) => (Number.isFinite(bests[boss]) ? bests[boss] : null),
    who,
    /** What was last read of a board: undefined (not read yet), null (it could not be), or { rows, mine, total,
        signedIn }. Read again if that is old; `then` is called when it has come. */
    look(boss, then) {
      const held = seen.get(boss);
      if (patchNow() && STATS[boss] && (!held || performance.now() - held.at > STALE) && !asked.has(boss)) { asked.add(boss); read(boss).finally(() => { asked.delete(boss); then?.(); }); }
      return held?.v;
    },
    /** A fight won, in so many seconds: kept here if it is their fastest, and their best posted. Answers
        { time, better, state } (state as `post` says; 'unkept' for a time no fight takes). */
    async won(boss, secs, then = null) {
      const t = Math.round(secs * 10) / 10;
      if (!STATS[boss] || !(t >= LEAST && t <= MOST)) return { time: t, better: false, state: 'unkept' };
      const better = !Number.isFinite(bests[boss]) || t < bests[boss];
      if (better) { bests[boss] = t; keep(); }
      return { time: t, better, ...(await post(boss, false, then)) };
    },
    post,
  };
}

const BACK = { do: 'back', text: 'Back' };
/** A board's page, for either menu: its ten fastest, whoever plays' own row (under them if it is further down), how
    many have won, and their own best. `draw`: the menu drawn again, when a board has been read. The names on it are
    players' own: they are written as they are, in no other tongue (data-keep). */
export function boardPage(boards, boss, name, draw) {
  const v = boards.look(boss, draw), best = boards.best(boss);
  const cells = (r) => `<i${r.me ? ' class="me"' : ''}>${r.rank}</i><span${r.me ? ' class="me"' : ''}>${r.name}</span><b${r.me ? ' class="me"' : ''}>${clock(r.time)}</b>`;
  let text;
  if (!boards.on) text = '<p class="small">Leaderboards appear when playing on Patch</p>';
  else if (v === undefined) text = '<p class="small">Reading the board…</p>';
  else if (v === null) text = '<p class="small">The board could not be read just now</p>';
  else if (!v.rows.length) text = '<p class="small">No one has won this fight on Patch yet</p>';
  else text = `<div class="board" data-keep>${v.rows.map(cells).join('')}${v.mine && !v.rows.some((r) => r.me) ? `<i class="gap">⋮</i><span></span><b></b>${cells(v.mine)}` : ''}</div><p class="small">${v.total === 1 ? '1 player has won this fight' : `${v.total} players have won this fight`}</p>`;
  if (best !== null) text += `<p>Your best: ${clock(best)}${v?.mine ? ` · #${v.mine.rank} of ${v.total} players` : ''}</p>`;
  const guest = boards.on && best !== null && v && !v.signedIn;
  return { title: name, text, lines: [guest && { do: 'signin', boss, text: 'Sign in with Patch to post your time' }, BACK] };
}
/** What is said of a boss beside its name where it is chosen: their best, and their place among all who have won. */
export function boardLine(boards, boss, draw) {
  const best = boards.best(boss), v = boards.look(boss, draw);
  return `${best !== null ? ` · best ${clock(best)}` : ''}${v?.mine ? ` · #${v.mine.rank} of ${v.total} players` : ''}`;
}
