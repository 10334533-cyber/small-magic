// The four mouths of the academy fountain share a single mesh. The masonry
// and orrery always render with the architecture. Only the nearby flowing
// water is animated and the whole flow stops if either basin is broken.
import * as T from 'three';
import { drum, gold, hoop, orb, PI, stone, TAU, trim } from './buildings-kit.js';
import { star } from './buildings-heraldry.js';

const basinY = 0.79,
  mouthY = 2.657,
  mouthR = 1.43,
  impactR = 1.918;
const brass = 0xce9243,
  ivory = 0xe6ce9e;

// A single turned section keeps both lips continuous. The slab, pool and
// cover underneath already seal its two open ends.
const bowl = new T.LatheGeometry(
  [
    [0.399, -0.5],
    [0.437, -0.442],
    [0.47, 0.024],
    [0.499, 0.224],
    [0.495, 0.405],
    [0.464, 0.5],
    [0.429, 0.461],
    [0.403, 0.052],
  ].map(([r, y]) => new T.Vector2(r, y)),
  18,
);

function flowGeometry() {
  const p = [],
    attributes = [],
    faces = [];
  const vertex = (x, y, z, u, v, kind, phase) => {
    p.push(x, y, z);
    attributes.push(u, v, kind, phase);
  };
  for (let i = 0; i < 4; i++) {
    const a = PI * 0.5 * i,
      s = Math.sin(a),
      c = Math.cos(a);
    const phase = 0.291 * i;
    // Four thin, tapered streams. The normal of each ring turns with
    // its parabolic trajectory instead of stretching vertical faces.
    const reach = impactR - mouthR;
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      const r = mouthR + t * reach;
      const y = mouthY - (mouthY - basinY + 0.024) * t * t;
      const slope = 2 * (mouthY - basinY + 0.024) * t;
      const norm = Math.hypot(reach, slope);
      const width = 0.072 - 0.039 * Math.sqrt(t);
      const offset = p.length / 3;
      for (let k = 0; k < 4; k++) {
        const theta = PI * 0.5 * k + 0.49;
        const u = width * Math.cos(theta),
          v = width * Math.sin(theta);
        const rr = r + (slope * v) / norm;
        vertex(rr * s + u * c, y + (v * reach) / norm, rr * c - u * s, t, Math.cos(theta - 0.51), 0, phase);
        if (!j) continue;
        const x = offset + k,
          y0 = offset + ((k + 1) % 4);
        faces.push(x - 4, y0 - 4, x, y0 - 4, y0, x);
      }
    }
    const x = impactR * s,
      z = impactR * c;
    const offset = p.length / 3;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      vertex(x + 0.24 * u, basinY + 0.009, z + 0.24 * v, u, v, 1, phase);
    }
    faces.push(offset, offset + 3, offset + 2, offset, offset + 2, offset + 1);
    // The small splash drops are tetrahedra animated in the vertex shader.
    for (let k = 0; k < 6; k++) {
      const m = p.length / 3;
      const angle = (TAU * k) / 6 + i * 0.41;
      const u = 0.219 * Math.sin(angle),
        v = 0.219 * Math.cos(angle);
      const size = 0.82 + 0.23 * Math.cos(k + i);
      for (const [dx, dy, dz] of [
        [0, 0.044, 0],
        [-0.019, -0.009, -0.012],
        [0.019, -0.009, -0.012],
        [0, -0.009, 0.018],
      ]) {
        vertex(x + size * dx, basinY - 0.014 + size * dy, z + size * dz, u, v, 2, phase + k * 0.377);
      }
      faces.push(m, m + 2, m + 1, m, m + 1, m + 3, m, m + 3, m + 2, m + 1, m + 2, m + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('aFlow', new T.Float32BufferAttribute(attributes, 4));
  g.setIndex(faces);
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.65, 0), 2.45);
  return g;
}

