# The paths that must never break

Written 2026-12-06 by tool-smith, from the hand-backs of the Carmilla job. Plain English. One row a path.
Nobody but the maker plays this game by hand, and he publishes on a short report, so a path with no automatic check
is a path nobody has walked since the last change.

## Before a landing, before a release

- **Before a landing** (a commit to `main` that touches a boss, a spell, a place, the sound or start-up):
  1. `node tools/start-check.mjs --url <your build>` (no flags, sound on, all seven ways in);
  2. `node tools/boss-guard.mjs --url <your build> --boss carmilla --quick --against <a build of main>`
     (stages, blows, nothing reaching whoever plays, limb turns; 5 to 6 minutes measured on a very busy machine, not yet timed on a quiet one).
- **Before a release**: the same two, then the full table, `node tools/boss-guard.mjs --url <build> --boss carmilla
  --against <the build of the last release>` (every act and string, the pace, the dodge table: about half an hour),
  then `node tools/music-loop.mjs --url <build> --bare <build folder>` (every boss's track through its seam, and one
  through a whole recording on a server with no length: about ten minutes on a busy machine), and every row below marked NO CHECK YET
  played by a person (`qa-playtester`).
- A build is made from `git archive HEAD` into a folder of your own, served on a port of your own, never on 5550.
  `export CHROME="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"`.
- "ok, exit 0" is believed only when the last lines say how much was looked at. Every guard here says `WRONG` and exits 1,
  and has been seen to (`--self-test`, see the head of each tool).
- Mechanics only: no check below is heard by ear, felt by hand, or run on a second machine.

## The table

"Works" is what a check can read, not what a person would say. "Checked by" is the command as the tool parses it;
`<b>` is the address of the build, with its slash.

