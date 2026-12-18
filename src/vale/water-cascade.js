// A thin ballistic curtain leaves the lip, falling faster as it comes down.
// The plunge pool beneath is part of the ordinary river, so frost and shock
// waves still reach it. Instanced spray costs no per-frame CPU particle visits.
import * as T from 'three';
import { AIR, GROUND } from '../air.js';
import { waterAt } from './terrain.js';
import { WATER_BED, WATER_CUTS, WATER_FRONT } from './water-spells.js';

// Append the mill launder to the lower curtain. Negative V values distinguish
// the small stream from the curtain. The stream therefore needs no second
// material or transparent pass, and its physical source follows the roof.
function addStream(pos, uv, index, split, lip, wheel) {
  const width = lip.width,
    n = 10,
    steps = 16;
  const drop = lip.y - wheel.y - wheel.radius;
  for (let j = 0; j <= steps; j++) {
    const t = j === 0 ? -2.45 : (j - 1) / (steps - 1);
    for (let i = 0; i <= n; i++) {
      const s = (2 * i) / n - 1;
      const x = t < 0 ? lip.x + 3.66 : lip.x - t * (lip.x - wheel.x + 0.941);
      const z = lip.z + s * width * 0.5 * (1 + 0.041 * Math.max(0, t));
      const y = lip.y + 0.105 + (t < 0 ? 0.413 : -0.18 * t - (drop + 0.58) * t * t - 0.18 * t ** 6);
      const k = pos.length / 3;
      pos.push(x, y, z);
      uv.push(s, t - 3);
      split.push(0, 0);
      if (i && j) index.push(k - 1, k - n - 2, k - n - 1, k - 1, k - n - 1, k);
    }
  }
}

