// The title's music: one piece, played round and round while the title is up, faded out as a game is gone into and
// in again on coming back. It is a plain <audio>, not the game's own sound: a piece is minutes long, and is better
// played as it arrives than held whole in memory. A page may make no sound until a key or a click: until then it
// waits (`wake`).
// The pieces are by Kevin MacLeod (incompetech.com), CC BY 4.0, from Patch's library; see CREDITS.md.
//   level   how loud each is played, so that they are about as loud as one another
export const PIECES = [
  { id: 'achaidh', name: 'Achaidh Cheide', file: 'achaidh-cheide.ogg', level: 0.5 },
  { id: 'valley', name: 'Enchanted Valley', file: 'enchanted-valley.ogg', level: 0.58 },
  { id: 'evening', name: 'Evening Fall', file: 'evening-fall.ogg', level: 0.75 },
];

export function createMusic({ base = 'music/' } = {}) {
  const a = new Audio();
  a.loop = true; a.preload = 'none'; a.volume = 0;
  let piece = PIECES[0], want = false, off = false, quiet = false, hidden = false, waiting = false, last = performance.now(), vol = 1;
  const should = () => want && !off && !quiet && !hidden;
  const begin = () => { waiting = false; a.play().catch(() => { waiting = true; }); };
  // (in and out over a second or two, never cut; stopped once it is silent)
  setInterval(() => {
    const now = performance.now(), dt = Math.min(0.2, (now - last) / 1000); last = now;
    const to = should() ? Math.min(1, piece.level * vol) : 0, v = a.volume;
    let nv = v;
    if (to > v) { if (a.paused && !waiting) begin(); nv = Math.min(to, v + dt / 1.6 * piece.level); }
    else if (to < v) nv = Math.max(to, v - dt / 1.1 * piece.level);
    else if (to === 0 && !a.paused) a.pause();
    if (Math.abs(nv - v) > 1e-4) a.volume = nv;
  }, 40);
  const load = () => { a.src = base + piece.file; a.currentTime = 0; };
  load();
  return {
    pieces: PIECES,
    get piece() { return piece.id; },
    /** Which piece: it begins again from its beginning. */
    set piece(id) { const p = PIECES.find((x) => x.id === id) ?? PIECES[0]; if (p === piece) return; piece = p; a.pause(); a.volume = 0; load(); },
    /** Whether it should be playing (the title is up). */
    get on() { return want; }, set on(v) { want = Boolean(v); },
    /** Turned off in the settings; and silenced with all other sound. */
    set off(v) { off = Boolean(v); }, set quiet(v) { quiet = Boolean(v); },
    /** How loud, of its own level (Settings: the whole, by the music's share): 1 as it was made, more for the music to stand before the rest. */
    set volume(x) { vol = Math.max(0, Number(x) || 0); },
    set hidden(v) { hidden = Boolean(v); },
    /** A key or a click has been made: a page may now make sound. */
    wake() { if (waiting && should()) begin(); },
    get playing() { return !a.paused; },
    /** For the checks: what is playing, how far in, and how loud. */
    get state() { return { file: a.src.split('/').pop(), at: a.currentTime, volume: a.volume, paused: a.paused }; },
  };
}

/**
 * Gather's music (gather.js): a choir and an organ, begun where the piece begins to climb, so that it is at its
 * height about when the ball is at its biggest. It plays while the spell is held and is cut off the instant it is
 * let go: the stillness before the ball falls is silence. ("Agnus Dei X" by Kevin MacLeod, CC BY 4.0: CREDITS.md.)
 * `ctx`: the game's sound card, if it has one (asked for when the piece is first played). Through it the piece is
 * played `boost` times as loud as it was recorded, which a page's own player cannot do, under a ceiling that keeps
 * its loudest moments from breaking up. Without it, it is played as loud as the player goes.
 */
