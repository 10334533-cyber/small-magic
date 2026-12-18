// The orchard pump is bolted to the end of the old field wall. Its feet
// sit on the existing stone pier. No part of the pump is additional cover.
import * as T from 'three';
import { shadowed } from '../air.js';
import { bindBrush } from './surfaces.js';

const OWNER = 'road/field/west/boundary-0';
const HEIGHT = 6.77,
  YAW = -0.322,
  AXLE = 0.74;
const PIN = 0.162,
  ROD = 1.07,
  TAU = Math.PI * 2;
const FRAME = 0,
  WHEEL = 1,
  LINK = 2,
  PLUNGER = 3;
const WOOD = 0,
  METAL = 1,
  CANVAS = 2,
  PATCHED = 2.25,
  VANE = 3;
const oak = 0x71402b,
  honey = 0xae6938,
  ash = 0xd9a058;
const iron = 0x504642,
  bronze = 0xb57b3c,
  green = 0x46726b,
  red = 0xb84329;

// The tower, rotor, connecting rod and plunger share a draw. The optional
// bolts and lashings come last in the index so only drawRange changes.
function workshop() {
  const positions = [],
    surfaces = [],
    uv = [],
    rig = [],
    core = [],
    detail = [];
  const color = new T.Color();
  let motion = FRAME,
    order = core;
  function face(a, b, c, d, tint, finish = WOOD, l = 0, r = 1, bottom = 0, top = 1) {
    const first = rig.length;
    color.setHex(tint);
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      positions.push(...p);
      surfaces.push(color.r, color.g, color.b, finish);
      rig.push(motion);
    }
    uv.push(l, bottom, r, bottom, r, top);
    order.push(first, first + 1, first + 2);
    if (d) {
      uv.push(l, top);
      order.push(first, first + 2, first + 3);
    }
  }

  // Each spar has a taper and its own grain, aligned along the cut.
  function spar(a, b, start, tint, finish = WOOD, end = start, sides = 4) {
    const w = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const len = w.length();
    w.normalize();
    const u = Math.abs(w.z) < 0.94 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0);
    u.cross(w).normalize();
    const v = w.clone().cross(u);
    const ring = (p, r) =>
      Array.from({ length: sides }, (_, i) => {
        const angle = (TAU * (i + 0.5)) / sides;
        const size = r * (sides === 4 ? Math.SQRT2 : 1);
        return new T.Vector3()
          .fromArray(p)
          .addScaledVector(u, size * Math.cos(angle))
          .addScaledVector(v, size * Math.sin(angle))
          .toArray();
      });
    const lo = ring(a, start),
      hi = ring(b, end);
    for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      face(lo[i], lo[k], hi[k], hi[i], tint, finish, 0, 1, 0, len);
      if (i > 0 && i < sides - 1) {
        face(lo[0], lo[k], lo[i], null, tint, finish);
        face(hi[0], hi[i], hi[k], null, tint, finish);
      }
    }
  }

  function geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('aFinish', new T.Float32BufferAttribute(surfaces, 4));
    g.setAttribute('aDrive', new T.Uint8BufferAttribute(rig, 1));
    g.setIndex(core.concat(detail));
    g.setDrawRange(0, core.length);
    g.computeVertexNormals();
    // The rotor sweeps a circle, even if only its first pose was uploaded.
    g.boundingBox = new T.Box3(new T.Vector3(-2.51, -HEIGHT - 0.05, -2.6), new T.Vector3(2.51, 2.51, 1.04));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
    return { g, base: core.length, full: g.index.count };
  }
  return {
    face,
    spar,
    geometry,
    drive(id) {
      motion = id;
    },
    fine(on) {
      order = on ? detail : core;
    },
  };
}

