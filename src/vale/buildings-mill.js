// Copper Falls: open timber shed, race wheel and upper timber chute.
import * as T from 'three';
import { displaced } from './water-spells.js';
import { followWheel } from './water-wheel.js';
import { createArchitectureMaterial, materialID } from './architecture-materials.js';
import { surfaceLight } from './destruction-light.js';
import {
  barrel,
  beamRoof,
  crate,
  door,
  drum,
  iron,
  lantern,
  oak,
  PI,
  spot,
  stairs,
  TAU,
  trim,
  wood,
} from './buildings-kit.js';
import { place, walk } from './buildings-place.js';
import { copperRoof, joinery, lumber, quayStone, rainGarden, sawMark, wetPile } from './buildings-mill-detail.js';
import { sawBlade } from './buildings-mill-saw.js';
import {
  billet,
  cargo,
  lashings,
  measuringPost,
  nailPot,
  taskLight,
  toolRack,
  vent,
  woodChips,
} from './buildings-mill-workshop.js';

// A single instanced draw for moving paddles and spokes. The axle carries damage.
function rotor(ctx, p, axle, r, thick, brake, lamp) {
  const wheel = { ...p, active: true, radius: r, angle: 0, axle };
  const d = ctx.destruction;
  const mounted = (id) => !displaced(d.parts?.get(id)) && d.intact?.(id) !== false;
  const check = () => {
    wheel.active = mounted(axle);
  };
  if (ctx.headless || !ctx.scene) {
    wheel.update = wheel.reset = check;
    return wheel;
  }
  const specs = [];
  // A closed drum behind eighteen buckets, with two independent eight-spoke
  // timber frames. The rim follows the original swept hit cylinder.
  const rim = r * 0.866;
  const side = thick * 0.43;
  for (let i = 0; i < 18; i++) {
    const a = (i * TAU) / 18;
    const slat = a + PI / 18;
    const bucket = r - 0.49;
    const join = Math.tan(PI / 18);
    specs.push([0, bucket * Math.cos(a), bucket * Math.sin(a), thick * 0.92, 0.96, 0.135, a, i % 2 ? 0x824827 : 0x915632]);
    // A narrow edge on each paddle is polished by the race.
    specs.push([
      0,
      (r - 0.069) * Math.cos(a),
      (r - 0.069) * Math.sin(a),
      thick * 0.94,
      0.124,
      0.162,
      a,
      i % 3 ? 0xba7744 : 0xa76939,
    ]);
    specs.push([0, 3.54 * Math.cos(slat), 3.54 * Math.sin(slat), thick * 0.83, 0.16, 7.24 * join, slat, 0x513124]);
    for (const sign of [-1, 1]) {
      // The outer edge closes the join while the inner corner is buried in its neighbour.
      specs.push([
        sign * side,
        rim * Math.cos(slat),
        rim * Math.sin(slat),
        0.265,
        0.56,
        (rim + 0.28) * 2 * join,
        slat,
        i % 3 === 0 ? 0x74452f : 0x673b28,
      ]);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    const co = Math.cos(a),
      si = Math.sin(a);
    for (const sign of [-1, 1]) {
      specs.push([sign * (side - 0.1), 2.03 * co, 2.03 * si, 0.32, 3.64, 0.41, a, 0x975832]);
      specs.push([sign * (side + 0.164), rim * co, rim * si, 0.09, 0.65, 0.42, a, 0xb57343]);
      specs.push([sign * (side + 0.23), rim * co, rim * si, 0.116, 0.185, 0.185, a + PI / 4, 0x7e818b, 'metal']);
      specs.push([sign * (side + 0.34), 0.654 * co, 0.654 * si, 0.14, 0.122, 0.122, a, 0x858487, 'metal']);
    }
  }
  // The saw and wheel share a drive shaft. Its turning brass pins ride
  // in the same draw, and leave with the saw if its support is destroyed.
  const drive = 9.5 - 3.42;
  const bodyCount = specs.length;
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      specs.push([
        drive + sign * 0.283,
        0.387 * Math.cos(a),
        0.387 * Math.sin(a),
        0.078,
        0.104,
        0.099,
        a + 0.263,
        0xe6b050,
        'metal',
      ]);
    }
  }
  const pinCount = specs.length;
  const g = new T.BoxGeometry();
  surfaceLight(g, specs.length);
  const sizes = new T.InstancedBufferAttribute(new Float32Array(specs.length * 3), 3);
  g.setAttribute('aScale', sizes);
  const pivots = ctx.air?.rift ? new T.InstancedBufferAttribute(new Float32Array(specs.length * 3), 3) : null;
  if (pivots) g.setAttribute('aFoldOwner', pivots);
  g.setAttribute(
    'aMat',
    new T.InstancedBufferAttribute(new Float32Array(specs.map((spec) => materialID(spec[8] ?? 'wood'))), 1),
  );
  const m = new T.InstancedMesh(g, ctx.air ? createArchitectureMaterial(ctx) : new T.MeshBasicMaterial(), specs.length);
  const o = new T.Object3D(), hub = new T.Vector3();
  specs.forEach(([x, y, z, w, h, d, phi, tint], i) => {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.x = phi;
    o.updateMatrix();
    sizes.setXYZ(i, w, h, d);
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, new T.Color(tint));
    // The boards turn around the wheel, the shaft pins around the saw.
    // Store each hub in the unit box's frame after copying its matrix.
    if (pivots) {
      hub.set(i < bodyCount ? 0 : drive, 0, 0).applyMatrix4(o.matrix.invert());
      pivots.setXYZ(i, hub.x, hub.y, hub.z);
    }
  });
  m.castShadow = true;
  m.receiveShadow = true;
  m.name = 'Copper Falls · mill wheel';
  m.position.copy(p);
  m.computeBoundingSphere();
  ctx.scene.add(m);
  const native = followWheel(ctx, m, axle, bodyCount);
  const blade = sawBlade(ctx, m.material, { ...p, x: p.x + drive });
  let revision = -1, nativeRevision = -1;
  function sync() {
    if (d.revision !== undefined && revision === d.revision && nativeRevision === d.nativeRevision) return;
    revision = d.revision;
    nativeRevision = d.nativeRevision;
    check();
    m.visible = wheel.active;
    blade.visible = mounted(brake);
    m.count = wheel.active && blade.visible ? pinCount : bodyCount;
    if (lamp) {
      const glow = blade.geometry.attributes.aLantern;
      const on = mounted(lamp.tie) ? 1 : 0;
      if (glow.getW(0) !== on) {
        for (let i = 0; i < glow.count; i++) glow.setXYZW(i, lamp.x, lamp.y, lamp.z, on);
        glow.needsUpdate = true;
      }
    }
  }
  sync();
  wheel.update = (dt) => {
    sync();
    if (wheel.active) wheel.angle = (wheel.angle - dt * 0.52) % TAU;
    native.update(wheel.active, wheel.angle);
    blade.rotation.x = wheel.angle;
  };
  wheel.reset = () => {
    wheel.angle = 0;
    wheel.update(0);
  };
  wheel.dispose = () => {
    native.dispose();
    ctx.scene.remove(m, blade);
    blade.dispose();
    blade.geometry.dispose();
    m.dispose();
    m.geometry.dispose();
    m.material.dispose();
  };
  return wheel;
}
// All fittings belong to existing gameplay pieces. If a post or floor is
// destroyed the matching collars, braces and boards go with it.
function fittings(q) {
  let serial = 0;
  const options = (parent, settings) => trim(parent, { name: 'mill-fitting-' + serial++, ...settings });
  return {
    block(parent, x, y, z, w, h, d, color, mat = 'wood', settings) {
      q.add(x, y, z, w, h, d, color, mat, 'trim', options(parent, settings));
    },
    brace(parent, a, b, t, color, mat = 'wood', settings) {
      q.beam(a, b, t, color, mat, 'trim', options(parent, settings));
    },
  };
}

