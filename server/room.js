// The duel's scorekeeper, run by Patch in every room (room code). The two pages fight the duel themselves and each
// says, as a round ends, how the match stands as it saw it (duel.js, `report`). This hears both (`overhear`: it
// changes nothing of what passes between them) and, when a match is decided and the two tell the same story of it,
// records it: who won, and what each did. Where they tell different stories nothing is recorded, so a page that lies
// can spoil a match's record and cannot better its own.
//
// Kept for each player (stats.json): wins, matches, kills (rounds won), hits, damage, reflects (fire sent back), and
// for each spell how many were thrown, how many landed and what they took. And the rating: Patch moves it from 1000 by
// who won each match recorded here (`keep: "rating"`), a forfeit too, so it is never written. A player who is not signed in to Patch
// has no stats (Patch leaves a guest out of a record): the other player's are kept all the same, and in a quick match
// Patch counts the guest as a rival rated 1000, so beating one moves the winner's rating (not in a friend's room).
//
// Two duels are played (src/mode.js): the Arena and Classic. Each match says which. Only the Arena's Quick match is
// ranked (a room of mode `ranked`): its matches move the rating and the wins boards. A friend's room, of either duel,
// and Classic move neither, and leaving one costs nothing more; the rest of what is kept (matches, kills, each spell's
// numbers) counts them all.

/** The spells, in the order a page counts them (duel.js, SPELLS): three numbers each, thrown, landed, damage. */
const SPELLS = ['fire', 'spark', 'blast', 'frost', 'spear', 'gaze', 'cleave', 'constellation', 'vermilion', 'chains'], PARTS = ['thrown', 'hits', 'damage'];
/** The most a match can honestly hold: rounds to win it, a wizard's life, and so the most of any one number. */
const ROUNDS = 2, LIFE = 200, MOST_ROUNDS = ROUNDS * 2 - 1, MOST = [2000, 400, LIFE * MOST_ROUNDS * 2];
/** Which rating each duel moves (stats.json). */
const RATING = { arena: 'rating', classic: null };
const whole = (v, most) => Math.min(most, Math.max(0, Math.round(Number(v) || 0)));
const counts = (list) => Array.from({ length: SPELLS.length * 3 }, (_, i) => whole(list?.[i], MOST[i % 3]));
/** What a page said, kept to what could be so. */
const read = (m) => ({
  mode: m.mode === 'classic' ? 'classic' : 'arena', alone: m.alone ? 1 : 0, id: whole(m.id, 1e6), n: whole(m.n, MOST_ROUNDS), done: m.done ? 1 : 0, set: typeof m.set === 'string' ? m.set.slice(0, 24) : '',
  won: [whole(m.won?.[0], ROUNDS), whole(m.won?.[1], ROUNDS)], me: counts(m.me), took: counts(m.took), rf: [whole(m.rf?.[0], 200), whole(m.rf?.[1], 200)],
});
/** Whether two pages tell the same story of the match so far: the same match, and each one's rounds the other's lost. */
const agree = (a, b) => a.mode === b.mode && a.id === b.id && a.won[0] === b.won[1] && a.won[1] === b.won[0];
/** What a player did, by what they say and what the other says was done to them: the lesser, so neither can add to it alone. */
const did = (mine, theirs) => ({ n: mine.me.map((v, i) => Math.min(v, theirs.took[i])), reflects: Math.min(mine.rf[0], theirs.rf[1]) });

