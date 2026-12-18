// Saltwind's fishing birds. Positions, poses and wingbeats are sampled directly
// from the shared meadow clock, including after a camera cut or a time reversal.
import * as T from 'three';
import { AIR } from '../air.js';

// Centre XZ, turning radii, altitude, signed angular speed, phase, size,
// optional height change toward open water.
// Slight differences in radius, height and phase let companions trade places
// in silhouette without ever occupying the same point in the air.
const gulls = [
  // The quay, clear of the pennant and the sweep of the crane.
  [183.5, 176, 23, 15, 17.6, 0.38, -0.76, 1.04],
  [183.5, 176, 21, 16, 18.8, 0.38, -1.07, 0.98],
  // Following the lift around the lighthouse.
  [232, 199, 18, 16, 25.8, -0.47, 3.05, 1],
  [232, 199, 16, 15, 27.3, -0.47, 3.34, 0.95],
  [232, 199, 20, 17, 21, -0.47, 3.86, 1.03],
  // A low sweep west of the ship. Climb out over the sea to keep the
  // sightline along the pier clear, even from farther back in the town.
  [165, 205, 24, 16, 13, -0.395, -0.48, 1.02, 3.2],
  [165, 207, 22.5, 15, 14.65, -0.395, -0.04, 0.97, 3.15],
];

// Local +Z points through the bill. Small bands of four or six vertices give
// the breast, tail and aerofoils volume when seen edge-on or from the sky.
function gullGeometry() {
  const vertices = [],
    pigment = [],
    triangles = [],
    ink = new T.Color();
  const white = 0xfff6df,
    pearl = 0xe7e6df,
    grey = 0xb4bfca,
    slate = 0x344358;
  function point(x, y, z, colour, wing = 0) {
    ink.setHex(colour);
    pigment.push(ink.r, ink.g, ink.b, wing);
    return vertices.push(x, y, z) / 3 - 1;
  }
  function band(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      triangles.push(a + i, b + i, a + j, a + j, b + i, b + j);
    }
  }
  function cap(start, n, tip) {
    for (let i = 0; i < n; i++) triangles.push(start + i, start + ((i + 1) % n), tip);
  }

  // A rounded chest tapers into the fanned tail and the raised head.
  let last;
  for (const [z, y, w, h] of [
    [-0.21, 0.018, 0.033, 0.03],
    [-0.092, 0.003, 0.081, 0.075],
    [0.035, 0, 0.098, 0.09],
    [0.134, 0.008, 0.077, 0.068],
    [0.194, 0.045, 0.071, 0.06],
    [0.255, 0.045, 0.047, 0.042],
  ]) {
    const start = vertices.length / 3;
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      point(w * Math.sin(angle), y + h * Math.cos(angle), z, z < 0.1 && Math.cos(angle) > 0.4 ? grey : white);
    }
    if (last !== undefined) band(last, start, 6);
    last = start;
  }
  cap(0, 6, point(0, 0.018, -0.232, pearl));
  cap(last, 6, point(0, 0.048, 0.271, white));
  const tail = point(-0.115, 0.029, -0.347, white);
  point(0, 0.042, -0.36, pearl);
  point(0.115, 0.029, -0.347, white);
  point(0, 0.012, -0.36, white);
  cap(tail, 4, point(0, 0.029, -0.07, white));
  triangles.push(tail, tail + 1, tail + 2, tail, tail + 2, tail + 3);
  // Amber bill and small dark eyes for close flybys.
  const bill = point(-0.029, 0.043, 0.248, 0xe19328);
  point(0, 0.064, 0.248, 0xffc143);
  point(0.029, 0.043, 0.248, 0xe19328);
  point(0, 0.032, 0.248, 0xd88724);
  cap(bill, 4, point(0, 0.032, 0.35, 0xffb534));
  for (const side of [-1, 1]) {
    const eye = point(0.061 * side, 0.063, 0.202, 0x302d31);
    point(0.061 * side, 0.048, 0.209, 0x302d31);
    point(0.058 * side, 0.059, 0.226, 0x302d31);
    triangles.push(eye, eye + 1, eye + 2);

    // Span, leading edge, trailing edge and thickness. The wrist leads the
    // shoulder, and the narrower outer primaries sweep back to a dark point.
    let previous;
    for (const [x, front, back, depth] of [
      [0.04, 0.113, -0.115, 0.04],
      [0.216, 0.136, -0.135, 0.035],
      [0.41, 0.176, -0.068, 0.029],
      [0.573, 0.116, -0.079, 0.022],
      [0.678, 0.036, -0.113, 0.015],
      [0.732, -0.017, -0.139, 0.01],
    ]) {
      const shade = x > 0.65 ? slate : grey,
        mid = 0.6 * front + 0.4 * back;
      const section = point(x * side, 0.018, front, x > 0.7 ? slate : white, side);
      point(x * side, 0.018 + depth, mid, shade, side);
      point(x * side, 0.012, back, x > 0.65 ? slate : pearl, side);
      point(x * side, 0.018 - depth * 0.55, mid, x > 0.65 ? slate : white, side);
      if (previous !== undefined) band(previous, section, 4);
      previous = section;
    }
    cap(previous, 4, point(0.842 * side, 0.011, -0.174, slate, side));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('aPlume', new T.Float32BufferAttribute(pigment, 4));
  geometry.setIndex(triangles);
  return geometry;
}