function streams(ctx, lot, base, top) {
  const { scene, air, destruction } = ctx;
  if (ctx.headless || !scene?.isScene || !air?.uniforms?.uNow || !destruction.onHomeChange) return;
  const fade = { value: 1 };
  let mesh;
  function create() {
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uNow: air.uniforms.uNow, uSunCol: air.uniforms.uSunCol, uSkyCol: air.uniforms.uSkyCol, uFade: fade },
      vertexShader: `
       uniform float uNow;
       attribute vec4 aFlow;
       varying vec4 vFlow;
       void main(){
         vec3 p=position;
         if(aFlow.z>1.5){
           float t=fract(uNow*2.86+aFlow.w);
           p.xz+=aFlow.xy*t;
           p.y+=.618*t*(1.-t);
         }
         vFlow=aFlow;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }
     `,
      fragmentShader: `
       uniform float uNow, uFade;
       uniform vec3 uSunCol, uSkyCol;
       varying vec4 vFlow;
       void main(){
         vec3 foam=vec3(.66,.83,.94)+uSunCol*.16;
         vec3 color=foam;
         float alpha=.92;
         if(vFlow.z<.5){
           float flash=sin(6.283*(vFlow.x*3.15-uNow*5.08+vFlow.w));
           float glint=smoothstep(.42,.96,flash*.49+.51*vFlow.y);
           vec3 blue=mix(vec3(.059,.358,.442),uSkyCol,.27);
           color=mix(blue,foam,clamp(.26+.18*vFlow.y+glint*.58,.04,.94));
           alpha=.69+.23*glint;
         }else if(vFlow.z<1.5){
           float r=length(vFlow.xy);
           float wave=abs(fract(r*2.24-uNow*1.95+vFlow.w)-.5);
           float crest=1.-smoothstep(.047,.148,wave);
           alpha=(.81*crest+.51*(1.-smoothstep(.12,.49,r)))*(1.-smoothstep(.58,1.,r));
         }
         gl_FragColor=vec4(color,alpha*uFade);
       }
     `,
    });
    mesh = new T.Mesh(flowGeometry(), material);
    mesh.name = 'Academy · fountain streams';
    mesh.position.set(lot.x, lot.y, lot.z);
    mesh.rotation.y = lot.yaw;
    mesh.visible = false;
    scene.add(mesh);
  }
  // Defer the animated mesh on Low. A preset change reuses the masonry.
  if (ctx.quality !== 'low') create();
  function update() {
    const eye = ctx.camera?.position;
    const d2 = eye ? (eye.x - lot.x) ** 2 + (eye.y - lot.y - 1.65) ** 2 + (eye.z - lot.z) ** 2 : Infinity;
    const active = ctx.quality !== 'low' && d2 < 36 * 36 && destruction.atHome(base) && destruction.atHome(top);
    if (!active) {
      if (mesh) mesh.visible = false;
      return;
    }
    if (!mesh) create();
    fade.value = Math.min(1, (36 - Math.sqrt(d2)) * 0.158);
    mesh.visible = true;
  }
  const unsubscribe = destruction.onHomeChange(update);
  return {
    update,
    reset: update,
    dispose() {
      unsubscribe();
      if (!mesh) return;
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}

export function courtWell(q) {
  const { add } = q;
  q.reserve(0, 0, 5.45, 5.45);
  q.pave(0, 0, 8.12, 8.12, 0.53, 1.2);
  const b = add(0, 0.19, 0, 5.29, 0.59, 5.29, stone, 'stone', 'prop', { geometry: drum });
  add(0, 0.681, 0, 5.013, 0.567, 5.013, 0xe5caa2, 'wetstone', 'trim', trim(b, { geometry: bowl }));
  add(0, 0.76, 0, 4.37, 0.06, 4.37, 0x428c92, 'glass', 'trim', trim(b, { geometry: drum }));
  const centre = add(0, 1.39, 0, 1.16, 2.78, 1.16, 0xb89462, 'stone', 'pillar');
  add(0, 2.708, 0, 2.512, 0.639, 2.512, ivory, 'stone', 'trim', trim(centre, { geometry: bowl }));
  add(0, 2.89, 0, 2.18, 0.13, 2.18, 0x579ba7, 'glass', 'trim', trim(centre, { geometry: drum }));
  add(0, 3.41, 0, 1.22, 1.31, 1.22, 0xbe803c, 'copper', 'trim', trim(centre, { geometry: orb, trim: true }));
  add(
    0,
    3.473,
    0,
    1.736,
    1.736,
    0.096,
    0xab7931,
    'metal',
    'trim',
    trim(centre, { geometry: hoop, pitch: 0.41, yaw: 0.53 }),
  );
  add(
    0,
    3.473,
    0,
    1.838,
    1.838,
    0.106,
    0xecbb55,
    'metal',
    'trim',
    trim(centre, { geometry: hoop, pitch: -0.993, yaw: -0.178, detail: 2 }),
  );
  add(0, 3.413, 0, 0.086, 2.16, 0.087, 0xe8b557, 'metal', 'trim', trim(centre, { roll: -0.282 }));
  add(0.299, 4.457, 0, 0.194, 0.193, 0.194, gold, 'metal', 'trim', trim(centre, { geometry: orb, detail: 2 }));
  if (q.ctx.headless) return;
  const axis = trim(centre, { geometry: drum });
  add(0, 0.87, 0, 1.784, 0.199, 1.784, ivory, 'wetstone', 'trim', axis);
  add(0, 1.004, 0, 1.625, 0.089, 1.625, 0xb88c52, 'metal', 'trim', axis);
  add(0, 2.125, 0, 1.657, 0.166, 1.657, 0xa98262, 'stone', 'trim', axis);
  add(0, 2.289, 0, 1.903, 0.219, 1.903, ivory, 'stone', 'trim', axis);
  add(0, 2.379, 0, 2.136, 0.066, 2.136, brass, 'metal', 'trim', axis);
  for (let i = 0; i < 4; i++) {
    const yaw = (i * PI) / 2;
    const s = Math.sin(yaw),
      c = Math.cos(yaw);
    const p = (r, y, u = 0) => [r * s + u * c, y, r * c - u * s];
    const face = trim(centre, { yaw });
    add(...p(0.594, 1.541), 0.763, 0.989, 0.079, 0x355a69, 'glass', 'trim', face);
    star(q, centre, ...p(0.652, 1.534), 0.604, 0.785, 0.071, 0xf1be53, 'metal', yaw);
    for (const side of [-1, 1]) {
      add(
        ...p(0.557, 1.529, 0.482 * side),
        0.19,
        1.08,
        0.19,
        ivory,
        'stone',
        'trim',
        trim(centre, { geometry: drum, detail: 2 }),
      );
    }
    // Collared bronze spouts are visible even if the spray is culled.
    const nozzle = trim(centre, { geometry: drum, pitch: PI / 2, yaw });
    add(...p(1.219, mouthY), 0.369, 0.208, 0.369, 0x905027, 'copper', 'trim', nozzle);
    add(...p(1.342, mouthY), 0.246, 0.154, 0.246, brass, 'metal', 'trim', nozzle);
    add(...p(1.41, mouthY), 0.299, 0.062, 0.299, 0xe5b553, 'metal', 'trim', { ...nozzle, detail: 2 });
    add(...p(1.437, mouthY), 0.166, 0.024, 0.166, 0x263940, 'metal', 'trim', nozzle);
  }
  return streams(q.ctx, q.l, b, centre);
}
