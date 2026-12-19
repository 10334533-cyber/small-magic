// Friends in the sandbox, on Patch (?sandbox&together): up to four in one meadow, each casting their own spells, seen
// by all. Patch's rooms bring them together (an invite link) and pass their messages on; this carries what each page
// has to say to the others, and says who is there. What is done with it is together.js's.
//
// As the fight's way of it (versus-net.js), but for more than two: ONE packet a tick from each page, to all, and in it
//   s   how this page's wizard is now (the newest wins; an old one is nothing)
//   e   every event of this page's not yet known to have arrived at all the others, each with its number
//   q   the number of this page's newest event (so one who came late knows where its events begin)
//   a   for each of the others, the number of the last of THEIR events that arrived here, in order
// So events are certain and in their order, and none is lost to the room's limit (one message a tick is far under it).
//
// Whoever opens an invite link comes to the title first (net.js joins the room there): the one who made the room tells
// them it is the sandbox's (`hi`), and the title opens the sandbox with the room (`together-room`), as an arena's does.

const SEATS = 4;
const MOST = 40, ROOM = 11000;        // events to a packet at most, and how long they may be, written out (the room takes 16 KB)
const EVERY = 0.05;                   // a packet each twentieth of a second
const QUIET = 2.5, GONE = 20;         // seconds without a word: shown as quiet; let go
export const TOGETHER_KEPT = 'together-room';

