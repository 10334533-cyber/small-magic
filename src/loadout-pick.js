// The profile's Spells tab (standings.js): which spells you take into a duel, and on which key (duel-loadout.js).
//
// It is the wizard's notebook, as the sandbox's book is (book.js, public/book): open across the tab. Its left page has
// your keys along the top, each with what is on it, and under them every spell a duel may hold. Its right page is
// the page of whichever spell is pointed at (or, with nothing pointed at, the one on the key picked): a few seconds of
// it in a duel, playing over and over, what it does there, how it is cast, and what it takes and how long it waits.
// Pick a key, then a spell, and it is on that key (if it was on another, the two change places: the Great Shield
// onto the right button puts the Ward where the Shield was). What is chosen is kept on this device, signed in or not,
// and is yours in every duel you play here until it is changed. The arrow keys go through the spells, Enter puts
// the one pointed at on the key picked, and a key's own key picks it.
import { SLOTS, POOL, MADE, spellOf, kept, keep } from './duel-loadout.js';
import { KIT_RULES as K } from './duel-kit.js';
import { MORE_RULES as M } from './duel-more.js';

/** What each spell does in a duel, in the book's words: `says`, a line or two; `cast`, its steps; `takes`, what it
 *  takes and how long it waits (worked out from the rules, so that it is always so). Its clip is public/duel-spells/<k>.mp4. */
