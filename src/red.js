// Red. The bead holds its size. Only the air around it changes scale.
// All distances are in meadow metres. The outgoing impulse shares the ruin solver with Explosion.
import { surfaceAt, waterLevel } from './spell-world.js';
import * as T from 'three';
const V = () => new T.Vector3(),
  sat = (x) => Math.min(1, Math.max(0, x));
const WIND = 1.32,
  RADIUS = 0.2,
  SPEED = 75,
  RANGE = 68;
const vert = `
varying vec2 v;
void main(){v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const frag = `
varying vec2 v;
uniform float clock,fold,flare,wound,flight,pin,pressure;
float hash(float x){return fract(sin(x*45.67)*15627.64);}
float noise(float x){return mix(hash(floor(x)),hash(floor(x)+1.),smoothstep(0.,1.,fract(x)));}
float line(float x,float w){return 1.-smoothstep(w*.25,w+fwidth(x)*.7,abs(x));}
void main(){
 vec2 p=v*8.; float r=length(p),a=atan(p.y,p.x),t=floor(clock*18.)/18.;
 float jag=noise(15.*a+17.*t)*.6+noise(39.*a-41.*t)*.4;
 float d=r+.024*(jag-.5);
 float settled = (1.-flight)*(1.-smoothstep(.0,.45,fold));
 float halo=exp(-max(0.,r-1.)*mix(1.48,4.9,settled));
 vec3 crimson=vec3(1.,.004,.025), coral=vec3(1.,.089,.085);
 vec3 c=crimson*(.6+1.8*halo);
 float alpha=halo*mix(.84,.59,settled);
 // Torn, counter-rotating brush marks. Broad satin tails tighten into fine white wire.
 float ribbons=0.,shreds=0.;
 for(int i=0;i<5;i++){
   float k=float(i),s=mod(k,2.)*2.-1.;
   float an=a*s+1.2566*k+2.6*t+.26*r;
   float b=an+.42*r+.18*sin(an*3.-t*5.)+.13*(jag-.5);
   float span=.95+fold*(5.1-k*.43)+.22*sin(t*9.+k);
   float along=fract(b/6.28318+.5);
   float width=sin(3.14159*along);
   float dr=r-(.87+span*along);
   float w=(.05+.39*fold)*width*width;
   ribbons+=line(dr,w+.016)*width;
   shreds+=line(dr-.28*width,.026)*width*step(.27,jag);
 }
 float streak=wound*min(1.,ribbons+shreds*.52);
 c=mix(c,vec3(4.8,.12,.19)+vec3(2.,1.8,1.4)*smoothstep(.72,1.1,ribbons),streak);
 alpha=max(alpha,streak);
 float ray=line(p.y+.08*p.x,.026+.02*jag)*exp(-.45*r)+line(p.x-.08*p.y,.028)*exp(-.86*r);
 c+=vec3(3.,1.25,.82)*ray*(.18+flare);
 alpha=max(alpha,ray*(.36+flare));
 // Hold one continuous red disc. The spill lives outside the silhouette.
 float bead=1.-smoothstep(.97,1.035,d);
 float rim=exp(-5.4*max(0.,r-1.));
 vec3 body=vec3(1.34,.002,.009)*(1.+.034*r*r);
 c+=vec3(.75,.065,.055)*rim;
 // Darken the limb before the thin scarlet edge, preserving the broad flash in flight.
 float limb=smoothstep(.42,.99,r);
 vec3 ruby=vec3(.95-.37*limb+.06*p.y,.003,.009+.009*limb);
 ruby+=vec3(.85,.062,.045)*smoothstep(.935,.997,r);
 body=mix(body,ruby,settled);
 bead=mix(bead,1.-smoothstep(.984,1.014,r),settled);
 c=mix(c,body,bead);
 alpha=max(alpha,bead);
 c+=coral*halo*flare*1.45;
 c+=vec3(3.4,2.5,2.1)*flight*exp(-1.7*r*r);
 // A few short, broken prominences peel off the rim and fold back.
 // Use local polar angles so the sweep is continuous across the atan seam.
 if(pin>0. && r<3.1){
   vec3 baseColor=c;
   float baseAlpha=alpha;
   float flow=pin*2.6+.32*sin(5.*pin);
   float tick=floor(pin*24.);
   float thread=0., spit=0., spark=0.;
   for(int i=0;i<3;i++){
     float k=float(i),signK=i==1?-1.:1.;
     float phase=fract(pin*(.94+.17*k)+.37*k);
     float wave=sin(3.14159*phase);
     float center=k*2.094+signK*(flow+phase*.7)+.41*sin(k*6.+pin*3.);
     float arc=atan(sin(a-center),cos(a-center));
     float u=arc/(.28+.18*wave);
     float bell=max(0.,1.-u*u);
     float ripple=(noise(u*6.+tick*.29+k)-.5)*.047;
     float lift=(.045+.09*wave+.05*pressure)*bell;
     float ridge=1.006+lift+ripple*bell;
     float taper=wave*sqrt(bell);
     thread+=line(r-ridge,.024+.012*pressure)*taper;
     spit+=line(r-ridge-.065*bell,.014)*taper*step(.57,noise(arc*14.+tick*.13));
     // A pair of sparks gets almost clear, then snaps back into the bead.
     for(int j=0;j<2;j++){
       float l=float(j),f=fract(phase+.45*l),h=sin(3.14159*f);
       float theta=k*2.094+signK*(flow*.63+.3*f)+l*1.37;
       vec2 delta=p-(1.+(.22+.31*l)*h)*vec2(cos(theta),sin(theta));
       float len=length(delta);
       spark+=h*(exp(-len*25.)+.6*line(len,.025));
     }
   }
   // Brief radial fractures mark where the shell catches the pressure.
   // Lock the bearing for each fracture and redraw the kinks on twos.
   float beat=pin*2.5, id=floor(beat), life=fract(beat);
   float bearing=hash(id+17.)*6.28318;
   vec2 axis=vec2(cos(bearing),sin(bearing));
   float x=dot(p,axis)-.975,y=dot(p,vec2(-axis.y,axis.x));
   float reach=(.34+.78*hash(id+59.))*sin(3.14159*min(1.,life*1.84));
   float u=x/max(.01,reach);
   float bolt=0.;
   if(u>0. && u<1.){
      float crooked=.23*(noise(x*6.+tick*3.)-.5)+.12*(noise(x*14.+tick*4.)-.5);
      float gap=y-crooked*min(1.,x*7.);
      float taper=1.-u*u;
      bolt=taper*(line(gap,.042*taper)+.44*line(gap,.13*taper));
      bolt+=.67*line(gap-.32*(u-.29),.026)*smoothstep(.25,.33,u)*taper;
   }
   float catchLight=exp(-6.*length(p-axis))*(1.-smoothstep(.05,.52,life));
   c+=vec3(3.4,.24,.19)*catchLight+vec3(4.,.61,.47)*bolt;
   alpha=max(alpha,min(1.,bolt+catchLight));
   float rimHeat=pow(max(0.,cos(a*3.-flow*1.3)),5.)*exp(-abs(r-.985)*19.);
   c+=vec3(1.25,.084,.05)*rimHeat*(.35+pressure);
   c+=vec3(.16,.004,.009)*pressure*bead;
   float wire=.54*(thread+.26*spit)*smoothstep(.98,1.04,r);
   c+=vec3(3.9,.36,.28)*wire+vec3(4.,1.25,.71)*spark;
   alpha=max(alpha,min(1.,wire*1.5+spark*1.4));
   float holdMix=smoothstep(0.,.32,pin);
   c=mix(baseColor,c,holdMix);
   alpha=mix(baseAlpha,alpha,holdMix);
 }
 gl_FragColor=vec4(c,alpha*(1.-smoothstep(6.5,8.,r)));
}`;
export function createRed({ scene, camera, world, ruin, fx, heard, drill, other }) {
  const at = V(),
    source = V(),
    dir = V(),
    up = V(),
    side = V(),
    tmp = V(),
    prior = V(),
    aim = V(),
    launch = V();
  const uniforms = Object.fromEntries(
    ['clock', 'fold', 'flare', 'wound', 'flight', 'pin', 'pressure'].map((k) => [k, { value: 0 }]),
  );
  const heart = new T.Mesh(
    new T.PlaneGeometry(16 * RADIUS, 16 * RADIUS),
    new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false }),
  );
  heart.renderOrder = 32;
  heart.visible = false;
  scene.add(heart);
  // The pressure front is a shell in world space. Terrain occludes the rear half.
  const pulse = new T.Mesh(
    new T.SphereGeometry(1, 48, 32),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { age: { value: 0 } },
      vertexShader: `varying vec3 n; varying vec3 view; varying vec3 pt;
   void main(){pt=position;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);view=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n;varying vec3 view;varying vec3 pt;uniform float age;
   void main(){
    float a=atan(pt.z,pt.x), t=floor(age*24.);
    float flicker=.62+.23*sin(17.*a+t)+.15*sin(42.*a-t);
    float v=abs(dot(normalize(view),normalize(n)));
    float lip=pow(1.-v,5.)*(.7+flicker);
    float bands=abs(pt.y+.026*sin(8.*a+t)+.019*sin(a*21.-t));
    float brush=(1.-smoothstep(.01,.08,bands))*flicker;
    float power=pow(max(0.,1.-age/.42),2.);
    vec3 c=vec3(3.4,.018,.045)*(.1+lip+brush)+vec3(3.,1.9,1.4)*smoothstep(.68,1.25,lip+brush);
    gl_FragColor=vec4(c,power);
   }`,
    }),
  );
  pulse.visible = false;
  scene.add(pulse);
  // A drawn wake with a hot cutting edge, in the plane perpendicular to travel.
  // Three broad ribbons fold back past the caster. A second, thinner set travels the opposite way.
  // The mesh moves continuously; the broken edges are redrawn on twos.
  const folds = new T.BufferGeometry(),
    samples = 64,
    lanes = 7;
  const coords = new Float32Array(lanes * (samples + 1) * 6),
    param = [],
    tris = [];
  for (let lane = 0; lane < lanes; lane++) {
    for (let j = 0; j <= samples; j++) {
      const n = param.length / 3;
      param.push(j / samples, -1, lane, j / samples, 1, lane);
      if (j < samples) tris.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
  }
  folds.setIndex(tris);
  folds.setAttribute('position', new T.BufferAttribute(coords, 3).setUsage(T.DynamicDrawUsage));
  folds.setAttribute('aBrush', new T.Float32BufferAttribute(param, 3));
  const silk = new T.Mesh(
    folds,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { spin: { value: 0 }, strength: { value: 0 } },
      vertexShader: `
      attribute vec3 aBrush;
      varying vec3 stroke;
      void main(){stroke=aBrush;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      uniform float spin,strength;
      varying vec3 stroke;
      float hash(vec2 p){
        vec3 u=fract(p.xyx*vec3(.1031,.103,.0973));
        u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);
      }
      float paper(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float u=stroke.x,v=stroke.y,k=stroke.z;
        vec2 q=vec2(u*10.+floor(spin*16.)*.61,k*31.+v*2.);
        float curl=paper(q),fibres=paper(q*vec2(2.8,8.)),grit=paper(q*vec2(9.,12.));
        float rag=abs(v)+(.5-curl)*.65+(.5-fibres)*.34+(.5-grit)*.32;
        float shade=smoothstep(.52,.86,rag),tear=smoothstep(.21,.38,curl*.7+grit*.3);
        float edge=1.-smoothstep(.87,1.,rag);
        float hot=1.-smoothstep(0.,.34,abs(v+.19+.17*sin(20.*u+spin*6.+k))+.17*(fibres-.5));
        vec3 ruby=mix(vec3(2.15,.18,.22),vec3(.62,.001,.017),shade);
        vec3 color=mix(vec3(.031,0.,.009),ruby,tear);
        color+=vec3(2.8,1.4,1.03)*hot*(.24+.76*curl)*tear;
        color+=vec3(1.3,.15,.11)*smoothstep(.82,.97,fibres)*edge;
        float gap=smoothstep(.2,.47,paper(q*vec2(.69,1.3)));
        float opacity=.94*strength*edge*(1.-smoothstep(.68,1.,u))*(.67+.33*tear)*(k>2.5?gap:1.);
        gl_FragColor=vec4(color,opacity);
      }
    `,
    }),
  );
  silk.frustumCulled = false;
  silk.renderOrder = 28;
  scene.add(silk);
  function windSheets(p, t, dt) {
    const smooth = (x) => sat(x) * sat(x) * (3 - 2 * sat(x));
    const close = smooth((p - 0.45) / 0.55),
      wind = smooth(p / 0.14) * (1 - close);
    silk.visible = wind > 0.002;
    if (!silk.visible) return;
    const eye = camera.position.distanceTo(at),
      scale = Math.min(1, eye / 4.1);
    const spin = t * 4.7 + p * p * 1.85;
    silk.material.uniforms.spin.value = t;
    silk.material.uniforms.strength.value = wind;
    for (let k = 0; k < lanes; k++) {
      const major = k < 3;
      for (let j = 0; j <= samples; j++) {
        const u = j / samples;
        const a = major ? k * 2.094 + spin - 1.67 * u : k * 1.571 - spin * 0.74 + 2.55 * u;
        const wave = Math.sin(9 * u - 7 * t + k * 3);
        const angle = a + 0.16 * wave + 0.086 * Math.sin(13 * u + 6 * t + k);
        const co = Math.cos(angle),
          si = Math.sin(angle);
        const r = 0.145 + scale * (1 - close) * u * (major ? 4.45 : 5.7) * (0.88 + 0.12 * wave);
        const depth = scale * u * (1 - close) * (-1.22 + 1.27 * Math.sin(5 * u + spin + k * 2.7));
        const width = scale * (major ? 0.71 : 0.084) * Math.pow(Math.sin(Math.PI * u), 0.68) * (0.8 + 0.29 * wave) * wind;
        for (let e = 0; e < 2; e++) {
          const d = (e ? 1 : -1) * width;
          tmp
            .copy(at)
            .addScaledVector(side, r * co - d * si)
            .addScaledVector(up, r * si + d * co)
            .addScaledVector(dir, depth + d * 0.56 * Math.sin(a * 3))
            .toArray(coords, 6 * (k * (samples + 1) + j) + 3 * e);
        }
      }
    }
    // Dashes of white-hot air fall off each ragged edge. Use the mesh positions
    // so the sparks follow the same curve even at close camera distances.
    for (let i = dt * 160 * wind; i > 0; i--) {
      if (i < 1 && Math.random() > i) break;
      const lane = Math.floor(Math.random() * 3);
      const j = 4 + Math.floor(Math.random() * (samples - 8));
      const off = 6 * (lane * (samples + 1) + j) + 3 * (i % 2 < 1 ? 1 : 0);
      const life = 0.065 + Math.random() * 0.11;
      const v = tmp
        .fromArray(coords, off + 6)
        .sub(prior.fromArray(coords, off))
        .multiplyScalar(-49);
      fx.spawn({
        kind: i % 4 < 1 ? 3 : 1,
        x: prior.x,
        y: prior.y,
        z: prior.z,
        vx: v.x,
        vy: v.y,
        vz: v.z,
        life,
        size: [scale * (0.03 + Math.random() * 0.06), 0.006],
        colour: i % 4 < 1 ? [3, 1.14, 0.81] : [2.5, 0.013, 0.027],
        drag: 2.2,
      });
    }
    folds.attributes.position.needsUpdate = true;
  }

  const strips = 18,
    N = 38,
    g = new T.BufferGeometry(),
    xyz = new Float32Array(strips * (N + 1) * 6),
    colors = new Float32Array(xyz.length),
    index = [];
  for (let k = 0; k < strips; k++)
    for (let j = 0; j < N; j++) {
      let n = 2 * (k * (N + 1) + j);
      index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
  g.setIndex(index);
  g.setAttribute('position', new T.BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  const strokes = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  strokes.frustumCulled = false;
  strokes.visible = false;
  strokes.renderOrder = 29;
  scene.add(strokes);
  function trails(mode, t, p) {
    const impact = mode === 'burst',
      held = mode === 'wind' || mode === 'pin';
    strokes.visible = held ? p < 0.96 : !impact || t < 0.48;
    if (!strokes.visible) return;
    const length = launch.distanceTo(at);
    for (let k = 0; k < strips; k++)
      for (let j = 0; j <= N; j++) {
        const u = j / N,
          a = k * 2.39996,
          w = Math.sin(u * Math.PI),
          twist = k % 2 ? 1 : -1;
        let angle = a,
          r,
          z,
          width,
          bright;
        if (held) {
          angle += twist * (t * 3.9 + u * 2.4);
          r = (0.26 + u * (1.35 + 0.43 * Math.sin(k * 47))) * (1 - 0.78 * p);
          z = -u * (0.45 + Math.cos(a + t * 3) * 0.44);
          width = w * (0.008 + 0.048 * (k % 4 === 0)) * (1 - p);
          bright = w * Math.sin(p * 3.14) * 0.68;
        } else if (k < 10) {
          const fade = impact ? sat(1 - t / 0.16) : 1;
          z = -u * Math.min(21, length);
          angle += twist * (0.56 * z + t * 9);
          r = 0.14 + u * (0.48 + 0.48 * Math.sin(a * 6)) + 0.23 * Math.sin(3.14 * u);
          width = 0.082 * w * (1 - u * 0.8) * fade;
          bright = fade * (1 - u) * 1.6;
        } else {
          const f = impact ? sat(t / 0.48) : 0;
          angle += u * 1.34 + 0.38 * f;
          r = impact ? 0.32 + (1 - (1 - f) ** 3) * (5.6 + 1.9 * Math.sin(a)) + 0.39 * Math.sin(u * 3.14) : 0.24 + t * 7;
          z = impact ? -0.5 + f * 2 * Math.cos(a) : -length * 0.93;
          width = w * (impact ? 0.045 + 0.13 * (1 - f) : 0.042);
          bright = (1 - f) ** 2 * w * 1.55 * (impact ? 1 : sat(1 - t * 3.6));
        }
        const co = Math.cos(angle),
          si = Math.sin(angle);
        for (let e = 0; e < 2; e++) {
          const h = e ? width : -width,
            x = r * co + h * (k < 10 ? -si : co),
            y = r * si + h * (k < 10 ? co : si);
          let n = ((k * (N + 1) + j) * 2 + e) * 3;
          tmp.copy(at).addScaledVector(dir, z).addScaledVector(side, x).addScaledVector(up, y).toArray(xyz, n);
          colors[n] = bright * 3.5;
          colors[n + 1] = bright * (e ? 0.018 : 0.45);
          colors[n + 2] = bright * (e ? 0.04 : 0.31);
        }
      }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
  }
  let phase = 'idle',
    age = 0,
    clock = 0,
    travel = 0,
    queued = false,
    limit = 0,
    dist = 0;
  const api = {
    get phase() {
      return phase;
    },
    get centre() {
      return at;
    },
    radius: RADIUS,
    charge: 0,
    shake: 0,
    ink: 0,
    dark: 0,
    fov: 0,
    white: 0,
    shockR: 0,
    shockP: 0,
    light: 0,
    cancel() {
      if (phase === 'wind' || phase === 'pin') api.clear();
    },
    clear() {
      phase = 'idle';
      age = 0;
      silk.visible = pulse.visible = heart.visible = strokes.visible = false;
      api.charge = api.shake = api.ink = api.dark = api.fov = api.white = api.shockP = api.light = 0;
      heard('redCancel', {});
    },
    warm(point) {
      silk.visible = true;
      pulse.position.copy(point);
      pulse.visible = true;
      heart.position.copy(point);
      heart.visible = true;
      strokes.visible = true;
    },
    update(dt, down, tip, look, hit) {
      uniforms.pin.value = uniforms.pressure.value = 0;
      let fired = false;
      clock += dt;
      age += dt;
      api.ink = api.shockP = api.white = 0;
      if (phase === 'idle') {
        if (!down) {
          silk.visible = pulse.visible = heart.visible = strokes.visible = false;
          return false;
        }
        phase = 'wind';
        age = 0;
        queued = false;
        heard('redWind', { duration: WIND });
      }
      if (phase === 'wind' || phase === 'pin') {
        if (!down) queued = true;
        const p = (api.charge = sat(age / WIND));
        dir.copy(look);
        side.crossVectors(dir, camera.up).normalize();
        up.crossVectors(side, dir).normalize();
        source
          .copy(tip)
          .addScaledVector(dir, 0.34 + 0.68 * p)
          .addScaledVector(up, 0.36);
        at.copy(source);
        if (p === 1 && phase === 'wind') {
          phase = 'pin';
          if (!queued) heard('redPin', {});
        }
        api.dark = 0.94 * Math.sin(Math.PI * Math.min(0.91, p * 0.97)) ** 0.62;
        api.fov = -4.8 * p + 3.6 * Math.sin(p * 3.14);
        api.shake = 0.14 * Math.sin(p * 3.14);
        api.light = 1.45 + 1.15 * p + 3.3 * Math.sin(p * Math.PI) ** 2;
        if (phase === 'pin' && !queued) {
          const held = age - WIND;
          // Match the 1.25 Hz beating of the two low partials. No camera shake while aiming.
          const pressure = sat(held / 0.32) * (0.5 + 0.5 * Math.cos(held * 2 * Math.PI * 1.25)) ** 3;
          uniforms.pin.value = held;
          uniforms.pressure.value = pressure;
          api.light += 0.73 * pressure;
          api.dark += 0.04 * pressure;
        }
        if (p === 1 && queued) {
          phase = 'fly';
          age = travel = 0;
          fired = true;
          api.charge = 0;
          launch.copy(at);
          aim.copy(hit.point);
          if (drill) {
            const chest = tmp.copy(other.body.position);
            chest.y += drill.down ? 0.35 : 1.1;
            const along = chest.sub(camera.position).dot(look);
            if (along > 0 && along < hit.dist && chest.addScaledVector(look, -along).length() < 0.84)
              aim.copy(camera.position).addScaledVector(look, along);
          }
          if (tmp.copy(aim).sub(at).dot(look) < 0.1) aim.copy(at).addScaledVector(look, 0.15);
          dir.subVectors(aim, at).normalize();
          side.crossVectors(dir, camera.up).normalize();
          up.crossVectors(side, dir).normalize();
          limit = Math.min(RANGE, aim.distanceTo(at));
          heard('redFire', {});
        }
      }
      if (phase === 'fly') {
        prior.copy(at);
        // Give the silhouette two frames before sending the bead downrange.
        const step = Math.min(limit - travel, SPEED * Math.min(dt, Math.max(0, age - 0.052)));
        let block = step > 0 ? (ruin?.ray(prior, dir, step) ?? null) : null;
        if (api.sparring && step > 0) block = api.sparring.aim(prior, dir, block ?? step) ?? block;
        if (drill && step > 0) {
          tmp.copy(other.body.position);
          tmp.y += drill.down ? 0.35 : 1.1;
          const u = T.MathUtils.clamp(tmp.sub(prior).dot(dir), 0, step);
          if (tmp.addScaledVector(dir, -u).length() < 0.83) block = Math.min(block ?? step, u);
        }
        const moved = block !== null ? Math.min(step, block) : step;
        // Test the actual unobstructed part of this flight step before the
        // ordinary blast. An intercepted bolt cannot also hit a building.
        if (api.intercept?.(prior, dir, moved, block !== null || travel + moved >= limit - .001)) {
          api.clear();
          return fired;
        }
        travel += moved;
        at.copy(launch).addScaledVector(dir, travel);
        api.dark = 0.24 * sat(1 - age * 5);
        api.shake = 0.74 * sat(1 - age * 5);
        api.fov = 5 * sat(1 - age * 5);
        api.light = 6;
        if (age < 0.042) api.ink = -1;
        if (block !== null || travel >= limit - 0.001 || at.y <= surfaceAt(world, at.x, at.z) + 0.05) {
          phase = 'burst';
          age = 0;
          dist = camera.position.distanceTo(at);
          burst();
        }
      }
      if (phase === 'burst') {
        const k = sat(1 - age / 0.68),
          power = 1 / (1 + dist * 0.019);
        api.shake = power * 1.6 * k * k;
        api.light = 9 * k ** 4;
        api.dark = 0.29 * k;
        api.fov = 6 * k * k;
        api.shockR = 1 + age * 35;
        api.shockP = 1.25 * k * k;
        api.white = 0.42 * sat(1 - age / 0.16);
        if (age < 0.041) api.ink = 1;
        if (age > 0.72) {
          phase = 'idle';
          api.light = 0;
        }
      }
      pulse.visible = phase === 'burst' && age < 0.42;
      if (pulse.visible) {
        pulse.position.copy(at);
        pulse.material.uniforms.age.value = age;
        const radius = 0.55 + 9.4 * (1 - (1 - age / 0.42) ** 2);
        pulse.scale.set(radius, radius * 0.78, radius);
      }
      heart.visible = phase !== 'idle' && (phase !== 'burst' || age < 0.095);
      heart.position.copy(at);
      heart.quaternion.copy(camera.quaternion);
      // Let the last wisps settle after the spell is ready, without delaying a queued shot.
      const charging = phase === 'wind' || phase === 'pin';
      const p = charging ? sat(age / (WIND + 0.28)) : api.charge;
      uniforms.clock.value = clock;
      uniforms.fold.value = (1 - p) ** 0.65;
      uniforms.flare.value = charging
        ? 0.4 * Math.sin(Math.PI * p) + 0.5 * Math.exp(-(((p - 0.76) * 9) ** 2)) * (1 - T.MathUtils.smoothstep(p, 0.84, 1))
        : 1;
      uniforms.wound.value = charging ? 0.36 * (1 - T.MathUtils.smoothstep(p, 0.54, 0.94)) : 0;
      uniforms.flight.value = phase === 'fly' ? 1 : 0;
      if (charging) windSheets(p, p * 1.12, dt);
      else silk.visible = false;
      if (phase !== 'idle') trails(phase, age, p);
      else strokes.visible = false;
      return fired;
    },
  };
  function burst() {
    const ground = world.ground(at.x, at.z),
      water = ground < waterLevel(world, at.x, at.z),
      near = at.y - ground < 5;
    const center = at.clone().addScaledVector(dir, -0.7);
    if (drill) {
      tmp.copy(other.body.position);
      tmp.y += 1;
      const d = tmp.distanceTo(at);
      if (d < 10) {
        if (d < 1.6) tmp.copy(dir);
        else tmp.sub(at).normalize();
        drill.repel(tmp, 1 - d / 10);
      }
    }
    api.sparring?.impact(center);
    const broken = ruin?.blast(center, 12, 4.8) ?? 0;
    if (near && !water && world.digs) {
      world.dig(at.x, at.z, 4.7, 1.75);
      ruin?.heave(at.x, at.z, 4.9, { sods: 16, clods: 42, power: 1.45, up: 1.1 });
    }
    heard('redImpact', { x: at.x, z: at.z, broken, near, dist });
    const rnd = Math.random;
    // Fast red splinters fire out ahead of the slower ochre dust.
    for (let i = 0; i < 55; i++) {
      const a = rnd() * 6.283,
        speed = 12 + 38 * rnd();
      tmp.set(Math.cos(a), rnd() * 0.84, Math.sin(a)).multiplyScalar(speed);
      fx.spawn({
        kind: 1,
        x: at.x,
        y: at.y + 0.32,
        z: at.z,
        vx: tmp.x,
        vy: tmp.y,
        vz: tmp.z,
        life: 0.23 + rnd() * 0.19,
        size: [0.14, 0.022],
        colour: [3, 0.055, 0.12],
        grav: 6,
        drag: 2,
      });
    }
    for (let i = 0; i < 220; i++) {
      const a = rnd() * 6.283,
        dust = i < 72 && (near || broken),
        speed = 9 + rnd() * (dust ? 22 : 48),
        y = dust ? 0.05 + 0.22 * rnd() : rnd() * 1.8 - 0.75;
      tmp
        .set(Math.sin(a), y, Math.cos(a))
        .normalize()
        .addScaledVector(dir, dust ? 0.22 : 0.32)
        .multiplyScalar(speed);
      fx.spawn({
        kind: dust ? 2 : i % 3 ? 5 : 1,
        x: at.x + tmp.x * 0.033,
        y: at.y + 0.4 + tmp.y * 0.026,
        z: at.z + tmp.z * 0.033,
        vx: tmp.x,
        vy: tmp.y,
        vz: tmp.z,
        life: dust ? 0.7 + rnd() * 1.15 : 0.15 + rnd() * 0.46,
        size: dust ? [0.5, 2 + rnd() * 3] : [0.035 + rnd() * 0.065, 0.015],
        colour: dust ? (water ? [0.72, 0.86, 0.9] : [0.53, 0.4, 0.31]) : i % 3 ? [2, 0.14, 0.11] : [2, 0.76, 0.5],
        alpha: dust ? 0.34 : 1,
        drag: dust ? 3.5 : 1.8,
        grav: dust ? 1 : 7,
      });
    }
  }
  return api;
}
