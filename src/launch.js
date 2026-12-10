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
import { binds, createControlsUI } from './binds.js';
import { KINDS, createPadMenu, glyph, kindOf, lastDevice, padActive, padNow, setLastDevice } from './pads.js';
import { COFFEE, CREDITS, NAME, coffeePage, copyLink, followPage, lagPage } from './about.js';
import { createBoards, boardLine, boardPage } from './boards.js';
import { telemetry } from './telemetry.js';
import { account, dayBoss } from './account.js';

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
const thumbs = () => PHONE && !padNow();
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
function ask(initial = null) {
  return new Promise((done) => {
    const root = document.getElementById('launch');
    const last = kept('small-magic.last', {}), SET = { sound: true, music: true, vol: 1, sfx: 0.7, mus: 0.8, behind: true, quality: 'auto', pad: 'auto', padLook: 2, padInvert: 0, rumble: true, touchLook: 2, touchScale: 1, touchOpacity: 1, touchFixed: false, ...kept('small-magic.settings', {}) };
    if (SET.music === false && kept('small-magic.settings', {}).mus === undefined) SET.mus = 0;
    SET.music = true; for (const k of ['vol', 'sfx', 'mus']) SET[k] = Math.max(0, Math.min(1, Number(SET[k]) || 0));
    SET.rumble = SET.rumble !== false;
    SET.touchScale = Math.max(0.65, Math.min(1.4, Number(SET.touchScale) || 1));
    SET.touchOpacity = Math.max(0.25, Math.min(1, Number(SET.touchOpacity) || 1));
    SET.touchFixed = Boolean(SET.touchFixed);
    const pct = (v) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
    const scaleToSlide = (v) => Math.max(0, Math.min(1, (v - 0.65) / 0.75));
    const slideToScale = (s) => Math.round((0.65 + s * 0.75) * 20) / 20;
    const opToSlide = (v) => Math.max(0, Math.min(1, (v - 0.25) / 0.75));
    const slideToOp = (s) => Math.round((0.25 + s * 0.75) * 20) / 20;
    const LOOKS = ['slow', 'gentle', 'as made', 'quick', 'fast'], INVERTS = ['off', 'up / down', 'left / right', 'both'];
    const pad0 = padNow();
    let padKind = pad0 ? kindOf(pad0.id) : 'xbox', device = lastDevice() === 'pad' && pad0 ? 'pad' : 'keys', waitPadRelease = false;
    const kind = () => (SET.pad === 'ps' || SET.pad === 'xbox' || SET.pad === 'switch' ? SET.pad : padKind);
    const G = (b) => glyph(kind(), b);
    let map0 = last.map; try { map0 ??= localStorage.getItem('small-magic.map'); } catch { /* nothing kept */ }
    let mode = null, boss = null, copied = null;
    const BACK = { do: 'back', text: 'Back' };
    // (how well each of the five was brought down, on Patch: boards.js. `board`: whose page is open)
    const boards = createBoards(), drawn = () => menu.draw();
    const unacct = account.onChange(drawn);
    let board = null;
    let focusBoss = initial?.focusBoss || null;
    const set = () => keep('small-magic.settings', SET);
    const today = dayBoss();
    const bossName = (k) => BOSSES.find(([key]) => key === k)?.[1] ?? '';
    const placeName = (k) => PLACES.find(([k2]) => k2 === k)?.[1] ?? '';
    const quickTarget = () => {
      const m = last?.mode, b = last?.boss, pl = last?.map;
      const okMap = PLACES.some(([k]) => k === pl);
      if (okMap && (m === 'rival' || m === 'dummy')) return { mode: m, boss: null, map: pl };
      if (okMap && m === 'boss' && BOSSES.some(([k]) => k === b) && !account.bossLocked(b)) return { mode: 'boss', boss: b, map: pl };
      return { mode: 'boss', boss: 'mahoraga', map: okMap ? pl : 'meadow' };
    };
    const quickLabel = () => {
      const t = quickTarget();
      return `${t.mode === 'boss' ? bossName(t.boss) : t.mode === 'rival' ? 'Rival' : 'Sandbox'} · ${placeName(t.map)}`;
    };
    const bossLineValue = () => {
      const streak = account.signedIn ? account.streak : 0;
      return ['five of them', `boss of the day: ${bossName(today)}`, streak >= 2 ? `${streak} days in a row` : ''].filter(Boolean).join(' · ');
    };
    const pages = {
      main: () => ({
        lines: [
          { do: 'quick', text: 'Play now', value: quickLabel() },
          { do: 'boss', text: 'Fight a boss', value: bossLineValue() },
          { do: 'rival', text: 'Rival', value: 'a sorcerer with your spells' + boardLine(boards, 'rival', drawn) },
          { do: 'sandbox', text: 'Sandbox', value: 'a target dummy and every spell' },
          account.isGuest && { do: 'patchsignin', text: 'Sign in with Patch', value: 'free · unlock all 5 bosses & cloud saves' },
          { do: 'settings', text: 'Settings' },
          { do: 'controls', text: 'Controls' },
          { do: 'lag', text: 'How to fix lag' },
          { do: 'credits', text: 'Credits' },
          { do: 'follow', text: 'Follow the development' },
          COFFEE && { do: 'coffee', text: 'Buy me a coffee' },
        ],
      }),
      // (Mahoraga brought down is theirs, and it is kept: said of him here)
      boss: () => ({ title: 'Fight a boss', text: '<p>Choose a boss</p>' + (account.isGuest ? '<p class="small">Guest demo: Mahoraga, the Rival and the Sandbox are open. Sign in free to unlock all five bosses and save your progress.</p>' : ''), lines: [...BOSSES.map(([k, text, value]) => ({ do: 'foe', foe: k, text, value: (k === 'mahoraga' && kept('small-magic.mahoraga', {}).tamed ? 'beaten · he fights at your side' : value) + (k === today ? ' · boss of the day' : '') + (account.bossLocked(k) ? ' · sign in free to unlock' : boardLine(boards, k, drawn)), on: k === (focusBoss || last.boss) })), { do: 'boards', text: 'Leaderboards' }, BACK] }),
      boards: () => ({ title: 'Leaderboards', text: '<p>The best wins over each boss, and over the rival</p>', lines: [...[...BOSSES, ['rival', 'Rival']].map(([k, text]) => { const v = boards.look(k, drawn); return { do: 'board', boss: k, text, value: v ? (v.total === 1 ? '1 player' : `${v.total} players`) : '' }; }), BACK] }),
      board: () => boardPage(boards, board, board === 'rival' ? 'Rival' : BOSSES.find(([k]) => k === board)?.[1] ?? '', drawn),
      where: () => ({
        title: mode === 'boss' ? BOSSES.find(([k]) => k === boss)?.[1] ?? '' : mode === 'rival' ? 'Rival' : 'Sandbox', text: '<p>Choose a map</p>',
        lines: [...PLACES.map(([k, text, value]) => ({ do: 'go', place: k, text, value, on: k === (map0 ?? 'meadow') })), BACK],
      }),
      controls: () => device !== 'pad' ? controlsUI.page(Boolean(padNow())) : ({
        title: 'Controls',
        text: `<div class="keys">${[
          [G('ls'), 'Move'], [G('rs'), 'Look / Sweep brush / Flick target'], [G('l3'), 'Sprint'],
          [G('south'), 'Jump; hold to fly'], [G('east'), `Dash; upward with ${G('south')} held`], [G('north'), 'Dash down (in air)'],
          [G('r2'), 'Cast; hold for more'], [G('l2'), 'Secondary cast / Cancel cleave'],
          [`${G('l1')} ${G('r1')}`, 'Change spell'], [`${G('dleft')} ${G('dright')}`, 'Mahoraga (ally) / Shared Burden'],
          [G('west'), 'Spell book'], [G('r3'), 'Lock on enemy'], [G('select'), 'Change camera view'],
          [`${G('select')}, held`, 'Reset the meadow'], [G('dud'), 'Limitless Blue distance / Domain size'],
          [G('start'), 'Pause'],
        ].map(([k, v]) => `<i>${k}</i><span>${v}</span>`).join('')}</div>`,
        lines: [{ do: 'keycontrols', text: 'Keyboard & mouse controls' }, BACK],
      }),
      settings: () => ({
        title: 'Settings',
        lines: [
          { do: 'vol', text: 'Volume', slide: SET.sound ? SET.vol : 0, value: SET.sound ? pct(SET.vol) : 'off' },
          { do: 'sfx', text: 'Sound effects', slide: SET.sfx, value: pct(SET.sfx), off: !SET.sound || SET.vol <= 0 },
          { do: 'mus', text: 'Music', slide: SET.mus, value: pct(SET.mus), off: !SET.sound || SET.vol <= 0 },
          { do: 'view', step: true, text: 'View', value: SET.behind ? 'from behind him' : 'through his eyes' },
          { do: 'invert3', step: true, text: thumbs() ? 'Invert look (third person)' : 'Invert mouse (third person)', value: ['off', 'up / down', 'left / right', 'both'][SET.invert3 | 0] ?? 'off' },
          { do: 'invert1', step: true, text: thumbs() ? 'Invert look (first person)' : 'Invert mouse (first person)', value: ['off', 'up / down', 'left / right', 'both'][SET.invert1 | 0] ?? 'off' },
          thumbs() && { do: 'touchlook', step: true, text: 'Touch look speed', value: LOOKS[SET.touchLook ?? 2] ?? 'as made' },
          thumbs() && { do: 'touchsize', text: 'Touch button size', slide: scaleToSlide(SET.touchScale), value: `${Math.round(SET.touchScale * 100)}%` },
          thumbs() && { do: 'touchop', text: 'Touch button opacity', slide: opToSlide(SET.touchOpacity), value: pct(SET.touchOpacity) },
          thumbs() && { do: 'touchfixed', step: true, text: 'Move stick', value: SET.touchFixed ? 'fixed' : 'floating' },
          { do: 'quality', step: true, text: 'Quality', value: GRADES.includes(SET.quality) && SET.quality !== 'auto' ? SET.quality : PHONE ? 'auto (low)' : 'auto' },
          !thumbs() && { do: 'padkind', step: true, text: 'Controller shown as', value: KINDS.find(([k]) => k === SET.pad)?.[1] ?? KINDS[0][1] },
          !thumbs() && { do: 'padlook', step: true, text: 'Controller sensitivity', value: LOOKS[SET.padLook] ?? 'as made' },
          !thumbs() && { do: 'padinvert', step: true, text: 'Controller invert', value: INVERTS[SET.padInvert | 0] ?? 'off' },
          !thumbs() && { do: 'rumble', step: true, text: 'Controller vibration', value: SET.rumble !== false ? 'on' : 'off' },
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
      unacct();
      setLastDevice(device);
      removeEventListener('keydown', onKey, true); root.removeEventListener('pointerdown', onPtr, true); cancelAnimationFrame(raf);
      unbind();
      menu.hide(); document.body.classList.remove('launching');
      if (loading && say) loading.textContent = say;
      done(what);
    };
    const updateFoot = () => {
      menu.foot(device === 'pad' ? `${G('dpad')} moves &middot; ${G('south')} chooses &middot; ${G('east')} goes back` : 'Arrows move &middot; Enter chooses &middot; Esc goes back');
    };
    const useDevice = (d) => {
      if (d === device) return;
      device = d; setLastDevice(d); updateFoot();
      telemetry.device(d);
      if (menu.page === 'controls') menu.draw();
    };
    const menu = createMenu({
      root, name: `<span class="logo" role="img" aria-label="${NAME}"></span>`, under: 'spells, a rival, and five bosses', pages,
      leaving: (page) => { if (page === 'controls') controlsUI.cancel(false); },
      marked: (l, page) => { if (!title) return; if (page === 'boss') for (const [k] of BOSSES) make(k); show(page === 'boss' ? l?.foe ?? null : page === 'where' && mode === 'boss' ? boss : null); },
      act: (l, page, to = 1) => {
        const a = l.do;
        if (controlsUI.act(l)) return;
        if (a === 'rival' || a === 'sandbox') { mode = a === 'rival' ? 'rival' : 'dummy'; boss = null; menu.show('where'); }
        else if (a === 'quick') { const t = quickTarget(); mode = t.mode; boss = t.boss; go(t.map, true); return; }
        else if (a === 'patchsignin') { account.signIn({ mode: 'menu' }, 'launch_main').then((ok) => { if (ok && account.signedIn) { account.consumeUnlock(); focusBoss = today; menu.show('boss', true); } else menu.draw(); }); return; }
        else if (a === 'foe') {
          focusBoss = null;
          if (account.bossLocked(l.foe)) {
            account.signIn({ mode: 'boss', boss: l.foe, map: map0 || '' }, `launch_${l.foe}`).then((ok) => {
              if (ok && !account.bossLocked(l.foe)) {
                account.consumeUnlock();
                mode = 'boss';
                boss = l.foe;
                menu.show('where');
                show(boss);
              }
            });
            return;
          }
          mode = 'boss';
          boss = l.foe;
          menu.show('where');
        }
        else if (a === 'go') go(l.place, false);
        else if (a === 'vol') { SET.vol = to; SET.sound = to > 0; set(); menu.draw(); }
        else if (a === 'sfx' || a === 'mus') { SET[a] = to; set(); menu.draw(); }
        else if (a === 'view') { SET.behind = !SET.behind; set(); menu.draw(); }
        else if (a === 'invert3' || a === 'invert1') { SET[a] = ((SET[a] | 0) + to + 4) % 4; set(); menu.draw(); }
        else if (a === 'touchlook') { SET.touchLook = ((SET.touchLook ?? 2) + to + LOOKS.length) % LOOKS.length; set(); menu.draw(); }
        else if (a === 'touchsize') { SET.touchScale = slideToScale(to); set(); menu.draw(); }
        else if (a === 'touchop') { SET.touchOpacity = slideToOp(to); set(); menu.draw(); }
        else if (a === 'touchfixed') { SET.touchFixed = !SET.touchFixed; set(); menu.draw(); }
        else if (a === 'quality') { SET.quality = GRADES[(Math.max(0, GRADES.indexOf(SET.quality)) + to + GRADES.length) % GRADES.length]; set(); menu.draw(); }
        else if (a === 'padkind') { SET.pad = KINDS[(Math.max(0, KINDS.findIndex(([k]) => k === SET.pad)) + to + KINDS.length) % KINDS.length][0]; set(); updateFoot(); menu.draw(); }
        else if (a === 'padlook') { SET.padLook = ((SET.padLook ?? 2) + to + LOOKS.length) % LOOKS.length; set(); menu.draw(); }
        else if (a === 'padinvert') { SET.padInvert = ((SET.padInvert | 0) + to + INVERTS.length) % INVERTS.length; set(); menu.draw(); }
        else if (a === 'rumble') { SET.rumble = SET.rumble === false; set(); menu.draw(); }
        else if (a === 'keycontrols') { waitPadRelease = true; device = 'keys'; setLastDevice('keys'); updateFoot(); menu.draw(); }
        else if (a === 'padcontrols') { waitPadRelease = true; device = 'pad'; setLastDevice('pad'); updateFoot(); menu.draw(); }
        else if (a === 'copylink') copyLink(l.link, (u) => { copied = u; menu.draw(); });
        else if (a === 'board') { board = l.boss; menu.show('board'); }
        else if (a === 'signin') boards.post(l.boss ?? board, true, drawn).then(drawn);
        else if (a === 'back') menu.show(page === 'board' ? 'boards' : page === 'boards' ? 'boss' : page === 'where' && mode === 'boss' ? 'boss' : 'main');
        else if (pages[a]) menu.show(a);
      },
    });
    function go(place, quick) {
      keep('small-magic.map', place); keep('small-magic.last', { mode, boss, map: place });
      const u = new URL(location.href); u.searchParams.set('sandbox', '1'); u.searchParams.set('mode', mode); if (boss) u.searchParams.set('boss', boss); else u.searchParams.delete('boss'); u.searchParams.set('map', place);
      history.replaceState(null, '', u);
      telemetry.choose({ mode, boss: boss || '', map: place, device, quick });
      const wake = PLACES.find(([k]) => k === place)?.[3] ?? 'Waking the meadow';
      end({ mode, boss, map: place }, boss ? `${wake} · ${BOSSES.find(([k]) => k === boss)?.[1]}` : wake);
    }
    const controlsUI = createControlsUI({ menu });
    const unbind = binds.onChange(() => { if (menu.page === 'controls' && !controlsUI.listening) menu.draw(); });
    const onPtr = (e) => { if (!controlsUI.listening && e.pointerType === 'mouse') { waitPadRelease = false; useDevice('keys'); } };
    const onKey = (e) => { if (!controlsUI.listening) { waitPadRelease = false; useDevice('keys'); } if (!e.ctrlKey && !e.metaKey && !e.altKey && menu.key(e)) e.preventDefault(); };
    addEventListener('keydown', onKey, true);
    root.addEventListener('pointerdown', onPtr, true);
    const padMenu = createPadMenu({
      menu, root,
      onUse: (p) => {
        if (waitPadRelease) return false;
        const nextKind = kindOf(p.id);
        const changed = nextKind !== padKind;
        padKind = nextKind;
        if (menu.shown && menu.page === 'controls' && device === 'keys') return false;
        if (device !== 'pad') { useDevice('pad'); return menu.page === 'controls'; }
        if (changed) { updateFoot(); if (menu.page === 'controls') menu.draw(); }
        return false;
      },
      onCancelListening: () => { waitPadRelease = true; controlsUI.cancel(true); },
    });
    let raf = 0;
    const pad = () => {
      raf = requestAnimationFrame(pad);
      const p = padNow();
      if (waitPadRelease) {
        const st = padActive(p);
        if (!st.any && st.tilt < 0.35) waitPadRelease = false;
      }
      padMenu.step(p, { listening: controlsUI.listening, inMenu: menu.shown });
    };
    raf = requestAnimationFrame(pad);
    updateFoot();
    if (initial?.startPage === 'where' && initial.startBoss) {
      mode = 'boss';
      boss = initial.startBoss;
      menu.show('where');
      show(boss);
    } else if (initial?.focusBoss) {
      focusBoss = initial.focusBoss;
      menu.show('boss', true);
    } else {
      menu.show('main');
    }
  });
}

const q = new URLSearchParams(location.search);
if (account.on) await account.ready();
let launchInit = null;
if (account.isGuest && q.get('mode') === 'boss' && account.bossLocked(q.get('boss'))) {
  launchInit = { focusBoss: q.get('boss') };
  const u = new URL(location.href);
  for (const k of ['sandbox', 'mode', 'boss', 'map']) {
    u.searchParams.delete(k);
    q.delete(k);
  }
  history.replaceState(null, '', u);
} else if (account.signedIn && !STRAIGHT.some((k) => k !== 'sandbox' && q.has(k))) {
  const resumed = account.consumeUnlock();
  if (resumed?.mode === 'boss' && resumed.boss && resumed.map) {
    const u = new URL(location.href);
    u.searchParams.set('sandbox', '1');
    u.searchParams.set('mode', 'boss');
    u.searchParams.set('boss', resumed.boss);
    u.searchParams.set('map', resumed.map);
    history.replaceState(null, '', u);
    q.set('sandbox', '1');
    q.set('mode', 'boss');
    q.set('boss', resumed.boss);
    q.set('map', resumed.map);
  } else if (resumed?.mode === 'boss' && resumed.boss) {
    launchInit = { startPage: 'where', startBoss: resumed.boss };
  } else if (resumed?.mode === 'menu') {
    launchInit = { focusBoss: dayBoss() };
  }
}
if (!STRAIGHT.some((k) => q.has(k))) {
  if (account.signedIn) {
    const postBoss = account.consumePost();
    if (postBoss) createBoards().post(postBoss, false).catch(() => null);
  }
  document.body.classList.add('launching');
  telemetry.stage('launcher', { phone: PHONE, lang: document.documentElement.lang || 'en' });
  await ask(launchInit);
}
tips();
try { await import('./main.js'); } catch (e) {
  telemetry.loadFailed('import');
  if (loading?.isConnected && !loading.classList.contains('failed')) { loading.textContent = 'Could not start: reload the page'; loading.classList.add('failed'); }
  throw e;
}
