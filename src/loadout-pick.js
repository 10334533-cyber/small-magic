// The profile's Spells tab (standings.js): which spells you take into a duel, and on which key (duel-loadout.js).
//
// Across the top, your keys, each with what is on it; under them, every spell a duel may hold. Pick a key, then a
// spell, and it is on that key (if it was on another, the two change places: the Great Shield onto the right button
// puts the Ward where the Shield was). What is chosen is kept on this device, signed in or not, and is yours in every
// duel you play here until it is changed.
import { SLOTS, POOL, MADE, spellOf, kept, keep } from './duel-loadout.js';

const CSS = `
  .loadout { width: 100%; box-sizing: border-box; padding: 0 calc(var(--u) * 2); height: 100%; display: flex; flex-direction: column; justify-content: center; color: #f6ead0; user-select: none; }
  .loadout .lo-sub { text-align: center; font-size: calc(var(--u) * 1.45); font-style: italic; opacity: .6; margin-bottom: calc(var(--u) * 2.2); }
  .loadout .lo-keys { display: grid; grid-template-columns: repeat(${SLOTS.length}, 1fr); gap: calc(var(--u) * 1.4); margin-bottom: calc(var(--u) * 2.4); }
  .loadout .lo-slot { position: relative; display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * .8); padding: calc(var(--u) * 1.6) calc(var(--u) * .6) calc(var(--u) * 1.2); border-radius: calc(var(--u) * 1); cursor: pointer; background: rgba(255,240,200,.04); box-shadow: 0 0 0 1px rgba(244,220,166,.18); transition: box-shadow .12s, background .12s; }
  .loadout .lo-slot:hover { background: rgba(255,240,200,.08); }
  .loadout .lo-slot.lo-at { background: rgba(255,214,120,.12); box-shadow: 0 0 0 2px #f4dca6, 0 0 calc(var(--u) * 2.4) rgba(255,200,90,.35); }
  .loadout .lo-cap { position: absolute; top: calc(var(--u) * -1.3); left: 50%; transform: translateX(-50%); white-space: nowrap; padding: calc(var(--u) * .2) calc(var(--u) * .7); border-radius: calc(var(--u) * .6); background: #f4dca6; color: #1a1206; font-size: calc(var(--u) * 1.4); text-align: center; text-shadow: none; }
  .loadout .lo-med { width: calc(var(--u) * 7.6); height: calc(var(--u) * 7.6); border-radius: 50%; position: relative; filter: drop-shadow(0 .3vh .6vh rgba(6,4,16,.7)); }
  .loadout .lo-med img { width: 100%; height: 100%; display: block; }
  .loadout .lo-med::after { content: ''; position: absolute; inset: -.35vh; border-radius: 50%; box-shadow: 0 0 0 1.5px var(--c); opacity: .7; }
  .loadout .lo-nm { font-size: calc(var(--u) * 1.6); text-align: center; }
  .loadout .lo-pool { display: grid; grid-template-columns: repeat(${POOL.length}, 1fr); gap: calc(var(--u) * .6); }
  .loadout .lo-sp { position: relative; display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * .5); padding: calc(var(--u) * 1) calc(var(--u) * .3); border-radius: calc(var(--u) * .9); cursor: pointer; transition: background .12s; }
  .loadout .lo-sp:hover { background: rgba(255,240,200,.08); }
  .loadout .lo-sp .lo-med { width: calc(var(--u) * 5.6); height: calc(var(--u) * 5.6); }
  .loadout .lo-sp.lo-held .lo-med { filter: grayscale(.2) brightness(.75) drop-shadow(0 .3vh .6vh rgba(6,4,16,.7)); }
  .loadout .lo-sp .lo-nm { font-size: calc(var(--u) * 1.35); }
  .loadout .lo-sp .lo-on { font-size: calc(var(--u) * 1.15); letter-spacing: .12em; color: #f4dca6; min-height: calc(var(--u) * 1.5); }
  .loadout .lo-sp .lo-new { font-size: calc(var(--u) * 1.05); letter-spacing: .18em; text-transform: uppercase; color: #ffb35c; min-height: calc(var(--u) * 1.5); }
  .loadout .lo-sp .lo-ult { font-size: calc(var(--u) * 1.05); letter-spacing: .18em; text-transform: uppercase; color: #7cc4ff; min-height: calc(var(--u) * 1.5); }
  .loadout .lo-how { min-height: calc(var(--u) * 2); margin: calc(var(--u) * 1.8) 0 0; text-align: center; font-size: calc(var(--u) * 1.45); font-style: italic; opacity: .8; }
  .loadout .lo-foot { display: flex; justify-content: center; margin-top: calc(var(--u) * 1.6); }
  #standings .loadout button.lo-made { font: inherit; font-size: calc(var(--u) * 1.3); letter-spacing: .24em; text-transform: uppercase; border: 0; border-radius: 99px; padding: calc(var(--u) * .7) calc(var(--u) * 2.2); cursor: pointer; color: #f4dca6; background: transparent; box-shadow: 0 0 0 1px rgba(244,220,166,.5); }
`;
/** Spells new to the duel, marked as such. */
const NEW = new Set(['gaze', 'shield', 'earth', 'singularity']);
/** The right button's cap says so in a word. */
const capOf = (sl) => (sl.mouse === 2 ? 'Right' : sl.key);

