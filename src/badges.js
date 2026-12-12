// Badges: what the Stats page lights, and the moment one is won. Patch keeps stats, not badges, so the game decides
// them here, from what Patch keeps:
//   ranks, spells and milestones   from your stats (patch.stats): a rating past a line, so many hits with a spell;
//   crowns                         from a place on the podium (first, second or third, a gold, silver or bronze crown):
//                                  on today's, this week's or the all-time board of the quickest wins over a boss as
//                                  you take it (`placesOf`), or on a board that has closed (each of the last seven
//                                  days', last week's, and last week's of wins). A crown keeps the best place it has
//                                  had, and is won again, brighter, when you climb; one you stand on now is "held".
// A boss's boards are `<fight>-<level>` (FIGHTS: Hyperion's are `boss-`, from when he was the only one; Erebus's `boss-night-`,
// as boss-board.js `boardKey` names a later boss's).
// A closed board never changes, so each is read once and its podium kept on this device. What you have won is kept on
// this device too, with the day it was first seen: a badge stays lit (a rating can fall back under a rank's line), and
// is shown being won once. The first time badges are counted on a device they are kept without being shown, and
// that is done as the game loads (`prime`), so whatever is won in play after that is shown, Stats opened or not.
//
// The medallions are the spells' own (public/ui), or the plain one (ui/medal.webp) with a numeral or an emblem drawn
// over it in the HUD's line work.

const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const CROWN = 'M-8.4 4.6L-9.6 -5.4L-4.4 -1L0 -7.8L4.4 -1L9.6 -5.4L8.4 4.6Z M-8.4 7.6H8.4';
/** The bosses with boards, by what their boards' keys begin with. */
export const FIGHTS = ['boss', 'boss-night'];
/** The second boss's name, where a badge says it. */
const NIGHT = 'Erebus';
/** Emblems for the plain medallion: line work and dots in a square of 28 with its middle at 0, 0. */
export const EMBLEMS = {
  dayCrown: { line: CROWN, fill: dot(0, -11, 1.4) },
  weekCrown: { line: CROWN, fill: [-6, -4, -2, 0, 2, 4, 6].map((x) => dot(x, 11, 0.8)).join('') },
  allCrown: { line: CROWN, fill: dot(-7, -10.6, 1) + dot(0, -12, 1.4) + dot(7, -10.6, 1) },
  duelCrown: { line: `${CROWN} M-11 -11L-6.6 -6.6 M11 -11L6.6 -6.6`, fill: dot(-11.4, -11.4, 1.2) + dot(11.4, -11.4, 1.2) },
  // (the Ranked board's: the crown over a rank's numeral bar)
  rankCrown: { line: `${CROWN} M-5 11H5`, fill: dot(0, -11, 1.4) + dot(-9.6, -8.2, 0.9) + dot(9.6, -8.2, 0.9) },
  staves: { line: 'M-8.6 8.6L8.6 -8.6 M8.6 8.6L-8.6 -8.6 M-10.4 6.8L-6.8 10.4 M10.4 6.8L6.8 10.4', fill: dot(9.6, -9.6, 1.7) + dot(-9.6, -9.6, 1.7) },
  // (Erebus's: his moon, waning, and a star beside it)
  moon: { line: 'M3.4 -9.9A10.4 10.4 0 1 0 3.4 9.9A8 8 0 1 1 3.4 -9.9Z', fill: dot(8.6, -1.2, 1.5) },
};
/** The podium's places: [name, the crown's colour], first to third (as the boards' seals are struck). */
export const PLACES = { 1: ['Gold', '#f4dca6'], 2: ['Silver', '#e4e9ef'], 3: ['Bronze', '#e2a874'] };
/** A place as it is said: 1st, 2nd, 3rd. */
export const nth = (p) => `${p}${['th', 'st', 'nd', 'rd'][p] ?? 'th'}`;
/** An emblem as a little drawing of its own (a crown beside a name, under a time), in a place's colour. */
export const emblem = (k, { cls = '', width = 1.3, label = '', place = 1 } = {}) => { const c = PLACES[place]?.[1] ?? PLACES[1][1]; return `<svg class="${cls}" viewBox="-14 -14 28 28" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><path d="${EMBLEMS[k].line}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/><path d="${EMBLEMS[k].fill}" fill="${c}"/></svg>`; };

