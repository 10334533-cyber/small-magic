import * as T from 'three';
import { shadowed } from '../air.js';
import { noise, rng } from '../noise.js';
import { gardenPaint } from './hollow-garden-paint.js';
import { roots } from './hollow-roots.js';
import { sod } from './buildings-rural-hollow.js';

const tau = 2 * Math.PI,
  clamp = (v) => Math.max(0, Math.min(1, v));

// Poppies on the sunny brow, foxgloves at the return, blue and white
// wherever the banks meet the field. Coordinates belong to the inn.
// [centre x,z, two radii, flower layer]
const drifts = [
  [5.54, 4.84, 2.59, 1.24, 5],
  [2.39, 4.66, 2.22, 1.41, 4],
  [-2.14, 5.05, 2.55, 1.32, 7],
  [-6.18, 4.14, 1.82, 1.56, 8],
  [-6.52, 0.27, 2.97, 2.17, 4],
  [3.64, 1.68, 3.19, 1.83, 7],
  [8.54, 1.27, 2.32, 2.48, 4],
  [11.61, 2.42, 1.56, 2.93, 6],
  [10.66, -3.48, 2.41, 1.54, 7],
  [7.28, -7.59, 3.21, 1.64, 5],
  [3.62, -8.42, 1.06, 2.71, 8],
  [1.69, -4.19, 2.43, 1.46, 4],
  [-4.97, -8.56, 2.12, 2.21, 6],
  [-8.44, -6.57, 2.21, 2.06, 7],
  [-11.06, -1.97, 2.03, 3.11, 4],
  [-9.51, 4.75, 1.61, 2.58, 5],
  [-11.32, 6.73, 1.62, 1.45, 6],
  // A broken band of blue and white runs down onto the heath.
  [-14.12, -4.88, 2.02, 3.13, 8],
  [-16.62, -8.14, 2.8, 2.26, 7],
  [-12.08, -12.48, 2.28, 2.91, 6],
  [-8.28, -15.12, 2.66, 2.05, 4],
  [-10.39, -16.49, 1.65, 2.38, 6],
  [-5.26, -11.62, 1.92, 1.89, 5],
  [13.06, -7.96, 1.77, 2.34, 8],
  [15.48, -6.11, 2.42, 1.76, 4],
  [9.02, -13.22, 2.39, 2.59, 6],
  [6.48, -11.44, 1.69, 2.2, 7],
];
const outcrops = [
  [7.33, 3.86, 0.49],
  [10.37, 6.51, 0.43],
  [11.16, -1.28, 0.51],
  [8.56, -7.42, 0.44],
  [4.48, -9.12, 0.35],
  [-6.98, -8.72, 0.42],
  [-10.83, -5.21, 0.56],
  [-11.27, 3.29, 0.37],
  [-14.98, -6.43, 0.47],
  [-10.06, -13.02, 0.46],
  [13.67, -8.37, 0.43],
  [7.85, -12.46, 0.38],
];

