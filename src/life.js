// Life: how much each of the two has left (you and the rival), the bars that show it, and what happens at none.
//
// Each has a hundred. What strikes them takes some (`hurt`): the same blow is not counted twice within its gap (a
// thing that touches every frame, as a purple passing through, hurts once a second). At none, one is down: you see
// the world go dark and red for a moment and stand again where you first stood, whole; the rival goes, and comes
// back a few seconds later, whole, where it first stood. The bars: yours at the foot of the view, the rival's at its
// head, each with a trail that shows what was just lost, and a flash at the edge of the view when you are struck.

const MOST = 100, YOU_BACK = 3, RIVAL_BACK = 4;

export function createLife({ parent = document.body } = {}) {
  const css = `
    #life { position: fixed; inset: 0; pointer-events: none; z-index: 20; font: 600 12px/1 Georgia, serif; letter-spacing: .14em; color: #f4ecd8; text-transform: uppercase; }
    #life .bar { position: absolute; left: 50%; transform: translateX(-50%); width: min(340px, 60vw); }
    #life .you { bottom: 26px; } #life .foe { top: 24px; left: auto; right: 24px; transform: none; width: min(300px, 40vw); }
    #life .name { text-align: center; margin-bottom: 6px; text-shadow: 0 1px 3px #000a; }
    #life .well { position: relative; height: 12px; border-radius: 7px; background: #0008; box-shadow: 0 0 0 1px #f4ecd855, 0 2px 8px #0007; overflow: hidden; }
    #life .lost, #life .left { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 7px; }
    #life .lost { background: #fff3; transition: width .6s .25s ease-out; }
    #life .you .left { background: linear-gradient(#7fe0ff, #2f8fd1); transition: width .12s; }
    #life .foe .left { background: linear-gradient(#ff7a6a, #b8241c); transition: width .12s; }
    #life .num { position: absolute; right: 8px; top: 0; font-size: 10px; line-height: 12px; letter-spacing: .05em; text-shadow: 0 1px 2px #000; }
    #life .hurt { position: absolute; inset: 0; box-shadow: inset 0 0 120px 30px #c0101a; opacity: 0; transition: opacity .35s; }
    #life .down { position: absolute; inset: 0; background: radial-gradient(#3a0006aa, #120002ee); opacity: 0; transition: opacity .5s; display: grid; place-items: center; font-size: 22px; letter-spacing: .3em; }
    #life .back { position: absolute; right: 24px; width: min(300px, 40vw); text-align: center; top: 60px; font-size: 11px; opacity: 0; transition: opacity .3s; text-shadow: 0 1px 3px #000a; }
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'life';
  root.innerHTML = `
    <div class="hurt"></div>
    <div class="down"><div>Vaincu</div></div>
    <div class="bar foe"><div class="name">Rival</div><div class="well"><div class="lost"></div><div class="left"></div><div class="num"></div></div></div>
    <div class="back"></div>
    <div class="bar you"><div class="name">Vous</div><div class="well"><div class="lost"></div><div class="left"></div><div class="num"></div></div></div>`;
  parent.appendChild(root);
  const q = (s) => root.querySelector(s);
  const ui = { you: { left: q('.you .left'), lost: q('.you .lost'), num: q('.you .num'), bar: q('.you') }, rival: { left: q('.foe .left'), lost: q('.foe .lost'), num: q('.foe .num'), bar: q('.foe') } };
  const hurtEl = q('.hurt'), downEl = q('.down'), backEl = q('.back');

  const st = { you: { hp: MOST, down: 0, last: {} }, rival: { hp: MOST, down: 0, last: {} } };
  const hooks = { down: null, up: null };
  let clock = 0, flash = 0;

  function show(who) {
    const s = st[who], u = ui[who], w = `${(100 * Math.max(0, s.hp)) / MOST}%`;
    u.left.style.width = w; u.lost.style.width = w; u.num.textContent = Math.ceil(Math.max(0, s.hp));
  }
  show('you'); show('rival');

  const api = {
    /** How much each has left (0 to 100). */
    hp(who) { return st[who].hp; },
    /** Whether one is down (waiting to stand again). */
    isDown(who) { return st[who].down > 0; },
    /** Told when one goes down: fn(who); and when one stands again: fn(who). */
    set onDown(fn) { hooks.down = fn; }, set onUp(fn) { hooks.up = fn; },
    /**
     * One is struck for n. `key`: what struck (the same key is not counted again within `gap` seconds); without one,
     * every blow counts. Says how much was taken.
     */
    hurt(who, n, key = null, gap = 0.4) {
      const s = st[who];
      if (!s || s.down > 0 || n <= 0) return 0;
      if (key) { if (clock - (s.last[key] ?? -99) < gap) return 0; s.last[key] = clock; }
      s.hp = Math.max(0, s.hp - n);
      show(who);
      if (who === 'you') { flash = Math.min(1, flash + 0.35 + n / 60); }
      if (s.hp <= 0) {
        s.down = who === 'you' ? YOU_BACK : RIVAL_BACK;
        if (who === 'you') downEl.style.opacity = 1;
        hooks.down?.(who);
      }
      return n;
    },
    /** Both whole again (the meadow put back). */
    reset() { for (const who of ['you', 'rival']) { st[who].hp = MOST; st[who].down = 0; st[who].last = {}; show(who); } downEl.style.opacity = 0; backEl.style.opacity = 0; },
    /** The rival's bar is shown only while it is there. */
    set rivalHere(v) { ui.rival.bar.style.opacity = v ? 1 : 0.25; },
    update(realDt) {
      clock += realDt;
      flash = Math.max(0, flash - realDt * 2.2);
      hurtEl.style.opacity = flash.toFixed(2);
      for (const who of ['you', 'rival']) {
        const s = st[who];
        if (s.down <= 0) continue;
        s.down -= realDt;
        if (who === 'rival') { backEl.textContent = `Le rival revient dans ${Math.ceil(Math.max(0, s.down))}`; backEl.style.opacity = 1; }
        if (s.down <= 0) {
          s.down = 0; s.hp = MOST; s.last = {}; show(who);
          if (who === 'you') downEl.style.opacity = 0; else backEl.style.opacity = 0;
          hooks.up?.(who);
        }
      }
    },
  };
  return api;
}
