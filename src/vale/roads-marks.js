// Roadside metalwork sits on the cap of an existing, breakable field
// pier. Each piece belongs to that pier, including the windblown tails.
import { BoxGeometry, LatheGeometry, SphereGeometry, Vector2 } from 'three';
import { orb, pennant } from './buildings-kit.js';

const gold = 0xf0b749,
  bronze = 0xab632d,
  iron = 0x47372f;
const teal = 0x2f8074,
  deep = 0x184956,
  green = 0x62b09a;
const red = 0xba3825,
  linen = 0xffe3b5;
const pi = Math.PI;

// The same tapered pressing makes a fluted flight feather, the barb of
// an arrow, or a leaf. The axis runs along X from the socket to the tip.
function turning(profile, sides, horizontal = false) {
  const points = profile.map(([r, y]) => new Vector2(r, y));
  const make = (n, rings = points) => {
    const g = new LatheGeometry(rings, n);
    return horizontal ? g.rotateZ(-pi / 2) : g;
  };
  const geometry = make(sides);
  const short = horizontal ? [points[0], points[2], points[3], points[5]] : points;
  geometry.qualityVariants = { low: make(6, short), medium: make(8) };
  return geometry;
}

// Dedicated local draws keep the bird's body from sharing distance
// culling with Bellbridge windows some ninety metres down the road.
// The bells' tiny rivets need fewer rings than the sculpted courier.
function roundwork(bird) {
  const g = bird ? orb.clone() : new SphereGeometry(0.5, 8, 5);
  g.qualityVariants = {
    low: bird ? new SphereGeometry(0.5, 8, 5) : new SphereGeometry(0.5, 6, 3),
    medium: bird ? new SphereGeometry(0.5, 10, 6) : new SphereGeometry(0.5, 7, 4),
  };
  return g;
}
let quill, glass, bead, body, bar;
function instruments(f, pier, u, top, bearing, rounded) {
  const yaw = bearing - f.yaw;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  function fit(x, y, z, w, h, d, color, mat = 'metal', opt = {}) {
    // The socket and bracket stay in a compact group. Only the plate
    // on the stonework itself shares the long wall's culling bounds.
    const { yaw: turn = 0, geometry = bar, ...other } = opt;
    f.trim(pier, u + c * x + s * z, top + y, c * z - s * x, w, h, d, color, mat, {
      trim: true,
      yaw: yaw + turn,
      geometry,
      ...other,
    });
  }
  function oval(x, y, z, w, h, d, color, roll = 0, detail = 1, mat = 'metal') {
    fit(x, y, z, w, h, d, color, mat, { geometry: rounded, roll, detail });
  }
  function stroke(a, b, width, depth, color, feather = false, detail = 1) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    fit((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.hypot(dx, dy, dz), width, depth, color, 'metal', {
      roll: Math.atan2(dy, Math.hypot(dx, dz)),
      yaw: -Math.atan2(dz, dx),
      detail,
      geometry: feather ? quill : undefined,
    });
  }
  function streamer(x, y, z, length, width, color, tilt) {
    // Pin the cloth at the ferrule. Local -X is fixed by the flag shader.
    fit(x - length * 0.5 * Math.cos(tilt), y + length * 0.5 * Math.sin(tilt), z, length, width, 0.031, color, 'flag', {
      geometry: pennant,
      yaw: pi,
      roll: tilt,
    });
  }
  function socket(height, color) {
    fit(0, 0.039, 0, 0.485, 0.136, 0.485, iron);
    fit(0, 0.112, 0, 0.508, 0.043, 0.508, bronze);
    oval(0, 0.195, 0, 0.461, 0.247, 0.461, color);
    fit(0, 0.19 + height / 2, 0, 0.131, height, 0.131, iron, 'copper', { yaw: pi / 4 });
    for (const t of [0.298, height + 0.071]) oval(0, t, 0, 0.278, 0.093, 0.278, gold);
    for (const t of [0.373, height - 0.031]) oval(0, t, 0, 0.189, 0.049, 0.189, bronze, 0, 2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) oval(a * 0.193, 0.139, b * 0.193, 0.051, 0.041, 0.051, gold, 0, 3);
  }
  return { fit, oval, stroke, streamer, socket };
}