function revetment(q, f, foundation) {
  // A low stepped stone lining follows the existing sloped bank. Attach each
  // strip to the actual tile above, including when a crater opens beneath it.
  if (q.ctx.headless) return;
  const { block } = f;
  const course = [
    // Outer edge X, top Y, next course, colour. Darker at the waterline.
    [-7.63, -0.036, -0.249, 0xc2b396],
    [-7.85, -0.249, -0.535, 0xafa48e],
    [-8.051, -0.535, -0.826, 0xafa493],
    [-8.243, -0.826, -1.103, 0x9c9382],
    [-8.44, -1.103, -1.395, 0xa59d8a],
    [-8.642, -1.395, -1.689, 0x918979],
    [-8.844, -1.689, -2.054, 0x827e74],
  ];
  for (let tile = 0; tile < 5; tile++) {
    const key = foundation + '/tile-0-' + tile;
    const parent = q.ctx.destruction.parts?.has(key) ? key : foundation;
    const z = (tile - 2) * 2.8;
    for (let row = 0; row < course.length; row++) {
      const [x, top, bottom, col] = course[row];
      const wet = row > 4;
      // Stagger cut joints where the coping meets the loose lower courses.
      const lengths = (tile + row) % 2 ? [1.19, 1.61] : [1.74, 1.06];
      let a = z - 1.4;
      for (const length of lengths) {
        const edge = x + Math.sin(a * 3 + row) * 0.027;
        const backing = -6.878;
        block(
          parent,
          (edge + backing) * 0.5,
          (top + bottom) * 0.5,
          a + length * 0.5,
          backing - edge,
          top - bottom - 0.006,
          length - 0.017,
          col,
          wet ? 'wetstone' : 'stone',
        );
        a += length;
      }
    }
  }
}

