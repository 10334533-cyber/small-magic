import { Color, DoubleSide, IcosahedronGeometry, InstancedMesh, Matrix4, Vector3 } from 'three';
import { shadowed } from '../air.js';
import { ROADS } from './layout.js';
import { pathAt } from './terrain.js';
import { fieldFlowers, oatGrass } from './roads-flowers.js';

// Repaint the unworn grass in tValePaving.g only. The terrain, the road
// marked in tKind and the clear width of each turning stay unchanged.
export function cartTracks(world) {
  if (!world.regrowPath) return;
  // The Saltwind–Cider Hill line runs east to west. Select the branches
  // by junction coordinate so adding points along a bend keeps the ruts.
  const south = (from, to) => ROADS[2].filter(([x]) => x >= from && x <= to).reverse();
  const orchard = [],
    ford = [],
    brook = [];
  track(world, south(-188, -70), 'orchard', orchard);
  // Only the last leg of the orchard loop carries carts. Filtering by x
  // would also join the village to this leg, across the fields.
  track(world, ROADS[10].slice(2), 'loop');
  track(world, south(-42, -18), 'ford', ford);
  track(world, ROADS[5].slice(-3).reverse(), 'inn', ford);
  track(world, ROADS[11].slice(0, 2), 'brook', brook);
  shoulder(world, south(-18, 78));
  // A few wisps just short of the bridge. Keep the deck itself bare.
  for (const side of [-1, 1]) {
    for (const x of [-68.6, -67.18, -66.4, -65.87]) {
      brook.push([x + side * 0.68, 152 - (x + 56) * 0.357 + side * 1.86, 0.343, 0.386, side]);
    }
  }
  return [orchard, ford, brook];
}

function ease(start, end, value) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

// The orchard carts keep going through the gate. Only their right wheel
// cuts across the grass at the turn to the press. On the busier roads up
// to the inn there's no continuous green centre, just a ragged shoulder.
function track(world, points, route, accents) {
  const orchard = route === 'orchard',
    loop = route === 'loop';
  let distance = 0,
    gate = 0,
    total = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i],
      [ax, az] = points[i - 1];
    total += Math.hypot(x - ax, z - az);
    if (x === -138 && z === 123) gate = total;
  }
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [bx, bz] = points[i];
    const yaw = -Math.atan2(bz - z, bx - x);
    const length = Math.hypot(bx - x, bz - z);
    const pieces = Math.ceil(length / 0.93);
    const span = length / pieces;
    const dx = (bx - x) / length,
      dz = (bz - z) / length;
    for (let j = 0; j < pieces; j++) {
      const t = span * (j + 0.5),
        along = distance + t,
        l = along - gate;
      const fade = ease(1.85, 6.7, Math.min(along, total - along));
      if (fade <= 0) continue;
      // A broad S with a small secondary wobble. Carry the same deflection
      // into both margins, so neither wheel mark pinches shut on a bend.
      const drift = 0.327 * Math.cos(0.249 * l + 0.41) + 0.046 * Math.sin(0.47 * l + 1.32);
      const cart = orchard || loop;
      const wear = cart
        ? 0.49 + 0.28 * Math.sin(l * 0.49) + 0.19 * Math.cos(l * 0.85)
        : 0.485 + 0.268 * Math.cos(0.337 * l + (route === 'inn' ? 0.7 : 2.91)) + 0.096 * Math.sin(0.854 * l);
      const nearby = orchard ? l > -14 && l < 25 : along < 23;
      if (cart || wear > 0.2) {
        const turn = orchard ? 1 - ease(0.15, 5.8, Math.abs(l + 1.2)) : 0;
        const cx = x + t * dx - drift * dz,
          cz = z + t * dz + drift * dx;
        world.regrowPath({
          x: cx,
          z: cz,
          w: span * 1.07,
          d: cart ? (0.235 + 0.156 * wear) * (1 - 0.43 * turn) : 0.245,
          yaw,
          strength: fade * (cart ? 0.744 + 0.096 * wear - 0.131 * turn : 0.514 * ease(0.2, 0.69, wear)),
          blend: cart ? 0.607 : 0.546,
        });
        if (orchard && nearby && wear > 0.19) accents.push([cx, cz, yaw, 0.171 + 0.176 * wear - 0.04 * turn, 0]);
      }
      if (loop) continue;
      for (const side of [-1, 1]) {
        const mouth = orchard && side > 0 ? ease(1.8, 7.55, Math.abs(l + 1.36)) : 1;
        if (mouth === 0) continue;
        // The hedge is clipped more regularly around the gate.
        const rough = orchard ? 0.33 + 0.67 * ease(1.56, 9.62, Math.abs(l)) : 1;
        const wave = 0.5 + rough * (0.337 * Math.cos(0.645 * l + side * 2.07) + 0.155 * Math.sin(1.296 * l + side));
        const radius =
          (orchard ? 2.135 : 2.018) + 0.09 * rough * Math.sin(l * 0.67 + side) - 0.173 * wave + 0.154 * (1 - mouth);
        const offset = 0.84 * drift + side * radius;
        const sx = x + t * dx - offset * dz,
          sz = z + t * dz + offset * dx;
        world.regrowPath({
          x: sx,
          z: sz,
          yaw: yaw + 0.181 * rough * Math.cos(l * 1.5 + side),
          w: span * (0.84 + 0.72 * wave),
          d: 0.235 + 0.2 * wave,
          strength: fade * mouth * (0.44 + 0.398 * wave),
          blend: 0.534,
        });
        if (nearby && fade * mouth > 0.53 && wave > 0.28)
          accents.push([sx + side * 0.156 * dz, sz - side * 0.156 * dx, yaw, 0.261 + 0.183 * wave, side]);
      }
    }
    distance += length;
  }
}