export function createHymn({ base = 'music/', file = 'agnus-dei-x.ogg', from = 40, level = 1, boost = 2.6, ctx = null } = {}) {
  const a = new Audio();
  a.preload = 'none'; a.src = base + file; a.volume = 0; a.loop = true;
  let off = false, was = 'idle', v = 0, got = false, gain = null, tried = false;
  const wire = () => {
    if (tried) return;
    tried = true;
    try {
      const c = ctx?.();
      if (!c || !c.createMediaElementSource) return;
      const src = c.createMediaElementSource(a), g = c.createGain(), lid = c.createDynamicsCompressor();
      g.gain.value = 0;
      Object.assign(lid.threshold, { value: -5 }); Object.assign(lid.knee, { value: 5 }); Object.assign(lid.ratio, { value: 14 }); Object.assign(lid.attack, { value: 0.004 }); Object.assign(lid.release, { value: 0.25 });
      src.connect(g); g.connect(lid); lid.connect(c.destination);
      gain = g; a.volume = 1;
    } catch { gain = null; }
  };
  return {
    /** Turned off with the rest of the music, in the settings. */
    set off(x) { off = Boolean(x); },
    /** The spell has been taken up: the piece is fetched, so that it is there when it is cast. */
    ready() { if (!got) { got = true; a.preload = 'auto'; a.load(); } },
    /** Each frame: what Gather is doing, and whether all sound is silenced. */
    drive(g, quiet, dt) {
      const ph = g.phase;
      if (ph === 'rise' && was !== 'rise') { got = true; wire(); try { a.currentTime = from; } catch { /* from its beginning, then */ } a.play().catch(() => {}); }
      was = ph;
      // (it does not stop when the spell is let go: it is sung through the stillness and the fall, and over what the ball has done it dies away)
      const to = off || quiet ? 0 : ph === 'rise' ? 0.6 * level : ph === 'gather' ? level * (0.8 + 0.2 * g.heat) : ph === 'hush' || ph === 'fall' ? level : ph === 'after' ? level * 1.5 * Math.min(1, Math.max(0, (10 - g.landed) / 5)) : 0;
      // (in over a second or so; out in a tenth of one, if it is called off)
      v += (to - v) * Math.min(1, dt * (ph === 'after' ? 9 : to > v ? 1.3 : 12));
      if (gain) gain.gain.value = Math.max(0, v) * boost * (g.loud ?? 1); else a.volume = Math.max(0, Math.min(1, v));
      if (v < 0.004 && to === 0 && !a.paused) a.pause();
    },
    /** For the checks: what is playing, how far in, and how loud. */
    get state() { return { file: a.src.split('/').pop(), at: a.currentTime, volume: gain ? gain.gain.value : a.volume, wired: Boolean(gain), paused: a.paused }; },
  };
}

/**
 * The Shrine's music (domain.js): one piece, begun at the instant the dome is called and played while it stands,
 * faded as it falls. (Made with a music model: its first beat is its blow. It is always played from its beginning.)
 */
export function createChant({ base = 'music/', file = 'shrine.ogg', boost = 1.3, ctx = null } = {}) {
  const a = new Audio();
  a.preload = 'none'; a.src = base + file; a.volume = 0;
  let off = false, was = 'idle', v = 0, got = false, gain = null, tried = false, master = 1, lastGain = -1, lastVol = -1;
  const wire = () => {
    if (tried) return;
    tried = true;
    try {
      const c = ctx?.();
      if (!c || !c.createMediaElementSource) return;
      const src = c.createMediaElementSource(a), g = c.createGain(), lid = c.createDynamicsCompressor();
      g.gain.value = 0;
      Object.assign(lid.threshold, { value: -4 }); Object.assign(lid.knee, { value: 4 }); Object.assign(lid.ratio, { value: 12 }); Object.assign(lid.attack, { value: 0.004 }); Object.assign(lid.release, { value: 0.25 });
      src.connect(g); g.connect(lid); lid.connect(c.destination);
      gain = g; a.volume = 1;
    } catch { gain = null; }
  };
  const fetched = () => { if (!got) { got = true; a.preload = 'auto'; a.load(); } };
  return {
    set off(x) { off = Boolean(x); },
    set master(x) { master = Math.min(1, Math.max(0, Number(x) || 0)); },
    /** The spell has been taken up: the piece is fetched, so that it is there when it is cast. */
    ready: fetched,
    /** Each frame: what the Shrine is doing, and whether all sound is silenced. */
    drive(d, quiet, dt) {
      const ph = d.phase;
      if (ph === 'hush' && was !== 'hush') { fetched(); wire(); a.pause(); try { a.currentTime = 0; } catch { /* as it is */ } }
      if (ph === 'rise' && was !== 'rise') { try { a.currentTime = 0; } catch { /* as it is */ } a.play().catch(() => {}); }
      was = ph;
      const to = off || quiet ? 0 : ph === 'rise' || ph === 'live' || ph === 'finale' ? 1 : 0;
      v += (to - v) * Math.min(1, dt * (to > v ? 40 : 2.4));
      if (gain) {
        const g = Math.max(0, v) * boost * master;
        if (Math.abs(g - lastGain) > 1e-4) {
          lastGain = g;
          const c = ctx?.();
          if (c) gain.gain.setTargetAtTime(g, c.currentTime, 0.02);
          else gain.gain.value = g;
        }
      } else {
        const av = Math.max(0, Math.min(1, v * master));
        if (Math.abs(av - lastVol) > 1e-4) { lastVol = av; a.volume = av; }
      }
      if (v < 0.004 && to === 0 && !a.paused) a.pause();
    },
    get state() { return { file: a.src.split('/').pop(), at: a.currentTime, volume: gain ? gain.gain.value : a.volume, wired: Boolean(gain), paused: a.paused }; },
  };
}