function tower({ spar, fine }) {
  // Overlap each iron shoe with the stone. The coping detail can drop
  // out on a distant wall and the pump still meets the physical pier.
  const foot = -HEIGHT - 0.024;
  for (const side of [-1, 1]) {
    const x = 0.165 * side;
    const a = [x, foot, 0.047],
      knee = [side * 0.309, -4.28, 0.042],
      neck = [side * 0.134, -0.32, 0.036];
    spar(a, knee, 0.063, oak, WOOD, 0.077);
    spar(knee, neck, 0.077, honey, WOOD, 0.055);
    spar(a, [x, foot + 0.3, 0.047], 0.083, green, METAL, 0.074);
    for (const [u, y] of [
      [x, foot + 0.246],
      [side * 0.309, -4.28],
      [side * 0.196, -1.68],
    ]) {
      spar([u, y - 0.054, 0.041], [u, y + 0.054, 0.041], 0.086, iron, METAL);
      fine(true);
      spar([u, y, 0.124], [u, y, 0.153], 0.034, bronze, METAL, 0.022, 6);
      fine(false);
    }
    spar([side * 0.129, -0.62, 0.04], [side * 0.132, -0.298, 0.437], 0.037, oak);
    spar([side * 0.132, -0.298, 0.437], [side * 0.101, -0.116, 0.437], 0.046, honey);
  }
  spar([0, foot, -0.202], [0, -0.31, -0.26], 0.058, oak);
  spar([0, foot, -0.202], [0, foot + 0.31, -0.202], 0.078, iron, METAL);
  const rails = [
    [-5.81, 0.222],
    [-4.27, 0.309],
    [-2.97, 0.253],
    [-1.63, 0.191],
    [-0.486, 0.142],
  ];
  for (let j = 0; j < rails.length; j++) {
    const [y, x] = rails[j];
    spar([-x - 0.067, y, 0.103], [x + 0.067, y, 0.103], 0.041, oak);
    for (const s of [-1, 1]) spar([x * s, y, 0.032], [0, y, -0.241], 0.031, oak);
    if (!j) continue;
    const [h, p] = rails[j - 1];
    const side = j % 2 === 1 ? 1 : -1;
    spar([side * p, h, 0.117], [-side * x, y, 0.117], 0.028, honey);
    spar([0, h, -0.224], [side * x, y, 0.035], 0.025, oak);
  }
  spar([0, -0.53, -0.064], [0, -0.074, -0.064], 0.132, oak);
  spar([0, -0.365, -0.293], [0, -0.11, -0.084], 0.093, honey);
  spar([0, 0, -0.267], [0, 0, 0.065], 0.181, green, METAL, 0.192, 8);
  spar([0, 0, 0.406], [0, 0, 0.475], 0.163, iron, METAL, 0.146, 8);
  spar([0, 0, 0.471], [0, 0, 0.508], 0.128, bronze, METAL, 0.118, 10);
  // The pump barrel, guides and polished rod sit in front of the truss.
  spar([0, foot, 0.238], [0, -6.145, 0.238], 0.083, green, METAL, 0.073, 8);
  for (const [y, r] of [
    [-6.22, 0.09],
    [-4.26, 0.061],
    [-1.646, 0.052],
  ]) {
    spar([0, y, 0.104], [0, y, 0.238], 0.036, iron, METAL);
    spar([0, y - 0.057, 0.238], [0, y + 0.057, 0.238], r, bronze, METAL, r, 8);
  }
}

function vane({ spar, face, fine }) {
  // A forked tail keeps the shaft pointed into the prevailing breeze.
  spar([0, -0.02, -0.18], [0, 0.354, -2.218], 0.061, oak, WOOD, 0.031);
  spar([0, -0.256, -0.23], [0, 0.07, -1.724], 0.045, honey, WOOD, 0.021);
  const panels = [
    [-1.15, 0.346, -0.057],
    [-1.772, 0.729, -0.202],
    [-2.021, 0.825, -0.246],
    [-2.218, 0.88, -0.273],
  ];
  for (let j = 1; j < panels.length; j++) {
    const [za, ha, ba] = panels[j - 1],
      [zb, hb, bb] = panels[j];
    face([0, ba, za], [0, ha, za], [0, hb, zb], [0, bb, zb], j === 2 ? ash : red, VANE);
    spar([0, ha, za], [0, hb, zb], 0.033, oak);
    spar([0, ba, za], [0, bb, zb], 0.034, oak);
    fine(true);
    spar([0, bb, zb], [0, hb, zb], 0.021, honey);
    fine(false);
  }
  const top = [0, 0.88, -2.218],
    end = [0, -0.273, -2.218],
    notch = [0, 0.354, -2.218];
  const upper = [0, 0.988, -2.524],
    lower = [0, -0.355, -2.524];
  face(top, upper, notch, null, red, VANE);
  face(notch, lower, end, null, red, VANE);
  spar(top, upper, 0.031, oak);
  spar(end, lower, 0.031, oak);
  spar([0, 0.182, -1.22], notch, 0.031, ash);
}

