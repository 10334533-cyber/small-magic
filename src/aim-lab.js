// The aim playground: how far off your look the Constellation and Vermilion still find the rival (their aim help),
// tried live. L in Practise opens it: a slider for each, in degrees, and each one's cone drawn round the crosshair.
// What is set is kept on this device, until Reset, and is your aim help in Practise only: a room match always plays
// the duel's own aim help, the same for both players.
const KEPT = 'small-magic.aim';
const DEG = Math.PI / 180;
const SPELLS = [
  { k: 'con', name: 'Constellation', c: '#c9a8ff' },
  { k: 'ver', name: 'Vermilion', c: '#ff6a4a' },
];
const CSS = `
  #aim-lab { position: fixed; right: 2.4vh; top: 12vh; z-index: 40; width: 34vh; padding: 2vh 2.2vh 1.8vh; border-radius: 1.2vh; background: rgba(10,7,22,.86); box-shadow: 0 0 0 1px rgba(244,220,166,.28), 0 1vh 4vh rgba(0,0,0,.5); color: #f6ead0; font: 1.6vh/1.3 Georgia, serif; user-select: none; }
  #aim-lab[hidden] { display: none; }
  #aim-lab h3 { margin: 0 0 1.4vh; font-size: 1.3vh; font-weight: 400; letter-spacing: .32em; text-transform: uppercase; color: #f4dca6; }
  #aim-lab .row { margin-bottom: 1.6vh; }
  #aim-lab .top { display: flex; align-items: baseline; justify-content: space-between; }
  #aim-lab .top b { font-weight: 400; } #aim-lab .top span { font-variant-numeric: tabular-nums; color: var(--c); font-size: 2vh; }
  #aim-lab input[type=range] { width: 100%; margin: .8vh 0 0; accent-color: var(--c); }
  #aim-lab .was { font-size: 1.15vh; letter-spacing: .08em; opacity: .55; }
  #aim-lab .foot { display: flex; align-items: center; justify-content: space-between; gap: 1vh; margin-top: .4vh; font-size: 1.3vh; }
  #aim-lab label { display: flex; align-items: center; gap: .6vh; cursor: pointer; }
  #aim-lab button { font: inherit; font-size: 1.25vh; letter-spacing: .2em; text-transform: uppercase; color: #1a1206; background: #f4dca6; border: 0; border-radius: 99px; padding: .5vh 1.4vh; cursor: pointer; }
  #aim-lab .hint { margin-top: 1.2vh; font-size: 1.15vh; font-style: italic; opacity: .55; }
  #aim-cones { position: fixed; inset: 0; z-index: 39; pointer-events: none; }
  #aim-cones[hidden] { display: none; }
  #aim-cones circle { fill: none; stroke-width: 1.5; stroke-dasharray: 6 5; opacity: .85; }
`;

/** `rules`: the duel kit's KIT_RULES (its `con.lock` and `ver.lock`, radians). `camera`: the view, for the cones.
 * `mind()`: Practise's rival's mind, calmed while the panel is up (he walks about and casts nothing) unless Fights is ticked. */
