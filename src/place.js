// Which place the game is played in: the meadow (as it always was), or Shibuya, a city after the arc of that name,
// by night: a scramble crossing under towers of concrete and lit glass, and block after block of them about it, half
// a kilometre across, every piece of which can be broken (city.js: its plan).
// Chosen by the address (?map=shibuya, ?map=meadow) or in Settings (kept from one visit to the next).
const asked = (() => {
  try { const q = new URLSearchParams(location.search).get('map'); if (q) return q; } catch { /* no address */ }
  try { return localStorage.getItem('small-magic.map'); } catch { return null; }
})();
/** The name of the place: 'meadow' or 'shibuya'. */
export const PLACE = asked === 'shibuya' ? 'shibuya' : 'meadow';
/** Whether it is the city. */
export const CITY = PLACE === 'shibuya';
/** Keeps the place for the next visit, and goes there now. */
export function goTo(place) {
  try { localStorage.setItem('small-magic.map', place); } catch { /* nowhere to keep it */ }
  const u = new URL(location.href); u.searchParams.delete('map'); location.href = u.toString();
}
