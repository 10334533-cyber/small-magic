// Which place the game is played in: the meadow (as it always was), or Shibuya, a city after the arc of that name,
// by night: a scramble crossing under towers of concrete and lit glass, and block after block of them about it, half
// a kilometre across, every piece of which can be broken (city.js: its plan).
// Or the Vale: the meadow at the middle of a country thirty times its size (two kilometres across), made in Blender
// and read from a file (vale.js; tools/vale-map.py): a river, a lake, a gorge, hills, a tableland, mountains round
// it, woods, and a village north of the ford, all of which can be broken as the meadow can.
// Chosen by the address (?map=shibuya, ?map=vale, ?map=meadow) or in Settings (kept from one visit to the next).
const asked = (() => {
  try { const q = new URLSearchParams(location.search).get('map'); if (q) return q; } catch { /* no address */ }
  try { return localStorage.getItem('small-magic.map'); } catch { return null; }
})();
/** The name of the place: 'meadow', 'shibuya' or 'vale'. */
export const PLACE = asked === 'shibuya' ? 'shibuya' : asked === 'vale' ? 'vale' : 'meadow';
/** Whether it is the city. */
export const CITY = PLACE === 'shibuya';
/** Whether it is the Vale. */
export const VALE = PLACE === 'vale';
/** Keeps the place for the next visit, and goes there now. */
export function goTo(place) {
  try { localStorage.setItem('small-magic.map', place); } catch { /* nowhere to keep it */ }
  const u = new URL(location.href); u.searchParams.delete('map'); location.href = u.toString();
}