function planting(hill, parts) {
  const lawn = [],
    flowers = [],
    stones = [];
  function site(x, z) {
    if ((z > 6.5 && x > -8.32 && x < 6.89) || (z < -6.5 && Math.abs(x) < 2.57)) return;
    if (Math.abs(x + 5.76) < 0.96 && Math.abs(z + 3.4) < 0.96) return;
    const trunk = Math.hypot(x + 2.61, z + 1.41);
    if (trunk < 1.12) return;
    const owner = hill.parent(x, z);
    if (owner == null) return;
    const p = hill.point(x, 0, z);
    return {
      x,
      z,
      wx: p.x,
      wz: p.z,
      owner: parts.get(owner),
      trunk,
      y: -Infinity,
      dx: 0,
      dz: 0,
      angle: 0,
      width: 0,
      height: 0,
      seed: 0,
      flower: 0,
      light: 0,
      fringe: false,
    };
  }
  function sprig(s, angle, width, height, seed, flower, light, fringe = false) {
    s.angle = angle;
    s.width = width;
    s.height = height;
    s.seed = seed;
    s.flower = flower;
    s.light = light;
    s.fringe = fringe;
    return s;
  }
  const random = rng(342831);
  for (const [cx, cz, size] of outcrops) {
    const heading = random() * tau;
    for (let i = 0; i < 5; i++) {
      const angle = heading + i * 2.39;
      const r = size * Math.sqrt(i) * (0.63 + 0.68 * random());
      const s = site(cx + r * Math.cos(angle), cz + r * Math.sin(angle));
      if (!s) continue;
      const w = size * (i === 0 ? 1 : 0.33 + 0.36 * random());
      stones.push(sprig(s, angle, w, Math.min(0.196, w * (0.34 + 0.17 * random())), random(), -1, 0.64 + 0.29 * random()));
    }
  }
  // Root and petal neighbours recur across the same columns.
  function bands(items) {
    const groups = Array.from({ length: 49 }, () => []);
    for (const item of items) {
      const cx = item.x ?? item[0],
        reach = item.width ?? item[2];
      for (let i = Math.floor(cx - reach); i <= cx + reach; i++) groups[i + 24]?.push(item);
    }
    return groups;
  }
  const driftsAt = bands(drifts),
    rocksAt = bands(stones);
  // A broad, jittered sward with a second scattering along the rolled lip
  // and on the steep front cheek. No planting follows an edge in a line.
  const step = 0.356;
  for (let u = -24; u < 22; u += step)
    for (let v = -22; v < 10.6; v += step) {
      plant(u + step * random(), v + step * random());
    }
  for (let i = 0; i < 690; i++) {
    const side = random() < 0.5 ? -1 : 1;
    const x = side * (2.03 + random() * 10.51);
    const z = 6.19 + (0.75 * random() - 0.5) * (0.62 + 0.73 * random());
    plant(x, (Math.abs(x) > 7.71 || random() < 0.55 ? 1 : -1) * z);
  }
  function plant(x, z) {
    const s = site(x, z);
    if (!s) return;
    let weight = 0,
      colour = 4;
    const column = Math.floor(x) + 24;
    for (const [cx, cz, a, b, page] of driftsAt[column]) {
      const w = 1 - ((x - cx) / a) ** 2 - ((z - cz) / b) ** 2;
      if (w > weight) {
        weight = w;
        colour = page;
      }
    }
    const patch = noise(x * 0.46 + 17, z * 0.51);
    const rich = clamp(weight * 1.24 + patch * 0.48),
      young = clamp((s.trunk - 1.13) * 0.37);
    const seed = random(),
      angle = random() * tau;
    const fringe = Math.abs(x) > 2.1 && Math.abs(x) < 7.76 && Math.abs(z) > 5.79 && Math.abs(z) < 6.5;
    const bloom = random() < (0.041 + 0.449 * rich * rich) * (0.35 + 0.65 * young);
    const flower = random() < 0.8 ? colour : random() < 0.65 ? 4 : random() < 0.5 ? 7 : 6;
    let height = (0.274 + random() * 0.173 + 0.084 * patch + 0.045 * rich) * (0.67 + 0.33 * young);
    for (const rock of rocksAt[column]) {
      if ((rock.x - x) ** 2 + (rock.z - z) ** 2 < rock.width ** 2 * 0.85) height *= 0.42;
    }
    const width = 0.185 + 0.157 * random();
    const light = (0.92 + 0.143 * random() + 0.094 * patch) * (0.74 + 0.26 * young);
    if (fringe) height *= 0.77;
    lawn.push(sprig(s, angle, width, height, seed, 0, light, fringe));
    if (bloom && height > 0.17) {
      flowers.push(sprig({ ...s }, angle, 0, 0.118 + 0.77 * height, seed, flower, light));
    }
  }
  return { lawn, flowers, stones };
}