function driveTrain({ spar, drive }) {
  // A throw on the windshaft drives a wooden connecting rod and plunger.
  // The two halves of the shaft end either side of the moving rod.
  drive(WHEEL);
  spar([0, 0, 0.012], [0, 0, 0.132], 0.066, iron, METAL, 0.069, 8);
  spar([0, 0, 0.344], [0, 0, AXLE], 0.069, iron, METAL, 0.064, 8);
  for (const z of [0.132, 0.344]) {
    spar([-0.103, 0, z], [PIN + 0.035, 0, z], 0.039, green, METAL, 0.035);
    spar([-0.103, 0, z - 0.038], [-0.103, 0, z + 0.038], 0.083, iron, METAL, 0.078, 8);
  }
  spar([PIN, 0, 0.091], [PIN, 0, 0.385], 0.035, bronze, METAL, 0.037, 8);
  drive(LINK);
  spar([0, 0, 0.238], [0, -ROD, 0.238], 0.046, honey, WOOD, 0.032);
  spar([0, 0, 0.188], [0, 0, 0.28], 0.066, iron, METAL, 0.066, 8);
  drive(PLUNGER);
  spar([0, -ROD, 0.238], [0, -6.51, 0.238], 0.021, bronze, METAL, 0.023, 6);
  spar([0, -ROD, 0.163], [0, -ROD, 0.303], 0.057, green, METAL, 0.057, 8);
  spar([0, -ROD, 0.29], [0, -ROD, 0.321], 0.031, bronze, METAL, 0.02, 6);
}