// The Swift Post on the road from Cider Hill. The courier grips a sealed
// letter in its beak. Swept wings and a forked tail give the vane a very
// different outline from either direction along the trade road.
function swift({ fit, oval, stroke, streamer, socket }) {
  socket(1.71, deep);
  fit(0, 1.459, 0, 3.037, 0.105, 0.097, bronze);
  oval(0, 1.46, 0, 0.312, 0.312, 0.312, gold);
  stroke([1.192, 1.46, 0], [1.965, 1.46, 0], 0.289, 0.169, gold, true);
  for (const s of [-1, 1]) {
    stroke([1.781, 1.46, 0], [1.234, 1.46 + s * 0.295, 0], 0.143, 0.1, gold, true);
    stroke([-1.024, 1.46, 0], [-1.71, 1.46 + s * 0.312, 0], 0.276, 0.117, teal, true);
    stroke([-0.013, 0.656, 0], [s * 0.512, 1.481, 0], 0.047, 0.047, bronze);
    oval(s * 0.507, 1.458, 0, 0.133, 0.161, 0.157, teal);
  }
  fit(-1.395, 1.456, 0, 0.067, 0.674, 0.105, bronze);
  streamer(-1.4, 1.332, 0.039, 1.087, 0.142, red, -0.218);
  streamer(-1.4, 1.141, -0.041, 0.808, 0.087, linen, -0.404);
  oval(0, 1.848, 0, 0.383, 0.244, 0.337, bronze);
  // Two outer tail feathers curl back over the painted fletching.
  for (const side of [-1, 1]) {
    const fork = [-1.3, 2.13 - 0.22 * side, 0.46 * side];
    stroke([-0.295, 2.116, 0.05 * side], fork, 0.178, 0.146, deep, true);
    stroke([-0.878, 2.111 - 0.155 * side, 0.296 * side], fork, 0.105, 0.159, gold, true, 2);
    const ax = 0.17 - side * 0.15,
      az = side * 0.146;
    const elbow = [ax - 0.21, 2.853, az + side * 0.682];
    stroke([ax, 2.117, az], elbow, 0.5, 0.218, teal, true);
    oval(elbow[0] - 0.104, elbow[1] - 0.174, elbow[2] - side * 0.171, 0.531, 0.748, 0.631, teal, -0.338);
    // Stagger the far wing slightly ahead of the near one.
    for (let k = 0; k < 5; k++) {
      const a = [elbow[0] - 0.047 * k, elbow[1] - 0.075 * k, elbow[2] - side * 0.076 * k];
      const tip = [-0.934 - 0.589 * side - 0.116 * k, 3.785 - 0.216 * k, side * (1.384 - 0.119 * k)];
      const join = a.map((v, i) => v * 0.41 + tip[i] * 0.59);
      stroke(a, tip, 0.233, 0.142, [deep, teal, deep, teal, deep][k], true);
      stroke(join, tip, 0.164, 0.135, k % 2 ? bronze : gold, true, k % 2 ? 2 : 1);
    }
    stroke([ax - 0.1, 2.286, az], [elbow[0] - 0.296, 2.96, elbow[2]], 0.25, 0.261, green, true, 2);
    stroke([ax - 0.191, 2.275, az], [elbow[0] - 0.501, 2.747, elbow[2]], 0.155, 0.219, gold, true, 2);
  }
  oval(-0.023, 2.143, 0, 1.329, 0.591, 0.543, deep, 0.135);
  oval(0.131, 2.032, 0, 1.015, 0.423, 0.594, linen, 0.225);
  oval(0.475, 2.402, 0, 0.619, 0.538, 0.549, teal, 0.178);
  oval(0.468, 2.261, 0, 0.461, 0.25, 0.474, bronze, 0.118);
  for (const side of [-1, 1]) {
    oval(0.555, 2.454, 0.258 * side, 0.115, 0.115, 0.043, gold);
    oval(0.569, 2.463, 0.276 * side, 0.069, 0.069, 0.039, iron, 0, 2);
    stroke([0.354, 2.554, 0.118 * side], [0.005, 2.643, 0.197 * side], 0.114, 0.096, deep, true, 2);
  }
  stroke([0.702, 2.398, 0], [1.123, 2.336, 0], 0.132, 0.17, gold, true);
  fit(0.967, 2.159, 0, 0.536, 0.371, 0.077, linen, 'vellum', { roll: -0.091 });
  for (const s of [-1, 1]) {
    const seal = [0.973, 2.127, s * 0.046];
    for (const a of [-1, 1]) stroke([0.979 + 0.257 * a, 2.322 - 0.024 * a, s * 0.042], seal, 0.021, 0.014, bronze, false, 2);
    oval(...seal, 0.142, 0.131, 0.055, red, 0, 1, 'cloth');
    fit(0.973, 2.127, s * 0.074, 0.043, 0.043, 0.012, gold, 'metal', { roll: pi * 0.25, detail: 3 });
  }
}