// Small fans of bent blades, individual stalks and an occasional clover
// cushion all share the same rooted, tapering triangle.
function grassTemplate(flowers = false) {
  const xyz = [],
    n = [],
    index = [];
  function blade(kind, dx, dz, h) {
    const i = xyz.length / 3;
    xyz.push(-1, 0, kind, 1, 0, kind, 0, 1, kind);
    for (let j = 0; j < 3; j++) n.push(dx, dz, h);
    index.push(i, i + 1, i + 2);
  }
  if (flowers) {
    blade(2, 0, 0, 1);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      xyz.push(x, y, 3);
      n.push(0, 1, 0);
    }
    index.push(3, 4, 5, 3, 5, 6);
  } else {
    blade(4, 0.29, -0.26, 1.46);
    blade(6, 0.47, 0.83, 1.29);
    blade(5, -0.84, 0.29, 1.01);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setIndex(index);
  return g;
}

function stoneTemplate() {
  const xyz = [-0.11, 1, 0.08],
    index = [];
  const sides = 7;
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides;
      const r = (j === 0 ? 0.79 : 1.03) * (0.935 + 0.12 * Math.cos(3 * a));
      xyz.push(Math.cos(a) * r, j === 0 ? 0.57 + 0.23 * Math.sin(2 * a) : -0.78, Math.sin(a) * r);
      const p = i + 1,
        q = ((i + 1) % sides) + 1;
      if (j === 0) index.push(0, q, p, p, q, q + sides, p, q + sides, p + sides);
    }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const varying = /* glsl */ `
varying vec3 vHillWorld;
varying vec3 vBrush;
varying vec3 vBloom;
varying vec3 vSoil;
varying vec2 vExposure;
`;

