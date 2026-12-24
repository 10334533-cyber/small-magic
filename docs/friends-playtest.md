# Bellwater friends playtest

Use this on a trusted private network. Each link gives its holder one seat for up to eight hours. HTTP and WebSocket traffic on the LAN is unencrypted. Share the guest link only. Relaunching the server creates new links.

## Run locally

Follow [the asset inventory](../MISSING_ASSETS.md) to install the required files. From the game checkout, run the following in PowerShell.

```powershell
npm ci
npm run build
node tools/friends-server.mjs
```

The default address is loopback. To play from two computers, use the host computer's private IPv4 address, for example `node tools/friends-server.mjs --host=192.168.1.219 --port=5631`. Open the host URL on this machine. The second player opens the guest URL or its shorter laptop link on the same subnet. Click to enter on both screens. Keep the host tab visible. Ctrl+C stops the server.

## What to try

- Keys **1–9** start with Purple, Red, Vermilion, Explosion, Blue, Cleave, Chains, Nadir and Zenith. Press **Tab** to equip Shrine, Rift, Fire, Frost, Wind, Growth, Zeus's Spear, Gaze, Constellation, Earth, Singularity, Tornado or Gather. Press **E** with Constellation selected to cast Great Constellation. The playtest leaves your solo spell bar intact. Time and Doom are disabled.
- Friendly fire starts off. Once both players enter, the host can press **G** or use the pause menu to switch it on or off. Both players start with 150 health. Hold the **right mouse button** (or **F**) and face the attack to raise the seven-layer Great Shield. Its medallion stays to the right of the nine spells. Lowering it starts a three-second wait before the first layer returns. Each further layer takes 0.8 seconds.
- With friendly fire on, aim Chains at your friend, then switch spells and follow up. A knockout brings you back nearby after 2.4 seconds with two seconds of protection. The damaged map stays as it was. A disconnect turns friendly fire off.
- Each layer holds 12 points. A block costs half as much against Frost or Vermilion. Chains spend up to one layer without binding, Red and Wind still push, and Purple shatters the entire guard and deals its full 110 damage. An unblocked Frost hit slows a wizard for 0.75 seconds. Aim Growth directly at your friend to thaw and heal them.
- After blocking, point at your friend and let go to throw back half the damage absorbed, up to 30. A broken shield loses the stored charge. The return can be blocked or dodged. It stops at cover and has a 32-metre limit.
- Press **M** to travel independently. A gold diamond marks your friend. The host can copy the invite again from **P**. The session keeps running while a menu is open.
- The host can press **R** to restore the world. Refreshing the guest restores structural and terrain changes from the host. Reloading the host starts a new world. Sparring is unranked. This room supports two players in Sandbox only.

## Spells to combine

These combinations work with friendly fire on or off.

- One player holds Blue steady in open space. The other fires Red through the core to send Purple along Red's path. Both players need their previous Purple to have finished.
- Face each other across a field, charge Purple and fire toward one another. The two orbs collapse into one burst. Try the same with two Zeniths. With friendly fire on, both wizards can take damage from the shared blast.
- Send Fire into the other wizard's active Tornado to set it ablaze. Pour Frost into the funnel to extinguish it.
- Steer Blue or Singularity across incoming Fire or Vermilion to bend the shots and swallow them. A well-timed Cleave cuts those bolts and ordinary Constellation shots out of the air.

## Implementation and verification

The playtest uses two separate local seat keys. A shared session begins after both players enter. The players send 20 movement samples per second plus changes in cast input. Each browser renders the other wizard and runs a second instance of the game's spell controllers. The host decides hits, health, shield strength, structural damage, fallen trees, terrain edits and surface marks. Cleave sends the committed stroke, Shrine sends its chosen variant and Rift replays the host’s fault line and water level. Constellation and Earth send the drawn circles, release and flight seed. The host resolves the spell collisions and sends each result to the guest. Movement is owned by each player. This prototype is for trusted friends. Both clients use Bellwater's existing WebGL destruction model. Loose debris, particles, ongoing flames and some cast timing may vary between screens. A returning guest receives the shared world and current poses. An in-flight spell is not restored to its exact animation frame.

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

No live Patch rooms or game records are used. A production version still needs Patch room integration, visibility and host-loss handling, and tests on networks with latency and packet loss.