// The Tide Bells on the rise above Saltwind. Set the four chimes at
// different pitches beneath a breaking wave of hammered copper. Glass
// catches daylight through wired panels, without adding local lights.
function tide({ fit, oval, stroke, streamer, socket }) {
  socket(2.235, teal);
  const arm = (path, radius, color) => {
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1],
        b = path[j];
      stroke([...a, 0], [...b, 0], radius, radius, color);
      if (j !== path.length - 1) oval(...b, 0, radius * 1.27, radius * 1.27, radius * 1.27, color);
      if (j <= 4) stroke([...a, radius * 0.49], [...b, radius * 0.49], radius * 0.207, 0.023, gold, false, 2);
    }
  };
  arm(
    [
      [0, 2.244],
      [-0.243, 2.735],
      [-0.634, 3.207],
      [-1.069, 3.465],
      [-1.581, 3.549],
      [-2.025, 3.401],
      [-2.271, 3.136],
      [-2.262, 2.839],
      [-2.053, 2.706],
      [-1.883, 2.855],
    ],
    0.147,
    teal
  );
  arm(
    [
      [0, 1.922],
      [0.461, 2.345],
      [0.991, 2.574],
      [1.431, 2.545],
      [1.731, 2.291],
      [1.724, 2.024],
      [1.564, 1.932],
    ],
    0.126,
    teal
  );
  // Knee braces curl back from the mast. They frame blue open sky
  // between the ropes rather than filling in the spaces below the beam.
  arm(
    [
      [0, 1.18],
      [-0.341, 1.733],
      [-0.471, 2.144],
      [-0.425, 2.62],
      [-0.233, 2.739],
    ],
    0.063,
    bronze
  );
  arm(
    [
      [0, 1.47],
      [0.38, 1.839],
      [0.581, 2.333],
    ],
    0.067,
    bronze
  );
  oval(-1.883, 2.855, 0, 0.222, 0.222, 0.222, gold);
  oval(1.564, 1.932, 0, 0.188, 0.188, 0.188, gold);
  for (const [x, y, side] of [
    [-0.173, 2.624, 1],
    [-0.77, 3.298, 1],
    [-1.281, 3.528, -1],
    [0.746, 2.438, 1],
  ]) {
    stroke([x, y, 0], [x + side * 0.29, y + 0.48, 0.041], 0.182, 0.136, green, true);
    stroke([x, y, -0.014], [x + side * 0.077, y + 0.393, -0.129], 0.133, 0.089, gold, true, 2);
  }
  oval(0, 2.274, 0, 0.344, 0.348, 0.344, gold);
  oval(0, 2.274, 0, 0.206, 0.206, 0.425, deep, 0, 2);
  // A blue and a sun-faded ribbon tied to the crown.
  fit(-1.607, 3.498, 0, 0.091, 0.411, 0.136, bronze);
  streamer(-1.607, 3.583, -0.054, 1.56, 0.203, 0x206e93, 0.114);
  streamer(-1.607, 3.425, -0.073, 1.183, 0.104, 0x55bcac, 0.032);
  function bell(x, beam, centre, rise, hue, pane) {
    const width = rise * 0.941;
    const high = centre + 0.472 * rise,
      low = centre - 0.456 * rise;
    fit(x, (beam + high) / 2, 0, 0.047, beam - high + 0.06, 0.047, iron, 'copper');
    oval(x, beam, 0, 0.147, 0.16, 0.229, bronze);
    oval(x, high + 0.073, 0, 0.159, 0.216, 0.166, gold);
    oval(x, high, 0, 0.51 * width, 0.177, 0.51 * width, bronze);
    fit(x, centre, 0, width, rise, width, hue, pane, { geometry: glass });
    oval(x, low + 0.02, 0, 1.018 * width, 0.116, 1.018 * width, gold);
    oval(x, low - 0.014, 0, 0.875 * width, 0.083, 0.875 * width, iron, 0, 2);
    fit(x, low - 0.105, 0, 0.044, 0.232, 0.044, iron);
    oval(x, low - 0.222, 0, 0.181, 0.206, 0.181, gold);
    for (const side of [-1, 1]) {
      const z = side * 0.53 * width;
      oval(x, low + 0.026, z * 0.906, 0.072, 0.074, 0.052, green, 0, 3);
    }
  }
  bell(-1.58, 3.54, 2.212, 0.681, 0x4697ba, 'watchGlass');
  bell(-0.828, 3.312, 1.584, 0.847, 0xffb949, 'moonGlass');
  bell(0.63, 2.414, 1.347, 0.607, 0x388ea1, 'watchGlass');
  bell(1.213, 2.565, 1.816, 0.492, 0x96c4c1, 'watchGlass');
}

