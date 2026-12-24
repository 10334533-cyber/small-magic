# Sandbox with Friends on Patch

Read game events for `blendi/small-magic` in Patch. Filter by release and separate internal tests from player traffic. Verify delivery in Patch before interpreting missing events. Keep the [solo Sandbox dashboard](sandbox-analytics.md) comparable by excluding visits with `friends_role`.

## What to measure

- **Invite interest.** Among title visits, count the share with `friends_invite_clicked` from `title`. Measure the pause entry separately against solo Bellwater starts. A click in pause opens confirmation. A solo `sandbox_ended` with `why = friends` means the host accepted that reset.
- **Rooms that turn into shared play.** Divide host visits reporting `friends_joined` by `friends_created` visits. Allow time for invites to be sent. A host reports conversion once when at least one guest has synchronized the world. Keep guest joins out of this ratio. Guests can reconnect or reload. A clipboard result indicates whether copying worked. It cannot prove an invite was delivered.
- **Party size and sparring.** Among converted host visits, use the highest observed `peak_size` per visit for the 2, 3 and 4 player breakdown. Use any `sparred = true` to count rooms that enabled friendly fire with a partner. Also show results for visits with an exit event, since missing exits and event limits can hide later changes.
- **Time together.** For `friends_ended` with `stage = joined`, chart median and p90 `seconds` separately by role and device. This counts visible shared play while a partner is synchronized. It excludes loading, menus, disconnects, hidden time and waiting for a partner or suspended host. Label this as a sample of recorded exits and show the fraction of joined visits with an exit.
- **Reliability.** Count opening failures, exits before synchronization, visits with interruptions, and restored connections. Check `reason` before classifying a terminal event as a failure. Host departure, navigation and tab closure have different meanings. A restored transport may still be synchronizing. Some early invite failures occur before Patch identifies the room's game mode and cannot be attributed to Sandbox.
- **Speed.** Group `game_ready` load seconds and mobile `sandbox_issue` by `friends_role`. Use `sandbox_started` to attribute the next `sandbox_milestone` frame samples until exit or a new start. Compare p10 and median FPS and p90 slow frame share at 10, 30 and 120 active Sandbox seconds by quality, platform and role. Sandbox time can include a host playing alone. Subset to visits with a preceding join for shared performance estimates.
- **Return play.** Where Patch supports player cohorts, compare next-day and seven-day returns after first shared play with solo-only players of similar prior activity, device and release. Allow the entire return window to elapse. Show sample sizes and treat differences as observational. Without stable player cohorts, report repeat sessions separately rather than calling them player retention.

Use Patch's existing play or session grouping where available. Each new host creation starts a room visit. Bound guest visits by launch or reload. Menu choices and world entry can span page navigations, and the host can create and copy an invite before loading finishes. No player name, room identifier, URL, invitation code, coordinates or raw error text is sent by this instrumentation.

## Event reference

`friends_invite_clicked` carries `source` (`title` or `pause`) and `mobile` once per document. Other Friends events include `friends_role` (`host` or `guest`), `mobile`, seconds since document navigation in `launch_seconds`, and cumulative `peak_size`, `sparred`, `disconnects` and `reconnects`. Take maxima for cumulative counts.

| Event | When it fires |
| --- | --- |
| `friends_created` | First connected host room, including the host alone |
| `friends_invite` | First host copy result, then first successful retry if needed. `invite` is `copied`, `manual` (link returned for selection) or `failed`. `retry` marks the later success |
| `friends_joined` | First synchronized party of two or more on each page, with `party_size`. Only hosts report `friendly_fire` and `sparred` here because a guest may still be receiving the first friendly fire state |
| `friends_peak` | Host sees a new high after joining. Includes current `party_size` and `friendly_fire` |
| `friends_sparring` | Host first sees friendly fire enabled while paired, unless already included on the join or a new peak |
| `friends_connection` | First `interrupted` and first `restored` transport state per visit |
| `friends_ended` | Once on terminal failure, disposal or page exit. Includes `stage` (`opening`, `waiting`, `joined`), allowlisted `reason`, active shared `seconds` and host `invite` outcome if attempted |

Patch limits game events to 12 properties, 20 events per minute and 200 per play. Friends reserves creation, initial copy, join and exit in its own reporting. Retries, peaks, sparring and connection notices share two additional sends per rolling minute. Totals survive in the exit event. Other game events share the Patch budget. Closing a tab may lose final events. The separate LAN phone harness does not send Friends analytics to Patch.

Run `node --test tools/friends-events-test.mjs` for lifecycle tests. After building, run `node tools/friends-mock-check.mjs --mixed --fusion` for the gameplay integration.
