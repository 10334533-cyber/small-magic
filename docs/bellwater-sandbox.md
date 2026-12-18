# Bellwater in the local Small Magic sandbox

Bellwater uses the 2.17.38 sandbox's spellbook, player, practice wizard, camera and destruction solver. The map selection in `src/vale/layout.js` applies to Sandbox. The title screen can launch either map. This checkout does not make Bellwater a multiplayer arena or boss map.

## Play from a prepared checkout

The build needs the local assets listed in [MISSING_ASSETS.md](../MISSING_ASSETS.md), including the character animations and recordings. Keep the generated game, test kits and licensed assets private.

```powershell
node build.mjs --check-assets
node build.mjs
node tools/bellwater-launch.mjs --self-test
node tools/bellwater-launch.mjs
```

The Windows launcher checks an existing server on port 5567 before trying to start another one. For other platforms or a separate preview, run `node tools/serve.mjs dist 5564` and open [Bellwater](http://127.0.0.1:5564/?sandbox) or [Classic Meadow](http://127.0.0.1:5564/?sandbox&map=meadow).

- **M** or **P → Map** opens the illustrated map. Choose one of the eight destinations to travel. Press Xbox X or PlayStation Square to open it during play. Use the D-pad or left stick to move, A or Cross to choose, and B or Circle to go back. The spellbook retains its own shortcuts. Travel within Bellwater keeps damage in place. Changing maps reloads the sandbox after confirmation.
- **R** resets the current world. **Tab** opens the spellbook. **F3** in Bellwater shows frame timing, draw calls, resolution and physics.
- Set `&q=low`, `&q=medium` or `&q=high` to pin quality for a comparison. Leave the parameter out when testing Auto.

The title uses an in-game capture of Bellbridge. The title track preloads during the loading screen when sound and music are enabled. If the browser blocks autoplay, playback waits for a gesture. Choosing Sandbox carries the track and its position through loading, then fades into wind at world readiness. Opening the Sandbox URL directly skips the title score. Sound is controlled in Settings.

The travel chart combines the ground heights and tree positions from a fresh Bellwater world with hand-drawn landmarks, roads, bridges and shorelines. Run `node tools/bellwater-atlas.mjs` against a current build to print the WebP after a layout change, then rebuild. It costs no terrain sampling during play. The shading is part of the print to keep edges stable at fractional display scaling. The player arrow and distances use the current coordinates. The selectable labels are offset from their landing points for readability. If the image cannot load, the game draws the procedural chart.

## What changes with quality

Auto tests the current scene again at launch and when selected in Settings. It ignores the previous automatic choice on the title and in Sandbox. The starting tier is conservative for devices with little reported memory or known integrated graphics. A slow first measurement gets a retry. If the whole launch was busy, Auto can try High once more while the title or starting cover is still visible, provided the lower tier has ample headroom. Starting a game or choosing a preset cancels that check. Hidden tabs defer the initial measurement. A manual choice takes priority.

Bellwater limits the number of pixels in the 3D scene independently of the browser interface. At 16∶9, manual High can use the full panel up to 3840 × 2160. Auto starts High at up to 2560 × 1440 and tries the full drawing buffer only if the measured frame cost leaves room. It times that buffer before accepting it. During the initial adjustment period, sustained slow frames shed those extra pixels before reducing High detail. The Medium and Low caps remain 1920 × 1080 and 1600 × 900. The preset’s scale and device pixel ratio can reduce the rendered size further. `&native` uses the original Meadow pixel ratio for diagnostics. Read the actual drawing buffer size in the results.

When quality changes, terrain, vegetation, building detail, shadows, postprocessing and solver settings adapt. The water grid keeps its initial tessellation. During play the previous water shader stays visible until the next shader is ready. The building material uses a shared uniform for fine detail.

When scenery shadows update every second or third frame, a separate 192 × 192 depth tile follows the local wizard every frame. The tile uses the original animated skeleton. High keeps the full scene shadow pass. Test all three tiers on the bare path at Bellbridge and switch between first and third person.

## First cast

During one of the existing loading frames, `drawFirstView` draws the scenery marked with `userData.primeOnLoad`. Purple's field of view can otherwise reveal the Hollow Inn earthwork and its flowers together with the Copper Falls spillway on the same frame. Linking the shader alone leaves first-draw work on some drivers. The warmup restores frustum culling before Auto measures the scene. Purple's effects also need to draw after the idle update clears them.

For a repeatable check, start a fresh browser at Bellbridge, aim across the merchant buildings and cast Explosion, reset and cast Purple. At Medium, look for the first draw of each WebGL program during charge, launch and impact. Compare startup time, GPU time around launch, and the slowest second of the cast separately. A lower launch cost alone does not establish a higher sustained frame rate.

## Where destruction lives

- The finalized building layout feeds `src/vale/physics-plan.js`. The plan maps 5,616 structural pieces onto the sandbox's native physics. Of these, 5,589 can move. Some non-box shapes use simplified solver bounds.
- `src/vale/native-ruin-pose.js`, `physics-skin.js` and `physics-collision.js` keep building decoration and collision aligned with the same rigid bodies. Rewind and reset also have to restore cut faces, fallen trees, terrain and water.
- `src/time.js` tracks changed cells, grove poses and structural history. Bellwater establishes its new baseline during the reset cooldown so a quick cast can still be undone.
- `src/purple-path.js` requests up to three future terrain sections from a worker. Missing or late results use the same synchronous calculation. `&syncPurple` forces that path for verification.
- Without WebGPU, `src/vale/sandbox-fallback.js` supports collisions, spell damage, terrain edits and rewind. Cuts detach whole sections and loose fragments are visual. The game identifies this mode. Do not compare its cost directly to full WebGPU physics.

## Reproduce the comparison

Use an unchanged build of the original 2.17.38 sandbox as the control. The Classic Meadow menu option shares code with Bellwater, including the newer Auto logic. Serve the control on 5566 and the candidate on 5564, each on loopback. The browser tests use Chrome and Playwright Core.

```powershell
node tools/sandbox-bench.mjs --ports=5566,5564 --grade=high --size=1920x1080 --dpr=1 --phases=idle,walk,explosion,purple --seconds=5 --runs=3 --out=shots/high.json
node tools/sandbox-bench.mjs --ports=5564,5566 --grade=low --size=1920x1080 --dpr=1 --cpu=3 --phases=idle,walk,explosion,purple --seconds=5 --runs=3 --out=shots/low3x.json
```

These are live frame-loop measurements. Each run reverses the previous order. The same spell gestures face different buildings, so broken weld counts vary. Compare the median average FPS, slowest sliding second, p95 frame interval, individual stalls, actual resolution and physics mode. CPU throttling leaves the desktop GPU in place.

## Regression checks

The following examples assume the candidate is running on 5564. The spell runner uses deterministic steps for functional checks, so its duration is unsuitable for FPS comparisons.

```powershell
node tools/sandbox-spells.mjs --url http://127.0.0.1:5564/ --tier high --gpu normal --group all --interrupt --rewind --report shots/native.json
node tools/sandbox-spells.mjs --url http://127.0.0.1:5564/ --tier low --gpu degraded --group all --interrupt --rewind --report shots/fallback.json
node tools/sandbox-menu-check.mjs 5564
node tools/sandbox-auto-check.mjs --port=5564 --mode=burst
node tools/sandbox-auto-check.mjs --port=5564 --mode=busy
node tools/vale-physics-plan-check.mjs --world
node tools/vale-physics-collision.mjs --world
node tools/vale-physics-skin-map.mjs --flight --cull
node tools/vale-sandbox-fallback.mjs --map
node tools/vale-terrain-native.mjs --large
node tools/vale-water-native.mjs
node tools/vale-line-check.mjs
node --experimental-transform-types tools/vale-native-physics-check.mjs --plan --high
```

The quality runner also supports `busy`, `quiet`, `small`, `medium`, `manual`, `hidden` and `display`. The display check cycles the Settings menu at 2× pixel density and injects an expensive 4K probe. Burst delays the first ten GPU probe reads. Busy keeps the delay through launch, then removes it for the menu retry.

Use `node tools/sandbox-bench.mjs --ports=5567 --grade=low --phases=districts --cpu=3 --size=1600x900 --out=shots/districts.json` for a short walking pass in each of the eight districts. Chromium slows down the main thread for this test. The physical GPU stays the same.
