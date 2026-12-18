# three-avbd, vendored

- Source: https://github.com/sbobyn/three-avbd at commit `cd3ce901557aa9cf4f7ede489fac385971d383ea`
  (2026-10-24; the 0.4.0 release candidate). npm `three-avbd` is published up to 0.3.0, so the block pins the
  commit by carrying the copy.
- Copied: `src/lib`, `src/avbd3d`, `src/avbd2d`, `LICENSE`, `THIRD_PARTY_NOTICES.md`, `README.md`. Local changes are listed below.
- MIT, © 2026 Steven Bobyn. Third-party parts (avbd-demo2d/3d ports, MIT © Chris Giles; box2d-lite, MIT © Erin
  Catto; three.js, MIT) are listed in `THIRD_PARTY_NOTICES.md`.
- The demo imports it through Vite aliases (`vite.config.mjs`): `three-avbd` → `src/lib/index.ts`,
  `three-avbd/advanced` → `src/lib/advanced.ts`. The build ships `LICENSE-three-avbd.txt` and
  `THIRD_PARTY_NOTICES.md` beside `index.html`.
- The demo writes weld thresholds into the solver's joint records after settling (`src/physics/structure.ts`,
  through `three-avbd/advanced`'s layout constants), and batches joint releases on a rebuild by catching the
  solver's `releaseJoints`.

## Changed

Local patches:

- `src/lib/world.ts`: `Body.poseInto(pos, p, rot, q)` (and `World.poseInto`) writes a body's position and rotation into
  arrays the caller keeps. `position` and `rotation` each make a new array every time they are read; a scene that
  reads every loose body's every frame (this one does, to draw them) was spending a fifth of its script time there
  once a few hundred bodies were loose. The numbers are the same.

- `src/avbd2d/gpu/wgsl-topology.ts`, `sortAdjacency`: a body's constraint list longer than 32 is heap sorted (O(n log n),
  in place, the same `adjKey` / `keyLess` order) instead of insertion sorted (O(n²)); shorter lists keep the insertion
  sort. Added `siftDown` for it. The sort runs one thread per body, and a body under a heap of rubble, the ground above
  all, can have thousands of contacts, so its insertion sort (millions of steps) holds up the whole step. The order is
  unchanged, so runs stay deterministic. (Patch's Brickfall found and fixed this first.) A list whose end comes before
  its start is left alone: that's a broken scan, and unsigned it would be a sort of billions, which hangs the GPU device.

- `src/lib/world.ts`, `removeBody`: every `Body` carries `jointsOn`, the count of joints that hold it (kept in
  `addJoint`, `addSpring`, `removeJoint` and where a readback finds joints broken), and the joints are gone through
  only for a body that has one. They were all copied and looked at for every body removed, so taking away a few
  hundred bodies with no joint at once, in a world of thousands of joints (the tiles of the ground under a hole,
  relaid beside a welded building), took 12 to 15 ms in one frame on a small laptop. What is removed is the same.
- `src/lib/world.ts`, `src/avbd3d/gpu/solver.ts` (Rift). With `reuseSnapshot` enabled, full-world reads
  copy body and watched joint records into one reusable staging buffer. Subset reads use the original path.
  `World.batchRemovals` groups synchronous joint removals for `releaseJoints`. Never insert new joints or step
  the solver inside the callback. The joint watch check also avoids copying the joint set each step.
  During batch rewrites the solver packs each body before requesting the next, so plain boxes
  can share one temporary Rigid. Appends, hulls and spheres keep separate records. The sandbox
  uses `commitEdits()` at load time to flush sleeping buildings without stepping. For byte-level
  parity and gapped weld uploads run `node --experimental-transform-types tools/rift-pack.mjs`.

- Debris settling. In `src/avbd3d/gpu/solver.ts` a change between fixed and moving bodies
  updates the fine grid from current moving radii. Only radius or joint edits invalidate
  the large-body and collision-exclusion upload. In `src/lib/world.ts`, pooled reads
  still test both break flags immediately. Force and bend are decoded on demand or at
  detachment. Two CPU arrays keep the previous joint records readable while the next
  snapshot is pending. Run `node --experimental-transform-types tools/debris-parity.mjs`
  from the game root to compare with the full calculations.
