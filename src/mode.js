// Which duel is played: the Arena (the old stones, and the spells the duel took from the sandbox) or Classic (the meadow
// itself, and the duel's first spells: fire and lightning, the ward, the wall, the explosion and frost). It is chosen on
// the Duels page (duel-select.js), and kept; the page is made for one, so changing it opens the page again (main.js).
// Only the Arena is ranked and has Quick match; Classic is played with friends and in practice (server/room.js).
const q = (() => { try { return new URLSearchParams(location.search); } catch { return new URLSearchParams(); } })();
export const CLASSIC = q.has('classic');
export const MODE = CLASSIC ? 'classic' : 'arena';
/** The rating each is ranked by (stats.json). */
// (only the Arena is ranked: Classic is played with friends and in practice, server/room.js)
export const RATING = CLASSIC ? null : 'rating';
/** Where the choice is kept, from one visit to the next. */
export const KEPT = 'small-magic.duel-mode';
/** The page opened again for the other: the same address, with or without `classic`. */
export function urlFor(mode, extra = {}) {
  const u = new URL(location.href);
  u.searchParams.delete('classic');
  if (mode === 'classic') u.searchParams.set('classic', '');
  for (const [k, v] of Object.entries(extra)) if (v == null) u.searchParams.delete(k); else u.searchParams.set(k, v);
  return u.toString().replace(/\b(classic)=(?=&|$)/g, '$1');
}
