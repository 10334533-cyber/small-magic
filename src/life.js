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
    body.menued #life, body.titled #life, body.shot #life, body.launching #life { display: none; }
    #life:not(.harm) .bar { display: none !important; }
    #life .bar { position: absolute; left: 50%; transform: translateX(-50%); width: min(340px, 60vw); }
    #life .you, #life .foe { display: none !important; }
    #rv { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(56vw, 86vh); display: flex; flex-direction: column; pointer-events: none; z-index: 20; color: #f6eee4; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.2s ease, bottom 0.4s ease; text-shadow: 0 0.1vh 0.6vh rgba(10, 4, 4, 0.9); }
    #rv.on { opacity: 1; } #rv.on.away { opacity: 0.3; }
    #rv .n { font-size: 1.45vh; letter-spacing: 0.34em; text-transform: uppercase; opacity: 0.88; padding-left: 0.34em; }
    #rv .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(14, 8, 6, 0.55); box-shadow: 0 0 0 1px rgba(246, 230, 214, 0.28); }
    #rv .b i { position: absolute; inset: 0; transform-origin: left; }
    #rv .b .lag { background: rgba(255, 140, 60, 0.6); transition: transform 0.9s ease 0.35s; }
    #rv .b .now { background: linear-gradient(#ff9c7a, #c8102a); transition: transform 0.12s ease; }
    body.shot #rv, body.menued #rv, body.titled #rv { display: none; }
    #life .name { text-align: center; margin-bottom: 6px; text-shadow: 0 1px 3px #000a; }
    #life .well { position: relative; height: 12px; border-radius: 7px; background: #0008; box-shadow: 0 0 0 1px #f4ecd855, 0 2px 8px #0007; overflow: hidden; }
    #life .lost, #life .left { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 7px; }
    #life .lost { background: #fff3; transition: width .6s .25s ease-out; }
    #life .you .left { background: linear-gradient(#7fe0ff, #2f8fd1); transition: width .12s; }
    #life .foe .left { background: linear-gradient(#ff7a6a, #b8241c); transition: width .12s; }
    #life .num { position: absolute; right: 8px; top: 0; font-size: 10px; line-height: 12px; letter-spacing: .05em; text-shadow: 0 1px 2px #000; }
    #life .hurt { position: absolute; inset: 0; box-shadow: inset 0 0 120px 30px #c0101a; opacity: 0; transition: opacity .35s; }
    #life .down { position: absolute; inset: 0; background: radial-gradient(#3a0006aa, #120002ee); opacity: 0; transition: opacity .5s; display: grid; place-items: center; font-size: 22px; letter-spacing: .3em; }
    #life .stats { position: absolute; right: 24px; width: min(300px, 40vw); top: 92px; text-align: center; font-size: 11px; line-height: 1.6; letter-spacing: .08em; text-shadow: 0 1px 3px #000c; display: none; }
    #life .pop { position: absolute; font: 800 22px Georgia, serif; color: #fff; text-shadow: 0 0 6px #000, 0 2px 3px #000; transform: translate(-50%, -50%); transition: transform .8s ease-out, opacity .8s ease-in; letter-spacing: 0; }
    #life .pop.big { font-size: 34px; color: #ffd27a; }
    #life .back { position: absolute; right: 24px; width: min(300px, 40vw); text-align: center; top: 92px; font-size: 11px; opacity: 0; transition: opacity .3s; text-shadow: 0 1px 3px #000a; }
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'life';
  root.innerHTML = `
    <div class="hurt"></div>
    <div class="down"><div>Defeated</div></div>
    <div class="bar foe"><div class="name">Rival</div><div class="well"><div class="lost"></div><div class="left"></div><div class="num"></div></div></div>
    <div class="back"></div>
    <div class="stats"></div>
    <div class="bar you"><div class="name">You</div><div class="well"><div class="lost"></div><div class="left"></div><div class="num"></div></div></div>`;
  parent.appendChild(root);
  // (the rival's name and life, at the foot of the view where Mahoraga's are, Sister Lize's and the rest: main.js stands them one over another)
  const rv = document.createElement('div'); rv.id = 'rv'; rv.innerHTML = '<div class="n">The Rival</div><div class="b"><i class="lag"></i><i class="now"></i></div>'; parent.appendChild(rv);
  const rvLag = rv.querySelector('.lag'), rvNow = rv.querySelector('.now'), rvName = rv.querySelector('.n');
  let rvHere = true;
  const rvShown = () => { rv.classList.toggle('on', harm && (rvHere || !lasting)); rv.classList.toggle('away', !rvHere); };
  const q = (s) => root.querySelector(s);
  const ui = { you: { left: q('.you .left'), lost: q('.you .lost'), num: q('.you .num'), bar: q('.you') }, rival: { left: q('.foe .left'), lost: q('.foe .lost'), num: q('.foe .num'), bar: q('.foe') } };
  const hurtEl = q('.hurt'), downEl = q('.down'), backEl = q('.back'), statsEl = q('.stats');

  const st = { you: { hp: MOST, down: 0, last: {} }, rival: { hp: MOST, down: 0, last: {} } };
  const hooks = { down: null, up: null, where: null };
  // (the target dummy: it is never brought down; each blow is counted, and shown where it landed)
  let dummy = false;
  // (whether blows take life, the bars are shown, and one can go down: only in the fight against the rival)
  let harm = false;
  // (the fight against the rival is fought once, as one of the five's is: the rival brought down stays down, until
  // both are made whole again (`reset`); and its bar is gone with it, and when it has left)
  let lasting = false;
  // (how much each has: a hundred, or what the fight against the rival says, `most`)
  let most = MOST;
  const log = [], tally = { total: 0, last: 0, lastAt: -99 };
  let clock = 0, flash = 0;

  function show(who) {
    const s = st[who], u = ui[who], w = `${(100 * Math.max(0, s.hp)) / most}%`;
    u.left.style.width = w; u.lost.style.width = w; u.num.textContent = Math.ceil(Math.max(0, s.hp));
    if (who === 'rival') { const k = Math.max(0, s.hp) / most; rvNow.style.transform = `scaleX(${k})`; rvLag.style.transform = `scaleX(${k})`; }
  }
  show('you'); show('rival');

  const api = {
    /** How much each has when whole (set: both whole again); and how much each has left (0 to that). */
    get most() { return most; }, set most(v) { most = Math.max(1, Number(v) || MOST); api.reset(); },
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
      if (who === 'rival' && dummy) {
        // counted, never taken off: a number where it landed, the last, the whole, and how much a second
        if (clock - tally.lastAt > 5) { tally.total = 0; log.length = 0; }
        tally.total += n; tally.last = n; tally.lastAt = clock; log.push([clock, n]);
        const at = hooks.where?.();
        if (at) {
          const p = document.createElement('div'); p.className = 'pop' + (n >= 20 ? ' big' : ''); p.textContent = Math.round(n);
          p.style.left = `${at.x + (Math.random() - 0.5) * 40}px`; p.style.top = `${at.y}px`; root.appendChild(p);
          requestAnimationFrame(() => { p.style.transform = `translate(-50%, -50%) translate(${(Math.random() - 0.5) * 50}px, -70px)`; p.style.opacity = 0; });
          setTimeout(() => p.remove(), 900);
        }
        return n;
      }
      // (outside the fight against the rival no one loses any: the blow lands, is seen and felt, but takes nothing)
      if (!harm) return n;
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
    reset() { for (const who of ['you', 'rival']) { st[who].hp = most; st[who].down = 0; st[who].last = {}; show(who); } downEl.style.opacity = 0; backEl.style.opacity = 0; },
    /** The rival's bar is shown only while it is there. */
    set rivalHere(v) { if (Boolean(v) !== rvHere) { rvHere = Boolean(v); rvShown(); } },
    /** The rival is a target dummy: never brought down, every blow counted. */
    set dummy(v) { dummy = Boolean(v); st.rival.hp = most; show('rival'); q('.foe .name').textContent = dummy ? 'Dummy' : 'Rival'; rvName.textContent = dummy ? 'The Dummy' : 'The Rival'; statsEl.style.display = dummy ? 'block' : 'none'; },
    get dummy() { return dummy; },
    /** Whether blows take life and one can go down (the fight against the rival), with the bars shown; set, both whole again. */
    set harm(v) { harm = Boolean(v); root.classList.toggle("harm", harm); api.reset(); rvShown(); }, get harm() { return harm; },
    /** Whether the rival, once brought down, stays so until `reset` (a fight fought once, as against one of the five). */
    set lasting(v) { lasting = Boolean(v); rvShown(); }, get lasting() { return lasting; },
    /** Where on the screen the rival is now (for the numbers): fn() gives { x, y } or nothing. */
    set where(fn) { hooks.where = fn; },
    update(realDt) {
      clock += realDt;
      if (dummy) {
        while (log.length && clock - log[0][0] > 4) log.shift();
        const sum = log.reduce((a, l) => a + l[1], 0), span = log.length ? Math.max(1, clock - log[0][0]) : 1;
        statsEl.innerHTML = `last hit <b>${Math.round(tally.last)}</b> · total <b>${Math.round(tally.total)}</b><br>DPS (4 s) <b>${(sum / span).toFixed(1)}</b>`;
      }
      flash = Math.max(0, flash - realDt * 2.2);
      hurtEl.style.opacity = flash.toFixed(2);
      for (const who of ['you', 'rival']) {
        const s = st[who];
        if (s.down <= 0 || (lasting && who === 'rival')) continue;
        s.down -= realDt;
        if (who === 'rival') { backEl.textContent = `The rival is back in ${Math.ceil(Math.max(0, s.down))}`; backEl.style.opacity = 1; }
        if (s.down <= 0) {
          s.down = 0; s.hp = most; s.last = {}; show(who);
          if (who === 'you') downEl.style.opacity = 0; else backEl.style.opacity = 0;
          hooks.up?.(who);
        }
      }
    },
  };
  return api;
}