/** `set(list)`: told the loadout chosen, each time it changes. `hear(what)`: 'move' or 'choose', for the menu's sounds. */
export function createLoadoutPick({ set = () => {}, hear = () => {} } = {}) {
  let list = kept(), at = 0, view = null;
  const medOf = (s) => `<span class="lo-med" style="--c:${s.c}"><img src="ui/${s.art}.webp" alt="" draggable="false"></span>`;
  /** The spell on the key picked: where it was on another, the two change places. */
  function put(k) {
    const was = list.indexOf(k), next = [...list];
    if (was >= 0) next[was] = next[at];
    next[at] = k;
    list = keep(next); set([...list]); hear('choose');
    at = (at + 1) % SLOTS.length;
    draw();
  }
  function draw() {
    if (!view?.isConnected) return;
    const tag = (s, i) => (i >= 0 ? `<div class="lo-on">On ${capOf(SLOTS[i])}</div>` : s.ult ? '<div class="lo-ult">Ultimate</div>' : `<div class="lo-new">${NEW.has(s.k) ? 'New' : ''}</div>`);
    view.querySelector('.lo-keys').innerHTML = SLOTS.map((sl, i) => { const s = spellOf(list[i]); return `<div class="lo-slot${i === at ? ' lo-at' : ''}" data-slot="${i}"><span class="lo-cap">${capOf(sl)}</span>${medOf(s)}<div class="lo-nm">${s.name}</div></div>`; }).join('');
    view.querySelector('.lo-pool').innerHTML = POOL.map((s) => { const i = list.indexOf(s.k); return `<div class="lo-sp${i >= 0 ? ' lo-held' : ''}" data-k="${s.k}">${medOf(s)}<div class="lo-nm">${s.name}</div>${tag(s, i)}</div>`; }).join('');
  }
  function click(e) {
    const t = e.target.closest('[data-slot],[data-k],[data-made]'); if (!t) return;
    e.stopPropagation();
    if (t.dataset.slot !== undefined) { at = Number(t.dataset.slot); hear('move'); draw(); }
    else if (t.dataset.k) put(t.dataset.k);
    else if (t.dataset.made !== undefined) { list = keep(MADE); set([...list]); hear('choose'); at = 0; draw(); }
  }
  function over(e) {
    const t = e.target.closest('[data-k],[data-slot]'), k = t?.dataset.k ?? (t ? list[Number(t.dataset.slot)] : null);
    view.querySelector('.lo-how').textContent = k ? `${spellOf(k).name}: ${spellOf(k).how}` : '';
  }
  return {
    /** Drawn into the profile's view. */
    mount(el) {
      list = kept(); view = el;
      el.innerHTML = `<style>${CSS}</style><div class="loadout"><div class="lo-sub">Pick a key, then a spell</div><div class="lo-keys"></div><div class="lo-pool"></div><div class="lo-how"></div><div class="lo-foot"><button type="button" class="lo-made" data-made>As made</button></div></div>`;
      el.querySelector('.loadout').addEventListener('click', click);
      el.querySelector('.loadout').addEventListener('mouseover', over);
      draw();
    },
    /** A key (the profile's own, while this tab is shown): a slot's key picks it. True if it was taken. */
    key(e) { const i = SLOTS.findIndex((sl) => sl.code && sl.code === e.code); if (i < 0) return false; at = i; hear('move'); draw(); return true; },
    get list() { return [...list]; },
    /** (for tools: the spell `k` put on the key of slot `i`) */
    pick(i, k) { at = i; put(k); },
  };
}