export function createTogetherNet({ stateOut = () => null, onState = () => {}, onEvent = () => {}, onPeers = () => {}, onChange = () => {} } = {}) {
  const patch = window.patch?.rooms ? window.patch : null;
  // off (no Patch), idle, joining, here (in a room, alone or not)
  const state = { phase: patch ? 'idle' : 'off', code: null, why: null, copied: null, peers: [] };
  let room = null, out = [], seq = 0, pn = 0, since = 0;
  // (each of the others: their name, the last of their events had here, their newest packet, when they were last heard)
  const peers = new Map();
  const change = (next = {}) => { Object.assign(state, next); state.peers = [...peers.values()].map((p) => ({ id: p.id, name: p.name, quiet: p.quiet })); onChange(state); };
  const meId = () => room?.me?.id ?? null;
  const nameOf = (id) => room?.players.find((p) => p.id === id)?.name ?? 'Friend';

  function add(id) {
    if (!id || id === meId() || peers.has(id)) return;
    peers.set(id, { id, name: nameOf(id), got: null, lastN: 0, heardAt: performance.now(), quiet: false });
    onPeers([...peers.keys()]); change();
  }
  function drop(id) {
    if (!peers.delete(id)) return;
    onPeers([...peers.keys()]); change();
  }
  function post() {
    if (!room) return;
    // (the events no one has yet: the oldest first, as many as fit)
    const e = []; let long = 0;
    for (const it of out) { const l = (it.l ??= JSON.stringify(it[1]).length); if (e.length && (e.length >= MOST || long + l > ROOM)) break; e.push([it[0], it[1]]); long += l; }
    const a = {}; for (const p of peers.values()) if (p.got != null) a[p.id] = p.got;
    const m = { k: 'tp', n: ++pn, t: room.now(), q: seq, a, s: stateOut(), e };
    try { room.send(m); } catch { /* more than can go just now: all of it is said again next tick */ }
  }
  function hear(m, from) {
    if (!m || m.k !== 'tp' || !from || from === meId()) return;
    if (!peers.has(from)) add(from);
    const p = peers.get(from);
    p.heardAt = performance.now(); if (p.quiet) { p.quiet = false; change(); }
    // (one who has just come begins with what is being said now: what was said before they came is not theirs to hear)
    if (p.got == null) p.got = (m.e?.length ? m.e[0][0] - 1 : m.q);
    // (what of mine they have: kept only until all the others have it too)
    const mine = m.a?.[meId()];
    if (mine != null) p.acked = mine;
    const least = Math.min(...[...peers.values()].map((x) => x.acked ?? 0));
    if (Number.isFinite(least) && least > 0) out = out.filter(([q]) => q > least);
    const now = room.now();
    if (m.n > p.lastN) { p.lastN = m.n; if (m.s) onState(from, m.s, m.t); }
    for (const [q, ev] of m.e ?? []) if (q === p.got + 1) { p.got = q; try { onEvent(from, ev, Math.max(0, now - (ev.t ?? now))); } catch (err) { console.error('together told', ev?.k, err); } }
  }
  function end(why = null) {
    const r = room; room = null;
    try { r?.leave(); } catch { /* gone already */ }
    for (const id of [...peers.keys()]) drop(id);
    out = []; seq = 0;
    change({ phase: patch ? 'idle' : 'off', code: null, why, copied: null });
  }
  function enter(joined) {
    room = joined; out = []; seq = 0; pn = 0;
    room.on('message', (m, from) => {
      const id = typeof from === 'string' ? from : from?.id ?? m?.from ?? null;
      if (m?.k === 'tp') { hear(m, id ?? m.from); return; }
      // (another page of the sandbox says it is here: it is one of us)
      if (m?.k === 'here') add(id ?? m.id);
    });
    // (someone came: told it is the sandbox's, so that a title opened by the link opens the sandbox (net.js); and
    // greeted, so that a sandbox page already here knows them)
    room.on('join', (player) => {
      if (!player || player.id === meId()) return;
      try { room.send({ k: 'hi', v: 'sandbox' }, { to: player.id }); } catch { /* gone already */ }
      try { room.send({ k: 'here', id: meId() }, { to: player.id }); } catch { /* gone already */ }
    });
    room.on('leave', (player) => drop(player?.id));
    room.on('close', (why) => { if (room === joined) end(why?.code === 'left' ? null : 'lost'); });
    try { room.send({ k: 'here', id: meId() }); } catch { /* alone yet */ }
    for (const p of room.players) if (p.id !== meId()) { /* known once they speak */ }
    change({ phase: 'here', code: room.code, why: null });
  }
  const attempt = async (make) => {
    if (!patch || room) return;
    change({ phase: 'joining', why: null });
    try { enter(await make()); } catch (e) { change({ phase: 'idle', why: e?.code ?? 'failed' }); }
  };
  // (a page that is not drawing still says it is there, or the others would think it gone)
  setInterval(() => { if (room && performance.now() - (post.at ?? 0) > 400) { post.at = performance.now(); post(); } }, 250);
  addEventListener('pagehide', () => { try { room?.leave(); } catch { /* gone */ } });

  return {
    state,
    get available() { return Boolean(patch); },
    get here() { return Boolean(room); },
    get me() { return meId(); },
    /** A room of your own, for friends to be sent the link to. */
    host: () => attempt(() => patch.rooms.create({ max: SEATS })),
    join: (code) => attempt(() => patch.rooms.join(code)),
    leave: () => end(null),
    /** The link to send friends (Patch copies it, where it can). */
    async invite() { try { const r = room ? await room.invite() : null; change({ copied: r ?? { copied: false } }); return r; } catch { return null; } },
    /** Something that happened on this page, for all the others to hear, certainly and in order. */
    say(ev) { if (!room) return; ev.t = room.now(); out.push([++seq, ev]); },
    /** The room's clock. */
    now: () => (room ? room.now() : Date.now()),
    /** Each frame: a packet when it is time; and who has gone quiet, or gone. */
    update(realDt) {
      if (!room) return;
      since += realDt;
      if (since >= EVERY - 0.004) { since = 0; post.at = performance.now(); post(); }
      const now = performance.now();
      for (const p of [...peers.values()]) {
        const silent = (now - p.heardAt) / 1000;
        if (silent > GONE) { drop(p.id); continue; }
        if ((silent > QUIET) !== p.quiet) { p.quiet = silent > QUIET; change(); }
      }
    },
  };
}
