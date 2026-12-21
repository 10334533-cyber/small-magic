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

- Start with Purple and Red, then try casting at the same time. The remaining spells are Vermilion, Explosion, Fire, Frost, Wind, Growth and Zenith. Time and solo loadouts are unavailable here. The saved solo spell bar stays intact.
- Press **M** to travel independently. A gold diamond marks your friend. The host can copy the invite again from **P**. The session keeps running while a menu is open.
- The host can press **R** to restore the world. Refreshing the guest restores structural and terrain changes from the host. Reloading the host starts a new world. This is free play with no player damage, rankings or boss fights.

## Implementation and verification

The playtest uses two separate local seat keys. A shared session begins after both players enter. The players send 20 movement samples per second plus changes in cast input. Each browser renders the other wizard and runs a second instance of the game's spell controllers. The host decides structural damage, fallen trees, terrain edits and surface marks. Both clients use Bellwater's existing WebGL destruction model. Loose debris, particles, ongoing flames and some cast timing may vary between screens. A returning guest receives the shared world and current poses. An in-flight spell is not restored to its exact animation frame.

Run `node --test tools/friends-caster-test.mjs tools/friends-world-test.mjs` for controller and world tests. For a browser test, set `FRIEND_HOST` and `FRIEND_GUEST` to the current local URLs, leave both seats free, set `FRIEND_RECONNECT=1`, and run `node tools/friends-check.mjs`. Optionally set `FRIEND_QA` to a directory outside the repository for screenshots. The test uses isolated Chrome pages and simulated pointer lock.

No live Patch rooms or game records are used. A production version still needs Patch room integration, visibility and host-loss handling, and tests on networks with latency and packet loss.