/** The ranks a rating reaches, as the rounds are written: [from, numeral, name]. */
export const RANKS = [[-Infinity, 'I', 'Apprentice'], [1000, 'II', 'Adept'], [1150, 'III', 'Magus'], [1300, 'IV', 'Archmage']];
export const rankOf = (rating) => (rating == null ? null : RANKS.filter(([at]) => rating >= at).pop()[1]);

const n = (v) => Math.round(v ?? 0).toLocaleString('en');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A day kept as 2026-12-06, as it is written: Dec 6. */
export const dayOf = (iso) => { const [, m, d] = String(iso).split('-').map(Number); return m && d ? `${MONTHS[m - 1]} ${d}` : ''; };
/** Patch's periods are UTC's: a day as 2026-12-06, a week as 2026-W49 (ISO). */
const dayAt = (t) => new Date(t).toISOString().slice(0, 10);
function weekAt(t) {
  const d = new Date(t); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7));
  const y = d.getUTCFullYear(), w = 1 + Math.round((d - Date.UTC(y, 0, 4)) / 864e5 / 7 - 3 + ((new Date(Date.UTC(y, 0, 4)).getUTCDay() + 6) % 7) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
const DAY = 864e5, LOOK = 7;

/**
 * The badges, by section. Each says how it is won: `stat` and `need` (a stat reaching a number), `have(values)` for
 * anything else, or `crown` (a place on the podium of the day's, the week's or the all-time board). `art` is a spell's medallion, else the plain one with
 * `num` or `emblem`.
 */
/** Whether the duels' badges are offered: off where a release keeps no duels (only the boss's times). */
let duels = true;
export const withoutDuels = () => { duels = false; };

/** Erebus's firsts, as Hyperion's are. */
const NIGHTS = { name: NIGHT, note: 'firsts', badges: [
  { key: 'nightchaser', name: 'Nightchaser', rule: `Beat ${NIGHT} on Easy.`, num: 'I', have: (v) => v['boss-night-easy'] != null },
  { key: 'nightfeller', name: 'Nightfeller', rule: `Beat ${NIGHT} on Normal.`, num: 'II', have: (v) => v['boss-night-normal'] != null },
  { key: 'nightbreaker', name: 'Nightbreaker', rule: `Beat ${NIGHT} on Hard.`, emblem: 'moon', have: (v) => v['boss-night-hard'] != null },
] };

export function badgesOf(boss) {
  if (!duels) return [
    { name: 'Crowns', note: 'gold, silver or bronze', badges: [
      { key: 'day-crown', name: 'Daily Crown', rule: 'Top three over a boss, on a day.', emblem: 'dayCrown', crown: 'day' },
      { key: 'week-crown', name: 'Weekly Crown', rule: 'Top three over a boss, in a week.', emblem: 'weekCrown', crown: 'week' },
      { key: 'all-crown', name: 'All-time Crown', rule: 'Top three over a boss, of all time.', emblem: 'allCrown', crown: 'all' },
    ] },
    { name: boss, note: 'firsts', badges: [
      { key: 'sunchaser', name: 'Sunchaser', rule: `Beat ${boss} on Easy.`, num: 'I', have: (v) => v['boss-easy'] != null },
      { key: 'sunfeller', name: 'Sunfeller', rule: `Beat ${boss} on Normal.`, num: 'II', have: (v) => v['boss-normal'] != null },
      { key: 'sunbreaker', name: 'Sunbreaker', rule: `Beat ${boss} on Hard.`, art: '11', have: (v) => v['boss-hard'] != null },
    ] },
    NIGHTS,
  ];
  return [
    // (three to a row: the crowns over a boss, the duels' crowns and wins, the ranks; then spells, and each boss's firsts)
    { name: 'Crowns', note: 'gold, silver or bronze', badges: [
      { key: 'day-crown', name: 'Daily Crown', rule: 'Top three over a boss, on a day.', emblem: 'dayCrown', crown: 'day' },
      { key: 'week-crown', name: 'Weekly Crown', rule: 'Top three over a boss, in a week.', emblem: 'weekCrown', crown: 'week' },
      { key: 'all-crown', name: 'All-time Crown', rule: 'Top three over a boss, of all time.', emblem: 'allCrown', crown: 'all' },
    ] },
    { name: 'Duels', note: 'crowns and wins', badges: [
      { key: 'duel-crown', name: 'Duel Crown', rule: 'Top three in duels won, in a week.', emblem: 'duelCrown', crown: 'duel' },
      { key: 'rank-crown', name: 'Ranked Crown', rule: 'Top three on the Ranked board.', emblem: 'rankCrown', crown: 'ranked' },
      { key: 'duelist', name: 'Duelist', rule: '50 duels won.', emblem: 'staves', stat: 'wins', need: 50 },
    ] },
    { name: 'Ranks', note: 'the highest your rating has reached', badges: [
      { key: 'adept', name: 'Adept', rule: 'A rating of 1,000.', num: 'II', stat: 'rating', from: 900, need: 1000 },
      { key: 'magus', name: 'Magus', rule: 'A rating of 1,150.', num: 'III', stat: 'rating', from: 1000, need: 1150 },
      { key: 'archmage', name: 'Archmage', rule: 'A rating of 1,300.', num: 'IV', stat: 'rating', from: 1150, need: 1300 },
    ] },
    { name: 'Spells', note: 'throws that landed', badges: [
      { key: 'storm-caller', name: 'Storm Caller', rule: "200 Zeus's Spear hits.", art: 'smite', stat: 'spear-hits', need: 200 },
      { key: 'pyromancer', name: 'Pyromancer', rule: '300 Vermilion hits.', art: 'vermilion', stat: 'vermilion-hits', need: 300 },
      { key: 'blademaster', name: 'Blademaster', rule: '300 Cleave hits.', art: '9', stat: 'cleave-hits', need: 300 },
      { key: 'stargazer', name: 'Stargazer', rule: '300 Constellation hits.', art: 'constellation', stat: 'constellation-hits', need: 300 },
    ] },
    { name: boss, note: 'firsts', badges: [
      { key: 'sunchaser', name: 'Sunchaser', rule: `Beat ${boss} on Easy.`, num: 'I', have: (v) => v['boss-easy'] != null },
      { key: 'sunfeller', name: 'Sunfeller', rule: `Beat ${boss} on Normal.`, num: 'II', have: (v) => v['boss-normal'] != null },
      { key: 'sunbreaker', name: 'Sunbreaker', rule: `Beat ${boss} on Hard.`, art: '11', have: (v) => v['boss-hard'] != null },
    ] },
    NIGHTS,
  ];
}

/** A medallion: the spell's, or the plain one with its numeral or emblem. */
export const medal = (b, cls = '') => `<span class="smm${b.place > 1 ? ` p${b.place}` : ''}${cls ? ` ${cls}` : ''}"><img src="ui/${b.art ?? 'medal'}.webp" alt="">${b.emblem ? emblem(b.emblem, { place: b.place }) : ''}${b.num ? `<span class="num">${b.num}</span>` : ''}</span>`;
/** How a medallion sits, wherever it is drawn: its width is the element's, a numeral's size is `--num`. */
export const MEDAL_CSS = `
  .smm { position: relative; display: inline-block; flex: none; aspect-ratio: 1; }
  .smm img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; filter: drop-shadow(0 .3vh .8vh rgba(6,4,16,.8)); }
  .smm svg { position: absolute; left: 22%; top: 23.6%; width: 56%; height: 56%; overflow: visible; filter: drop-shadow(0 0 .5vh rgba(255,200,110,.55)); }
  .smm .num { position: absolute; left: 22%; top: 23.6%; width: 56%; height: 56%; display: flex; align-items: center; justify-content: center; font-size: var(--num, 2vh); font-weight: 700; letter-spacing: .04em; color: #f1d9a4; text-shadow: 0 0 1vh rgba(255,200,110,.45); }
  .smm.dim { opacity: .5; filter: grayscale(.85) brightness(.7); }
  /* (a crown from second place is struck in silver, from third in bronze) */
  .smm.p2 img { filter: grayscale(1) brightness(1.22) contrast(1.06) drop-shadow(0 .3vh .8vh rgba(6,4,16,.8)); }
  .smm.p3 img { filter: sepia(.55) saturate(1.6) hue-rotate(-16deg) brightness(.84) drop-shadow(0 .3vh .8vh rgba(6,4,16,.8)); }
  .smm.p2 svg { filter: drop-shadow(0 0 .5vh rgba(220,232,245,.55)); }
  .smm.p3 svg { filter: drop-shadow(0 0 .5vh rgba(226,150,90,.55)); }
`;

// Kept on this device.
const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? or; } catch { return or; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* nowhere to keep it */ } };
const PODIUMS_AT = 'small-magic.podiums', PLACE_AT = (id) => `small-magic.places.${id}`, WON_AT = (id) => `small-magic.badges.${id}`, UNSEEN_AT = (id) => `small-magic.unseen.${id}`;

