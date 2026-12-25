# Boss fights with friends

## Play together

On Patch, open **Boss fights**, select Hyperion or Erebus, pick a difficulty and choose **Fight with friends**. The host can copy one private invitation for up to three guests. **Fight solo** keeps the original fight and its scores. Players joining a fight already in progress can watch and take a seat for the next attempt.

The host can start with two to four ready wizards. Keep the host browser visible. If the host leaves Patch, the party closes. A rematch keeps the same party, resets the arena and returns everyone to the lobby. To end a fight early, the host can choose **Pause → Return party to lobby** and confirm.

- Press **Enter** to start or retry, or use the primary button. Guests on desktop can click the game to take control.
- Hold **F**, the west controller button or **Hold to revive** for three seconds within four metres of a fallen ally. They return with 40 health. Damage interrupts the rescue.
- Each boss keeps its usual spells. In Hyperion, **Time** stops the Titan and his attacks for four seconds. The party can move and cast. Damage lands on thaw. Everyone shares the 30-second cooldown. Rewind is unavailable. Against Erebus, use the original guard, parry and shield return.
- Friendly fire is off. Spell combinations and interference can still change the result of a cast.

| Wizards | Hyperion | Erebus |
| --- | ---: | ---: |
| 2 | 1,700 | 3,740 |
| 3 | 2,400 | 5,280 |
| 4 | 3,100 | 6,820 |

The boss's maximum health stays fixed through disconnects. Difficulty affects the existing attack and damage settings. These are initial tuning values.

## Play from the main menu on a trusted LAN

After building, use the host's own private IPv4 address in this command.

```sh
node tools/coop-menu-server.mjs --host=192.168.0.10 --port=5636
```

Open the printed URL on either computer. Choose **Boss fights**, a boss, a difficulty and **Fight with friends**. Select **Copy invite link** and open that link on the second computer. Start when both wizards are ready. To switch bosses, leave the party and make a new invitation. The game runs the hosted menu and invite flow. A local substitute supplies Patch Rooms and test names, so account identity and public sharing still need a real Patch test. Keep the private HTTP links on the same trusted network. The server closes after eight hours.

`node tools/coop-menu-check.mjs` exercises the menu and invitation in two desktop browsers. For an automated partner instead, run `node tools/coop-partner.mjs` and use the local lobby link.

## Jump directly to a LAN lobby

Follow [MISSING_ASSETS.md](../MISSING_ASSETS.md) before building. Keep the local licensed assets out of source control. From the game directory run

```sh
node tools/sounds.mjs check
node build.mjs --check-assets
node build.mjs
node tools/friends-server.mjs --erebus --host=192.168.0.10 --port=5631
```

Use the host computer's actual private IPv4 address. Omit the host flag for loopback, or pass `--hyperion` in place of `--erebus` to start on Hyperion. The process prints the host URL and three different guest shortcuts. Each guest uses a separate shortcut. They work for eight hours or until the server stops. LAN links are unencrypted and grant the corresponding seat. Keep them private.

In the LAN lobby **B** switches bosses and **E** cycles difficulties. Guests follow the host to the new encounter and may need to click again to enter. These shortcuts are for local testing. Patch parties use the boss and difficulty selected on the menu.

## Synchronization and scores

The host owns phase transitions, targeting, party health, revives and the shared clock. Movement frames are separate from ordered spell events and boss state. The original controllers render the fight between updates. Each wizard reports their own spell hits. Each defender resolves Erebus attacks against their local movement, parry window and shield. Latency and low frame rates can change borderline contacts. Terrain edits, surface marks and tree burning are shared. Both transports use the same simplified Meadow without native WebGPU building physics.

Boss parties use private rooms in `boss` mode, separate from Duel and Sandbox traffic. No solo best, boss leaderboard, Duel rating or forfeit comes from these fights. Patch hosts report one `coop_boss_started` and one `coop_boss_ended` per attempt with boss, level and party size. The ending includes the result, duration and stage. Closing a page can lose a final event. Neither event contains player names or invite codes.

## Verification

Run these from the game directory after a normal build with Chrome available.

```sh
node --test --test-concurrency=2 tools/friends-*-test.mjs tools/coop-*-test.mjs
node tools/coop-hyperion-check.mjs --rescue --win
node tools/coop-hyperion-check.mjs --four --win
node tools/coop-erebus-check.mjs --full --swap
node tools/coop-erebus-check.mjs --four
node tools/coop-lifecycle-check.mjs --phases
node tools/coop-patch-check.mjs
node tools/coop-patch-check.mjs --sun
node tools/mobile-boss-check.mjs
node tools/friends-mock-check.mjs --mixed
```

The automated checks use scripted hits for ending and rescue coverage. The phase run lowers incoming damage only inside the test after verifying a full wipe. Patch checks use a local Rooms stand-in with delayed delivery, dropped pose frames and touch emulation. Before a public rollout, check a real Patch invite between devices, including a guest account, mobile browser sharing, returning from the background and an unassisted fight at normal damage. Verify the release inventory against the previous build and run the solo entry checks described in MISSING_ASSETS.md.
