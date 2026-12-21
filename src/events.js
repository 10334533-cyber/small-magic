// Moments of play, for the game's numbers on Patch: `patch.track(name, props)`, which only Patch's play page sends
// on (anywhere else it is not there, or does nothing). Each is a total, said once a fight, a match or a choice, or a
// span of play said as it goes: never once a cast or a frame. What is said is how the game went, and nothing about who
// is playing. Spells are named as boss_ended names them: their own keys, but blast (Explosion), spear (Zeus's Spear),
// red (Vermilion) and sun (Zenith). Patch keeps 20 events a minute and 200 a play: the spans are a minute apart.
//   game_ready       { seconds, mode, quality, quality_level, first, touch }
//                                                      the page is ready to use, so many seconds after it began to load;
//                                                      mode: title, sandbox, boss, hands or versus; first: the tab's first
//                                                      page; touch: a touch screen (main.js)
//   mode_chosen      { mode }                          a way in is taken: on the title (sandbox, boss, hands) or the Duels page
//                                                      (practise, friend, quick), once the page is in the duel chosen
//   first_play       { seconds, mode }                 the tab's first way in chosen, so many seconds after its page began
//   game_ready, mode_chosen, first_play and quality_picked also say sandbox_map (bellwater or meadow) in Sandbox.
//   Each sandbox_* event below has sandbox_map, quality_level and seconds of visible, unpaused play on this map.
//   sandbox_started    { controls, auto }              once on beginning play, after game_ready
//   sandbox_first_cast { spell }                       first cast counted by spells_used
//   sandbox_map_opened { via }                         first map or Meadow return prompt, shortcut or pause
//   sandbox_travel     { destination }                 first successful fast travel, not the entry spawn
//   sandbox_milestone  { milestone, auto, ...totals }  at 10, 30, 120, 300 and 600 active seconds
//   sandbox_ended      { why, to_map, ...totals }      title, switch (to_map) or pagehide. Closing a tab can lose
//                                                       this event. Use milestone reach from starts for engagement.
//   Totals are cumulative casts, distinct_spells, map_opens, travels and destinations (unique fast travel targets).
//   fps and slow_frame_pct (>33.5 ms) cover frames since the last report or quality change, minimum one second.
//   spells_used already fills Patch's 12 properties, so it keeps its live format.
//   quick_match      { result, seconds }               a quick match's looking ends: found, or gave_up
//   duel_ended       { result, seconds, top_spells, match, duel_mode }
//                                                      a duel with another player ends, as this side saw it: won, lost or
//                                                      left; top_spells: this side's three that took the most from the
//                                                      other (named as duel.js SPELLS names them); match: quick or
//                                                      friend (the rival is always a player); duel_mode: arena or
//                                                      classic (mode.js). Nothing of who played: guests' ways are said
//                                                      by the signin_ events
//   duel_mode_chosen { mode }                          a card is chosen on the Duels page: arena or classic (each time
//                                                      the player changes it; not the one it opens on)
//   signin_prompt_shown  { where, arm, guest_matches, won }
//                                                      a guest is asked to sign in after an Arena match (guest.js), in
//                                                      every way: the control way's line too; where is after_win,
//                                                      after_match or ranked_gate, and is what Patch is told
//   signin_prompt_choice { where, arm, choice, guest_matches }   sign_in, or guest (Play as guest)
//   signin_result    { where, arm, outcome, guest_matches }      signed_in, or declined
//   quality_picked   { quality, quality_level, auto }  the measure of quality is chosen: by the player, or found by the game
//                                                      (quality_level is quality again: PostHog reads `quality` as a number)
//   On phones, boss_started and boss_ended include mobile, controls and quality_level.
//   boss_started     { boss, level, practice }         a boss fight begins (level: easy, normal or hard)
//   boss_ended       { boss, level, practice, result, ..., stage }   it ends: won, fell or left (main.js, `bout`);
//                                                      stage, how far into him: Hyperion sun or nova (his sun crushed),
//                                                      Erebus size_1, size_2, size_3, fallen (as if dead) or
//                                                      last_stand (up again, in his frenzy)
//   hands_started    { result, seconds, gpu }          Hand casting asks for the camera: on, or why not (refused, none,
//                                                      busy, tracker, failed); gpu: whether its tracker runs on the card
//   hands_ended      { seconds, cleave, smite, explosion, zenith, vermilion, gaze, put_away, top_spells, why }
//                                                      how many of each were cast by hand, and how many begun were put
//                                                      away instead, since the last one. Said as it goes (why: still)
//                                                      after each minute of the hands on with something cast or put away
//                                                      in it, or two minutes with nothing, at most 120 a page; when the
//                                                      page goes out of sight (hidden); when the game is left (left).
//                                                      A minute apart at least, but for the last; never empty; they add
//                                                      up to the whole of it
//   spells_used      { mode, seconds, casts, <spell>: casts, ..., top_spells, why }
//                                                      the spells cast in a span of play (spell-use.js): mode sandbox,
//                                                      boss, versus, practise, quick or friend (not Hand casting: that is
//                                                      hands_ended); the seven cast most in the span by name, and casts
//                                                      of all of them, none with nothing cast and under a second of play. Said as hands_ended is (why: still, at most 90 a
//                                                      page; hidden; left); never empty; they add up
// Patch takes strings, numbers and true or false, and drops an event with anything else in it: a prop with no value
// (null) is left out here instead, and a list is said as one string (`topOf`).

/** Says it, if Patch is here to hear it. Never throws, never waits. */
export function track(name, props = {}) {
  try {
    const kept = {};
    for (const k of Object.keys(props)) { const v = props[k]; if (v !== null && v !== undefined) kept[k] = v; }
    globalThis.patch?.track?.(name, kept);
  } catch { /* the game's numbers are never in the game's way */ }
}

/** The three that did the most, the most first, as one string ('zolt,blast,sun'): from { kind: how much }. */
export const topOf = (by) => Object.entries(by).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k).join(',');

/** Seconds, to a tenth. */
export const secs = (s) => Math.round(Math.max(0, s) * 10) / 10;