// Grow small, irregular tufts on the verges. Keep the crossroads and
// the bridge mouths bare.
function shoulder(world, points) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [bx, bz] = points[i];
    const yaw = -Math.atan2(bz - z, bx - x);
    const length = Math.hypot(bx - x, bz - z);
    for (const side of [-1, 1]) {
      for (let t = 2.7 + side * 0.46; t < length - 2; t += 2.41 + 0.92 * Math.sin(t + z)) {
        const offset = side * (2.295 + 0.212 * Math.sin(0.53 * t + x));
        const tuft = 0.5 + 0.5 * Math.cos(x + z + side * t);
        world.regrowPath({
          x: x + t * Math.cos(yaw) + offset * Math.sin(yaw),
          z: z - t * Math.sin(yaw) + offset * Math.cos(yaw),
          yaw: yaw + 0.224 * Math.cos(t + z),
          w: 0.34 + 1.21 * tuft,
          d: 0.463 + 0.422 * tuft,
          strength: 0.42 + 0.41 * tuft,
          blend: 0.371,
        });
      }
    }
  }
}

// Five local patches of flint and broken stone. The last number is the
// radius of the largest chip, not the extent of an obstruction.
const BANKS = [
  // Orchard
  [
    [-143.42, 121.09, 0.14],
    [-143.1, 116.42, 0.09],
    [-141.3, 117.61, 0.18],
    [-139.87, 119.1, 0.13],
    [-136.08, 121.68, 0.13],
    [-134.53, 123.37, 0.09],
    [-133.03, 125.26, 0.12],
    [-136.07, 128.21, 0.15],
    [-130.39, 127.86, 0.13],
    [-130.85, 133.6, 0.16],
    [-125, 134.14, 0.11],
    [-123.14, 141.19, 0.17],
    [-118.81, 138.5, 0.15],
    [-111.16, 142.17, 0.16],
  ],
  // Inn brook and ford
  [
    [-67.7, 157.83, 0.1],
    [-64.52, 153.03, 0.14],
    [-63.14, 156.95, 0.29],
    [-60.6, 157.4, 0.18],
    [-58.26, 158.04, 0.32],
    [-56.76, 160.18, 0.22],
    [-49.92, 152.1, 0.27],
    [-47.96, 146.98, 0.21],
    [-45.16, 150.28, 0.13],
    [-65.21, 167.47, 0.16],
    [-62.53, 165.26, 0.13],
    [-59.53, 170.99, 0.12],
    [-55.21, 169.34, 0.15],
    [-53.28, 175.02, 0.22],
    [-47.68, 172.03, 0.27],
    [-57.51, 157.42, 0.28],
    [-56.92, 158.06, 0.19],
    [-50.85, 155.37, 0.29],
    [-50.24, 156.84, 0.24],
    [-49.99, 156.99, 0.16],
    [-49.81, 157.44, 0.11],
    [-49.73, 157.98, 0.155],
    [-49.24, 158.88, 0.23],
    [-49.13, 159.38, 0.155],
    [-48.93, 159.57, 0.263],
    [-48.65, 160.32, 0.127],
    [-47.66, 162.9, 0.207],
    [-47.4, 163.37, 0.266],
    [-47.14, 163.8, 0.17],
    [-46.92, 164.1, 0.24],
    [-47.36, 164.42, 0.245],
    [-47.21, 164.89, 0.133],
    [-47.06, 166.6, 0.22],
    [-47.81, 171.58, 0.269],
  ],
  // Crest, fallen tower and coastal path
  [
    [17.95, 178.94, 0.13],
    [22.86, 178.55, 0.443],
    [23.14, 178.84, 0.21],
    [22.21, 182.93, 0.12],
    [29.26, 183.23, 0.29],
    [30.72, 178.79, 0.15],
    [32.16, 182.91, 0.13],
    [36.4, 178.8, 0.18],
    [37.05, 182.96, 0.28],
    [39.11, 181.56, 0.16],
    [44.39, 173.26, 0.29],
    [27.24, 174.02, 0.28],
    [28.35, 175.7, 0.22],
    [22.3, 178.6, 0.17],
    [23.92, 178.16, 0.29],
    [24.16, 178.31, 0.228],
    [26.46, 173.4, 0.262],
    [30.2, 174.36, 0.296],
    [47.41, 170.99, 0.218],
    [48.39, 170.61, 0.131],
    [56.83, 169.49, 0.249],
    [61.94, 158.07, 0.186],
  ],
  // Bellbridge riverbank
  [
    [-11.86, -11.29, 0.29],
    [-11.48, -3.55, 0.28],
    [-13.81, -13.7, 0.14],
    [-12.02, -14.51, 0.11],
    [-9.82, -13.76, 0.19],
    [-10.71, -2.08, 0.15],
    [-11.76, 1.24, 0.16],
  ],
  // Saltwind
  [
    [72.31, 153.22, 0.286],
    [78.26, 140.13, 0.187],
    [80.97, 143.63, 0.228],
    [84.24, 141.79, 0.17],
    [96.69, 128.91, 0.154],
    [97.15, 128.56, 0.217],
    [123.55, 127.51, 0.15],
    [125.48, 123.17, 0.17],
    [124.45, 122.73, 0.18],
    [120.49, 127.35, 0.15],
    [118.54, 123.19, 0.16],
    [109.2, 126.78, 0.12],
    [111.64, 122.97, 0.19],
  ],
  // Shallow exposed ledges on the seaward slope below the old coast road.
  [
    [96.7, 194.19, 0.79],
    [98.02, 192.33, 0.91],
    [98.47, 191.27, 0.71],
    [101.97, 184.61, 0.94],
    [102.6, 183.63, 0.68],
    [103.12, 182.91, 0.74],
    [106.36, 180.9, 0.82],
    [108.09, 180.26, 1.09],
    [109.47, 179.94, 0.69],
    [112.71, 179.06, 0.64],
    [114.1, 178.11, 0.93],
    [115.29, 177.37, 0.66],
    [119.5, 175.73, 1.12],
    [121.02, 175.24, 0.78],
    [124.74, 173.03, 1.05],
    [125.8, 172.84, 0.76],
    [128.26, 171.64, 0.73],
  ],
];