/**
 * The bosses' own music (one track each, the maker's: Downloads, 2026-12-06 "c'est leurs musiques, donc pas besoin de
 * musique de domaine"). A boss's track begins with its fight (the first frame of `fight`, after the ritual and the
 * summoning, which keep today's sound), comes in over `into` seconds, goes round and round with no click, and goes
 * out over `out` seconds when the fight is over (her fall, his death, leaving, a reset). It begins as he comes, with
 * his coming and not when the first blow may fall; it plays on while the game is stopped; and a fight begun again
 * has it from its beginning (his words, 2026-12-07: « elle doit démarrer avec l'animation de spawn », « quand j'appuie
 * sur échap la musique s'arrete », « faut pas », « quand je relance le fight elle se relance aussi »). While a boss's domain stands
 * the track goes on: a domain has no music of its own (DOMAIN_MUSIC).
 *
 * Plain <audio>, streamed as it arrives (nothing decoded whole, so nothing for a frame to wait on), on the wall clock
 * like the title's piece: a slowed second, a Cleave or a held instant moves nothing (it is never timed by the game's
 * dt). A recording that goes round is crossfaded with itself: `seam` seconds before its end its own beginning comes in
 * under it by an equal-power curve (cos, sin), so the sum of the two stays level and no step is heard; the second
 * element is made as soon as the first one's length is known (preloaded, kept paused), so that it is there, and
 * ready, long before the seam; if it is not ready when the seam comes, or it failed, the first goes round by itself
 * (a click, but never a hole).
 *
 * The files are in the repository, public/music/boss-<key>.ogg (the maker's own, royalty-free in his words: see
 * LICENCE-NOTES.md). The game still goes on with one missing: a file the page cannot play at all is let go for the
 * page and nothing throws; any other failure (the network) is tried again at the next fight.
 */
// (true gives a boss's domain its own music again: Carmilla's waltz of bells in src/sound.js. Her dancers' feet, the
// room's air, the glass, the hush and the cheer are sounds and stay either way. Lize's hymn was never wired.)
export const DOMAIN_MUSIC = false;
// (while the player's own Shrine stands with its chant, how much of a boss's track is taken away: 0 = none, as it is
// today, the two together; 0.6 would leave 4 in 10. Off until the maker has listened.)
export const CHANT_DUCK = 0;
//   length  its length in seconds: a server that does not say it (tools/serve.mjs sends no length) has the page report Infinity, or a guess, and a track cannot be crossfaded without knowing where its end is; what the page reports is used only for a track with none given
//   level   how loud each is played (the files are all brought to -16 LUFS, as the title's pieces are, and played 14 dB down: their peaks then sit 6 dB or more under Carmilla's `land` and the bangs of the rest, read from a render)
export const BOSS_TRACKS = {
  mahoraga: { file: 'boss-mahoraga.ogg', level: 0.19, length: 240.02 },
  // (hers since 2026-12-07 is "Light of the Holy Choir": « met moi cette musique pour le combat de lize », the file he named in his Downloads)
  lize: { file: 'boss-lize.ogg', level: 0.19, length: 303.02 },
  king: { file: 'boss-king.ogg', level: 0.19, length: 247.70 },
  briar: { file: 'boss-briar.ogg', level: 0.19, length: 262.03 },
  // (hers since 2026-12-07 is "Marie Antoinette's Court": « et marie antoinette's court pour carmilla »)
  carmilla: { file: 'boss-carmilla.ogg', level: 0.19, length: 480.00 },
};

