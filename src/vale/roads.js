import { roadKit } from './roads-kit.js';
import { crossings } from './roads-bridges.js';
import { waysides } from './roads-details.js';
import { waypoints } from './roads-signs.js';
import { cartTracks, pathStones } from './roads-verge.js';

const views = {
  road: { x: -141.35, z: 119.5, yaw: 0.81, pitch: 0.084 },
  ford: { x: -68.35, z: 165.8, yaw: 2.12, pitch: 0.121 },
  coast: { x: 21.6, z: 181.25, yaw: 1.716, pitch: 0.081 },
};

export function createRoads(ctx) {
  const verges = cartTracks(ctx.world);
  const kit = roadKit(ctx);
  const bridges = crossings(kit);
  waysides(kit);
  const paint = waypoints(ctx, kit);
  const stones = pathStones(ctx, verges);
  const { trees, footprints, pilings, count: fixtures } = kit;
  const labels = kit.labels.length;
  return {
    bridges,
    footprints,
    pilings,
    trees,
    views,
    update(dt, camera) {
      paint?.update(dt, camera);
      stones?.update(dt, camera);
    },
    dispose() {
      paint?.dispose();
      stones?.dispose();
    },
    stats: () => ({ bridges: bridges.length, fixtures, labels, pilings: pilings.length, trees: trees.length }),
  };
}
