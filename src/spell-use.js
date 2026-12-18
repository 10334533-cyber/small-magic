// Which spells are cast, for the game's numbers (events.js: spells_used). Counted as they are cast and said as
// spans, as hands_ended is: Patch's play page sends what it has heard when its tab goes out of sight or is closed,
// and what the game says while the tab is closing comes too late to be sent, so it is said as it goes.
//   still   after a minute of play with anything cast in it, or after two minutes of play with nothing; no more
//           than STILLS of those a page (Patch keeps 200 events a play, with everything else the game says)
//   hidden  the page goes out of sight
//   left    the game is left (for the title, or another mode in the same page), or the page is, with some unsaid
// Each says only its own span, so that they add up; one with nothing in it is not said; and but for `left`, they
// are a minute apart at least. Seconds are seconds of play: in a mode, begun, not paused, the page in sight.
import { track, topOf, secs } from './events.js';

const STILLS = 90, EVERY = 60, IDLE = 120, APART = 60000;
// (named as boss_ended names what did the damage: the spell's own key, but for these four)
const AS = { explosion: 'blast', smite: 'spear', vermilion: 'red', zenith: 'sun' };
// (12 props at most: mode, seconds, casts, top_spells and why, and the seven spells cast most in the span)
const KEPT = 7;

/** `mode()`: the mode being played (sandbox, boss, practise, friend, quick, versus), or null when nothing is. */
export function createSpellUse({ mode, onCast }) {
  let span = null, saidAt = -1e9, stills = 0, ranAt = 0;
  const fresh = (m) => ({ mode: m, seconds: 0, by: {} });
  function say(why) {
    if (!span) return;
    const casts = Object.values(span.by).reduce((a, n) => a + n, 0), seconds = secs(span.seconds);
    if (!casts && span.seconds < 1) return;
    const most = Object.entries(span.by).sort((a, b) => b[1] - a[1]).slice(0, KEPT);
    track('spells_used', { mode: span.mode, seconds, casts, ...Object.fromEntries(most), top_spells: topOf(span.by), why });
    if (why === 'still') stills++;
    saidAt = performance.now();
    span = fresh(span.mode);
  }
  return {
    /** A spell of the player's was cast, by its key (spells.js, or the duel's: fire, spark, blast, frost, ward, wall). */
    cast(key) {
      const m = mode();
      if (!m || !key) return;
      if (span && span.mode !== m) { say('left'); span = fresh(m); }
      span ??= fresh(m);
      const k = AS[key] ?? key;
      span.by[k] = (span.by[k] ?? 0) + 1;
      onCast?.(k);
    },
    /** Each frame: the seconds of play, and the minute's span said when it is due. */
    tick() {
      const now = performance.now(), dt = ranAt ? Math.min(0.25, (now - ranAt) / 1000) : 0;
      ranAt = now;
      const m = mode();
      if (!m) return;
      if (span && span.mode !== m) { say('left'); span = fresh(m); }
      span ??= fresh(m);
      span.seconds += dt;
      if (stills >= STILLS || now - saidAt < APART) return;
      const any = Object.keys(span.by).length > 0;
      if (span.seconds >= (any ? EVERY : IDLE)) say('still');
    },
    /** Said now: `hidden` (at most once a minute) or `left`. */
    said(why) { if (why === 'hidden' && performance.now() - saidAt < APART) return; say(why); },
    /** (for checks) */
    get span() { return span; },
  };
}