/**
 * Who stood on the podium of the boards that have closed, first to third: `{ days: { '2026-12-05': { easy: [id, id, id],
 * ..., 'boss-night-easy': [...], ... } }, week: { easy, ..., duel } }` for the last seven days and last week (Hyperion's
 * by the level alone, as they were kept before there was another boss). Read from Patch once each, as a guest (one copy
 * for everyone), and kept.
 */
export async function crownsOf(levels, now = Date.now()) {
  const p = window.patch;
  const kept = read(PODIUMS_AT, {}), days = Array.from({ length: LOOK }, (_, i) => dayAt(now - (i + 1) * DAY)), week = weekAt(now - LOOK * DAY);
  const podium = (key, period) => p.leaderboard(key, { period, limit: 3 }).then((b) => (b?.entries ?? []).slice(0, 3).map((e) => e.player?.id ?? null));
  const boards = (w) => FIGHTS.flatMap((f) => levels.map((l) => [f === 'boss' ? l : `${f}-${l}`, `${f}-${l}-${w}`]));
  const want = [...days.map((d) => [d, boards('day')]), [week, [...boards('week'), ['duel', 'wins-week']]]];
  // (a period kept before a boss had boards is read again once, for his)
  await Promise.all(want.filter(([period, keys]) => !kept[period] || keys.some(([k]) => !(k in kept[period]))).map(async ([period, keys]) => {
    try { kept[period] = Object.fromEntries(await Promise.all(keys.map(async ([k, key]) => [k, await podium(key, period)]))); } catch { /* read again next time */ }
  }));
  const held = Object.fromEntries([...days, week].filter((k) => kept[k]).map((k) => [k, kept[k]]));
  keep(PODIUMS_AT, held);
  return { days: Object.fromEntries(days.filter((d) => held[d]).map((d) => [d, held[d]])), week: held[week] ?? null };
}
/**
 * Where you stand on the podium right now: `{ day, week, all }`, each your best place on today's, this week's or the
 * all-time board of the quickest wins over any boss, at any level, as `{ place, fight, level }` (or null, off every
 * podium). A crown is yours the moment you take its place, kept as a badge if you lose it after; while you stand there,
 * it is held.
 */
