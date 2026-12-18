// Only solid, opaque, upright wall boxes can hide decoration. A doorway or
// window is empty space between several boxes. Never join their silhouettes.
import { BackSide, Box3, Matrix4, Vector3 } from 'three';

const cell = x => Math.floor(x / 8);
const key = (i, j) => i + j * 2048;
const identity = new Matrix4();
const cube = new Box3(new Vector3(-.5, -.5, -.5), new Vector3(.5, .5, .5));

export function createWallCull() {
  const grid = new Map(), matrix = new Matrix4();
  const selected = [null, null], scores = new Float64Array(2);
  let count = 0, view, near;

  // Called during registration, only for the shared unmodified unit box.
  function add(part, mesh, i) {
    if (!part.solid || part.hidden || part.hide || part.role !== 'wall') return;
    const { w, h, d } = part;
    const width = Math.max(w, d), thickness = Math.min(w, d);
    if (width < 1.1 || h < .6 || thickness > .7) return;
    const { aMat, aScale } = mesh.geometry.attributes;
    const mat = aMat.getX(i);
    // Omit rail cutaways, cloth and wicks, even if authored on a wall.
    if ((aScale.itemSize >= 4 && aScale.getW(i) < 0) || (mat > 29.5 && mat < 31.5) || mat === 50 || mat === 54) return;
    mesh.getMatrixAt(i, matrix);
    const m = matrix.elements, axis = w > d ? 0 : 8;
    if (Math.abs(m[1]) + Math.abs(m[4]) + Math.abs(m[6]) + Math.abs(m[9]) > 1e-6) return;
    const x = m[12], z = m[14], ux = m[axis] / width, uz = m[axis + 2] / width;
    const wall = {
      part, mesh, x, y: m[13], z, ux, uz, area: width * h, half: thickness / 2,
      // Make the guaranteed opaque rectangle smaller than the physical face.
      right: width / 2 - .04, top: h / 2 - .04,
      box: cube.clone().applyMatrix4(matrix), eyeU: 0, eyeV: 0, distance: 0, sign: 1,
    };
    for (let i = cell(x) - 1; i <= cell(x) + 1; i++) {
      for (let j = cell(z) - 1; j <= cell(z) + 1; j++) {
        const k = key(i, j);
        let list = grid.get(k);
        if (!list) grid.set(k, list = []);
        list.push(wall);
      }
    }
  }

  // Keep at most two large projected faces near this particular camera.
  // Recompute every view, including on the first frame of a building breach.
  function update(camera, frustum) {
    count = 0;
    if (!frustum || !camera?.isPerspectiveCamera) return;
    const eye = camera.position, m = camera.projectionMatrix.elements, world = camera.matrixWorld.elements;
    // The clearance proof assumes a rigid, centred perspective view, with
    // the eye and the view matrix already updated in the same world frame.
    if (m[8] || m[9] || m[0] <= 0 || m[5] <= 0 || camera.near <= 0) return;
    if (world[12] !== eye.x || world[13] !== eye.y || world[14] !== eye.z) return;
    if ((camera.parent && !camera.parent.matrixWorld.equals(identity)) ||
        camera.scale.x !== 1 || camera.scale.y !== 1 || camera.scale.z !== 1) return;
    const walls = grid.get(key(cell(eye.x), cell(eye.z)));
    if (!walls) return;
    view = camera.matrixWorldInverse.elements;
    near = camera.near + .05;
    // The *entire* near plane has to fit between the eye and the nearest
    // face, including at grazing angles and wide aspect ratios.
    const clearance = camera.near * Math.sqrt(1 + 1 / (m[0] * m[0]) + 1 / (m[5] * m[5])) + .05;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i], mesh = w.mesh;
      if (w.part.broken || !mesh.visible || !mesh.layers.test(camera.layers)) continue;
      const mat = mesh.material;
      if (!mat.visible || mat.transparent || !mat.depthWrite || !mat.depthTest || mat.alphaTest ||
          mat.wireframe || mat.alphaHash || mat.side === BackSide || mat.clippingPlanes?.length) continue;
      const x = eye.x - w.x, y = eye.y - w.y, z = eye.z - w.z, r2 = x*x + y*y + z*z;
      if (r2 > 64) continue;
      const normal = z*w.ux - x*w.uz, d = Math.abs(normal);
      if (d <= clearance + w.half || !frustum.intersectsBox(w.box)) continue;
      const score = d*w.area / (r2*Math.sqrt(r2));
      if (count === 2 && scores[1] >= score) continue;
      const j = !count || score > scores[0] ? 0 : 1;
      if (!j && count) {
        selected[1] = selected[0];
        scores[1] = scores[0];
      }
      selected[j] = w;
      scores[j] = score;
      if (count < 2) count++;
      w.eyeU = x*w.ux + z*w.uz;
      w.eyeV = y;
      w.distance = d;
      w.sign = normal < 0 ? -1 : 1;
    }
  }

  function hidden(box) {
    if (!count) return false;
    const a = box.min, b = box.max;
    const cx = (a.x+b.x)*.5, cy = (a.y+b.y)*.5, cz = (a.z+b.z)*.5;
    const ex = (b.x-a.x)*.5, ey = (b.y-a.y)*.5, ez = (b.z-a.z)*.5;
    const depth = -(view[2]*cx + view[6]*cy + view[10]*cz + view[14]);
    if (depth <= near + Math.abs(view[2])*ex + Math.abs(view[6])*ey + Math.abs(view[10])*ez) return false;
    for (let i = 0; i < count; i++) {
      const w = selected[i], nx = -w.uz*w.sign, nz = w.ux*w.sign;
      const x = cx-w.x, z = cz-w.z, d = w.distance;
      const normal = x*nx + z*nz, radius = Math.abs(nx)*ex + Math.abs(nz)*ez;
      if (normal + radius >= -.03) continue;
      // Project the box onto the wall's centre plane. For a point (u,v,n)
      // behind it, u' = (d*u - n*eyeU)/(d-n). The denominator is positive.
      // Bound each linear inequality over all eight corners using the box
      // centre plus the absolute projected extents. Require all four edges.
      const u = x*w.ux + z*w.uz, v = cy-w.y;
      let side = 1;
      for (; side >= -1; side -= 2) {
        const t = side*w.eyeV - w.top;
        if (d*(side*v + ey - w.top) - normal*t + radius*Math.abs(t) >= 0) break;
        const q = side*w.eyeU - w.right;
        if (d*(side*u - w.right) - normal*q + ex*Math.abs(d*side*w.ux - nx*q) + ez*Math.abs(d*side*w.uz - nz*q) >= 0) break;
      }
      if (side < -1) return true;
    }
    return false;
  }

  function breached() {
    for (let i = 0; i < count; i++) if (selected[i].part.broken) return true;
    return false;
  }

  return { add, update, hidden, breached, dispose() { grid.clear(); selected.fill(null); count = 0; } };
}