function eaves(f, roofs) {
  const { block, brace } = f;
  for (const sign of [-1, 1]) {
    const roof = roofs[sign === -1 ? 0 : 1];
    // Copper drip edges and protruding rafter tails define the silhouette.
    block(roof, sign * 7.79, 6.02, 0, 0.22, 0.36, 15.52, 0x834326);
    block(roof, sign * 7.84, 6.229, 0, 0.23, 0.12, 15.48, 0x64a897, 'metal');
    for (let j = -5; j <= 5; j++) {
      const z = j * 1.445;
      brace(roof, [sign * 6.16, 6.56, z], [sign * 7.82, 5.85, z], 0.215, 0x9e522d);
      block(roof, sign * 7.829, 5.85, z, 0.187, 0.218, 0.226, 0xc47443, 'wood', { roll: -sign * 0.4 });
    }
    for (const end of [-1, 1]) {
      const z = end * 7.63;
      brace(roof, [0, 9.32, z], [sign * 7.86, 6, z], 0.323, 0x76391e);
      brace(roof, [0, 9.476, z], [sign * 7.86, 6.167, z], 0.108, 0xab6540, 'metal');
      block(roof, sign * 4.94, 6.896, z - 0.24 * end, 0.26, 1.06, 0.285, oak);
    }
  }
}

