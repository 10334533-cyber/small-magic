// The wheel has a swept cylinder for collision, but the visible buckets and
// spokes are real timbers. A generic box over either half would fill the gaps
// between them. Cut each board at the native plane once, in wheel coordinates.
import * as T from 'three';
import { surfaceLight } from './destruction-light.js';

const faces = [
  [0, 4, 6, 2], [1, 3, 7, 5],
  [0, 1, 5, 4], [2, 6, 7, 3],
  [0, 2, 3, 1], [4, 5, 7, 6],
];

function cutBoards(source, count, normal, offset) {
  const positions = [], colors = [], finishes = [];
  const corner = Array.from({ length: 8 }, () => new T.Vector3());
  const signed = new Float64Array(8), transform = new T.Matrix4(), tint = new T.Color();
  const u = new T.Vector3();
  if (Math.abs(normal.x) < .9) u.x = 1;
  else u.y = 1;
  u.cross(normal).normalize();
  const v = new T.Vector3().crossVectors(normal, u), center = new T.Vector3();
  const polygon = [], cap = [];
  function fill(points, finish) {
    for (let i = 2; i < points.length; i++) {
      for (const p of [points[0], points[i - 1], points[i]]) {
        positions.push(p.x, p.y, p.z);
        colors.push(tint.r, tint.g, tint.b);
        finishes.push(finish);
      }
    }
  }
  for (let i = 0; i < count; i++) {
    source.getMatrixAt(i, transform);
    let kept = 0;
    for (let j = 0; j < 8; j++) {
      const p = corner[j].set((j & 1) - .5, ((j >> 1) & 1) - .5, (j >> 2) - .5).applyMatrix4(transform);
      signed[j] = normal.dot(p) - offset;
      if (signed[j] <= 0) kept++;
    }
    if (!kept) continue;
    source.getColorAt(i, tint);
    const finish = source.geometry.attributes.aMat.getX(i);
    cap.length = 0;
    for (const face of faces) {
      polygon.length = 0;
      for (let j = 0; j < 4; j++) {
        const a = face[j], b = face[(j + 1) % 4];
        if (signed[a] <= 0) polygon.push(corner[a]);
        if ((signed[a] <= 0) === (signed[b] <= 0)) continue;
        const p = corner[a].clone().lerp(corner[b], signed[a] / (signed[a] - signed[b]));
        polygon.push(p);
        if (!cap.some(q => p.distanceToSquared(q) < 1e-12)) cap.push(p);
      }
      fill(polygon, finish);
    }
    if (cap.length < 3) continue;
    center.set(0, 0, 0);
    for (const p of cap) center.add(p);
    center.multiplyScalar(1 / cap.length);
    const angle = p => Math.atan2(p.dot(v) - center.dot(v), p.dot(u) - center.dot(u));
    cap.sort((a, b) => angle(a) - angle(b));
    tint.multiplyScalar(1.28);
    fill(cap, finish);
  }
  if (!positions.length) return null;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  // Reuse the architecture shader with one identity instance. Geometry
  // attributes supply the pigment and finish per face of the merged half.
  g.setAttribute('instanceColor', new T.Float32BufferAttribute(colors, 3));
  g.setAttribute('aMat', new T.Float32BufferAttribute(finishes, 1));
  g.setAttribute('aScale', new T.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3));
  surfaceLight(g, 1);
  const mesh = new T.InstancedMesh(g, source.material, 1);
  mesh.setColorAt(0, new T.Color(1, 1, 1));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.name = 'Copper Falls · cut waterwheel';
  return mesh;
}

// The live collision proxies already include interpolation and time reversal.
// Apply the difference from the authored cylinder, retaining the last angle
// of the disconnected drive. Allocate no new mesh for an intact moving rim.
export function followWheel(ctx, source, id, boardCount) {
  const home = source.position.clone(), spin = new T.Quaternion(), rotation = new T.Quaternion();
  const inverse = new T.Quaternion(), axis = new T.Vector3(1, 0, 0), normal = new T.Vector3();
  const pieces = [null, null];
  let away = false;
  function release(i) {
    const mesh = pieces[i]?.mesh;
    if (mesh) {
      ctx.scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    pieces[i] = null;
  }
  function dispose() {
    release(0);
    release(1);
  }
  function place(body, half, clipped) {
    if (!body) {
      release(half);
      return;
    }
    rotation.fromArray(body.quaternion).multiply(spin);
    let mesh = source;
    if (clipped) {
      const planes = body.planes;
      if (!planes?.length) {
        release(half);
        return;
      }
      normal.fromArray(planes, planes.length - 4).applyQuaternion(inverse.copy(rotation).invert());
      const offset = planes[planes.length - 1];
      const last = pieces[half];
      if (!last || normal.distanceToSquared(last.normal) > 1e-8 || Math.abs(offset - last.offset) > .0001) {
        release(half);
        const part = cutBoards(source, boardCount, normal, offset);
        pieces[half] = { mesh: part, normal: normal.clone(), offset };
        if (part) ctx.scene.add(part);
      }
      mesh = pieces[half].mesh;
      if (!mesh) return;
    }
    mesh.visible = true;
    mesh.position.copy(body);
    mesh.quaternion.copy(rotation);
  }
  function update(active, angle) {
    if (active) {
      if (away) {
        dispose();
        source.position.copy(home);
        source.visible = true;
        away = false;
      }
      source.rotation.set(angle, 0, 0);
      return;
    }
    away = true;
    source.visible = false;
    const owner = ctx.destruction.parts?.get(id);
    if (!owner?.detached || owner.broken || !(owner.liveBody || owner.liveHalf)) {
      dispose();
      return;
    }
    spin.fromArray(owner.quaternion).invert().multiply(rotation.setFromAxisAngle(axis, angle));
    if (!owner.clipped) dispose();
    place(owner.liveBody, 0, owner.clipped);
    if (owner.clipped) place(owner.liveHalf, 1, true);
  }
  return { update, dispose };
}