function rotor({ spar, face, drive, fine }) {
  drive(WHEEL);
  const hub = (front, back, radius, end, tint) => spar([0, 0, front], [0, 0, back], radius, tint, METAL, end, 12);
  hub(0.596, 0.734, 0.177, 0.252, iron);
  hub(0.714, 0.813, 0.277, 0.253, oak);
  hub(0.81, 0.863, 0.202, 0.191, green);
  hub(0.859, 0.912, 0.145, 0.111, bronze);
  hub(0.904, 0.948, 0.079, 0.053, iron);
  // A bent ash hoop carries the inner ends of the sails. Light passes
  // between the spokes and through the large gaps between the cloths.
  const rim = (i, r) => [Math.cos((i * TAU) / 32) * r, Math.sin((i * TAU) / 32) * r, AXLE - 0.037];
  for (let j = 0; j < 32; j++) face(rim(j, 0.804), rim(j, 0.865), rim(j + 1, 0.865), rim(j + 1, 0.804), oak);
  const widths = [0.195, 0.234, 0.396, 0.428, 0.601, 0.542, 0.681];
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8,
      c = Math.cos(a),
      s = Math.sin(a);
    const at = (x, y, z = AXLE) => [x * c + y * s, -x * s + y * c, z];
    spar(at(0, 0.208), at(0, 2.456), 0.044, honey, WOOD, 0.024);
    spar(at(-0.02, 2.448), at(0.698, 2.233, AXLE - 0.191), 0.027, oak, WOOD, 0.019);
    spar(at(-0.017, 0.841), at(0.211, 0.883, AXLE - 0.077), 0.025, oak, WOOD, 0.019);
    // Pull the foot and head flush to the two battens. Between them the
    // luff follows the spar and the free edge draws in between the ties.
    const cloth = (u, j) => {
      const v = j / 6;
      const width = widths[j];
      const tension = Math.sin(v * Math.PI);
      const x = 0.012 + u * (width + 0.033 * tension * Math.sin(2.81 * i + j * 0.87));
      const low = (x + 0.017) / 0.228,
        high = (x + 0.02) / 0.718;
      if (j === 0) return at(x, 0.841 + 0.042 * low, AXLE - 0.077 * low);
      if (j === 6) return at(x, 2.448 - 0.215 * high, AXLE - 0.191 * high);
      const sag = 0.042 * Math.sin(2.67 * i + j * 0.875);
      const y = 0.846 + 1.595 * v + u * (0.032 - 0.236 * v * v + tension * sag);
      const billow = u * (1 - u) * (0.58 + sag) * tension;
      return at(x, y, AXLE - 0.013 + width * (billow - 0.248 * u));
    };
    const linen = [0xffdfa2, 0xe8b766, 0xffeac0, 0xf5c875][i % 4];
    const finish = i === 2 || i === 7 ? PATCHED : CANVAS;
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 3; k++) {
        const u = k / 3,
          v = (k + 1) / 3;
        face(cloth(u, j), cloth(v, j), cloth(v, j + 1), cloth(u, j + 1), linen, finish, u, v, j / 6, (j + 1) / 6);
      }
    fine(true);
    spar(at(0.001, 0.756, 0.741), at(0.001, 0.932, 0.741), 0.05, green, METAL, 0.049);
    spar(at(0, 0.837, 0.784), at(0, 0.837, 0.813), 0.029, bronze, METAL, 0.02, 6);
    spar(at(0, 2.324), at(0, 2.433), 0.032, bronze, METAL);
    for (const r of [1.115, 1.614, 2.109]) {
      const thickness = 0.036 + 0.014 * (2.45 - r);
      spar(at(0, r - 0.023), at(0, r + 0.023), thickness, 0xdab472);
    }
    for (let j = 0; j < 6; j++) face(cloth(1, j), cloth(1.037, j), cloth(1.037, j + 1), cloth(1, j + 1), oak);
    fine(false);
  }
}

function makeGeometry() {
  const kit = workshop();
  tower(kit);
  vane(kit);
  driveTrain(kit);
  rotor(kit);
  return kit.geometry();
}