// Both the flowering plants and the flint ride the ground texture. Sink
// them into the soil before a crater wall can leave them hanging. The
// original terrain brings them back without a CPU listener on every dig.
function stoneMaterial(air) {
  const vary = 'varying vec3 vChipWorld; varying vec4 vChip;';
  return shadowed(air, {
    key: 'vale-road-verges',
    side: DoubleSide,
    vertexPars: vary,
    fragmentPars: vary,
    vertex: `
      vec3 centre = instanceMatrix[3].xyz;
      vec4 ground = texture2D(tHeight, mapUv(centre.xz));
      float intact = (1.0 - smoothstep(0.027,0.135,abs(ground.g))) * (1.0 - step(0.25,ground.a));
      bool plant = uv.x > 1.9;
      float width2 = dot(instanceMatrix[0].xz,instanceMatrix[0].xz);
      bool shelf = !plant && width2 > 1.38;
      float range = length(centre - cameraPosition);
      float nearEye = 1.0 - (shelf ? smoothstep(82.0,121.0,range) :
        (plant ? smoothstep(17.0,25.0,range) : smoothstep(21.0,38.0,range)));
      vec3 transformed = position * (intact * nearEye);
      vec3 face = transformNormalByInverseViewMatrix(transformedNormal, viewMatrix);
      if (plant) {
        vec3 state = texture2D(tState,mapUv(centre.xz)).rgb;
        vec2 localWind = vec2(dot(instanceMatrix[0].xz,uWind.xy), dot(instanceMatrix[2].xz,uWind.xy)) / width2;
        float lift = max(0.0,position.y);
        float phase = dot(centre.xz,vec2(0.53,0.42)) + uNow * 1.78;
        transformed.xz += localWind * (0.055 * sin(phase) + 0.025 * sin(phase*2.47)) * lift*lift * uWind.z * intact * nearEye;
        transformed *= 1.0 - smoothstep(0.23,0.83,state.r);
        vec3 ink = mix(vec3(0.039,0.097,0.012),vec3(0.217,0.406,0.052),uv.y);
        if (uv.x > 2.5) ink = instanceColor * (0.71+0.44*uv.y);
        if (uv.x > 3.5) ink = uv.x<4.5 ? vec3(1.0,0.53,0.022) : mix(vec3(0.27,0.25,0.033),vec3(0.84,0.61,0.189),uv.y);
        ink = mix(ink,uFrost,state.g * 0.83);
        vChip = vec4(ink,0.26+0.74*abs(dot(face,uSun)));
      } else {
        float dry = 0.56 + 0.45*smoothstep(-0.04,0.36,position.y);
        vec3 ink = instanceColor*dry;
        if(shelf) ink=mix(ink,ink*vec3(0.62,0.73,0.75),1.0-smoothstep(-0.18,0.21,position.y));
        vChip = vec4(ink, smoothstep(-0.04,0.64,dot(face,uSun)));
      }
      transformed.y += (ground.r - centre.y) / instanceMatrix[1].y;
      vChipWorld = (instanceMatrix * vec4(transformed,1.0)).xyz;`,
    fragment: `
      vec3 c = lit(vChip.rgb,vChip.a * outgoingLight.g,0.92) + vChip.rgb * lamps(vChipWorld);
      gl_FragColor = vec4(air(c,vChipWorld),1.0);`,
  });
}

