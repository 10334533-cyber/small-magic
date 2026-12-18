// Bellwater's permanent addresses. Placement, floor levels, support groups and
// traversal hints are identical for the local game and a headless simulation.
import { createArchitecture } from './architecture.js';
import { LOTS } from './buildings-plan.js';
import { kit } from './buildings-kit.js';
import { belfry, gallery, markets, marketStall } from './buildings-market.js';
import { mill, millYard } from './buildings-mill.js';
import { gate, beacon, harbour, portDistrict } from './buildings-port.js';
import { hall, library, collegeCourt } from './buildings-academy.js';
import { barn, inn, apiary, ruralWalks } from './buildings-rural.js';
import { createHollowGarden } from './hollow-garden.js';
import { orchards } from './buildings-country.js';
import { observatory, starGarden } from './buildings-star.js';
import { forestWalk, decorateHouse } from './buildings-hushwood.js';

const landmarks = { belfry, mill, gate, beacon, hall, library, barn, inn, apiary, observatory };
const footprint = ({ x, z, w, d, yaw = 0 }) => {
  const c = Math.abs(Math.cos(yaw)),
    s = Math.abs(Math.sin(yaw));
  return { x, z, hx: (w * c + d * s) / 2, hz: (d * c + w * s) / 2 };
};
const stalls = [
  ['bellbridge', 'apples', -23.8, -11.5, 0.33, 0xbc3837],
  ['bellbridge', 'herbs', -23.5, 0.2, 2.62, 0x3d8a60],
  ['bellbridge', 'fabrics', -25.5, 6.3, 1.25, 0x4857a2],
  ['saltwind', 'fruit', 192.3, 151.3, -1.72, 0xdb622f],
  ['saltwind', 'lanterns', 191.75, 137.4, -1.39, 0x408690],
];

export function createBuildings(ctx) {
  const { world } = ctx;
  ctx.decorateHouse = decorateHouse;
  const { house } = createArchitecture(ctx);
  const lots = [],
    waterline = [],
    trees = [];
  let wheel, libraryOak;
  for (const plan of LOTS) {
    const { x, z, w, d, yaw, style } = plan;
    const y = plan.gallery ? 4.82 : style === 'gate' ? 1.66 : world.ground(x, z) + 0.16;
    const lot = { ...plan, y, doors: [], stairs: [], loot: [] };
    const construct = landmarks[style];
    if (construct) {
      world.flatten?.({ x, z, w, d, y: y - 0.16, yaw, blend: 1.6 });
      const result = construct(kit(ctx, lot), trees);
      if (style === 'mill') wheel = result;
      if (style === 'library') libraryOak = result;
      if (style === 'inn' || style === 'belfry') {
        for (const p of lot.doors) {
          world.flatten?.({ x: p.x, z: p.z, y: y - 0.16, yaw, w: 3.8, d: 2.6, blend: 1.65 });
        }
      }
    } else {
      Object.assign(lot, house(lot));
    }
    lots.push(lot);
  }
  gallery(ctx, lots);
  lots.push(...harbour(ctx, waterline));
  const footprints = lots.flatMap((lot) => [lot, ...(lot.extensions ?? [])].map(footprint));
  const exclude = (x, z, hx, hz) => footprints.push({ x, z, hx, hz });
  exclude(-198, -177, 1.74, 5.05); // wheel race
  exclude(-175, -177, 7.45, 1.57); // elevated mill chute
  exclude(-39, 0, 2.87, 5.2); // covered gallery
  exclude(176.4, 148, 4.86, 5.12); // gate steps
  exclude(-11, 82, 4, 4); // inn patio
  const fountain = collegeCourt(ctx, footprints);
  markets(ctx, footprints);
  portDistrict(ctx, footprints);
  millYard(
    ctx,
    footprints,
    lots.find((l) => l.style === 'mill'),
  );
  orchards(ctx, footprints, lots);
  forestWalk(ctx, footprints);
  ruralWalks(ctx, footprints, lots);
  starGarden(ctx, footprints, lots);
  for (const [x, z, w, d] of [
    [14.65, 5.39, 5.28, 20.47], // merchant quay
    [187, 170, 26.19, 5.75],
    [187, 188, 5.18, 40.2],
    [175.65, 181.27, 3.94, 18.15],
    [-191.45, -167.64, 8.55, 4.88], // loading dock
    [176.4, 148, 9.72, 10.24], // customs steps
  ])
    world.clearGrass?.({ x, z, w, d });
  for (const [site, name, x, z, yaw, hue] of stalls) {
    const stall = {
      site,
      id: site + '/' + name,
      style: 'stall',
      trade: name,
      x,
      z,
      y: world.ground(x, z),
      yaw,
      w: 4.1,
      d: 2.63,
      doors: [],
      stairs: [],
      loot: [],
    };
    marketStall(kit(ctx, stall), hue);
    footprints.push(footprint(stall));
  }
  const hill = ctx.hollowHill;
  if (hill && !ctx.headless && ctx.scene && ctx.air) ctx.hollowGarden = createHollowGarden(ctx, hill);
  const loot = lots.flatMap((l) => l.loot);
  return {
    lots,
    waterline,
    footprints,
    trees,
    loot,
    wheel,
    update(dt, camera) {
      ctx.roomSun?.update(dt, camera);
      hill?.update(dt, camera);
      ctx.hollowGarden?.update(dt, camera);
      wheel?.update(dt);
      libraryOak?.update();
      fountain?.update();
    },
    reset() {
      hill?.reset();
      ctx.hollowGarden?.reset();
      wheel?.reset();
      libraryOak?.reset();
      fountain?.reset();
    },
    dispose() {
      ctx.hollowGarden?.dispose();
      hill?.dispose();
      wheel?.dispose?.();
      libraryOak?.dispose();
      fountain?.dispose();
      ctx.roomSun?.dispose();
    },
    stats() {
      return { lots: lots.length, doors: lots.reduce((n, row) => n + row.doors.length, 0), loot: loot.length };
    },
  };
}