const r = (v) => (Math.round(v * 10) / 10).toString();
const wait = (s) => `wait ${r(s)} s`;
const PAGES = {
  spear: { says: 'A leap, and a spear of lightning thrown from the top of it. Where it plants, the sky comes down; planted in him, the strike follows him.', cast: ['Hold to leap and grow it', 'Let go to throw it where you look'], takes: `${K.spear.into[0]}–${K.spear.into[1]} going in, ${K.spear.strike[0]}–${K.spear.strike[1]} from the sky · ${wait(K.spear.every)}` },
  chains: { says: 'Chains out of the ground take him and haul him up, held for a few seconds: long enough to land something big. He can struggle free sooner.', cast: ['Look at him, within reach', 'Press'], takes: `${K.chains.bite} as they bite · held ${r(K.chains.holds)} s · ${wait(K.chains.every)}` },
  cleave: { says: 'A line drawn across the view. Everything it crosses comes apart along it.', cast: ['Take it up with its key', 'Draw a line across him with the left button'], takes: `${K.cleave.damage} · ${wait(K.cleave.every)}` },
  con: { says: 'Circles written in the air, each one a star. Let go and they all come down on him at once.', cast: ['Take it up with its key', 'Hold the left button and write circles', 'Let go to fire'], takes: `${r(K.con.shot)} a star, ${K.con.most} at most · ${wait(K.con.every)}` },
  gaze: { says: 'Eyes open over him and weigh him down: he slows, and takes a blow with every beat.', cast: ['Hold, looking at where he is', 'Let go to shut them'], takes: `${M.gaze.wake}, then ${M.gaze.pulse} a beat · slows him by half · ${wait(M.gaze.every)}` },
  shield: { says: 'Caps of gold glass before you take what comes. Let go and what they took goes back at him.', cast: ['Hold to raise it', 'Let go to throw it back'], takes: `sends back ${Math.round(M.shield.returns * 100)}%, ${M.shield.most} at most · ${wait(M.shield.every)}` },
  earth: { says: 'Circles written on the ground. Dragons rise out of them and go after him.', cast: [`Hold and look over the ground: up to ${M.earth.most} circles`, 'Let go'], takes: `${M.earth.bite} a bite · ${wait(M.earth.every)}` },
  ward: { says: 'A ward that stops whatever comes. Raised just as it strikes, it sends it back.', cast: ['Hold to raise it'], takes: `up for ${r(0.75)} s · ${wait(1.3)}` },
  singularity: { says: 'A hole opens over him and pulls him in. He can walk or dash out; if he is still near when it bursts, it takes more the nearer he is.', cast: ['Hold where you look', 'Let go and it bursts'], takes: `up to ${M.singularity.most} · ${wait(M.singularity.every)}` },
  blue: { says: 'Your ultimate. A star you lead into him grinds him down, then bursts.', cast: ['Hold and lead the star into him', 'Let go and it bursts'], takes: `${M.blue.rub} a second, then up to ${M.blue.most} · ${wait(M.blue.every)}` },
};
/** Spells new to the duel, marked as such. */
const NEW = new Set(['gaze', 'shield', 'earth', 'singularity']);
/** The right button's cap says so in a word. */
const capOf = (sl) => (sl.mouse === 2 ? 'Right' : sl.key);
/** His hand (book.js loads it too, in the sandbox). */
const HAND = 'Small Magic Hand';
let handAsked = false;
function hand() {
  if (handAsked || typeof FontFace === 'undefined') return;
  handAsked = true;
  if ([...document.fonts].some((f) => f.family.replace(/"/g, '') === HAND)) return;
  const f = new FontFace(HAND, 'url(book/DrSugiyama-Regular.ttf)');
  f.load().then((x) => document.fonts.add(x)).catch(() => { /* the page's own letters, then */ });
}

const INK = '#35261a', INK2 = '#6a5138', RED = '#8e2f1b';
const CSS = `
  .loadout { position: fixed; left: 0; right: 0; top: 21vh; bottom: 7vh; container-type: size; display: flex; align-items: center; justify-content: center; user-select: none; }
  /* the book: 157 of its measure across and 87.62 down, as the sandbox's is, as big as the tab lets it be */
  .loadout .lo-book { --u: min(calc(100cqh / 89), calc(100cqw / 172)); --hand: '${HAND}', 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; position: relative; width: calc(var(--u) * 157); height: calc(var(--u) * 87.62); font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; color: ${INK}; }
  .loadout .lo-book::before { content: ''; position: absolute; inset: 4% 2% 1% 2%; border-radius: calc(var(--u) * 3); box-shadow: 0 calc(var(--u) * 2) calc(var(--u) * 4.5) calc(var(--u) * 1) rgba(4,2,12,.85); }
  .loadout .lo-plate { position: absolute; inset: 0; background: url(book/book.webp) center / 100% 100% no-repeat; clip-path: inset(1.9% 0.75% 1.2% 0.75% round calc(var(--u) * 2.4)); }
  .loadout .lo-pg { position: absolute; top: 8.4%; height: 82%; display: flex; flex-direction: column; }
  .loadout .lo-pg.l { left: 6.2%; width: 39.6%; }
  .loadout .lo-pg.r { left: 54.4%; width: 39.2%; }
  .loadout .lo-hd { font-style: italic; font-size: calc(var(--u) * 2); letter-spacing: .2em; text-transform: uppercase; color: ${INK2}; text-align: center; }
  .loadout .lo-hand { font-family: var(--hand); font-size: 130%; }
  /* your keys */
  .loadout .lo-keys { display: flex; justify-content: space-between; margin: calc(var(--u) * 2.2) calc(var(--u) * .6) 0; }
  .loadout .lo-slot { position: relative; width: calc(var(--u) * 11); display: flex; flex-direction: column; align-items: center; cursor: pointer; padding-top: calc(var(--u) * 2.4); }
  .loadout .lo-cap { position: absolute; top: 0; left: 50%; transform: translateX(-50%); min-width: calc(var(--u) * 2.6); text-align: center; padding: calc(var(--u) * .15) calc(var(--u) * .6); border-radius: calc(var(--u) * .5); border: calc(var(--u) * .18) solid ${INK2}; font-size: calc(var(--u) * 1.5); line-height: 1.2; color: ${INK}; font-style: normal; background: rgba(255,248,226,.4); }
  .loadout .lo-slot.lo-at .lo-cap { background: ${INK}; color: #f3e5c2; border-color: ${INK}; }
  .loadout .lo-med { position: relative; display: block; width: var(--s); height: var(--s); border-radius: 50%; --s: calc(var(--u) * 8.2); box-shadow: 0 calc(var(--u) * .3) calc(var(--u) * .7) rgba(40,24,8,.5); }
  .loadout .lo-med img { width: 100%; height: 100%; display: block; }
  .loadout .lo-slot .lo-med { margin-top: calc(var(--u) * .9); }
  .loadout .lo-slot.lo-at .lo-med { box-shadow: 0 0 0 calc(var(--u) * .35) #f3e5c2, 0 0 0 calc(var(--u) * .7) ${INK}, 0 0 calc(var(--u) * 2.4) var(--c); }
  .loadout .lo-nm { margin-top: calc(var(--u) * .9); font-style: italic; font-size: calc(var(--u) * 1.7); white-space: nowrap; text-align: center; }
  /* (a rule in his ink between your keys and the rest) */
  .loadout .lo-rule { height: calc(var(--u) * .25); margin: calc(var(--u) * 2.4) calc(var(--u) * 3) calc(var(--u) * 1.6); background: linear-gradient(90deg, transparent, ${INK2} 12%, ${INK2} 88%, transparent); opacity: .55; border-radius: 99px; }
  /* every spell */
  .loadout .lo-pool { display: grid; grid-template-columns: repeat(5, 1fr); row-gap: calc(var(--u) * 2.2); margin-top: calc(var(--u) * 2.2); }
  .loadout .lo-sp { display: flex; flex-direction: column; align-items: center; cursor: pointer; padding: calc(var(--u) * .7) 0; border-radius: calc(var(--u) * 1); }
  .loadout .lo-sp .lo-med { --s: calc(var(--u) * 7.6); }
  .loadout .lo-sp .lo-nm { font-size: calc(var(--u) * 1.75); margin-top: calc(var(--u) * .7); }
  .loadout .lo-sp.lo-pt { background: rgba(120,80,30,.12); }
  .loadout .lo-sp.lo-pt .lo-med img { filter: drop-shadow(0 0 calc(var(--u) * .9) var(--c)); }
  .loadout .lo-tag { min-height: calc(var(--u) * 1.6); margin-top: calc(var(--u) * .2); font-size: calc(var(--u) * 1.15); letter-spacing: .16em; text-transform: uppercase; font-style: normal; color: ${INK2}; }
  .loadout .lo-tag.new { color: ${RED}; }
  .loadout .lo-tag.ult { color: #2f4f9a; }
  .loadout .lo-foot { margin-top: auto; display: flex; justify-content: center; }
  #standings .loadout button.lo-made { font: inherit; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0; text-transform: none; border-radius: 0; box-shadow: none; text-shadow: none; font-style: italic; font-size: calc(var(--u) * 1.7); color: ${INK2}; background: none; border: 0; border-bottom: calc(var(--u) * .15) solid currentColor; padding: 0 0 calc(var(--u) * .1); cursor: pointer; }
  #standings .loadout button.lo-made:hover { color: ${INK}; background: none; }
  /* the spell's own page */
  .loadout .lo-title { display: flex; align-items: baseline; justify-content: center; gap: calc(var(--u) * 1.6); }
  .loadout .lo-title b { font-weight: normal; font-style: italic; font-size: calc(var(--u) * 4.6); line-height: 1; white-space: nowrap; }
  .loadout .lo-title .lo-tag { font-size: calc(var(--u) * 1.3); }
  /* (its clip, pasted in at a slant with two strips over its corners) */
  .loadout .lo-clip { position: relative; align-self: center; width: 88%; aspect-ratio: 16 / 9; margin-top: calc(var(--u) * 2.4); transform: rotate(-1.2deg); background: #1b1424; padding: calc(var(--u) * .7); box-shadow: 0 calc(var(--u) * .5) calc(var(--u) * 1.4) rgba(40,24,8,.55); }
  .loadout .lo-clip video, .loadout .lo-clip .lo-none { display: block; width: 100%; height: 100%; object-fit: cover; }
  .loadout .lo-clip .lo-none { display: flex; align-items: center; justify-content: center; color: #f3e5c2; opacity: .6; font-style: italic; font-size: calc(var(--u) * 1.6); }
  .loadout .lo-clip::before, .loadout .lo-clip::after { content: ''; position: absolute; width: calc(var(--u) * 7); height: calc(var(--u) * 2.2); background: rgba(236,220,182,.82); box-shadow: 0 calc(var(--u) * .15) calc(var(--u) * .3) rgba(40,24,8,.25); }
  .loadout .lo-clip::before { left: calc(var(--u) * -2); top: calc(var(--u) * -.6); transform: rotate(-32deg); }
  .loadout .lo-clip::after { right: calc(var(--u) * -2); bottom: calc(var(--u) * -.6); transform: rotate(-32deg); }
  .loadout .lo-says { margin-top: calc(var(--u) * 3); font-size: calc(var(--u) * 2.2); line-height: 1.4; text-align: center; text-wrap: balance; }
  .loadout .lo-cast { margin: calc(var(--u) * 2.2) auto 0; font-style: italic; font-size: calc(var(--u) * 2); line-height: 1.5; color: ${INK2}; }
  .loadout .lo-cast div::before { content: counter(step, lower-roman) '. '; counter-increment: step; color: ${RED}; }
  .loadout .lo-cast { counter-reset: step; }
  .loadout .lo-takes { margin-top: auto; text-align: center; color: ${RED}; font-style: italic; font-size: calc(var(--u) * 2); }
`;

/** `set(list)`: told the loadout chosen, each time it changes. `hear(what)`: 'move' or 'choose', for the menu's sounds. */
export function createLoadoutPick({ set = () => {}, hear = () => {} } = {}) {
  let list = kept(), at = 0, pointed = null, shown = null, view = null;
  const medOf = (s) => `<span class="lo-med" style="--c:${s.c}"><img src="ui/${s.art}.webp" alt="" draggable="false"></span>`;
  const tagOf = (s, i) => (i >= 0 ? `<div class="lo-tag">On ${capOf(SLOTS[i])}</div>` : s.ult ? '<div class="lo-tag ult">Ultimate</div>' : `<div class="lo-tag new">${NEW.has(s.k) ? 'New' : ''}</div>`);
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
    view.querySelector('.lo-keys').innerHTML = SLOTS.map((sl, i) => { const s = spellOf(list[i]); return `<div class="lo-slot${i === at ? ' lo-at' : ''}" data-slot="${i}"><span class="lo-cap">${capOf(sl)}</span>${medOf(s)}<div class="lo-nm">${s.name}</div></div>`; }).join('');
    view.querySelector('.lo-pool').innerHTML = POOL.map((s) => `<div class="lo-sp${s.k === pointed ? ' lo-pt' : ''}" data-k="${s.k}">${medOf(s)}<div class="lo-nm">${s.name}</div>${tagOf(s, list.indexOf(s.k))}</div>`).join('');
    page();
  }
  /** The right page: the spell pointed at, or the one on the key picked. Its clip is only changed when the spell is. */
  function page() {
    const k = pointed ?? list[at], s = spellOf(k), p = PAGES[k], R = view.querySelector('.lo-pg.r');
    R.querySelector('.lo-title').innerHTML = `<b>${s.name}</b>${tagOf(s, list.indexOf(k))}`;
    R.querySelector('.lo-says').textContent = p.says;
    R.querySelector('.lo-cast').innerHTML = p.cast.map((c) => `<div>${c}</div>`).join('');
    R.querySelector('.lo-takes').textContent = p.takes;
    if (shown === k) return;
    shown = k;
    const clip = R.querySelector('.lo-clip');
    clip.innerHTML = `<video src="duel-spells/${k}.mp4" muted loop playsinline autoplay preload="auto" disablepictureinpicture></video>`;
    const v = clip.querySelector('video');
    v.muted = true;
    v.addEventListener('error', () => { if (shown === k) clip.innerHTML = '<div class="lo-none">No clip yet</div>'; }, { once: true });
    v.play?.().catch(() => { /* (it shows its first frame, then) */ });
  }
  function click(e) {
    const t = e.target.closest('[data-slot],[data-k],[data-made]'); if (!t) return;
    e.stopPropagation();
    if (t.dataset.slot !== undefined) { at = Number(t.dataset.slot); pointed = null; hear('move'); draw(); }
    else if (t.dataset.k) put(t.dataset.k);
    else if (t.dataset.made !== undefined) { list = keep(MADE); set([...list]); hear('choose'); at = 0; draw(); }
  }
  function over(e) {
    const t = e.target.closest('[data-k]'), k = t?.dataset.k ?? null;
    if (k === pointed || (!k && !e.target.closest('.lo-pg.r'))) { if (!k && pointed && !e.target.closest('.lo-pool')) { pointed = null; draw(); } return; }
    if (k) { pointed = k; draw(); }
  }
  /** The arrows go through the spells, five to a row, as they are laid out. */
  function step(dx, dy) {
    const i = POOL.findIndex((s) => s.k === (pointed ?? list[at])), n = POOL.length;
    let j = i < 0 ? 0 : i + dx + dy * 5;
    j = ((j % n) + n) % n;
    pointed = POOL[j].k; hear('move'); draw();
  }
  return {
    /** Drawn into the profile's view. */
    mount(el) {
      list = kept(); view = el; pointed = null; shown = null; hand();
      el.innerHTML = `<style>${CSS}</style><div class="loadout"><div class="lo-book"><div class="lo-plate"></div>
        <div class="lo-pg l"><div class="lo-hd">Your keys</div><div class="lo-keys"></div><div class="lo-rule"></div><div class="lo-hd">Pick a key, then a spell</div><div class="lo-pool"></div><div class="lo-foot"><button type="button" class="lo-made" data-made>As made</button></div></div>
        <div class="lo-pg r"><div class="lo-title"></div><div class="lo-clip"></div><div class="lo-says"></div><div class="lo-cast"></div><div class="lo-takes"></div></div>
      </div></div>`;
      const box = el.querySelector('.loadout');
      box.addEventListener('click', click);
      box.addEventListener('mouseover', over);
      draw();
    },
    /** A key (the profile's own, while this tab is shown): a slot's key picks it; the arrows go through the spells;
     *  Enter puts the one pointed at on the key picked. True if it was taken. */
    key(e) {
      const i = SLOTS.findIndex((sl) => sl.code && sl.code === e.code);
      if (i >= 0) { at = i; pointed = null; hear('move'); draw(); return true; }
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (way) { step(...way); return true; }
      if ((e.code === 'Enter' || e.code === 'Space') && pointed) { put(pointed); return true; }
      return false;
    },
    get list() { return [...list]; },
    /** The spell whose page is open. */
    get shown() { return pointed ?? list[at]; },
    /** (for tools: the spell `k` put on the key of slot `i`; or `k`'s page opened) */
    pick(i, k) { at = i; put(k); },
    point(k) { pointed = k; draw(); },
  };
}
