// The game played on a phone, with nothing but the glass: asked for, « on fera ça avec joystick, un lock de camera par
// défaut », « joystick virtuel je veux dire » (2026-12-07); and, once he had played a first form of it on his own phone,
// « les controles sont vraiment pas assez ergonomiques inspires toi des jeux deja faits, le shrine est inutilisable
// aussi », « meme les icones des touches vont pas », « les dash etc aussi »; and of a second form, which had every spell
// carried on the screen at once, « peut etre réduire les touches ? genre 3 touches et une touche avec un livre pour
// changer »; and of that one, played, « pas vraiment pour le vol, aussi rester appuyé permet d'ouvrir le livre de sorts
// pour les changer ».
//
// So it is laid as the action games made for phones are laid. A stick under the left thumb, which comes to where the
// thumb is set down anywhere on the left of the screen, moves them (its tilt sets the speed; pushed well past its rim,
// they sprint). Under the right thumb, a fan: in its middle the cast, large, wearing the medallion of the spell in
// hand; at the screen's edge, where the thumb curls, the dash below and the jump over it; at the cast's left, the
// second casting (what the right button of a mouse does); and on an arc over the cast, THREE OF THE SPELLS CARRIED,
// each a button of its own, wearing its medallion and what it has yet to wait: touched, it is taken in hand and cast
// in the one touch, held for as long as the thumb holds it. Nothing is chosen first and cast after. At the foot of
// that arc, a book: touched, it turns to the next three, and round again (its bead says which three, of how many are
// carried: a tamed Mahoraga and his wheel come after the bar's); HELD, it opens the book of spells itself, where what
// is carried is changed: a spell touched there is taken, one that is not carried asks which key first, and a key of
// its wheel touched ties it there; a finger drawn across it turns its leaf, as do arrows beside it and the list's own
// two; a cross shuts it. (He could not turn them: « on peut pas passer les pages dans le livre ».) The jump HELD
// is flight: the gust upward again and again for as long as the thumb stays (with keys it is the jump held and the
// dash struck over and over, which one thumb cannot do). A thumb that drags from any of them
// is the look, so that a spell steered by the mouse (a cut drawn, rings written, a ward turned) is steered by the thumb
// that holds it. The rest of the right of the screen, dragged, is the look. The eye's hold on a foe has a small button
// over the jump; the pause is top right.
//
// A spell that asks for a choice while it is held (the Domain: which of them) is given one that a thumb can make: the
// hold is kept for them, the fan gives way to the choices, each a wide button with its name, and a way out. A choice
// touched and let go is made; touched and held, the spell goes on being held under that thumb.
//
// It is nothing until a finger is set on the screen: no part of it is made visible, and nothing of it is read, for
// whoever plays with a mouse or a pad. What it says goes into the one state input.js reads each frame (`read`), as a
// pad's does; main.js is told of the first touch, of the pause, of a spell touched and of a choice made.

/** The look: radians to a point of the screen dragged over, before Settings' own speed. */
const LOOK = 0.0052;
/** The stick: how far in it does nothing yet (of its radius); and how far out (of its radius) they sprint. */
const DEAD = 0.14, SPRINT = 1.42;
/** A button held: how far the thumb must go before it is the look (points of the screen). */
const SLOP = 9;
/** A spell that waits for a choice: how long its hold is kept for them before the choices have come (s). */
const STICK = 1.4;
/** The jump held: after how long it is flight, and how often the gust upward is asked for again (s). */
const FLY_AFTER = 0.24, FLY_EVERY = 0.16;
/** The book's button: held this long, it is the book of spells and not the next three (s). */
const BOOK_HOLD = 0.4;
/** The book of spells: a finger drawn this far across it (points of the screen, and this many times further across than up or down) turns its leaf. */
const LEAF_DRAG = 46, LEAF_FLAT = 1.6;