function gardenMaterial(air, paint) {
  const material = shadowed(air, {
    key: 'vale-inn-garden-v6',
    side: T.DoubleSide,
    vertexPars:
      varying +
      `
      attribute vec4 iSeat;
      attribute vec4 iBed;
      attribute vec4 iHerbs;
    `,
    vertex: /* glsl */ `
      vec3 transformed=iSeat.xyz;
      float seed=iHerbs.x;
      float kind=iHerbs.y;
      float h=iBed.w;
      float radius=iBed.z;
      vec2 axis=vec2(cos(iSeat.w),sin(iSeat.w));
      mat2 turn=mat2(axis,-axis.y,axis.x);
      vec3 slope=normalize(vec3(-iBed.x,1.,-iBed.y));
      float sun=clamp(dot(slope,uSun),0.,1.);
      vBrush=vec3(0.,0.,-1.);
      vSoil=vec3(0.);
      if(kind<0.){
        vec2 foot=turn*(position.xz*vec2(1.,iHerbs.z))*radius;
        transformed.xz+=foot;
        transformed.y+=dot(foot,iBed.xy)+position.y*h-.013;
        vec2 d=turn*normal.xz;
        vec3 n=normalize(slope*normal.y+vec3(d.x,0.,d.y));
        float moss=smoothstep(.46,.92,position.y+.26*normal.z+.68*seed-.31);
        vBloom=mix(vec3(.288,.247,.192),vec3(.165,.261,.036),moss)*(.59+.43*seed);
        vExposure=vec2(.27+.73*max(0.,dot(uSun,n)),.52+.41*position.y);
      }else{
        float shape=position.z;
        float dist=distance(iSeat.xyz,cameraPosition);
        float keep=shape>=5.?1.-smoothstep(18.,31.,dist+4.*seed):1.-smoothstep(36.,66.,dist+seed*5.);
        if (keep<=0.) { gl_Position=vec4(0.,0.,2.,1.); return; }
        vec4 spell=stateAt(iSeat.xz);
        float charred=max(spell.r,clamp(spell.b*1.7,0.,1.));
        h*=keep*(1.-.8*charred);
        float phase=dot(iSeat.xz,vec2(.71,.47))+uNow*2.65;
        float gust=aNoise(iSeat.xz*.055-uWind.xy*uNow*.85);
        gust*=gust;
        vec2 lean=uWind.xy*uWind.z*(.22+.95*gust)+.125*slope.xz;
        if(uGust.w!=0.){
          vec2 towards=iSeat.xz-uGust.xy;
          float tail=clamp(-dot(towards,uGustDir),0.,uGustTail);
          towards+=uGustDir*tail;
          lean+=uGustDir*uGust.w*(1.-smoothstep(.25*uGust.z,uGust.z,length(towards)))*(1.-.8*tail/max(uGustTail,.01));
        }
        if(uShock.w>0.){
          vec2 away=iSeat.xz-uShock.xy;
          float d=length(away);
          lean+=away/max(d,.01)*uShock.w*(1.-smoothstep(.0,2.,abs(d-uShock.z)));
        }
        lean*=1.-.72*spell.g;
        float t=position.y;
        bool head=shape==3.;
        bool stem=shape==2.;
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
        vec3 root,tip;
        meadow(iSeat.xz,root,tip);
        tip=mix(tip,uG3,.14*seed*seed+step(.966,seed)*.22);
        tip*=iHerbs.z*(.91+.21*seed);
        root*=iHerbs.z*vec3(1.34,1.02,1.16);
        root=mix(root,uAsh*.6,charred);
        tip=mix(tip,uAsh,charred);
        root=mix(root,vec3(.24,.42,.78),spell.g*.78);
        tip=mix(tip,uFrost,spell.g*.83);
        vExposure=vec2(.83+.17*sun,1.);
        if(stem||head){
          h*=1.-smoothstep(.17,.55,charred);
          float rise=h*(kind==8.?1.39:1.06+.14*seed);
          float bend=head?1.:t;
          transformed.xz+=lean*rise*.52*bend;
          transformed.y+=-.035+rise*bend;
          if(head){
            float r=min(.081,.042+.031*seed)*min(1.,h*6.);
            vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
            transformed+=right*position.x*r+up*position.y*r*(kind==8.?2.51:1.);
            vBrush=vec3(.5+.5*position.xy,kind-4.);
            vBloom=kind==4.?vec3(1.,.934,.71):kind==5.?vec3(.79,.051,.022):
              kind==6.?vec3(.089,.237,.867):kind==7.?vec3(.906,.295,.542):vec3(.38,.168,.76);
            vSoil=kind==4.||kind==7.?vec3(1.,.476,.026):vec3(.023,.009,.029);
          }else{
            transformed+=right*position.x*.012;
            vBloom=mix(root,tip,t)*.83;
          }
        }else{
          h*=normal.z;

          vec2 face=turn*normalize(normal.xy);
          vec2 own=vec2(-face.y,face.x);
          vec2 across=normalize(.64*right.xz+.36*sign(dot(right.xz,own)+.0001)*own);
          bool fan=shape==4.||shape==6.;
          bool clover=fan&&((shape==6.&&seed<.27)||(shape==4.&&seed>.75&&seed<.83));
          if(clover)h*=.6;
          float halfWidth=fan?radius:(.016+.008*seed)*(1.+.022*min(dist,24.));
          vec2 bladeLean=lean+face*(.15+.27*seed)+own*(.07*uWind.z*sin(phase+shape*1.9));
          float fall=iHerbs.w;
          if(clover)bladeLean*=.48;
          bladeLean=mix(bladeLean,.43*face+1.09*slope.xz,fall);
          float width=halfWidth*min(1.,5.*h);
          // The second spray bends away at the tip. All stalks still
          // meet the same soil sample even after the edge is blasted out.
          vec2 base=across*(position.x*width);
          if(shape==6.)bladeLean+=axis*(.31-.27*fall);
          transformed.xz+=base+bladeLean*(h*t);
          transformed.y+=dot(iBed.xy,base)-.058+h*t*(1.-.16*min(2.,dot(bladeLean,bladeLean))-fall*1.16);
          float page=clover?11.+mod(floor(seed*24.),2.):5.+mod(floor(seed*6.)+shape,6.);
          if(fan)vBrush=vec3(.5+.5*position.x,t,page);
          vBloom=tip;
          vSoil=mix(root,tip,.68);
          vExposure.y=t;
        }
      }
      vHillWorld=transformed;
    `,
    fragmentPars: varying + 'uniform sampler2DArray tGarden;\n',
    fragment: /* glsl */ `
      vec3 hue=vBloom;
      float lift=vExposure.y;
      if(vBrush.z>=0.){
        vec4 dab=texture(tGarden,vBrush);
        if(dab.a<.38)discard;
        vec3 pigment=dab.rgb/dab.a;
        if(vBrush.z>10.5){
          hue=mix(vSoil,vBloom,.67)*vec3(.69,.92,1.17)*(.45+pigment.r);
          hue=mix(hue,vec3(.87,.84,.61),smoothstep(.76,.95,pigment.g));
          lift=.47+.53*lift;
        }else if(vBrush.z>4.5){
          float stroke=clamp(.31*lift+.69*pigment.b,0.,1.);
          float wash=smoothstep(.035,.70,stroke);
          hue=mix(vSoil,mix(vBloom,uG3,.38*pigment.g)*(.36+1.29*pigment.r),wash);
          lift=.46+.54*stroke;
        }else{
          hue=mix(vBloom,vSoil,pigment.g)*(.34+1.23*pigment.r);
        }
      }else if(vSoil.g>0.){
        hue=mix(vSoil,vBloom,smoothstep(0.,.85,lift));
      }
      vec3 col=lit(hue,outgoingLight.g*vExposure.x*(.49+.51*lift),.3+.7*lift);
      float back=max(0.,dot(normalize(vHillWorld-cameraPosition),uSun));
      col+=hue*uSunCol*vec3(.85,1.,.3)*back*back*outgoingLight.g*lift*.3;
      col+=hue*lamps(vHillWorld);
      gl_FragColor=vec4(air(col,vHillWorld),1.);
    `,
  });
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    compile(s, r);
    s.uniforms.tGarden = { value: paint };
  };
  return material;
}