| # | Path (a player's recipe) | Works means | Checked by | Files that own it |
|---|---|---|---|---|
| 1 | **Each boss, each place.** Menu: Fight a boss, a boss, a place; hold the spell button through the ritual; the boss comes. | The page loads with sound on, no error; the boss is called, comes, and `phase` reaches `fight`. | `node tools/start-check.mjs --url <b>` covers ONE place for each boss: Mahoraga and Carmilla in the meadow, Lize and Ansel in the Vale, Gilgamesh in Shibuya. **NO CHECK YET** for each boss in the other two places (14 ways in of 15 have not been started by a tool); `?map=` direct starts are stepped and say nothing of the launcher. | `src/launch.js`, `src/main.js`, the boss's module, `src/place.js` |
| 2 | **Dying to a boss.** Stand in her blows until the life bar is gone; read the end page; press "Again"; fight again. | The end page comes once, "Again" begins a new fight that reaches `fight`, no loop on the end page (1.35.x), life bar full. | **NO CHECK YET** (a scratch probe, `shots/qa-playtester-fall.mjs`, walked it for Carmilla by hand; it is not in `tools/`). `tools/reset-check.mjs` resets the sandbox only and cannot be pointed at a build. | `src/main.js` (end screen), `src/entities.js` |
| 3 | **A spell changed during a summoning.** In the first seconds of a boss's call press 2, 5, 1. | The call is cancelled cleanly or finishes; the fight still begins; no loop on the end screen. | **NO CHECK YET** in `tools/` (scratch `probe-returning.mjs` of an earlier job; in the backlog). Carmilla is not in the list of bosses `spells.select` cancels (house-rules 7). | `src/spells.js` (`select`), `src/main.js`, each boss's `cancel()` |
| 4 | **A boss's domain raised and ended every way.** Her hall (the masquerade), Mahoraga's, Lize's, Gilgamesh's, Ansel's: let it run out, fell the boss in it, die in it, leave by the edge, pause in it. | The world comes back whole (floor, sky, music, camera), nothing stays dark, hung or carried; the fight goes on or ends as it should. | **NO CHECK YET** as a guard. `tools/carmilla-try.mjs`, `mahoraga-try.mjs --domain`, `lize-try.mjs --domain` print or film it and always exit 0. `boss-guard` does NOT force her masquerade (it needs her hall). | `src/carmilla.js`, `src/carmilla-hall.js`, `src/air.js`, each boss's module, `src/domain.js` |
| 5 | **The tamed Mahoraga beside another boss.** Tame him, then call a boss: they fight each other, whoever plays stands far off. | Nothing of the boss's reaches whoever plays while Mahoraga is its foe: 0 frames locked, carried, filmed, zoomed, flashed, an instant held, shaken; no life lost; one blow strikes a body once. (The wild Mahoraga too.) | Carmilla: `node tools/boss-guard.mjs --url <b> --boss carmilla --only b` (wild, then tamed). The others print the counters and exit 0: `tools/bosses-fight.mjs` (Lize), `king-versus.mjs --ally`, `penitent-versus.mjs`. **NO CHECK YET that fails** for Lize, Gilgamesh and Ansel against him. | `src/carmilla.js` (`struckEye`, `chooseFoe`), the boss's module, `src/mahoraga.js` |
| 6 | **A boss's stages, blows and waits as designed.** Fight her as the maker does. | Each stage begins on the frame it did; each blow is judged on its frame, on the bodies it should, where she stands; she waits no longer between acts than she did; her tells are long enough to run from; no limb turns half way round in one frame. | Carmilla: `node tools/boss-guard.mjs --url <b> --boss carmilla --quick --against <main>` (a, b, e); full: add c and d. **NO CHECK YET** for Mahoraga, Lize, Gilgamesh, Ansel: boss-guard says it cannot drive them and exits 2. | `src/carmilla.js`, `src/carmilla-dancers.js` |
| 7 | **The rival.** Menu: Rival, Shibuya. He casts the spells you carry; you cast at him. | Starts (no error); he casts; the spells hurt him and he hurts you. | The start only: `node tools/start-check.mjs --url <b> --only rival`. `tools/duel-check.mjs` is the duel with a bot (stepped, hard-wired to 5550). **NO CHECK YET** that the rival's own spells land, nor that a blow of a boss on him leaves whoever plays alone. | `src/rival.js`, `src/duel.js`, `src/spells.js` |
| 8 | **The sandbox dummy.** Menu: Sandbox, meadow; cast each spell at the dummy. | Starts; each spell hurts it; no error; the waits come back. | `node tools/start-check.mjs --url <b> --only sandbox` (the start); `node tools/sandbox-check.mjs <b>` (the sandbox played through, exit code, address by position). Each spell's wait after every way it can end: **NO CHECK YET** (`probe-cools.mjs` scratch). | `src/spells.js`, `src/entities.js`, `src/main.js` |
| 9 | **Pause, Settings, the M key.** Escape; open Settings; change a line; resume; press M. | The game stops and goes on from where it was; the setting is kept; M does what it did (map or music, as the maker meant it). | `tools/screens.mjs` takes a still of pause but it runs its own server on `dist/`: unusable on a build. **NO CHECK YET** for Settings and for the M key. | `src/main.js`, `src/hud.js`, `src/menu.js`, `src/main.js` (`SET`) |
| 10 | **Each boss's music through one whole loop.** Fight for four to five minutes. | The music is never silent for more than a moment; it goes round through its seam; one element is never paused for good. (It stopped at four minutes on all five bosses until 2026-12-06.) | `node tools/music-loop.mjs --url <b>` (each track seeked to 12 s before its end, watched through the seam); and `node tools/music-loop.mjs --url <b> --bare <folder>` (a server with no length and no ranges, one recording by the wall clock). Not heard by ear. | `src/music.js` (`createBossMusic`, `BOSS_TRACKS`), `src/main.js` (`bossMusic.drive`), `tools/serve.mjs` |
| 11 | **A save coming back.** Tame Mahoraga, close the game, open it again. | A returning player starts every fight (`small-magic.mahoraga` = tamed) with no error and sees the tamed one, not the ritual. | Half: `boss-guard --only b` sets the save for its tamed half. Nothing starts each boss from the launcher as a returning player: **NO CHECK YET**. | `src/main.js`, `src/mahoraga.js`, `src/launch.js` |
| 12 | **The pad.** Plug a controller; menus, a fight. | Menus move by stick, the fight is played by pad, pause works. | `node tools/pad-check.mjs` (a pretend controller through the menus; hard-wired to `http://127.0.0.1:5550/`, so it can be run only against the maker's play link, which tools must not need: **cannot be pointed at a build**). A fight by pad: **NO CHECK YET**. | `src/pads.js`, `src/input.js`, `src/main.js` |
| 13 | **Chinese and Spanish text.** Language set to 中文 or Español; every menu and boss line. | No English left untranslated. | `node tools/texts.mjs --url <b>` writes `shots/texts-missed.json`, always exits 0, and knows no Carmilla: **NO CHECK THAT FAILS**. | `src/zh.js`, `src/es.js`, `src/i18n.js` |
| 14 | **A long fight does not grow.** Fight five minutes in Shibuya. | Heap, scene children, ruin counters level at the end as at the start. | A soak is `qa-playtester`'s (`headless-lab` section 8); no tool in `tools/` runs it: **NO CHECK YET**. | `src/ruin.js`, `src/perf.js` |
| 15 | **The phone.** A touch screen held sideways: the way in by finger, the sandbox, a push of the stick, the Domain held and its choices, pause and Settings, dying to Mahoraga and "Again". | The stick moves them (metres, not nought) and never hides the fan or turns the help into a controller's; the Domain shows its choices, its + changes its size, its cross ends it; Settings has no controller lines and has the touch look speed; after "Again" the fight comes back with the fan and the stick. | `node tools/touch-guard.mjs --url <b>` (says WRONG and exits 1; seen failing on `13343b5`, 7 of 10). Emulated fingers only: **NO CHECK** on a real phone, Safari, sound or feel. | `src/touch.js`, `src/main.js`, `src/input.js` |

## Rows with no automatic check today

1, 2, 3, 4, 7 (the rival's spells), 8 (the waits), 9 (Settings, M), 11 (from the launcher), 12 (a fight), 13
(Carmilla, and it cannot fail), 14, and 5 and 6 for every boss but Carmilla. Seven of the fourteen paths have a check
that can fail; none is heard or hand-felt.
