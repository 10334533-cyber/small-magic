# Small Magic · Sandbox dashboard

Use the Patch event `game_event` with `project = blendi/small-magic`. Filter on its `name` property for each step. Exclude `own_team = true` from player charts. Keep a separate QA view with the team included. Confirm receipt and types in PostHog before trusting any rate.

## What would count as a win?

More players get from choosing Sandbox to casting, and more of them are still playing at two and five minutes. Watch for rising load times, poor frame pacing and early switches to Classic Meadow, especially on Low and Medium. Compare with the same time of week and show sample sizes.

## Suggested panels

| Question | Measurement |
| --- | --- |
| Are players choosing Sandbox? | Share of `first_play` with `mode = sandbox`, by release. Show `mode_chosen` separately for repeat choices. The title menu order changed too. |
| Can they get in? | Ordered steps `mode_chosen` → `game_ready` → `sandbox_started` → `sandbox_first_cast`, matching the first two on `mode = sandbox` and all on `sandbox_map`. Separate direct visits and map switches, which can skip choice. Show median and p90 load seconds from `game_ready`. |
| Do they stay? | For each map, divide the number of `sandbox_milestone` visits at 10, 30, 120, 300 and 600 seconds by `sandbox_started` visits. Use mature cohorts and include visits with no milestone in the denominator. |
| Is it smooth? | At the 10 and 30 second marks, plot median and p10 `fps` and p90 `slow_frame_pct` by `quality_level`, `auto` and map. Show the sample count. Compare the 120-second reach of players with good and poor first samples. |
| Are they exploring? | For Bellwater starts, measure the share with `sandbox_map_opened`, then `sandbox_travel`. Break down first destination and shortcut vs pause. Show unique destinations and distinct spells at two minutes. Meadow opens a return prompt. |
| Are they going back to Classic? | Count `sandbox_ended` with `why = switch` and `to_map = meadow` per Bellwater start. Split out `seconds < 30`, chart the reverse direction too, and check the following `game_ready` and `sandbox_started`. |

Group by Patch `session_id`, with one visit per `sandbox_started` until the next start or exit. A single session can visit both maps multiple times. For a simpler first-visit view, use just the first start per session and map and stop counting at the next start. Use the starting quality for reach cohorts and sampled quality for performance. Quality is a setting, not an identifier of the GPU.

## Mobile Sandbox

For a mobile launch funnel, start at `sandbox_loading` with `mobile = true`. Count visits reaching `game_ready` in Sandbox, then `sandbox_started`, then `sandbox_first_cast`. Include direct entries and map changes. To measure entry from the title, start at `mode_chosen` with `mode = sandbox` and `mobile = true`. The title and world load in separate documents.

- Split on the `controls` value at start (`touch`, `pad` or `keys`). A controller user on a phone stays in the mobile cohort. Later input changes leave that start value intact.
- `launch_seconds` includes time waiting on the cover. The existing `seconds` field on Sandbox events counts active play. On `game_ready`, use `physics` to separate native, fallback and missing physics.
- The phone's automatic Performance preset reports `auto = true` and `quality_level = performance`. Milestones and exits retain their existing field budget. Attribute them to the last start for that Patch session and map until an exit or new load.
- `sandbox_issue` reports at most one categorized issue per mobile page, including whether play had begun. A reported issue can be recoverable. Compare with completion rates and missing starts.
- Run `node tools/mobile-events-check.mjs` to check event names, properties, deduplication and the 12-field limit against a local stub.

## Reading the data

- `sandbox_map` is `bellwater` or `meadow`. The first action events fire once per visit. Counters on milestones and exits are cumulative for the visit. Never sum those snapshots. A travel counts a successful teleport. Walking into a town does not count.
- Milestone time excludes loading, menus, pauses and hidden tabs. Performance samples cover active frames since the previous report or quality change. Samples under one second omit FPS. Slow frames took over 33.5 ms. The 10-second sample excludes earlier leavers.
- Exits on tab close can be lost. Use milestone reach as the main measure of continued play. Opt-outs and Patch rate limits can also reduce coverage.
- Production 2.17.38 has no dedicated Sandbox milestones. For a comparable baseline use `spells_used` with `mode = sandbox`, summing its incremental seconds and casts per Patch session in both releases. Only sessions reporting these spans are included. After the update these spans combine maps. Use the new events for map comparisons going forward. Players select Classic themselves, so the two-map comparison is observational.
- No new user IDs, coordinates, device fingerprints or direct PostHog calls. Test locally with `node tools/sandbox-events-check.mjs` and `node tools/sandbox-menu-check.mjs`. The browser check captures the game calls locally and blocks external requests.