function gullMaterial(air) {
  return new T.ShaderMaterial({
    uniforms: air.uniforms,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 aPlume;
      attribute vec4 aFlex;
      attribute vec2 aFold;
      varying vec3 vPoint, vPlume;
      vec2 turn(vec2 v, vec2 cs) { return cs.x*v + cs.y*vec2(-v.y,v.x); }
      void main(){
        vec3 p=position;
        if (aPlume.w!=0.) {
          // Fold the hand behind the wrist on the recovery stroke, then
          // rotate the whole wing about the shoulder. Both share one seam.
          vec2 arm=vec2(abs(p.x),p.y);
          if (arm.x>.41) {
            arm.x-=.41;
            p.z-=arm.x*aFold.y;
            arm.x*=aFold.x;
            arm=vec2(.41,.018)+turn(arm-vec2(0.,.018),aFlex.zw);
          }
          arm=vec2(.04,.018)+turn(arm-vec2(.04,.018),aFlex.xy);
          p.xy=vec2(aPlume.w*arm.x,arm.y);
        }
        vPoint=(modelMatrix*instanceMatrix*vec4(p,1.)).xyz;
        vPlume=aPlume.rgb;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPoint,1.);
      }`,
    fragmentShader:
      AIR +
      `
      varying vec3 vPoint, vPlume;
      void main(){
        vec3 n=normalize(cross(dFdx(vPoint),dFdy(vPoint)));
        float light=dot(n,uSun);
        // A little light comes through the thin flight feathers.
        vec3 col=lit(vPlume,.20+.77*max(0.,light)+.16*abs(light),.68+.29*n.y);
        gl_FragColor=vec4(air(col,vPoint),1.);
      }`,
  });
}

export function createSeabirds(ctx) {
  if (ctx.headless) return { update() {}, reset() {}, dispose() {} };
  const { scene, air } = ctx,
    clock = air.uniforms.uNow;
  const geometry = gullGeometry(),
    material = gullMaterial(air);
  const mesh = new T.InstancedMesh(geometry, material, gulls.length);
  const channel = (name, n) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(n * gulls.length), n);
    geometry.setAttribute(name, a.setUsage(T.DynamicDrawUsage));
    return a;
  };
  const flex = channel('aFlex', 4),
    fold = channel('aFold', 2);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name = 'Saltwind — gulls';
  mesh.raycast = () => {};
  mesh.boundingSphere = new T.Sphere(new T.Vector3(196, 18, 197), 62);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const view = new T.Matrix4(),
    planes = new T.Frustum(),
    frame = new T.Matrix4();
  const bounds = new T.Sphere(new T.Vector3(), 1.1),
    point = bounds.center;
  const forward = new T.Vector3(),
    across = new T.Vector3(),
    up = new T.Vector3(),
    scale = new T.Vector3();
  let epoch = clock.value;
  function update(dt, camera = ctx.camera) {
    mesh.visible = false;
    mesh.count = 0;
    if (!camera?.isCamera) return;
    const far = ctx.quality === 'low' ? 132 : ctx.quality === 'high' ? 238 : 188;
    if (mesh.boundingSphere.center.distanceToSquared(camera.position) > (far + mesh.boundingSphere.radius) ** 2) return;
    planes.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!planes.intersectsSphere(mesh.boundingSphere)) return;

    const time = clock.value - epoch;
    for (let i = 0; i < gulls.length; i++) {
      const [cx, cz, rx, rz, altitude, speed, phase, size, climb = 0] = gulls[i];
      const offset = i * 2.37,
        drift = time * 0.51 + offset;
      const a = phase + speed * time + 0.046 * Math.sin(drift);
      const c = Math.cos(a),
        s = Math.sin(a),
        rise = a + 0.27 * offset;
      point.set(cx + rx * c, altitude + climb * s + 1.35 * Math.sin(rise) + 0.56 * Math.sin(drift), cz + rz * s);
      const dist = point.distanceToSquared(camera.position);
      if (dist >= far * far || !planes.intersectsSphere(bounds)) continue;

      // The tangent determines heading. Tilt the lift vector into the turn
      // by the lateral acceleration of this ellipse divided by gravity.
      const omega = speed + 0.046 * 0.51 * Math.cos(drift);
      const dx = -rx * s * omega,
        dz = rz * c * omega;
      const dy = (climb * c + 1.35 * Math.cos(rise)) * omega + 0.56 * 0.51 * Math.cos(drift);
      const bank = Math.atan2(rx * rz * omega ** 3, 9.81 * Math.hypot(dx, dz));
      forward.set(dx, dy, dz).normalize();
      across.set(dz, 0, -dx).normalize();
      up.crossVectors(forward, across);
      across.multiplyScalar(Math.cos(bank)).addScaledVector(up, Math.sin(bank));
      up.crossVectors(forward, across);

      // Short, unsynchronised beats, with the outer wing lagging the elbow.
      const effort = T.MathUtils.smoothstep(Math.sin(time * (0.76 + i * 0.013) + offset), 0.73, 0.975);
      const beat = (18.7 + 0.13 * i) * time + offset,
        stroke = effort * Math.sin(beat);
      const recovery = effort * (0.5 + 0.5 * Math.cos(beat));
      const shoulder = 0.3 + 0.036 * Math.sin(drift) + 0.77 * stroke - 0.06 * effort;
      const wrist = -0.64 + 0.035 * Math.sin(2 * drift) + 0.56 * effort - 1.07 * recovery;
      const sweep = 0.61 * recovery;
      point.y -= 0.033 * stroke;
      const k = mesh.count++;
      flex.setXYZW(k, Math.cos(shoulder), Math.sin(shoulder), Math.cos(wrist), Math.sin(wrist));
      fold.setXY(k, Math.cos(sweep), Math.sin(sweep));
      scale.setScalar(size * (1 - T.MathUtils.smoothstep(Math.sqrt(dist), far - 26, far)));
      mesh.setMatrixAt(k, frame.makeBasis(across, up, forward).scale(scale).setPosition(point));
    }
    if (!mesh.count) return;
    mesh.visible = true;
    mesh.instanceMatrix.needsUpdate = true;
    flex.needsUpdate = true;
    fold.needsUpdate = true;
  }
  function reset() {
    epoch = clock.value;
    update(0);
  }
  update(0);
  return {
    update,
    reset,
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
