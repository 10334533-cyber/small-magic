// A single near-field mesh dresses the existing living tree in the library.
// The grove still owns its cover, burn state, felling and distant canopy.
import * as T from 'three';
import { sunPatches } from './buildings-sun.js';
import { shadowed } from '../air.js';
import { PI, TAU } from './buildings-kit.js';
import { bindBark, barkShader } from './vegetation-bark.js';

// Origin and orientation of the open volume. The floating cover and a
// loose turning sheet use the same frame and the same wind phase.
const openVolume = { origin: [-3.57, 2.57, 0.58], yaw: 0.31, pitch: 0.88, roll: -0.113 };
const spine = new T.Vector3(...openVolume.origin);
const bookFrame = new T.Matrix3().setFromMatrix4(
  new T.Matrix4().makeRotationFromEuler(new T.Euler(openVolume.pitch, openVolume.yaw, openVolume.roll, 'YXZ')),
);

function grow() {
  let seed = 26397;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pos = [],
    inks = [],
    marks = [];
  // The centre-out ordering gives every setting one contiguous draw range.
  const bole = [[], [], []],
    garden = [[], [], []];
  const tier = (i, first, second) => (i < first ? 0 : i < second ? 1 : 2);
  const color = new T.Color();
  // Fixed-point linear colour leaves one stop of headroom for gold glints.
  const toByte = (channel) => Math.min(255, Math.round(channel * 128));
  const vertex = (p, hex, k, kind, u = 0, v = 0) => {
    marks.push(u, v);
    color.set(hex);
    inks.push(toByte(color.r * k), toByte(color.g * k), toByte(color.b * k), kind);
    pos.push(...p);
    return pos.length / 3 - 1;
  };
  const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const offset = ([x, y, z], a, r, h) => [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r];
  // Bark alone uses fixed-point UV pairs in the existing signed byte
  // attribute. Fold at the far side of the ring to conceal the join.
  const across = (i, n) => (i <= n >> 1 ? i / (n >> 1) : (n - i) / (n - (n >> 1)));
  const fixed = (x) => Math.round(x * 32);

  // Sweep tapered, non-circular sections along a crooked stem. A given flute
  // follows the limb all the way to the tip, so its bark reads as long fibres.
  const branch = (path, n, hex, kind = 0, detail = 0) => {
    const idx = (kind === 2 ? garden : bole)[detail];
    const shades = Array.from({ length: n }, () => 0.56 + 0.68 * rnd());
    const up = new T.Vector3(0, 1, 0),
      axis = new T.Vector3(),
      tangent = new T.Vector3(),
      cross = new T.Vector3();
    const first = pos.length / 3;
    const width = PI * 0.63 * (path[0][3] * 0.4 + path[1][3] * 0.6);
    let distance = 0;
    for (let j = 0; j < path.length; j++) {
      const p = path[j],
        r = p[3],
        a = path[Math.max(0, j - 1)],
        b = path[Math.min(path.length - 1, j + 1)];
      if (j) distance += Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]);
      axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      tangent.crossVectors(axis, up);
      if (tangent.lengthSq() < 0.0001) tangent.set(1, 0, 0);
      tangent.normalize();
      cross.crossVectors(axis, tangent);
      for (let i = 0; i < n; i++) {
        const u = (TAU * i) / n + j * 0.095,
          c = Math.cos(u) * r,
          s = Math.sin(u) * r;
        const k = shades[i] * (0.89 + 0.21 * rnd());
        const v = vertex(
          [p[0] + c * tangent.x + s * cross.x, p[1] + c * tangent.y + s * cross.y, p[2] + c * tangent.z + s * cross.z],
          hex,
          k,
          kind,
          kind === 0 ? fixed(across(i, n) * width) : 0,
          kind === 0 ? fixed(distance * 0.36) : 0,
        );
        if (j === 0) continue;
        const v1 = first + j * n + ((i + 1) % n);
        idx.push(v - n, v1 - n, v1, v - n, v1, v);
      }
    }
  };
  // Broad strokes high in the crown carry a five-leaf spray. Smaller
  // strokes are individual leaves, and petals in the planter below.
  const leaf = (p, a, len, dy, hex, k, kind = 1, detail = 0) => {
    const idx = (kind === 2 ? garden : bole)[detail];
    const tip = offset(p, a, len, dy);
    const width = len * (0.27 + 0.12 * rnd());
    const mark = kind === 1 && p[1] > 4.6 && len > 0.28 ? 2 : 1;
    const i = vertex(offset(p, a - PI / 2, width, 0), hex, k * 0.68, kind, -mark, -mark);
    vertex(offset(tip, a - PI / 2, width, len * 0.13), hex, k * 1.12, kind, -mark, mark);
    vertex(offset(tip, a + PI / 2, width, 0), hex, k * 1.28, kind, mark, mark);
    vertex(offset(p, a + PI / 2, width, len * 0.17), hex, k * 0.94, kind, mark, -mark);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  function shrub(p, r, count, base, highlight, kind = 1) {
    for (let n = 0; n < count; n++) {
      const a = n * 2.4 + 0.5 * rnd(),
        dy = (rnd() - 0.5) * r;
      const u = 0.6 * rnd();
      const b = offset(p, a, u * r, dy);
      const k = 0.97 + (dy / r) * 0.53;
      const tint = rnd() < 0.28 ? highlight : base;
      const detail = tier(n / count, 0.34, 0.68);
      leaf(b, a, r * (0.25 + rnd() * 0.29), r * (0.47 * rnd() - 0.41), tint, k, kind, detail);
      leaf(b, a + 1.23, r * (0.17 + rnd() * 0.23), r * (0.41 * rnd() - 0.12), tint, k * 0.88, kind, detail);
    }
  }
  // Old fluted bark hides the join where low limbs meet the grove trunk.
  const trunk = [
    [-0.08, 1.12],
    [0.76, 1.1],
    [1.49, 0.952],
    [2.11, 0.901],
    [3.25, 0.876],
    [4.39, 0.938],
    [5.03, 0.898],
    [5.66, 0.792],
    [6.64, 0.66],
    [7.13, 0.39],
  ];
  const flutes = 21;
  for (let j = 0; j < trunk.length; j++) {
    const [y, r] = trunk[j];
    for (let i = 0; i < flutes; i++) {
      const a = (i * TAU) / flutes + y * 0.142;
      const width = r * (1 + 0.059 * Math.sin(a * 7) + 0.048 * Math.sin(a * 3.1 + 0.82 * y));
      const p = at(a, width, y);
      const v = vertex(
        p,
        0x805136,
        0.9 + 0.18 * Math.cos(a * 6 + 0.31 * y) + 0.134 * rnd(),
        0,
        fixed(across(i, flutes) * 1.84),
        fixed(y * 0.36),
      );
      if (!j) continue;
      const next = j * flutes + ((i + 1) % flutes);
      bole[0].push(v - flutes, next - flutes, next, v - flutes, next, v);
    }
  }
  // Raised buttresses and a few secondary roots dive into the bed. All stay
  // inside the impassable stone planter, leaving the playable floor clear.
  for (let n = 0; n < 9; n++) {
    const a = (n * TAU) / 9 + 0.18 * rnd(),
      h = 1.5 + rnd() * 1.52;
    const r = 2 + rnd() * 0.49;
    const bend = (rnd() - 0.5) * 0.38;
    const path = [
      [...at(a, 0.37, h), 0.21],
      [...at(a + 0.045, 0.67, h * 0.53 + 0.55), 0.24 + rnd() * 0.1],
      [...at(a + bend, 0.9, 1.11), 0.37],
      [...at(a + bend, 0.98 + (r - 1) * 0.45, 0.8), 0.225],
      [...at(a - bend * 0.42, r, 0.5), 0.088],
    ];
    branch(path, 7, n % 3 === 0 ? 0x93603a : 0x77462b);
    branch(
      [path[2].slice(0, 3).concat(0.18), [...at(a + 0.31, 1.58, 0.77), 0.143], [...at(a + 0.47, 1.94, 0.54), 0.073]],
      5,
      0x6f402a,
      0,
      1,
    );
  }
  // The standing grove over the roof supplies the big masses. Several lower
  // limbs reach into the light well overhead without crossing either gallery.
  const limbs = [
    [-1.08, 3.79, 4.19, 6.14, -0.21],
    [0.81, 3.32, 4.76, 6.07, 0.19],
    [2.58, 4.22, 4.18, 6.9, 0.29],
    [-2.09, 3.86, 4.59, 6.25, -0.21],
    [0.02, 4.74, 3.31, 7.13, -0.21],
    [1.71, 4.48, 4.06, 6.65, -0.14],
  ];
  for (const [a, y, r, h, bend] of limbs) {
    const p0 = at(a, 0.17, y),
      p1 = at(a, 0.97, y + 0.74),
      p2 = at(a + bend, r * 0.59, h - 0.91),
      p3 = at(a, r, h);
    branch(
      [
        [...p0, 0.5],
        [...p1, 0.42],
        [...p2, 0.255],
        [...p3, 0.109],
      ],
      8,
      0x805136,
    );
    for (const sign of [-1, 1]) {
      const tip = at(a + sign * 0.264, r * (sign > 0 ? 0.95 : 0.84), h + sign * 0.43);
      branch(
        [
          [...p2, 0.21],
          [...offset(p2, a + sign * 0.71, 0.82, 0.48), 0.14],
          [...tip, 0.046],
        ],
        5,
        0x805136,
      );
      shrub(tip, 1.14, 58, 0x649f3e, 0xabca4b);
    }
    shrub(p3, 1.48, 68, 0x468a3e, 0x8aba32);
    for (let j = 0; j < 3; j++) {
      let p = offset(p3, a + j * 2.06, 0.47, -0.2);
      for (let k = 0; k < 5 + j; k++) {
        const b = a + k * 2.4 + j;
        leaf(p, b, 0.27 + rnd() * 0.11, -0.215, k % 2 ? 0x6c9f32 : 0x9dc53e, 1.1, 1, j);
        p = offset(p, b, 0.064, -0.15);
      }
    }
  }
  // Wind a living ivy around the trunk, following the inward taper.
  for (let n = 0; n < 3; n++) {
    const points = [];
    for (let j = 0; j <= 27; j++) {
      const y = 0.65 + j * 0.194,
        a = n * 2.15 + y * 0.81 + 0.11 * Math.sin(j * 0.55);
      const p = at(a, 0.97 + 0.16 * Math.max(0, 1.9 - y) + 0.068 * Math.cos(j * 0.69), y);
      if (j % 3 === 0) points.push([...p, 0.035]);
      const r = 0.21 + rnd() * 0.174;
      leaf(p, a + 1.1, r, -0.09, 0x74a333, 1.14);
      leaf(p, a - 1.15, r * 1.1, -0.17, 0x548233, 1.08);
      leaf(p, a + 0.6, r * 0.8, 0.08, 0xb7d54f, 1.08, 1, 1);
      if ((n * 2 + j) % 7 < 3) {
        const sprig = offset(p, a - 0.57, r * 0.711, -0.141);
        leaf(sprig, a - 1.47, 0.192, -0.102, 0x50943e, 0.96, 1, 1);
        leaf(sprig, a + 0.14, 0.235, -0.137, 0x97b844, 1.21, 1, 2);
        leaf(sprig, a + 0.89, 0.166, -0.245, 0x80a548, 1.07, 1, 2);
      }
    }
    branch(points, 4, 0x72712b, 1);
  }
  // Three volumes drift independently in the oak's updraft. Pack them in
  // the same mesh, outside the playable eye line and clear of loot markings.
  const block = new T.BoxGeometry();
  function volume(origin, yaw, pitch, roll, phase, cover, open) {
    const indices = bole[phase === 3 ? 0 : 1];
    const rotation = new T.Euler(pitch, yaw, roll, 'YXZ');
    const v = new T.Vector3();
    const page = (dx, dy, dz, w, h, d, angle, tint) => {
      const first = pos.length / 3;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      for (let i = 0; i < block.attributes.position.count; i++) {
        v.fromBufferAttribute(block.attributes.position, i);
        const x = v.x * w + dx,
          y = v.y * h + dy;
        v.set(x * c - y * s, x * s + y * c, v.z * d + dz).applyEuler(rotation);
        vertex([v.x + origin[0], v.y + origin[1], v.z + origin[2]], tint, 1.23, phase);
      }
      for (const i of block.index.array) indices.push(first + i);
    };
    for (const sign of open ? [-1, 1] : [1]) {
      const x = open ? sign * 0.244 : 0,
        a = open ? sign * 0.34 : 0,
        w = open ? 0.483 : 0.627;
      page(x, 0, 0, w, 0.035, 0.609, a, cover);
      page(x, 0.067, 0, w - 0.028, 0.094, 0.561, a, 0xf5d29c);
      if (open) {
        for (let j = 0; j < 5; j++) page(x, 0.119, 0.166 - j * 0.08, j === 0 ? 0.203 : 0.324, 0.006, 0.012, a, 0x755338);
        page(sign * 0.068, 0.108, 0.032, 0.031, 0.021, 0.706, a, 0x7e1924);
      } else {
        page(x, 0.125, 0, w, 0.026, 0.608, a, cover);
        page(-w * 0.48, 0.064, 0, 0.05, 0.155, 0.608, a, cover);
        for (const u of [-0.233, 0.233]) page(-w * 0.482, 0.065, u, 0.062, 0.156, 0.039, a, 0xf3ba57);
      }
    }
  }
  volume(openVolume.origin, openVolume.yaw, openVolume.pitch, openVolume.roll, 3, 0x68274e, true);
  for (let i = 0; i <= 7; i++) {
    const first = pos.length / 3;
    for (const z of [-0.269, 0.269]) {
      const p = new T.Vector3((i / 7) * 0.43, 0.146, z).applyMatrix3(bookFrame).add(spine);
      vertex(p.toArray(), 0xffdb9d, 1.22, 6);
    }
    if (i) bole[1].push(first - 2, first - 1, first, first, first - 1, first + 1);
  }
  volume([3.72, 3.06, -0.47], -0.64, 0.28, 0.179, 4, 0x2450a3, false);
  volume([-2.67, 4.72, -1.61], 0.37, 0.41, 0.228, 5, 0x6a388f, false);
  block.dispose();
  // Shades of leaf mould, violet, pink and butter-yellow at the root crown.
  for (let i = 0; i < 51; i++) {
    const a = i * 2.4,
      r = 0.94 + 1.54 * rnd();
    const p = at(a, r, 0.68 + 0.13 * rnd());
    shrub(p, 0.48 + rnd() * 0.18, 12, 0x5d9230, 0x9bc335, 2);
  }
  for (let i = 0; i < 98; i++) {
    const a = i * 2.4,
      r = 1.1 + 1.53 * rnd(),
      y = 0.95 + 0.33 * rnd();
    const p = at(a, r, y);
    const detail = tier(i, 24, 55);
    branch(
      [
        [...at(a - 0.034, r - 0.093, 0.61), 0.013],
        [...p, 0.01],
      ],
      3,
      0x719133,
      2,
      detail,
    );
    const tint = [0xed879e, 0x9b76e4, 0xefe4dd, 0xefb037, 0xc880dc][i % 5];
    for (let j = 0; j < 5; j++) leaf(p, j * 1.257, 0.096, 0.057, tint, 1.37, 2, detail);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('aInk', new T.Uint8BufferAttribute(inks, 4));
  geometry.setAttribute('aMark', new T.Int8BufferAttribute(marks, 2));
  geometry.setIndex(bole[2].concat(bole[1], bole[0], garden[0], garden[1], garden[2]));
  const startOfBed = bole[0].length + bole[1].length + bole[2].length;
  const first = [bole[1].length + bole[2].length, bole[2].length, 0];
  const end = [startOfBed + garden[0].length, startOfBed + garden[0].length + garden[1].length, geometry.index.count];
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal.array;
  const packed = new Int8Array(normals.length);
  for (let i = 0; i < packed.length; i++) packed[i] = Math.round(normals[i] * 127);
  geometry.setAttribute('normal', new T.BufferAttribute(packed, 3, true));
  geometry.computeBoundingSphere();
  return { geometry, startOfBed, first, end };
}

function oakMaterial(air, magic) {
  const varying =
    'varying vec2 vMarkOak; varying vec4 vOak; varying vec3 vOakPos, vOakN; varying float vOakSize; uniform vec3 uOakMagic;\n';
  const material = shadowed(air, {
    key: 'vale-reading-oak-v2',
    side: T.DoubleSide,
    vertexPars: varying + 'attribute vec4 aInk; attribute vec2 aMark; uniform mat3 uBookFrame; uniform vec3 uSpine;\n',
    vertex: `
      vec3 transformed=position;
      vec3 nOak=normal;
      vMarkOak=aMark;
      vOakSize=1.-smoothstep(.52,1.69,position.y);
      if(aInk.a<.5){
        vMarkOak*=.03125;
      }else if(aInk.a<1.5){
        vOakSize=abs(aMark.x);
        if(vOakSize>1.5)vMarkOak*=.5;
      }
      if(aInk.a>2.5){
        float phase=aInk.a;
        if(phase>5.5){
          vec3 p=position-uSpine;
          float x=dot(p,uBookFrame[0]), z=dot(p,uBookFrame[2]);
          float t=smoothstep(-.36,.36,sin(1.73+uNow*.472));
          float curl=t*(1.-t)*sin(7.306*x);
          float turn=.346+t*2.449;
          vec3 sheet=vec3(x*cos(turn),.146+x*sin(turn)+.221*curl,z);
          transformed=uSpine+uBookFrame*sheet;
          nOak=uBookFrame*vec3(-sin(turn),abs(cos(turn)),0.);
          vMarkOak=vec2(x/.43,z/.538+.5);
          phase=3.;
        }
        float angle=.073*sin(uNow*.561+phase*3.17);
        float c=cos(angle),s=sin(angle);
        transformed.xz=mat2(c,s,-s,c)*transformed.xz;
        transformed.y+=.121*sin(uNow*1.14+phase*2.34);
      }else if(aInk.a>0.5){
        float wave=uNow*1.57+dot(position,vec3(.56,.37,-.81));
        transformed.xz+=vec2(cos(wave),sin(wave))*.008*max(position.y,1.);
      }
      vOak=vec4(aInk.rgb/128.,aInk.a);
      vOakN=mat3(modelMatrix)*nOak;
      vOakPos=(modelMatrix*vec4(transformed,1.)).xyz;
    `,
    fragmentPars: varying + barkShader,
    fragment: `
      vec3 n=normalize(vOakN);
      bool book=vOak.a>2.5;
      bool garden=vOak.a>1.5&&!book;
      bool foliage=vOak.a>0.5&&!book;
      if(!garden && (foliage||book) && uOakMagic.x>.84) discard;
      float sun=clamp(outgoingLight.g,0.,1.)*max(0.,dot(uSun,n));
      float sky=0.52+.35*n.y;
      vec3 pigment=vOak.rgb;
      if(foliage){
        float x=abs(vMarkOak.x), y=vMarkOak.y;
        if(vOakSize>1.5){
          // A paired lower and upper leaflet and a single pointed tip.
          float axis=y-.56*x;
          vec2 lo=vec2((x-.475)*1.82,(axis+.58)*2.80);
          vec2 hi=vec2((x-.45)*1.97,(axis-.026)*2.92);
          vec2 tip=vec2(x*2.67,(y-.48)*1.89);
          float side=min(dot(lo,lo),dot(hi,hi));
          float top=dot(tip,tip);
          if(min(side,top)>1. && x>.048)discard;
          float fold=side<top ? min(abs(axis+.58),abs(axis-.026)) : x;
          pigment*=(.8+.36*step(-.26,axis))*(1.-.23*step(.057,fold)+.52*fold);
        }else{
          float area=dot(vMarkOak,vMarkOak)*(1.+.34*y);
          if(area>1.)discard;
          pigment*=1.-.107*smoothstep(-.04,.04,vMarkOak.x);
          if(!garden)pigment+=vec3(.083,.102,.007)*(1.-smoothstep(.016,.07,x));
        }
        // Sunlight filtered through leaves above the gallery. Keep cooler
        // patches alongside the gold edges instead of lifting every shadow.
        float dapple=aNoise(vOakPos.xz*1.976+.27*vOakPos.y+uNow*.063);
        float scatter=smoothstep(.353,.783,dapple)*(.73+.27*vMarkOak.y);
        pigment*=vec3(.91+1.36*scatter,.97+.71*scatter,1.09-.264*scatter);
      }else if(!book){
        vec4 grain=texture2D(tGroveBark,vMarkOak);
        pigment=paintBark(pigment,grain,vOakSize);
        float flecks=grain.b*.29+.71*aNoise(vOakPos.xz*2.7+vOakPos.y*.953+uNow*.049);
        pigment*=1.+smoothstep(.548,.742,flecks)*vec3(1.413,1.16,.489);
      }else if(vOak.a>5.5){
        float row=vMarkOak.y*7.;
        float extent=.636+.22*sin(floor(row)*4.33);
        float script=(1.-smoothstep(.059,.154,abs(fract(row)-.5)))*step(.14,vMarkOak.x)*step(vMarkOak.x,extent)*step(1.,row)*step(row,6.);
        pigment*=1.-.735*script;
      }
      if(!garden){
        pigment=mix(pigment,vec3(.056,.024,.014),uOakMagic.x);
        pigment=mix(pigment,uFrost,.87*min(1.,uOakMagic.y));
      }
      vec3 fill=foliage?vec3(.34,.27,.12):vec3(.44,.31,.17);
      vec3 col=lit(pigment,sun,sky)+pigment*(fill+lamps(vOakPos));
      if(!garden)col+=uOakMagic.z*vec3(.83,.15,.015)*(.47+.27*sin(11.*uNow+vOakPos.y));
      gl_FragColor=vec4(air(col,vOakPos),1.);
    `,
  });
  const compile = material.onBeforeCompile;
  const bark = bindBark(material);
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.uOakMagic = { value: magic };
    shader.uniforms.uBookFrame = { value: bookFrame };
    shader.uniforms.uSpine = { value: spine };
    shader.uniforms.tGroveBark = { value: bark };
  };
  return material;
}

