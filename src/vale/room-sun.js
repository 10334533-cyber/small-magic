// Local shafts for small occupied houses. Everything here is visual. The
// aperture is computed only when visiting the room, from the actual rendered
// fittings and the live daylight direction. Nothing is added to a shadow map.
import * as T from 'three';
import { displaced } from './water-spells.js';

const UP = new T.Vector3(0, 1, 0),
  N = 18;

// Half-extent of the rendered unit box projected onto an arbitrary axis.
function reach(m, i, v) {
  return (
    0.5 *
    (Math.abs(v.x * m[i] + v.y * m[i + 1] + v.z * m[i + 2]) +
      Math.abs(v.x * m[i + 4] + v.y * m[i + 5] + v.z * m[i + 6]) +
      Math.abs(v.x * m[i + 8] + v.y * m[i + 9] + v.z * m[i + 10]))
  );
}

// Keep the largest contiguous clear rectangle. A tiny chink behind a shelf
// or a sliver between two market awnings should give no shaft at all.
function largest(grid, width, height) {
  const run = new Uint8Array(N);
  let best = null;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      run[i] = grid[j * N + i] ? 0 : run[i] + 1;
      let rows = run[i];
      for (let x = i; x >= 0 && rows; x--) {
        rows = Math.min(rows, run[x]);
        const w = ((i + 1 - x) * width) / N,
          h = (rows * height) / N;
        if (w < 0.41 || h < 0.34 || best?.area >= w * h) continue;
        best = {
          area: w * h,
          w,
          h,
          u: width * (((i + 1 + x) / N) * 0.5 - 0.5),
          v: height * ((j + 1 - 0.5 * rows) / N - 0.5),
        };
      }
    }
  return best;
}

function clear(ctx, p, sun, into, floor) {
  const { world, destruction: d } = ctx;
  // Beyond the host room, check adjacent houses, arcades, trees and cover.
  const reach = 24;
  if (
    d.ray(p, into, (p.y - floor) / sun.y) != null ||
    d.ray(p, sun, reach) != null ||
    world.coverRay?.(p, sun, reach) != null
  )
    return false;
  for (const tree of world.nearTreesOnSegment?.(p.x, p.z, p.x + sun.x * reach, p.z + sun.z * reach, 0) ?? []) {
    if (tree.down) continue;
    for (const [x, y, z, r] of tree.clumps ?? []) {
      const dx = x - p.x,
        dy = y - p.y,
        dz = z - p.z,
        t = dx * sun.x + dy * sun.y + dz * sun.z;
      if (t > 0 && dx * dx + dy * dy + dz * dz - t * t < r * r) return false;
    }
  }
  return true;
}