function sheet(f, U, wheel) {
  const steps = 27,
    strips = 64,
    split = [],
    pos = [],
    uv = [],
    index = [];
  const span = f.width * 0.51,
    h = f.top - f.bottom;
  const main = h > 10;
  const clefts = main
    ? [
        [-4.31, 0.52],
        [-1.65, 0.47],
        [2.39, 0.69],
        [4.51, 0.36],
      ]
    : [
        [-3.28, 0.53],
        [0.63, 0.56],
        [3.62, 0.42],
      ];
  const jets = [];
  // Different sections of the lip throw water at different speeds. Slower
  // water falls back between the jets and pours around the rock shoulders.
  // Bake the folds into the same sheet rather than stacking transparent planes.
  for (let i = 0; i <= strips; i++) {
    const u = ((2 * i) / strips - 1) * span;
    let gap = 0;
    for (const [centre, width] of clefts) gap = Math.max(gap, 1 - T.MathUtils.smoothstep(Math.abs(u - centre), 0, width));
    const edge = T.MathUtils.smoothstep(Math.abs(u), 4.57, 6.31);
    const crest = 0.34 * Math.sin(u * 1.84 + f.top) + 0.178 * Math.sin(u * 7.35);
    const reach = f.run + 1.32 + crest - 0.24 * edge - 0.19 * gap;
    jets.push({ u, gap, edge, reach });
  }
  for (let j = 0; j <= steps; j++) {
    const t = j / steps;
    const arch = 4 * t * (1 - t);
    for (let i = 0; i <= strips; i++) {
      const { u, gap, edge, reach } = jets[i];
      const side = u * (1 + t * 0.018) + 0.053 * Math.sin(u * 2.46 + t * 5.41) * t;
      const d = -0.35 + reach * t - arch * (0.855 * gap + 0.884 * edge);
      const y = f.top + 0.087 - (h + 0.56) * t * t + 0.052 * arch * Math.sin(6.3 * u);
      pos.push(f.x + f.dx * d - f.dz * side, y, f.z + f.dz * d + f.dx * side);
      // The recessed clefts stay blue while adjacent streams aerate.
      uv.push(u, t);
      split.push(gap * T.MathUtils.smoothstep(t, 0, 0.24), edge);
      if (!i || !j) continue;
      const k = j * (strips + 1) + i;
      index.push(k - 1, k - strips - 2, k - strips - 1, k - 1, k - strips - 1, k);
    }
  }
  if (wheel?.chute) addStream(pos, uv, index, split, wheel.chute, wheel);
  // A suspended curtain or a mill race can be metres above the local
  // water table. Test faults against the river, never against the spray.
  const grade = new Float32Array(pos.length / 3);
  for (let i = 0; i < grade.length; i++) grade[i] = waterAt(pos[i * 3], pos[i * 3 + 2]);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aGrade', new T.BufferAttribute(grade, 1));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aSplit', new T.Float32BufferAttribute(split, 2));
  geo.setIndex(index);
  const mat = new T.ShaderMaterial({
    uniforms: { ...U, uWidth: { value: span }, uFall: { value: new T.Vector3(f.dx, f.dz, Math.sqrt((2 * h) / 9.8)) } },
    transparent: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader:
      AIR +
      GROUND +
      WATER_FRONT +
      /* glsl */ `
      uniform vec3 uFall;
      uniform float uStream;
      attribute vec2 aSplit;
      attribute float aGrade;
      varying float vGrade;
      varying vec3 vPos;
      varying vec4 vSheet;
      void main(){
        vSheet=vec4(uv,aSplit);
        vPos=position;
        vGrade=aGrade;
        float liquid=1.-smoothstep(.2,.5,texture2D(tState,mapUv(position.xz)).g);
        if(uv.y<0.){
          vPos.y+=liquid*(.018+.028*max(0.,uv.y+3.))*sin(uNow*9.-uv.y*8.+uv.x*8.);
          if(uStream<.5){gl_Position=vec4(0.,0.,3.,1.);return;}
        } else {
          vPos.xz+=liquid*uFall.xy*(.035+.075*uv.y)*sin(uNow*3.8-uv.y*10.+uv.x*9.);
          vPos.y+=waterFront(vPos.xz);
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      }`,
    fragmentShader:
      AIR +
      GROUND +
      WATER_CUTS +
      /* glsl */ `
      varying vec3 vPos;
      varying float vGrade;
      varying vec4 vSheet;
      uniform vec3 uFall;
      uniform float uWidth;
      uniform sampler2D tWave;
      uniform sampler2D tBoil;
      void main(){
        vec2 worldUV=mapUv(vPos.xz);
        if((uRiftCount>0. || uFold.w>.01) && dryFault(vPos.xz,texture2D(tHeight,worldUV).rg,vGrade)) discard;
        float boiled=texture2D(tBoil,worldUV).r;
        if(boiled>=.95) discard;
        float ice=smoothstep(.3,.55,stateAt(vPos.xz).g);
        bool stream=vSheet.y<0.;
        float along=stream ? vSheet.y+3. : vSheet.y;
        float fall=stream ? along*.415 : along*uFall.z;
        vec2 a=vec2(vSheet.x*.17,(fall-uNow)*.16);
        a+=vec2(.17*uFall.z,.03*vSheet.z);
        vec4 tile=texture2D(tWave,a);
        vec4 wide=texture2D(tWave,vec2(a.x*.41,a.y*.44));
        float fibre=tile.r*.44 + wide.g*.47 + tile.b*.09;
        float strip=smoothstep(.35,.66, fibre);
        float nearLip=1.-smoothstep(.02,.2,abs(along));
        float landing=smoothstep(.67,1.,along);
        vec3 c=mix(vec3(.077,.37,.69),vec3(.70,1.03,1.38),strip);
        c+=vec3(.56,.59,.62)*smoothstep(.63,.83,fibre)*tile.a;
        float glints=smoothstep(.52,.84,.68*tile.b+.32*tile.a);
        // Fine white streaks accelerate down the curtain, wider ribbons
        // collide and break apart near the plunge pool.
        float streak=smoothstep(.48,.72,tile.a*.42+tile.b*.27+wide.r*.31);
        c+=vec3(.22,.25,.26)*glints*(.74+.76*landing);
        c+=vec3(.69,.72,.77)*streak*smoothstep(.32,.72,fibre);
        c+=vec3(.32,.36,.4)*landing*smoothstep(.37,.56,tile.a);
        c+=vec3(.28,.33,.39)*(nearLip+landing);
        float notch=smoothstep(.15,.83,vSheet.z+.17*(tile.a-.5));
        vec3 inner=vec3(.035,.15,.34)+vec3(.074,.17,.29)*tile.g;
        c=mix(c,inner,notch*(.88-.55*landing));
        c+=vec3(.22,.31,.37)*(.9-notch)*smoothstep(.24,.48,vSheet.z);
        c*=1.-vSheet.w*(.14+.16*tile.a);
        c=mix(c,vec3(.58,.81,.93)+.15*aNoise(vPos.xy*4.+vPos.z),ice);
        c+=lamps(vPos)*.56;
        float cut=(stream?1.016:uWidth)-abs(vSheet.x)-(1.-tile.g)*(stream?.125:.41);
        cut-=vSheet.w*(.15+.41*wide.r);
        cut=mix(cut,(stream?1.016:uWidth)-abs(vSheet.x)-.185,ice);
        // Only the fringes are translucent. Inside the chute, opaque
        // streaks keep the terrain's shadow triangles behind the water.
        if(cut<-.15)discard;
        gl_FragColor=vec4(air(c,vPos),smoothstep(-.15,.15,cut)*(1.-smoothstep(.48,.95,boiled)));
      }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.renderOrder = -4;
  mesh.name = 'Copper Falls · spillway';
  mesh.userData.primeOnLoad = true;
  return mesh;
}

function spray(f, U, low, wheel) {
  const count = wheel ? 255 : 185;
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const particles = [];
  let seed = 983;
  for (let i = 0; i < count * 4; i++) particles.push((seed = (seed * 16807) % 2147483647) / 2147483647);
  geo.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(particles), 4));
  geo.instanceCount = count;
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...U,
      uSpray: { value: new T.Vector4(f.dx, f.dz, f.width, low ? 0.35 : 0.2) },
      uWheel: wheel ?? { value: new T.Vector4(0, 0, 0, 0) },
    },
    transparent: true,
    depthWrite: false,
    vertexShader:
      AIR +
      GROUND +
      WATER_FRONT +
      WATER_BED +
      /* glsl */ `
      attribute vec4 seed;
      uniform sampler2D tBoil;
      uniform vec4 uSpray;
      uniform vec4 uWheel;
      uniform float uWheelAngle;
      uniform float uStream;
      varying vec3 vCorner;
      varying vec4 vFog;
      void main(){
        vec2 flow=uSpray.xy,across=vec2(-flow.y,flow.x);
        float mist=step(seed.x,.19);
        float t=fract(uNow*mix(1.3+seed.w,.32+seed.w*.3,mist)+seed.z);
        vec3 p=modelMatrix[3].xyz;
        // Mist hangs in irregular pockets above the strongest impacts.
        // Lighter droplets cover more distance downstream as they fall.
        float plume=.57+.43*sin(uNow*1.86+floor(seed.y*4.)*2.5);
        float side=(seed.y-.5)*uSpray.z;
        side-=mist*(fract(seed.y*4.)-.5)*1.36;
        p.xz+=across*(side+(.5-seed.w)*t*2.);
        p.xz+=flow*(.62+t*(.69+seed.z*2.93));
        float height=.54+1.33*seed.w*seed.w+.36*plume;
        p.y+=mix(4.*t*(1.-t)*height,t*(1.02+seed.w*1.08+plume*1.03),mist);
        // Reuse the lower fall's droplet budget at the paddles when the
        // axle is intact. The wheel turns at 0.52 rad/s with eighteen blades.
        bool paddle=uWheel.w>0. && seed.x>.684;
        if(paddle) {
          // Eighteen blades cross the surface at 2.69 radians. Derive
          // the emission cycle from the visible mesh, including after reset.
          float bucket=(2.69-uWheelAngle)*(18./6.2831853);
          float gate=.76+.24*cos(6.2831853*bucket+seed.y*1.43);
          p=vec3(uWheel.x,uWheel.z,uWheel.y);
          if(uStream>.5 && seed.x>.93){
            // Impact on the upper buckets. Water falls from -X and is
            // picked up by the rim, which moves toward -Z at the top.
            p.x-=.27+t*(.29+seed.z*.83);
            p.z+=(seed.y-.5)*1.58-.43-t*.49;
            p.y+=8.34+4.*t*(1.-t)*(.27+.54*seed.w)*gate-.44*t;
          } else {
            t=fract(bucket-seed.z*.49);
            p.x+=(seed.y-.5)*2.77+(seed.w-.5)*t*1.46;
            p.y+=.046+4.*t*(1.-t)*(.18+.79*seed.w);
            p.z+=1.77+t*(.6+seed.z*1.32);
          }
        }
        vec2 worldUV=mapUv(p.xz);
        float level=paddle ? uWheel.z : modelMatrix[3].y-.06;
        if((uRiftCount>0. || uFold.w>.01) && dryFault(p.xz,texture2D(tHeight,worldUV).rg,level)){
          gl_Position=vec4(0.,0.,3.,1.);
          return;
        }
        if(!paddle) p.y+=waterFront(p.xz);
        float ice=stateAt(p.xz).g;
        float alpha=sin(t*3.14159)*(1.-smoothstep(.2,.55,ice));
        alpha*=1.-smoothstep(.18,.9,texture2D(tBoil,worldUV).r);
        float scale=paddle ? .034+.085*seed.w*seed.w : mix(.043+.096*seed.w*seed.w,.53+t*(.88+.77*plume),mist);
        vec4 mv=viewMatrix*vec4(p,1.);
        mv.xy+=position.xy*scale*vec2(1.,1.+(1.-mist)*.66*abs(2.*t-1.));
        gl_Position=projectionMatrix*mv;
        vCorner=vec3(position.xy,mist);
        vFog=vec4(air(vec3(1.25,1.43,1.7),p),mix(1.22,uSpray.w*(.91+.61*plume),mist)*alpha);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vCorner;
      varying vec4 vFog;
      void main(){
        float d=dot(vCorner.xy,vCorner.xy);
        float a=1.-smoothstep(mix(.45,.03,vCorner.z),1.,d);
        gl_FragColor=vec4(vFog.rgb,min(1.,vFog.a*a*a));
      }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(f.x + f.dx * f.run, f.bottom + 0.06, f.z + f.dz * f.run);
  geo.boundingSphere = new T.Sphere(new T.Vector3(), f.width + (wheel ? 8 : 4));
  mesh.setLow = (on) => {
    geo.instanceCount = on ? (wheel ? 82 : 58) : count;
    mat.uniforms.uSpray.value.w = on ? 0.35 : 0.2;
  };
  mesh.setLow(low);
  mesh.name = 'Copper Falls · spray';
  mesh.renderOrder = -2;
  return mesh;
}

export function addCascades(group, falls, U, low, uWheel, wheel) {
  const clouds = [];
  for (const f of falls) {
    const mist = spray(f, U, low, f === falls[0] ? uWheel : null);
    group.add(sheet(f, U, f === falls[0] ? wheel : null), mist);
    clouds.push(mist);
  }
  return clouds;
}