export function createBossMusic({ base = 'music/', tracks = BOSS_TRACKS, into = 1.5, out = 2, seam = 6 } = {}) {
  const T = {}, failed = {};
  // (`fresh`: one has just been asked for where none was, or another: if it is the very one still going out, it begins again)
  let want = null, playing = null, off = false, quiet = false, hidden = false, under = 0, v = 0, u = 0, waiting = false, fetches = 0, last = performance.now(), vol = 1, fresh = false;
  const gate = () => !off && !quiet && !hidden;
  // (an element, put in its slot of the track: slot `n`, the one that sounds or the one that waits to come in under it)
  const mk = (tr, n) => {
    const a = new Audio();
    a.preload = 'auto'; a.volume = 0; a.src = base + tr.def.file; fetches++;
    a.addEventListener('playing', () => { tr.heard = true; });
    a.addEventListener('error', () => {
      if (a.failedOnce) return;
      a.failedOnce = true;
      try { a.pause(); } catch { /* done */ }
      if (tr.el[n] !== a) return;
      // (once it has been heard, a failure is only an element made again: from its beginning if it was the one sounding, in good time if it was the other. Before, the first failing: let go for this fight and made again at the next; failing twice, for good, since a page says "not supported" alike of a file it cannot play and of one it could not fetch)
      if (tr.heard) { a.bad = true; return; }
      failed[tr.key] = (failed[tr.key] ?? 0) + 1;
      if (failed[tr.key] >= 2) { tr.dead = true; for (const e of tr.el) try { e?.pause(); } catch { /* done */ } } else tr.broken = true;
    });
    tr.el[n] = a;
    return a;
  };
  const get = (k) => {
    if (!tracks[k]) return null;
    if (!T[k]) { T[k] = { key: k, def: tracks[k], el: [], cur: 0, x: 0, dead: (failed[k] ?? 0) >= 2, broken: false, again: 0, retry: 0, heard: false }; mk(T[k], 0); }
    return T[k];
  };
  // (a refusal for want of a key or a click is waited out; a pause that comes before it starts (AbortError) is nothing; only a file a page cannot play, and only that one's own, is let go for good)
  // (asked once while it loads, not again every tick: `starting` is cleared when the answer comes)
  const play = (a, tr) => {
    const now = performance.now();
    if (a.starting && now - a.starting < 3000) return;
    a.starting = now;
    a.play().then(() => { a.starting = 0; }, (e) => { a.starting = 0; if (e?.name === 'NotAllowedError') waiting = true; /* (a file it cannot have: the `error` of its element says so) */ });
  };
  const rewind = (tr) => { for (const e of tr.el) { if (!e) continue; try { e.pause(); e.currentTime = 0; } catch { /* as it is */ } } tr.cur = 0; tr.x = 0; tr.heard = false; tr.retry = 0; };
  const level = (tr) => tr.def.level * vol * (v * v * (3 - 2 * v)) * (1 - CHANT_DUCK * u);
  const step = () => {
    const now = performance.now(), dt = Math.min(0.2, (now - last) / 1000); last = now;
    // (asked for anew while it was still going out from the fight before: from its beginning, and in again)
    if (fresh) { fresh = false; if (playing !== null && playing === want && T[playing] && !T[playing].dead && !T[playing].broken) { rewind(T[playing]); v = 0; } }
    // (the one that is wanted; one that is playing is let go out before another comes in: never two at once)
    const on = gate(), switching = playing !== null && playing !== want, to = want && on && !switching && !T[want]?.dead ? 1 : 0;
    u += ((under ? 1 : 0) - u) * Math.min(1, dt * (under ? 1.4 : 0.5));
    // (it comes in from the moment it is heard, not from the moment it was asked for)
    const pt = playing && T[playing], hold = Boolean(pt && !pt.heard && !pt.dead && !pt.broken && v <= 0);
    if (hold) { /* waiting for the stream */ }
    else if (to > v) v = Math.min(1, v + dt / into);
    else if (to < v) v = Math.max(0, v - dt / (want && !switching && !on ? 0.35 : out));
    if (v <= 0 && playing !== null && (switching || want === null)) { const old = T[playing]; if (old) { rewind(old); if (old.broken) { for (const e of old.el) { if (!e) continue; try { e.removeAttribute('src'); e.load(); } catch { /* gone */ } } delete T[playing]; } } playing = null; }
    if (playing === null && want && on) { const tr = get(want); if (tr && !tr.dead) { playing = want; rewind(tr); } }
    const tr = playing && T[playing];
    if (!tr) return;
    if (tr.dead || tr.broken || v <= 0 && !on) { for (const e of tr.el) if (e && !e.paused) e.pause(); return; }
    // (an element that failed after it was heard is made again: the one that was sounding from its beginning, a hard step but never a silence; the one that waited, in good time before the seam)
    for (let n = 0; n < 2; n++) {
      const e = tr.el[n];
      if (!e?.bad) continue;
      tr.el[n] = undefined; tr.x = 0;
      try { e.removeAttribute('src'); e.load(); } catch { /* gone */ }
      if (n === tr.cur) { if (++tr.retry > 4) tr.broken = true; else mk(tr, n); } else tr.again = now + 8000;
    }
    if (tr.broken) return;
    const a = tr.el[tr.cur], d = tr.def.length ?? (Number.isFinite(a.duration) ? a.duration : Infinity), long = Number.isFinite(d) && d > seam * 3;
    // (the other is made only when the seam is near, so that no connection stands idle for four minutes: a server that does not give ranges drops it)
    if (long && !tr.el[1 - tr.cur] && d - a.currentTime < seam + 10 && now >= tr.again) mk(tr, 1 - tr.cur);
    const b0 = tr.el[1 - tr.cur], ready = Boolean(b0) && b0.readyState >= 3;
    // (`seam` seconds of the recording being left: its own beginning comes in under it, and when it is over they change places. An element that has reached its end reports itself paused, so the swap is taken before that is asked, and a little early: by then the one going out is at a fortieth of its level)
    let x = 0;
    if (long) {
      const left = d - a.currentTime;
      if (tr.x === 0 && !a.paused && !a.ended && left < seam && ready) { const b = b0; b.loop = false; try { b.currentTime = 0; } catch { /* as it is */ } play(b, tr); tr.x = 1e-4; }
      if (tr.x > 0) {
        tr.x = Math.min(1, Math.max(1e-4, 1 - left / seam));
        if (left <= 0.12 || a.ended || tr.x >= 0.98) { a.pause(); try { a.currentTime = 0; } catch { /* as it is */ } tr.cur = 1 - tr.cur; tr.x = 0; }
      }
      x = tr.x;
    }
    // (it goes round by itself, as the stream would, unless its own beginning is coming in under it: with the length not known, or no second to be had, or the second not ready when the seam comes, that is a click and never a hole or a stop)
    tr.el.forEach((e, n) => { if (!e) return; const wantLoop = !(tr.x > 0 && n === tr.cur); if (e.loop !== wantLoop) e.loop = wantLoop; });
    const cur = tr.el[tr.cur], nxt = tr.el[1 - tr.cur];
    if (x > 0 && nxt) {
      const nv = Math.min(1, level(tr) * Math.sin(x * Math.PI / 2)), cv = Math.min(1, level(tr) * Math.cos(x * Math.PI / 2));
      if (Math.abs(nxt.volume - nv) > 1e-4) nxt.volume = nv;
      if (Math.abs(cur.volume - cv) > 1e-4) cur.volume = cv;
    } else {
      const cv = Math.min(1, level(tr));
      if (Math.abs(cur.volume - cv) > 1e-4) cur.volume = cv;
      if (nxt && !nxt.paused) nxt.pause();
    }
    if (on && !waiting && cur.paused && (v > 0 || hold) && !tr.dead) play(cur, tr);
    if (on && x > 0 && nxt && nxt.paused && !waiting) play(nxt, tr);
  };
  setInterval(step, 40);
  return {
    tracks,
    /** Each frame: which boss is in his fight (a key of BOSS_TRACKS, or null), and whether `under` the player's Shrine chant stands. The clock here is the page's own. */
    drive(key, isQuiet, isUnder = false) { const k = key && tracks[key] ? key : null; if (k && k !== want) fresh = true; want = k; if (isQuiet !== undefined) quiet = Boolean(isQuiet); under = Boolean(isUnder); },
    set off(x) { off = Boolean(x); }, set quiet(x) { quiet = Boolean(x); },
    set hidden(x) { hidden = Boolean(x); },
    /** How loud, of each track's own level (Settings: the whole, by the music's share). */
    set volume(x) { vol = Math.max(0, Number(x) || 0); },
    /** A key or a click has been made: a page may now make sound. */
    wake() { if (waiting) { waiting = false; } },
    get playing() { return playing; },
    /** For the checks: which is playing, how far in, how loud, how much of the seam, whether it was refused, how many files were asked for. */
    get state() { const tr = playing && T[playing], a = tr?.el[tr.cur]; return { key: playing, want, gain: v, volume: a ? a.volume : 0, at: a ? a.currentTime : 0, seam: tr?.x ?? 0, paused: a ? a.paused : true, dead: Object.keys(T).filter((k) => T[k].dead), fetches, under: u }; },
  };
}