function headrace(f, roof, point) {
  // A short open launder discharges rainwater from the western pitch onto
  // the overshot wheel. Its lip and stream share one world-space origin.
  const { block, brace } = f;
  const drop = 0.113,
    length = 3.83,
    lip = -8.24,
    base = 7.43;
  const center = lip + length * 0.5;
  const rise = length * drop;
  const roll = Math.atan(drop);
  block(roof, center, base + rise * 0.5 - 0.14, -0.42, length, 0.27, 1.86, 0x68412a, 'plank', { roll });
  for (const sign of [-1, 1]) {
    const z = -0.42 + sign * 0.835;
    block(roof, center, base + rise * 0.5 + 0.18, z, length, 0.42, 0.18, 0x995733, 'wood', { roll });
    block(roof, center, base + rise * 0.5 + 0.409, z, length, 0.072, 0.21, 0xc47d43, 'wood', { roll });
    for (const x of [-7.93, -6.39, -5.09]) {
      const y = base + (x - lip) * drop;
      block(roof, x, y + 0.08, z + sign * 0.116, 0.138, 0.756, 0.087, iron, 'metal', { roll });
    }
    brace(roof, [-6.33, 6.3, z], [-8.07, 7.16, z], 0.253, oak);
  }
  // The sluice opening is recessed into the roof, with a copper hood.
  block(roof, -4.65, 8.072, -0.42, 0.205, 0.714, 1.683, 0x302222, 'plain');
  for (const sign of [-1, 1]) {
    block(roof, -4.87, 8.102, -0.42 + sign * 0.91, 0.49, 0.78, 0.172, oak);
    brace(roof, [-4.927, 8.661, -0.42], [-4.927, 8.225, -0.42 + sign * 1.22], 0.187, wood);
    block(roof, -4.694, 8.549, -0.42 + sign * 0.58, 1.12, 0.132, 1.336, 0x4e9d89, 'metal', { pitch: sign * 0.363 });
  }
  return { ...point(lip, base, -0.42), roof, width: 1.48 };
}
function flumeWall(f, parent, x, z, length) {
  const { block } = f;
  block(parent, x, 4.444, z, length, 0.111, 0.238, 0xb37245);
  block(parent, x, 3.793, z, length, 0.202, 0.249, 0x6d3a24);
  block(parent, x, 4.131, z * 1.087, length, 0.038, 0.071, 0x66301d);
  for (const k of [-1, 1]) {
    const u = x + k * length * 0.25;
    block(parent, u, 4.064, z * 1.177, 0.18, 1.006, 0.15, 0x764225);
    for (const h of [3.804, 4.386]) block(parent, u, h, z * 1.263, 0.088, 0.088, 0.078, 0x858384, 'metal', { roll: PI / 4 });
  }
}

function millSaw(f, brake, y) {
  const { block } = f;
  // The stationary spindle and brake shoes leave the blade edges clear.
  for (const sign of [-1, 1]) {
    const x = -3.42 + sign * 0.177;
    block(brake, x + sign * 0.042, y, 0, 1.02, 0.126, 1.02, 0x765334, 'metal', { geometry: drum, roll: PI / 2 });
    block(brake, x + sign * 0.112, y, 0, 0.59, 0.14, 0.59, iron, 'metal', { geometry: drum, roll: PI / 2 });
  }
  for (const h of [0.34, 1.76]) block(brake, -3.92, h, 0, 0.786, 0.118, 1.212, iron, 'metal');
}