async function keep(room, a, b, ra, rb, forfeit = false, why = 'left') {
  // (a: the winner, b: the loser; `forfeit`: the loser left before it was decided)
  const ranked = Boolean(RATING[ra.mode]) && room.mode === 'ranked';
  const stats = { ...(ranked ? { wins: { [a.id]: 1 }, 'wins-week': { [a.id]: 1 } } : {}), matches: {}, kills: {}, hits: {}, damage: {}, reflects: {} };
  for (const s of SPELLS) for (const p of PARTS) stats[`${s}-${p}`] = {};
  const players = [[a, ra, rb, 1], [b, rb, ra, 2]].map(([p, mine, theirs, place]) => {
    const d = did(mine, theirs), sum = (part) => SPELLS.reduce((t, _, i) => t + d.n[i * 3 + part], 0);
    stats.matches[p.id] = 1; stats.kills[p.id] = mine.won[0]; stats.hits[p.id] = sum(1); stats.damage[p.id] = sum(2); stats.reflects[p.id] = d.reflects;
    SPELLS.forEach((s, i) => PARTS.forEach((part, k) => { stats[`${s}-${part}`][p.id] = d.n[i * 3 + k]; }));
    return { id: p.id, place, data: { rounds: mine.won[0], spells: d.n, reflects: d.reflects } };
  });
  try {
    const key = RATING[ra.mode];
    const result = await room.record({ stats, match: { players, rated: ranked ? [key] : false, data: { mode: ra.mode, set: ra.set, rounds: [ra.won[0], rb.won[0]], forfeit: forfeit ? 1 : 0 } } });
    console.log('recorded', result?.match, `${a.name} ${ra.won[0]}-${rb.won[0]} ${b.name}`, ra.mode, forfeit ? 'forfeit' : '');
    // (each player's rating as Patch moved it, and by how much: theirs to see under who won)
    const rated = Object.fromEntries((result?.stats ?? []).filter((s) => ranked && s.key === key).map((s) => [s.player, [s.value, s.change ?? 0]]));
    room.send({ k: 'rec', winner: a.id, rounds: [ra.won[0], rb.won[0]], forfeit: forfeit ? 1 : 0, why: forfeit ? why : null, rated });
    return rated;
  } catch (e) { console.log('not recorded', e?.code ?? '', e?.message ?? String(e)); return null; }
}

/** @type {import("@patchgg/game").RoomCode} */
// Two ways out of a ranked match (a Quick match in the Arena), told apart (the page says `bye` as it leaves on purpose; a dropped connection says
// nothing, and Patch, having held the seat, lets it go):
//   left   on purpose (Leave, or the page closed): the match is lost, and Quick match is shut to them for AWAY_MS, so
//          that leaving a match going badly is not a way to a new one. Said in the game's shared data, `away.<id>`,
//          public to read (the page shows it) and only the game server writes it; a Quick match room turns them away
//          while it lasts (join).
//   lost   the connection, not got back: the match is lost all the same (the other is not kept waiting), and nothing more.
const AWAY_MS = 2 * 60 * 1000;
const awayKey = (id) => `away.${id}`;

