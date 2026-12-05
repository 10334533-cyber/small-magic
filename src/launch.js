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

/** Asks what is to be played, and where. Gives back { mode, boss, map }. */
function ask() {
  return new Promise((done) => {
    const root = document.getElementById('launch');
    const last = kept('small-magic.last', {}), SET = { sound: true, music: true, behind: true, quality: 'auto', ...kept('small-magic.settings', {}) };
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
          { do: 'sound', text: 'Sound', value: SET.sound ? 'on' : 'off' },
          { do: 'music', text: 'Music', value: SET.music ? 'on' : 'off', off: !SET.sound },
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
      act: (l, page) => {
        const a = l.do;
        if (a === 'rival' || a === 'sandbox') { mode = a === 'rival' ? 'rival' : 'dummy'; boss = null; menu.show('where'); }
        else if (a === 'foe') { mode = 'boss'; boss = l.foe; menu.show('where'); }
        else if (a === 'go') {
          keep('small-magic.map', l.place); keep('small-magic.last', { mode, boss, map: l.place });
          const u = new URL(location.href); u.searchParams.set('sandbox', '1'); u.searchParams.set('mode', mode); if (boss) u.searchParams.set('boss', boss); else u.searchParams.delete('boss'); u.searchParams.set('map', l.place);
          history.replaceState(null, '', u);
          const wake = PLACES.find(([k]) => k === l.place)?.[3] ?? 'Waking the meadow';
          end({ mode, boss, map: l.place }, boss ? `${wake} · ${BOSSES.find(([k]) => k === boss)?.[1]}` : wake);
        } else if (a === 'sound') { SET.sound = !SET.sound; set(); menu.draw(); }
        else if (a === 'music') { SET.music = !SET.music; set(); menu.draw(); }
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
      const y = p.axes[1] ?? 0, now = { ArrowUp: p.buttons[12]?.pressed || y < -0.6, ArrowDown: p.buttons[13]?.pressed || y > 0.6, Enter: p.buttons[0]?.pressed, Escape: p.buttons[1]?.pressed };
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
try { await import('./main.js'); } catch (e) {
  if (loading?.isConnected && !loading.classList.contains('failed')) { loading.textContent = 'Could not start: reload the page'; loading.classList.add('failed'); }
  throw e;
}
