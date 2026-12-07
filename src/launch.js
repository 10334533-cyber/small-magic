// The way in. Before anything of the world is made, whoever plays is asked what they have come for: one of the four
// to be fought (Mahoraga, Sister Lize, Gilgamesh, Brother Ansel, Carmilla), the rival, or the sandbox and its target dummy; and
// then where: the meadow, the Vale, Shibuya by night. Only then is the game itself loaded (main.js), once, and
// straight into what was chosen: the choice is written into the address (?sandbox&mode=…&boss=…&map=…), which is
// all main.js and place.js know of it, so that the page loaded again comes back to the same fight.
// (The duel of two wizards that the game this one grew from is, is not offered: this one has no wizard for it.)
// Settings kept here are the ones the game reads (small-magic.settings); the rest of them, and the controls, are in
// the game's own menu (P, or Esc).
// Whatever asks for the game by its address goes straight in, as it always did: ?sandbox, ?duel, ?capture (the
// tools, as ?nopad, ?nosound, ?nomusic and ?asleep are theirs too), ?patch-test (Patch's own test), ?nowizard, ?shot.
import './i18n.js';
import { createMenu } from './menu.js';
import { COFFEE, CREDITS, NAME, coffeePage, copyLink, followPage, lagPage } from './about.js';
import { createBoards, boardLine, boardPage } from './boards.js';

const STRAIGHT = ['sandbox', 'duel', 'capture', 'patch-test', 'nowizard', 'shot', 'nopad', 'nosound', 'nomusic', 'asleep'];
const BOSSES = [['mahoraga', 'Mahoraga', 'he adapts to every attack he survives'], ['lize', 'Sister Lize', 'the Ember Veil'], ['king', 'Gilgamesh', 'the golden king'], ['briar', 'Brother Ansel', 'the Penitent'], ['carmilla', 'Carmilla', 'of the Crimson Court']];
const PLACES = [['meadow', 'The meadow', 'where it began', 'Waking the meadow'], ['vale', 'The Vale', 'two kilometres of country', 'Waking the Vale'], ['shibuya', 'Shibuya by night', 'a city to break', 'Waking Shibuya']];
const GRADES = ['auto', 'low', 'medium', 'high'];
const kept = (k, d) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch { /* nowhere to keep it */ } };
const loading = document.getElementById('loading');
// What is said under the loading's line while the game is made, one after another: how a thing is done, in plain
// words ("ajoute, pendant les temps de chargement des conseils d'utilisation de sorts, d'input par exemple le tab,
// comment voler etc", 2026-12-06). Each is true of the game as it is: a key or a rule changed is changed here too,
// and each has its Chinese and its Spanish (src/zh.js, src/es.js: looked up by these very words).
const TIPS = [
  'Tab opens the spell book. Click a spell to put it on your bar.',
  'To fly, hold Space and tap Shift. Each dash lifts you, and you glide between dashes.',
  'Shift dashes. Keep it held to sprint.',
  'The mouse wheel or the number keys change your spell.',
  'Many spells do one thing on a click and another when held. Try both mouse buttons.',
  'Limitless: the left button is Blue, the right button is Red. Shoot Red into a held Blue for a Hollow Purple.',
  'While you hold Blue, the mouse wheel moves it nearer or farther.',
  'Mahoraga adapts to every attack he survives. Change spell when his wheel turns.',
  'Press the middle mouse button to lock your view on an enemy.',
  'V changes the camera view.',
  'R puts the map back as it was.',
  'Domain Expansion: hold it, then press 1, 2, 3, 4 or 5 to choose which domain opens.',
  'Cleave: click, then drag a line across the screen. Time stops while you draw.',
  'Defeat Mahoraga once and he fights at your side.',
  'P or Esc pauses the game and opens the settings.',
  'Buildings, trees and the ground itself can be destroyed.',
];
// (on a phone, played by its screen alone, what is said is what a thumb does: touch.js)
const TOUCH_TIPS = [
  'Touch a spell to cast it. Keep your thumb on it to hold the spell.',
  'The book shows your next three spells. Hold it to open the spell book and change them.',
  'To fly, keep your thumb on the jump button.',
  'Push the stick past its edge to sprint.',
  'Drag anywhere on the right to look around. The target button locks your view on an enemy.',
  'The button with a 2 is the second cast of the spell in your hand.',
  'Domain Expansion: touch it, then choose which domain opens.',
  'Mahoraga adapts to every attack he survives. Change spell when his wheel turns.',
  'Defeat Mahoraga once and he fights at your side.',
  'Buildings, trees and the ground itself can be destroyed.',
];
const PHONE = (navigator.maxTouchPoints ?? 0) > 0 && Boolean(globalThis.matchMedia?.('(pointer: coarse)').matches) && !globalThis.matchMedia?.('(any-pointer: fine)').matches;
/** They begin, in an order of their own each time; one every `TIP_EVERY` s, gone and come by a fade; over when the title is. */
const TIP_EVERY = 5.5;
function tips() {
  const el = document.getElementById('tip'), title = document.getElementById('title');
  if (!el || !title) return;
  const said = PHONE ? TOUCH_TIPS : TIPS;
  const order = said.map((_, i) => i).sort(() => Math.random() - 0.5); let n = 0;
  const over = () => !title.isConnected || title.hidden || title.classList.contains('gone') || loading?.classList.contains('failed');
  const next = () => {
    if (over()) { clearInterval(timer); el.classList.remove('on'); return; }
    el.classList.remove('on');
    setTimeout(() => { if (over()) return; el.textContent = said[order[n++ % order.length]]; el.classList.add('on'); }, n ? 450 : 0);
  };
  const timer = setInterval(next, TIP_EVERY * 1000); next();
}

