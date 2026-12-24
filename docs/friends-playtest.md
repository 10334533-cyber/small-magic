# Bellwater with friends

## Play on Patch

On a computer or phone, choose **Invite friends** beside Sandbox. Use **Copy invite link** to send one link to up to three guests. The panel shows all four seats. Set friendly fire if you want to spar, then choose **Start playing**. Friends can arrive before or after you start. Use **Pause** or press **P** to copy the link again. Guests enter Bellwater directly. On desktop, click the game to take control of the camera.

Phone and PC players can join the same room. The phone has six temporary shortcuts. Tap the book and choose a spell to replace the selected shortcut. **Great** appears when Constellation is selected. With friendly fire enabled, hold **Guard** to raise the Great Shield, drag to turn and release to counter. The host can toggle friendly fire in the pause menu. Only the host can reset the world, and the phone asks for a second tap to confirm.

Choosing **Sandbox** by itself still starts solo play. If you choose **Invite friends** from an active solo Bellwater game, the game asks you to confirm before starting a new world. The current solo world resets. Solo spell keys and settings stay saved.

The map, party list and wizard markers use the Patch display name, falling back to the handle. Guests usually have a name such as “Guest 1566”. Each seat has a different colour. Keep the host tab visible. A hidden host puts guests on hold. After sharing from a phone, return promptly to the game. If the OS suspends the browser long enough for Patch to release the host seat, the room ends. Leaving as host also ends the session for everyone. Guests can return to solo play. Shared play does not use Duel matchmaking or save ranked results.

## Local network

Use the separate LAN test on a trusted private network. Each link gives its holder one seat for up to eight hours. HTTP and WebSocket traffic on the LAN is unencrypted. Share the guest link only. Relaunching the server creates new links.

Follow [the asset inventory](../MISSING_ASSETS.md) to install the required files. From the game checkout, run the following in PowerShell.

```powershell
npm ci
npm run build
node tools/friends-server.mjs
```

The default address is loopback. To play from multiple computers, use the host computer's private IPv4 address, for example `node tools/friends-server.mjs --host=192.168.1.219 --port=5631`. Open the host URL on this machine. Each guest on the same subnet opens a different guest URL (the short links are `laptop`, `thirdShort` and `fourthShort`). Click to enter on each screen. LAN links bypass Patch accounts. Keep the host tab visible. Ctrl+C stops the server.

Add `--phone` to the LAN server command to print a `phone` link for the first guest. This uses the same seat as `laptop`. The phone must be on the host’s Wi-Fi. The server prints local status and frame samples about every two seconds while that guest plays. This test measures the phone’s game and connection to the host. It bypasses Patch’s invite and reconnect service.

## What to try

- Keys **1–9** start with Purple, Red, Vermilion, Explosion, Blue, Cleave, Chains, Nadir and Zenith. Press **Tab** to equip Shrine, Rift, Fire, Frost, Wind, Growth, Zeus's Spear, Gaze, Constellation, Earth, Singularity, Tornado or Gather. Press **E** with Constellation selected to cast Great Constellation. The playtest leaves your solo spell bar intact. Time and Doom are disabled.
- Friendly fire starts off. Once at least one guest enters, the host can press **G** or use the pause menu to switch it on or off. All players start with 150 health. Hold the **right mouse button** (or **F**) and face the attack to raise the seven-layer Great Shield. Its medallion stays to the right of the nine spells. Lowering it starts a three-second wait before the first layer returns. Each further layer takes 0.8 seconds.
- With friendly fire on, aim Chains at your friend, then switch spells and follow up. A knockout brings you back nearby after 2.4 seconds with two seconds of protection. The damaged map stays as it was. When the last guest leaves, friendly fire turns off.
- Each layer holds 12 points. A block costs half as much against Frost or Vermilion. Chains spend up to one layer without binding, Red and Wind still push, and Purple shatters the entire guard and deals its full 110 damage. An unblocked Frost hit slows a wizard for 0.75 seconds. Aim Growth directly at your friend to thaw and heal them.
- After blocking, point at your friend and let go to throw back half the damage absorbed, up to 30. A broken shield loses the stored charge. The return can be blocked or dodged. It stops at cover and has a 32-metre limit.
- Press **M** to travel independently. Coloured diamonds mark the other wizards. The host can copy the invite again from **P**. The session keeps running while a menu is open.
- The host can press **R** to restore the world. Refreshing the guest restores structural and terrain changes from the host. Reloading the host starts a new world. Sparring is unranked. Shared play is limited to Bellwater.