function paint(air, spin, pitman) {
  const vary = 'varying vec3 vPump; varying vec3 vPumpN; varying vec4 vCoat; varying vec2 vWeft;';
  return bindBrush(
    shadowed(air, {
      key: 'vale-cider-pump',
      side: T.DoubleSide,
      vertexPars:
        vary +
        `
      uniform vec2 uRotor;
      uniform vec3 uLink;
      attribute vec4 aFinish;
      attribute float aDrive;`,
      vertex: `
      vec3 transformed=position;
      vec3 direction=normal;
      if(aDrive==1.){
        mat2 turn=mat2(uRotor.x,uRotor.y,-uRotor.y,uRotor.x);
        transformed.xy=turn*position.xy;
        direction.xy=turn*normal.xy;
      }else if(aDrive==2.){
        mat2 swing=mat2(uLink.x,-uLink.y,uLink.y,uLink.x);
        vec2 low=vec2(0.,-${ROD});
        transformed.xy=swing*(position.xy-low)+low;
        transformed.y+=uLink.z;
        direction.xy=swing*normal.xy;
      }else if(aDrive==3.)transformed.y+=uLink.z;
      vPump=(modelMatrix*vec4(transformed,1.)).xyz;
      vPumpN=mat3(modelMatrix)*direction;
      vCoat=aFinish;
      vWeft=uv;`,
      fragmentPars: vary + 'uniform sampler2D tValeBrush;',
      fragment: `
      vec3 nPump=normalize(vPumpN)*(gl_FrontFacing?1.:-1.);
      float incidence=dot(uSun,nPump);
      float lightPump=max(0.,incidence);
      vec3 stain=vCoat.rgb;
      vec2 grain=texture2D(tValeBrush,vWeft*vec2(.27,.099)).rg-.5;
      if(vCoat.w<.5){
        stain*=1.+dot(grain,vec2(.78,.45));
      }else if(vCoat.w<1.5){
        vec3 roundLight=normalize(normalize(cameraPosition-vPump)+uSun);
        float sheen=pow(max(0.,dot(roundLight,nPump)),9.);
        stain*=1.+dot(grain,vec2(.31,.64));
        stain+=vec3(.36,.24,.12)*sheen;
      }else{
        if(vCoat.w<2.5){
          // The strip of red dye follows the folds. Fade little seams
          // and repairs before their threads turn to noise at a distance.
          float across=fwidth(vWeft.x), along=fwidth(vWeft.y);
          float crisp=1.-smoothstep(.019,.087,across);
          float w=clamp(along,.006,.19);
          float t=vWeft.y+.024*grain.g+.043*vWeft.x*(1.-vWeft.x);
          float dye=smoothstep(.779-w,.779+w,t)-smoothstep(.909-w,.909+w,t);
          stain=mix(stain,vec3(.517,.066,.023),dye);
          float selvedge=smoothstep(.428,.487,abs(vWeft.x-.5));
          float seam=abs(vWeft.x-.338+.011*grain.y);
          float stitch=(1.-smoothstep(.007,.023,seam))*(.77+.23*cos(140.*vWeft.y));
          stain*=1.-crisp*(.42*selvedge+.32*stitch);
          if(vCoat.w>2.12) {
            vec2 patchP=mat2(.982,.188,-.188,.982)*(vWeft-vec2(.666,.596));
            float edge=max(abs(patchP.x)-.168,2.35*abs(patchP.y)-.164);
            float patchArea=1.-smoothstep(-.018,.014,edge);
            float thread=1.-smoothstep(.007,.032,abs(edge));
            stain=mix(stain,vec3(.697,.299,.091),.63*patchArea*crisp);
            stain*=1.-.47*thread*crisp;
          }
          vec2 fibres=texture2D(tValeBrush,vWeft*vec2(.78,1.26)).rg-.5;
          stain*=1.+crisp*dot(fibres,vec2(.356,.239));
        }
        stain*=1.+dot(grain,vec2(.48,.34));
        lightPump+=.36*max(0.,-incidence);
      }
      vec3 resultPump=lit(stain,lightPump*clamp(outgoingLight.g,0.,1.),.52+.42*nPump.y);
      resultPump+=stain*(vec3(.164,.112,.067)+lamps(vPump));
      gl_FragColor=vec4(air(resultPump,vPump),1.);`,
    }),
    (shader) => {
      shader.uniforms.uRotor = { value: spin };
      shader.uniforms.uLink = { value: pitman };
    },
  );
}

