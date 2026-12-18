import * as T from 'three';
import { AIR } from '../air.js';

const { sin, cos, PI } = Math,
  { smoothstep } = T.MathUtils;
// Coordinates select existing stems, never bare ground. Each visitor has
// two preferred flowers, a signed sweep and an arrival offset. Sharing
// a slow rhythm prevents two visitors landing on a single flower.
const gardens = [
  {
    name: 'Orchard Road',
    hedge: true,
    period: 5.07,
    roots: [
      [-137.26, 119.13],
      [-136.96, 118.18],
      [-136.48, 119.13],
      [-136.31, 118.22],
    ],
    routes: [
      [0, 1, -0.42, 0.22],
      [0, 2, 0.29, 1.1],
      [1, 3, -0.27, 0.35],
    ],
  },
  {
    name: 'Cider Hill',
    period: 5.2,
    roots: [
      [-221.53, 51.9],
      [-220.74, 51.63],
      [-220.02, 51.2],
      [-219.98, 52.48],
      [-219.94, 52.25],
    ],
    routes: [
      [1, 0, 0.45, 0.4],
      [3, 2, -0.45, 1.25],
      [4, 1, -0.33, 0.1],
    ],
  },
  {
    name: 'Hollow Inn',
    period: 4.76,
    roots: [
      [-15.34, 91.79],
      [-14.48, 90.85],
    ],
    routes: [
      [0, 1, 0.51, 0.22],
      [1, 0, 0.45, 0.05],
    ],
  },
];

