import * as T from 'three';

// Flow coordinates run from the spring over the lip to the pool.
// Each sheet has its own width, throw, velocity and depth.
export function cascade(parent, world) {
  const group = new T.Group();
  parent.add(group);
  const time = { value: 0 },
    surge = { value: 0 },
    front = { value: 0 },
    life = { value: 0 };
  const waterNoise = `
    float h(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
    }
    float n(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
    }`;
  const geometry = new T.PlaneGeometry(1, 1, 22, 48);
  const origin = new T.Vector3();
  function mesh(geo, mat) {
    const m = new T.Mesh(geo, mat);
    m.frustumCulled = false;
    group.add(m);
    return m;
  }
  const sheets = [];
  // Horizontal offset along the brink, width, throw, elevation and spray.
  const profiles = [
    [-0.34, 4.6, 6.1, -0.26, 0],
    [-1.63, 1.7, 6.94, 0.03, 1],
    [0.61, 1.94, 7.34, 0.06, 1],
    [1.98, 0.69, 5.94, 0.02, 1],
    [-2.93, 0.57, 4.3, -0.2, 1],
    [3.13, 0.46, 3.78, -0.22, 1],
    [-0.43, 1.08, 7.68, 0.08, 2],
  ];
  for (const [id, [z, width, reach, lift, spray]] of profiles.entries()) {
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: {
        time,
        surge,
        front,
        origin: { value: origin },
        band: { value: new T.Vector4(z, width, reach, lift) },
        id: { value: id },
        spray: { value: spray },
      },
      vertexShader: `
        uniform float time,id,surge;
        uniform vec3 origin;
        uniform vec4 band;
        varying vec2 p;
        void main(){
          float v=1.-uv.y;
          float s=uv.x-.5;
          float drop=max(0.,(v-.15)/.85);
          float width=band.y*(1.+surge*.52*drop)*(.91+.43*drop*drop+.16*exp(-v*9.));
          float across=band.x+s*width;
          float eddy=sin(11.*across+time*2.-v*8.)+.42*sin(across*19.+v*15.-3.*time);
          float run=(1.-exp(-3.75*drop))*band.z;
          run+=surge*3.4*drop+drop*.65+max(0.,drop-.62)*.82;
          vec3 q=origin+vec3(run-4.1*max(0.,1.-v/.15),band.w,across);
          q.x+=.12*across+.19*eddy*(.25+v)+drop*.46*sin(id*3.+v*5.);
          q.y+=-(origin.y+17.)*drop*drop+.052*eddy-.04*abs(across);
          q.y+=.14+surge*(.35+2.4*sin(drop*3.14159));
          q.z+=.64*sin((q.x+11.)*.53)*(1.-smoothstep(.0,.22,drop));
          q.z+=-3.2*drop+.23*eddy*drop*drop;
          p=vec2(uv.x,v);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
        }`,
      fragmentShader:
        waterNoise +
        `
        varying vec2 p;
        uniform float id,time,spray,front;
        void main(){
          float v=p.y;
          vec2 q=vec2(p.x*6.+id*23.,v*4.-time*(1.65+.09*id));
          float flow=n(q)+.46*n(q*vec2(3.7,2.))+.22*n(q*vec2(8.,4.));
          flow+=.26*(n(q*vec2(11.,.78))-.5);
          float mist=n(vec2(p.x*12.+id,v*21.-time*7.));
          float rim=smoothstep(0.,.13+.12*v,min(p.x,1.-p.x)+.08*(mist-.65));
          float turbulence=smoothstep(.44,1.23,flow+.15*mist);
          float froth=clamp(.48*exp(-abs(v-.16)*16.)+v*v*.55+.34*mist,0.,1.);
          vec3 deep=mix(vec3(.028,.108,.155),vec3(.115,.39,.48),turbulence);
          vec3 c=mix(deep,vec3(.48,.76,.85),.24+.55*turbulence);
          c=mix(c,vec3(.91,1.08,1.1),clamp(froth+.53*turbulence,0.,1.));
          c*=.81-.41*smoothstep(.39,.9,v);
          c+=vec3(.36,.45,.5)*pow(turbulence,5.);
          c=mix(c,vec3(.31,.64,.71),.29*(1.-turbulence));
          float a=spray<.5?.94:mix(.06,.82,smoothstep(.58,1.23,flow+.29*mist));
          a*=rim*smoothstep(.045,.153,v)*(1.-smoothstep(front-.085,front+.036,v))*(1.-smoothstep(.79,1.,v+.105*mist));
          a*=1.-.23*smoothstep(.55,.88,v)*mist;
          gl_FragColor=vec4(c,a);
        }`,
    });
    mat.forceSinglePass = true;
    const m = mesh(geometry, mat);
    m.renderOrder = 3 + id * 0.1;
    sheets.push(m);
  }
  // The source is recessed into the fracture. Surface coordinates run
  // downstream from the bubbling vent to the crest of the falling sheets.
  const feeder = mesh(
    new T.PlaneGeometry(1, 1, 82, 44),
    new T.ShaderMaterial({
      uniforms: { time, surge, front },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time,surge,front; varying vec2 flowPos;
      void main(){
        float x=mix(-24.,-3.8,uv.x);
        float z=(uv.y-.5)*11.;
        flowPos=vec2(x,z);
        float r=length(vec2(x+19.7,z));
        float boil=exp(-r*r*.64);
        float crest=smoothstep(-14.,-10.45,x);
        float y=.027*sin(x*3.+z*2.-time*4.)+.019*sin(5.*z+time*3.);
        y+=boil*(.34+.14*sin(time*8.-r*5.)+surge*.9);
        y+=.09*exp(-.37*r)*sin(8.*r-time*6.)+.35*surge*crest;
        y-=1.4*(1.-smoothstep(-.7,.1,front));
        float u=max(0.,x+10.8)/7.;
        float k=u*.38;
        float arc=(1.-exp(-3.75*k))*6.1+k*(.65+3.4*surge);
        float px=min(x,-10.8)+arc;
        px+=.12*z*smoothstep(-14.,-10.8,x);
        y+=surge*2.4*sin(k*3.14159)-17.*k*k;
        y-=.044*abs(z)*crest;
        float pz=32.+z+.64*sin((min(x,-10.8)+11.)*.53)-3.2*k;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(px,y,pz,1.);
      }`,
      fragmentShader:
        waterNoise +
        `
      uniform float time,surge; varying vec2 flowPos;
      void main(){
        vec2 p=flowPos;
        float r=length(vec2(p.x+19.7,p.y));
        float bank=length(vec2(max(0.,-p.x-15.)*.65,p.y));
        float w=3.05+1.05*(1.-smoothstep(-16.,-11.,p.x));
        if(bank>w+.69)discard;
        float t=time*1.47;
        vec2 q=p-vec2(t,0.);
        float grain=n(q*vec2(1.2,3.7)+.41*sin(p.yx*2.+t));
        float chop=n(q*vec2(3.1,8.)+grain*.83);
        float fleck=n(q*vec2(7.,16.)+chop*.81);
        float wave=.5+.5*sin(r*7.-time*6.+1.8*grain);
        float rim=smoothstep(w-.91,w-.17,bank+.41*chop);
        float fall=smoothstep(-14.,-10.48,p.x);
        float boil=1.-smoothstep(.42,1.9,r-.72*grain);
        vec3 c=mix(vec3(.019,.092,.14),vec3(.095,.43,.45),.29+.44*grain+.26*rim);
        c+=vec3(.19,.34,.36)*wave*exp(-r*.36);
        c+=vec3(.42,.67,.78)*smoothstep(.63,.86,.56*chop+.44*fleck);
        float foam=.48*rim+boil*.8+.64*fall+.35*surge+.37*chop+.22*fleck;
        c=mix(c,vec3(.68,.92,.98),smoothstep(.56,1.23,foam));
        float broken=grain*.91+chop*.64+fleck*.41;
        float lip=smoothstep(-12.8,-9.4,p.x);
        float alpha=1.-smoothstep(-10.85,-5.1,p.x+1.3*(1.-broken));
        alpha*=1.-smoothstep(w-.98,w+.05,bank+lip*(.64+.56*(1.-broken)));
        c=mix(c,vec3(.32,.64,.73)+.33*broken,lip*.7);
        gl_FragColor=vec4(c,alpha);
      }`,
    }),
  );
  feeder.renderOrder = 2;
  feeder.material.forceSinglePass = true;
  // A dark flooded floor catches the fall; terrain depth clips the shoreline.
  const pool = mesh(
    new T.PlaneGeometry(1, 1, 24, 100),
    new T.ShaderMaterial({
      uniforms: { time, life },
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;void main(){
      float d=10.+uv.y*88.;
      p=vec2((uv.x-.5)*18.+1.5*sin(d*.14)+.74*sin(d*.63),d);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,0.,p.y,1.);
    }`,
      fragmentShader:
        waterNoise +
        `uniform float time,life; varying vec2 p;
    void main(){
      float r=length((p-vec2(-4.,30.))*vec2(1.,.72));
      vec2 flow=p*vec2(1.7,3.8);
      float churn=n(flow*.32+time*.17);
      float glint=.54*n(flow+vec2(time*.38,-time*.91)+churn*2.)+
                  .28*n(flow*2.8-vec2(time*.51,-time*1.61))+
                  .18*n(flow*7.4+time*2.);
      r+=churn*.69;
      float ripple=.5+.5*sin(r*6.-time*5.+glint*4.);
      float light=glint*.18+smoothstep(.63,.78,glint)*.34;
      float center=p.x-1.5*sin(p.y*.14)-.74*sin(p.y*.63);
      float sky=1.-smoothstep(1.,8.,abs(center+glint*2.-1.));
      vec3 c=mix(vec3(.009,.034,.046),vec3(.082,.241,.285),sky*(.27+glint*.49));
      c+=vec3(.31,.47,.58)*light*sky;
      c+=vec3(.7,.86,.95)*smoothstep(.72,.87,glint)*sky;
      c+=vec3(.17,.25,.29)*smoothstep(38.,93.,p.y);
      c+=vec3(.37,.67,.74)*(pow(ripple,5.)*.47+glint*.71)*exp(-r*.34);
      c+=vec3(.69,.89,.98)*smoothstep(.38,.69,glint+.16*ripple)*(1.-smoothstep(1.,5.3,r));
      gl_FragColor=vec4(c*life,1.);
    }`,
    }),
  );
  // Jointed rock follows the sampled face. Sink the blocks into the cliff so
  // their front planes break up the smooth contours of the collision mesh.
  const facet = new T.IcosahedronGeometry(1, 0);
  const v = facet.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    v.setXYZ(i, x * 1.1 + 0.24 * y, Math.sign(y) * Math.pow(Math.abs(y), 0.38) + 0.17 * z, z * 1.18);
  }
  facet.computeVertexNormals();
  const outcrop = new T.InstancedMesh(
    facet,
    new T.ShaderMaterial({
      uniforms: { life },
      vertexShader: `varying vec3 tint,rockPos;
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        vec3 norm=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
        tint=instanceColor*(.38+.7*max(0.,dot(norm,normalize(vec3(-.5,.76,.37)))));
        rockPos=p.xyz;
        gl_Position=projectionMatrix*modelViewMatrix*p;
      }`,
      fragmentShader:
        waterNoise +
        `uniform float life;varying vec3 tint,rockPos;
      void main(){
        vec2 p=vec2(rockPos.x*.6+rockPos.z,rockPos.y-.21*rockPos.z+.08*rockPos.x);
        float vein=fract(p.y*1.61+.14*n(p*3.3));
        vec3 c=tint*(.51+.4*n(p*3.)+.25*vein+.24*n(p*12.));
        c+=vec3(.14,.096,.05)*smoothstep(.91,.99,vein);
        c=mix(c,vec3(.083,.12,.185),.84*(1.-smoothstep(-11.,2.,rockPos.y)));
        c=mix(c,vec3(.34,.51,.76),.33*smoothstep(24.,97.,rockPos.z));
        if(life<h(floor(gl_FragCoord.xy)))discard;
        gl_FragColor=vec4(c,1.);
      }`,
    }),
    920,
  );
  outcrop.setColorAt(0, new T.Color());
  outcrop.frustumCulled = false;
  group.add(outcrop);
  function carve(height) {
    let index = 0,
      seed = 41302;
    const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const pose = new T.Object3D(),
      color = new T.Color();
    for (const side of [-1, 1])
      for (let i = 0; i < 210; i++) {
        const z = 11 + 79 * r(),
          center = 1.5 * Math.sin(z * 0.14) + 0.74 * Math.sin(z * 0.63);
        const x = center + side * (6.4 + 8.5 * r());
        const y = height(x, z);
        if (y < -12 || (side < 0 && Math.abs(z - 32) < 4 && x > origin.x - 1)) continue;
        const foot = height(x - 1.2 * side, z);
        const wall = y - foot > 1.1;
        if (!wall && r() > 0.28) continue;
        const size = wall ? 0.52 + 1.1 * r() : 0.13 + 0.43 * r();
        const b = 0.65 + r() * 0.48;
        for (let k = 0; k < (wall ? 2 : 1); k++) {
          const bx = x + side * (0.24 + 0.22 * k),
            bz = z + 0.29 * k;
          const by = Math.min(height(bx, bz) - 0.19 * size, y - size * (0.48 + 0.62 * k));
          pose.position.set(bx, by, bz);
          pose.rotation.set(0.21 * (r() - 0.5), 0.32 + 0.44 * r(), -0.18 * side);
          pose.scale.set(size * (0.63 + 0.48 * r()), size * (0.38 + 0.36 * r()), size * (0.93 + 0.54 * r()));
          pose.updateMatrix();
          color.setRGB(0.349, 0.262, 0.196).multiplyScalar(b * (1 - 0.11 * k));
          outcrop.setColorAt(index, color);
          outcrop.setMatrixAt(index++, pose.matrix);
        }
      }
    // Broken wet ledges flank the spring, embedded below the sampled surface.
    for (let i = 0; i < 52; i++) {
      const x = -21.9 + r() * 10.4;
      const w = 3.05 + 1.05 * T.MathUtils.smoothstep(-x, 11, 16);
      const d = Math.max(0, -x - 15) * 0.65;
      const z =
        32 +
        0.64 * Math.sin((x + 11) * 0.53) +
        (i % 2 ? 1 : -1) * (Math.sqrt(Math.max(0, w * w - d * d)) + 0.7 * r() - 0.24);
      const size = 0.27 + r() ** 2 * 1.13;
      pose.position.set(x, height(x, z) - 0.19 * size, z);
      pose.scale.set(size * 1.24, size * 0.74, size);
      pose.rotation.set(0.13, r() * 2, 0.22 * r());
      pose.updateMatrix();
      color.setRGB(0.21, 0.176, 0.146).multiplyScalar(0.64 + r() * 0.58);
      outcrop.setColorAt(index, color);
      outcrop.setMatrixAt(index++, pose.matrix);
    }
    outcrop.count = index;
    outcrop.instanceMatrix.needsUpdate = true;
    if (index) outcrop.instanceColor.needsUpdate = true;
  }
  // A short ballistic fan where the current strikes the pool.
  const dropGeo = new T.BufferGeometry();
  const seeds = new Float32Array(480 * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = (i * 0.61803399 + Math.sin(i * 1.72) * 0.5 + 1) % 1;
  dropGeo.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const floorY = { value: 0 };
  const spray = new T.Points(
    dropGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, life, surge, floorY, origin: { value: origin } },
      vertexShader: `uniform float time,life,floorY,surge; uniform vec3 origin;varying float alpha;
      void main(){
        float a=position.x*6.283185;
        float u=fract(time*(.65+.72*position.z)+position.y*18.);
        float r=(.21+(3.3+4.*surge)*u)*(.38+.7*position.z);
        vec3 p=vec3(origin.x+6.75+cos(a)*r+position.y*1.27,
          floorY+4.*u*(1.-u)*(.25+position.y*(2.25+9.*surge)),29.+sin(a)*(r+1.94));
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp((32.+position.y*30.)/max(.1,-q.z),1.,7.);
        alpha=.79*life*(1.-u*u);
      }`,
      fragmentShader: `varying float alpha;void main(){
      gl_FragColor=vec4(.71,.96,1.,alpha*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));
    }`,
    }),
  );
  spray.frustumCulled = false;
  spray.renderOrder = 9;
  group.add(spray);
  // A single pressure pulse tears out of the vent. Each droplet has a
  // launch delay and a ballistic path. The spring continues to bubble.
  const ventGeo = new T.BufferGeometry();
  const jets = new Float32Array(1950 * 3);
  let seed = 97;
  for (let i = 0; i < jets.length; i++) jets[i] = (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  for (let i = 0; i < jets.length / 3; i++)
    jets[i * 3 + 1] = i < 360 ? jets[i * 3 + 1] * 0.14 : 0.14 + 0.86 * jets[i * 3 + 1];
  ventGeo.setAttribute('position', new T.BufferAttribute(jets, 3));
  const vent = new T.Points(
    ventGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time, front, origin: { value: origin } },
      vertexShader: `uniform float time,front; uniform vec3 origin;
    varying float alpha;
    void main(){
      float a=position.x*6.28318;
      float k=position.z;
      bool burst=position.y>.14;
      float t=burst?front*.84-position.y*.72:fract(time*1.45+position.y*55.)*.71;
      float speed=burst?10.+12.*k:2.6+1.6*k;
      float radius=.65*position.y+t*(burst?1.7+3.5*(1.-k):1.55);
      vec3 p=vec3(-19.7+radius*cos(a)+t*(burst?5.5:1.3),
        origin.y+.19+t*(speed-6.3*t),32.65+radius*sin(a));
      vec4 q=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*q;
      float mist=burst && position.y>.71 ? 1.:0.;
      gl_PointSize=clamp((burst?410.:47.)*(.45+k)*(1.+mist*(2.+t))/max(1.,-q.z),1.,burst?88.:7.);
      alpha=(1.-.73*mist)*smoothstep(.0,.14,t)*(1.-smoothstep(.67,1.,6.3*t/speed));
    }`,
      fragmentShader: `varying float alpha;
    void main(){
      float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.63,.89,1.,alpha*(.39*exp(-r*r*19.)+.53*exp(-r*r*100.)));
    }`,
    }),
  );
  group.add(vent);
  vent.frustumCulled = false;
  vent.renderOrder = 10;
  let floor = 0;
  function anchor(level = 0) {
    function height(x, z) {
      const a = parent.rotation.y;
      return (
        world.ground(
          parent.position.x + Math.cos(a) * x - Math.sin(a) * z,
          parent.position.z - Math.sin(a) * x - Math.cos(a) * z,
        ) - parent.position.y
      );
    }
    origin.set(-10.8, level, 32);
    feeder.position.y = level;
    floor = origin.y;
    carve(height);
    pool.position.y = height(0, 32) + 2.25;
    floorY.value = pool.position.y;
    return floor;
  }
  function update(age, t, y) {
    time.value = t;
    if (age >= 0.46) origin.y = y;
    front.value = (age - 0.83) * 1.19;
    surge.value = T.MathUtils.smoothstep(age, 0.78, 1.66) * (1 - T.MathUtils.smoothstep(age, 1.78, 3.35));
    feeder.visible = age > 0.55;
    vent.visible = age > 0.82;
    ventGeo.setDrawRange(0, age > 5 ? 360 : jets.length / 3);
    for (const sheet of sheets) sheet.visible = age > 0.79;
    spray.visible = age > 1.54;
    outcrop.visible = age > 1;
    pool.visible = age > 1;
    life.value = T.MathUtils.smoothstep(age, 1, 1.86);
  }
  return { group, anchor, update, time, origin };
}