export function pathStones(ctx, verges = []) {
  const { scene, world, air, camera: defaultCamera, headless } = ctx;
  if (headless || !scene || !air) return;
  const geometry = new IcosahedronGeometry(0.5, 0);
  const material = stoneMaterial(air);
  const matrix = new Matrix4(),
    scale = new Vector3(),
    color = new Color();
  const warm = [0xaa8868, 0xc0a687, 0x976f52, 0xd5bb91, 0xa98c67];
  const cool = [0x988f80, 0x89887b, 0x776f62, 0xc0b29a, 0xb1a593];
  const brook = [0xb6a58a, 0x918d84, 0x95816c, 0xc4b290, 0xb9ab97];
  const batches = BANKS.map((bank, index) => {
    const shelf = index === BANKS.length - 1;
    const mesh = new InstancedMesh(geometry, material, bank.length * 5);
    mesh.name = 'Bellwater — roadside flint';
    mesh.receiveShadow = true;
    const palette = index === 0 ? warm : index === 1 ? brook : cool;
    let cluster = 0;
    for (const [x, z, r] of bank) {
      if (!shelf && r > 0.31) world.clearGrass?.({ x, z, w: 0.16, d: 0.12, blend: 0.3 });
      for (let i = 0; i < 5; i++) {
        const a = x * 2.69 + z * 1.113 + i * 2.39;
        const reach = i ? r * (1.41 + 0.83 * Math.cos(a * 0.73)) : 0;
        const px = x + reach * Math.cos(a),
          pz = z + reach * Math.sin(a);
        const radius = i ? r * (0.316 + 0.174 * Math.sin(a * 0.518)) : r;
        if (shelf) {
          // Long axis follows the tide line. Keep even the largest stones
          // below ankle height so they don't suggest a climb or cover.
          const bearing = x < 104 ? 1.12 : 0.405;
          matrix
            .makeRotationY(bearing + 0.173 * Math.cos(a))
            .scale(scale.set(radius * 2.35, Math.min(0.421, radius * 0.57), radius * 1.142));
        } else {
          const size = Math.min(radius, 0.11 + 0.34 * (1 - pathAt(px, pz)) ** 2);
          matrix.makeRotationY(a * 1.43).scale(scale.set(2 * size, size * 1.16, size * (1.38 + 0.233 * Math.cos(a))));
        }
        matrix.setPosition(px, world.ground(px, pz), pz);
        // Store all lead stones first. Automatic quality changes need
        // only change the instance count, not upload the buffers again.
        const slot = i * bank.length + cluster;
        mesh.setMatrixAt(slot, matrix);
        mesh.setColorAt(slot, color.set(palette[Math.floor(Math.abs(a * 31.7)) % palette.length]));
      }
      cluster++;
    }
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    mesh.visible = false;
    return { mesh, high: bank.length * 5, medium: bank.length * 3, range: shelf ? 121 : 38, far: shelf ? bank.length : 0 };
  });
  let tier, flowers, oats;
  function sync() {
    tier = ctx.quality;
    if (!flowers && tier !== 'low') {
      flowers = fieldFlowers(material, world);
      oats = oatGrass(material, world, verges);
      batches.push(...flowers.patches, ...oats.patches);
    }
    for (const { mesh, high, medium } of batches) {
      mesh.count = tier === 'low' ? 0 : tier === 'high' ? high : medium;
      if (!mesh.count) mesh.visible = false;
      else if (!mesh.parent) scene.add(mesh);
    }
  }
  sync();
  return {
    update(dt, camera = defaultCamera) {
      if (ctx.quality !== tier) sync();
      if (tier === 'low' || !camera?.position) return;
      for (const { mesh, range, far, high, medium } of batches) {
        const distance = mesh.boundingBox.distanceToPoint(camera.position);
        mesh.visible = distance < range;
        if (far) mesh.count = distance > 39 ? far : tier === 'high' ? high : medium;
      }
    },
    dispose() {
      for (const { mesh } of batches) {
        scene.remove(mesh);
        mesh.dispose();
      }
      flowers?.geometry.dispose();
      oats?.geometry.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
