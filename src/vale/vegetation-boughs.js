// Overhanging limbs on established trees. Planting, cover, harvest volumes
// and the IDs sent over the wire belong to the original grove. A position
// pair here selects a living tree, never a point at which to plant one.
//
// [trunk x, z, tip offset x, z, height scale, lateral spread]
const limbs = [
  // Hollow Inn. A saddle high above the turf, extending over each eave.
  [-4.56, 74.48, 6.73, 6.34, 1.035, 1.16],
  [-4.56, 74.48, -7.81, -3.83, 1.09, 0.81],
  // Copper. Follow the outside curve of the bank, clear of the wheel.
  [-214.23, -169.86, 5.7, 1.62, 1.15, 0.94],
  // Orchard Road, crossing and the wind-shaped crown above the coast.
  [-135.4, 118.6, -2.83, 5.57, 1.16, 0.83],
  [-67.93, 152.2, 4.96, 5.43, 1.17, 0.96],
  [38.8, 172.2, 2.37, 5.58, 1.2, 0.76],
  // Apples along Star's southern wall. Keep the inner path open.
  [149, -202, -1.48, -4.12, 1.26, 0.79],
  [142, -208, 3.19, 1.86, 1.25, 0.95],
  // Lanes from the press and the apiary.
  [-223.83, 69.93, -2.76, -2.71, 1.19, 0.95],
  [-192.23, 95.1, 1.44, -3.77, 1.22, 0.8],
  // Hushwood approaches, Bellbridge north gate and two upland bends.
  [2.33, -183.11, -4.83, -1.23, 1.13, 0.95],
  [8.65, -139.12, 4.96, -2.52, 1.07, 1.1],
  [-58.17, -22.54, -1.72, -5.42, 1.14, 0.91],
  [-129.55, -139.8, -2.17, -5.7, 1.06, 1],
  [105.57, -164.95, -3.52, 4.58, 1.11, 1.2],
  // Layered pine shelves over the sunward bank of the timber crossing,
  // then a second broken fan shading the path to the trail guide.
  [-35.92, -182.26, 5.45, 0.94, 1.21, 0.84],
  [-36.32, -174.27, 5.52, 1.76, 1.2, 1.12],
  [-36.32, -174.27, 5.58, 4.18, 1.62, 1.17],
  [-32.53, -160.33, 4.12, -2.77, 1.35, 1.1],
  [-32.53, -160.33, 0.8, -5.29, 1.57, 1.31],
  [-30.11, -151.95, 3.75, -2.32, 1.16, 1.22],
  [-19, -205.11, 3.69, 3.04, 1.25, 0.94],
];

const key = (x, z) => Math.round(x * 100) * 100000 + Math.round(z * 100);

export function planBoughs(models) {
  // Key by position, not by ordinal. A layout change that removes a tree
  // should remove its limbs, not assign them to the next available owner.
  const roots = new Map();
  for (const m of models) {
    if (m.tree && m.kind !== 'poplar') roots.set(key(m.x, m.z), m);
  }
  const branches = [];
  for (const [x, z, dx, dz, lift, width] of limbs) {
    const owner = roots.get(key(x, z));
    if (!owner) continue;
    branches.push({
      owner,
      kind: owner.kind === 'pine' ? 'whorl' : 'bough',
      yaw: Math.atan2(-dz, dx),
      reach: Math.hypot(dx, dz),
      height: lift * owner.h,
      width,
      batch: null,
      slot: 0,
    });
  }
  return branches;
}