export function createWindpump(ctx) {
  if (ctx.headless || !ctx.scene || !ctx.air) return;
  const d = ctx.destruction,
    post = d?.parts?.get(OWNER);
  if (!post) return;
  const { g, base, full } = makeGeometry();
  const spin = new T.Vector2(),
    pitman = new T.Vector3();
  const mesh = new T.Mesh(g, paint(ctx.air, spin, pitman));
  mesh.name = 'Cider Hill · orchard windpump';
  mesh.userData.primeOnLoad = true;
  mesh.position.set(post.x, post.y + post.h * 0.5 + HEIGHT, post.z);
  mesh.rotation.y = YAW;
  mesh.receiveShadow = true;
  ctx.scene.add(mesh);
  // The pier has its own yaw along the wall. Keep the head and sails in
  // its local frame so native motion and Time both use the rendered pose.
  const home = mesh.position.clone(),
    facing = mesh.quaternion.clone(),
    local = new T.Quaternion().fromArray(post.quaternion).invert().multiply(facing);
  let angle = 0.236,
    speed = 0.65,
    last = ctx.air.uniforms.uNow.value,
    alive = true,
    away = false,
    inRange = false;
  // After Cleave the feet stay on the half carrying the top of the pier.
  // The last plane of the proxy's unit-box hull retains dot(n,p) <= d.
  function carriesFeet(body) {
    const c = body?.cut;
    return c && 0.5 * c[c.length - 3] <= c[c.length - 1];
  }
  function follow() {
    if (!post.detached) {
      if (away) {
        mesh.position.copy(home);
        mesh.quaternion.copy(facing);
        away = false;
      }
      return !post.broken;
    }
    let body = post.liveBody;
    if (post.clipped && !carriesFeet(body)) body = carriesFeet(post.liveHalf) ? post.liveHalf : null;
    if (post.broken || !body) return false;
    away = true;
    mesh.quaternion.fromArray(body.quaternion);
    mesh.position.set(0, post.h * 0.5 + HEIGHT, 0).applyQuaternion(mesh.quaternion).add(body);
    mesh.quaternion.multiply(local);
    return true;
  }
  function sync() {
    alive = follow();
    mesh.visible = alive && inRange;
  }
  const off = d.onHomeChange(sync);
  // Time can skip quiet stretches, and the gust at release may be much
  // stronger than the one at the start. Keep 12 KiB of visual history,
  // merging steady turns and sampling gusts at about 10 Hz. Angles stay
  // unwrapped so interpolation across a full revolution runs backwards.
  const turns = new Float64Array(512 * 3);
  let top = 0, used = 0, running, lastTarget = 0;
  function turn(dt, back) {
    while (back > 0 && used) {
      const span = turns[top], f = Math.min(1, back / span);
      angle += (turns[top + 1] - angle) * f;
      speed += (turns[top + 2] - speed) * f;
      running = undefined; // Resume on a new branch, even inside an interval.
      if (back < span) {
        turns[top] = span - back;
        break;
      }
      back -= span;
      top = (top + turns.length - 3) % turns.length;
      used--;
    }
    if (dt <= 0) return;
    const target = 0.94 * Math.sqrt(Math.max(0, ctx.air.uniforms.uWind.value.z));
    const changing = alive && Math.abs(target - turns[top + 2]) + Math.abs(speed - target) > 1e-5;
    // Don't interpolate through a sudden change of wind or a missing pier.
    if (!used || running !== alive || (changing && (turns[top] >= 0.1 || Math.abs(target - lastTarget) > 0.06))) {
      top = (top + 3) % turns.length;
      used = Math.min(used + 1, turns.length / 3);
      turns[top] = 0;
      turns[top + 1] = angle;
      turns[top + 2] = speed;
      running = alive;
    }
    lastTarget = target;
    turns[top] += dt;
    if (alive) {
      speed += (target - speed) * (1 - Math.exp(-dt * 0.74));
      angle += dt * speed;
    }
  }
  function update(dt = 0, camera = ctx.camera) {
    if (post.detached || away) alive = follow();
    const low = ctx.quality === 'low';
    const range = low ? 156 : 203;
    const dist = camera?.position?.distanceToSquared(mesh.position) ?? 0;
    inRange = dist < range * range;
    mesh.visible = alive && inRange;
    const now = ctx.air.uniforms.uNow.value;
    turn(dt, ctx.rewound ?? Math.max(0, last - now));
    last = now;
    if (!alive || (!inRange && dt > 0)) return;
    g.setDrawRange(0, !low && dist < 51 * 51 ? full : base);
    spin.set(Math.cos(angle), Math.sin(angle));
    // Solve the slider-crank exactly. The connecting rod remains rigid
    // and its pin stays on the windshaft for the entire stroke.
    const x = PIN * spin.x,
      y = Math.sqrt(ROD * ROD - x * x);
    pitman.set(y / ROD, x / ROD, PIN * spin.y + ROD - y);
  }
  function reset() {
    angle = 0.236;
    speed = 0.65;
    used = 0;
    last = ctx.air.uniforms.uNow.value;
    sync();
    update(0);
  }
  function dispose() {
    off();
    ctx.scene.remove(mesh);
    g.dispose();
    mesh.material.dispose();
  }
  reset();
  return {
    update,
    reset,
    dispose,
    stats: () => ({ owner: OWNER, alive, visible: mesh.visible, angle: angle % TAU, speed, triangles: g.drawRange.count / 3 }),
  };
}
