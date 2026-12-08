// Training: the rival made to do as it is told, as in a fighting game's training room. A panel (T to show or hide it)
// says how it behaves (it stands still, it only moves and dodges, or it fights as it would), and which of its attacks
// it throws at them again and again, and how often. Its blows are counted, never taken off (as the dummy's are).

const NAMES = {
  red: 'Red', redshot: 'Red shot', blue: 'Blue', hollow: 'Hollow Purple (Gojo)', earth: 'Earth', grid: 'Lattice', slash: 'Flying slash (Cleave)', fire: 'Fire',
  wind: 'Wind', zoltraak: 'Zoltraak', great: 'Great Zoltraak', singularity: 'Singularity', tornado: 'Tornado', cleave: 'Cleave',
  purple: 'Purple', domain: 'Domain', barrier: 'Barrier', melee: 'Staff (melee)',
};

export function createTraining({ rival, parent = document.body }) {
  const css = `
    #training { position: fixed; right: 24px; top: 140px; z-index: 30; width: 260px; padding: 14px 16px 12px; border-radius: 14px;
      background: rgba(17, 12, 34, .82); border: 1px solid #f1d9a466; box-shadow: 0 4px 18px #0009; color: #f6ead0;
      font: 600 12px/1.3 Georgia, serif; letter-spacing: .06em; pointer-events: auto; }
    body.menued #training, body.shot #training { display: none; }
    #training h3 { margin: 0 0 10px; font-size: 13px; letter-spacing: .2em; text-transform: uppercase; }
    #training .row { margin: 0 0 10px; }
    #training .lbl { opacity: .75; margin-bottom: 5px; text-transform: uppercase; font-size: 10px; letter-spacing: .16em; }
    #training .seg { display: flex; gap: 4px; }
    #training .seg button { flex: 1; font: inherit; color: inherit; background: #0006; border: 1px solid #f1d9a455; border-radius: 8px; padding: 6px 0; cursor: pointer; }
    #training .seg button.on { background: #6a3fa0; border-color: #f1d9a4; }
    #training select, #training input[type=range] { width: 100%; font: inherit; color: #f6ead0; background: #0007; border: 1px solid #f1d9a455; border-radius: 8px; padding: 5px; }
    #training .hint { opacity: .55; font-size: 10px; margin-top: 4px; }`;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'training'; root.hidden = true;
  root.innerHTML = `<h3>Training</h3>
    <div class="row"><div class="lbl">The rival</div><div class="seg" data-k="mode"><button data-v="still">Still</button><button data-v="move">Moves</button><button data-v="fight">Fights</button></div></div>
    <div class="row"><div class="lbl">Attack, again and again</div><select data-k="spell"><option value="">None</option></select></div>
    <div class="row"><div class="lbl">Every <span data-k="everyN"></span> s</div><input type="range" data-k="every" min="0.5" max="6" step="0.5"></div>
    <div class="hint">T: show or hide this · click outside to play</div>`;
  parent.appendChild(root);
  const sel = root.querySelector('select');
  for (const k of ['slash', ...rival.spellsKnown.filter((k) => k !== 'grid'), 'melee']) { const o = document.createElement('option'); o.value = k; o.textContent = NAMES[k] ?? k; sel.appendChild(o); }
  const state = { mode: 'fight', spell: null, every: 2 };
  const apply = () => {
    rival.training = { ...state };
    for (const b of root.querySelectorAll('.seg button')) b.classList.toggle('on', b.dataset.v === state.mode);
    sel.value = state.spell ?? ''; root.querySelector('[data-k=every]').value = state.every; root.querySelector('[data-k=everyN]').textContent = state.every;
  };
  root.querySelector('.seg').addEventListener('click', (e) => { const v = e.target.dataset?.v; if (v) { state.mode = v; apply(); } });
  sel.addEventListener('change', () => { state.spell = sel.value || null; apply(); });
  root.querySelector('[data-k=every]').addEventListener('input', (e) => { state.every = Number(e.target.value); apply(); });
  // (its clicks are its own: they do not take the mouse back into the game)
  for (const ev of ['mousedown', 'click', 'pointerdown']) root.addEventListener(ev, (e) => e.stopPropagation());
  let on = false;
  addEventListener('keydown', (e) => {
    if (!on || e.code !== 'KeyT' || e.repeat) return;
    root.hidden = !root.hidden;
    if (!root.hidden) document.exitPointerLock?.();
  });
  return {
    /** Training begun: the panel shown, the rival as it is told. */
    start() { on = true; root.hidden = false; apply(); document.exitPointerLock?.(); },
    stop() { on = false; root.hidden = true; rival.training = null; },
    get on() { return on; },
  };
}
