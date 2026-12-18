// Short-range contact shadows for the building kit. Resolve the silhouettes
// once, while the draw descriptors still point to their physical owners.
// No depth texture, blur pass, extra lights or replicated gameplay state.
import {
  Mesh,
  ShaderMaterial,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
  CustomBlending,
  ZeroFactor,
  SrcColorFactor,
  OneFactor,
} from 'three';
import { qualityTier } from './destruction-batches.js';

const range = [9, 13, 17],
  limit = [160, 304, 448],
  stride = 16,
  bands = 24;
const { abs, min, max } = Math;
const heightBias = 0.0009;

function contactMesh(data) {
  const geometry = new InstancedBufferGeometry();
  // Positive local U follows the lot's +X. The second axis follows +Z
  // on a floor and points down on a wall. All faces are one-sided.
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 3));
  geometry.setIndex([0, 2, 1, 1, 2, 3]);
  geometry.instanceCount = 0;
  const names = ['aCenter', 'aClip', 'aFrame', 'aShape'];
  for (let i = 0; i < names.length; i++) geometry.setAttribute(names[i], new InterleavedBufferAttribute(data, 4, 4 * i));
  const material = new ShaderMaterial({
    uniforms: { uRange2: { value: 1 } },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -0.5,
    polygonOffsetUnits: -2,
    toneMapped: false,
    // Multiply the linear scene colour, preserving the alpha channel used
    // by other effects. Dark material never brightens under an occluder.
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    vertexShader: /* glsl */ `
      attribute vec4 aCenter, aClip, aFrame, aShape;
      uniform float uRange2;
      varying vec2 vLocal;
      flat varying vec2 vCore;
      flat varying vec3 vShape;
      void main() {
        vec2 pLocal = mix(aClip.xy, aClip.zw, position.xy);
        float s = aShape.w, c = sqrt(max(0.0,1.0-s*s));
        vLocal = mat2(c,s,-s,c)*pLocal;
        vec3 along = vec3(aFrame.x, 0.0, -aFrame.y);
        vec3 across = aCenter.w < 0.0 ? vec3(0.0,-1.0,0.0) : vec3(aFrame.y, 0.0, aFrame.x);
        vec3 p = aCenter.xyz + along * pLocal.x + across * pLocal.y;
        vec3 eye = cameraPosition - aCenter.xyz;
        float d2 = dot(eye,eye)*abs(aCenter.w);
        float fade = 1.0 - smoothstep(0.46*uRange2,uRange2,d2);
        vCore = aFrame.zw;
        vShape = vec3(aShape.x*fade, aShape.y, aShape.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vLocal;
      flat varying vec2 vCore;
      flat varying vec3 vShape;
      void main() {
        // Rounded rectangle in metres. The tight contact at the root
        // and a wider penumbra use the same uncut profile on every tile.
        vec2 q = max(abs(vLocal)-vCore+vShape.z, vec2(0.0));
        float t = clamp((length(q)-vShape.z)*vShape.y,0.0,1.0);
        float wide = 1.0 - t;
        float tight = max(0.0,1.0-4.0*t);
        float ao = vShape.x*(0.83*wide*wide + 0.17*tight*tight);
        gl_FragColor = vec4(1.0 - ao*vec3(0.88,0.95,0.79),1.0);
      }`,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = 'Bellwater — interior contacts';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = -8;
  mesh.matrixAutoUpdate = false;
  mesh.raycast = () => {};
  return mesh;
}

// The only retained references are physical parts. Do not retain the room's
// draw descriptors, transient materials or geometry in the runtime list.
function patch(list, source, surface, position, bounds, c, s, w, d, spread, opacity, rounded, distance) {
  const [x0, z0, x1, z1] = bounds;
  if (x1 - x0 < 0.003 || z1 - z0 < 0.003) return;
  const data = new Float32Array([
    ...position,
    distance,
    x0,
    z0,
    x1,
    z1,
    c,
    s,
    w,
    d,
    opacity,
    1 / spread,
    rounded,
    Math.sin(source.turn),
  ]);
  list.push({
    source: source.owner,
    surface: surface.owner,
    finish: surface.finish,
    tier: max(source.tier, surface.tier),
    data,
    next: null,
  });
}

// A table may bridge four floor fragments. Clip one continuous silhouette
// against the real tiles; each patch disappears with either end of the pair.
// The same operation keeps stock shadows inside a narrow shelf or table.
function horizontal(room, list, source, surface, spread, opacity, type) {
  const { x, z } = source;
  const seam = type === 'seam',
    soft = type === 'open',
    stock = type === 'stock';
  const pad = seam ? 0.035 : 0;
  const w = source.w * (soft ? 0.32 : 0.5) + (source.w <= source.d ? pad : 0),
    d = source.d * (soft ? 0.32 : 0.5) + (source.d < source.w ? pad : 0);
  const u = seam && w > d ? w : w + spread,
    v = seam && d > w ? d : d + spread;
  // The texture frame follows a turned item. The clipping frame stays on the receiver.
  const ca = abs(Math.cos(source.turn)),
    sa = abs(Math.sin(source.turn));
  const clipX = ca * u + sa * v,
    clipZ = sa * u + ca * v;
  const x0 = max(-clipX, surface.x0 - x),
    x1 = min(clipX, surface.x1 - x),
    z0 = max(-clipZ, surface.z0 - z),
    z1 = min(clipZ, surface.z1 - z);
  if (x1 - x0 < 0.003 || z1 - z0 < 0.003) return;
  // Do not shade through a raised opaque layer that has the very same
  // physical lifetime. In partial overlaps the depth test masks the rest.
  if (surface.covers)
    for (const upper of surface.covers) {
      if (
        upper.top > surface.top &&
        upper.x0 <= x + x0 + 0.0001 &&
        upper.x1 >= x + x1 - 0.0001 &&
        upper.z0 <= z + z0 + 0.0001 &&
        upper.z1 >= z + z1 - 0.0001
      )
        return;
    }
  const { c, s } = room;
  const corner = seam ? 0 : min(w, d, source.round || soft ? Infinity : spread * 0.52);
  patch(
    list,
    source,
    surface,
    [room.x + c * x + s * z, surface.top + heightBias, room.z - s * x + c * z],
    [x0, z0, x1, z1],
    c,
    s,
    w,
    d,
    spread,
    opacity,
    corner,
    stock ? 2.25 : 1,
  );
}

function floorShadows(room, list, floors, bases) {
  for (const base of bases) {
    let spread, opacity;
    const span = max(base.w, base.d);
    switch (base.type) {
      case 'seam':
        spread = 0.58;
        opacity = 0.65;
        break;
      case 'rug':
        spread = 0.117;
        opacity = 0.44;
        break;
      case 'open':
        spread = 0.97;
        opacity = 0.472;
        break;
      case 'foot':
        spread = 0.31;
        opacity = 0.79;
        break;
      case 'tread':
        spread = 0.26 + 0.38 * base.lift;
        opacity = 0.38 * (1 - base.lift / 1.6) ** 1.25;
        break;
      default:
        spread = min(0.75, 0.32 + 0.153 * span);
        opacity = 0.75;
    }
    for (const floor of floors) {
      if (abs(base.bottom - base.lift - floor.top) > 0.054) continue;
      horizontal(room, list, base, floor, spread, opacity, base.type);
    }
  }
}

// Where a wall-mounted ledge meets plaster, project just below the underside.
// The backing panel supplies both depth and the four clipping boundaries.
function ledgeShadow(room, list, board, wall) {
  const cabinet = wall.owner.role === 'prop';
  const side = wall.w < wall.d;
  const width = side ? board.d : board.w,
    depth = side ? board.w : board.d;
  if (width < 0.56 || depth < 0.155) return;
  if (!cabinet && (depth > 0.51 || width < depth * 1.65)) return;
  const nx = side ? -Math.sign(wall.x) : 0,
    nz = side ? 0 : -Math.sign(wall.z);
  const x = side ? wall.x + nx * wall.w * 0.5 : board.x,
    z = side ? board.z : wall.z + nz * wall.d * 0.5;
  const distance = nx * (board.x - x) + nz * (board.z - z);
  if (board.bottom > wall.top || (!nx && !nz)) return;
  const overhang = distance + depth * 0.5;
  // Keep a narrow lip under a projecting countertop or bookcase shelf.
  // A flush facing and an open, legged table offer no receiving face.
  if (cabinet) {
    if (overhang < 0.018 || overhang > 0.24 || board.bottom < wall.bottom + 0.21) return;
  } else if (distance < 0 || distance > depth * 0.5 + 0.018) return;
  const center = nz * (wall.x - x) - nx * (wall.z - z);
  const extent = 0.5 * (side ? wall.d : wall.w);
  const half = width * 0.5;
  const spread = cabinet ? min(0.204, 0.066 + 1.42 * overhang) : 0.162 + 0.53 * depth;
  const u0 = max(-half - spread, center - extent),
    u1 = min(half + spread, center + extent),
    v1 = min(0.026 + spread, board.bottom - wall.bottom);
  const c = room.c * nz - room.s * nx,
    s = room.s * nz + room.c * nx;
  patch(
    list,
    board,
    wall,
    [room.x + room.c * x + room.s * z + s * heightBias, board.bottom, room.z - room.s * x + room.c * z + c * heightBias],
    [u0, 0, u1, v1],
    c,
    s,
    half,
    0.026,
    spread,
    cabinet ? 0.445 : 0.54,
    0.022,
    -1.96,
  );
}

function stockShadows(room, list, display) {
  for (const board of display.surfaces) {
    if (display.back && board !== display.back) ledgeShadow(room, list, board, display.back);
    for (const item of display.stock) {
      if (
        abs(item.bottom - board.top) > 0.023 ||
        item.x < board.x0 ||
        item.x > board.x1 ||
        item.z < board.z0 ||
        item.z > board.z1
      )
        continue;
      if (item.w > board.w + 0.075 || item.d > board.d + 0.075) continue;
      const spread = min(0.235, 0.081 + min(item.w, item.d) * 0.31);
      horizontal(room, list, item, board, spread, 0.68, 'stock');
    }
  }
}

// An upright piece in the room frame. Only aligned, rectangular, rendered
// surfaces can receive a shadow. Curved or turned wares are rounded casters.
function local(room, desc, owner) {
  const dx = desc.x - room.x,
    dz = desc.z - room.z;
  const x = room.c * dx - room.s * dz,
    z = room.s * dx + room.c * dz;
  const angle = (desc.yaw ?? room.yaw) - room.yaw;
  const turns = Math.round(angle / (Math.PI / 2));
  const swap = turns & 1;
  const w = swap ? desc.d : desc.w,
    d = swap ? desc.w : desc.d;
  const turn = angle - turns * (Math.PI / 2);
  return {
    x,
    z,
    w,
    d,
    x0: x - w / 2,
    x1: x + w / 2,
    z0: z - d / 2,
    z1: z + d / 2,
    top: desc.y + desc.h / 2,
    bottom: desc.y - desc.h / 2,
    round: !!(desc.geometry || desc.visualGeometry),
    turn: abs(turn) > 0.0005 ? turn : 0,
    lift: 0,
    owner,
    tier: desc.priority ?? 0,
    type: '',
  };
}

const carpets = new Set(['rug', 'cloth', 'blossom', 'windrose', 'runner', 'kilim', 'roseRunner', 'marinerRunner', 'astralRunner']);
function collect(room, descriptors) {
  const floors = [],
    bases = [],
    finishes = [],
    list = [];
  const displays = new Map();
  for (const desc of descriptors) {
    const { owner, id, role, w, h, d } = desc;
    const physical = owner.id === id;
    const wall = owner.role === 'wall' || owner.role === 'pillar';
    const prop = owner.role === 'prop';
    if (!(wall || prop || owner.role === 'floor' || (physical && role === 'stair'))) continue;
    if (desc.pitch || desc.roll || w < 0.062 || d < 0.062 || h < 0.01) continue;
    const mat = desc.mat ?? desc.visualMat;
    const rug = !physical && owner.role === 'floor' && carpets.has(mat) && h < 0.05 && min(w, d) > 0.74;
    const finish =
      !physical &&
      owner.role === 'floor' &&
      (mat === 'cobble' || mat === 'wood' || mat === 'plank') &&
      h <= 0.05 &&
      min(w, d) > 0.15;
    if (!physical && !rug && !finish && ((!wall && !prop) || h < 0.046)) continue;
    const part = local(room, desc, owner);
    const minEdgeX = room.halfW - abs(part.x),
      minEdgeZ = room.halfD - abs(part.z);
    if (minEdgeX < -0.02 || minEdgeZ < -0.02) {
      // A keep wall can have its centre beyond the marked room but its
      // entire inner face still meets the floor of the passage.
      if (!physical || !wall || part.round || minEdgeX + part.w / 2 < -0.01 || minEdgeZ + part.d / 2 < -0.01) continue;
    }
    const level = room.y + (room.tall && part.bottom > room.y + room.upper - 0.08 ? room.upper : 0);
    const onFloor = abs(part.bottom - level) < 0.065;
    if (physical && role === 'floor') {
      if (
        part.turn ||
        part.round ||
        (abs(part.top - room.y) > 0.06 && (!room.tall || abs(part.top - room.y - room.upper) > 0.06))
      )
        continue;
      // Footings overlap outside plaster slightly. Keep the projection
      // indoors even at an open corner or an oblique, low view.
      const hx = room.halfW - 0.19,
        hz = room.halfD - 0.19;
      part.x0 = max(part.x0, -hx);
      part.x1 = min(part.x1, hx);
      part.z0 = max(part.z0, -hz);
      part.z1 = min(part.z1, hz);
      floors.push(part);
      continue;
    }
    if (finish) {
      if (!part.turn && !part.round && part.top - level > 0.004 && part.top - level <= 0.05) finishes.push(part);
      continue;
    }
    if (rug) {
      if (onFloor) {
        part.type = 'rug';
        bases.push(part);
      }
      continue;
    }
    if (physical && onFloor) {
      if (wall && !part.round && max(w, d) > min(w, d) * 1.45) part.type = 'seam';
      bases.push(part);
    }
    if (physical && role === 'stair' && !onFloor && part.bottom > level && part.bottom - level < 1.56) {
      part.type = 'tread';
      part.lift = part.bottom - level;
      bases.push(part);
    }
    if (!wall && !prop) continue;
    if (!physical && (minEdgeX < 0.17 || minEdgeZ < 0.17)) continue;
    let display = displays.get(owner);
    if (!display) {
      display = { back: null, surfaces: [], stock: [] };
      displays.set(owner, display);
      // Hidden solid proxies for tables and looms enclose empty space.
      // Their open silhouette has less weight than a solid cabinet.
      if (prop && owner.hidden && owner.flat) {
        const shape = local(room, owner, owner);
        shape.type = 'open';
        bases.push(shape);
      }
    }
    if (physical) {
      if (!part.turn && !part.round && (wall ? min(w, d) < 0.49 : h > 0.27)) display.back = part;
      if (wall) continue;
    }
    if (!physical && onFloor && owner.hidden) {
      part.type = 'foot';
      bases.push(part);
      continue;
    }
    const board =
      !part.turn &&
      !part.round &&
      max(w, d) > 0.47 &&
      min(w, d) > 0.153 &&
      (physical || (h <= 0.19 && (mat === 'wood' || mat === 'plank' || mat === 'stone' || mat === 'panel')));
    if (board) display.surfaces.push(part);
    else if (!physical && max(w, d) < 1.12 && h < 0.87 && mat !== 'glow' && mat !== 'grass') display.stock.push(part);
  }
  if (floors.length) {
    // In the inn and barn the top visible plane can be a thin wooden
    // or cobbled facing above the collision surface. Even an oversized
    // facing must never cast into a hole in its underlying foundation.
    const n = floors.length;
    for (const finish of finishes)
      for (let i = 0; i < n; i++) {
        const tile = floors[i];
        if (abs(finish.top - tile.top) > 0.055) continue;
        const x0 = max(tile.x0, finish.x0),
          x1 = min(tile.x1, finish.x1);
        const z0 = max(tile.z0, finish.z0),
          z1 = min(tile.z1, finish.z1);
        if (x1 - x0 < 0.003 || z1 - z0 < 0.003) continue;
        const covers = (tile.covers ??= []);
        if (finish.owner === tile.owner && !finish.tier) covers.push(finish);
        floors.push({ x0, x1, z0, z1, top: finish.top, owner: tile.owner, finish: finish.owner, tier: finish.tier, covers });
      }
    floorShadows(room, list, floors, bases);
    for (const display of displays.values()) stockShadows(room, list, display);
  }
  return list;
}

function prepare(descriptors) {
  const rooms = new Map();
  for (const desc of descriptors) {
    const room = desc.room;
    if (!room || !desc.owner) continue;
    let items = rooms.get(room);
    if (!items) rooms.set(room, (items = []));
    items.push(desc);
  }
  const groups = [];
  for (const [room, items] of rooms) {
    const list = collect(room, items);
    if (list.length) groups.push({ x: room.x, z: room.z, radius: Math.hypot(room.halfW, room.halfD), list });
  }
  return groups;
}

// A single stream for all interiors. Repack only on a substantial camera
// translation, quality change, or damage. Distance buckets favour the closest
// contacts if the player can see several tightly-packed shops at once.
export function createArchitectureContacts(ctx, model, descriptors) {
  const groups = prepare(descriptors);
  if (!groups.length) return null;
  const data = new InstancedInterleavedBuffer(new Float32Array(limit[2] * stride), stride).setUsage(DynamicDrawUsage);
  const mesh = contactMesh(data);
  ctx.scene.add(mesh);
  const heads = new Array(bands).fill(null);
  const previous = new Array(limit[2]).fill(null);
  const span = { start: 0, count: 0 };
  let last = ctx.camera,
    grade = -1,
    x = Infinity,
    y = Infinity,
    z = Infinity;
  function update(camera = ctx.camera, force = false) {
    const eye = camera?.position;
    if (!eye) return;
    last = camera;
    const tier = qualityTier(ctx.quality);
    if (!force && grade === tier && (eye.x - x) ** 2 + (eye.y - y) ** 2 + (eye.z - z) ** 2 < 0.36) return;
    grade = tier;
    x = eye.x;
    y = eye.y;
    z = eye.z;
    const radius = range[tier],
      cap = limit[tier];
    const maxD2 = (radius + 1) ** 2;
    heads.fill(null);
    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      if ((group.x - x) ** 2 + (group.z - z) ** 2 > (group.radius + radius + 1) ** 2) continue;
      const list = group.list;
      for (let j = 0; j < list.length; j++) {
        const row = list[j],
          a = row.data;
        if (row.tier > tier || row.source.broken || row.surface.broken || row.finish?.broken) continue;
        if (a[3] > 0 && y + 0.64 < a[1]) continue;
        const d2 = ((a[0] - x) ** 2 + (a[1] - y) ** 2 + (a[2] - z) ** 2) * abs(a[3]);
        if (d2 >= maxD2) continue;
        const bin = Math.floor(d2 * (bands / maxD2));
        row.next = heads[bin];
        heads[bin] = row;
      }
    }
    let n = 0,
      changed = false,
      cutoff = radius * radius;
    for (let i = 0; i < bands; i++) {
      for (let row = heads[i]; row; row = row.next) {
        if (n === cap) break;
        if (previous[n] !== row) {
          previous[n] = row;
          data.array.set(row.data, n * stride);
          changed = true;
        }
        n++;
      }
      if (n === cap) {
        cutoff = min(cutoff, (maxD2 * i) / bands);
        break;
      }
    }
    mesh.material.uniforms.uRange2.value = max(cutoff, 1);
    // A hit in another district should not trigger a local GPU upload.
    // Clear the discarded suffix in case this frame is skipped by the renderer.
    for (let i = n; i < mesh.geometry.instanceCount; i++) previous[i] = null;
    mesh.geometry.instanceCount = n;
    mesh.visible = n > 0;
    if (changed) {
      span.count = n * stride;
      data.updateRanges[0] = span;
      data.needsUpdate = true;
    }
  }
  const unsubscribe = model.onChange(() => update(last, true));
  update(ctx.camera);
  return {
    update,
    dispose() {
      unsubscribe();
      ctx.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      groups.length = 0;
      heads.fill(null);
      previous.fill(null);
    },
  };
}
