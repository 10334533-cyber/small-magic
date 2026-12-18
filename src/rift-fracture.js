import { fallout, slides } from './rift-light.js';
import * as T from 'three';

// Nine pairs of opposing banks. The joints own the movement, shared by the
// sampled cut faces, the surrounding uncut turf and the bodies carried on it.
// Distances in metres, in cast coordinates (+x right, +z along the seam).
const S = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const N = 9,
  STEPS = 12,
  ROWS = N * STEPS,
  DEPTH = [0, 0.16, 0.39, 0.69, 1.1, 1.54, 2.27, 3.05, 4.33, 5.15, 6.8, 8.2, 10, 13, 17, 22, 29];
const stone = `
  float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
  float noiseR(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
`;
export function fracture(scene, world, U) {
  const root = new T.Group();
  root.visible = false;
  scene.add(root);
  root.scale.z = -1;
  const joints = U.uRibs.value;
  const pairs = Array.from({ length: N }, (_, i) => ({
    i,
    contact: false,
    speed: 0,
    offset: 0,
    velocity: 0,
    energy: 0,
  }));
  const profile = new Float32Array(2 * (ROWS + 1));
  let seed = 8823;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const geo = new T.BufferGeometry(),
    n = DEPTH.length,
    length = 2 * (ROWS + 1) * n;
  const endHeights = world.vale ? [0, 0] : null;
  const size = length + (endHeights ? 2 : 0);
  const verts = new T.BufferAttribute(new Float32Array(3 * size), 3).setUsage(T.DynamicDrawUsage);
  const layers = [],
    indices = [],
    fault = [],
    // Invariant profile samples shared by every cast and heading.
    ledge = new Float64Array(length),
    along = new Float64Array(n * (ROWS + 1));
  for (let side = 0; side < 2; side++)
    for (let i = 0; i <= ROWS; i++) {
      const joint = rand();
      for (let j = 0; j < n; j++) {
        const k = (side * (ROWS + 1) + i) * n + j;
        layers.push(7.5 + (11 * i) / STEPS, DEPTH[j], side);
        fault.push((0.27 + joint * 0.58 + rand() * 0.52) * Math.min(1, DEPTH[j] * 0.56));
        const lip = S(0, 2.27, DEPTH[j]);
        ledge[k] = (4.4 + fault[k] * 2.3 + 0.53 * Math.sin(i * 0.83 + j * 0.37)) * lip;
        if (!side) along[i * n + j] = 7.5 + (11 * i) / STEPS + 0.29 * lip * Math.sin(i * 9 + j * 0.5);
        if (i < ROWS && j < n - 1) indices.push(k, k + 1, k + n, k + n, k + 1, k + n + 1);
      }
    }
  if (endHeights) {
    // Join the lowest rock samples so the sky cannot show below the banks.
    const stride = (ROWS + 1) * n;
    for (let i = 0; i < ROWS; i++) {
      const left = (i + 1) * n - 1, right = left + stride;
      indices.push(left, left + n, right, right, left + n, right + n);
    }
    // Close each end around the terrain notch rather than drawing a flat lip.
    for (let k = 0; k < 2; k++) {
      const first = k * ROWS * n, last = first + n - 1, tip = length + k;
      layers.push(7.5 + k * N * 11, k ? 10 : .25, .5);
      for (let j = first; j < last; j++)
        indices.push(j, j + 1, tip, tip, j + stride + 1, j + stride);
      indices.push(last, last + stride, tip);
    }
  }
  geo.setAttribute('position', verts);
  geo.setIndex(indices);
  geo.setAttribute('layer', new T.Float32BufferAttribute(layers, 3));
  const face = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { sun: U.uSun },
      vertexShader: `attribute vec3 layer;varying vec3 stratum,wp;
      void main(){stratum=layer;wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader:
        stone +
        `
      varying vec3 stratum,wp;uniform vec3 sun;
      void main(){
        vec2 p=stratum.xy+vec2(stratum.z*105.,0.);
        float grit=noiseR(p*8.),vein=noiseR(p*.84);
        float h=p.y+.36*(vein-.5)+.42*sin(.35*p.x);
        float band=fract(h*.63+.17*noiseR(p*2.4));
        vec3 clay=mix(vec3(.086,.029,.019),vec3(.31,.132,.04),vein);
        vec3 stone=mix(vec3(.081,.074,.098),vec3(.331,.249,.199),noiseR(vec2(p.x*.41,floor(h*.63))));
        vec3 c=mix(clay,stone,smoothstep(.75,3.,h));
        c=mix(c,vec3(.134,.248,.043),1.-smoothstep(.08,.33,p.y+.18*grit));
        vec3 normal=normalize(cross(dFdx(wp),dFdy(wp)));
        float key=max(0.,dot(normal,sun));
        c*= (.62+.32*grit+.32*band)*(.53+.85*key);
        c+=vec3(.225,.129,.05)*smoothstep(.86,1.,band)*(.28+.72*key);
        c=mix(c,vec3(.025,.035,.063),.88*smoothstep(2.,19.,p.y));
        c=mix(c,vec3(.35,.5,.76),.47*smoothstep(20.,112.,stratum.x));
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  );
  face.frustumCulled = false;
  root.add(face);
  const obj = new T.Object3D(),
    v = new T.Vector3(),
    w = new T.Vector3(),
    dir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0),
    col = new T.Color();
  const roots = new T.InstancedMesh(new T.CylinderGeometry(0.46, 1, 1, 5), new T.MeshBasicMaterial(), 1600);
  // Identical root tint on every segment. Keep it in the material rather
  // than allocating, filling and streaming an identical instance colour buffer.
  roots.material.color.setRGB(0.098, 0.049, 0.026);
  roots.instanceMatrix.setUsage(T.DynamicDrawUsage);
  roots.frustumCulled = false;
  root.add(roots);
  const strands = Array.from({ length: 118 }, (_, i) => ({
    side: i % 2,
    row: 3 + Math.floor(rand() * 76),
    reach: 0.65 + rand() ** 2 * 4.8,
    bend: rand() * 2 - 1,
    phase: rand() * 19,
  }));
  const hit = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshBasicMaterial({ vertexColors: true }), 300);
  const normal = hit.geometry.attributes.normal;
  const tints = [];
  for (let i = 0; i < normal.count; i++) {
    const f = 0.6 + 0.36 * normal.getY(i) + 0.13 * normal.getX(i);
    tints.push(f, f, f + 0.05);
  }
  hit.geometry.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  hit.instanceMatrix.setUsage(T.DynamicDrawUsage);
  hit.setColorAt(0, col);
  hit.instanceColor.setUsage(T.DynamicDrawUsage);
  hit.frustumCulled = false;
  root.add(hit);
  const stones = Array.from({ length: 300 }, (_, i) => ({
    row: Math.floor(3 + rand() * 92),
    side: i % 2,
    depth: 4 + Math.floor(rand() * 6),
    r: 0.12 + 0.93 * rand() ** 3,
    slip: i < 170 ? 0 : 1,
    spin: rand() * 4 - 2,
    throw: rand(),
    alive: false,
    p: new T.Vector3(),
    vel: new T.Vector3(),
    angle: 0,
  }));
  const illuminate = fallout(root, U.uSun, rand);
  for (let i = 170; i < stones.length; i++) {
    const [time, side, z] = slides[(i - 170) % slides.length];
    const b = stones[i];
    b.slip = time + rand() * 0.4;
    b.side = side > 0 ? 1 : 0;
    b.row = Math.round(((z - 7.5 + rand() * 5 - 2.5) * STEPS) / 11);
  }
  let landed = 0,
    heading = null;
  function clear() {
    root.visible = false;
    for (const j of joints) j.set(0, 0, 0, 0);
    for (const s of pairs) Object.assign(s, { contact: false, speed: 0, offset: 0, velocity: 0, energy: 0 });
    occupants.fill(null);
    for (const b of stones) b.alive = false;
    hit.visible = false;
    hit.count = 0;
    illuminate(-1);
    landed = 0;
    heading = null;
  }
  function sample(origin, forward) {
    if (heading === Math.atan2(forward.x, forward.z)) return;
    heading = Math.atan2(forward.x, forward.z);
    root.position.copy(origin);
    root.rotation.y = Math.atan2(forward.x, forward.z) + Math.PI;
    for (let s = 0; s < 2; s++)
      for (let i = 0; i <= ROWS; i++) {
        const d = 7.5 + (i * 11) / STEPS,
          x = (s ? 1 : -1) * 3;
        profile[s * (ROWS + 1) + i] =
          world.ground(origin.x + forward.x * d - forward.z * x, origin.z + forward.z * d + forward.x * x) - origin.y;
      }
    if (endHeights) for (let k = 0; k < 2; k++) {
      const z = 7.5 + k * N * 11;
      endHeights[k] = world.ground(origin.x + forward.x * z, origin.z + forward.z * z) - origin.y;
    }
  }
  function rod(a, b, r, index) {
    dir.subVectors(b, a);
    const len = dir.length();
    dir.divideScalar(len || 1);
    obj.quaternion.setFromUnitVectors(up, dir);
    obj.scale.set(r, len, r);
    obj.position.lerpVectors(a, b, 0.5);
    obj.updateMatrix();
    roots.setMatrixAt(index, obj.matrix);
    return index + 1;
  }
  function crossSection(fold, t, age) {
    const lift = fold.w;
    for (let i = 0; i <= ROWS; i++) {
      const z = 7.5 + (i * 11) / STEPS;
      const q = Math.max(0, Math.min(N - 1, (z - 13) / 11)),
        l = Math.floor(q),
        k = q - l;
      const a = joints[l],
        b = joints[Math.min(N - 1, l + 1)];
      const f = S(6, 22, z) * (1 - S(80, 150, Math.hypot(z, 3)));
      const gap = S(4, 11, z) * (1 - S(80, 150, Math.hypot(z, 3))) * (a.x + (b.x - a.x) * k),
        rise = f * (a.y + (b.y - a.y) * k),
        open = f * lift;
      // Match riftDelta on the centreline. Scale the overlap with the dip.
      if (endHeights && (i === 0 || i === ROWS)) {
        const tip = i === 0 ? 0 : 1;
        verts.setXYZ(length + tip, 0, endHeights[tip] + rise - 15 * open + .08 + .6 * open, z);
      }
      for (let side = 0; side < 2; side++) {
        const angle = f * (side ? fold.y : fold.x),
          sin = Math.sin(angle),
          cos = Math.cos(angle);
        const row = side * (ROWS + 1) + i,
          base = row * n,
          h = profile[row];
        const x = 3 * cos + gap - h * sin;
        const y = h * cos + rise + 3 * sin;
        for (let j = 0; j < n; j++) {
          const depth = DEPTH[j];
          // Turned topsoil tears away in ledges. The hanging wall stays under gravity.
          const reach = x - ledge[base + j] * open;
          verts.setXYZ(
            base + j,
            (side ? 1 : -1) * reach,
            y + 0.08 - depth * (0.5 + 0.5 * open) - 0.17 * fault[base + j],
            along[i * n + j],
          );
        }
      }
    }
    verts.needsUpdate = true;
    let nr = 0;
    for (const s of strands) {
      v.fromBufferAttribute(verts, (s.side * (ROWS + 1) + s.row) * n + 3);
      for (let j = 0; j < 7; j++) {
        const r = (7 - j) * 0.012;
        w.copy(v);
        w.y -= s.reach / 5;
        w.z += s.bend * 0.14 + 0.09 * Math.cos(j + s.phase);
        w.x +=
          (s.side ? -1 : 1) *
          (1.31 / (1 + j) + 0.065 * Math.sin(t * 2.3 + s.phase + j * 0.34) + 0.05 * Math.sin(s.phase * 9 + j * 3));
        nr = rod(v, w, r, nr);
        v.copy(w);
        if (j === 2 || j === 4) {
          w.z += s.bend * 0.53;
          w.y -= 0.44;
          w.x += (s.side ? -1 : 1) * 0.49;
          nr = rod(v, w, r * 0.5, nr);
        }
      }
    }
    roots.count = nr;
    roots.instanceMatrix.needsUpdate = true;
  }
  function ground(x, z) {
    const a = root.rotation.y;
    return (
      world.ground(
        root.position.x + Math.cos(a) * x - Math.sin(a) * z,
        root.position.z - Math.sin(a) * x - Math.cos(a) * z,
      ) - root.position.y
    );
  }
  // New slides insert into the ordered draw list. A stationary stone can
  // reuse its transform only while the same stone still owns that slot.
  const occupants = new Array(stones.length);
  function cascade(age, dt) {
    let used = 0, changed = false, tinted = false;
    for (const b of stones) {
      const s = b.side ? 1 : -1;
      const pair = pairs[Math.min(8, Math.floor(b.row / STEPS))];
      if (!b.alive) {
        if (!pair.contact || age < b.slip) continue;
        b.alive = true;
        b.rest = false;
        b.angle = 0;
        if (b.slip) {
          const z = 7.5 + (b.row * 11) / STEPS,
            x = s * (10.8 + 2 * b.throw) + 1.5 * Math.sin(z * 0.14) + 0.74 * Math.sin(z * 0.63);
          b.p.set(x, ground(x, z) + b.r * 0.5, z);
          b.vel.set(-s * (2.5 + 3 * b.throw), 1.2, b.spin);
        } else {
          b.p.fromBufferAttribute(verts, (b.side * (ROWS + 1) + b.row) * n + b.depth);
          b.vel.set(-s * (2 + 7 * b.throw), 6 + pair.energy * (6 + 8 * b.throw), b.spin * 3);
        }
      }
      const sameSlot = occupants[used] === b;
      if (b.rest && sameSlot && age < 10.65) { used++; continue; }
      if (!b.rest) {
        const steps = Math.max(1, Math.ceil(dt * 60)),
          h = dt / steps;
        for (let j = 0; j < steps; j++) {
          b.vel.y -= 17 * h;
          b.p.addScaledVector(b.vel, h);
          b.angle += b.spin * h;
          const floor = ground(b.p.x, b.p.z) + 0.67 * b.r;
          if (b.p.y < floor) {
            b.p.y = floor;
            const dx = ground(b.p.x + 0.32, b.p.z) - ground(b.p.x - 0.32, b.p.z);
            const dz = ground(b.p.x, b.p.z + 0.32) - ground(b.p.x, b.p.z - 0.32);
            dir.set(-dx, 0.64, -dz).normalize();
            b.vel.addScaledVector(dir, -1.31 * Math.min(0, b.vel.dot(dir))).multiplyScalar(0.68);
            if (b.vel.lengthSq() < 0.22 || age > b.slip + 4.8) b.rest = true;
          }
        }
      }
      // The last slide may still be bouncing when control returns. Seat its
      // fragments before freezing the persistent debris buffer.
      if (age >= 10.65) b.p.y = ground(b.p.x, b.p.z) + 0.49 * b.r;
      obj.position.copy(b.p);
      obj.scale.set(b.r * 1.19, b.r * 0.76, b.r);
      obj.rotation.set(b.angle, b.spin, b.angle * 0.61);
      obj.updateMatrix();
      hit.setMatrixAt(used, obj.matrix);
      changed = true;
      if (!sameSlot) {
        occupants[used] = b;
        hit.setColorAt(used, col.setHex(b.side ? 0x886955 : 0x715545));
        tinted = true;
      }
      used++;
    }
    hit.count = used;
    hit.visible = used > 0;
    if (changed) hit.instanceMatrix.needsUpdate = true;
    if (tinted) hit.instanceColor.needsUpdate = true;
  }
  function step(dt, t, age, origin, forward, fold) {
    if (t < 1.7) return;
    sample(origin, forward);
    root.visible = true;
    for (const p of pairs) {
      const local = age - 0.052 * p.i;
      const j = joints[p.i],
        span = 15.5 + 0.47 * Math.sin(p.i * 2.71);
      const pull = span * (1 + 0.105 * S(0, 0.18, local));
      const elapsed = Math.max(0, local - 0.16);
      // Constant closing acceleration. Resolve the collision at the zero crossing,
      // then integrate a damped compression spring in substeps.
      const acceleration = (2 * span * 1.105) / (0.52 * 0.52);
      const free = pull - 0.5 * acceleration * elapsed * elapsed;
      if (!p.contact && free <= 0.00001) {
        p.contact = true;
        p.speed = acceleration * 0.52;
        p.energy = Math.min(1.2, p.speed / 66);
        p.velocity = p.speed * 0.56;
        p.offset = 0;
        landed++;
      }
      if (p.contact) {
        const steps = Math.ceil(dt * 120);
        for (let i = 0; i < steps; i++) {
          const h = dt / steps;
          p.velocity += (-185 * p.offset - 18 * p.velocity) * h;
          p.offset += p.velocity * h;
        }
      }
      const spread = p.contact ? 0 : Math.max(0, free);
      const heave = fold.w * (4.6 + 7.9 * Math.exp(-((p.i - 1.5) ** 2) / 2.9) + 1.15 * Math.sin(p.i * 1.52)) + p.offset;
      j.set(spread * fold.w, heave, p.offset, p.energy);
    }
    face.visible = roots.visible = fold.w > 0.003;
    if (face.visible) crossSection(fold, t, age);
    if (age >= 0.65) cascade(age, dt * (1 - 0.83 * S(0.61, 0.69, age) * (1 - S(0.94, 1.28, age))));
    illuminate(age, ground);
  }
  return {
    clear,
    step,
    // Prime the transparent passes behind the loading screen, at zero opacity.
    warm(on) {
      root.visible = on;
      // Exercise the actual vertex formats and instance variants in loading frames.
      roots.visible = face.visible = hit.visible = on;
      roots.count = hit.count = on ? 1 : 0;
      root.position.y = on ? -5000 : 0;
      illuminate(on ? 1.4 : -1, () => 0);
    },
    get count() {
      return landed;
    },
    power(i) {
      return pairs[i].energy;
    },
    finish() {
      cascade(11, 0);
      face.visible = roots.visible = false;
      illuminate(-1);
    },
  };
}