// Painted enamel on the road-facing side of the receiving post. Keep
// these shallow reliefs inside the projection of its stone cap.
function enamel(f, pier, u, top, side, post) {
  const tag = (dx, dy, z, w, h, d, color, roll = 0, detail = 2) =>
    f.trim(pier, u + dx, top + dy, side * z, w, h, d, color, 'metal', { trim: true, roll, detail });
  tag(0, -0.647, 0.347, 0.518, 0.653, 0.046, bronze, 0, 1);
  tag(0, -0.647, 0.375, 0.467, 0.599, 0.019, post ? red : deep, 0, 1);
  for (const s of [-1, 1]) {
    tag(s * 0.193, -0.408, 0.389, 0.04, 0.04, 0.019, gold, pi / 4);
    tag(s * 0.193, -0.884, 0.389, 0.04, 0.04, 0.019, gold, pi / 4);
  }
  if (post) {
    tag(0, -0.528, 0.391, 0.358, 0.077, 0.025, iron, 0, 1);
    tag(0, -0.481, 0.403, 0.39, 0.033, 0.063, gold);
    tag(0, -0.724, 0.391, 0.274, 0.16, 0.018, linen);
    for (const s of [-1, 1]) tag(s * 0.067, -0.69, 0.404, 0.158, 0.012, 0.017, bronze, s * 0.491, 3);
    tag(0, -0.733, 0.406, 0.06, 0.06, 0.018, red, pi / 4);
  } else {
    tag(0, -0.638, 0.392, 0.026, 0.479, 0.019, gold);
    for (let k = -2; k <= 2; k++) tag(0.061, -0.65 + k * 0.083, 0.392, k % 2 === 0 ? 0.161 : 0.097, 0.018, 0.022, linen, 0, 3);
    tag(-0.089, -0.701, 0.391, 0.088, 0.088, 0.019, gold, pi / 4);
  }
}

export function roadmark(f, pier, u, top, id) {
  if (f.headless || (id !== 'cider-road' && id !== 'coast-road')) return;
  bar ??= new BoxGeometry(1, 1, 1);
  quill ??= turning(
    [
      [0, -0.5],
      [0.335, -0.472],
      [0.5, -0.196],
      [0.407, 0.122],
      [0.202, 0.357],
      [0, 0.5],
    ],
    10,
    true
  );
  if (id === 'cider-road') {
    body ??= roundwork(true);
    swift(instruments(f, pier, u, top, 1.167, body));
    enamel(f, pier, u, top, 1, true);
  } else {
    glass ??= turning(
      [
        [0, -0.5],
        [0.46, -0.5],
        [0.5, -0.437],
        [0.398, -0.291],
        [0.354, 0.183],
        [0.29, 0.37],
        [0.156, 0.486],
        [0, 0.5],
      ],
      14
    );
    bead ??= roundwork(false);
    tide(instruments(f, pier, u, top, -1.042, bead));
    enamel(f, pier, u, top + 0.14, -1, false);
  }
}