function opening(ctx, room, part, door) {
  const { lot, parts, c, s } = room,
    sun = ctx.air.uniforms.uSun.value;
  const id = part.id.slice(0, door ? -7 : -5),
    head = door ? part : ctx.destruction.parts.get(id + '-lintel');
  if (!head || ctx.destruction.parts.has(id + '-pane')) return;
  const side = id.includes('/side-0-');
  const normal = side ? new T.Vector3(c, 0, -s) : new T.Vector3(s, 0, c);
  if (normal.x * (part.x - lot.x) + normal.z * (part.z - lot.z) < 0) normal.negate();
  const incidence = normal.dot(sun);
  if (incidence < 0.33 || sun.y < 0.25) return;
  const axis = UP.clone().cross(normal);
  const width = (side ? part.d : part.w) - 0.16,
    base = door ? lot.y + 0.48 : part.top,
    height = head.bottom - base - 0.16;
  const center = new T.Vector3(part.x, (head.bottom + base) * 0.5, part.z).addScaledVector(
    normal,
    -0.5 * (side ? part.w : part.d) - 0.04,
  );

  // Parallel projection onto the inner face. Include noncolliding details,
  // notably hanging awnings. Cross-check on the ground plane so distant
  // oblique walls don't cast a false shadow over the entire opening.
  const right = axis.clone().addScaledVector(normal, -sun.dot(axis) / incidence),
    up = UP.clone().addScaledVector(normal, -sun.y / incidence);
  const fx = new T.Vector3(1, -sun.x / sun.y, 0),
    fz = new T.Vector3(0, -sun.z / sun.y, 1);
  const grid = new Uint8Array(N * N),
    delta = new T.Vector3();
  for (const owner of parts)
    for (const slot of owner.draw ?? []) {
      const m = slot.batch.poses,
        i = 16 * slot.i;
      if (m[i + 13] + reach(m, i, UP) < lot.y + 0.06) continue;
      delta.fromArray(m, i + 12).sub(center);
      const u = delta.dot(right),
        w = reach(m, i, right) + 0.02;
      if (Math.abs(u) >= width * 0.5 + w) continue;
      const v = delta.dot(up),
        h = reach(m, i, up) + 0.02;
      if (Math.abs(v) >= height * 0.5 + h) continue;
      if (Math.abs(delta.dot(fx)) > reach(m, i, fx) + 0.5 * (width * Math.abs(axis.x) + height * Math.abs(fx.y))) continue;
      if (Math.abs(delta.dot(fz)) > reach(m, i, fz) + 0.5 * (width * Math.abs(axis.z) + height * Math.abs(fz.y))) continue;
      const x0 = Math.max(0, Math.floor(N * (0.5 + (u - w) / width))),
        x1 = Math.min(N, Math.ceil(N * (0.5 + (u + w) / width)));
      const y0 = Math.max(0, Math.floor(N * (0.5 + (v - h) / height))),
        y1 = Math.min(N, Math.ceil(N * (0.5 + (v + h) / height)));
      for (let j = y0; j < y1; j++) grid.fill(1, j * N + x0, j * N + x1);
    }
  const rect = largest(grid, width, height);
  if (!rect || rect.area < (door ? 0.78 : 0.37)) return;
  center.addScaledVector(axis, rect.u);
  center.y += rect.v;
  const into = sun.clone().negate(),
    floor = lot.y + 0.047,
    box = new T.Box3();
  for (const a of [-0.5, 0, 0.5])
    for (const b of [-0.5, 0, 0.5]) {
      const p = center.clone().addScaledVector(axis, a * rect.w);
      p.y += b * rect.h;
      if (!clear(ctx, p, sun, into, floor)) return;
      box.expandByPoint(p);
      box.expandByPoint(p.addScaledVector(into, (p.y - floor) / sun.y));
    }
  return {
    id,
    door,
    center,
    axis: axis.multiplyScalar(0.5 * rect.w),
    half: 0.5 * rect.h,
    floor,
    box,
    right: right.multiplyScalar(2 / rect.w),
    up: up.multiplyScalar(2 / rect.h),
    depth: normal.multiplyScalar(-1 / incidence),
    score: rect.area * incidence,
  };
}

function choose(ctx, room) {
  // Favour a real unglazed window, including the side windows of cottages.
  // Only a shaded house may fall back to its unobstructed street entrance.
  let best = null;
  for (const door of [false, true]) {
    for (const p of room.parts) {
      if (!(door ? /\/ground-(front|back)-header$/ : /\/(ground-(front|back)-[ew]|side-0--?1)-sill$/).test(p.id)) continue;
      const a = opening(ctx, room, p, door);
      if (a && (!best || a.score > best.score)) best = a;
    }
    if (best) break;
  }
  return best;
}

