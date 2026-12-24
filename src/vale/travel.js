import { Vector3 } from 'three';
import { SITES, SOUTH } from './layout.js';
import { createPlacement } from './gameplay.js';

// Optional links from the concept sheet place the player on foot near its
// camera. Explore alone honours them. Match placement and ordinary map
// travel continue to use the standard town arrivals below.
export const studies = {
  merchant: { site:'bellbridge', x:-10.8, z:20.84, yaw:2.45, pitch:.01 },
  lantern: { site:'bellbridge', x:-49.7, z:3.1, yaw:1.78, pitch:.01 },
  cataract: { site:'copper', x:-207.98, z:-157, yaw:2.71, pitch:-.04 },
  college: { site:'academy', x:182.72, z:-85.4, yaw:2.36, pitch:-.12 },
  library: { site:'academy', x:166.65, z:-60.11, yaw:-.08, pitch:-.10 },
  orchard: { site:'cider', x:-219.63, z:54.34, yaw:3.06, pitch:-.04 },
  honeyfields: { site:'cider', x:-183.09, z:83.03, yaw:3.02, pitch:-.05 },
  customs: { site:'saltwind', x:147.71, z:134.84, yaw:1.19, pitch:-.04 },
  quarter: { site:'saltwind', x:165.18, z:167.43, yaw:1.23, pitch:-.055 },
  footbridge: { site:'hushwood', x:-14, z:-177.53, yaw:-2.61, pitch:.02 },
  observatory: { site:'star', x:149.02, z:-207.42, yaw:-2.62, pitch:-.08 },
  tavern: { site:'inn', x:-14.72, z:87.06, yaw:2.03, pitch:.03 },
  grocer: { site:'bellbridge', x:-7, z:-10, yaw:2.313, pitch:-.193 },
  timber: { site:'copper', x:-182.57, z:-166.3, yaw:2.368, pitch:.158 },
  cloister: { site:'academy', x:175.5, z:-99.9, yaw:2.381, pitch:-.37 },
  // Additional exterior stops. Starting height is sampled on arrival.
  hill: { site:'inn', x:-10.874, z:53.751, yaw:0.314, pitch:-0.064 },
  arch: { site:'inn', x:8.428, z:57.04, yaw:-0.52, pitch:-0.111 },
  table: { site:'inn', x:-22.193, z:90.497, yaw:2.193, pitch:-0.007 },
  taphouse: { site:'inn', x:-14.428, z:96.96, yaw:2.622, pitch:-0.006 },
  swift: { site:'cider', x:-133.854, z:12.982, yaw:-1.812, pitch:-0.263 },
  tide: { site:'coast', x:81.165, z:141.101, yaw:2.634, pitch:-0.255 },
  roadstead: { site:'coast', x:-23, z:253, yaw:0.096, pitch:-0.037 },
  chart: { site:'star', x:114, z:-221, yaw:1.338, pitch:-0.354 },
  ribbon: { site:'star', x:98, z:-221, yaw:1.426, pitch:-0.38 },
  skep: { site:'cider', x:-179.193, z:78.96, yaw:1.604, pitch:0.117 },
  cabin: { site:'hushwood', x:-3.57, z:-183.9, yaw:-2.77, pitch:-0.104 },
  pier: { site:'hushwood', x:-12.1, z:-177.86, yaw:-2.014, pitch:-0.073 },
  // The roadside stops share the same obstruction checks as town arrivals.
  windpump: { site:'cider', x:-194.8, z:-18.05, yaw:2.606, pitch:-0.177 },
  kite: { site:'coast', x:129.7, z:48.95, yaw:1.15, pitch:-0.395 },
  sailcloth: { site:'academy', x:180.188, z:28.171, yaw:-2.208, pitch:0.248 },
  espalier: { site:'road', x:-258.569, z:112.668, yaw:2.5, pitch:0.256 },
  butterflies: { site:'cider', x:-218.736, z:53.587, yaw:-2.533, pitch:0.304 },
  wildflowers: { site:'inn', x:-14.4, z:93.18, yaw:-3.08, pitch:0.3 },
};

// On-foot viewpoints for interiors and decking over the water. Heights are the intact
// walking surfaces in metres. A missing floor must fail closed, especially
// at the library gallery and the barn loft above otherwise walkable floors.
export const roomStudies = {
  'visit-mill': { site:'copper', x:-187.96, z:-175.2, y:21.779, yaw:-1.9, pitch:-0.11 },
  'visit-hall': { site:'academy', x:207.9, z:-104.9, y:16.232, yaw:2.86, pitch:-0.196 },
  'visit-oak': { site:'academy', x:162.5, z:-61.75, y:15.75, yaw:0.52, pitch:-0.143 },
  'visit-stacks': { site:'academy', x:156.276, z:-53.222, y:19.95, yaw:2.93, pitch:0.015 },
  'visit-gate': { site:'saltwind', x:163.424, z:140.634, y:1.66, yaw:1.962, pitch:-0.11 },
  'visit-jetty': { site:'saltwind', x:187, z:177.7, y:1.71, yaw:0, pitch:.114 },
  'visit-ship': { site:'saltwind', x:195.839, z:201.572, y:1.72, yaw:-2.867, pitch:-0.01 },
  'visit-orrery': { site:'star', x:143.4, z:-224.4, y:37.012, yaw:-3.04, pitch:-0.12 },
  'visit-bar': { site:'inn', x:-5.726, z:73.71, y:5.84, yaw:2.73, pitch:0.06 },
  'visit-honey': { site:'cider', x:-175.971, z:69.25, y:9.274, yaw:0.612, pitch:0.055 },
  'visit-barn': { site:'cider', x:-223.44, z:36.8, y:9.067, yaw:-2.53, pitch:-0.09 },
  'visit-loft': { site:'cider', x:-229.991, z:29.8, y:13.117, yaw:2.8, pitch:0.12 },
  'visit-tower': { site:'bellbridge', x:-40.498, z:-24.116, y:6.546, yaw:-1.153, pitch:-0.08 },
  'visit-notices': { site:'bellbridge', x:-43.502, z:-19.884, y:6.546, yaw:1.989, pitch:-0.063 },
};

