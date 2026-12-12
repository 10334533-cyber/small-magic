// The spell book's page for a duel: which spells you take into it, and on which key (duel-loadout.js).
//
// Opened from the title (Spells) or in Practise (B). Across the top, your keys, each with what is on it; under them,
// every spell a duel may hold. Pick a key, then a spell, and it is on that key (if it was on another, the two change
// places). What is chosen is kept on this device, and is yours in every duel you play here until it is changed.
import { SLOTS, POOL, MADE, spellOf, kept, keep } from './duel-loadout.js';

const CSS = `
  #loadout { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: rgba(8,5,20,.55); color: #f6ead0; font: 600 1.7vh/1.3 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; user-select: none; text-shadow: 0 1px 4px rgba(6,4,16,.8); }
  #loadout[hidden] { display: none; }
  #loadout .book { width: min(92vw, 96vh); padding: 3vh 3.4vh 2.6vh; border-radius: 1.4vh; background: radial-gradient(120% 90% at 50% 0%, rgba(44,30,86,.96), rgba(14,9,32,.97)); box-shadow: 0 0 0 1px rgba(244,220,166,.4), inset 0 0 0 .5vh rgba(244,220,166,.06), 0 2vh 6vh rgba(0,0,0,.6); }
  #loadout h2 { margin: 0 0 .4vh; text-align: center; font-size: 1.6vh; font-weight: 400; letter-spacing: .42em; text-transform: uppercase; color: #f4dca6; }
  #loadout .sub { text-align: center; font-size: 1.35vh; font-style: italic; opacity: .6; margin-bottom: 2.2vh; }
  #loadout .keys { display: grid; grid-template-columns: repeat(${SLOTS.length}, 1fr); gap: 1.6vh; margin-bottom: 2.6vh; }
  #loadout .slot { position: relative; display: flex; flex-direction: column; align-items: center; gap: .9vh; padding: 1.6vh 1vh 1.4vh; border-radius: 1vh; cursor: pointer; background: rgba(255,240,200,.04); box-shadow: 0 0 0 1px rgba(244,220,166,.18); transition: box-shadow .12s, background .12s; }
  #loadout .slot:hover { background: rgba(255,240,200,.08); }
  #loadout .slot.on { background: rgba(255,214,120,.12); box-shadow: 0 0 0 2px #f4dca6, 0 0 2.4vh rgba(255,200,90,.35); }
  #loadout .cap { position: absolute; top: -1.3vh; left: 50%; transform: translateX(-50%); min-width: 2.6vh; padding: .2vh .7vh; border-radius: .6vh; background: #f4dca6; color: #1a1206; font-size: 1.5vh; text-align: center; text-shadow: none; }
  #loadout .med { width: 8.4vh; height: 8.4vh; border-radius: 50%; position: relative; filter: drop-shadow(0 .3vh .6vh rgba(6,4,16,.7)); }
  #loadout .med img { width: 100%; height: 100%; display: block; }
  #loadout .med::after { content: ''; position: absolute; inset: -.35vh; border-radius: 50%; box-shadow: 0 0 0 1.5px var(--c); opacity: .7; }
  #loadout .nm { font-size: 1.6vh; text-align: center; }
  #loadout .pool { display: grid; grid-template-columns: repeat(auto-fill, minmax(12.5vh, 1fr)); gap: 1.2vh; }
  #loadout .sp { display: flex; flex-direction: column; align-items: center; gap: .6vh; padding: 1.1vh .6vh; border-radius: .9vh; cursor: pointer; transition: background .12s; }
  #loadout .sp:hover { background: rgba(255,240,200,.08); }
  #loadout .sp .med { width: 6.4vh; height: 6.4vh; }
  #loadout .sp.held .med { filter: grayscale(.2) brightness(.75) drop-shadow(0 .3vh .6vh rgba(6,4,16,.7)); }
  #loadout .sp .on { font-size: 1.2vh; letter-spacing: .12em; color: #f4dca6; min-height: 1.5vh; }
  #loadout .sp .new { font-size: 1.05vh; letter-spacing: .18em; text-transform: uppercase; color: #ffb35c; min-height: 1.5vh; }
  #loadout .how { min-height: 2vh; margin: 2vh 0 0; text-align: center; font-size: 1.4vh; font-style: italic; opacity: .8; }
  #loadout .foot { display: flex; justify-content: center; gap: 1.6vh; margin-top: 2vh; }
  #loadout button { font: inherit; font-size: 1.35vh; letter-spacing: .24em; text-transform: uppercase; border: 0; border-radius: 99px; padding: .8vh 2.4vh; cursor: pointer; }
  #loadout button.go { color: #1a1206; background: #f4dca6; }
  #loadout button.made { color: #f4dca6; background: transparent; box-shadow: 0 0 0 1px rgba(244,220,166,.5); }
`;
/** Spells new to the duel, marked as such in the book. */
const NEW = new Set(['gaze', 'shield', 'earth']);