export function createAimLab({ rules, camera, dom, mind = () => null }) {
  const made = Object.fromEntries(SPELLS.map(({ k }) => [k, rules[k].lock]));
  // (`mine`: this device's own aim help, in radians; the rules carry it only while no room match is on)
  const mine = { ...made };
  let inRoom = false;
  const put = () => { for (const { k } of SPELLS) rules[k].lock = inRoom ? made[k] : mine[k]; };
  const set = (k, deg) => { mine[k] = Math.max(0, Math.min(60, deg)) * DEG; put(); };
  // (what this device keeps is its own aim help from the start, opened or not)
  try { const kept = JSON.parse(localStorage.getItem(KEPT) ?? 'null'); if (kept) for (const { k } of SPELLS) if (Number.isFinite(kept[k])) set(k, kept[k]); } catch { /* nothing kept */ }
  const keep = () => { try { localStorage.setItem(KEPT, JSON.stringify(Object.fromEntries(SPELLS.map(({ k }) => [k, Math.round(mine[k] / DEG * 10) / 10])))); } catch { /* nowhere to keep it */ } };

  let el = null, cones = null, shown = false, wasCalm = false;
  const fights = () => el?.querySelector('[data-fights]')?.checked ?? false;
  const calm = () => { const m = mind(); if (m) m.calm = shown && !fights() ? true : wasCalm; };
  const deg = (k) => Math.round(mine[k] / DEG);
  function build() {
    el = document.createElement('div'); el.id = 'aim-lab'; el.hidden = true;
    el.innerHTML = `<style>${CSS}</style><h3>Aim help</h3>${SPELLS.map(({ k, name, c }) => `<div class="row" style="--c:${c}"><div class="top"><b>${name}</b><span data-v="${k}"></span></div><input type="range" min="0" max="40" step="1" data-k="${k}"><div class="was">Made ${Math.round(made[k] / DEG)}°</div></div>`).join('')}
      <div class="foot"><label><input type="checkbox" data-cones checked> Cones</label><label><input type="checkbox" data-fights> Rival fights</label><button type="button" data-reset>Reset</button></div><div class="hint">Drag a slider, then click the game to try it. L frees the mouse again, or closes.</div>`;
    // (the panel's clicks and keys are its own: none of them casts, looks or takes the mouse)
    for (const t of ['mousedown', 'mouseup', 'click', 'pointerdown', 'wheel']) el.addEventListener(t, (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => { if (e.code !== 'KeyL') e.stopPropagation(); });
    el.addEventListener('input', (e) => { const k = e.target.dataset?.k; if (!k) return; set(k, Number(e.target.value)); keep(); draw(); });
    el.querySelector('[data-reset]').addEventListener('click', () => { for (const { k } of SPELLS) mine[k] = made[k]; put(); try { localStorage.removeItem(KEPT); } catch { /* */ } draw(); });
    el.querySelector('[data-cones]').addEventListener('change', (e) => { cones.hidden = !e.target.checked || !shown; });
    el.querySelector('[data-fights]').addEventListener('change', calm);
    document.body.appendChild(el);
    cones = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); cones.id = 'aim-cones'; cones.hidden = true;
    cones.innerHTML = SPELLS.map(({ k, c }) => `<circle data-k="${k}" stroke="${c}"/>`).join('');
    document.body.appendChild(cones);
  }
  function draw() {
    if (!el) return;
    for (const { k } of SPELLS) { el.querySelector(`[data-v="${k}"]`).textContent = `${deg(k)}°`; el.querySelector(`[data-k="${k}"]`).value = String(deg(k)); }
  }
  return {
    get shown() { return shown; },
    set shown(v) {
      if (!el) build();
      if (Boolean(v) && !shown) wasCalm = mind()?.calm ?? false;
      shown = Boolean(v); el.hidden = !shown; cones.hidden = !shown || !el.querySelector('[data-cones]').checked; draw();
      // (open, the mouse is let go for the sliders, and a click on the game takes it up again to aim with the cones up; shut, it is taken up)
      if (shown) document.exitPointerLock?.(); else dom?.requestPointerLock?.()?.catch?.(() => {});
      calm();
    },
    /** L: while the panel is up and the mouse is taken to aim, it frees the mouse for the sliders; else it opens or closes. */
    press() {
      if (shown && document.pointerLockElement) { document.exitPointerLock?.(); return 'free'; }
      this.shown = !shown; return shown ? 'open' : 'shut';
    },
    /** Each frame, whether a room match is on (`room`): then the duel's own aim help, else this device's. And while
     * shown, each cone's ring round the middle of the view, as wide as it reaches on screen. */
    update(room = false) {
      if (Boolean(room) !== inRoom) { inRoom = Boolean(room); put(); }
      if (inRoom && shown) { shown = false; el.hidden = cones.hidden = true; calm(); }
      if (!shown || cones.hidden) return;
      const w = innerWidth, h = innerHeight, half = Math.tan((camera.fov * DEG) / 2);
      cones.setAttribute('viewBox', `0 0 ${w} ${h}`);
      for (const { k } of SPELLS) { const c = cones.querySelector(`[data-k="${k}"]`); c.setAttribute('cx', w / 2); c.setAttribute('cy', h / 2); c.setAttribute('r', Math.min(w, (Math.tan(rules[k].lock) / half) * (h / 2))); }
    },
    /** In degrees, for tools. */
    get: (k) => rules[k].lock / DEG,
    /** This device's own setting, in degrees, room or not. */
    mine: (k) => mine[k] / DEG,
    set: (k, d) => { set(k, d); keep(); draw(); },
  };
}
