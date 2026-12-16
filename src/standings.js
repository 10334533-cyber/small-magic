// Your profile, opened by your picture at the top right of the title: you, as Patch keeps you. A page of the title's
// menu that draws itself (menu.js `own`), laid like the boss fights' page: in the middle of the view over the darkened
// meadow. The boards are on their own pages: the bosses' on the boss fights page (boss-board.js), the duels' on the
// duels' page (duel-select.js).
//
// Its tabs along the top (the board tabs below them are kept, unshown, for the day a board comes back here):
//   You       your picture, name, the crowns you hold and the badges you have won; beside them, under Duels, your
//             rating first, your record, and your throws with each spell (how many landed, and what they took); and
//             under Bosses, your best time against each boss at each level, and where it stands;
//   Spells    which spells you take into a duel, on which key (loadout-pick.js): kept on this device, signed in or not;
//   Badges    every badge (src/badges.js): those won lit, with the day, the rest dimmed, with how far along you are;
//   (Ranked   the board of ratings; Wins, of wins, of all time or this week; <boss>, the board of the quickest wins over him, at a level, of today, this week or all time: none shown)
// A board is its first ten, and you under them when you are not among them. Each wizard on it has the numeral of the
// rank their rating has reached, and how many daily crowns they won this week; whoever is first on today's or this
// week's board holds its crown while it lasts. Left and right move along the row that
// is lit (the tabs, or a board's choices); up and down light another row; Esc goes back. Everything can be clicked.
// Each board is read from Patch when it is first shown, and again once a match has been kept (`stale`).
import { BACK_BUTTON, BACK_CSS } from './back-button.js';
import { MEDAL_CSS, medal, emblem, nth, rankOf, crownsOf, placesOf, crownCounts, standingOf, progressOf, wonOf, showWon, prime, shareOf, withoutDuels } from './badges.js';

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const n = (v) => Math.round(v ?? 0).toLocaleString('en');
/** A time as the boss's clock shows it, to a tenth: seconds alone under a minute (8.5s), else minutes too (1:02.3). */
export const timeOf = (t) => (t < 60 ? `${t.toFixed(1)}s` : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`);

/** The duel's spells as the Stats page shows them: their key in the stats, their name, medallion and colour. */
const SPELLS = [
  { k: 'vermilion', name: 'Vermilion', art: 'vermilion', c: '#ff3b2f' },
  { k: 'cleave', name: 'Cleave', art: '9', c: '#fff1c9' },
  { k: 'constellation', name: 'Constellation', art: 'constellation', c: '#c9a8ff' },
  { k: 'spear', name: "Zeus's Spear", art: 'smite', c: '#3a9cff' },
  { k: 'gaze', name: 'Gaze', art: 'gaze', c: '#ff3d3d' },
];
const WHEN = { all: 'All time', week: 'This week', day: 'Today' };
/** A crown held now, as it is said after its place: 1st today, 2nd this week, 3rd of all time. */
const HELD = { day: ' today', week: ' this week', all: ' of all time', duel: ' in duels this week', ranked: ' on Ranked' };

/**
 * Once a match is kept: where your rating puts you on the Ranked board, and how many places it moved you (`by`, up
 * when more than 0), counted from the wizards around you whose ratings lie between where yours was and where it is.
 */
export async function rankMoved(was, now) {
  const b = await window.patch?.leaderboard?.('rating', { around: 'me', limit: 25 }).catch(() => null), me = b?.me;
  if (!me?.rank) return null;
  const lo = Math.min(was, now), hi = Math.max(was, now);
  const passed = (b.entries ?? []).filter((e) => e.player?.id !== me.player?.id && e.value > lo && e.value < hi).length;
  return { rank: me.rank, by: now >= was ? passed : -passed };
}

const CSS = `
  #standings { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: flex-start; padding-top: 11vh; box-sizing: border-box; opacity: 0; pointer-events: none; transition: opacity .5s ease; --u: min(1vh, .62vw); --gold: #f1d9a4; --pale: #f6e3b4; --deep: rgba(10,7,22,.86); }
  #standings::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 46%, rgba(10,7,22,.55), rgba(10,7,22,.9) 78%); }
  #standings.on { opacity: 1; pointer-events: auto; }
  #standings > * { position: relative; }
  #standings .head { margin-bottom: calc(var(--u) * 2.4); font-size: calc(var(--u) * 2); letter-spacing: .42em; text-indent: .42em; text-transform: uppercase; color: var(--gold); opacity: .8; text-shadow: 0 .2vh 1.2vh rgba(10,7,22,.9); }
  #standings .rowc { display: flex; gap: calc(var(--u) * 4.2); justify-content: center; padding: calc(var(--u) * .6) calc(var(--u) * 1.6); border-radius: 99px; transition: background .25s; }
  #standings .rowc.lit { background: rgba(241,217,164,.06); }
  #lobby #standings button.t { all: unset; cursor: pointer; padding: calc(var(--u) * .5) calc(var(--u) * .3); font-size: calc(var(--u) * 2.2); letter-spacing: .28em; text-indent: .28em; text-transform: uppercase; color: var(--gold); opacity: .42; border-bottom: .2vh solid transparent; text-shadow: 0 .2vh 1.2vh rgba(10,7,22,.9); transition: opacity .2s, border-color .2s; white-space: nowrap; }
  #lobby #standings button.t::before { display: none; }
  #lobby #standings button.t:hover { opacity: .75; }
  #lobby #standings button.t.at { opacity: 1; border-bottom-color: var(--gold); }
  #standings .opts { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * .4); margin-top: calc(var(--u) * 1.2); min-height: calc(var(--u) * 7.4); }
  #lobby #standings .opts button.t { font-size: calc(var(--u) * 1.6); letter-spacing: .3em; }
  #standings .view { width: min(92vw, calc(var(--u) * 108)); height: calc(var(--u) * 56); margin-top: calc(var(--u) * 1); }
  #standings .quiet { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: calc(var(--u) * 2.4); font-size: calc(var(--u) * 2.2); font-style: italic; color: var(--pale); opacity: .8; }
  #lobby #standings button.go { all: unset; cursor: pointer; font-style: normal; padding: calc(var(--u) * .9) calc(var(--u) * 3.4); border: 1px solid rgba(241,217,164,.55); border-radius: 99px; font-size: calc(var(--u) * 1.8); letter-spacing: .3em; text-indent: .3em; text-transform: uppercase; color: var(--pale); }
  #lobby #standings button.go::before { display: none; }
  #lobby #standings button.go:hover, #lobby #standings button.go.at { background: rgba(241,217,164,.14); border-color: var(--gold); }
  @keyframes st-in { from { opacity: 0; translate: 0 calc(var(--u) * 1.2); } to { opacity: 1; translate: 0; } }
  #standings .in { animation: st-in .42s cubic-bezier(.2,.7,.2,1) both; animation-delay: calc(var(--i, 0) * 45ms); }

  /* You: you beside it all, as the boss stands beside his board (your picture, name, rating, badges, bests); your
     record and your spells to the right, in bare numbers */
  #standings .you { height: 100%; display: grid; grid-template-columns: calc(var(--u) * 34) 1fr; gap: calc(var(--u) * 7); align-items: start; text-align: left; }
  #standings .who-am { display: flex; flex-direction: column; align-items: center; text-align: center; }
  #standings .who-am .pic { width: calc(var(--u) * 16); height: calc(var(--u) * 16); border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: calc(var(--u) * 7); color: #fff3d6; background: hsl(var(--h) 38% 30%); box-shadow: 0 0 0 calc(var(--u) * .35) var(--gold), 0 0 calc(var(--u) * 4) rgba(243,213,140,.35), 0 calc(var(--u) * 1) calc(var(--u) * 3) rgba(6,4,16,.8); }
  #standings .who-am .pic img { width: 100%; height: 100%; object-fit: cover; }
  #standings .who-am h2 { margin: calc(var(--u) * 2.2) 0 0; font-weight: 400; font-size: calc(var(--u) * 4); letter-spacing: .02em; color: #fff3d6; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* (the crowns you hold now: one for each place, wearing every crown held at it, and its words when it is the only one) */
  #standings .who-am .holds { margin-top: calc(var(--u) * 1.6); display: flex; flex-wrap: wrap; justify-content: center; gap: calc(var(--u) * .7); }
  #standings .hold .ems { display: flex; gap: calc(var(--u) * .25); }
  #standings .hold { --c: #f4dca6; --g: rgba(255,200,110,.35); display: flex; align-items: center; gap: calc(var(--u) * .9); padding: calc(var(--u) * .5) calc(var(--u) * 1.8) calc(var(--u) * .5) calc(var(--u) * 1.1); border-radius: 99px; border: 1px solid color-mix(in srgb, var(--c) 55%, transparent); background: linear-gradient(90deg, color-mix(in srgb, var(--c) 18%, transparent), color-mix(in srgb, var(--c) 5%, transparent)); box-shadow: 0 0 calc(var(--u) * 2.2) var(--g); font-size: calc(var(--u) * 1.8); letter-spacing: .06em; color: #fff3d6; white-space: nowrap; animation: st-in .42s cubic-bezier(.2,.7,.2,1) both, st-hold 3.2s ease-in-out 1s infinite; }
  #standings .hold.p2 { --c: #e4e9ef; --g: rgba(220,232,245,.28); }
  #standings .hold.p3 { --c: #e2a874; --g: rgba(226,150,90,.3); }
  #standings .hold svg { width: calc(var(--u) * 2.6); height: calc(var(--u) * 2.6); overflow: visible; filter: drop-shadow(0 0 .6vh var(--g)); }
  #standings .hold b { font-weight: 700; color: var(--c); }
  #standings .hold i { font-style: normal; margin-left: calc(var(--u) * .5); font-size: calc(var(--u) * 1.4); letter-spacing: .22em; text-transform: uppercase; color: var(--gold); opacity: .7; }
  @keyframes st-hold { 50% { box-shadow: 0 0 calc(var(--u) * 3.4) var(--g); } }
  #standings .who-am .won { margin-top: calc(var(--u) * 2.2); display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * .8); }
  #standings .who-am .won .row { display: flex; gap: calc(var(--u) * .6); }
  #standings .who-am .won .smm { width: calc(var(--u) * 5); --num: calc(var(--u) * 1.5); }
  /* (your best times: a row a level, a column a boss, each time with where it stands) */
  /* (the right side: your duels, then the bosses, each under its own heading; it scrolls when it runs past the page) */
  #standings .you .side { height: 100%; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(241,217,164,.3) transparent; padding-right: calc(var(--u) * 1.6); }
  #standings .you .side.more { mask-image: linear-gradient(to bottom, #000 calc(100% - var(--u) * 7), transparent); }
  #standings .part + .part { margin-top: calc(var(--u) * 4.6); }
  #standings .part > h4 { display: flex; align-items: center; gap: calc(var(--u) * 1.6); margin: 0 0 calc(var(--u) * 2.4); font-weight: 400; font-size: calc(var(--u) * 1.9); letter-spacing: .36em; text-transform: uppercase; color: var(--gold); }
  #standings .part > h4::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, rgba(241,217,164,.4), transparent); }
  /* (each boss: his best time at each level, and where it stands; side by side) */
  #standings .bests-row { display: grid; grid-template-columns: repeat(var(--n, 1), minmax(0, 1fr)); gap: 0 calc(var(--u) * 6); }
  #standings .best { display: flex; align-items: baseline; justify-content: space-between; gap: calc(var(--u) * 1.6); padding: calc(var(--u) * 1.05) 0; border-bottom: 1px solid rgba(241,217,164,.12); color: var(--pale); }
  #standings .best span { letter-spacing: .14em; text-transform: uppercase; font-size: calc(var(--u) * 1.6); color: var(--gold); }
  #standings .best b { font-weight: 400; font-size: calc(var(--u) * 2.5); font-variant-numeric: tabular-nums; color: #fff3d6; }
  #standings .best b i { font-style: normal; margin-left: calc(var(--u) * 1.2); font-size: calc(var(--u) * 1.5); letter-spacing: .06em; color: var(--gold); opacity: .8; }
  #standings .best.none b { font-size: calc(var(--u) * 1.7); font-style: italic; color: #f6ead0; opacity: .5; }
  #standings .record { display: flex; justify-content: space-between; gap: calc(var(--u) * 2); margin-bottom: calc(var(--u) * 4.4); }
  #standings .record .num b { font-size: calc(var(--u) * 4.4); }
  #standings .record .num small { letter-spacing: .24em; white-space: nowrap; }
  #standings .num.rate { padding-right: calc(var(--u) * 2.6); border-right: 1px solid rgba(241,217,164,.2); }
  #standings .num.rate b { color: var(--gold); }
  #standings .num.rate b i { font-style: normal; margin-left: calc(var(--u) * .6); font-size: calc(var(--u) * 1.7); letter-spacing: .04em; opacity: .75; }
  #standings .num b { display: block; font-weight: 400; line-height: 1; font-size: calc(var(--u) * 5); font-variant-numeric: tabular-nums; color: #fff3d6; }
  #standings .num small, #standings h3 { display: block; font-size: calc(var(--u) * 1.4); letter-spacing: .32em; text-transform: uppercase; color: var(--gold); opacity: .7; font-weight: 400; margin: calc(var(--u) * 1) 0 0; }
  #standings h3 { margin: 0 0 calc(var(--u) * 1); }
  #standings .soft { font-size: calc(var(--u) * 2); font-style: italic; color: #f6ead0; opacity: .55; }
  #standings .spell { display: grid; grid-template-columns: calc(var(--u) * 4.6) calc(var(--u) * 13) 1fr calc(var(--u) * 9); align-items: center; gap: calc(var(--u) * 1.6); padding: calc(var(--u) * .7) 0; font-size: calc(var(--u) * 1.9); color: var(--pale); }
  #standings .spell img { width: 100%; aspect-ratio: 1; object-fit: contain; filter: drop-shadow(0 .2vh .6vh rgba(6,4,16,.8)); }
  #standings .spell .acc { position: relative; height: calc(var(--u) * 1.1); border-radius: 99px; background: rgba(241,217,164,.1); overflow: hidden; }
  #standings .spell .acc i { position: absolute; inset: 0 auto 0 0; border-radius: 99px; background: linear-gradient(90deg, color-mix(in srgb, var(--c) 55%, #000), var(--c)); box-shadow: 0 0 calc(var(--u) * 1.2) color-mix(in srgb, var(--c) 60%, transparent); transition: width .9s cubic-bezier(.2,.7,.2,1); }
  #standings .spell .of { display: flex; justify-content: space-between; margin-top: calc(var(--u) * .5); font-size: calc(var(--u) * 1.45); letter-spacing: .08em; color: var(--gold); opacity: .75; font-variant-numeric: tabular-nums; }
  #standings .spell .dmg { text-align: right; font-variant-numeric: tabular-nums; }
  #standings .spell .dmg small { display: block; font-size: calc(var(--u) * 1.3); letter-spacing: .24em; text-transform: uppercase; color: var(--gold); opacity: .6; }

  /* Badges: won lit, with the day; the rest dimmed, with the menu's slider for how far along */
  ${MEDAL_CSS.replaceAll('.smm', '#standings .smm')}
  #standings .hero .won .row { display: flex; gap: calc(var(--u) * .8); }
  #standings .hero .won .smm { width: calc(var(--u) * 6.4); --num: calc(var(--u) * 1.8); }
  #standings .badges { height: 100%; display: flex; flex-direction: column; justify-content: safe center; gap: calc(var(--u) * 3.4); }
  #standings .sec h3 { display: flex; align-items: baseline; gap: calc(var(--u) * 1.6); margin-bottom: calc(var(--u) * 1.6); }
  #standings .sec h3 i { font-size: calc(var(--u) * 1.5); font-style: italic; letter-spacing: .05em; text-transform: none; color: #f6ead0; opacity: .6; }
  #standings .sec .three { display: grid; grid-template-columns: repeat(var(--n, 3), 1fr); gap: calc(var(--u) * 1.6); }
  #standings .badges .brow { display: flex; gap: calc(var(--u) * 5); }
  #standings .badges .brow > .sec { flex: var(--n, 3) 1 0; min-width: 0; }
  #standings .badges.wide .brow { gap: calc(var(--u) * 3); }
  #standings .badges.wide .sec .three { gap: calc(var(--u) * .8); }
  #standings .badges { overflow-y: auto; scrollbar-width: none; }
  /* (three sections to a row want the room the page has) */
  #standings .view:has(.badges.wide) { width: min(96vw, calc(var(--u) * 150)); height: calc(var(--u) * 64); }
  #standings .badges.wide { gap: calc(var(--u) * 2.4); }
  #standings .b { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * .7); text-align: center; }
  #standings .b .smm { width: calc(var(--u) * 8.6); --num: calc(var(--u) * 2.4); }
  #standings .b h4 { margin: calc(var(--u) * .3) 0 0; font-size: calc(var(--u) * 1.9); font-weight: 400; letter-spacing: .04em; color: var(--pale); }
  #standings .b p { margin: 0; font-size: calc(var(--u) * 1.4); font-style: italic; line-height: 1.3; color: #f6ead0; opacity: .72; }
  #standings .b .on { margin-top: calc(var(--u) * .3); font-size: calc(var(--u) * 1.2); letter-spacing: .3em; text-transform: uppercase; color: #ffe2a0; text-shadow: 0 0 1.2vh rgba(255,200,110,.5); }
  #standings .b .prog { width: 78%; margin-top: calc(var(--u) * .6); display: flex; flex-direction: column; gap: calc(var(--u) * .7); }
  #standings .b .prog span { font-size: calc(var(--u) * 1.25); letter-spacing: .08em; color: var(--gold); opacity: .75; font-variant-numeric: tabular-nums; }
  #standings .b .now { margin-top: calc(var(--u) * .2); padding: calc(var(--u) * .25) calc(var(--u) * 1); border-radius: 99px; font-size: calc(var(--u) * 1.1); letter-spacing: .26em; text-transform: uppercase; color: #1a1206; background: #f4dca6; box-shadow: 0 0 calc(var(--u) * 1.6) rgba(255,200,110,.55); }
  #standings .b .now.p2 { background: #e4e9ef; box-shadow: 0 0 calc(var(--u) * 1.6) rgba(220,232,245,.45); }
  #standings .b .now.p3 { background: #e2a874; box-shadow: 0 0 calc(var(--u) * 1.6) rgba(226,150,90,.5); }
  #standings .b.held .smm { animation: st-held 3.2s ease-in-out infinite; }
  @keyframes st-held { 50% { filter: drop-shadow(0 0 calc(var(--u) * 1.6) rgba(255,210,130,.55)); } }
  #standings .b.locked h4 { color: #f6ead0; opacity: .55; }
  #standings .bar { position: relative; height: calc(var(--u) * .35); border-radius: 2px; background: rgba(246,234,208,.3); box-shadow: 0 2px 10px rgba(10,7,22,.8); }
  #standings .bar i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 2px; background: #ffe2a0; box-shadow: 0 0 10px rgba(255,200,110,.55); transition: width .9s cubic-bezier(.2,.7,.2,1); }
  #standings .bar i::after { content: ''; position: absolute; right: calc(var(--u) * -.55); top: 50%; width: calc(var(--u) * 1.1); height: calc(var(--u) * 1.1); margin-top: calc(var(--u) * -.55); transform: rotate(45deg); background: #ffe2a0; box-shadow: 0 0 14px 3px rgba(255,200,110,.75); }

  /* A board: its first ten, the first three in gold, silver and bronze rings, and you lit */
  #standings ol { list-style: none; margin: 0 auto; padding: 0; width: min(100%, calc(var(--u) * 74)); }
  #standings li { display: grid; grid-template-columns: calc(var(--u) * 5) calc(var(--u) * 4) 1fr auto; align-items: center; gap: calc(var(--u) * 1.6); height: calc(var(--u) * 4.7); padding: 0 calc(var(--u) * 1.8); border-radius: calc(var(--u) * .8); font-size: calc(var(--u) * 2.1); color: var(--pale); }
  #standings li:nth-child(odd):not(.me) { background: rgba(241,217,164,.035); }
  #standings li .pos { display: grid; place-items: center; width: calc(var(--u) * 3.6); height: calc(var(--u) * 3.6); border-radius: 50%; font-size: calc(var(--u) * 1.8); color: var(--gold); font-variant-numeric: tabular-nums; }
  #standings li.r1 .pos, #standings li.r2 .pos, #standings li.r3 .pos { color: #1a1206; font-weight: 700; box-shadow: 0 0 0 calc(var(--u) * .25) rgba(10,7,22,.9), 0 .3vh 1vh rgba(0,0,0,.5); }
  #standings li.r1 .pos { background: radial-gradient(circle at 35% 30%, #fff6cf, #f3d58c 40%, #b8862f); box-shadow: 0 0 0 calc(var(--u) * .25) rgba(10,7,22,.9), 0 0 calc(var(--u) * 2) rgba(243,213,140,.55); }
  #standings li.r2 .pos { background: radial-gradient(circle at 35% 30%, #ffffff, #cfd6de 45%, #7d8794); }
  #standings li.r3 .pos { background: radial-gradient(circle at 35% 30%, #ffe0c2, #d69a64 45%, #7c4a22); }
  #standings li .face { width: calc(var(--u) * 3.6); height: calc(var(--u) * 3.6); border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: calc(var(--u) * 1.7); color: #fff; background: hsl(var(--h) 42% 36%); box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); }
  #standings li .face img { width: 100%; height: 100%; object-fit: cover; }
  #standings li .who { letter-spacing: .03em; }
  #standings li .val { font-size: calc(var(--u) * 2.4); font-variant-numeric: tabular-nums; color: #fff3d6; }
  #standings li.me { background: linear-gradient(90deg, rgba(241,217,164,.2), rgba(241,217,164,.07)); box-shadow: inset 0 0 0 1px rgba(241,217,164,.5); }
  #standings li.me .who::after { content: 'You'; margin-left: calc(var(--u) * 1.2); padding: calc(var(--u) * .2) calc(var(--u) * .8); border-radius: 99px; font-size: calc(var(--u) * 1.2); letter-spacing: .2em; text-transform: uppercase; color: #1a1206; background: var(--gold); vertical-align: middle; }
  #standings li .who { display: flex; align-items: center; gap: calc(var(--u) * 1.1); min-width: 0; overflow: visible; }
  #standings li .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  #standings li .held { flex: none; width: calc(var(--u) * 2.6); height: calc(var(--u) * 2.6); overflow: visible; filter: drop-shadow(0 0 .6vh rgba(255,200,110,.6)); }
  #standings li .tier { flex: none; font-size: calc(var(--u) * 1.9); font-weight: 700; letter-spacing: .08em; color: var(--gold); opacity: .9; }
  #standings li .crowns { flex: none; display: flex; align-items: center; gap: calc(var(--u) * .3); font-size: calc(var(--u) * 1.5); color: var(--gold); opacity: .7; font-variant-numeric: tabular-nums; }
  #standings li .crowns svg { width: calc(var(--u) * 1.8); height: calc(var(--u) * 1.8); overflow: visible; }
  #standings li.me .who::after { margin-left: 0; }
  /* A board nobody is on yet: its first three places, open, and the way onto it */
  #standings .empty { display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 3); margin-top: calc(var(--u) * 4); }
  #standings li.open .face { background: none; box-shadow: inset 0 0 0 1px rgba(241,217,164,.35); border: 1px dashed rgba(241,217,164,.35); }
  #standings li.open .nm { font-style: italic; color: #f6ead0; opacity: .5; }
  #standings li.open .val { color: var(--gold); opacity: .4; }
  #standings li.gap { height: calc(var(--u) * 2.6); background: none !important; justify-content: center; display: flex; color: var(--gold); opacity: .5; letter-spacing: .4em; }
`;

/**
 * `root`: the title's menu. `boss`: the boss's name; `levels`: [[id, name]], and `level` the one shown first.
 * `back()`: the page is left. `hear(what)`: 'move', 'choose', 'back'.
 */
export function createStandings({ root, boss, levels, level, back, go = () => {}, hear = () => {}, duels = true, others = [], spells = null }) {
  // (every boss with boards: what follows `boss-` in his boards' keys, and his name. `others`: the ones after the first, [{ id, name }])
  const fights = [['', boss], ...others.map((o) => [`${o.id}-`, o.name])];
  // (`duels` false: a release that keeps no duels, so only the boss's times and badges: no Ranked or Wins, no record)
  if (!duels) withoutDuels();
  const el = document.createElement('div'); el.id = 'standings';
  el.innerHTML = `<style>${CSS}${BACK_CSS}</style>${BACK_BUTTON}<div class="head">Profile</div><div class="rowc tabs"></div><div class="opts"></div><div class="view"></div>`;
  root.appendChild(el);
  const $ = (s) => el.querySelector(s);
  // (the boards are on their own pages, the bosses' on the boss fights page and the duels' on the duels' page; here, you)
  const TABS = [['you', 'You'], ...(duels && spells ? [['spells', 'Duel loadout']] : []), ['badges', 'Badges']];
  const state = { tab: 'you', when: { wins: 'all', boss: 'day' }, level: levels.some(([l]) => l === level) ? level : levels[0][0], lit: 0, shown: false };
  const data = { player: undefined, mine: null, boards: {}, reading: null, crowns: null, tiers: null, wait: 0.4 };
  const lvls = levels.map(([l]) => l), levelName = (l) => levels.find(([id]) => id === l)?.[1] ?? l;
  // (a crown held: on which boss, once there is more than one, and at what level)
  const heldWhere = (h) => (!h.level ? '' : `${fights.length > 1 ? `${fights.find(([f]) => `boss-${f}` === `${h.fight}-`)?.[1] ?? ''} ` : ''}${levelName(h.level)}`);

  const keyOf = (tab = state.tab) => tab === 'rating' ? 'rating' : tab === 'wins' ? (state.when.wins === 'week' ? 'wins-week' : 'wins') : `boss-${state.level}${state.when.boss === 'all' ? '' : `-${state.when.boss}`}`;
  const valueOf = (key, v) => (key.startsWith('boss-') ? timeOf(v) : n(v));
  /** The rows of choices on the page now: the tabs, then the board's own. */
  const rows = () => state.tab === 'wins' ? ['tabs', 'when'] : state.tab === 'boss' ? ['tabs', 'level', 'when'] : ['tabs'];
  const choicesOf = (row) => row === 'tabs' ? TABS : row === 'level' ? levels : (state.tab === 'wins' ? ['all', 'week'] : ['day', 'week', 'all']).map((w) => [w, WHEN[w]]);
  const chosen = (row) => row === 'tabs' ? state.tab : row === 'level' ? state.level : state.when[state.tab];

  // Reading: who you are and your numbers (once, and again when stale), and each board once.
  const patch = () => window.patch;
  async function readMe() {
    const p = patch();
    if (!p?.leaderboard) { data.player = null; return; }
    data.player = await p.getPlayer().catch(() => null);
    if (!data.player) { data.mine = null; return; }
    const ranks = (k) => p.leaderboard(k, { around: 'me', limit: 1 }).then((b) => (b.me ? { ...b.me, total: b.total ?? null } : null), () => null);
    const [values, rank, crowns, places, ...bests] = await Promise.all([p.stats().catch(() => ({})), duels ? ranks('rating') : null, crownsOf(lvls).catch(() => null), placesOf(lvls).catch(() => null), ...fights.flatMap(([f]) => levels.map(([l]) => ranks(`boss-${f}${l}`)))]);
    data.crowns = crowns;
    const standing = standingOf({ boss, player: data.player, values: values ?? {}, crowns, places });
    data.mine = { values: values ?? {}, rank: rank?.rank ?? null, bests: Object.fromEntries(fights.flatMap(([f], k) => levels.map(([l], i) => [`${f}${l}`, bests[k * levels.length + i]]))), standing };
    // (a badge won since they were last counted lights over whatever is on screen)
    showWon(standing.fresh, { wait: data.wait }); data.wait = 0.4;
  }
  function readBoard(key) {
    const p = patch();
    if (key in data.boards || !p?.leaderboard) return;
    data.boards[key] = null;
    // (the numerals of everyone's rank, from the first hundred ratings, once for every board)
    data.tiers ??= key === 'rating' ? null : p.leaderboard('rating', { limit: 100 }).then((b) => new Map((b?.entries ?? []).map((e) => [e.player?.id, rankOf(e.value)])), () => new Map());
    Promise.all([p.leaderboard(key, { limit: 10 }), Promise.all([data.reading, data.tiers]).then(([, tiers]) => { if (tiers) data.tiersNow = tiers; return data.player ? p.leaderboard(key, { around: 'me', limit: 1 }).catch(() => null) : null; })])
      .then(([top, me]) => { data.boards[key] = { entries: top?.entries ?? [], me: me?.me ?? null }; }, () => { data.boards[key] = { entries: [], me: null }; })
      .finally(() => { if (state.shown && keyOf() === key) drawView(); });
  }
  function read() {
    data.reading ??= readMe().catch(() => { data.player = null; }).finally(() => { if (state.shown) drawView(); });
    if (state.tab !== 'you' && state.tab !== 'badges' && state.tab !== 'spells') readBoard(keyOf());
  }

  // Drawing.
  function drawRows() {
    const r = rows();
    state.lit = clamp(state.lit, 0, r.length - 1);
    const strip = (row, i) => `<div class="rowc${state.lit === i ? ' lit' : ''}" data-row="${row}">${choicesOf(row).map(([id, name]) => `<button class="t${chosen(row) === id ? ' at' : ''}" data-id="${id}">${esc(name)}</button>`).join('')}</div>`;
    $('.tabs').outerHTML = strip('tabs', 0).replace('class="rowc', 'class="rowc tabs');
    $('.opts').innerHTML = r.slice(1).map((row, i) => strip(row, i + 1)).join('');
  }
  const face = (p) => {
    const name = p?.name ?? p?.handle ?? '?', h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    return `<span class="face" style="--h:${h}">${p?.picture ? `<img src="${esc(p.picture)}" alt="">` : esc(name.trim()[0]?.toUpperCase() ?? '?')}</span>`;
  };
  /** The crown that whoever is first on a board holds while it lasts: today's or this week's quickest, this week's most wins. */
  // (the first three: a gold, silver or bronze crown, as the badges have them; the Ranked board's and the all-time boards' too)
  const heldOf = (key) => (/^boss-.*-day$/.test(key) ? ['dayCrown', 'today'] : /^boss-.*-week$/.test(key) ? ['weekCrown', 'this week'] : /^boss-/.test(key) ? ['allCrown', 'of all time'] : key === 'wins-week' ? ['duelCrown', 'in duels this week'] : key === 'rating' ? ['rankCrown', 'on Ranked'] : null);
  const entry = (e, key, i, me, counts) => {
    const id = e.player?.id, held = e.rank <= 3 ? heldOf(key) : null, tier = key === 'rating' ? rankOf(e.value) : data.tiersNow?.get(id), crowns = counts?.get(id) ?? 0;
    return `<li class="in${e.rank <= 3 ? ` r${e.rank}` : ''}${me ? ' me' : ''}" style="--i:${i}"><span class="pos">${e.rank}</span>${face(e.player)}<span class="who">${held ? emblem(held[0], { cls: 'held', width: 1.6, place: e.rank, label: `${nth(e.rank)} ${held[1]}` }) : ''}<span class="nm">${esc(e.player?.name ?? e.player?.handle ?? 'A wizard')}</span>${tier ? `<span class="tier" title="Rank">${tier}</span>` : ''}${crowns ? `<span class="crowns" title="Daily crowns this week">${emblem('dayCrown', { width: 2 })}×${crowns}</span>` : ''}</span><span class="val">${valueOf(key, e.value)}</span></li>`;
  };
  function drawBoard(view) {
    const key = keyOf(), b = data.boards[key];
    if (!b) { view.innerHTML = '<div class="quiet">Reading</div>'; return; }
    // (nobody on it yet: its first three places stand open, and the way onto it, a quick match or the fight)
    if (!b.entries.length) {
      const fight = key.startsWith('boss-');
      view.innerHTML = `<div class="empty"><ol>${[1, 2, 3].map((r, i) => `<li class="in open r${r}" style="--i:${i}"><span class="pos">${r}</span><span class="face"></span><span class="who"><span class="nm">${r === 1 ? 'Be the first' : 'Open'}</span></span><span class="val">${fight ? '-:--.-' : '-'}</span></li>`).join('')}</ol><button class="go at in" style="--i:3" data-act="${fight ? 'fight' : 'quick'}">${fight ? `Fight ${esc(boss)}` : 'Quick match'}</button></div>`;
      return;
    }
    const myId = b.me?.player?.id ?? null, inTop = b.entries.some((e) => e.player?.id === myId);
    const counts = crownCounts(data.crowns);
    view.innerHTML = `<ol>${b.entries.map((e, i) => entry(e, key, i, e.player?.id === myId, counts)).join('')}${b.me && !inTop ? `<li class="gap in" style="--i:10">&middot; &middot; &middot;</li>${entry(b.me, key, 11, true, counts)}` : ''}</ol>`;
  }
  function drawYou(view) {
    if (data.player === undefined) { view.innerHTML = '<div class="quiet">Reading</div>'; return; }
    if (!data.player) { view.innerHTML = '<div class="quiet">Sign in and your ' + (duels ? 'duels' : 'times') + ' are kept<button class="go at" data-act="signin">Sign in</button></div>'; return; }
    const v = data.mine?.values ?? {}, me = data.player, name = me.name ?? me.handle ?? 'You';
    const earned = data.mine?.standing?.earned ?? [], held = data.mine?.standing?.held ?? [], rank = data.mine?.rank;
    const hue = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    const pic = me.picture ? `<img src="${esc(me.picture)}" alt="">` : esc(name.trim()[0]?.toUpperCase() ?? '?');
    // (your rating, the points a duel won or lost moves, first among your numbers, with where it puts you on Ranked)
    // (and Classic's beside it once there is one, each duel ranked apart: src/mode.js)
    const classic = v['classic-rating'];
    const rating = (v.rating != null ? `<div class="num rate in" style="--i:0"><b><span data-count="${v.rating}">${n(v.rating)}</span>${rank ? `<i>#${rank}</i>` : ''}</b><small>${classic != null ? 'Arena rating' : 'Rating'}</small></div>` : '')
      + (classic != null ? `<div class="num rate in" style="--i:0"><b><span data-count="${classic}">${n(classic)}</span></b><small>Classic rating</small></div>` : '');
    const bestsOf = (f) => levels.map(([l, lname]) => {
      const b = data.mine?.bests?.[`${f}${l}`], t = v[`boss-${f}${l}`] ?? b?.value;
      return t == null ? `<div class="best none"><span>${esc(lname)}</span><b>Not beaten yet</b></div>`
        : `<div class="best"><span>${esc(lname)}</span><b>${timeOf(t)}${b?.rank ? `<i>#${b.rank}${b.total ? ` of ${n(b.total)}` : ''}</i>` : ''}</b></div>`;
    }).join('');
    const num = (big, small, i) => `<div class="num in" style="--i:${i}"><b>${big}</b><small>${small}</small></div>`;
    const record = v.matches > 0
      ? `<div class="record">${rating}${num(n(v.wins), 'Wins', 1)}${num(n(v.matches), 'Matches', 2)}${num(`${Math.round((100 * (v.wins ?? 0)) / v.matches)}%`, 'Won', 3)}${num(n(v.kills), 'Kills', 4)}${num(n(v.damage), 'Damage', 5)}</div>`
      : '<div class="record"><span class="soft">No duels yet</span></div>';
    const used = SPELLS.filter((s) => (v[`${s.k}-thrown`] ?? 0) > 0);
    const spells = used.map((s) => { const thrown = v[`${s.k}-thrown`], hits = Math.min(thrown, v[`${s.k}-hits`] ?? 0), acc = hits / thrown; return `<div class="spell" style="--c:${s.c}"><img src="ui/${s.art}.webp" alt=""><span>${s.name}</span><div><div class="acc"><i style="width:0" data-w="${(100 * acc).toFixed(1)}%"></i></div><div class="of"><span>${Math.round(100 * acc)}%</span><span>${n(hits)} / ${n(thrown)}</span></div></div><div class="dmg">${n(v[`${s.k}-damage`] ?? 0)}<small>Damage</small></div></div>`; }).join('');
    // (the crowns held, one for each place with its crowns side by side, and its words when it is the only one)
    const places = [1, 2, 3].map((p) => held.filter((h) => h.place === p)).filter((g) => g.length).map((g, i) => { const p = g[0].place, says = g.map((h) => `${nth(p)}${HELD[h.crown]} ${heldWhere(h)}`.trim()); return `<span class="hold p${p} in" style="--i:${i + 1}" title="${esc(says.join(" · "))}"><span class="ems">${g.map((h) => emblem(h.emblem, { place: p, width: 1.7 })).join("")}</span><b>${nth(p)}</b>${g.length === 1 ? `<span class="said">${HELD[g[0].crown]}</span><i>${esc(heldWhere(g[0]))}</i>` : ""}</span>`; }).join("");
    view.innerHTML = `<div class="you">
      <div class="who-am in"><div class="pic" style="--h:${hue}">${pic}</div><h2>${esc(name)}</h2>
        ${places ? `<div class="holds">${places}</div>` : ""}
        ${earned.length ? `<div class="won"><div class="row">${earned.slice(0, 5).map((b) => medal(b)).join('')}</div></div>` : ''}
      </div>
      <div class="side in" style="--i:2">${duels ? `<section class="part"><h4>Duels</h4>${record}<section><h3>Spells</h3>${spells || '<span class="soft">No spells cast in a duel yet</span>'}</section></section>` : ''}<section class="part"><h4>Bosses</h4><div class="bests-row" style="--n:${fights.length}">${fights.map(([f, who]) => `<section class="bests"><h3>${esc(who)}</h3>${bestsOf(f)}</section>`).join('')}</div></section></div>
    </div>`;
    // (the bars run out to their measure, and the rating counts up to itself)
    requestAnimationFrame(() => { for (const i of view.querySelectorAll('.acc i')) i.style.width = i.dataset.w; });
    // (more below than shows: the foot of the side fades, until it is scrolled to its end)
    const side = view.querySelector('.side'), more = () => side.classList.toggle('more', side.scrollTop + side.clientHeight < side.scrollHeight - 2);
    side.addEventListener('scroll', more, { passive: true }); requestAnimationFrame(more);
    view.querySelector('.pic img')?.addEventListener('error', (e) => { e.target.parentNode.textContent = name.trim()[0]?.toUpperCase() ?? '?'; }, { once: true });
    const big = view.querySelector('[data-count]'), to = Number(big?.dataset.count);
    if (big && to > 0) { const from = Math.max(0, to - 60), t0 = performance.now(); const tick = (now) => { const k = Math.min(1, (now - t0) / 900), e = 1 - (1 - k) ** 3; big.textContent = n(from + (to - from) * e); if (k < 1 && big.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  }
  function drawBadges(view) {
    if (data.player === undefined) { view.innerHTML = '<div class="quiet">Reading</div>'; return; }
    if (!data.player || !data.mine?.standing) { view.innerHTML = '<div class="quiet">Sign in and your badges are kept<button class="go at" data-act="signin">Sign in</button></div>'; return; }
    const one = (b) => `<div class="b${b.won ? '' : ' locked'}${b.held ? ' held' : ''}">${medal(b, b.won ? '' : 'dim')}<h4>${esc(b.name)}</h4><p>${esc(b.rule)}</p>${b.won ? `<span class="on">${esc(wonOf(b))}</span>${b.held ? `<span class="now p${b.held.place}">Held now</span>` : ''}` : `<div class="prog"><div class="bar"><i style="width:0" data-w="${(100 * shareOf(b)).toFixed(1)}%"></i></div><span>${esc(progressOf(b))}</span></div>`}</div>`;
    // (two sections to a row, or three once there are more than four: each as wide as it has badges)
    const secs = data.mine.standing.sections, per = secs.length > 4 ? 3 : 2;
    const sec = (s, i) => `<section class="sec in" style="--i:${i};--n:${s.badges.length}"><h3>${esc(s.name)}<i>${esc(s.note)}</i></h3><div class="three">${s.badges.map(one).join('')}</div></section>`;
    view.innerHTML = `<div class="badges${per === 3 ? ' wide' : ''}">${Array.from({ length: Math.ceil(secs.length / per) }, (_, r) => `<div class="brow">${secs.slice(r * per, r * per + per).map((s, k) => sec(s, r * per + k)).join('')}</div>`).join('')}</div>`;
    // (the sliders run out to how far along you are)
    requestAnimationFrame(() => { for (const i of view.querySelectorAll('.bar i')) i.style.width = i.dataset.w; });
  }
  function drawView() { const view = $('.view'); if (state.tab === 'spells') spells.mount(view); else if (state.tab === 'you') drawYou(view); else if (state.tab === 'badges') drawBadges(view); else drawBoard(view); }
  function draw() { drawRows(); drawView(); }

  // Moving about.
  function pick(row, id) {
    if (row === 'tabs') { if (state.tab === id) return; state.tab = id; }
    else if (row === 'level') { if (state.level === id) return; state.level = id; }
    else { if (state.when[state.tab] === id) return; state.when[state.tab] = id; }
    hear('move'); read(); draw();
  }
  function step(by) { const row = rows()[state.lit], list = choicesOf(row).map(([id]) => id), i = list.indexOf(chosen(row)); pick(row, list[(i + by + list.length) % list.length]); }
  function signIn() { hear('choose'); patch()?.getPlayer({ signIn: true }).then(() => { data.reading = null; data.boards = {}; read(); }, () => {}); }
  el.addEventListener('click', (e) => {
    const b = e.target.closest?.('button'); if (!b) return;
    e.stopPropagation();
    if (b.classList.contains('back-btn')) { hear('back'); back(); return; }
    if (b.dataset.act === 'signin') { signIn(); return; }
    if (b.dataset.act === 'quick' || b.dataset.act === 'fight') { hear('choose'); go(b.dataset.act, state.level); return; }
    const row = b.closest('.rowc')?.dataset.row; if (!row) return;
    state.lit = rows().indexOf(row); pick(row, b.dataset.id); drawRows();
  });

  return {
    el,
    get shown() { return state.shown; },
    /** Shows it; `tab` opens it on one. */
    show(tab) { if (TABS.some(([t]) => t === tab)) state.tab = tab; if (state.shown) return; state.shown = true; state.lit = 0; read(); draw(); void el.offsetWidth; el.classList.add('on'); },
    hide() { if (!state.shown) return; state.shown = false; el.classList.remove('on'); },
    /** What Patch keeps has changed (a match was kept, a time was posted): read again when next shown. */
    stale() { data.reading = null; data.boards = {}; data.tiers = null; if (state.shown) { read(); drawView(); } },
    /** As the game loads: badges counted, quietly, on a device that never has (badges.js, `prime`). */
    prime() { prime(boss, lvls).catch(() => {}); },
    /** After a match or a time is kept: reads what you have again, and lights any badge won by it after `wait` seconds. */
    check(wait = 0.4) { data.wait = wait; data.reading = null; data.boards = {}; data.tiers = null; read(); },
    /** A key (or a pad's, as one): true if it was taken. */
    key(e) {
      if (!state.shown) return false;
      const c = e.code;
      if (state.tab === 'spells' && spells?.key(e)) return true;
      if (c === 'ArrowLeft' || c === 'KeyA') step(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') step(1);
      else if (c === 'ArrowUp' || c === 'KeyW') { state.lit = clamp(state.lit - 1, 0, rows().length - 1); hear('move'); drawRows(); }
      else if (c === 'ArrowDown' || c === 'KeyS') { state.lit = clamp(state.lit + 1, 0, rows().length - 1); hear('move'); drawRows(); }
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat && (state.tab === 'you' || state.tab === 'badges') && data.player === null) signIn(); }
      else if (c === 'Escape' || c === 'Backspace') { if (!e.repeat) { hear('back'); back(); } }
      else return false;
      return true;
    },
  };
}