/** `set(list)`: told the loadout chosen, each time it changes. `closed()`: told it was put away. */
export function createLoadoutPick({ set = () => {}, closed = () => {} } = {}) {
  let el = null, shown = false, list = kept(), at = 0;
  const medOf = (s) => `<span class="med" style="--c:${s.c}"><img src="ui/${s.art}.webp" alt="" draggable="false"></span>`;
  function build() {
    el = document.createElement('div'); el.id = 'loadout'; el.hidden = true;
    el.innerHTML = `<style>${CSS}</style><div class="book"><h2>Spell book</h2><div class="sub">Pick a key, then a spell</div><div class="keys"></div><div class="pool"></div><div class="how"></div>
      <div class="foot"><button type="button" class="made" data-made>As made</button><button type="button" class="go" data-done>Done</button></div></div>`;
    // (its clicks and keys are its own: none of them casts, looks or takes the mouse)
    for (const t of ['mousedown', 'mouseup', 'click', 'pointerdown', 'wheel', 'contextmenu']) el.addEventListener(t, (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      const t = e.target.closest('[data-slot],[data-k],[data-made],[data-done]'); if (!t) return;
      if (t.dataset.slot !== undefined) { at = Number(t.dataset.slot); draw(); }
      else if (t.dataset.k) put(t.dataset.k);
      else if (t.dataset.made !== undefined) { list = keep(MADE); set([...list]); draw(); }
      else if (t.dataset.done !== undefined) api.shown = false;
    });
    el.addEventListener('mouseover', (e) => { const t = e.target.closest('[data-k],[data-slot]'); const k = t?.dataset.k ?? (t ? list[Number(t.dataset.slot)] : null); el.querySelector('.how').textContent = k ? `${spellOf(k).name}: ${spellOf(k).how}` : ''; });
    document.body.appendChild(el);
  }
  /** The spell on the key picked: where it was on another, the two change places. */
  function put(k) {
    const was = list.indexOf(k), next = [...list];
    if (was >= 0) next[was] = next[at];
    next[at] = k;
    list = keep(next); set([...list]);
    at = (at + 1) % SLOTS.length;
    draw();
  }
  function draw() {
    if (!el) return;
    el.querySelector('.keys').innerHTML = SLOTS.map((sl, i) => { const s = spellOf(list[i]); return `<div class="slot${i === at ? ' on' : ''}" data-slot="${i}"><span class="cap">${sl.key}</span>${medOf(s)}<div class="nm">${s.name}</div></div>`; }).join('');
    el.querySelector('.pool').innerHTML = POOL.map((s) => { const i = list.indexOf(s.k); return `<div class="sp${i >= 0 ? ' held' : ''}" data-k="${s.k}">${medOf(s)}<div class="nm">${s.name}</div>${i >= 0 ? `<div class="on">On ${SLOTS[i].key}</div>` : `<div class="new">${NEW.has(s.k) ? 'New' : ''}</div>`}</div>`; }).join('');
  }
  // (the keys of the slots pick them; Esc or B puts it away)
  addEventListener('keydown', (e) => {
    if (!shown) return;
    const i = SLOTS.findIndex((sl) => sl.code === e.code);
    if (i >= 0) { at = i; draw(); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.code === 'Escape' || e.code === 'KeyB') { api.shown = false; e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  const api = {
    get shown() { return shown; },
    set shown(v) {
      if (!el) build();
      const was = shown; shown = Boolean(v); el.hidden = !shown;
      if (shown) { list = kept(); draw(); document.exitPointerLock?.(); }
      else if (was) closed();
    },
    get list() { return [...list]; },
    /** (for tools: the spell `k` put on the key of slot `i`) */
    pick(i, k) { at = i; put(k); },
  };
  return api;
}
