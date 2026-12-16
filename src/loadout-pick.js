// The profile's Duel loadout tab (standings.js, its id still 'spells'): which spells you take into a duel, and on which key (duel-loadout.js).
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
import { RULES } from './duel.js';

/** What each spell does in a duel, in the book's words: `says`, a line or two; `cast`, its steps; its damage, part by part, is HITS below. Its clip is public/duel-spells/<k>.mp4. */
const r = (v) => (Math.round(v * 10) / 10).toString();
const wait = (s) => `wait ${r(s)} s`;
const PAGES = {
  spear: { says: 'A leap, and a spear of lightning thrown from the top of it. Where it plants, the sky comes down; planted in him, the strike follows him.', cast: ['Hold to leap and grow it', 'Let go to throw it where you look'] },
  chains: { says: 'Chains out of the ground take him and haul him up, held for a few seconds: long enough to land something big. He can struggle free sooner.', cast: ['Look at him, within reach', 'Press'] },
  cleave: { says: 'A line drawn across the view. Everything it crosses comes apart along it.', cast: ['Take it up with its key', 'Draw a line across him with the left button'] },
  con: { says: 'Circles written in the air, each one a star. Let go and they all come down on him at once.', cast: ['Take it up with its key', 'Hold the left button and write circles', 'Let go to fire'] },
  gaze: { says: 'Eyes open over him and weigh him down: he slows, and takes a blow with every beat.', cast: ['Hold, looking at where he is', 'Let go to shut them'] },
  shield: { says: 'Caps of gold glass before you take what comes. Let go and what they took goes back at him.', cast: ['Hold to raise it', 'Let go to throw it back'] },
  earth: { says: 'Circles written on the ground. Dragons rise out of them and go after him.', cast: [`Hold and look over the ground: up to ${M.earth.most} circles`, 'Let go'] },
  ward: { says: 'A ward that stops whatever comes. Raised just as it strikes, it sends it back.', cast: ['Hold to raise it'] },
  singularity: { says: 'A hole opens over him and pulls him in. He can walk or dash out; if he is still near when it bursts, it takes more the nearer he is.', cast: ['Hold where you look', 'Let go and it bursts'] },
  fire: { says: 'A ball of fire, grown in the hand for as long as it is held. It flies slower the bigger it is, and bursts where it lands.', cast: ['Hold to grow it', 'Let go to throw it where you look'] },
  blast: { says: 'Circles gather on the ground where you look, then it goes off. Slow to come, and hard to stand in.', cast: ['Press where you look', 'Step away: it gathers by itself'] },
  frost: { says: 'Cold poured over the ground. Whoever is in it is slowed and worn down for as long as it pours.', cast: ['Hold where you look', 'Sweep it after him'] },
  wall: { says: 'A wall of stone rises before you. It stops what comes at you until it is broken or falls.', cast: ['Press', 'It rises where you face'] },
  blue: { says: 'Your ultimate. A star you lead into him grinds him down, then bursts.', cast: ['Hold and lead the star into him', 'Let go and it bursts'] },
};
/** Each spell's numbers as tiles: [kind, label, value], kind being 'hit' (what it takes), 'wait', 'time' (how long
 *  it lasts or holds) or 'does' (what else it does); `most`, the most one cast can take (for the bar of a life under
 *  them). Worked out from the rules, so that they are always so. A range is by how long it was held, or how near. */
