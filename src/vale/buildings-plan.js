// Permanent, authored footprints in metres. A door points along local +Z.
// All landmark names form part of the save/network identity; avoid array indices.
const PI = Math.PI;
export const LOTS = [];
const lot = (site, label, style, x, z, yaw = 0, w = 8, d = 10, variant = 0, extra = {}) =>
  LOTS.push({ id: site + '/' + label, site, style, x, z, yaw, w, d, variant, ...extra });

// Bellbridge, lower market and the covered walk of Lantern Row.
const street = 0.22,
  across = Math.cos(street),
  down = Math.sin(street);
for (const [slot, name, lane, variant] of [
  [-1, 'baker', 1, 3],
  [0, 'tallow', 1, 0],
  [1, 'tailor', 1, 2],
  [-1, 'weaver', -1, 4],
  [0, 'dyer', -1, 1],
]) {
  const offset = lane > 0 ? 0 : 18.4;
  lot(
    'bellbridge',
    name,
    'merchant',
    -41 + across * slot * 9.5 + down * offset,
    -8.5 - down * slot * 9.5 + across * offset,
    street + (lane > 0 ? 0 : PI),
    8,
    10,
    variant,
    { gallery: slot === 0 },
  );
}
lot('bellbridge', 'canary', 'merchant', -40, 25, PI / 2, 8, 10, 5);
lot('bellbridge', 'ferryman', 'port', -53, 26, PI, 8, 10, 2);
lot('bellbridge', 'books', 'merchant', -63, -5, 0.22, 8, 10, 1);
lot('bellbridge', 'spicer', 'merchant', 22, 1, -PI / 2, 8, 10, 0);
lot('bellbridge', 'candle', 'merchant', 22, 11, -PI / 2, 8, 10, 2);
lot('bellbridge', 'grocer', 'merchant', 11.3, -24.95, -0.18, 8, 10, 4);
lot('bellbridge', 'eastgate', 'merchant', 21, -25, -0.18, 8, 10, 3);
lot('bellbridge', 'inn', 'merchant', 30.55, -26.86, -0.18, 8, 10, 5);
lot('bellbridge', 'leather', 'merchant', 36, -1, -2.78, 8, 10, 4);
lot('bellbridge', 'belfry', 'belfry', -42, -22, -0.3, 6, 6);

// The northern falls supply timber to Bellbridge and the docks.
lot('copper', 'sawmill', 'mill', -188.5, -177, 0, 14, 14);
lot('copper', 'foreman', 'cabin', -218, -155, 1.75, 8, 10, 0);
lot('copper', 'timber', 'cabin', -208, -136, 1.9, 8, 10, 3);

// A green court, a library around a tree and the lantern-spired hall.
lot('academy', 'great-hall', 'hall', 210, -112, -0.32, 18, 23);
lot('academy', 'library', 'library', 166, -55, 2.72, 22, 22);
lot('academy', 'scholars', 'academy', 209, -80, -PI / 2, 8, 10, 2);
lot('academy', 'fellows', 'academy', 209, -69, -PI / 2, 8, 10, 1);
lot('academy', 'rectory', 'academy', 156, -99, PI / 2, 8, 10, 4);

// Barn in the west, apiary overlooking the southern lane.
lot('cider', 'apple-barn', 'barn', -226, 33, 0.64, 13, 18);
lot('cider', 'cottage', 'farm', -213, 76, 2.75, 8, 10, 1);
lot('cider', 'press', 'farm', -190, 52, -1.15, 8, 10, 3);
lot('cider', 'apiary', 'apiary', -177, 69, -0.54, 11, 11, 0, { radius: 5.2 });

// Sea gate frames the road itself. The forecourt opens onto the wharf.
lot('saltwind', 'customs', 'gate', 166, 142, 1.3, 15, 8);
lot('saltwind', 'rigger', 'port', 174, 123, 0.4, 8, 10, 3);
lot('saltwind', 'importer', 'port', 168, 157, PI, 8, 10, 0);
lot('saltwind', 'ropewalk', 'port', 180, 160, PI, 8, 10, 1);
lot('saltwind', 'spice', 'port', 202, 133, -PI / 2, 8, 10, 2);
lot('saltwind', 'fishmonger', 'port', 202, 144, -PI / 2, 8, 10, 4);
lot('saltwind', 'shipwright', 'port', 202, 155, -PI / 2, 8, 10, 5);
lot('saltwind', 'beacon', 'beacon', 232, 199, 0.3, 6, 6, 0, { radius: 2.95 });

// Wooded cabins and two small discoveries on the road.
lot('hushwood', 'west', 'cabin', -27, -188, 0.17, 8, 10, 4);
lot('hushwood', 'north', 'cabin', -8, -196, 0.3, 8, 10, 2);
lot('hushwood', 'south', 'cabin', -21, -160, 2.5, 8, 10, 1);
lot('star', 'observatory', 'observatory', 143, -229, 0.24, 15, 15, 0, { radius: 6.95 });
lot('inn', 'taproom', 'inn', -3, 77, -0.52, 15, 11);

export function containsLot(x, z, pad = 0) {
  return LOTS.some((l) => {
    const dx = x - l.x,
      dz = z - l.z,
      s = Math.sin(l.yaw),
      c = Math.cos(l.yaw);
    return Math.abs(c * dx - s * dz) <= l.w / 2 + pad && Math.abs(s * dx + c * dz) <= l.d / 2 + pad;
  });
}