export function readingOak(q, planter) {
  const { ctx, l } = q;
  if (ctx.headless || !ctx.scene || !ctx.air) return;
  const { geometry, startOfBed, first, end } = grow();
  const magic = new T.Vector3();
  const mesh = new T.Mesh(geometry, oakMaterial(ctx.air, magic));
  mesh.name = 'Spellhouse · reading oak';
  mesh.rotation.y = l.yaw;
  mesh.position.set(l.x, l.y, l.z);
  mesh.receiveShadow = true;
  mesh.visible = false;
  ctx.scene.add(mesh);
  let patches = ctx.quality === 'low' ? null : sunPatches(q, mesh);
  let oak;
  function update() {
    const eye = ctx.camera?.position;
    const range = eye ? (eye.x - l.x) ** 2 + (eye.z - l.z) ** 2 : 0;
    if (range > 48 * 48) {
      mesh.visible = false;
      return;
    }
    if (oak === undefined && ctx.vegetation)
      oak = ctx.world.trees?.find((t) => t && Math.abs(t.x - l.x) < 0.01 && Math.abs(t.z - l.z) < 0.01) ?? null;
    const bed = ctx.destruction.atHome(planter);
    const living = oak && !oak.down && !oak.gone;
    const tier = ctx.quality === 'low' || range > 32 * 32 ? 0 : ctx.quality === 'high' && range < 18 * 18 ? 2 : 1;
    const from = living ? first[tier] : startOfBed;
    const count = (bed ? end[tier] : startOfBed) - from;
    mesh.visible = count > 0;
    geometry.setDrawRange(from, count);
    if (!patches && ctx.quality !== 'low') patches = sunPatches(q, mesh);
    patches?.update(range, living, oak);
    if (oak) magic.set(oak.burnt, oak.frost, oak.burning);
  }
  return {
    update,
    reset: update,
    dispose() {
      patches?.dispose();
      ctx.scene.remove(mesh);
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}