/** Asks what is to be played, and where. Gives back { mode, boss, map }. */
function ask() {
  return new Promise((done) => {
    const root = document.getElementById('launch');
    const last = kept('small-magic.last', {}), SET = { sound: true, music: true, vol: 1, sfx: 0.7, mus: 0.8, behind: true, quality: 'auto', ...kept('small-magic.settings', {}) };
    // (how loud, as the game's own Settings have it: all of it, what is done and struck, the music; main.js)
    if (SET.music === false && kept('small-magic.settings', {}).mus === undefined) SET.mus = 0;
    SET.music = true; for (const k of ['vol', 'sfx', 'mus']) SET[k] = Math.max(0, Math.min(1, Number(SET[k]) || 0));
    const pct = (v) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
    let map0 = last.map; try { map0 ??= localStorage.getItem('small-magic.map'); } catch { /* nothing kept */ }
    let mode = null, boss = null, copied = null;
    const BACK = { do: 'back', text: 'Back' };
    // (how well each of the five was brought down, on Patch: boards.js. `board`: whose page is open)
    const boards = createBoards(), drawn = () => menu.draw();
    let board = null;
    const set = () => keep('small-magic.settings', SET);
    const pages = {
      main: () => ({
        lines: [
          { do: 'boss', text: 'Fight a boss', value: 'five of them' },
          { do: 'rival', text: 'Rival', value: 'a sorcerer with your spells' + boardLine(boards, 'rival', drawn) },
          { do: 'sandbox', text: 'Sandbox', value: 'a target dummy and every spell' },
          { do: 'settings', text: 'Settings' },
          { do: 'lag', text: 'How to fix lag' },
          { do: 'credits', text: 'Credits' },
          { do: 'follow', text: 'Follow the development' },
          COFFEE && { do: 'coffee', text: 'Buy me a coffee' },
        ],
      }),
      // (Mahoraga brought down is theirs, and it is kept: said of him here)
      boss: () => ({ title: 'Fight a boss', text: '<p>Choose a boss</p>', lines: [...BOSSES.map(([k, text, value]) => ({ do: 'foe', foe: k, text, value: (k === 'mahoraga' && kept('small-magic.mahoraga', {}).tamed ? 'beaten · he fights at your side' : value) + boardLine(boards, k, drawn), on: k === last.boss })), { do: 'boards', text: 'Leaderboards' }, BACK] }),
      boards: () => ({ title: 'Leaderboards', text: '<p>The best wins over each boss, and over the rival</p>', lines: [...[...BOSSES, ['rival', 'Rival']].map(([k, text]) => { const v = boards.look(k, drawn); return { do: 'board', boss: k, text, value: v ? (v.total === 1 ? '1 player' : `${v.total} players`) : '' }; }), BACK] }),
      board: () => boardPage(boards, board, board === 'rival' ? 'Rival' : BOSSES.find(([k]) => k === board)?.[1] ?? '', drawn),
      where: () => ({
        title: mode === 'boss' ? BOSSES.find(([k]) => k === boss)?.[1] ?? '' : mode === 'rival' ? 'Rival' : 'Sandbox', text: '<p>Choose a map</p>',
        lines: [...PLACES.map(([k, text, value]) => ({ do: 'go', place: k, text, value, on: k === (map0 ?? 'meadow') })), BACK],
      }),
      settings: () => ({
        title: 'Settings', after: '<p class="small">Controls and more settings are in the pause menu, in game: P or Esc</p>',
        lines: [
          { do: 'vol', text: 'Volume', slide: SET.sound ? SET.vol : 0, value: SET.sound ? pct(SET.vol) : 'off' },
          { do: 'sfx', text: 'Sound effects', slide: SET.sfx, value: pct(SET.sfx), off: !SET.sound || SET.vol <= 0 },
          { do: 'mus', text: 'Music', slide: SET.mus, value: pct(SET.mus), off: !SET.sound || SET.vol <= 0 },
          { do: 'view', text: 'View', value: SET.behind ? 'from behind him' : 'through his eyes' },
          { do: 'invert3', text: 'Invert mouse (third person)', value: ['off', 'up / down', 'left / right', 'both'][SET.invert3 | 0] ?? 'off' },
          { do: 'invert1', text: 'Invert mouse (first person)', value: ['off', 'up / down', 'left / right', 'both'][SET.invert1 | 0] ?? 'off' },
          { do: 'quality', text: 'Quality', value: GRADES.includes(SET.quality) ? SET.quality : 'auto' },
          BACK,
        ],
      }),
      credits: () => ({ title: 'Credits', text: CREDITS, lines: [BACK] }),
      coffee: () => coffeePage(copied),
      follow: () => followPage(copied),
      lag: () => lagPage(),
    };
    // The picture behind it is whoever of them is pointed at; and, once one is chosen, that one, through the
    // choosing of the place and the loading after it. (Each has a picture of its own; the cover is there under them all.)
    const title = document.getElementById('title'), art = document.getElementById('art'), arts = {};
    const make = (k) => { if (k && !arts[k]) { const e = arts[k] = document.createElement('div'); e.className = 'art'; e.style.backgroundImage = `url(ui/boss-${k}.webp)`; art.after(e); void e.offsetWidth; } };
    const show = (k) => { make(k); for (const key in arts) arts[key].classList.toggle('on', key === k); };
    const end = (what, say) => {
      removeEventListener('keydown', onKey, true); cancelAnimationFrame(raf);
      menu.hide(); document.body.classList.remove('launching');
      if (loading && say) loading.textContent = say;
      done(what);
    };
    const menu = createMenu({
      root, name: `<span class="logo" role="img" aria-label="${NAME}"></span>`, under: 'spells, a rival, and five bosses', pages,
      marked: (l, page) => { if (!title) return; if (page === 'boss') for (const [k] of BOSSES) make(k); show(page === 'boss' ? l?.foe ?? null : page === 'where' && mode === 'boss' ? boss : null); },
      act: (l, page, to) => {
        const a = l.do;
        if (a === 'rival' || a === 'sandbox') { mode = a === 'rival' ? 'rival' : 'dummy'; boss = null; menu.show('where'); }
        else if (a === 'foe') { mode = 'boss'; boss = l.foe; menu.show('where'); }
        else if (a === 'go') {
          keep('small-magic.map', l.place); keep('small-magic.last', { mode, boss, map: l.place });
          const u = new URL(location.href); u.searchParams.set('sandbox', '1'); u.searchParams.set('mode', mode); if (boss) u.searchParams.set('boss', boss); else u.searchParams.delete('boss'); u.searchParams.set('map', l.place);
          history.replaceState(null, '', u);
          const wake = PLACES.find(([k]) => k === l.place)?.[3] ?? 'Waking the meadow';
          end({ mode, boss, map: l.place }, boss ? `${wake} · ${BOSSES.find(([k]) => k === boss)?.[1]}` : wake);
        } else if (a === 'vol') { SET.vol = to; SET.sound = to > 0; set(); menu.draw(); }
        else if (a === 'sfx' || a === 'mus') { SET[a] = to; set(); menu.draw(); }
        else if (a === 'view') { SET.behind = !SET.behind; set(); menu.draw(); }
        else if (a === 'invert3' || a === 'invert1') { SET[a] = ((SET[a] | 0) + 1) % 4; set(); menu.draw(); }
        else if (a === 'quality') { SET.quality = GRADES[(Math.max(0, GRADES.indexOf(SET.quality)) + 1) % GRADES.length]; set(); menu.draw(); }
        else if (a === 'copylink') copyLink(l.link, (u) => { copied = u; menu.draw(); });
        else if (a === 'board') { board = l.boss; menu.show('board'); }
        else if (a === 'signin') boards.post(l.boss ?? board, true, drawn).then(drawn);
        else if (a === 'back') menu.show(page === 'board' ? 'boards' : page === 'boards' ? 'boss' : page === 'where' && mode === 'boss' ? 'boss' : 'main');
        else if (pages[a]) menu.show(a);
      },
    });
    const onKey = (e) => { if (!e.ctrlKey && !e.metaKey && !e.altKey && menu.key(e)) e.preventDefault(); };
    addEventListener('keydown', onKey, true);
    // (a pad: its cross or left stick moves, its lower button chooses, the one to its right goes back)
    let raf = 0, was = {};
    const pad = () => {
      raf = requestAnimationFrame(pad);
      const p = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (!p) return;
      const y = p.axes[1] ?? 0, x = p.axes[0] ?? 0, now = { ArrowUp: p.buttons[12]?.pressed || y < -0.6, ArrowDown: p.buttons[13]?.pressed || y > 0.6, ArrowLeft: p.buttons[14]?.pressed || x < -0.6, ArrowRight: p.buttons[15]?.pressed || x > 0.6, Enter: p.buttons[0]?.pressed, Escape: p.buttons[1]?.pressed };
      for (const code in now) if (now[code] && !was[code]) menu.key({ code, repeat: false });
      was = now;
    };
    raf = requestAnimationFrame(pad);
    menu.show('main');
  });
}

const q = new URLSearchParams(location.search);
if (!STRAIGHT.some((k) => q.has(k))) {
  document.body.classList.add('launching');
  await ask();
}
tips();
try { await import('./main.js'); } catch (e) {
  if (loading?.isConnected && !loading.classList.contains('failed')) { loading.textContent = 'Could not start: reload the page'; loading.classList.add('failed'); }
  throw e;
}