export function mill(q) {
  const { ctx, l, point, add, beam } = q;
  const f = fittings(q);
  const { block, brace } = f;
  q.room(6.64, 6.64, 6.18);
  const foundation = q.base(14, 14, 0x95623d, 'plank');
  revetment(q, f, foundation);
  if (!ctx.headless) woodChips(q, f, foundation);
  let lamp;
  for (const x of [-6.52, 0, 6.52])
    for (const z of x > 0 ? [-6.55, -1.12, 1.12, 6.55] : [-6.55, 0, 6.55]) {
      const post = add(x, 3.18, z, 0.52, 6.36, 0.55, 0x8c472c, 'wood', 'pillar');
      add(x, 0.39, z, 0.96, 0.8, 0.96, 0xb8ac9b, 'stone', 'trim', trim(post));
      block(post, x, 0.793, z, 0.83, 0.194, 0.83, 0xd2c4a9, 'stone');
      block(post, x, 1.007, z, 0.63, 0.19, 0.63, 0x564843, 'metal');
      block(post, x, 4.235, z, 0.59, 0.165, 0.63, 0x5d4131, 'metal');
      block(post, x, 5.788, z, 0.76, 0.31, 0.775, oak);
      if (!ctx.headless && x === 0 && z === 0) measuringPost(f, post);
      if (Math.abs(z) > 6) {
        if (!ctx.headless) joinery(f, post, x, z);
        block(post, x, 5.982, z, 1.196, 0.284, 0.71, 0xa3572d);
        for (const y of [4.59, 5.389]) {
          block(post, x, y, z + Math.sign(z) * 0.277, 0.138, 0.138, 0.115, 0x664432, 'metal', { roll: PI / 4 });
        }
      }
      if (x) beam([x, 4.5, z], [x * 0.69, 6.2, z], 0.32, oak, 'wood', 'trim', trim(post));
      if (z) beam([x, 4.3, z], [x, 6.2, z * 0.71], 0.32, oak, 'wood', 'trim', trim(post));
      if (x === 0 && z > 0) {
        lantern(q, x + 0.5, 3.56, z + 0.21, post);
        block(post, x + 0.5, 4.972, z + 0.21, 0.041, 2.09, 0.041, iron, 'metal');
      }
      if (x === -6.52 && Math.abs(z) > 6) {
        lantern(q, x + 1.74, 4.263, z - 0.18 * Math.sign(z), post);
        block(post, x + 1.74, 5.321, z - 0.18 * Math.sign(z), 0.051, 1.41, 0.051, iron, 'metal');
      }
    }
  for (const z of [-6.55, 0, 6.55]) {
    const tie = add(0, 6.2, z, 14.2, 0.48, 0.46, 0x814329, 'wood', 'pillar');
    if (z === 0 && !ctx.headless) lamp = taskLight(q, f, tie);
    beam([0, 6.17, z], [0, 8.86, z], 0.41, oak, 'wood', 'trim', trim(tie));
    for (const sign of [-1, 1]) {
      brace(tie, [sign * 4.2, 6.36, z], [sign * 0.16, 8.849, z], 0.23, 0x8f4726);
      block(tie, sign * 2.63, 7.206, z, 0.289, 1.798, 0.29, 0x8b4b2c);
    }
    for (const sign of [-1, 1]) beam([sign * 7.2, 6.15, z], [0, 9.4, z], 0.35, wood, 'wood', 'trim', trim(tie));
  }
  for (const x of [-6.55, 6.55]) add(x, 6.05, 0, 0.4, 0.44, 14.2, 0x935337, 'wood', 'pillar');
  const roofs = beamRoof(q, 0, 0, 15.5, 15.3, 6.19, 3.26, 0x58a994, 'tile');
  eaves(f, roofs);
  const chute = headrace(f, roofs[0], point);
  const ridge = add(0, 9.37, 0, 0.77, 0.43, 15.8, 0x875341, 'metal', 'roof');
  if (!ctx.headless) {
    copperRoof(f, roofs, ridge);
    rainGarden(f, roofs);
  }
  for (const sign of [-1, 1]) {
    add(sign * 0.79, 9.67, -0.35, 0.13, 0.78, 8.63, 0x301e1a, 'plain', 'trim', trim(ridge));
    add(sign * 0.6, 10.13, -0.35, 1.52, 0.19, 9.24, 0x86b8a3, 'copper', 'trim', trim(ridge, { roll: -0.41 * sign }));
    for (let i = -4; i <= 4; i++) add(sign * 0.86, 9.67, i - 0.35, 0.15, 0.79, 0.16, wood, 'wood', 'trim', trim(ridge));
  }
  const chimney = add(3.23, 9.53, -4.57, 1.27, 3.99, 1.15, 0xd4c3a4, 'stone', 'pillar');
  add(3.23, 11.42, -4.57, 1.46, 0.4, 1.34, 0xa7704a, 'brick', 'trim', trim(chimney));
  add(3.23, 11.64, -4.57, 0.96, 0.062, 0.86, 0x362c2a, 'plain', 'trim', trim(chimney));
  if (!ctx.headless) vent(f, chimney);
  // A vented sandstone chimney with a suspended cap.
  block(chimney, 3.23, 11.919, -4.57, 1.51, 0.184, 1.396, 0xb18a65, 'stone');
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      block(chimney, 3.23 + 0.546 * sx, 11.72, -4.57 + 0.492 * sz, 0.163, 0.353, 0.164, 0xb3a493, 'stone');
    }
  for (const x of [-6.55, 6.55])
    for (const z of [-4.86, 5.01]) {
      const panel = add(x, 1.02, z, 0.17, 2.04, 3.4, 0xaa5a37, 'panel');
      if (!ctx.headless) {
        sawMark(f, panel, x, z);
        if (x < 0 && z > 0) toolRack(f, panel, x, z);
      }
      block(panel, x, 2.023, z, 0.326, 0.148, 3.478, 0xb0693f);
      block(panel, x, 0.28, z, 0.256, 0.186, 3.39, oak);
      block(panel, x, 1.056, z - Math.sign(z) * 1.592, 0.282, 1.969, 0.208, oak);
    }
  const p = point(-9.5, 0, 0),
    r = 4.45;
  p.y = ctx.world.waterAt(p.x, p.z) + r - 0.45;
  const y = p.y - l.y;
  const axle = add(-7.57, y, 0, 7.95, 0.58, 0.58, iron, 'metal', 'prop');
  // A keyed iron ferrule caps the square end of the timber drive.
  block(axle, -11.348, y, 0, 0.801, 0.292, 0.801, 0x61442f, 'metal', { geometry: drum, roll: PI / 2 });
  block(axle, -11.548, y, 0, 0.529, 0.092, 0.529, 0x735636, 'metal', { geometry: drum, roll: PI / 2 });
  block(axle, -11.613, y, 0, 0.115, 0.215, 0.215, 0x8d8a80, 'metal', { pitch: PI / 4 });
  // The rim rotates visually. Its swept volume is the same breakable cylinder
  // for every client, so frame rate never changes movement or projectile hits.
  const rim = add(-9.5, y, 0, 2 * r, 2.34, 2 * r, oak, 'wood', 'prop', {
    geometry: drum,
    roll: PI / 2,
    parent: axle,
    render: false,
    name: 'wheel',
  });
  add(-9.5, y, 0, 0.92, 2.63, 0.92, wood, 'wood', 'trim', trim(axle, { geometry: drum, roll: PI / 2 }));
  for (const sign of [-1, 1]) {
    // Axle collars sit under the moving stud ring.
    for (const [offset, size, depth, col, mat] of [
      [1.2, 1.69, 0.27, 0x7d452b, 'wood'],
      [1.34, 1.06, 0.15, iron, 'metal'],
      [1.44, 0.86, 0.17, 0xa86639, 'wood'],
    ]) {
      add(
        -9.5 + offset * sign,
        y,
        0,
        size,
        depth,
        size,
        col,
        mat,
        'trim',
        trim(rim, { name: 'collar-' + offset + '-' + sign, geometry: drum, roll: PI / 2 }),
      );
    }
  }
  for (let side = -1; side <= 1; side += 2) {
    const x = -3.42 * side;
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 4 - row; j++) {
        const log = add(x, 0.26 + row * 0.465, (j + row * 0.5) * 0.53 - 4.91, 0.53, 4.54, 0.53, 0xa2734d, 'wood', 'prop', {
          geometry: drum,
          roll: PI / 2,
        });
        const end = x + side * 2.277;
        const h = 0.26 + row * 0.465,
          z = (j + row * 0.5) * 0.53 - 4.91,
          index = j + row * 3;
        if (!ctx.headless) {
          billet(f, log, end, h, z, side, index);
          if (j === 3 - row) lashings(f, log, x, h, z);
        }
        block(log, end, h, z, 0.442, 0.027, 0.442, [0xe9ae65, 0xd89253, 0xe5a362][index % 3], 'wood', {
          geometry: drum,
          roll: PI / 2,
        });
      }
  }
  for (const [x, y, z] of [
    [4.8, 0, 4.2],
    [3.74, 0, 4.29],
    [4.36, 0.97, 4.2],
  ]) {
    const id = crate(q, x, z, y);
    if (!ctx.headless) {
      cargo(f, id, x, y, z, y > 0);
      if (y > 0) lantern(q, x + 0.17, y + 1.264, z, id);
    }
  }
  const keg = barrel(q, 5.19, 3.07);
  if (!ctx.headless) nailPot(f, keg, 5.19, 3.07);
  const brake = add(-3.92, 1.1, 0, 0.68, 2.21, 1.16, 0x70442c, 'wood', 'pillar');
  millSaw(f, brake, y);
  const landing = add(5.04, 3.62, 0, 3.44, 0.28, 2.21, wood, 'plank', 'floor');
  for (const side of [-1, 1]) {
    beam([6.43, 1.02, side], [3.71, 3.54, side], 0.22, oak, 'wood', 'trim', trim(landing));
    const panel = add(5.04, 4.1, side, 3.44, 0.71, 0.13, 0x935337, 'panel');
    flumeWall(f, panel, 5.04, side, 3.44);
  }
  // Only the eastern bay is a through route. The opposite side opens onto the wheel race.
  for (const sign of [-1, 1]) door(q, 3.07, 7 * sign, 0, sign > 0 ? 0 : PI);
  door(q, 7, 2, 0, PI / 2);
  spot(q, -2.84, 2.2);
  spot(q, 2.46, -0.08);
  // Elevated flume along the east side. The open channel doubles as a high way into the shed.
  for (let i = 0; i < 3; i++) {
    const x = 9 + i * 4.5;
    add(x, 3.62, 0, 4.5, 0.28, 2.21, wood, 'plank', 'floor');
    for (const z of [-1, 1]) {
      const y0 = q.floor(x, z);
      const support = add(x, (3.65 + y0) / 2 - 0.25, z, 0.27, 3.65 - y0 + 0.5, 0.29, oak, 'wood', 'pillar');
      block(support, x, y0 + 0.325, z, 0.586, 0.903, 0.616, 0xbfa88e, 'stone');
      block(support, x, 3.399, z, 0.784, 0.237, 0.502, wood);
      brace(support, [x, 2.542, z], [x - 1.22, 3.432, z], 0.181, 0x86482b);
      const panel = add(x, 4.09, z, 4.5, 0.72, 0.16, 0x935337, 'panel');
      flumeWall(f, panel, x, z, 4.5);
      beam([x, 2.35, z], [x + 2, 3.52, z], 0.19, wood, 'wood');
    }
  }
  const wheel = rotor(ctx, p, rim, r, 2.4, brake, lamp);
  wheel.chute = chute;
  return wheel;
}