export async function placesOf(levels) {
  const p = window.patch, at = { day: '-day', week: '-week', all: '' };
  const rank = (key) => p.leaderboard(key, { around: 'me', limit: 1 }).then((b) => b?.me?.rank ?? null, () => null);
  const boards = FIGHTS.flatMap((fight) => levels.map((level) => ({ fight, level })));
  const got = await Promise.all(Object.entries(at).map(async ([k, end]) => {
    const ranks = await Promise.all(boards.map(({ fight, level }) => rank(`${fight}-${level}${end}`)));
    const on = ranks.map((place, i) => ({ place, ...boards[i] })).filter((x) => x.place >= 1 && x.place <= 3).sort((x, y) => x.place - y.place);
    return [k, on[0] ?? null];
  }));
  // (and, where there are duels, this week's most wins and the Ranked board, as the boss's are)
  const duel = duels ? await Promise.all([rank('wins-week'), rank('rating')]) : [null, null];
  const on = (place) => (place >= 1 && place <= 3 ? { place } : null);
  return { ...Object.fromEntries(got), duel: on(duel[0]), ranked: on(duel[1]) };
}
/** How many daily crowns each player won in the last seven days, by id. */
export function crownCounts(crowns) {
  const by = new Map();
  for (const day of Object.values(crowns?.days ?? {})) for (const id of new Set(Object.values(day).map((ids) => ids?.[0]))) if (id) by.set(id, (by.get(id) ?? 0) + 1);
  return by;
}