## Spells to combine

These combinations work with friendly fire on or off.

- One player holds Blue steady in open space. The other fires Red through the core to send Purple along Red's path. Both players need their previous Purple to have finished.
- Face each other across a field, charge Purple and fire toward one another. The two orbs collapse into one burst. Try the same with two Zeniths. With friendly fire on, both wizards can take damage from the shared blast.
- Send Fire into the other wizard's active Tornado to set it ablaze. Pour Frost into the funnel to extinguish it.
- Steer Blue or Singularity across incoming Fire or Vermilion to bend the shots and swallow them. A well-timed Cleave cuts those bolts and ordinary Constellation shots out of the air.

## Implementation and verification

Patch hosts an unlisted room with up to four seats. The creator runs the world. A shared session begins when a guest joins. The players send 20 movement samples per second plus changes in cast input. Each browser renders the other wizards and creates spell controllers as they join. The host decides hits, health, shield strength, structural damage, fallen trees, terrain edits and surface marks. Cleave sends the committed stroke, Shrine sends its chosen variant and Rift replays the host’s fault line and water level. Constellation and Earth send the drawn circles, release and flight seed. The host resolves the spell collisions and sends each result to the party. Movement is owned by each player. This prototype is for trusted friends. All clients use Bellwater's existing WebGL destruction model. Loose debris, particles, ongoing flames and some cast timing may vary between screens. A returning guest receives the shared world and current poses. An in-flight spell is not restored to its exact animation frame.

Run the controller, world and terrain tests in PowerShell.

```powershell
$tests = (Get-ChildItem tools/friends-*-test.mjs).FullName
node --test --test-concurrency=1 $tests tools/vale-terrain-native.mjs tools/vale-sandbox-fallback.mjs
```

For a browser test, set `FRIEND_HOST` and `FRIEND_GUEST` to the current local URLs, leave both seats free, set `FRIEND_RECONNECT=1`, and run `node tools/friends-check.mjs`. Optionally set `FRIEND_QA` to a directory outside the repository for screenshots. The test uses isolated Chrome pages and simulated pointer lock. Use a fresh room for each run.

| `FRIEND_SUITE` | What it checks |
| --- | --- |
| Unset | Shared spellbook, movement, simultaneous casts, damage, reconnect and reset |
| `combat` | Friendly fire, shielding, binding, knockouts and respawns |
| `shield` | Hotbar, stored energy, counter and Purple through all seven layers |
| `elements` | Shielding, Frost, healing with Growth and Wind knockback |
| `spells` | Blue, Cleave, Shrine, Nadir, Rift and rejoining at a fault |
| `sky` | Zeus's Spear and Gaze |
| `stars` | Both Constellation casts and Earth |
| `gravity` | Singularity, Tornado and Gather |
| `clash` | Purple and Zenith head-on collisions |
| `weave` | Red into Blue, gravity against projectiles, burning and quenching a tornado, and slicing Fire |

After a full build, run `node tools/friends-four-check.mjs --fusion` for four isolated LAN players and `node tools/friends-mock-check.mjs --fusion` for simulated Patch rooms with 35 ms one-way latency and 8% movement loss. These cover joining, friendly fire, targeting, disconnects, a returning guest and a cross-player spell combination.

Run `node tools/friends-mobile-check.mjs` for both host directions, phone rotation, touch combat, travel, terrain and host departure. Run `node tools/friends-mock-check.mjs --fusion --mixed` for two desktop players and two emulated phones, including a phone reconnect and spell fusion across devices. Both use emulated devices in Chrome. Use the LAN test to measure performance on real hardware.

For a local Patch SDK test, set `PATCH_REPO` to a Patch checkout with the game host dependencies installed. Run `node tools/rig.mjs --friends` and in a second terminal run `node tools/friends-patch-check.mjs`. Repeat with `--solo` to test the pause menu. The test also checks that a fifth browser sees the room-full message, guests can return to solo and a separate Duel invite starts a two-player match. The rig uses Patch’s own game host, local guest accounts and a stand-in parent for invitations. These checks do not exercise production sign-in, the live clipboard or internet routing.