// Start at street level, close enough to read the landmarks but in playable space.
// The conditions below use live collision, so these spots also work after a siege.
export function setupTravel(ctx) {
  const { world, walker, roads } = ctx;
  const {surface} = createPlacement(world);
  const arrivals = {
    bellbridge: [-14, -9, 1.65], copper: [-208, -152, 2.55],
    academy: [181, -79, 2.35], cider: [-201, 66, -2.6],
    saltwind: [147, 134.56, 1.21], hushwood: [-11, -173, -2.55],
    star: [151, -209, -2.76], inn: [-17, 95, 2.48],
  };
  const up = new Vector3(0,1,0), test = new Vector3();
  function clear(x,z,y) {
    if (!Number.isFinite(y) || y < world.waterAt(x,z) - .18) return false;
    test.set(x,y,z);
    world.blockers?.(test);
    if (Math.hypot(test.x-x,test.z-z) > .02) return false;
    if (world.stoneRay?.(test.set(x,y+.15,z),up,1.95) != null) return false;
    for (const obj of world.nearColliders?.(x,z) ?? []) {
      if (obj && !obj.tree?.down && (obj.x-x)**2+(obj.z-z)**2 < (obj.r+.45)**2) return false;
    }
    return true;
  }
  function arrive(site, x, y, z, yaw, pitch = .035) {
    ctx.onTravel?.();
    ctx.site = site;
    walker.place(x,z,yaw);
    walker.feet.y = y;
    walker.pitch = pitch;
    walker.hang = false;
    walker.air = walker.asked = walker.landed = 0;
    ctx.afterTravel?.();
    return true;
  }

  // Keep enough room behind the wizard for the full shoulder camera.
  // Face the street counter downstairs, and the far wall in a cottage or loft.
  // If this storey is gone or obstructed, keep the usual street arrival.
  function visitRoom(site, view) {
    if (Object.hasOwn(roomStudies,view)) {
      const stop = roomStudies[view];
      if (stop.site !== site) return false;
      const {x,y,z,yaw,pitch} = stop;
      const floor = world.walk(x,z,y);
      if (Math.abs(floor-y) > .10 || !clear(x,z,floor)) return false;
      return arrive(site,x,floor,z,yaw,pitch);
    }
    const parts = /^(house|upstairs)-([a-z]+)$/.exec(view);
    if (!parts) return false;
    const lot = ctx.buildings?.lots.find(l => l.id === site + '/' + parts[2]);
    const loft = parts[1] === 'upstairs';
    if (!lot?.trade || lot.w !== 8 || lot.d !== 10 || (loft && !lot.stairs?.length)) return false;
    const side = lot.variant % 2 ? -1 : 1;
    const c = Math.cos(lot.yaw), s = Math.sin(lot.yaw);
    const shop = !loft && lot.stairs.length > 0;
    const u = side * (loft ? .30 : .15), v = shop ? -.36 : .43;
    const x = lot.x + c*u + s*v, z = lot.z - s*u + c*v;
    const level = lot.y + (loft ? 3.6 : 0);
    const floor = world.walk(x,z,level);
    if (Math.abs(floor-level) > .06 || !clear(x,z,floor)) return false;
    const yaw = shop ? -.26*side : Math.PI+side*(loft ? .195 : .12);
    return arrive(site,x,floor,z,lot.yaw+yaw,.065);
  }

  ctx.travel = (id, view) => {
    if (ctx.friends?.spar?.dead || ctx.friends?.spar?.bound) return false;
    const site = Object.hasOwn(SITES,id) ? SITES[id] : Object.hasOwn(SOUTH,id) && SOUTH[id];
    if (!site) return false;
    if (ctx.explore && view && visitRoom(id, view)) return true;
    const [x,z,yaw] = arrivals[id] ?? [site.x, site.z, Math.PI];
    const study = ctx.explore && Object.hasOwn(studies, view) && studies[view];
    const eye = study && study.site === id ? study : (roads?.views?.[id] ?? {x,z,yaw});
    for (let i=0; i<160; ++i) {
      const r = i ? .75 * Math.sqrt(i) : 0, a = 2.39996323*i;
      const x = eye.x+r*Math.cos(a), z = eye.z+r*Math.sin(a);
      // The dry playable surface can be several metres above a river bed.
      const y = world.walk(x,z,surface(x,z).y);
      if (!clear(x,z,y)) continue;
      return arrive(id,x,y,z,eye.yaw,eye.pitch ?? .035);
    }
    return false;
  };
}