export function createHollowGarden(ctx, hill) {
  const centre = hill.point(0, 2, 0);
  const axis = hill.point(1, 2, 0);
  const c = axis.x - centre.x,
    s = centre.z - axis.z;
  const eye = new T.Vector3(centre.x, centre.y, centre.z);
  const { lawn, flowers, stones } = planting(hill, ctx.destruction.parts);
  const anchor = roots([...lawn, ...flowers, ...stones]);
  // Only the terrace cap is separate. Register its grass against the real
  // folded lip once, then let the whole patch leave with the roof.
  const patio = ctx.destruction.parts.get(ctx.hollowPorch);
  if (patio) {
    const rngPorch = rng(920318),
      plants = [];
    for (let j = 0; j < 275; j++) {
      const x = -7.986 + 5.67 * rngPorch(),
        z = 6.55 + 2.827 * rngPorch();
      const p = hill.point(x, 0, z);
      plants.push({
        x,
        z,
        wx: p.x,
        wz: p.z,
        owner: patio,
        fringe: x < -7.65 || x > -2.59,
        width: 0.165 + 0.076 * rngPorch(),
        height: 0.237 + 0.108 * rngPorch(),
        light: 0.94 + 0.12 * rngPorch(),
        flower: 0,
        seed: rngPorch(),
        angle: rngPorch() * tau,
      });
    }
    const turf = sod.clone().scale(6.03, 0.23, 4.28).rotateX(0.14).translate(-5.14, 3.65, 7.4);
    roots(plants)(turf);
    turf.dispose();
    lawn.push(...plants);
  }
  const paint = gardenPaint(),
    material = gardenMaterial(ctx.air, paint);
  function batch(sites, g, name) {
    const data = new T.InstancedInterleavedBuffer(new Float32Array(12 * sites.length), 12);
    for (const [i, k] of ['iSeat', 'iBed', 'iHerbs'].entries())
      g.setAttribute(k, new T.InterleavedBufferAttribute(data, 4, i * 4));
    g.boundingSphere = new T.Sphere(eye, 34);
    const mesh = new T.Mesh(g, material);
    mesh.name = 'Hollow Inn · ' + name;
    // The three batches share a material and instance layout.
    if (sites === lawn) mesh.userData.primeOnLoad = true;
    mesh.receiveShadow = true;
    mesh.visible = false;
    ctx.scene.add(mesh);
    let count = 0;
    function refresh() {
      const a = data.array;
      let i = 0;
      for (const q of sites) {
        const { x, z, y, dx, dz } = q;
        if (!Number.isFinite(y) || q.owner?.broken || q.owner?.detached) continue;
        if (Math.abs(x) < 2.08 && Math.abs(z) > 4.9 && y < 3.93) continue;
        const slope = dx * dx + dz * dz;
        if (slope > 11.1 || (q.flower !== 0 && slope > 2.19)) continue;
        const lip = q.fringe ? clamp((slope - 0.32) * 0.64) : 0;
        const width = q.flower === 0 ? (q.width / (1 + 0.184 * slope)) * (q.fringe ? 0.68 : 1) : q.width;
        a[i++] = q.wx;
        a[i++] = hill.l.y + y;
        a[i++] = q.wz;
        a[i++] = q.angle;
        a[i++] = dx * c + dz * s;
        a[i++] = dz * c - dx * s;
        a[i++] = width;
        a[i++] = q.height;
        a[i++] = q.seed;
        a[i++] = q.flower;
        a[i++] = q.light;
        a[i++] = lip;
      }
      g.instanceCount = count = i / 12;
      data.needsUpdate = true;
    }
    function display(on, triangles) {
      mesh.visible = on && count > 0;
      g.setDrawRange(0, 3 * triangles);
      return mesh.visible ? count * triangles : 0;
    }
    return {
      refresh,
      display,
      dispose() {
        ctx.scene.remove(mesh);
        g.dispose();
      },
      count: () => count,
    };
  }
  const meadow = batch(lawn, grassTemplate(), 'turf flowers');
  const bloom = batch(flowers, grassTemplate(true), 'wildflowers');
  const rock = batch(stones, stoneTemplate(), 'mossy shoulders');
  let surface,
    triangles = 0,
    patioAway;
  function update(dt, camera = ctx.camera) {
    const sculpted = surface !== hill.surface;
    if (sculpted) {
      surface = hill.surface;
      anchor(surface);
      bloom.refresh();
      rock.refresh();
    }
    // The cap's skin travels with the rigid body. Its planted meadow
    // instances are world-space and return only when the cap does.
    const away = !!(patio?.broken || patio?.detached);
    if (sculpted || patioAway !== away) {
      patioAway = away;
      meadow.refresh();
    }
    const d = camera?.position?.distanceToSquared(eye) ?? Infinity;
    const count = ctx.quality === 'high' ? 3 : ctx.quality === 'medium' ? 2 : 1;
    triangles =
      meadow.display(d < 99 ** 2, d < 65 ** 2 ? count : 1) + bloom.display(d < 99 ** 2, 3) + rock.display(d < 100 ** 2, 21);
  }
  function reset() {
    update(0);
  }
  function dispose() {
    meadow.dispose();
    bloom.dispose();
    rock.dispose();
    material.dispose();
    paint.dispose();
  }
  update(0);
  return {
    update,
    reset,
    dispose,
    stats: () => ({ tufts: meadow.count(), blooms: bloom.count(), stones: rock.count(), triangles }),
  };
}