const sec = (v) => `${r(v)}s`;
const F = RULES.fire, B = RULES.blast, Fr = RULES.frost, Wl = RULES.wall, Wd = RULES.ward;
const HITS = {
  spear: { most: K.spear.into[1] + K.spear.strike[1], tiles: [['hit', 'Going in', `${K.spear.into[0]}–${K.spear.into[1]}`], ['hit', 'Sky strike', `${K.spear.strike[0]}–${K.spear.strike[1]}`], ['wait', 'Cooldown', sec(K.spear.every)]] },
  chains: { most: K.chains.bite, tiles: [['hit', 'Bite', `${K.chains.bite}`], ['time', 'Holds', sec(K.chains.holds)], ['wait', 'Cooldown', sec(K.chains.every)]] },
  cleave: { most: K.cleave.damage, tiles: [['hit', 'Cut', `${K.cleave.damage}`], ['wait', 'Cooldown', sec(K.cleave.every)]] },
  con: { most: K.con.most, tiles: [['hit', 'Each star', r(K.con.shot)], ['hit', 'Volley', `≤${K.con.most}`], ['wait', 'Cooldown', sec(K.con.every)]] },
  gaze: { most: M.gaze.wake + M.gaze.pulse * Math.floor(M.gaze.last), tiles: [['hit', 'Opens', `${M.gaze.wake}`], ['hit', 'Each beat', `${M.gaze.pulse}`], ['does', 'Slows', `${Math.round(M.gaze.slows * 100)}%`], ['wait', 'Cooldown', sec(M.gaze.every)]] },
  shield: { most: M.shield.most, tiles: [['does', 'Caps', `${M.shield.layers}×${M.shield.holds}`], ['hit', 'Sends back', `${Math.round(M.shield.returns * 100)}%`], ['wait', 'Cooldown', sec(M.shield.every)]] },
  earth: { most: M.earth.most * M.earth.bite, tiles: [['does', 'Dragons', `≤${M.earth.most}`], ['hit', 'Each bite', `${M.earth.bite}`], ['wait', 'Cooldown', sec(M.earth.every)]] },
  ward: { most: 0, tiles: [['does', 'Stops', 'All'], ['time', 'Up for', sec(Wd.lasts)], ['wait', 'Cooldown', sec(Wd.every)]] },
  singularity: { most: M.singularity.most, tiles: [['does', 'Pull', `${M.singularity.pull} m/s`], ['hit', 'Burst', `≤${M.singularity.most}`], ['wait', 'Cooldown', sec(M.singularity.every)]] },
  blue: { most: M.blue.rub * M.blue.lasts + M.blue.most, tiles: [['hit', 'Grind', `${M.blue.rub}/s`], ['hit', 'Burst', `≤${M.blue.most}`], ['wait', 'Cooldown', sec(M.blue.every)]] },
  fire: { most: F.damage[1], tiles: [['hit', 'Burst', `${F.damage[0]}–${F.damage[1]}`], ['time', 'Full in', sec(F.free + F.full)], ['wait', 'Cooldown', sec(F.every)]] },
  blast: { most: B.damage, tiles: [['hit', 'Middle', `${B.damage}`], ['hit', 'Edge', `${B.edge}`], ['time', 'Gathers', sec(B.gather)], ['wait', 'Cooldown', sec(B.every)]] },
  frost: { most: Math.round(Fr.damage * Fr.lasts), tiles: [['hit', 'Per second', `${Fr.damage}`], ['does', 'Slows', `${Math.round(Fr.slow * 100)}%`], ['time', 'Pours', sec(Fr.lasts)], ['wait', 'Cooldown', sec(Fr.every)]] },
  wall: { most: 0, tiles: [['does', 'Takes', `${Wl.hp}`], ['time', 'Stands', sec(Wl.lasts)], ['wait', 'Cooldown', sec(Wl.every)]] },
};
/** The glyph for each kind of tile, drawn in his ink. */
const GLYPH = {
  hit: '<path d="M12 2.5l2.3 6.2 6.6.4-5.1 4.2 1.7 6.4L12 16.1l-5.5 3.6 1.7-6.4L3.1 9.1l6.6-.4z"/>',
  wait: '<path d="M6.5 3h11M6.5 21h11M7.5 3c0 5.2 9 5.6 9 9s-9 3.8-9 9M16.5 3c0 5.2-9 5.6-9 9s9 3.8 9 9"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2.2"/>',
  does: '<path d="M12 12c0-1.2 1.6-1.4 2-.2.6 1.8-1.4 3.4-3.2 2.8-2.6-.8-2.6-4.4-.4-5.8 3-1.9 7 .3 7 3.8 0 4.4-5.4 6.6-8.8 4.2C4.8 14.6 5 8.4 9 6.2c4.6-2.5 10.6.3 11 5.6"/>',
};
/** Spells new to the duel, marked as such. */
const NEW = new Set(['gaze', 'shield', 'earth', 'singularity']);
/** Classic's, brought in: marked so. */
const CLASSIC_K = new Set(['fire', 'blast', 'frost', 'wall']);
/** A clip's file, where it is not the spell's own name ('con' is a name Windows keeps for itself, and Patch refuses it). */
const clipOf = (k) => `duel-spells/${k === 'con' ? 'constellation' : k}.mp4`;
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
  .loadout .lo-deck b { font-size: calc(var(--u) * 3.6); }
  .loadout .lo-sub { margin: calc(var(--u) * .4) 0 calc(var(--u) * 1.4); text-align: center; font-style: italic; font-size: calc(var(--u) * 1.7); color: ${INK2}; }
  .loadout .lo-hand { font-family: var(--hand); font-size: 130%; }
  /* your keys */
  .loadout .lo-keys { display: flex; justify-content: space-between; margin: calc(var(--u) * 1.2) calc(var(--u) * .6) 0; }
  .loadout .lo-slot { position: relative; width: calc(var(--u) * 11); display: flex; flex-direction: column; align-items: center; cursor: pointer; padding-top: calc(var(--u) * 2.4); }
  .loadout .lo-cap { position: absolute; top: 0; left: 50%; transform: translateX(-50%); min-width: calc(var(--u) * 2.6); text-align: center; padding: calc(var(--u) * .15) calc(var(--u) * .6); border-radius: calc(var(--u) * .5); border: calc(var(--u) * .18) solid ${INK2}; font-size: calc(var(--u) * 1.5); line-height: 1.2; color: ${INK}; font-style: normal; background: rgba(255,248,226,.4); }
  .loadout .lo-slot.lo-at .lo-cap { background: ${INK}; color: #f3e5c2; border-color: ${INK}; }
  .loadout .lo-med { position: relative; display: block; width: var(--s); height: var(--s); border-radius: 50%; --s: calc(var(--u) * 8.2); box-shadow: 0 calc(var(--u) * .3) calc(var(--u) * .7) rgba(40,24,8,.5); }
  .loadout .lo-med img { width: 100%; height: 100%; display: block; }
  .loadout .lo-slot .lo-med { margin-top: calc(var(--u) * .9); }
  .loadout .lo-slot.lo-at .lo-med { box-shadow: 0 0 0 calc(var(--u) * .35) #f3e5c2, 0 0 0 calc(var(--u) * .7) ${INK}, 0 0 calc(var(--u) * 2.4) var(--c); }
  .loadout .lo-nm { margin-top: calc(var(--u) * .9); font-style: italic; font-size: calc(var(--u) * 1.7); white-space: nowrap; text-align: center; }
  /* (a rule in his ink between your keys and the rest) */
  .loadout .lo-rule { height: calc(var(--u) * .25); margin: calc(var(--u) * 1.4) calc(var(--u) * 3) calc(var(--u) * 1.2); background: linear-gradient(90deg, transparent, ${INK2} 12%, ${INK2} 88%, transparent); opacity: .55; border-radius: 99px; }
  /* every spell */
  .loadout .lo-pool { display: grid; grid-template-columns: repeat(5, 1fr); row-gap: calc(var(--u) * .5); margin-top: calc(var(--u) * 1); }
  .loadout .lo-sp { display: flex; flex-direction: column; align-items: center; cursor: pointer; padding: calc(var(--u) * .7) 0; border-radius: calc(var(--u) * 1); }
  .loadout .lo-sp .lo-med { --s: calc(var(--u) * 6.8); }
  .loadout .lo-sp .lo-nm { font-size: calc(var(--u) * 1.75); margin-top: calc(var(--u) * .7); }
  .loadout .lo-sp.lo-pt { background: rgba(120,80,30,.12); }
  .loadout .lo-sp.lo-pt .lo-med img { filter: drop-shadow(0 0 calc(var(--u) * .9) var(--c)); }
  .loadout .lo-tag { min-height: calc(var(--u) * 1.6); margin-top: calc(var(--u) * .2); font-size: calc(var(--u) * 1.15); letter-spacing: .16em; text-transform: uppercase; font-style: normal; color: ${INK2}; }
  .loadout .lo-tag.new { color: ${RED}; }
  .loadout .lo-tag.ult { color: #2f4f9a; }
  .loadout .lo-tag.cl { color: #8a5a12; }
  #standings .loadout button.lo-made { all: unset; display: flex; flex-direction: column; align-items: center; cursor: pointer; padding: calc(var(--u) * .7) 0; border-radius: calc(var(--u) * 1); color: ${INK}; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; }
  #standings .loadout button.lo-made:hover { background: rgba(120,80,30,.12); }
  .loadout .lo-reset { display: grid; place-items: center; width: calc(var(--u) * 6.8); height: calc(var(--u) * 6.8); border-radius: 50%; box-shadow: inset 0 0 0 calc(var(--u) * .22) ${INK2}; opacity: .75; }
  .loadout .lo-reset svg { width: 45%; height: 45%; fill: none; stroke: ${INK}; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .loadout .lo-made .lo-nm { font-size: calc(var(--u) * 1.75); margin-top: calc(var(--u) * .7); font-style: italic; }
  .loadout .lo-foot { margin-top: auto; display: flex; justify-content: center; }
  /* the spell's own page */
  .loadout .lo-title { display: flex; align-items: baseline; justify-content: center; gap: calc(var(--u) * 1.6); }
  .loadout .lo-title b { font-weight: normal; font-style: italic; font-size: calc(var(--u) * 4.2); line-height: 1; white-space: nowrap; }
  .loadout .lo-title .lo-tag { font-size: calc(var(--u) * 1.3); }
  /* (its clip, pasted in at a slant with two strips over its corners) */
  .loadout .lo-clip { position: relative; align-self: center; width: 80%; aspect-ratio: 16 / 9; margin-top: calc(var(--u) * 2.4); transform: rotate(-1.2deg); background: #1b1424; padding: calc(var(--u) * .7); box-shadow: 0 calc(var(--u) * .5) calc(var(--u) * 1.4) rgba(40,24,8,.55); }
  .loadout .lo-clip video, .loadout .lo-clip .lo-none { display: block; width: 100%; height: 100%; object-fit: cover; }
  .loadout .lo-clip .lo-none { display: flex; align-items: center; justify-content: center; color: #f3e5c2; opacity: .6; font-style: italic; font-size: calc(var(--u) * 1.6); }
  .loadout .lo-clip::before, .loadout .lo-clip::after { content: ''; position: absolute; width: calc(var(--u) * 7); height: calc(var(--u) * 2.2); background: rgba(236,220,182,.82); box-shadow: 0 calc(var(--u) * .15) calc(var(--u) * .3) rgba(40,24,8,.25); }
  .loadout .lo-clip::before { left: calc(var(--u) * -2); top: calc(var(--u) * -.6); transform: rotate(-32deg); }
  .loadout .lo-clip::after { right: calc(var(--u) * -2); bottom: calc(var(--u) * -.6); transform: rotate(-32deg); }
  .loadout .lo-clip { cursor: zoom-in; }
  /* (clicked, it is shown large over the book; clicked again, or Esc, back) */
  .loadout .lo-big { position: absolute; inset: 0; z-index: 3; display: flex; align-items: center; justify-content: center; background: rgba(10,7,22,.82); cursor: zoom-out; }
  .loadout .lo-big video { width: min(92cqw, calc(86cqh * 16 / 9)); aspect-ratio: 16 / 9; object-fit: cover; box-shadow: 0 1vh 4vh rgba(0,0,0,.7); border: .5vh solid #1b1424; }
  .loadout .lo-says { margin-top: calc(var(--u) * 2.4); font-size: calc(var(--u) * 2.05); line-height: 1.4; text-align: center; text-wrap: balance; }
  .loadout .lo-cast { margin: calc(var(--u) * 1.4) auto 0; font-style: italic; font-size: calc(var(--u) * 1.85); line-height: 1.5; color: ${INK2}; }
  .loadout .lo-cast div::before { content: counter(step, lower-roman) '. '; counter-increment: step; color: ${RED}; }
  .loadout .lo-cast { counter-reset: step; }
  /* his numbers: a row of tiles, each a glyph, its figure and what it is, in the ink of its kind */
  .loadout .lo-takes { margin-top: auto; display: flex; flex-direction: column; gap: calc(var(--u) * 1.4); }
  .loadout .lo-tiles { display: flex; gap: calc(var(--u) * 1); justify-content: center; }
  .loadout .lo-tile { flex: 1 1 0; max-width: calc(var(--u) * 13); display: flex; flex-direction: column; align-items: center; padding: calc(var(--u) * 1) calc(var(--u) * .4) calc(var(--u) * .8); border-radius: calc(var(--u) * .9); background: color-mix(in srgb, var(--k) 9%, rgba(255,248,226,.5)); box-shadow: inset 0 0 0 calc(var(--u) * .18) color-mix(in srgb, var(--k) 45%, transparent); }
  .loadout .lo-tile svg { width: calc(var(--u) * 2.8); height: calc(var(--u) * 2.8); fill: none; stroke: var(--k); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .loadout .lo-tile b { margin-top: calc(var(--u) * .4); font-weight: normal; font-size: calc(var(--u) * 3); line-height: 1; color: var(--k); white-space: nowrap; font-variant-numeric: lining-nums; }
  .loadout .lo-tile small { margin-top: calc(var(--u) * .5); font-size: calc(var(--u) * 1.05); letter-spacing: .16em; text-transform: uppercase; color: ${INK2}; white-space: nowrap; }
  /* the most one cast can take, as a bar of a life (a wizard's 200) */
  .loadout .lo-life { display: flex; align-items: center; gap: calc(var(--u) * 1.2); margin: 0 calc(var(--u) * 1.5); }
  .loadout .lo-life .lo-bar { position: relative; flex: 1; height: calc(var(--u) * 1.5); border-radius: 99px; background: rgba(53,38,26,.14); box-shadow: inset 0 0 0 calc(var(--u) * .18) rgba(53,38,26,.45); overflow: hidden; }
  .loadout .lo-life .lo-bar i { position: absolute; left: 0; top: 0; bottom: 0; width: var(--p); background: linear-gradient(90deg, #b8432a, #d9603c); border-radius: 99px; }
  .loadout .lo-life .lo-bar i::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(var(--u) * 2.9), rgba(255,240,210,.35) calc(var(--u) * 2.9) calc(var(--u) * 3.05)); }
  .loadout .lo-life span { font-style: italic; font-size: calc(var(--u) * 1.6); color: ${INK2}; white-space: nowrap; }
  .loadout .lo-life span b { font-style: normal; font-weight: normal; color: #8e2f1b; font-size: 1.15em; }
`;

/** `set(list)`: told the loadout chosen, each time it changes. `hear(what)`: 'move' or 'choose', for the menu's sounds. */
export function createLoadoutPick({ set = () => {}, hear = () => {} } = {}) {
  let list = kept(), at = 0, pointed = null, shown = null, view = null;
  const medOf = (s) => `<span class="lo-med" style="--c:${s.c}"><img src="ui/${s.art}.webp" alt="" draggable="false"></span>`;
  const tagOf = (s, i) => (i >= 0 ? `<div class="lo-tag">On ${capOf(SLOTS[i])}</div>` : s.ult ? '<div class="lo-tag ult">Ultimate</div>' : CLASSIC_K.has(s.k) ? '<div class="lo-tag cl">Classic</div>' : `<div class="lo-tag new">${NEW.has(s.k) ? 'New' : ''}</div>`);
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
    view.querySelector('.lo-pool').innerHTML = POOL.map((s) => `<div class="lo-sp${s.k === pointed ? ' lo-pt' : ''}" data-k="${s.k}">${medOf(s)}<div class="lo-nm">${s.name}</div>${tagOf(s, list.indexOf(s.k))}</div>`).join('')
      + '<button type="button" class="lo-made" data-made><span class="lo-reset"><svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9"/></svg></span><span class="lo-nm">As made</span><div class="lo-tag">Reset</div></button>';
    page();
  }
  /** The right page: the spell pointed at, or the one on the key picked. Its clip is only changed when the spell is. */
  function page() {
    const k = pointed ?? list[at], s = spellOf(k), p = PAGES[k], R = view.querySelector('.lo-pg.r');
    R.querySelector('.lo-title').innerHTML = `<b>${s.name}</b>${tagOf(s, list.indexOf(k))}`;
    R.querySelector('.lo-says').textContent = p.says;
    R.querySelector('.lo-cast').innerHTML = p.cast.map((c) => `<div>${c}</div>`).join('');
    const h = HITS[k], KIND = { hit: '#9c2f1a', wait: '#33508f', time: '#6a5138', does: '#3f6b2c' }, LIFE = RULES.health;
    R.querySelector('.lo-takes').innerHTML = `<div class="lo-tiles">${h.tiles.map(([kind, label, v]) => `<div class="lo-tile" style="--k:${KIND[kind]}"><svg viewBox="0 0 24 24">${GLYPH[kind]}</svg><b>${v}</b><small>${label}</small></div>`).join('')}</div>`
      + (h.most > 0 ? `<div class="lo-life"><div class="lo-bar" style="--p:${(100 * Math.min(1, h.most / LIFE)).toFixed(1)}%"><i></i></div><span>Up to <b>${h.most}</b> of ${LIFE}</span></div>` : '');
    if (shown === k) return;
    shown = k;
    const clip = R.querySelector('.lo-clip');
    clip.innerHTML = `<video src="${clipOf(k)}" muted loop playsinline autoplay preload="auto" disablepictureinpicture></video>`;
    const v = clip.querySelector('video');
    v.muted = true;
    v.addEventListener('error', () => { if (shown === k) clip.innerHTML = '<div class="lo-none">No clip yet</div>'; }, { once: true });
    v.play?.().catch(() => { /* (it shows its first frame, then) */ });
  }
  /** The clip shown large, or put back. */
  function big(on) {
    const box = view.querySelector('.loadout'), was = box.querySelector('.lo-big');
    was?.remove();
    if (!on) return;
    const b = document.createElement('div'); b.className = 'lo-big';
    b.innerHTML = `<video src="${clipOf(shown)}" muted loop playsinline autoplay disablepictureinpicture></video>`;
    box.appendChild(b); b.querySelector('video').muted = true; b.querySelector('video').play?.().catch(() => {});
  }
  function click(e) {
    if (e.target.closest('.lo-big')) { e.stopPropagation(); big(false); return; }
    if (e.target.closest('.lo-clip')) { e.stopPropagation(); big(true); hear('move'); return; }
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
        <div class="lo-pg l"><div class="lo-title lo-deck"><b>Duel loadout</b></div><div class="lo-sub">What you take into every Arena duel</div><div class="lo-hd">Your keys</div><div class="lo-keys"></div><div class="lo-rule"></div><div class="lo-hd">Pick a key, then a spell</div><div class="lo-pool"></div></div>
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
      const open = view?.querySelector('.lo-big');
      if (open) { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space' || e.code === 'Backspace') { big(false); return true; } return true; }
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
