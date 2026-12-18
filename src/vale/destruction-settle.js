// Cosmetic fragments use the visible terrain triangles. Sampling only the
// collision height at a centre leaves both ends of a plank in midair on a
// steep crater edge. A small downhill relaxation collects masonry in hollows.
import {
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';

const up = new Vector3(0, 1, 0),
  normal = new Vector3(),
  tilt = new Quaternion();
const m = new Matrix4(),
  p = new Vector3(),
  s = new Vector3();
const CELL = 0.5,
  OFFSET = 0.25;

// Match terrain-mesh.js's near patch diagonal, with vertices on the centres
// of the simulation samples. Away from the player this also makes a stable
// reference independent of draw distance and camera movement.
function contact(world, x, z) {
  const u = (x - OFFSET) / CELL,
    v = (z - OFFSET) / CELL,
    i = Math.floor(u),
    j = Math.floor(v);
  const fx = u - i,
    fz = v - j,
    x0 = i * CELL + OFFSET,
    z0 = j * CELL + OFFSET;
  const east = world.ground(x0 + CELL, z0),
    south = world.ground(x0, z0 + CELL);
  if (fx + fz <= 1) {
    const h = world.ground(x0, z0);
    normal.set(h - east, CELL, h - south).normalize();
    return h + fx * (east - h) + fz * (south - h);
  }
  const h = world.ground(x0 + CELL, z0 + CELL);
  normal.set(south - h, CELL, east - h).normalize();
  return h + (1 - fx) * (south - h) + (1 - fz) * (east - h);
}

export function slide(world, pos, vel) {
  contact(world, pos.x, pos.z);
  if (normal.y > 0.88) return false;
  // Sliding is presentation only. Give a downhill kick rather than
  // sticking to the crater wall on the first collision.
  vel.x = vel.x * 0.5 + normal.x * 2.8;
  vel.z = vel.z * 0.5 + normal.z * 2.8;
  vel.y = 0.45;
  return true;
}

export function seat(world, model, pos, q, size, yaw, relax) {
  let { x, z } = pos;
  let h = contact(world, x, z);
  if (relax) {
    for (let i = 0; i < 7 && normal.y < 0.88; i++) {
      const nx = x + normal.x * 0.61,
        nz = z + normal.z * 0.61;
      if (world.ground(nx, nz) > h - 0.048) break;
      x = nx;
      z = nz;
      h = contact(world, x, z);
    }
  }
  const base = world.ground(x, z);
  const support = model.floor(x, z, base, base);
  if (support > base + 0.035) {
    normal.copy(up);
    h = support;
  } else if (relax) {
    // A plank can span several differently tilted triangles. Fit the two
    // principal slopes over its footprint. Shorten it on sharp creases
    // before a long end either dangles over the edge or disappears inside.
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const a = Math.max(0.11, size.x * 0.41),
      b = Math.max(0.11, size.z * 0.41);
    const u1 = world.ground(x + c * a, z - s * a),
      u2 = world.ground(x - c * a, z + s * a);
    const v1 = world.ground(x + s * b, z + c * b),
      v2 = world.ground(x - s * b, z - c * b);
    const du = (u1 - u2) / (2 * a),
      dv = (v1 - v2) / (2 * b);
    normal.set(-c * du - s * dv, 1, s * du - c * dv).normalize();
    const allowance = size.y * 0.22;
    const bendU = Math.abs((u1 + u2) * 0.5 - h),
      bendV = Math.abs((v1 + v2) * 0.5 - h);
    if (bendU > allowance) size.x *= Math.max(0.43, Math.sqrt(allowance / bendU));
    if (bendV > allowance) size.z *= Math.max(0.43, Math.sqrt(allowance / bendV));
  }
  // Long slabs spanning an abrupt break in slope should read as fractured
  // chunks instead of flat bridges above it.
  if (normal.y < 0.94) {
    const max = 0.32 + 0.8 * normal.y;
    size.x = Math.min(size.x, max);
    size.z = Math.min(size.z, max);
  }
  q.setFromAxisAngle(up, yaw).premultiply(tilt.setFromUnitVectors(up, normal));
  const lift = (size.y * 0.5 - 0.007) / Math.max(normal.y, 0.35);
  pos.set(x, h + lift, z);
  return h;
}

// Uneven chipped faces with a flat bearing surface. The same low-poly shape
// scales into a block of masonry, a snapped board or a narrow splinter.
export function fragmentGeometry() {
  const ring = [
    [-0.5, -0.24, 0.35],
    [-0.31, -0.5, 0.18],
    [0.34, -0.46, 0.5],
    [0.5, 0.14, 0.28],
    [0.24, 0.5, 0.39],
    [-0.48, 0.34, 0.17],
  ];
  const bottom = ring.map(([x, z]) => [x, -0.5, z]);
  const top = ring.map(([x, z, y], i) => [x * (i % 2 ? 0.91 : 0.76), y, z * (i % 2 ? 0.79 : 0.95)]);
  const xyz = [];
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    xyz.push(
      0,
      0.46,
      0,
      ...top[j],
      ...top[i],
      0,
      -0.5,
      0,
      ...bottom[i],
      ...bottom[j],
      ...bottom[i],
      ...top[i],
      ...bottom[j],
      ...bottom[j],
      ...top[i],
      ...top[j],
    );
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3));
  g.computeVertexNormals();
  return g;
}

export function createContacts(scene, limit) {
  // One soft contact mark under each resting fragment. It stays visible in
  // the shade and moves with the debris when the terrain is dug again.
  const g = new PlaneGeometry(1, 1).rotateX(-Math.PI * 0.5);
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `
      varying vec2 vMark;
      void main(){
        vMark=uv*2.0-1.0;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
      }`,
    fragmentShader: `
      varying vec2 vMark;
      void main(){
        float fade=1.0-smoothstep(.32,1.,length(vMark));
        gl_FragColor=vec4(.018,.012,.008,.48*fade);
      }`,
  });
  const mesh = new InstancedMesh(g, mat, limit);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.name = 'Bellwater — rubble contacts';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.count = 0;
  scene.add(mesh);
  return {
    transforms: mesh.instanceMatrix,
    place(i, pos, q, size, h) {
      p.set(pos.x, h + 0.009, pos.z);
      s.set(size.x * 1.25 + 0.18, 1, size.z * 1.35 + 0.17);
      mesh.setMatrixAt(i, m.compose(p, q, s));
    },
    show(count) {
      mesh.count = count;
      mesh.visible = count > 0;
    },
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      g.dispose();
      mat.dispose();
    },
  };
}