const SVG = (inner) => `<svg viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
const GLYPH = {
  // (someone running, and the air they leave)
  dash: SVG('<circle class="f" cx="15.6" cy="4.5" r="2.1"/><path d="M14 8.2 L11.2 14 M14 8.6 L17.7 10.6 L19.9 9.2 M13.5 8.5 L9.8 9.3 L8.2 12 M11.2 14 L14.8 16.2 L14.2 21 M11.2 14 L8.8 17.6 L4.8 18.4"/><path class="t" d="M2.4 7.6 H6.8 M1.6 11.2 H5.2"/>'),
  // (someone off the ground, arms up)
  jump: SVG('<circle class="f" cx="12" cy="4.2" r="2.1"/><path d="M12 7.6 V13 M12 8.6 L8 5.2 M12 8.6 L16 5.2 M12 13 L8.9 15.6 L10.4 19 M12 13 L15.1 15.6 L13.6 19"/><path class="t" d="M6.5 22 H17.5"/>'),
  // (a mark held on something: four corners and what is in them)
  lock: SVG('<path d="M4 8.4 V4 H8.4 M15.6 4 H20 V8.4 M20 15.6 V20 H15.6 M8.4 20 H4 V15.6"/><circle cx="12" cy="12" r="3.4"/><circle class="f dot" cx="12" cy="12" r="1.2"/>'),
  pause: SVG('<path d="M8.6 5.5 V18.5 M15.4 5.5 V18.5"/>'),
  // (a book lying open)
  book: SVG('<path d="M3.2 6 C6.4 4.5 9.6 4.9 12 6.7 C14.4 4.9 17.6 4.5 20.8 6 V18.6 C17.6 17.1 14.4 17.5 12 19.3 C9.6 17.5 6.4 17.1 3.2 18.6 Z M12 6.7 V19.3"/><path class="t" d="M6 9.2 C7.4 8.8 8.6 8.9 9.8 9.6 M6 12.2 C7.4 11.8 8.6 11.9 9.8 12.6 M14.2 9.6 C15.4 8.9 16.6 8.8 18 9.2 M14.2 12.6 C15.4 11.9 16.6 11.8 18 12.2"/>'),
  no: SVG('<path d="M6.5 6.5 L17.5 17.5 M17.5 6.5 L6.5 17.5"/>'),
  more: SVG('<circle class="f" cx="5.5" cy="12" r="1.9"/><circle class="f" cx="12" cy="12" r="1.9"/><circle class="f" cx="18.5" cy="12" r="1.9"/>'),
  dive: SVG('<path d="M12 3.5 V15.5 M7 10.8 L12 15.8 L17 10.8"/><path class="t" d="M4.5 20.5 H19.5"/>'),
  minus: SVG('<path d="M6 12 H18"/>'),
  plus: SVG('<path d="M6 12 H18 M12 6 V18"/>'),
  reset: SVG('<path d="M5.2 12 a6.8 6.8 0 1 0 2 -4.8"/><path d="M4.8 3.8 V8.2 H9.2"/>'),
  view: SVG('<path d="M2.8 12 C5.4 7.4 8.6 5.6 12 5.6 C15.4 5.6 18.6 7.4 21.2 12 C18.6 16.6 15.4 18.4 12 18.4 C8.6 18.4 5.4 16.6 2.8 12 Z"/><circle cx="12" cy="12" r="3"/>'),
  sound: SVG('<path d="M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z"/><path class="t" d="M15.5 9 C16.8 10.6 16.8 13.4 15.5 15 M18 6.8 C20.6 9.8 20.6 14.2 18 17.2"/>'),
  full: SVG('<path d="M4 9 V4 H9 M15 4 H20 V9 M20 15 V20 H15 M9 20 H4 V15"/>'),
  unfull: SVG('<path d="M9 4 V9 H4 M20 9 H15 V4 M15 20 V15 H20 M4 15 H9 V20"/>'),
  back: SVG('<path d="M14.5 5.5 L8 12 L14.5 18.5"/>'),
  on: SVG('<path d="M9.5 5.5 L16 12 L9.5 18.5"/>'),
};

/**
 * Where everything under the right thumb is: each `[to the left of the right edge, up from the bottom edge, width]`, in
 * points of a screen 390 high (brought to the screen it is on in `place`). The cast is the middle of the fan; the
 * book and the three spells shown stand on one arc about it, 128 from its middle, at 14, 44, 74 and 104 degrees from
 * the left, upward.
 */
const FAN = {
  cast: [156, 104, 102], dash: [58, 60, 74], jump: [54, 150, 66], alt: [272, 58, 70], lock: [48, 232, 48],
  book: [280, 135, 54], spells: [[248, 193, 58], [191, 227, 58], [125, 228, 58]],
  dive: [118, 30, 48], far: [336, 262, 50], near: [336, 196, 50],
};
const TABLET = 900, TABLET_U = 1.28;
/** How many spells are shown at a time. */
const SHOWN = FAN.spells.length;

export function createTouch() {
  const css = document.createElement('style');
  css.textContent = `
    #touch { position: fixed; inset: 0; z-index: 3; display: none; pointer-events: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; color: #f6ead0; }
    body.touch #touch.live { display: block; }
    body.menued #touch, body.titled #touch, body.booked #touch, body.shot #touch, body.launching #touch, body.filmed #touch { display: none !important; }
    #touch .zone { position: absolute; top: 0; bottom: 0; pointer-events: auto; touch-action: none; }
    #touch .zone.l { left: 0; width: 42%; }
    #touch .zone.r { left: 42%; right: 0; }
    #touch .base { position: absolute; left: 0; top: 0; width: calc(var(--r) * 2); height: calc(var(--r) * 2); margin: calc(var(--r) * -1); border-radius: 50%; box-sizing: border-box;
      border: 1.5px solid rgba(241, 217, 164, 0.42); background: radial-gradient(circle, rgba(17, 12, 34, 0.1) 40%, rgba(17, 12, 34, 0.42)); opacity: 0.55; transition: opacity 0.2s ease; pointer-events: none; }
    #touch .base.held { opacity: 1; }
    #touch .knob { position: absolute; left: 50%; top: 50%; width: 46%; height: 46%; margin: -23%; border-radius: 50%; box-sizing: border-box; background: radial-gradient(circle at 40% 35%, rgba(246, 234, 208, 0.5), rgba(241, 217, 164, 0.2) 70%);
      border: 1.5px solid rgba(241, 217, 164, 0.75); box-shadow: 0 0.4vh 1.4vh rgba(6, 4, 16, 0.5); }
    #touch .base.fast .knob { background: radial-gradient(circle at 40% 35%, #fff3c2, rgba(255, 195, 61, 0.55) 70%); border-color: #ffe2a0; box-shadow: 0 0 2vh rgba(255, 195, 61, 0.6); }
    #touch .b { position: absolute; display: grid; place-items: center; border-radius: 50%; box-sizing: border-box; pointer-events: auto; touch-action: none;
      background: rgba(17, 12, 34, 0.5); border: 1.5px solid rgba(241, 217, 164, 0.5); box-shadow: 0 0.3vh 1.2vh rgba(6, 4, 16, 0.4); transition: transform 0.08s ease, background 0.12s ease, border-color 0.12s ease; }
    #touch .b > svg { position: static; inset: auto; width: 60%; height: 60%; fill: none; stroke: #f6ead0; stroke-width: 2.1; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 2px rgba(6, 4, 16, 0.7)); pointer-events: none; overflow: visible; }
    #touch .b > svg .f { fill: #f6ead0; stroke: none; }
    #touch .b > svg .t { stroke-width: 1.5; opacity: 0.7; }
    #touch .b > svg .dot { opacity: 0; }
    #touch .b.held { transform: scale(0.92); background: rgba(241, 217, 164, 0.32); border-color: #ffe2a0; }
    #touch .b.lit { border-color: #ffe2a0; background: rgba(255, 150, 70, 0.28); }
    #touch .b.lit > svg .dot { opacity: 1; }
    #touch .b.dash, #touch .b.jump { background: rgba(17, 12, 34, 0.58); border-color: rgba(241, 217, 164, 0.66); }
    #touch .b.book { background: rgba(60, 42, 30, 0.72); border-color: rgba(241, 217, 164, 0.8); }
    #touch .b.book > svg { width: 62%; height: 62%; stroke: #f1d9a4; stroke-width: 1.7; }
    #touch .b.book .pg { position: absolute; left: 50%; bottom: -16%; transform: translateX(-50%); min-width: 34%; padding: 0 12%; height: 34%; box-sizing: border-box; border-radius: 99px; display: grid; place-items: center; background: #f1d9a4; color: #110c22; font: 700 calc(var(--s) * 0.2) / 1 Georgia, 'Times New Roman', serif; white-space: nowrap; pointer-events: none; }
    #touch .b.s.away { display: none; }
    /* (a button that wears a medallion: the medallion is the button, drawn as the bar draws it (index.html)) */
    #touch .b.m { background: none; border: 0; box-shadow: none; }
    #touch .b.m .spell { position: absolute; left: 0; top: 0; width: 100%; height: 100%; opacity: 0.94; transform: none; pointer-events: none; }
    #touch .b.m .spell.on { opacity: 1; transform: none; }
    #touch .b.m .spell i:empty { display: none; }
    #touch .b.m.held { background: none; transform: scale(0.9); filter: brightness(1.35); }
    #touch .b.cast::after { content: ''; position: absolute; inset: -5%; border-radius: 50%; border: 1.5px solid rgba(241, 217, 164, 0.55); pointer-events: none; }
    #touch .b.alt .spell i { background: #f1d9a4; color: #110c22; box-shadow: none; font-weight: 700; }
    #touch .b.s.sel::after { content: ''; position: absolute; inset: -7%; border-radius: 50%; border: 2px solid var(--c, #ffe2a0); box-shadow: 0 0 1.4vh var(--c, #ffe2a0); pointer-events: none; }
    #touch .b .cd { position: absolute; inset: 0; border-radius: 50%; display: none; place-items: center; font: 700 calc(var(--s) * 0.36) / 1 Georgia, 'Times New Roman', serif; color: #fff; text-shadow: 0 1px 3px #000; pointer-events: none; }
    #touch .b.cool .cd { display: grid; }
    #touch .b.cool .spell { filter: saturate(0.5) brightness(0.7); }
    #touch .b.pause { right: calc(2.4vh + env(safe-area-inset-right, 0px)); top: calc(2.4vh + env(safe-area-inset-top, 0px)); width: var(--p); height: var(--p); background: rgba(17, 12, 34, 0.3); border-color: rgba(241, 217, 164, 0.34); box-shadow: none; }
    #touch .b.pause > svg { width: 50%; height: 50%; stroke-width: 2.4; }
    #touch .b.more { right: calc(2.4vh + var(--p) + 1.6vh + env(safe-area-inset-right, 0px)); top: calc(2.4vh + env(safe-area-inset-top, 0px)); width: var(--p); height: var(--p); background: rgba(17, 12, 34, 0.3); border-color: rgba(241, 217, 164, 0.34); box-shadow: none; }
    #touch .b.more.open { background: rgba(241, 217, 164, 0.3); border-color: #ffe2a0; }
    #touch .b.dive, #touch .b.adj { display: none; }
    #touch.air .b.dive, #touch.blue .b.adj { display: grid; }
    #touch .b.adj > svg { width: 46%; height: 46%; stroke-width: 2.6; }
    #touch .tools { position: absolute; right: calc(2.4vh + env(safe-area-inset-right, 0px)); top: calc(2.4vh + var(--p) + 1.4vh + env(safe-area-inset-top, 0px)); display: none; flex-direction: column; gap: 1.2vh; pointer-events: none; }
    #touch .tools.open { display: flex; }
    #touch.choosing .tools { display: none; }
    #touch .tools .tool { pointer-events: auto; touch-action: none; box-sizing: border-box; min-height: 44px; min-width: 44px; display: flex; align-items: center; gap: 1.4vh; padding: 0 2.4vh 0 1.4vh; border-radius: 99px; background: rgba(17, 12, 34, 0.92); border: 1.5px solid rgba(241, 217, 164, 0.55);
      font: max(2.8vh, 13px)/1.2 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; color: #f6ead0; text-shadow: 0 1px 3px rgba(6, 4, 16, 0.8); white-space: nowrap; }
    #touch .tools .tool svg { position: static; inset: auto; flex: none; width: 26px; height: 26px; fill: none; stroke: #f6ead0; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
    #touch .tools .tool svg .t { stroke-width: 1.5; opacity: 0.7; }
    #touch .tools .tool span { pointer-events: none; }
    #touch .tools .tool.held { background: rgba(241, 217, 164, 0.3); border-color: #ffe2a0; }
    #touch .tools .tool.off { display: none; }
    #touch .b.cast .cd { inset: 6%; font-size: calc(var(--s) * 0.3); }
    /* (a choice asked of them: the fan gives way to it) */
    #touch .pick { display: none; }
    #touch.choosing .b:not(.pause) { display: none; }
    #touch.choosing .pick { display: flex; }
    #touch .pick { position: absolute; right: calc(5vh + env(safe-area-inset-right, 0px)); bottom: calc(4vh + env(safe-area-inset-bottom, 0px)); flex-direction: column; align-items: stretch; gap: 1.4vh; width: min(46vw, 92vh); pointer-events: none; }
    #touch .pick .o { pointer-events: auto; touch-action: none; box-sizing: border-box; min-height: max(11.5vh, 44px); display: flex; align-items: center; gap: 2.2vh; padding: 0 3.0vh; border-radius: 2.0vh; background: rgba(17, 12, 34, 0.74); border: 1.5px solid rgba(241, 217, 164, 0.6);
      font: 3.2vh/1.2 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; color: #f6ead0; text-shadow: 0 1px 3px rgba(6, 4, 16, 0.8); transition: transform 0.08s ease, background 0.12s ease; }
    #touch .pick .o b { flex: none; width: 5.8vh; height: 5.8vh; border-radius: 50%; display: grid; place-items: center; background: #f1d9a4; color: #110c22; font: 700 3.1vh/1 Georgia, 'Times New Roman', serif; text-shadow: none; pointer-events: none; }
    #touch .pick .o span { pointer-events: none; }
    #touch .pick .o.held { transform: scale(0.97); background: rgba(241, 217, 164, 0.3); border-color: #ffe2a0; }
    #touch .pick .o.no, #touch .pick .o.sz { min-height: max(9.5vh, 44px); width: max(9.5vh, 44px); padding: 0; justify-content: center; border-radius: 50%; background: rgba(17, 12, 34, 0.6); }
    #touch .pick .o span small { display: block; margin-top: 0.3vh; font-size: max(2.1vh, 11px); letter-spacing: 0.05em; font-style: italic; color: #f1d9a4; opacity: 0.85; }
    #touch .pick .row { display: flex; justify-content: flex-end; gap: 2.2vh; pointer-events: none; }
    #touch .pick .o.sz svg, #touch .pick .o.no svg { position: static; inset: auto; width: 46%; height: 46%; fill: none; stroke: #f6ead0; stroke-width: 2.4; stroke-linecap: round; filter: none; pointer-events: none; }
    body.touch #hint, body.touch #reset-tip, body.touch #grab, body.touch #book-tip, body.touch #cut-tip { display: none !important; }
    /* (the bar's own row is not shown: its spells are the buttons, and the one in hand is on the cast; its name would stand under them) */
    body.touch #spells .row, body.touch #spells .name { visibility: hidden; }
    /* (what the game costs, when it is asked for: at the left, clear of the buttons) */
    body.touch #perf { right: auto !important; left: calc(1.2vh + env(safe-area-inset-left, 0px)) !important; top: 30vh !important; font-size: 10px !important; padding: 5px 7px !important; pointer-events: none; }
    /* (what is written of the spell in hand: at the top left, clear of the thumbs) */
    body.touch #spells .side { left: calc(50% - 50vw + 3vh + env(safe-area-inset-left, 0px)); bottom: auto; top: calc(100% - 100vh + 6.4vh); top: calc(100% - 100dvh + 6.4dvh + env(safe-area-inset-top, 0px)); width: min(58vh, 32vw); max-height: 44vh; max-height: 44dvh; overflow: hidden; }
    body.touch #spells .side .how > div:nth-child(n+4) { display: none; }
    body.touch.choosing #spells .side { display: none; }
    body.touch.choosing > div[style*="top: 62%"][style*="letter-spacing"] { left: 26% !important; top: 24% !important; pointer-events: none; }
    body.touch #book .tip { font-size: max(2.4vh, 11px); line-height: 1.5; letter-spacing: 0.14em; right: calc(4vh + env(safe-area-inset-right, 0px)); bottom: calc(2.4vh + env(safe-area-inset-bottom, 0px)); }
    /* (what the dummy has taken: under the top's middle, clear of the fan) */
    body.touch #life .stats { left: 50%; right: auto; top: 12vh; bottom: auto; transform: translateX(-50%); text-align: center; }
    /* (a menu's page may still be scrolled by a finger: the game itself is not, under its own buttons) */
    body.touch #view, body.touch #view canvas { touch-action: none; }
    /* (the keys' page says nothing a thumb can use) */
    body.touch :is(#lobby, #launch) button[data-do="controls"] { display: none; }
    body.touch { overscroll-behavior: none; touch-action: manipulation; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
    /* (the book of spells under a finger: the whole screen is where its light is put; a cross shuts it, arrows turn its leaves) */
    #touchbook { position: fixed; inset: 0; z-index: 5; display: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    body.touch.booked #touchbook { display: block; }
    body.menued #touchbook, body.shot #touchbook { display: none !important; }
    #touchbook .k { position: absolute; display: grid; place-items: center; width: 17vh; height: 17vh; border-radius: 50%; box-sizing: border-box; background: rgba(17, 12, 34, 0.72); border: 1.5px solid rgba(241, 217, 164, 0.6); touch-action: none; }
    #touchbook .k svg { width: 52%; height: 52%; fill: none; stroke: #f6ead0; stroke-width: 2.3; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
    #touchbook .k:active { background: rgba(241, 217, 164, 0.3); }
    #touchbook .x { right: calc(8vh + env(safe-area-inset-right, 0px)); top: 7vh; }
    #touchbook .pv { left: calc(8vh + env(safe-area-inset-left, 0px)); top: 50%; margin-top: -8.5vh; }
    #touchbook .nx { right: calc(8vh + env(safe-area-inset-right, 0px)); top: 50%; margin-top: -8.5vh; }
    body.touch.booked #life .stats { display: none !important; }
    #turn { position: fixed; inset: 0; z-index: 9; display: none; place-items: center; text-align: center; box-sizing: border-box; padding: 0 6vw; background: #150f29; color: #f1d9a4; font: 2.2vh/1.5 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.22em; text-transform: uppercase; }
    #turn svg { display: block; width: 16vw; height: 16vw; margin: 0 auto 3vh; fill: none; stroke: #f1d9a4; stroke-width: 1.2; stroke-linecap: round; stroke-linejoin: round; opacity: 0.85; }
    @media (orientation: portrait) { body.touch #turn { display: grid; } }`;
  document.head.appendChild(css);

  const root = document.createElement('div'); root.id = 'touch';
  const mk = (cls, html = '', k = null, into = root) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; if (k) e.dataset.k = k; into.appendChild(e); return e; };
  mk('zone l', '', 'stick'); mk('zone r', '', 'look');
  const base = mk('base', '<div class="knob"></div>'), knob = base.firstChild;
  const B = { alt: mk('b m alt', '', 'alt'), jump: mk('b jump', GLYPH.jump, 'jump'), dash: mk('b dash', GLYPH.dash, 'dash'), lock: mk('b lock', GLYPH.lock, 'lock'), book: mk('b book', `${GLYPH.book}<span class="pg"></span>`, 'book'), cast: mk('b m cast', '', 'cast'), pause: mk('b pause', GLYPH.pause, 'pause') };
  B.more = mk('b more', GLYPH.more, 'more'); B.dive = mk('b dive', GLYPH.dive, 'dive'); B.far = mk('b adj far', GLYPH.plus, 'far'); B.near = mk('b adj near', GLYPH.minus, 'near');
  const castCd = document.createElement('div'); castCd.className = 'cd'; B.cast.appendChild(castCd);
  const tools = mk('tools');
  const tool = (k, glyph, say) => { const e = mk('tool', `${glyph}<span></span>`, k, tools); e.lastChild.textContent = say; return e; };
  const T = { reset: tool('reset', GLYPH.reset, 'Reset'), view: tool('view', GLYPH.view, 'Change the view'), mute: tool('mute', GLYPH.sound, 'Sound off'), full: tool('full', GLYPH.unfull, 'Exit fullscreen') };
  let castSaid = '', muteOn = null, fsOn = null;
  const isFull = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const canFull = () => Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled || document.documentElement?.requestFullscreen || document.documentElement?.webkitRequestFullscreen);
  const pgEl = B.book.querySelector('.pg');
  const pickBox = mk('pick');
  const turn = document.createElement('div'); turn.id = 'turn';
  turn.innerHTML = '<div><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7.5" y="3" width="9" height="18" rx="1.8" opacity="0.4"/><rect x="3" y="7.5" width="18" height="9" rx="1.8"/><path d="M19.5 3.2 a4.2 4.2 0 0 1 2.3 3 M21.9 6.3 l-1.9 -0.5 M21.9 6.3 l0.5 -1.9"/></svg><span>Turn your phone sideways</span></div>';
  const pad = document.createElement('div'); pad.id = 'touchbook';
  pad.innerHTML = `<div class="k x" data-k="shut">${GLYPH.no}</div><div class="k pv" data-k="leafback">${GLYPH.back}</div><div class="k nx" data-k="leafon">${GLYPH.on}</div>`;
  const mount = () => { document.body.appendChild(root); document.body.appendChild(pad); document.body.appendChild(turn); };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);

  const st = { on: false, last: -1e9, mx: 0, my: 0, far: 0, lx: 0, ly: 0 };
  const held = new Set(), hits = new Set(), ptrs = new Map();
  // (the spells carried, each a button: which spell, its button, what it last showed of its wait)
  const S = [];
  // (`casting`: a thumb holds a cast; `sticky`, `stuck`: the spell whose hold is kept, and for how long yet; `choices`,
  // `choosing`, `closing`, `pickPtr`: what is asked of them, whether it stands, whether it is only waiting for the thumb
  // that chose to lift, and that thumb)
  // (`leaf`: which three of them are shown; `jumpFor`, `flyIn`: how long the jump has been held, and how long until
  // the gust is asked for again; `bk`: the book of spells under a finger: where the finger is, whether it was just
  // lifted, a leaf asked for)
  let leaf = 0, jumpFor = 0, flyIn = 0;
  const bk = { aim: null, lift: false, turn: 0, ptr: null, x0: 0, y0: 0 };
  let stick = null, fitted = false, R = 60, home = [0, 0], inHand = -1, casting = false, sticky = -1, stuck = 0, choices = '', choosing = false, closing = false, pickPtr = null;
  const safe = { r: 0, b: 0, l: 0 };
  const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
  const put = (e, [x, y, s], u) => { const w = s * u; e.style.width = e.style.height = `${w.toFixed(1)}px`; e.style.right = `${(x * u - w / 2 + safe.r).toFixed(1)}px`; e.style.bottom = `${(y * u - w / 2 + safe.b).toFixed(1)}px`; e.style.setProperty('--s', `${w.toFixed(1)}px`); };
  const rest = () => { base.style.transform = `translate(${home[0].toFixed(1)}px, ${home[1].toFixed(1)}px)`; knob.style.transform = ''; base.classList.remove('held', 'fast'); st.mx = st.my = st.far = 0; };
  // (laid out in points of the screen, and again whenever the screen or what is carried changes)
  const place = () => {
    const w = innerWidth, h = Math.min(innerHeight, w), u = clampTo(h / 390, 0.82, w > TABLET ? TABLET_U : 1.7);
    R = clampTo(h * 0.16, 48, 92);
    // (what a notch or a rounded corner takes: env() read through a probe, once a layout)
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding:0 env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    document.body.appendChild(probe); const cs = getComputedStyle(probe); safe.r = parseFloat(cs.paddingRight) || 0; safe.b = parseFloat(cs.paddingBottom) || 0; safe.l = parseFloat(cs.paddingLeft) || 0; probe.remove();
    for (const k of ['cast', 'dash', 'jump', 'alt', 'lock', 'book', 'dive', 'far', 'near']) put(B[k], FAN[k], u);
    S.forEach((s, n) => put(s.el, FAN.spells[n % SHOWN], u));
    turnTo(leaf);
    root.style.setProperty('--r', `${R.toFixed(1)}px`); root.style.setProperty('--p', `${clampTo(h * 0.12, 44, 62).toFixed(1)}px`);
    home = [safe.l + h * 0.11 + R * 1.2, innerHeight - safe.b - h * 0.1 - R * 1.2];
    if (stick === null) rest();
  };
  const tilt = (p, x, y) => {
    let dx = (x - p.x0) / R, dy = (y - p.y0) / R; const far = Math.hypot(dx, dy);
    // (dragged far past its rim, the stick comes after the thumb, so that turning back answers at once)
    if (far > 1.7) { const over = (far - 1.7) * R / far; p.x0 += dx * over; p.y0 += dy * over; dx = (x - p.x0) / R; dy = (y - p.y0) / R; base.style.transform = `translate(${p.x0.toFixed(1)}px, ${p.y0.toFixed(1)}px)`; }
    const len = Math.hypot(dx, dy), k = len > 1 ? 1 / len : 1, live = len < DEAD ? 0 : Math.min(1, (len - DEAD) / (1 - DEAD)) / (len || 1);
    st.mx = dx * live; st.my = dy * live; st.far = len;
    knob.style.transform = `translate(${(dx * k * R * 0.62).toFixed(1)}px, ${(dy * k * R * 0.62).toFixed(1)}px)`;
    base.classList.toggle('fast', len > SPRINT);
  };
  // (the three shown: `n`, which three; past the last, the first again)
  const leaves = () => Math.max(1, Math.ceil(S.length / SHOWN));
  const turnTo = (n) => {
    leaf = ((n % leaves()) + leaves()) % leaves();
    S.forEach((s, k) => s.el.classList.toggle('away', Math.floor(k / SHOWN) !== leaf));
    const say = `${leaf + 1}/${leaves()}`; if (pgEl.textContent !== say) pgEl.textContent = say;
    B.book.style.display = leaves() > 1 ? '' : 'none';
  };
  const buzz = (ms = 8) => { try { navigator.vibrate?.(ms); } catch { /* not here */ } };
  // (a button made to wear a spell's medallion, with `key` written on its bead)
  const wear = (e, i, key = '') => { e.querySelector('.spell')?.remove(); const m = i >= 0 ? api.medal?.(i, key) : null; if (m) { m.classList.add('on'); e.insertBefore(m, e.firstChild); e.style.setProperty('--c', m.style.getPropertyValue('--c')); } };
  // (whether a thumb holds a cast: the cast itself, a spell's own button, or the choice it made)
  const recast = () => { casting = false; for (const p of ptrs.values()) if (p.k === 'cast' || p.k === 'spell' || p.k === 'picked') casting = true; };
  const shut = () => { pickBox.textContent = ''; root.classList.remove('choosing'); document.body.classList.remove('choosing'); closing = false; };
  const drawer = (v) => { tools.classList.toggle('open', v); B.more.classList.toggle('open', v); };

  const api = {
    /** Told of every finger set down, wherever (main.js: it is what is in hand now); of the pause's button; of a spell's button touched (which spell); of a choice made (its key). */
    onTouch: null, onPause: null, onSelect: null, onChoice: null, onTool: null,
    state({ air = false, blue = false, reset = false, quiet = false } = {}) {
      root.classList.toggle('air', Boolean(air)); root.classList.toggle('blue', Boolean(blue));
      T.reset.classList.toggle('off', !reset);
      const q = Boolean(quiet);
      if (q !== muteOn) { muteOn = q; T.mute.lastChild.textContent = q ? 'Sound on' : 'Sound off'; }
      const on = isFull();
      T.full.classList.toggle('off', !canFull() && !on);
      if (on !== fsOn) {
        fsOn = on;
        T.full.lastChild.textContent = on ? 'Exit fullscreen' : 'Fullscreen';
        T.full.firstElementChild.outerHTML = on ? GLYPH.unfull : GLYPH.full;
      }
    },
    /** A spell's medallion, made by whoever knows them (main.js): `(spell, key written on its bead) => element`. */
    medal: null,
    /** Whether a finger has been on the screen and it is what is in hand. */
    get on() { return st.on; },
    /** Whether a finger was on the screen a moment ago: what a browser then makes of it as a mouse is not a mouse. */
    recent() { return performance.now() - st.last < 900; },
    /** It is what is in hand, or it is not (a key or a pad was). */
    use(v) {
      v = Boolean(v); if (v === st.on) return; st.on = v; document.body.classList.toggle('touch', v);
      // (the page is the screen's own size and stays so, to the edges of a screen with a notch: said once a finger has been on it)
      if (v && !fitted) { fitted = true; document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'); }
      if (v) place(); else api.clear();
    },
    /** Shown over the game, or not yet (before it is begun). */
    show(v) { root.classList.toggle('live', Boolean(v)); if (v) place(); },
    /** The eye is held on a foe, or not: its button says so. */
    lit(v) { B.lock.classList.toggle('lit', Boolean(v)); },
    /** The spells carried (`bar`, and the two that may come after them, -1 for none): each is given its button, three shown at a time. Asked every frame; nothing is made unless they have changed. */
    bar(bar, more1 = -1, more2 = -1) {
      const n = bar.length + (more1 >= 0 ? 1 : 0) + (more2 >= 0 ? 1 : 0);
      let same = n === S.length;
      for (let k = 0, at = 0; same && k < bar.length + 2; k++) { const i = k < bar.length ? bar[k] : k === bar.length ? more1 : more2; if (i < 0) continue; if (S[at]?.i !== i) same = false; at++; }
      if (same) return;
      for (const s of S) s.el.remove();
      S.length = 0;
      for (const i of [...bar, more1, more2]) { if (i < 0) continue; const el = mk('b m s', '<div class="cd"></div>', 'spell'); el.dataset.i = i; wear(el, i); S.push({ i, el, cd: el.querySelector('.cd'), said: '' }); }
      // (the buttons that are always there stay over them)
      for (const k of ['alt', 'jump', 'dash', 'lock', 'book', 'cast', 'dive', 'far', 'near', 'more', 'pause']) root.appendChild(B[k]);
      root.appendChild(tools); root.appendChild(pickBox);
      const was = inHand; inHand = -2; api.pick(was);
      // (the three with the spell in hand among them are the ones shown)
      { const at = S.findIndex((s) => s.i === was); leaf = at < 0 ? 0 : Math.floor(at / SHOWN); }
      if (st.on) place();
    },
    /** The spell in hand: the cast wears it, the second casting wears it with a 2, and its own button is ringed; taken some other way than by its button (from the book), the three it is among are the ones shown. */
    pick(i) {
      if (i === inHand) return; inHand = i;
      { const at = S.findIndex((s) => s.i === i); if (at >= 0 && Math.floor(at / SHOWN) !== leaf) turnTo(Math.floor(at / SHOWN)); }
      wear(B.cast, i); wear(B.alt, i, '2');
      for (const s of S) s.el.classList.toggle('sel', s.i === i);
    },
    /** What each spell has yet to wait: `[left, of]` for every spell of the game, by its number. */
    cools(list) {
      for (const s of S) {
        const c = list[s.i], left = c ? c[0] : 0;
        if (left > 0.05) { const say = String(Math.ceil(left)); if (say !== s.said) { s.said = say; s.cd.textContent = say; s.el.classList.add('cool'); } s.cd.style.background = `conic-gradient(#000b ${((left / c[1]) * 360).toFixed(0)}deg, #0000 0)`; }
        else if (s.said) { s.said = ''; s.cd.textContent = ''; s.cd.style.background = ''; s.el.classList.remove('cool'); }
      }
      const c = inHand >= 0 ? list[inHand] : null, left = c ? c[0] : 0;
      if (left > 0.05) { const say = String(Math.ceil(left)); if (say !== castSaid) { castSaid = say; castCd.textContent = say; B.cast.classList.add('cool'); } castCd.style.background = `conic-gradient(#000b ${((left / c[1]) * 360).toFixed(0)}deg, #0000 0)`; }
      else if (castSaid) { castSaid = ''; castCd.textContent = ''; castCd.style.background = ''; B.cast.classList.remove('cool'); }
    },
    /** A spell whose hold is kept for them once touched, until its choices have come (the Domain): which spell, or -1. */
    set sticky(i) { sticky = i; }, get sticky() { return sticky; },
    /**
     * A choice asked of them while a spell is held: `list`, each `{ key, name }`, or null when none is asked. Asked every
     * frame; the fan gives way to the choices, and the hold is kept for them whatever their thumb does, until they have
     * chosen (`onChoice`) or gone back.
     */
    choose(list) {
      const sig = list ? list.map((o) => o.key).join() : '';
      if (sig === choices) return;
      choices = sig; stuck = 0;
      if (!list) { choosing = false; if (pickPtr !== null) closing = true; else shut(); return; }
      api.clearHeld(); shut(); drawer(false); choosing = true;
      list.forEach((o, n) => { const e = mk('o', `<b>${n + 1}</b><span></span>`, 'pick', pickBox); e.dataset.key = o.key; e.lastChild.textContent = o.name; if (o.hint) { const h = document.createElement('small'); h.textContent = o.hint; e.lastChild.appendChild(h); } });
      const row = mk('row', '', null, pickBox);
      mk('o sz', GLYPH.minus, 'smaller', row); mk('o sz', GLYPH.plus, 'bigger', row); mk('o no', GLYPH.no, 'unpick', row);
      root.classList.add('choosing'); document.body.classList.add('choosing');
    },
    /** The book of spells under a finger (main.js asks each frame it is up): where the finger is in the window, or null; whether it was lifted since last asked; a leaf asked for, back (-1) or on (1), or 0. */
    bookAim() { return bk.aim; },
    bookLift() { const v = bk.lift; bk.lift = false; if (v && bk.ptr === null) bk.aim = null; return v; },
    bookTurn() { const v = bk.turn; bk.turn = 0; return v; },
    /** Whatever a thumb held is let go; the stick is left as it stands. */
    clearHeld() { for (const [id, p] of ptrs) if (p.k !== 'stick') ptrs.delete(id); held.clear(); hits.clear(); casting = false; pickPtr = null; for (const e of root.querySelectorAll('.held')) if (e !== base) e.classList.remove('held'); },
    /** Everything let go. */
    clear() { held.clear(); hits.clear(); ptrs.clear(); stick = null; pickPtr = null; st.lx = st.ly = 0; casting = false; choosing = false; stuck = 0; choices = ''; shut(); drawer(false); rest(); for (const e of root.querySelectorAll('.held')) e.classList.remove('held'); },
    /** The whole screen, and on its side, where the browser will. Only ever from a finger set down. */
    full() {
      try {
        const el = document.documentElement, go = el.requestFullscreen ?? el.webkitRequestFullscreen;
        if (go && !isFull()) Promise.resolve(go.call(el, { navigationUI: 'hide' })).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
      } catch {}
    },
    unfull() {
      try {
        const stop = document.exitFullscreen ?? document.webkitExitFullscreen;
        if (stop && isFull()) Promise.resolve(stop.call(document)).catch(() => {});
        screen.orientation?.unlock?.();
      } catch {}
    },
    /**
     * Into the frame's state (input.js), after the keys and the mouse: `speed`, Settings' speed of looking; `invert`,
     * 1 up and down, 2 left and right; `dt`, the frame. The cast is always said (held or not) while this is what is in hand.
     */
    read(s, speed = 1, invert = 0, dt = 0) {
      if (!st.on) return;
      if (Math.abs(st.mx) + Math.abs(st.my) > 0.001) { s.move = { x: st.mx, y: -st.my }; s.walk = false; s.device = 'touch'; if (st.far > SPRINT) s.sprint = true; }
      s.look.x += st.lx * LOOK * speed * (invert & 2 ? -1 : 1); s.look.y += st.ly * LOOK * speed * (invert & 1 ? -1 : 1); st.lx = st.ly = 0;
      if (stuck > 0) stuck = Math.max(0, stuck - dt);
      s.cast = casting || choosing || stuck > 0;
      if (held.has('alt')) s.strafe = true;
      if (hits.has('jump')) s.jump = true;
      if (held.has('jump')) s.jumpHeld = true;
      if (hits.has('dash')) s.dash = true;
      if (hits.has('lock')) s.lock = true;
      if (hits.has('dive')) s.dive = true;
      if (held.has('dive')) s.diveHeld = true;
      if (hits.has('view')) s.view = true;
      if (hits.has('reset')) s.reset = true;
      if (held.has('far')) s.padZoom -= 4 * dt;
      if (held.has('near')) s.padZoom += 4 * dt;
      if (hits.has('bigger')) s.padZoomStep = -1; else if (hits.has('smaller')) s.padZoomStep = 1;
      // (the book of spells opened, or shut: as Tab struck)
      if (hits.has('grimoire')) s.bookHit = true;
      // (the jump held on: the gust upward, again and again)
      if (held.has('jump')) { jumpFor += dt; if (jumpFor > FLY_AFTER && (flyIn -= dt) <= 0) { flyIn = FLY_EVERY; s.dash = true; } } else { jumpFor = 0; flyIn = 0; }
      if (hits.size || held.size || casting || stick !== null) s.any = true;
      hits.clear();
    },
  };

  const down = (e) => {
    if (e.pointerType !== 'touch') return;
    const el = e.target.closest?.('[data-k]'); if (!el || !root.contains(el)) return;
    e.preventDefault();
    const k = el.dataset.k;
    if (k === 'pause') { buzz(); api.clear(); api.onPause?.(); return; }
    if (k === 'more') { buzz(); drawer(!tools.classList.contains('open')); return; }
    if (k === 'mute') { buzz(); api.onTool?.('mute'); drawer(false); return; }
    if (k === 'full') { buzz(); if (isFull()) api.unfull(); else api.full(); drawer(false); return; }
    if (k === 'reset' || k === 'view') { buzz(); hits.add(k); drawer(false); return; }
    // (the way out of a choice: the hold is let go, and the spell comes to nothing as it does when let go unchosen)
    if (k === 'unpick') { buzz(); choosing = false; stuck = 0; casting = false; root.classList.remove('choosing'); return; }
    if (k === 'stick') { if (stick !== null) return; stick = e.pointerId; }
    try { el.setPointerCapture(e.pointerId); } catch { /* gone already */ }
    const p = { k, el, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, look: k === 'look' };
    ptrs.set(e.pointerId, p);
    if (k === 'stick') { base.style.transform = `translate(${p.x0.toFixed(1)}px, ${p.y0.toFixed(1)}px)`; base.classList.add('held'); tilt(p, p.x, p.y); return; }
    if (k === 'look') return;
    buzz(); el.classList.add('held');
    // (the book: let go, the next three; held, the book of spells)
    if (k === 'book') { p.k = 'page'; p.t = setTimeout(() => { p.t = 0; buzz(18); api.clearHeld(); hits.add('grimoire'); }, BOOK_HOLD * 1000); return; }
    // (a choice: made at once, and the spell held on under this thumb for as long as it stays)
    if (k === 'pick') { p.k = 'picked'; pickPtr = e.pointerId; casting = true; api.onChoice?.(el.dataset.key); return; }
    // (a spell's own button: it is taken in hand, and cast by the same touch)
    if (k === 'spell') { const i = Number(el.dataset.i); api.onSelect?.(i); api.pick(i); casting = true; if (i === sticky) stuck = STICK; return; }
    if (k === 'cast') { casting = true; if (inHand === sticky) stuck = STICK; return; }
    held.add(k); hits.add(k);
  };
  const move = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    e.preventDefault();
    if (p.k === 'stick') { tilt(p, e.clientX, e.clientY); return; }
    // (a button's thumb is the look once it has gone a little way: from there on, every point of it)
    if (!p.look && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > SLOP) { p.look = true; p.x = e.clientX; p.y = e.clientY; }
    if (p.look) { st.lx += e.clientX - p.x; st.ly += e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; }
  };
  const up = (e) => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    ptrs.delete(e.pointerId);
    if (p.k === 'stick') { stick = null; rest(); return; }
    if (p.k === 'look') return;
    p.el.classList.remove('held');
    if (p.k === 'picked') { pickPtr = null; recast(); if (closing) shut(); return; }
    if (p.k === 'page') { if (p.t) { clearTimeout(p.t); p.t = 0; turnTo(leaf + 1); } return; }
    if (p.k === 'cast' || p.k === 'spell') recast(); else held.delete(p.k);
  };
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(ev, up);
  // (a finger on the game is the game's: no page scrolled, pinched or held for a menu, and no mouse made of it)
  for (const ev of ['touchstart', 'touchmove', 'touchend']) root.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  // (the book of spells: a finger anywhere on it is where its light is; lifted, what the light is on is meant)
  pad.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault();
    const k = e.target.closest?.('[data-k]')?.dataset.k;
    if (k === 'shut') { buzz(); hits.add('grimoire'); return; }
    if (k === 'leafback' || k === 'leafon') { buzz(); bk.turn = k === 'leafon' ? 1 : -1; return; }
    if (bk.ptr !== null) return;
    bk.ptr = e.pointerId; bk.aim = { x: e.clientX, y: e.clientY }; bk.lift = false; bk.x0 = e.clientX; bk.y0 = e.clientY;
    try { pad.setPointerCapture(e.pointerId); } catch { /* gone already */ }
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === bk.ptr) { e.preventDefault(); bk.aim.x = e.clientX; bk.aim.y = e.clientY; } });
  for (const ev of ['pointerup', 'pointercancel']) pad.addEventListener(ev, (e) => {
    if (e.pointerId !== bk.ptr) return;
    bk.ptr = null;
    // (drawn across the book: its leaf is turned, the way a page is, and nothing is taken)
    const dx = e.clientX - bk.x0, dy = e.clientY - bk.y0;
    if (ev === 'pointerup' && Math.abs(dx) > LEAF_DRAG && Math.abs(dx) > Math.abs(dy) * LEAF_FLAT) { bk.turn = dx < 0 ? 1 : -1; bk.aim = null; bk.lift = false; buzz(); return; }
    bk.lift = ev === 'pointerup'; if (!bk.lift) bk.aim = null;
  });
  for (const ev of ['touchstart', 'touchmove', 'touchend']) pad.addEventListener(ev, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  // (when a finger was last on the screen is known before anyone else hears of it, its lifting too, for the mouse a
  // browser makes of a tap comes after it; what is made of a finger set down, only if no one above kept it to
  // themselves, as the choice of tongue does)
  for (const ev of ['pointerdown', 'pointerup', 'pointercancel']) addEventListener(ev, (e) => { if (e.pointerType === 'touch') st.last = performance.now(); }, true);
  for (const ev of ['touchstart', 'touchend', 'touchcancel']) addEventListener(ev, () => { st.last = performance.now(); }, { capture: true, passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') api.onTouch?.(e); });
  addEventListener('resize', () => { if (st.on) place(); });
  addEventListener('orientationchange', () => { if (st.on) setTimeout(place, 250); });
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { if (st.on) setTimeout(place, 60); });
  return api;
}