// Measured in millimetres. The forewing has a long leading edge, the
// hindwing a scalloped skirt. Both fold about the thorax, independently.
function wings() {
  const xyz = [],
    wash = [],
    index = [];
  function vertex(x, y, z, kind, ink) {
    xyz.push(x, y, z);
    wash.push(kind, ink);
    return xyz.length / 3 - 1;
  }
  function lobe(side, kind, cx, cz, outline) {
    const centre = vertex(side * cx, kind, cz, kind, 0.82);
    // The fraction encodes alternating edges of a wing cell, so radial
    // veins follow the same fan as the folding lobes. No extra UVs.
    for (let i = 0; i < outline.length; i++) {
      const [x, z] = outline[i];
      const edge = kind + (i % 2 ? .25 : -.25);
      const band = kind === 1 && z > 35 ? 0.68 : 0.84;
      vertex(side * (cx + (x - cx) * band), kind, cz + (z - cz) * band, edge, 1.06 - 0.28 * (x / 90));
      vertex(side * x, kind, z, edge, 0);
    }
    for (let i = 0; i < outline.length; i++) {
      const a = centre + 1 + 2 * i,
        b = centre + 1 + 2 * ((i + 1) % outline.length);
      index.push(centre, a, b, a, a + 1, b + 1, b + 1, b, a);
    }
  }
  for (const s of [-1, 1]) {
    lobe(s, 2, 33, -15, [
      [3, 7],
      [62, 5],
      [72, -13],
      [66, -29],
      [53, -38],
      [44, -37],
      [34, -46],
      [19, -38],
      [5, -19],
    ]);
    lobe(s, 1, 45, 19, [
      [3, 4],
      [9, 28],
      [45, 57],
      [79, 68],
      [93, 62],
      [94, 47],
      [85, 28],
      [77, 9],
      [55, -6],
      [16, -8],
    ]);
    const i = vertex(2 * s, 2, 20, 0, 0);
    vertex(5 * s, 1, 20, 0, 0);
    vertex(17 * s, 12, 41, 0, 0);
    index.push(i, i + 1, i + 2);
  }
  const tail = vertex(0, -2, -34, 0, 0),
    head = vertex(0, 2, 26, 0, 0);
  for (let j = 0; j < 5; j++) vertex(5 * cos(j * PI * 0.4), 5 * sin(j * PI * 0.4), 11, 0, 0);
  for (let j = 0; j < 5; j++) {
    const p = head + 1 + j,
      q = head + 1 + ((j + 1) % 5);
    index.push(tail, p, q, head, q, p);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('aWash', new T.Float32BufferAttribute(wash, 2));
  g.setIndex(index);
  return g;
}

function paint(air) {
  return new T.ShaderMaterial({
    uniforms: air.uniforms,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    vertexShader: `
      attribute vec2 aWash;
      attribute vec4 aFold, aTint;
      varying vec4 vTint;
      varying vec3 vWorld, vWing;
      void main(){
        vec3 p=position;
        float kind=floor(aWash.x+.5);
        if(kind>0.) {
          vec2 h=kind==1.?aFold.xy:aFold.zw;
          float x=abs(p.x)-3.;
          p.xy=vec2(sign(p.x)*(3.+x*h.x),p.y+x*h.y);
        }
        vWing=vec3(abs(position.x),(aWash.x-kind)*4.,aWash.y);
        vTint=aTint;
        vWorld=(instanceMatrix*vec4(p*.001,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
      }`,
    fragmentShader:
      AIR +
      `
      varying vec4 vTint;
      varying vec3 vWorld, vWing;
      void main(){
        vec3 ink=vec3(.047,.023,.039);
        // A high rim of ink between the coloured cells, each with its
        // own cream scale on the dark fringe. Fade at subpixel sizes.
        vec2 p=vWing.yz;
        float width=clamp(length(fwidth(p)),.025,.95);
        float detail=1.-smoothstep(.24,.9,width);
        float vein=smoothstep(.38,.98,abs(p.x))*detail;
        float tip=length(vec2(p.x,(p.y-.275)*3.1));
        vec3 dye=vTint.rgb*(.61+.006*vWing.x+.29*p.y-.65*vein);
        ink=mix(ink,dye,smoothstep(.33,.82,p.y));
        ink=mix(ink,vec3(1.,.92,.72),detail*(1.-smoothstep(.24-width,.38+width,tip)));
        vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        vec3 col=lit(ink,.48+.52*abs(dot(n,uSun)),.86+.14*n.y);
        gl_FragColor=vec4(air(col,vWorld),vTint.a);
      }`,
  });
}

// The road uses a fixed set of five-petalled flowers. The other two beds
// use flowering fern instances which vegetation.js repacks on camera moves
// and digs. Find their new slots only when that buffer changes, and skip
// missing roots rather than leaving a visitor perched in empty space.
function flowers(site, scene) {
  if (!site.mesh) {
    site.mesh = site.hedge
      ? scene.children.find((m) => m.name === 'Bellwater — flowering hedges' && m.boundingBox?.containsPoint(site.root))
      : scene.getObjectByName('Vale fern 0');
  }
  const m = site.mesh;
  if (!m?.visible) return false;
  const { iRoot, iSize } = m.geometry.attributes;
  const buffer = site.hedge ? m.instanceMatrix : iRoot.data;
  if (site.version === buffer.version) return true;
  site.version = buffer.version;
  const count = site.hedge ? m.count : m.geometry.instanceCount;
  for (const f of site.stems) {
    f.live = false;
    for (let i = 0; i < count; i++) {
      const a = buffer.array,
        k = site.hedge ? 16 * i + 12 : i * buffer.stride;
      if (Math.abs(a[k] - f.x) > 0.009 || Math.abs(a[k + 2] - f.z) > 0.009) continue;
      if (site.hedge) {
        // The highest bloom in roads-flowers.js.
        f.base.set(a[k] + a[k - 12] * 0.177, a[k + 1] + a[k - 7] * 0.94 + 0.021, a[k + 2] + a[k - 10] * 0.177);
      } else {
        if (iSize.getW(i) < 1) continue;
        const yaw = iRoot.getW(i),
          lean = 0.02 * iSize.getZ(i);
        f.base.set(a[k] + lean * sin(yaw), a[k + 1] + 0.6 * iSize.getY(i) + 0.015, a[k + 2] + lean * cos(yaw));
        f.width = iSize.getX(i);
      }
      f.live = true;
      break;
    }
  }
  return true;
}

// Ride the same moving petal, including the lupine's camera-facing fan.
function seat(f, now, wind, camera) {
  const p = f.point.copy(f.base);
  let bend;
  if (f.width) {
    const m = camera.matrixWorld.elements;
    const k = 0.31 * f.x + 0.15 * f.z + 1.7 * now;
    bend =
      0.6 *
      ((0.78 * sin(k) + 0.22 * sin(6.1 * k)) * wind.z * Math.min(0.85, f.width) * 0.11 +
        0.04 * sin(4.32 * now + 0.37796 * 37));
    p.x += f.width * (0.03 * m[0] + 0.48 * m[4]);
    p.y += f.width * (0.03 * m[1] + 0.48 * m[5]);
    p.z += f.width * (0.03 * m[2] + 0.48 * m[6]);
  } else {
    const k = 0.53 * f.x + 0.42 * f.z + 1.78 * now;
    bend = wind.z * 0.94 * 0.94 * (0.055 * sin(k) + 0.025 * sin(2.47 * k));
  }
  p.x += wind.x * bend;
  p.z += wind.y * bend;
}

function intact(site, world) {
  const s = world.state;
  if (s) {
    const x = Math.floor((site.root.x - s.x0) / s.cell),
      z = Math.floor((site.root.z - s.z0) / s.cell);
    for (let i = z - 2; i <= z + 2; i++)
      for (let j = x - 2; j <= x + 2; j++) {
        const k = (i * s.N + j) * 4;
        if (s.data[k] > 21 || s.data[k + 1] > 6 || s.data[k + 2]) return false;
      }
  }
  for (const f of site.stems) if (Math.abs(world.dugAt(f.x, f.z)) > 0.025) return false;
  return true;
}

export function createMeadowWings(ctx) {
  const noop = () => {};
  if (ctx.headless)
    return { update: noop, reset: noop, dispose: noop, stats: () => ({ count: 0, draws: 0, triangles: 0 }) };
  const { scene, air, world } = ctx,
    U = air.uniforms;
  const beds = gardens.map(({ name, roots, routes, period, hedge }) => {
    const [x, z] = roots[0],
      root = new T.Vector3(x, world.ground(x, z), z);
    const stems = roots.map(([x, z]) => ({ x, z, base: new T.Vector3(), point: new T.Vector3() }));
    return { name, stems, routes, period, hedge, root, bounds: new T.Sphere(root.clone().setY(root.y + 0.72), 2.5) };
  });
  const g = wings(),
    mat = paint(air);
  const mesh = new T.InstancedMesh(g, mat, 3);
  const channel = () => new T.InstancedBufferAttribute(new Float32Array(12), 4).setUsage(T.DynamicDrawUsage);
  const fold = channel(),
    tint = channel();
  g.setAttribute('aFold', fold);
  g.setAttribute('aTint', tint);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name = 'Bellwater — meadow butterflies';
  mesh.raycast = noop;
  mesh.frustumCulled = false;
  scene.add(mesh);
  const palette = [0xf18333, 0xffe9ac, 0x79abe0].map((c) => new T.Color(c));
  const point = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(),
    forward = new T.Vector3();
  const frame = new T.Matrix4(),
    planes = new T.Frustum(),
    size = new T.Vector3();
  let epoch = U.uNow.value,
    patch = null;
  function draw(site, i, camera, t, far) {
    const [from, to, width, offset] = site.routes[i];
    const start = site.stems[from],
      end = site.stems[to];
    if (!start.live || !end.live) return;
    const a = start.point,
      b = end.point;
    const seed = offset * 13 + i * 2.62;
    const phase = t / site.period + offset + 0.036 * sin(0.88 * t + seed),
      leg = Math.floor(phase),
      u = phase - leg;
    const lift = smoothstep(u, 0.025, 0.175) * (1 - smoothstep(u, 0.631, 0.813));
    const beat = smoothstep(u, 0.0, 0.093) * (1 - smoothstep(u, 0.785, 0.844));
    // A continuous tangent through both landings. Vary the return
    // journey without carrying simulation state.
    const angle = PI * (leg + smoothstep(u, 0.12, 0.711)),
      c = cos(angle),
      s = sin(angle);
    const w = 2 * angle + 0.9 * t + seed,
      reach = width * (1 + 0.31 * sin(w));
    const dx = b.x - a.x,
      dz = b.z - a.z,
      span = Math.max(0.25, Math.hypot(dx, dz));
    const side = (s * reach) / span,
      slope = (c * reach + 0.62 * width * s * cos(w)) / span;
    point.lerpVectors(a, b, 0.5 - 0.5 * c);
    point.x += dz * side;
    point.z -= dx * side;
    const ground = world.ground(point.x, point.z);
    if (Math.abs(world.dugAt(point.x, point.z)) > 0.03) return;
    const hover = 0.983 + 0.094 * sin(t * 4.55 + seed) + 0.085 * sin(t * 7.91) + 0.024 * sin(t * 15 + seed);
    point.y += lift * (ground + hover - point.y);
    const d = point.distanceTo(camera.position);
    let alpha = smoothstep(d, 0.59, 1.52) * (1 - smoothstep(d, far - 5, far));
    if (!ctx.explore) {
      const eye = up.copy(point).applyMatrix4(camera.matrixWorldInverse);
      if (eye.z >= 0) return;
      const aim = ((Math.hypot(eye.x, eye.y) - 0.104) * camera.projectionMatrix.elements[5]) / -eye.z;
      alpha *= smoothstep(aim, 0.044, 0.18);
    }
    if (alpha < 0.005) return;
    // Independent banks and a short glide interrupt the quick paired
    // strokes. On the flower the wings close upright and slowly breathe.
    const stroke = t * (38.1 + 3.7 * i) + seed + 1.72 * sin(t * 3.3 + seed);
    const glide = smoothstep(sin(t * 4.8 + seed), 0.55, 0.96) * lift;
    const rest = 1.14 + 0.285 * sin(t * 2.73 + seed);
    const mid = rest + beat * (0.41 - rest - 0.26 * glide),
      swing = beat * (0.91 - 0.78 * glide);
    const lead = mid + swing * sin(stroke),
      trail = mid + 0.865 * swing * sin(stroke - 0.42);
    point.y -= 0.012 * swing * sin(stroke);
    const bank = 0.46 * lift * sin(angle + seed);
    forward.set(0.5 * dx * s + dz * slope, 0, 0.5 * dz * s - dx * slope).normalize();
    across.set(forward.z, 0, -forward.x);
    forward.y = 0.12 + 0.32 * lift * cos((PI * u) / 0.81);
    forward.normalize();
    up.crossVectors(forward, across);
    across.multiplyScalar(cos(bank)).addScaledVector(up, sin(bank));
    up.crossVectors(forward, across);
    const j = mesh.count++,
      col = palette[i],
      scale = 1.02 - 0.077 * i;
    mesh.setMatrixAt(j, frame.makeBasis(across, up, forward).scale(size.setScalar(scale)).setPosition(point));
    fold.setXYZW(j, cos(lead), sin(lead), cos(trail), sin(trail));
    tint.setXYZW(j, col.r, col.g, col.b, alpha);
  }
  function update(dt, camera = ctx.camera) {
    patch = null;
    mesh.visible = false;
    mesh.count = 0;
    if (!camera?.isCamera) return;
    const low = ctx.quality === 'low',
      far = low ? 11 : 16;
    for (const site of beds) {
      if ((low && site.hedge) || site.bounds.center.distanceToSquared(camera.position) > (far + 2.5) ** 2) continue;
      planes.setFromProjectionMatrix(frame.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (!planes.intersectsSphere(site.bounds) || !intact(site, world) || !flowers(site, scene)) return;
      const now = U.uNow.value;
      for (const f of site.stems) if (f.live) seat(f, now, U.uWind.value, camera);
      for (let i = 0; i < (low ? 2 : site.routes.length); i++) draw(site, i, camera, now - epoch, far);
      if (!mesh.count) return;
      patch = site.name;
      mesh.boundingSphere = site.bounds;
      mesh.visible = true;
      mesh.instanceMatrix.needsUpdate = fold.needsUpdate = tint.needsUpdate = true;
      return;
    }
  }
  function reset() {
    epoch = U.uNow.value;
    for (const bed of beds) bed.version = null;
    update(0);
  }
  function dispose() {
    scene.remove(mesh);
    mesh.dispose();
    g.dispose();
    mat.dispose();
  }
  update(0);
  return {
    update,
    reset,
    dispose,
    stats: () => ({ patch, count: mesh.count, draws: +mesh.visible, triangles: (mesh.count * g.index.count) / 3 }),
  };
}