export function millYard(ctx, footprints, lot) {
  const q = place(ctx, footprints, 'copper/lumber-yard', lot.x, lot.z, lot.yaw, lot.y);
  const { add, beam, floor } = q;
  const f = fittings(q);
  const { block, brace } = f;
  const foot = floor(26.56, 0);
  stairs(q, { x: 26.55, z: 0, dx: -1, dz: 0, base: foot, height: 3.76 - foot, width: 2.19, n: 18, run: 6.3 });
  for (const z of [-0.93, 0.93]) {
    beam([20.25, 3.52, z], [26.55, foot - 0.15, z], 0.23, oak, 'wood', 'pillar');
    add(20.25, 1.85, z, 0.29, 4.1, 0.29, wood, 'wood', 'pillar');
  }
  q.reserve(23.45, 0, 7.2, 2.69);
  // A timber loading apron over the steep bank. Pallets stand on the boards
  // and the open stair descends far enough to climb back from the water.
  const top = 0.04;
  for (const x of [-5.03, -0.87]) {
    const panel = add(x, top - 0.14, 9.36, 4.16, 0.28, 4.8, 0x9c6840, 'plank', 'floor', {
      name: x < -4 ? 'left-apron' : 'right-apron',
    });
    if (!ctx.headless) quayStone(q, f, panel, x < -4);
    // Individual sun-worn deck boards sit just above the floor plane.
    for (let i = 0; i < 13; i++) {
      const u = x + (i - 6) * 0.32;
      const length = 4.87 + Math.sin(u * 21.2) * 0.067;
      const tint = [0xb7703f, 0xc88750, 0xbf8150, 0xa46339][i % 4];
      block(panel, u, top - 0.061, 9.376, 0.303, 0.163, length, tint);
      block(panel, u, top + 0.022, 11.506, 0.047, 0.018, 0.048, iron, 'metal');
    }
    add(x, top - 0.35, 11.62, 4.16, 0.31, 0.42, oak, 'wood', 'trim', trim(panel));
    for (const z of [7.4, 11.47])
      for (const u of [-1, 1]) {
        const px = x + u * 1.76,
          bottom = Math.min(-0.65, floor(px, z) - 0.42);
        const piling = add(px, (bottom + 0.14) / 2, z, 0.38, 0.14 - bottom, 0.38, oak, 'wood', 'pillar', { geometry: drum });
        block(piling, px, -0.538, z, 0.424, 0.165, 0.424, iron, 'metal', { geometry: drum });
        block(piling, px, 0.14, z, 0.341, 0.036, 0.341, 0xd4945f, 'wood', { geometry: drum });
        if (!ctx.headless && z > 11) wetPile(q, f, piling, px, z, bottom, -u);
      }
  }
  stairs(q, {
    x: -1.04,
    z: 15.98,
    dz: -1,
    base: -2.22,
    height: 2.26,
    width: 2.71,
    n: 11,
    run: 4.22,
    dress(_q, id, x, y, z, _index, step, dy) {
      // Individual stringer sections break away with their own step.
      for (const sign of [-1, 1])
        block(id, x + sign * 1.058, y - 0.338, z, 0.212, 0.181, Math.hypot(step, dy) + 0.003, oak, 'wood', {
          pitch: Math.atan2(dy, step),
        });
    },
  });
  q.reserve(-2.95, 10.68, 8.88, 8.56);
  for (const x of [-6.72, -3.26]) {
    const p = add(x, 0.63, 11.38, 0.31, 1.25, 0.31, oak, 'wood', 'pillar', { parent: q.l.id + '/left-apron' });
    add(x, 0.97, 11.38, 0.42, 0.42, 0.42, 0xa57e4f, 'wood', 'trim', trim(p, { geometry: drum }));
    for (const h of [0.823, 0.927, 1.031]) {
      block(p, x, h, 11.38, 0.471, 0.097, 0.471, 0xd99b54, 'wood', { geometry: drum });
    }
    block(p, x, 1.238, 11.38, 0.323, 0.07, 0.324, 0xc88046);
  }
  const rail = beam([-6.72, 1.09, 11.38], [-3.26, 1.09, 11.38], 0.14, wood, 'wood', 'wall', {
    parent: q.l.id + '/left-apron',
  });
  // Tie into the horizontal rail, which can outlast either timber post.
  for (const x of [-6.445, -3.535]) block(rail, x, 0.978, 11.38, 0.122, 0.274, 0.187, 0xb57d40);
  const knot = (k) => [-6.72 + k * 3.46, 0.953 - 1.09 * k * (1 - k), 11.371];
  for (let i = 0; i < 8; i++) brace(rail, knot(i / 8), knot((i + 1) / 8), 0.073, 0xe2ab63);
  // Narrow cut ends catch the light from the western falls.
  for (const [x, z] of [
    [9.16, 7.14],
    [13.51, 9.28],
    [-4.92, 8.63],
  ]) {
    q.reserve(x, z, 4.22, 2.66);
    const y = x < 0 ? top : floor(x, z);
    for (let row = 0; row < 4; row++) {
      const board = add(x + (row % 2) * 0.12, y + 0.23 + 0.36 * row, z, 3.96, 0.36, 1.81, 0xb67948, 'panel', 'prop');
      if (!ctx.headless) lumber(q, f, board, x, y + 0.23 + 0.36 * row, z, row, x < 0 ? top : null);
    }
  }
  q.pave(5.68, 6.63, 20.72, 6.12, 0, 1.46);
  q.pave(17.12, 2.16, 20.32, 3.13);
  walk(ctx, footprints, 'copper/mill-track', [-185.54, -170.2], [-177.41, -157.14], 3.39);
}