/** Badges won but not yet shown being won (the page was left first), as `standingOf` gives them. */
function unseenOf(boss, id) {
  const won = read(WON_AT(id), {}), keys = read(UNSEEN_AT(id), []);
  const places = read(PLACE_AT(id), {});
  return badgesOf(boss).flatMap((s) => s.badges).filter((b) => keys.includes(b.key) && won[b.key]).map((b) => ({ ...b, won: won[b.key], place: b.crown ? places[b.key] ?? 1 : undefined, owner: id }));
}

/**
 * Counts a signed-in player's badges as the game loads. On a device that has never counted them it keeps what they
 * already have without showing it: then a badge won in play is shown even if Stats was never opened.
 */
export async function prime(boss, levels) {
  const p = window.patch, player = await p?.getPlayer?.().catch(() => null);
  if (!player?.id) return;
  // (and on a device that has, count them again: a crown taken on another device, or while away, is shown here)
  const counted = read(WON_AT(player.id), null) !== null;
  const [values, crowns, places] = await Promise.all([p.stats().catch(() => null), crownsOf(levels).catch(() => null), placesOf(levels).catch(() => null)]);
  if (!values) { if (counted) showWon(unseenOf(boss, player.id), { wait: 1.5 }); return; }
  const standing = standingOf({ boss, player, values, crowns, places });
  if (counted) showWon(standing.fresh, { wait: 1.5 });
}

/**
 * Your badges as they stand: each of `badgesOf` with `won` (the day, or false), `have`/`need` for how far along, and
 * for crowns `count`, `place` (the best had: 1 gold, 2 silver, 3 bronze) and `held` (`{ place, level }` while you stand
 * on that podium now). `held`: those, as a list. `fresh`: those won (or won brighter) since badges were last counted on
 * this device, and any won before that have not been shown yet (they stay unseen until their moment has been shown).
 */
export function standingOf({ boss, player, values = {}, crowns = null, places = null, now = Date.now() }) {
  // (the day a badge was won is the player's own, not UTC's)
  const at = WON_AT(player.id), first = read(at, null) === null, won = read(at, {}), had = read(PLACE_AT(player.id), {}), today = new Date(now).toLocaleDateString('en-CA'), fresh = [];
  const placeIn = (ids) => { const i = Array.isArray(ids) ? ids.indexOf(player.id) : -1; return i >= 0 ? i + 1 : Infinity; };
  const best = (...ps) => Math.min(Infinity, ...ps.filter((x) => x != null));
  const held = { day: places?.day ?? null, week: places?.week ?? null, all: places?.all ?? null, duel: places?.duel ?? null, ranked: places?.ranked ?? null };
  // (each closed day's best place, and last week's, of the levels' podiums)
  const days = Object.values(crowns?.days ?? {}).map((d) => best(...Object.values(d).map(placeIn))).filter((x) => x <= 3);
  const week = best(...Object.entries(crowns?.week ?? {}).filter(([k]) => k !== 'duel').map(([, ids]) => placeIn(ids)));
  const reached = { day: best(...days, held.day?.place), week: best(week, held.week?.place), all: best(held.all?.place), duel: best(placeIn(crowns?.week?.duel), held.duel?.place), ranked: best(held.ranked?.place) };
  // (closed days you were on the podium, and today if you are on it now)
  const counts = { day: days.length + (held.day ? 1 : 0), week: reached.week <= 3 ? 1 : 0, all: reached.all <= 3 ? 1 : 0, duel: reached.duel <= 3 ? 1 : 0, ranked: reached.ranked <= 3 ? 1 : 0 };
  const sections = badgesOf(boss).map((s) => ({
    ...s,
    badges: s.badges.map((b) => {
      const have = b.stat ? values[b.stat] ?? 0 : 0, count = b.crown ? counts[b.crown] : 0, place = b.crown ? reached[b.crown] : Infinity;
      const met = b.crown ? place <= 3 : b.have ? b.have(values) : have >= b.need;
      if (met && !won[b.key]) { won[b.key] = today; if (!first) fresh.push(b.key); }
      // (a crown won brighter, climbing from bronze to silver or gold, is won again; one kept before places were is gold)
      if (met && b.crown) {
        const was = had[b.key] ?? (won[b.key] && won[b.key] !== today ? 1 : null);
        if (was == null || place < was) { if (was != null) { won[b.key] = today; if (!first) fresh.push(b.key); } had[b.key] = place; } else had[b.key] = was;
      }
      return { ...b, won: won[b.key] ?? false, have, count, place: b.crown && won[b.key] ? had[b.key] ?? 1 : undefined, held: b.crown ? held[b.crown] : null };
    }),
  }));
  keep(at, won); keep(PLACE_AT(player.id), had);
  const unseen = [...new Set([...read(UNSEEN_AT(player.id), []), ...fresh])].filter((k) => won[k]);
  keep(UNSEEN_AT(player.id), unseen);
  const all = sections.flatMap((s) => s.badges);
  return {
    sections, total: all.length,
    earned: all.filter((b) => b.won).sort((a, b) => (a.won < b.won ? 1 : -1)),
    held: all.filter((b) => b.held).map((b) => ({ key: b.key, crown: b.crown, emblem: b.emblem, ...b.held })),
    fresh: all.filter((b) => unseen.includes(b.key)).map((b) => ({ ...b, owner: player.id })),
  };
}
/** How far along a badge is, 0 to 1: a rank from the rank before it. */
export const shareOf = (b) => (b.need ? Math.max(0, Math.min(1, ((b.have ?? 0) - (b.from ?? 0)) / (b.need - (b.from ?? 0)))) : 0);
/** What a badge still wants, written under its slider. */
export const progressOf = (b) => (b.need ? `${n(Math.min(b.have, b.need))} / ${n(b.need)}` : 'Not yet');
/** What is written under a won badge: the day, and for crowns how many this week. */
export const wonOf = (b) => `${b.place ? `${PLACES[b.place][0]} · ` : ''}${b.crown === 'day' && b.count > 1 ? `×${b.count} this week` : dayOf(b.won)}`;

