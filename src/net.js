// Playing another player, on Patch: its rooms bring two players together (by an invite link, or a quick match of
// strangers) and pass their messages on, and a direct link between the two, where there is one, carries what is said
// many times a second without waiting on anything. Nothing here knows the duel's rules: it finds the other player,
// says when the first round begins, and carries what the duel has to say (duel.js: `online`, `told`).
//
// `window.patch` is only there when the game is played on Patch (or on a test link): anywhere else there is no
// online play, and the game is played against the rival it makes itself.
const GO_IN = 3000;       // how long after the second player comes the first round begins (ms)

import { track, topOf, secs } from './events.js';
import { MODE, CLASSIC, urlFor } from './mode.js';
/** A room this page left to be opened again in the other mode, its friend's: joined again as the page opens (main.js). */
export const ROOM_KEPT = 'small-magic.duel-room';

export function createNet({ duel, onChange = () => {}, onKept = () => {}, onEnded = () => {}, about = () => ({}) }) {
  const patch = window.patch?.rooms ? window.patch : null;
  // what the page is told of it: off (no Patch), idle, joining, waiting (for the other player), playing
  const state = { phase: patch ? 'idle' : 'off', mode: null, code: null, rival: null, why: null, direct: false, maker: false, again: { me: false, them: false }, gone: false };
  // (`again`: once a match is decided, whether each of the two has asked for another; it begins when both have. `gone`:
  // the rival left after the match was decided, and this player is left with its end, to go when they choose)
  // (`rules`: which of the duel's rule sets a room made here is fought by; whoever was in the room first says)
  let room = null, link = null, going = false, rules = 'duel';
  // (whose connection is there: a dropped one Patch gets back by itself, to the same seat, within a few seconds; while
  // either is being got back the fight stands still (duel.js, `pause`), and it goes on when both are, at a moment
  // whoever made the room says, so that it goes on on both pages at once)
  // (`quiet`: nothing has come from them for a moment, though Patch has not yet found their connection gone. That stands
  // still too, but only for so long: a page put out of sight says nothing either, and a fight is not to be held up for
  // ever by someone who has looked away. Then it goes on as it did before, until they are heard again)
  let meUp = true, themUp = true, quiet = false, quietT = 0, backT = 0;
  const QUIET_MOST = 12000;
  let quietOf = null;
  function standStill() { if (going) duel.pause(!meUp && !themUp ? 'both' : !meUp ? 'you' : 'them'); }
  function goOn() {
    if (!going || !duel.paused) return;
    if (!meUp || !themUp || quiet) { standStill(); return; }
    clearTimeout(backT);
    const them = other();
    if (state.maker && them) { const at = room.now() + 1500; try { room.send({ k: 'on', at }, { to: them.id }); } catch { /* said again as either comes back */ } duel.resume(at); }
    // (and if the word never comes, the other page goes on by itself)
    else backT = setTimeout(() => { if (duel.paused && meUp && themUp && room) duel.resume(room.now() + 500); }, 2500);
  }
  const change = (next) => { Object.assign(state, next); onChange(state); };
  const other = () => room?.players.find((p) => p.id !== room.me.id) ?? null;
  // (for the game's numbers, events.js: when a quick match began looking, while it looks; and when the match being
  // fought had, or has, its first round begin, by this page's clock; and what this side's spells had taken from the
  // other wizard by then (duel.js, `dealt`), so that a match's duel_ended says its own top_spells)
  let seekFrom = 0, matchFrom = 0, dealt0 = {};
  const sought = (result) => { if (!seekFrom) return; track('quick_match', { result, seconds: secs((performance.now() - seekFrom) / 1000) }); seekFrom = 0; };
  // (a match, as this side saw it: won or lost by its rounds; left, if it was this player who went; if the other went,
  // or the way to them was lost, by the rounds so far, a draw to whoever stayed. One whose first round had not yet
  // begun is nothing)
  const matched = (result = null) => {
    const from = matchFrom; matchFrom = 0;
    if (!from || performance.now() < from) return;
    const w = duel.game.won, d = duel.dealt ?? {}, by = {};
    for (const k of Object.keys(d)) if (d[k] > (dealt0[k] ?? 0)) by[k] = d[k] - (dealt0[k] ?? 0);
    const res = result ?? (w.you >= w.foe ? 'won' : 'lost');
    track('duel_ended', { result: res, seconds: secs((performance.now() - from) / 1000), top_spells: topOf(by), match: state.mode, ...about() });
    onEnded(res);
  };
  const firstAt = (at) => performance.now() + Math.max(0, at - room.now());

  /** Says a thing to the other player: certainly and in order, or (`certain` false) at once or not at all. */
  function send(message, certain = true) {
    if (!room || !going) return;
    try {
      if (link) link.send(message, { reliable: certain });
      else { const to = other(); if (to) room.send(message, { to: to.id }); }
    } catch { /* more than the way to them can carry: this one is let go */ }
  }
  /** Said to the room itself, where its scorekeeper hears it (server/room.js): never by the direct link. */
  function report(message) { if (!room || !going) return; try { room.send(message); } catch { /* let go */ } }
  /** What comes by the room: the scorekeeper's word that a match was kept, a page's own report (nothing to the duel), the rival asking for another match, or the duel's. */
  function heard(m) { if (m?.k === 'on') { clearTimeout(backT); duel.resume(m.at); } else if (m?.k === 'rec') { onKept(m, room); if (forfeitT && m.forfeit) end('left'); } else if (m?.k === 'again') wanted('them'); else if (m?.k !== 'R' && m?.k !== 'E') duel.told(m); }
  /** One of the two has asked for another match: when both have, whoever made the room says when it begins, for both. */
  function wanted(who) {
    if (!going || state.again[who]) return;
    state.again = { ...state.again, [who]: true };
    const them = other();
    if (state.again.me && state.again.them && state.maker && them) {
      const at = room.now() + GO_IN;
      room.send({ k: 'go', at, set: rules }, { to: them.id });
      begin(at, rules);
      return;
    }
    onChange(state);
  }
  function use(l) {
    link = l; change({ direct: true });
    l.on('message', (m) => { if (m?.k === 'again') wanted('them'); else duel.told(m); });
    l.on('close', () => { if (link === l) { link = null; change({ direct: false }); } });
  }
  /** The round begins: both pages are told the same moment of the room's clock. */
  function begin(at, set, maker = false) {
    // (begun again, by the room's maker: the same match from its first round, by other rules perhaps)
    if (going && room) { state.again = { me: false, them: false }; duel.again(set ?? duel.set, at); matchFrom = firstAt(at); dealt0 = { ...(duel.dealt ?? {}) }; onChange(state); return; }
    if (going || !room) return;
    const them = other();
    if (!them) return;
    going = true;
    // (whoever was in the room first has the nearer end)
    const side = room.players.findIndex((p) => p.id === room.me.id) === 0 ? 0 : 1;
    sought('found'); matchFrom = firstAt(at); dealt0 = { ...(duel.dealt ?? {}) };
    // (a match decided: said. Another follows only if both ask for it, `rematch`)
    const done = () => matched();
    duel.online({ side, send, report, quiet: () => quietOf?.quiet(), heard: () => quietOf?.heard(), now: () => room.now(), rate: () => (link ? 30 : 15), fightAt: at, rival: them.name, set, done });
    if (room.isHost) try { room.setListed(false); } catch { /* not the host's any more */ }
    change({ phase: 'playing', rival: them.name, why: null, maker, again: { me: false, them: false }, gone: false });
  }
  // (the rival left before the match was decided: the room keeps it as theirs lost (server/room.js), and says so with
  // the ratings as they moved. That is waited for a moment, so this side hears its win, then the room is left)
  let forfeitT = 0;
  function forfeitWait() { clearTimeout(forfeitT); forfeitT = setTimeout(() => end('left'), 3000); }
  function end(why) {
    clearTimeout(forfeitT); forfeitT = 0;
    const r = room;
    room = null; link = null;
    const was = going; going = false;
    if (was) matched(why === null ? 'left' : null); else sought('gave_up');
    try { r?.leave(); } catch { /* gone already */ }
    if (was) duel.offline();
    change({ phase: patch ? 'idle' : 'off', mode: null, code: null, rival: null, why, direct: false, maker: false, again: { me: false, them: false }, gone: false });
  }
  /** The match begins: whoever was in the room first says when, for both. */
  function go(player) {
    if (going || !room) return;
    const at = room.now() + GO_IN;
    room.send({ k: 'go', at, set: rules }, { to: player.id });
    begin(at, rules, true);
    room.link(player.id).then(use, () => {});
  }
  let waiting = null;
  function enter(joined, mode) {
    room = joined; going = false; meUp = themUp = true; quiet = false; clearTimeout(backT); clearTimeout(quietT);
    room.on('message', (m) => {
      // (an arena's room, opened here by its invite link: the arena is opened with it, and joins it there: versus-net.js)
      if (m?.k === 'hi' && m.v === 'fight' && !going) { const r = room; room = null; try { sessionStorage.setItem('arena-room', r.code); } catch { /* nowhere to keep it */ } try { r.leave(); } catch { /* gone already */ } const u = new URL(location.href); u.searchParams.set('sandbox', ''); u.searchParams.set('versus', ''); location.href = u.toString().replace(/\b(sandbox|versus)=(?=&|$)/g, '$1'); return; }
      if (m?.k === 'go') begin(m.at, m.set);
      // (whoever came says which duel they chose; and is told the room's, if it is the other: they open the page again
      // in it, and come back to the same room)
      else if (m?.k === 'me') { if (!going && waiting) { clearTimeout(waiting.t); const p = waiting.player; waiting = null; if ((m.mode ?? 'arena') === MODE) go(p); else room.send({ k: 'mode', mode: MODE }, { to: p.id }); } }
      else if (m?.k === 'mode') { if (!going && m.mode !== MODE) { const r = room; room = null; try { sessionStorage.setItem(ROOM_KEPT, r.code); } catch { /* nowhere to keep it */ } try { r.leave(); } catch { /* gone already */ } location.href = urlFor(m.mode); } }
      else heard(m);
    });
    // (the second player has come: whoever was here says when it begins, and links the two directly if that can be)
    // (and waits a moment to hear which duel they chose: a page from before there were two says nothing, and is the Arena)
    room.on('join', (player) => {
      if (going || room.players.length < 2) return;
      clearTimeout(waiting?.t);
      waiting = { player, t: setTimeout(() => { if (waiting?.player === player) { waiting = null; go(player); } }, 1500) };
    });
    room.on('link', use);
    quietOf = { quiet() { if (quiet) return; quiet = true; standStill(); clearTimeout(quietT); quietT = setTimeout(() => { if (quiet && meUp && themUp && duel.paused && room) { quiet = false; duel.resume(room.now()); } }, QUIET_MOST); }, heard() { quiet = false; clearTimeout(quietT); goOn(); } };
    room.on('status', (s) => { meUp = s === 'connected'; if (!meUp) standStill(); else goOn(); });
    room.on('player', (p) => { if (!p || p.id === room?.me?.id) return; themUp = p.connected !== false; if (!themUp) standStill(); else goOn(); });
    // (the rival gone once the match is decided: nothing is cut short, and this player leaves its end when they choose)
    room.on('leave', () => { if (!going) { clearTimeout(waiting?.t); waiting = null; return; } if (duel.game.phase === 'done') { link = null; change({ gone: true, direct: false }); } else forfeitWait(); });
    room.on('close', (why) => { if (room === joined) end(why?.code === 'left' ? null : 'lost'); });
    change({ phase: 'waiting', mode, code: room.code, why: null });
    // (come to a room with someone in it: say which duel this is)
    const there = other();
    if (there) try { room.send({ k: 'me', mode: MODE }, { to: there.id }); } catch { /* said on the next */ }
  }
  const attempt = async (mode, make) => {
    if (!patch || room) return;
    if (mode === 'quick') seekFrom = performance.now();
    change({ phase: 'joining', mode, why: null });
    try { enter(await make(), mode); } catch (e) { seekFrom = 0; change({ phase: 'idle', mode: null, why: e?.code ?? 'failed' }); }
  };
  // (the page shut: this player has gone)
  addEventListener('pagehide', () => { if (going) matched('left'); else sought('gave_up'); });

  return {
    state,
    get available() { return Boolean(patch); },
    get playing() { return going; },
    get room() { return room; },
    /** Says a thing to the room's server alone (server/room.js): what went wrong on this page, for its log. */
    report,
    /** The room an invite link opened the game with, if any. */
    async launched() { try { return patch ? (await patch.getLaunch()).room : null; } catch { return null; } },
    /** A room of your own, for a friend to be sent the link to. */
    friend: () => attempt('friend', () => patch.rooms.create({ max: 2 })),
    /** Whoever else is looking for a duel, or a room to wait in until someone is. */
    quick: () => attempt('quick', () => patch.rooms.quickMatch({ max: 2, ...(CLASSIC ? { mode: 'classic' } : {}) })),
    join: (code) => attempt('friend', () => patch.rooms.join(code)),
    /** The link to send a friend (Patch copies it, where it can): { link, copied }. */
    invite: async () => { try { return room ? await room.invite() : null; } catch { return null; } },
    leave: () => end(null),
    /** Asks for another match against the same rival, once this one is decided. */
    rematch() { if (!going || state.gone || duel.game.phase !== 'done') return; send({ k: 'again' }); wanted('me'); },
    /** Which rules: for the next room made here; and, said by the maker of the room being played in, the match
     *  begins again by them for both. */
    get rules() { return rules; },
    setRules(key) {
      rules = key;
      const them = other();
      if (!going || !state.maker || !them) return;
      const at = room.now() + GO_IN;
      room.send({ k: 'go', at, set: key }, { to: them.id });
      begin(at, key);
    },
  };
}