// One back-facing prism and a little dust in the same additive draw. The
// prism's near end is the clear aperture and its far end lies flat on the
// floor. Only the exit face contributes, even with the eye inside the shaft.
function lightMesh(air) {
  const cube = new T.BoxGeometry(2, 2, 2);
  const points = Array.from(cube.attributes.position.array),
    indices = Array.from(cube.index.array);
  const seeds = Array(cube.attributes.position.count).fill(0);
  cube.dispose();
  for (let i = 1; i <= 32; i++) {
    const k = seeds.length;
    points.push(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0);
    seeds.push(i, i, i, i);
    indices.push(k, k + 2, k + 1, k, k + 3, k + 2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('aDust', new T.Float32BufferAttribute(seeds, 1));
  geometry.setIndex(indices);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    side: T.BackSide,
    blending: T.AdditiveBlending,
    uniforms: {
      uNow: air.uNow,
      uSun: air.uSun,
      uSunCol: air.uSunCol,
      uOrigin: { value: new T.Vector3() },
      uAxis: { value: new T.Vector3() },
      uHalf: { value: 0 },
      uFloor: { value: 0 },
      uGain: { value: 0 },
      uEye: { value: new T.Vector4() },
    },
    vertexShader: /* glsl */ `
      uniform vec3 uOrigin,uAxis,uSun;
      uniform float uHalf,uFloor,uNow;
      attribute float aDust;
      varying vec4 vQ,vRay;
      void main(){
        vec2 uv=position.xy;
        float travel=.5-.5*position.z, brightness=0.;
        if(aDust>0.){
          // Stable, slow eddies. No birth/death flashes when the clock stops.
          float room=fract(dot(floor(uOrigin.xz+.5),vec2(.234,.813)));
          float phase=aDust*2.4+6.283*room, drift=phase+uNow*(.22+.17*fract(aDust*.43));
          uv=1.36*(fract(aDust*vec2(.618034,.414214)+room*vec2(.66,1.23))-.5)+.156*vec2(sin(drift),cos(phase+.8*drift));
          travel=.14+.72*fract(.764*aDust+.53*room)+.07*sin(.78*drift);
          brightness=.47+.27*sin(1.22*drift)+.14*cos(phase);
        }
        vec3 p=uOrigin+uAxis*uv.x+vec3(0.,uv.y*uHalf,0.);
        float t=travel*(p.y-uFloor)/uSun.y;
        p-=uSun*t;
        vec4 eye=viewMatrix*vec4(p,1.);
        if(aDust>0.){
          float size=.008+.014*fract(.371*aDust)*mix(.58,1.,smoothstep(1.45,3.18,-eye.z));
          eye.xy+=position.xy*size;
          float fade=smoothstep(.58,1.48,-eye.z)*(1.-smoothstep(5.,8.5,-eye.z));
          vRay=vec4(0.,0.,0.,1.+fade*brightness);
          vQ=vec4(position.xy,0.,0.);
        }else{
          vRay=vec4(eye.xyz,0.);
          vQ=vec4(uv,t,max(0.,p.y-uFloor));
        }
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunCol;
      uniform float uGain;
      uniform vec4 uEye;
      varying vec4 vRay,vQ;
      float veil(vec4 q){
        vec2 soft=1.-smoothstep(vec2(.34,.25),vec2(1.),abs(q.xy));
        // A brighter ribbon runs parallel to the sun, anchored to the
        // opening rather than to the screen or the moving particles.
        float ribbon=1.-smoothstep(.05,.35,abs(q.x+.17*q.y+.22));
        return (.96+.38*ribbon+.12*q.y)*soft.x*soft.y*smoothstep(0.,.15,q.z)*smoothstep(0.,.19,q.w);
      }
      void main(){
        if(vRay.w>.5){
          float r=dot(vQ.xy,vQ.xy);
          float grain=exp(-5.6*r)*(1.-smoothstep(.6,1.,r));
          gl_FragColor=vec4(uSunCol*vec3(1.,.99,.87),uGain*(vRay.w-1.)*grain);
          return;
        }
        // Trace the visible chord back from its exit point to the first of
        // four side planes, the opening, the floor, or the viewer.
        vec4 stepQ=uEye-vQ;
        vec2 edge=(1.-sign(stepQ.xy)*vQ.xy)/max(abs(stepQ.xy),vec2(.00001));
        float f=min(1.,min(edge.x,edge.y));
        if(uEye.z<0.)f=min(f,vQ.z/(vQ.z-uEye.z));
        if(uEye.w<0.)f=min(f,vQ.w/(vQ.w-uEye.w));
        f=max(0.,f);
        vec4 span=f*stepQ;
        // Three-node quadrature keeps the penumbra smooth at oblique angles
        // without a ray march or per-frame noise.
        float density=(5.*veil(vQ+.112702*span)+8.*veil(vQ+.5*span)+5.*veil(vQ+.887298*span))/18.;
        float path=length(vRay.xyz)*f;
        float light=.155*(1.-exp(-1.11*density*path));
        float pool=(1.-smoothstep(0.,.075,vQ.w))*max(0.,1.-dot(vQ.xy,vQ.xy));
        gl_FragColor=vec4(uSunCol*vec3(1.,.86,.65),uGain*(light+.046*pool*pool));
      }
    `,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Bellwater — sunlight in open rooms';
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  mesh.visible = false;
  return mesh;
}

function indexRooms(ctx) {
  const map = new Map();
  for (const lot of ctx.buildings.lots) {
    if (!['merchant', 'port', 'farm', 'cabin', 'academy'].includes(lot.style)) continue;
    map.set(lot.id, { lot, parts: [], c: Math.cos(lot.yaw), s: Math.sin(lot.yaw), sun: new T.Vector3() });
  }
  for (const p of ctx.destruction.parts.values()) map.get(p.group)?.parts.push(p);
  return Array.from(map.values());
}

export function createRoomSun(ctx) {
  const { scene, destruction: d } = ctx;
  const air = ctx.air.uniforms,
    delta = new T.Vector3(),
    matrix = new T.Matrix4(),
    frustum = new T.Frustum();
  const ease = T.MathUtils.smoothstep;
  let rooms,
    mesh,
    active = null;
  // Register a dormant mesh before the normal shader warm-up. A device
  // starting on Low does no room indexing and creates no GPU resources.
  function prepare() {
    mesh = lightMesh(air);
    scene.add(mesh);
    rooms = indexRooms(ctx);
  }
  if (ctx.quality !== 'low' && !ctx.headless) prepare();
  function update(dt, camera = ctx.camera) {
    active = null;
    if (mesh) mesh.visible = false;
    if (ctx.quality === 'low' || !camera || ctx.headless) return;
    if (!rooms) prepare();
    const eye = camera.position;
    for (const room of rooms) {
      const { lot, c, s } = room,
        dx = eye.x - lot.x,
        dz = eye.z - lot.z,
        y = eye.y - lot.y;
      if (Math.abs(dx) > 9 || Math.abs(dz) > 9 || y < 0.07 || y > 3.25) continue;
      const x = Math.abs(c * dx - s * dz),
        z = Math.abs(s * dx + c * dz);
      // The threshold can be seen from a step outside. Fade under the
      // lintel and along the walls, never brighten a street-facing wall.
      const through = 1 - ease(x, 0.8, 1.17);
      const edge = Math.min(lot.w / 2 - x, lot.d / 2 - z + through * 1.88);
      if (edge < 0.23) continue;
      if (room.revision !== d.revision || room.nativeRevision !== d.nativeRevision) {
        const reset = room.revision !== d.revision && (!d.broken || d.broken < room.losses);
        room.revision = d.revision;
        room.nativeRevision = d.nativeRevision;
        // A wall may leave this aperture intact in the authored model
        // while the native body has already been lifted or cut away.
        room.damaged = room.parts.some(displaced);
        if (room.damaged || reset) room.beam = undefined;
        room.losses = d.broken;
      }
      if (room.damaged) continue;
      // A felled or restored tree can change a window's daylight even when
      // all of the supports in this house survived.
      const trees = ctx.vegetation?.revision;
      if (room.beam === undefined || room.trees !== trees || !room.sun.equals(air.uSun.value)) {
        room.trees = trees;
        room.sun.copy(air.uSun.value);
        room.beam = choose(ctx, room);
      }
      const a = room.beam;
      if (
        !a ||
        !frustum
          .setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
          .intersectsBox(a.box)
      )
        continue;
      const fade =
        ease(edge, 0.23, 1.11) *
        (1 - ease(y, 2.58, 3.25)) *
        ease(y, 0.07, 0.56) *
        (1 - ease(a.box.distanceToPoint(eye), 6.1, 8.7));
      if (fade < 0.008) continue;
      const u = mesh.material.uniforms;
      u.uOrigin.value.copy(a.center);
      u.uAxis.value.copy(a.axis);
      u.uFloor.value = a.floor;
      u.uHalf.value = a.half;
      delta.subVectors(eye, a.center);
      const q = u.uEye.value.set(delta.dot(a.right), delta.dot(a.up), delta.dot(a.depth), eye.y - a.floor);
      // Keep point-blank combat legible while walking through the shaft.
      const inside = ease(q.z, -0.12, 0.13) * (1 - ease(Math.max(Math.abs(q.x), Math.abs(q.y)), 0.34, 1.29));
      u.uGain.value = fade * (a.door ? 0.67 : 1) * (1 - 0.61 * inside);
      mesh.visible = true;
      active = a;
      break;
    }
  }
  function dispose() {
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    mesh = rooms = active = null;
  }
  return {
    update,
    dispose,
    stats: () => ({ id: active?.id ?? null, draws: active ? 1 : 0, gain: active ? mesh.material.uniforms.uGain.value : 0 }),
  };
}