// A badge won: its medallion lights over whatever is on screen, its name and why come up under it, and it
// goes. Several won at once come up together, side by side. It takes no input, so play goes on under it. A badge
// stays unseen until its moment has been shown, so a page left first shows it next time (`prime`).
const WON_CSS = `
  #badge-won { position: fixed; inset: 0; z-index: 60; pointer-events: none; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; --u: min(1vh, .62vw); animation: bw-out .6s ease 6.4s both; }
  #badge-won .veil { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 46%, rgba(10,7,22,.8), rgba(10,7,22,.94) 78%); animation: bw-fade .9s ease both; }
  #badge-won .glow { position: absolute; left: 50%; top: 38%; width: calc(var(--u) * 56); height: calc(var(--u) * 56); margin: calc(var(--u) * -28) 0 0 calc(var(--u) * -28); border-radius: 50%; background: radial-gradient(circle, rgba(255,210,130,.32), rgba(255,200,110,0) 62%); animation: bw-fade 1.2s ease .4s both, bw-breathe 3.2s ease-in-out 1.6s infinite; }
  #badge-won .smm { position: absolute; left: 50%; top: 38%; width: calc(var(--u) * 32); margin: calc(var(--u) * -16) 0 0 calc(var(--u) * -16); --num: calc(var(--u) * 9); animation: bw-medal 1.2s cubic-bezier(.2,.7,.2,1) .4s both; }
  #badge-won .name, #badge-won .why { position: absolute; left: 0; right: 0; text-align: center; text-transform: uppercase; text-shadow: 0 2px 14px rgba(6,4,16,.85); }
  #badge-won .name { top: 62%; font-size: calc(var(--u) * 6.6); letter-spacing: .2em; text-indent: .2em; color: #f1d9a4; animation: bw-rise .6s cubic-bezier(.2,.7,.2,1) 1.3s both; }
  #badge-won .why { top: 73%; font-size: calc(var(--u) * 2.6); letter-spacing: .3em; text-indent: .3em; color: #f6ead0; opacity: .8; animation: bw-rise .6s cubic-bezier(.2,.7,.2,1) 1.7s both; }
  #badge-won .row { position: absolute; left: 0; right: 0; top: 24%; display: flex; justify-content: center; gap: calc(var(--u) * 5); }
  #badge-won .row figure { margin: 0; width: calc(var(--u) * 22); display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 2); }
  #badge-won .row .smm { position: relative; left: auto; top: auto; width: calc(var(--u) * 22); margin: 0; --num: calc(var(--u) * 6.2); }
  #badge-won .row figure:nth-child(2) .smm { animation-delay: .6s; } #badge-won .row figure:nth-child(3) .smm { animation-delay: .8s; } #badge-won .row figure:nth-child(4) .smm { animation-delay: 1s; }
  #badge-won .row figcaption { font-size: calc(var(--u) * 2.5); letter-spacing: .22em; text-indent: .22em; text-transform: uppercase; text-align: center; color: #f6ead0; text-shadow: 0 2px 12px rgba(6,4,16,.85); animation: bw-rise .6s cubic-bezier(.2,.7,.2,1) 1.4s both; }
  #badge-won.many .glow { top: 34%; width: calc(var(--u) * 100); margin-left: calc(var(--u) * -50); background: radial-gradient(closest-side, rgba(255,210,130,.26), rgba(255,200,110,0)); }
  @keyframes bw-fade { from { opacity: 0; } }
  @keyframes bw-out { to { opacity: 0; } }
  #badge-won.skip { animation: bw-out .25s ease both; }
  @keyframes bw-medal { from { opacity: 0; scale: .92; } 58% { opacity: 1; } }
  @keyframes bw-rise { from { opacity: 0; translate: 0 calc(var(--u) * 2.2); } }
  @keyframes bw-breathe { 50% { opacity: .55; } }
  ${MEDAL_CSS.replaceAll('.smm', '#badge-won .smm')}
`;
const queue = [], WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
let showing = null;
/** Shows badges just won, after `wait` seconds (the match's end has its say first). One already on its way is left. */
export function showWon(list, { wait = 0 } = {}) {
  const had = new Set([...queue, ...(showing ?? [])].map((b) => b.key));
  for (const b of list ?? []) if (!had.has(b.key)) { queue.push(b); had.add(b.key); }
  if (!showing && queue.length) { showing = []; setTimeout(next, wait * 1000); }
}
function next() {
  // (all that is waiting, together: up to four side by side)
  const now = queue.splice(0, 4);
  if (!now.length) { showing = null; return; }
  showing = now;
  for (const id of new Set(now.map((b) => b.owner).filter(Boolean))) keep(UNSEEN_AT(id), read(UNSEEN_AT(id), []).filter((k) => !now.some((b) => b.key === k)));
  const el = document.createElement('div'); el.id = 'badge-won';
  const b = now[0], one = now.length === 1;
  if (!one) el.className = 'many';
  el.innerHTML = `<style>${WON_CSS}</style><div class="veil"></div><div class="glow"></div>${one
    ? `${medal(b)}<div class="name">${b.place ? `${PLACES[b.place][0]} ` : ''}${b.name}</div><div class="why">${b.rule.replace(/\.$/, '')} &middot; ${dayOf(b.won)}</div>`
    : `<div class="row">${now.map((x) => `<figure>${medal(x)}<figcaption>${x.name}</figcaption></figure>`).join('')}</div><div class="name">${WORDS[now.length]} badges</div>`}`;
  document.body.appendChild(el);
  // (a click, Space or Enter skips it, once it has been up a moment, so a click from the fight still going does not;
  // the click is the moment's alone and casts nothing)
  const at = performance.now();
  const end = (fast) => {
    clearTimeout(timer); removeEventListener('mousedown', skip, true); removeEventListener('keydown', skip, true);
    if (fast) { el.classList.add('skip'); setTimeout(() => { el.remove(); next(); }, 250); } else { el.remove(); next(); }
  };
  const skip = (e) => {
    if (e.type === 'keydown' && !['Space', 'Enter', 'NumpadEnter'].includes(e.code)) return;
    if (performance.now() - at < SKIP_AFTER) return;
    e.preventDefault(); e.stopPropagation(); end(true);
  };
  addEventListener('mousedown', skip, true); addEventListener('keydown', skip, true);
  const timer = setTimeout(() => end(false), 7100);
}
/** How long a badge's moment is up before a click or a key skips it (ms). */
const SKIP_AFTER = 700;