export default {
  // (a Quick match room, `ranked`: whoever left a ranked match on purpose lately is turned away)
  async join(room, player) {
    if (room.mode === 'sandbox' || room.mode === 'boss') return;
    if (room.memory.bye?.[player.id]) delete room.memory.bye[player.id];
    // (back after the match was kept as lost by them, the one who stayed still on its end: it is over for them, and
    // nothing more is kept of their going)
    if (room.memory.over?.[player.id]) { room.memory.removed = { ...(room.memory.removed ?? {}), [player.id]: 1 }; room.remove(player, 'match_over'); return; }
    if (room.mode !== 'ranked') return;
    const away = await room.shared.get(awayKey(player.id)).catch(() => null);
    // (turned away: their leaving, which follows, is no match lost or won)
    if (away?.until > room.now()) { room.memory.removed = { ...(room.memory.removed ?? {}), [player.id]: 1 }; room.remove(player, 'away'); }
  },
  async overhear(room, player, m) {
    // Private Sandbox and boss parties never record Duel matches or forfeits.
    if (room.mode === 'sandbox' || room.mode === 'boss') return;
    // (leaving on purpose, said just before: the leave that follows is a leaving, not a lost connection)
    if (m?.k === 'bye') { room.memory.bye = { ...(room.memory.bye ?? {}), [player.id]: room.now() }; return; }
    // (what went wrong on a page, which it says so it can be found: written down, and nothing else)
    if (m?.k === 'E') { console.error(`page went wrong for ${player.name ?? player.id} (round ${Number(m.round) || 0} ${String(m.phase ?? '').slice(0, 12)}, ${String(m.where ?? '').slice(0, 20)}): ${String(m.msg ?? '').slice(0, 300)}
${String(m.stack ?? '').slice(0, 800)}`); return; }
    if (!m || m.k !== 'R') return;
    const said = (await room.store.get('said')) ?? {};
    const r = read(m);
    // (a match already recorded is not recorded again, whatever is said of it after)
    if (said.kept === r.id) return;
    said[player.id] = r;
    const other = room.players.find((p) => p.id !== player.id), theirs = other ? said[other.id] : null;
    if (other && theirs && r.done && theirs.done && agree(r, theirs) && Math.max(r.won[0], r.won[1]) >= ROUNDS && r.won[0] !== r.won[1]) {
      const [a, b, ra, rb] = r.won[0] > r.won[1] ? [player, other, r, theirs] : [other, player, theirs, r];
      await room.store.set('said', { kept: r.id });
      await keep(room, a, b, ra, rb);
      return;
    }
    await room.store.set('said', said);
  },
  // Leaving a match once it has begun, its countdown too (both pages say so as it is made, duel.js) loses it:
  // the one who left loses rating, the one who stayed wins it, as if it had been fought out. Leaving is going on purpose,
  // or a dropped connection that didn't come back while Patch held the seat.
  async leave(room, player) {
    if (room.mode === 'sandbox' || room.mode === 'boss') return;
    const removed = room.memory.removed?.[player.id];
    if (removed) { delete room.memory.removed[player.id]; return; }
    const said = (await room.store.get('said')) ?? {};
    const stayed = room.players.find((p) => p.id !== player.id), rs = stayed ? said[stayed.id] : null, rl = said[player.id];
    const why = room.memory.bye?.[player.id] ? 'left' : 'lost';
    if (room.memory.bye) delete room.memory.bye[player.id];
    await room.store.set('said', {});
    // (the same match, as both last said it; one already kept is not kept again)
    if (!stayed || !rs || !rl || said.kept === rs.id || rs.id !== rl.id || rs.mode !== rl.mode) return;
    // (decided before the leaving: the one who left had won it, against a rival whose connection was gone as it was
    // decided, or as the one who stayed says themselves; it is kept as theirs, not lost)
    // (the leaver's word for it only where the one who stayed fell behind it: their last report from before it was decided)
    const leaverWon = (rl.done && rl.won[0] > rl.won[1] && rl.alone && rl.won[0] + rl.won[1] > rs.won[0] + rs.won[1]) || (rs.done && rs.won[0] < rs.won[1]);
    if (leaverWon) { await room.store.set('said', { kept: rs.id }); await keep(room, player, stayed, rl, rs); return; }
    // (otherwise it is lost by the one who left, whatever the rounds, and won by the one who stayed)
    await room.store.set('said', { kept: rs.id });
    room.memory.over = { ...(room.memory.over ?? {}), [player.id]: 1 };
    const rated = await keep(room, stayed, player, rs, rl, true, why);
    // (left on purpose, a ranked match: Quick match shut to them a while, and what it cost them, for their page to say)
    if (why === 'left' && RATING[rs.mode] && room.mode === 'ranked') {
      const now = room.now();
      await room.shared.set(awayKey(player.id), { until: now + AWAY_MS, at: now, value: rated?.[player.id]?.[0] ?? null, change: rated?.[player.id]?.[1] ?? null }, { public: true }).catch((e) => console.log('away not kept', e?.code ?? '', e?.message ?? String(e)));
    }
  },
};
