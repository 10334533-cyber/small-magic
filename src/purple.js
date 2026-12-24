import { waterLevel, mapDistance } from './spell-world.js';
import { cloud } from './purple-cloud.js';
import { createPurplePath } from './purple-path.js';
// Purple. Opposed currents flatten, exchange light, collapse to a pinpoint,
// then open into one unstable sphere. The flight sweeps the meadow in metres.
import * as T from 'three';
const V = () => new T.Vector3(),
  sat = (x) => T.MathUtils.clamp(x, 0, 1);
const S = (a, b, x) => T.MathUtils.smoothstep(x, a, b),
  mix = T.MathUtils.lerp;
const TAU = Math.PI * 2,
  WIND = 4.25,
  CONTACT = 1.6,
  FUSE = 3.16,
  SNAP = 0.29,
  REACH = 216,
  SPEED = 60;
const cutRadius = d => 5 + 18 * S(0, 32, d) + 5 * S(32, 100, d);
const pathWidth = d => 0.47 * cutRadius(d);
const pathDepth = 1.47, pathLip = 0.135;
const blastSize = (d) => 0.64 + 7.1 * S(0, 15, d) + 10.7 * S(10, 76, d) + 9 * S(76, 198, d);
const bell = (x, w) => Math.exp(-(x * x) / (w * w));
const noise = `
float hash(vec2 p){vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
mat2 turn(float t){return mat2(cos(t),sin(t),-sin(t),cos(t));}
float mist(vec2 p){
 mat2 M=mat2(1.62,1.24,-1.24,1.62);
 return .55*n(p)+.26*n(M*p)+.13*n(M*M*p)+.06*n(M*M*M*p);
}
float thin(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
`;
const vert = `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// Separate layers for the limb, shearing interior and the flare. Keep the
// surface anchored in polar coordinates while the plasma circulates through it.
const frag = `
varying vec2 v;
uniform float t,kind,alpha,press,star,heat;
${noise}
void main(){
 vec2 p=v*3.6;
 float r=length(p); if(r>3.58)discard;
 float a=atan(p.y,p.x);
 float h=sign(kind);
 vec2 q=turn(t*(.92+h*.24)-r*3.6)*p;
 float f=mist(q*3.+vec2(t*.61,-t*.23));
 float j=mist(turn(-t*1.7+r*2.2)*p*6.+f*3.-t*.6);
 float z=(f-.5)*.32+(j-.5)*.22;
 float d=r+z*clamp(r*.94,0.,1.);
 float ring=thin(d-1.,.06)+.55*thin(d-1.15,.032);
 float haze=exp(-max(0.,r-.72)*2.75)*(1.-smoothstep(2.2,3.5,r));
 vec3 col;
 float op;
 if(kind!=0.){
  vec3 dye=kind<0.?vec3(1.7,.003,.012):vec3(.008,.16,2.45);
  vec3 pale=kind<0.?vec3(3.,.15,.24):vec3(.06,1.6,3.);
  float body=1.-smoothstep(.91,1.02,r+.13*z);
  float lace=thin(abs(d-.96)-.09,.1);
  float grain=pow(clamp(1.5*j-.3,0.,1.),2.);
  col=dye*(.42+f+grain+.65*ring)+pale*(.37*lace+.13*grain);
  if(kind>0.)col+=vec3(.6,1.8,3.)*exp(-d*d*4.)+pale*thin(f-.59,.05)*body;
  else col=mix(col,vec3(1.18,.001,.007),.93*(1.-smoothstep(.74,.97,r)));
  float edge=thin(r-.92,.038);
  col+=pale*edge*.85+vec3(1.2,.23,1.8)*press*exp(-5.*length(p-vec2(-h*.84,0.)));
  op=max(body,max(.68*haze,.83*lace+.25*ring));
 }else{
  float radius=.5+.13*heat;
  float shell=1.-smoothstep(1.,1.24,d);
  float vein=thin(j+.09*z-.54,.055);
  float stream=thin(f+.19*r-.7,.04);
  float cloud=clamp(2.7*j+1.2*f-1.13,0.,1.);
  float nucleus=1.-smoothstep(radius-.26,radius+.04,r+z*.86);
  float wave=thin(r+.32*z-.97,.025);
  float glass=thin(r-1.06,.016);
  vec3 indigo=vec3(.021,.001,.24),orchid=vec3(.52,.014,1.84);
  col=mix(indigo,orchid,clamp(cloud*(1.22-.75*r)+.23*stream,0.,1.));
  col+=vec3(.29,.019,1.13)*(ring*.69+wave+glass*.8)+vec3(.76,.13,1.4)*vein*cloud*shell;
  col+=vec3(.81,.061,1.87)*exp(-max(0.,d-.33)*5.)*(.65+cloud);
  col+=vec3(4.5,2.6,4.)*nucleus*(.68+j*.75);
  col+=vec3(1.7,.65,2.)*(.8*wave+.26*ring+glass)*smoothstep(.32,.67,j);
  op=max(max(shell,.91*ring+.82*glass),haze*.92);
  float fibre=thin(d-1.39+.04*sin(a*5.+t*8.),.026)*smoothstep(.38,.62,f);
  op=max(op,fibre*.75);col+=vec3(1.3,.32,2.4)*fibre;
  col+=vec3(.09,.008,.46)*haze;
  float wisps=pow(clamp(1.64*f+.77*j-.73,0.,1.),3.)*smoothstep(.8,1.15,r)*(1.-smoothstep(1.,2.16,r));
  col+=vec3(.62,.016,1.18)*wisps;
  op=max(op,wisps*.86);
 }
 float ray=(thin(p.y+.038*p.x,.02+.03*star)*exp(-.47*r)+thin(p.x-.038*p.y,.023)*exp(-r));
 vec2 k=turn(.72+t*.19)*p;
 ray+=.48*(thin(k.x,.031)+thin(k.y,.031))*exp(-1.2*r);
 float shine=star*(ray+exp(-2.*r));
 if(kind==0.){
  float spiral=sin(a*4.+d*11.-8.*t+3.*j);
  float fire=thin(spiral-.68,.22)*smoothstep(.44,.6,j)*(1.-smoothstep(.76,1.1,d));
  col+=vec3(.83,.29,1.3)*fire;
  col*=1.-.56*thin(d-.92,.14);
  // Opposing strands of the two original colours caught under the surface.
  float spiral2=sin(a*2.+r*8.3+t*4.75+1.6*z);
  float stream2=thin(d-.79-.12*spiral2,.059);
  vec3 split=mix(vec3(.035,.4,2.1),vec3(2.3,.024,.21),smoothstep(-.5,.5,cos(a+t*2.375)));
  col+=split*stream2*(.52+.41*j)*(1.-.62*heat);
 }
 col+=vec3(3.6,2.,3.)*shine;
 gl_FragColor=vec4(col,alpha*clamp(max(op,shine),0.,1.)*(1.-smoothstep(3.,3.56,r)));
}`;
const fieldVert = `attribute vec3 tint;attribute vec3 edge;varying vec3 col;varying vec3 e;
void main(){col=tint;e=edge;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const fieldFrag = `varying vec3 col;varying vec3 e;uniform float t;
${noise}
void main(){
 float u=e.x, y=e.y, ty=e.z;
 float g=n(vec2(u*18.-floor(24.*t)*.31,y*2.+floor(ty)));
 float a=abs(y);
 float body=pow(max(0.,1.-a),2.);
 if(ty<1.){
   float cut=abs(y+.4*(g-.5)+.13*sin(u*27.+t*9.));
   float strands=n(vec2(u*7.-t*12.,y*14.+3.*g));
   float lip=thin(cut-.22,.083);
   body=(1.-smoothstep(.1,.87,cut))*(.12+.95*strands*strands+.32*lip);
   body+=.23*thin(cut-.69,.05)*g;
 }else if(ty<2.)body=thin(y,.26)*1.55+.52*body;
 else body=thin(y,.55)+.36*body;
 gl_FragColor=vec4(col*body,1.);
}`;

// A single dynamic mesh for the entire discharge. Widths are in world units.
function currents(scene, camera, N) {
  const K = 248,
    geom = new T.BufferGeometry(),
    idx = [];
  const attribute = (name) => {
    const a = new T.BufferAttribute(new Float32Array(K * (N + 1) * 6), 3);
    geom.setAttribute(name, a.setUsage(T.DynamicDrawUsage));
    return a;
  };
  const pos = attribute('position'),
    colour = attribute('tint'),
    edge = attribute('edge');
  for (let k = 0; k < K; k++)
    for (let j = 0; j < N; j++) {
      let i = 2 * (k * (N + 1) + j);
      idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
    }
  geom.setIndex(idx);
  const material = new T.ShaderMaterial({
    vertexShader: fieldVert,
    fragmentShader: fieldFrag,
    uniforms: { t: { value: 0 } },
    side: T.DoubleSide,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geom, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 34;
  mesh.visible = false;
  scene.add(mesh);
  const pts = Array.from({ length: N + 1 }, V),
    normals = Array.from({ length: N + 1 }, V),
    fades = pts.map((_, j) => Math.sin(Math.PI * (j / N)) ** 0.57),
    eye = V();
  let count = 0, lastPath = null;
  function line(path, rgb, w, type = 0, strength = 1) {
    if (count >= pos.count || strength < 0.002 || w <= 0) return;
    // Paired core and halo strips share the same path and view for this frame.
    if (lastPath !== path) {
      lastPath = path;
      for (let j = 0; j <= N; j++) path(pts[j], j / N, j);
      for (let j = 0; j <= N; j++)
        normals[j].subVectors(pts[Math.min(j + 1, N)], pts[Math.max(j - 1, 0)])
          .cross(eye.subVectors(camera.position, pts[j])).normalize();
    }
    for (let j = 0; j <= N; j++) {
      const p = pts[j], u = j / N, fade = fades[j], normal = normals[j];
      const width = w * (0.1 + 0.9 * fade);
      const dx = normal.x * width, dy = normal.y * width, dz = normal.z * width;
      let c = fade * strength;
      for (let s = -1; s <= 1; s += 2) {
        pos.setXYZ(count, p.x + s * dx, p.y + s * dy, p.z + s * dz);
        colour.setXYZ(count, rgb[0] * c, rgb[1] * c, rgb[2] * c);
        edge.setXYZ(count++, u, s, type);
      }
    }
  }
  return {
    line,
    begin() {
      count = 0;
      lastPath = null;
      mesh.visible = false;
    },
    end(time) {
      material.uniforms.t.value = time;
      geom.setDrawRange(0, (count / (2 * (N + 1))) * 6 * N);
      mesh.visible = count > 0;
      if (count)
        for (const a of [pos, colour, edge]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, count * 3);
          a.needsUpdate = true;
        }
    },
  };
}
const violet = [0.38, 0.036, 1.76],
  pink = [1.07, 0.13, 1.28],
  ice = [0.18, 0.44, 2],
  hot = [2.4, 1.3, 3.4];
export function createPurple({ scene, camera, viewer = camera, world, air, fx, ruin, drill, heard }) {
  const path = createPurplePath(world.lineGrid, REACH, pathWidth, pathDepth, pathLip);
  const plume = cloud(scene, viewer, fx.level);
  const heat = air?.uniforms.uPurpleHeat.value,
    scar = air?.uniforms.uPurpleCut.value;
  let burning = false;
  const at = V(),
    side = V(),
    up = V(),
    dir = V(),
    start = V(),
    tmp = V(),
    aim = V(),
    last = V();
  const segments = fx.level ? 28 : 36;
  const field = currents(scene, viewer, segments),
    line = field.line;
  // Loose stone rises out of the soil, drawn past the caster before the wave hits.
  const rubble = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 0),
    new T.MeshBasicMaterial({ vertexColors: false }),
    108,
  );
  const transform = new T.Object3D(),
    stone = new T.Color(),
    origin = V();
  rubble.frustumCulled = false;
  rubble.visible = false;
  scene.add(rubble);
  function lift(center, r, strength, collapse, throwTime = 0) {
    if (strength < 0.001) return;
    rubble.visible = true;
    for (let i = 0; i < rubble.count; i++) {
      const seed = (i * 0.6180339) % 1,
        h = (i * 0.439) % 1,
        wave = (i * 0.73) % 1;
      const x = sat((strength - wave * 0.4) / 0.6);
      const theta = seed * TAU + x * (1 + h) + t * 0.44;
      const distance = (2.9 + wave * 4.8) * r;
      polar(origin, center, theta, distance, r * (1.7 + Math.sin(i * 39) * 2));
      const y = world.ground(origin.x, origin.z);
      const height = center.y - y;
      const scale = (0.02 + 0.14 * Math.pow(h, 3)) * r * x;
      const a = 1 - collapse * 0.72;
      transform.position.copy(origin).lerp(center, 1 - a);
      transform.position.y = y + height * x * (0.14 + seed * 0.98) + r * x * 0.47 * Math.sin(t * 3 + i);
      if (throwTime) {
        transform.position
          .addScaledVector(dir, throwTime * (12 + 17 * h))
          .addScaledVector(side, throwTime * 12 * Math.cos(theta));
        transform.position.y += throwTime * (6 + 9 * wave - 15 * throwTime);
      }
      transform.rotation.set(i * 4 + t * 3, i * 7 + t * 5, i + t);
      transform.scale.set(scale * 0.8, scale * (0.34 + seed), scale * 1.4);
      // Another wizard can stand inside the orbit. Shrink stones approaching
      // their eye before they intersect the near plane and fill the screen.
      if (viewer !== camera) transform.scale.multiplyScalar(S(.24, 1.25, transform.position.distanceTo(viewer.position)));
      transform.updateMatrix();
      rubble.setMatrixAt(i, transform.matrix);
      const rim = (0.5 + 0.5 * Math.cos(i * 7 + t * 4)) ** 9;
      stone.setRGB(0.035 + 0.1 * h + 0.48 * rim, 0.017 + 0.04 * h + 0.16 * rim, 0.05 + 0.072 * h + 0.95 * rim);
      rubble.setColorAt(i, stone);
    }
    rubble.instanceMatrix.needsUpdate = rubble.instanceColor.needsUpdate = true;
  }
  const geo = new T.PlaneGeometry();
  const stars = [-1, 1, 0].map((kind) => {
    let uniforms = {};
    for (const [k, value] of Object.entries({ t: 0, kind, alpha: 1, press: 0, star: 0, heat: 0 }))
      uniforms[k] = { value };
    const m = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms,
        transparent: true,
        depthWrite: false,
      }),
    );
    m.visible = false;
    m.renderOrder = 33;
    scene.add(m);
    return m;
  });
  let t = 0,
    age = 0,
    queued = false,
    travel = 0,
    pushed = false,
    size = 0,
    nextZap = 0,
    lastBeat = -1;
  function star(i, p, r, alpha, press = 0, flare = 0, heat = 0) {
    const m = stars[i];
    if (r < 0.001 || alpha <= 0) return;
    m.visible = true;
    m.position.copy(p);
    m.quaternion.copy(viewer.quaternion);
    m.scale.setScalar(7.2 * r);
    const u = m.material.uniforms;
    u.t.value = t;
    u.alpha.value = alpha;
    u.press.value = press;
    u.star.value = flare;
    u.heat.value = heat;
  }
  function blank() {
    field.begin();
    plume.hide();
    rubble.visible = false;
    for (const m of stars) m.visible = false;
    api.radius = api.lens = api.impulse = api.wave = api.pinch = api.pull = api.groundLight = 0;
    api.light = api.ink = api.white = api.dark = api.shockR = api.shockP = api.charge = api.fov = api.shake = 0;
  }
  let clash = null;
  function clear(natural = false) {
    clash = null;
    if (!natural) {
      heard('purpleStop', {});
      if (heat) heat.x = 0;
    }
    world.purpleWeather?.(dir, 0, 0, 0, 0);
    burning = false;
    crater = null;
    path.stop();
    api.phase = 'idle';
    t = age = travel = nextZap = 0;
    lastBeat = -1;
    queued = pushed = false;
    blank();
  }
  const api = {
    centre: at,
    pathStats: path.counts,
    dispose: path.dispose,
    phase: 'idle',
    clear,
    update,
    cancel() {
      if (['wind', 'pin', 'snap'].includes(api.phase)) clear();
    },
    warm(p) {
      star(2, p, 0.01, 1);
      plume.draw(p, 1, 0.001);
      line((q, u) => q.copy(p).addScalar(u * 0.01), violet, 0.001);
      field.end(0);
    },
    poles: stars.slice(0, 2),
    get heading() { return dir; },
    // Red meeting Blue makes an actual travelling Purple, including its
    // usual terrain samples and hit callbacks. Never steal an occupied staff.
    fuse(origin, heading) {
      if (api.phase !== 'idle' || !(heading.lengthSq() > 1e-6)) return false;
      start.copy(origin);
      at.copy(origin);
      dir.copy(heading).normalize();
      axes();
      size = .42;
      t = WIND + SNAP;
      launch();
      api.radius = blastSize(0);
      return true;
    },
    // Only one instance survives a collision. Use the same coordinates,
    // axis and strength on both screens, regardless of camera distance.
    collide(point, axis, scale, impact) {
      path.stop();
      if (api.phase !== 'flight') {
        heard('purpleSnap', {});
        heard('purpleFire', {});
      }
      dir.copy(axis);
      axes();
      at.copy(point);
      start.copy(point);
      last.copy(point);
      age = travel = fronts = 0;
      t = WIND + SNAP;
      clash = { scale, impact };
      crater = planCrater(at, scale);
      api.phase = 'clash';
      blank();
      pinch();
      field.end(t);
    },
  };
  blank();
  function axes() {
    side.set(0, 1, 0);
    if (Math.abs(dir.y) > .99) side.set(0, 0, 1);
    side.crossVectors(dir, side).normalize();
    up.crossVectors(side, dir).normalize();
  }
  function launch() {
    last.copy(start);
    age = travel = 0;
    path.start(start, dir);
    if (dir.y >= -0.14) crater = planCrater(endpoint.copy(start).addScaledVector(dir, REACH), 1);
    api.phase = 'flight';
    heard('purpleFire', {});
  }
  function polar(p, c, a, r, d = 0) {
    return p
      .copy(c)
      .addScaledVector(side, r * Math.cos(a))
      .addScaledVector(up, r * Math.sin(a))
      .addScaledVector(dir, d);
  }
  function ring(c, r, w, phase, strength, d = 0) {
    line((p, u) => polar(p, c, phase + u * TAU, r * (1 + 0.016 * Math.sin(19 * u + t * 8)), d), violet, w, 2, strength);
  }
  // Synchronous forks. Finer octaves break up the silhouette without losing the leader.
  const elbow = V(),
    end = V();
  function bolt(c, a, r, len, k, power, back = 0) {
    const seed = Math.floor(22 * t) * 1.77 + k * 73;
    function path(p, u, j) {
      let m = r * Math.sin(Math.PI * u);
      polar(p, c, a, r + len * u, back * u)
        .addScaledVector(
          side,
          m * (0.27 * Math.sin(14 * u + seed) + 0.115 * Math.sin(j * 9.4 + seed * 7) + 0.066 * Math.cos(j * 67 + seed)),
        )
        .addScaledVector(
          up,
          m * (0.31 * Math.sin(12 * u - seed) + 0.13 * Math.cos(j * 5.3 + seed) + 0.065 * Math.sin(j * 55 - seed)),
        );
    }
    line(path, violet, r * 0.165, 1, power * 0.88);
    line(path, hot, r * 0.049, 1, power);
    path(elbow, 0.5, 18);
    polar(end, elbow, a + 0.79, 0.52 * len, 0.21 * back);
    line(
      (p, u, j) =>
        p.lerpVectors(elbow, end, u).addScaledVector(up, 0.085 * r * Math.sin(seed + j * 17) * Math.sin(u * Math.PI)),
      pink,
      r * 0.036,
      1,
      power,
    );
  }
  function storm(r, power, n, back = 0) {
    for (let k = 0; k < n; k++) {
      let beat = t * 6.2 + k * 3.71;
      let a = k * 2.4 + Math.floor(beat) * 1.3;
      bolt(
        at,
        a,
        r * 0.87,
        r * (0.45 + 1.9 * (0.5 + 0.5 * Math.sin(31 * a))),
        k,
        power * bell((beat % 1) - 0.38, 0.29),
        back,
      );
    }
  }
  // A heavy ribbon has an illuminated leading edge and a trailing fan of fibres.
  function vortex(c, r, power, turns, tail = 0) {
    if (power < 0.01) return;
    for (let k = 0; k < 9; k++) {
      const phi = k * 2.39996 + turns * (1 + 0.2 * Math.sin(k));
      const path = (p, u) => {
        let a = phi + u * (2.4 + 0.82 * Math.cos(k)) + Math.sin(u * 9 + t * 6 + k) * 0.036;
        polar(p, c, a, r * (0.83 + u * u * (1.7 + 1.12 * Math.sin(k * 8))), r * Math.sin(a * 2 + k) * u - tail * u);
      };
      line(path, k % 2 ? ice : violet, r * 0.36, 0, power * 0.72);
      line(path, k % 3 ? pink : hot, r * 0.022, 2, power * 0.9);
    }
  }
  function leaders(c, r, power) {
    for (let k = 0; k < 4; k++) {
      const beat = t * 3.81 + k * 0.73,
        phase = Math.floor(beat) * 4.69 + 2.36 * k;
      const pulse = bell((beat % 1) - 0.3, 0.19) * power;
      if (pulse > 0.06)
        bolt(c, phase, r * 0.91, r * (3 + 2.6 * Math.sin(k * 4 + phase) ** 2), k + 3, pulse * 1.6, r * 1.8);
    }
  }
  const root = V(),
    anchor = V();
  // Keep each strike planted in world space until the next leader forms.
  const feet = Array.from({ length: 4 }, () => ({ tick: -1, p: V() }));
  function contactGround(r, strength, pulse) {
    const h = at.y - world.ground(at.x, at.z);
    if (h > 8 || h < 0.1) return;
    const near = 1 - S(4, 8, h);
    for (let k = 0; k < feet.length; k++) {
      const beat = 2.14 * t + k * 0.71,
        tick = Math.floor(beat),
        s = feet[k];
      if (tick !== s.tick) {
        s.tick = tick;
        const angle = tick * 1.88 + k * 2.4;
        s.p.copy(at).addScaledVector(side, (k % 2 ? 1 : -1) * (1.6 + 1.46 * (1 + Math.sin(angle))));
        s.p.addScaledVector(dir, 0.8 + 2.75 * Math.cos(angle));
        s.p.y = world.ground(s.p.x, s.p.z) + 0.055;
      }
      const power = strength * near * (0.8 + pulse) * bell((beat % 1) - 0.27, 0.21);
      if (power < 0.04) continue;
      const path = (p, u, j) => {
        const b = Math.sin(u * Math.PI) * r,
          seed = k * 19 + Math.floor(t * 19);
        p.lerpVectors(at, s.p, u)
          .addScaledVector(side, b * (0.45 * Math.sin(u * 11 + seed) + 0.18 * Math.sin(j * 7 + seed)))
          .addScaledVector(up, b * (0.22 * Math.sin(j * 17 - seed) + 0.13 * Math.cos(j * 5.6)));
      };
      line(path, violet, r * 0.21, 1, power * 0.86);
      line(path, hot, r * 0.043, 1, power * 1.54);
      for (let j = 0; j < 4; j++) {
        const a = k * 3 + j * 1.57;
        line(
          (p, u) =>
            p
              .copy(s.p)
              .addScaledVector(side, u * 0.49 * Math.cos(a))
              .addScaledVector(up, 0.42 * u * (1 - u) + u * 0.3)
              .addScaledVector(dir, 0.39 * u * Math.sin(a)),
          hot,
          r * 0.03,
          2,
          power,
        );
      }
    }
  }
  function streams(r, strength, surge, phase) {
    // Slivers arrive from behind and above the orb, each with a short luminous head.
    for (let k = 0; k < 27; k++) {
      const seed = (k * 0.61803399) % 1;
      const f = (t * (0.41 + 0.61 * seed) + seed * 5) % 1;
      const a = 2.4 * k + t * 0.42;
      const power = strength * Math.sin(f * Math.PI) * (0.57 + surge);
      const path = (p, u) => {
        const q = 1 - f + u * (0.032 + 0.077 * seed);
        polar(p, at, a + q * 1.54 + phase * (surge * 0.12), r * (1.25 + q * q * 10), r * (q * 4 - 1));
      };
      line(path, k % 3 ? hot : ice, r * (0.018 + 0.033 * seed), 2, power);
    }
    for (let k = 0; k < 3; k++) {
      const a = k * 2.09 + t * 1.77;
      line(
        (p, u) => {
          const b = a + u * 3.32;
          polar(p, at, b, r * (1.12 + u * u * 4.5), r * Math.sin(b) * 1.72);
        },
        k === 1 ? ice : violet,
        r * 0.19,
        0,
        strength * (0.52 + surge),
      );
    }
  }
  // The wake runs along the original launch line even if the camera turns away.
  function wake(d, r, fade = 1) {
    const amp = fade * S(1, 12, d);
    for (let k = 0; k < 12; k++) {
      const seed = (k * 0.618) % 1;
      const phase = k * 2.4 + t * (0.6 + seed);
      const path = (p, u) => {
        const z = 1 + u * (d - 1);
        const radius = (0.35 + seed * 0.9) * Math.min(r, z * 0.43) * (0.66 + 0.31 * u);
        polar(p, start, phase + u * 3.5 + 0.24 * Math.sin(u * 13 + t * 8), radius, z);
      };
      line(path, k % 2 ? violet : ice, 0.065 + seed * 0.12, 0, amp * 0.63);
      line(path, k % 3 ? pink : hot, 0.022 + seed * 0.035, 2, amp * 0.7);
    }
    // Ground-hugging forks skip along the exposed banks.
    for (let sign of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const length = Math.min(d, 9),
          offset = (0.2 * k + ((t * 0.42) % 0.2)) * (d - length);
        root
          .copy(start)
          .addScaledVector(dir, offset)
          .addScaledVector(side, sign * 4.3);
        anchor.copy(root).addScaledVector(dir, length);
        const y = world.ground(root.x, root.z);
        if (root.y - y > 8) continue;
        root.y = y + 0.37;
        anchor.y = world.ground(anchor.x, anchor.z) + 0.31;
        const power = amp * (0.52 + 0.47 * Math.sin(t * 9 + k * 4 + sign));
        const path = (p, u, j) => {
          const h = Math.sin(j * 18 + k + Math.floor(t * 14));
          p.lerpVectors(root, anchor, u).addScaledVector(side, 0.42 * Math.sin(u * 16 + t * 4) + 0.22 * h);
          p.y += Math.sin(u * Math.PI) * (0.33 + 0.47 * h);
        };
        line(path, violet, 0.29, 1, power);
        line(path, hot, 0.054, 1, power);
      }
    }
  }

  function build(tip) {
    const r = size,
      press = S(1.14, CONTACT, t),
      collapse = S(2.5, FUSE, t),
      open = S(FUSE - 0.04, FUSE + 0.42, t);
    const spark = bell(t - FUSE, 0.075),
      burst = bell(t - FUSE - 0.22, 0.22);
    const join = bell(t - CONTACT, 0.105);
    api.charge = sat(t / WIND);
    api.dark = 0.76 * S(0, 2.45, t) + 0.2 * spark - 0.22 * burst;
    api.fov = -8 * S(0, FUSE, t) + 10 * burst + 4 * open;
    api.shake = 0.31 * join + 0.13 * press * (1 - open) + 0.3 * burst;
    api.light = 1.8 * S(0, 0.65, t) + 4 * (burst + join);
    const strain = press * (1 - collapse);
    // Two opposite ribbons wrap around the contact point before the colours
    // become inseparable. The core remains clear of the reticle.
    const tension = S(0.42, CONTACT, t) * (1 - S(FUSE - 0.16, FUSE + 0.06, t));
    if (tension > 0) {
      for (let k = 0; k < 2; k++) {
        const path = (p, u) => {
          const phi = t * (2.29 + collapse) + k * Math.PI + u * 4.44;
          const w = r * (0.31 + u * (3.2 + 1.3 * collapse));
          polar(p, at, phi, w, Math.sin(phi) * w * 0.59);
          p.y -= r * u * u * 2.35;
        };
        line(path, k ? ice : [2.5, 0.008, 0.05], r * 0.37, 0, tension * 0.84);
        line(path, k ? [0.5, 1.15, 2.4] : [2.3, 0.28, 0.23], r * 0.042, 2, tension * 0.74);
      }
    }
    const elapsed = Math.max(0, t - FUSE - 0.88),
      period = 1.62;
    const beat = Math.floor(elapsed / period),
      phase = elapsed % period;
    const inhale = bell(phase - 1.37, 0.18);
    const surge = elapsed > 0 ? bell(phase - 0.09, 0.12) + 0.47 * bell(phase - 0.34, 0.084) : 0;
    world.purpleWeather?.(
      dir,
      S(0.14, 2.15, t) * (0.76 + 0.13 * open),
      0.13 + 0.18 * open + 0.14 * surge,
      0.42 * join + 0.71 * burst + 0.51 * surge,
      t,
    );
    if (elapsed > 0 && beat !== lastBeat) {
      lastBeat = beat;
      heard('purplePulse', { pan: beat % 2 ? -0.46 : 0.46, heavy: beat % 3 === 2 });
    }
    const stress = S(0.5, CONTACT, t) * (1 - open);
    api.impulse = join + burst + 0.96 * surge + spark;
    api.lens = 0.52 * stress + open * (0.81 + 0.34 * surge) + 0.42 * join;
    api.radius = r * (1.32 + 0.17 * surge);
    api.wave = 0.05 + 0.72 * phase;
    api.pinch = 0.75 * spark;
    api.pull = -1.35 * S(0.22, 1.55, t) - 0.82 * inhale + 4.7 * (surge + burst + join);
    api.groundLight = 1.1 * strain + open * (1.23 + 4 * surge + 3 * burst);
    api.fov += 2.95 * surge - 1.9 * inhale;
    api.shake += 0.34 * surge + 0.045 * open * (1 + Math.sin(32 * t));
    api.dark += open * (0.08 * inhale - 0.16 * surge);
    api.light += open * (0.85 + 3.8 * surge);
    if (elapsed > 0) {
      api.shockR = r * (1.1 + phase * 7);
      api.shockP = 0.58 * (1 - S(0.02, 0.87, phase));
    }
    const pressure = stress * 0.51 + open;
    if (pressure > 0.02) {
      contactGround(r, pressure, surge + burst + join);
      streams(r, pressure, surge, phase);
    }
    lift(at, r, S(0.6, CONTACT + 0.93, t), collapse * (1 - open) + open * (0.47 * inhale - 0.44 * surge));
    if (strain > 0) {
      // The seam first turns white, then twists both streams into a single vortex.
      const shear = S(CONTACT, 2.84, t);
      for (let k = 0; k < 12; k++) {
        const angle = (k * TAU) / 12 + t * 3;
        line(
          (p, u) =>
            polar(
              p,
              at,
              angle + u * (0.44 + shear * 3.8),
              r * (0.12 + (2.3 + Math.cos(angle * 3)) * u),
              r * 0.35 * Math.sin(u * 6 + k),
            ),
          k % 2 ? ice : [1.95, 0.02, 0.095],
          r * (k % 3 ? 0.045 : 0.23),
          k % 3 ? 2 : 0,
          strain * 0.76,
        );
      }
      line(
        (p, u) => polar(p, at, 1.59 + 0.08 * Math.sin(t * 41 + u * 10), r * (u - 0.5) * (3 + 2 * shear)),
        hot,
        r * 0.19,
        1,
        strain * 2,
      );
      leaders(at, r, strain * 0.78);
    }
    if (t < FUSE) {
      let spacing = mix(2.83, 0.72, S(0.42, CONTACT, t)) * (1 - collapse) + 0.065 * Math.sin(54 * t) * press;
      const spin =
        0.37 * Math.sin(strain * 2.21) * Math.sin(t * 5.3) -
        0.42 +
        0.93 * Math.sin(Math.PI * sat(t / CONTACT)) * (1 - press) +
        0.44 * press +
        0.27 * collapse;
      for (let h of [-1, 1]) {
        let a = spin + (h < 0 ? Math.PI : 0),
          col = h < 0 ? [2, 0.018, 0.047] : ice;
        const c = polar(V(), at, a, r * spacing);
        const rad =
          r *
          (0.82 + 0.09 * join + 0.055 * strain * Math.sin(t * 24)) *
          S(0, 0.63, t - (h > 0 ? 0.21 : 0)) *
          (1 - 0.94 * collapse);
        star(h < 0 ? 0 : 1, c, rad, 1, press, join * 0.35);
        for (let k = 0; k < 6; k++) {
          const ph = (k * TAU) / 6 + t * h * 4;
          line(
            (p, u) => {
              let b = ph + h * u * 3.4;
              polar(p, c, b, rad * (0.68 + 1.21 * u), rad * Math.sin(b) * 1.3)
                .addScaledVector(side, h * rad * (3.5 * u * u))
                .addScaledVector(up, rad * Math.sin(a) * u);
            },
            col,
            rad * (k % 2 ? 0.058 : 0.38),
            k % 2 ? 2 : 0,
            (1 - collapse) * (0.86 + 0.39 * Math.cos(ph)),
          );
        }
      }
      if (press > 0)
        for (let k = 0; k < 5; k++)
          bolt(
            at,
            Math.PI * (0.5 + (k % 2)) + 0.21 * Math.sin(t * 25 + k),
            r * 0.41,
            r * (1.6 + 0.61 * k),
            k,
            press * (1 - collapse),
          );
    }
    const held =
      r * (0.24 * spark + open * (1.22 + 0.68 * burst + 0.19 * surge - 0.11 * inhale + 0.032 * Math.sin(11 * t)));
    star(2, at, held, 1, 0, 2.8 * spark + burst + 0.15 + 0.57 * surge, burst + 0.5 * surge);
    if (held > 0.01) {
      storm(held, 1.16 + burst, 8);
      vortex(at, held, open * (0.64 + burst), t * 3.6);
      leaders(at, held, 1.06 + burst + surge);
      if (elapsed > 0) {
        for (let i = 0; i < 3; i++) {
          const f = phase - 0.063 * i;
          if (f > 0 && f < 0.73)
            ring(at, held * (1.2 + 6 * f), r * (0.045 + 0.072 * f), t + i, 1.27 * (1 - f / 0.73), -f * r);
        }
      }
      // Grazing waves peel off the surface at fusion.
      for (let i = 0; i < 3; i++) {
        const u = (t - FUSE - i * 0.095) / 0.72;
        if (u > 0 && u < 1) ring(at, r * (1 + 7 * u), r * (0.11 - 0.08 * u), i + t, (1 - u) * 1.5);
      }
      // Long arcing leader leaps back to the gem, then breaks into threads.
      const cycle = (t - FUSE - 0.32) * 1.5;
      if (cycle > 0 && cycle % 1 < 0.29) {
        const ph = Math.floor(cycle) * 2.4,
          amp = bell((cycle % 1) - 0.14, 0.092);
        const bridge = (p, u, j) => {
          const bow = (0.92 + 0.12 * Math.sin(j * 22 + Math.floor(t * 28))) * r * Math.sin(Math.PI * u);
          p.lerpVectors(at, tip, u)
            .addScaledVector(side, Math.cos(ph) * bow)
            .addScaledVector(up, Math.sin(ph) * bow);
        };
        line(bridge, violet, 0.19 * r, 1, amp);
        line(bridge, hot, 0.048 * r, 1, amp);
      }
      for (let k = 0; k < 4; k++) {
        let b = k * 1.57 + t * 2;
        line(
          (p, u) => polar(p, at, b + u * 4.8, held * (1.03 + u * 0.47), held * 0.58 * Math.sin(b + u * 5)),
          k % 2 ? pink : ice,
          held * (k % 2 ? 0.022 : 0.105),
          k % 2 ? 2 : 0,
          0.52,
        );
      }
      const wave = (t * 1.12) % 1;
      ring(at, r * (1.2 + wave * 1.43), r * 0.016, t, 0.56 * (1 - wave) * open);
      if (t > nextZap && t > FUSE + 0.38) {
        nextZap = t + 0.61 + 0.19 * Math.sin(t * 7);
        heard('purpleArc', { pan: 0.37 * Math.sin(t * 6) });
      }
      if (nextZap - t > 0.54)
        line(
          (p, u, j) =>
            p
              .lerpVectors(at, tip, u)
              .addScaledVector(side, r * 0.22 * Math.sin(j * 7 + Math.floor(t * 24)) * Math.sin(Math.PI * u)),
          hot,
          r * 0.024,
          1,
          0.74,
        );
    }
    // A brief fan of converging streaks, then fragments peeling away.
    if (t < FUSE + 0.66) {
      for (let k = 0; k < 26; k++) {
        const f = (t * 1.68 + k * 0.618) % 1,
          scatter = t > FUSE;
        const ang = k * 2.4 + t * (scatter ? 0.31 : 1.2);
        const mass = scatter ? 1 - S(FUSE, FUSE + 0.66, t) : press;
        line(
          (p, u) => {
            const x = scatter ? f + u * 0.095 : 1 - f + u * 0.24;
            polar(p, at, ang + 0.31 * x, r * (0.6 + x * (3 + Math.sin(k))), r * x * Math.cos(k * 5));
          },
          scatter ? hot : k % 2 ? ice : pink,
          r * 0.026,
          2,
          mass * Math.sin(f * Math.PI),
        );
      }
    }
    for (let b of [t - CONTACT, t - FUSE]) {
      if (b > 0 && b < 0.55) {
        ring(at, r * (0.2 + b * 9), r * 0.079, t, 1.8 * (1 - b / 0.55));
        api.shockR = r * (0.1 + b * 8);
        api.shockP = 0.37 * (1 - b / 0.55);
      }
    }
  }

  // Fixed distance slices keep the cut continuous even when the simulation skips frames.
  function cut(p, d) {
    const y = world.ground(p.x, p.z),
      alt = p.y - y;
    const r = cutRadius(d), plan = path.take(d);
    if (!api.deferPass?.(p, r, d === 4)) api.onPass?.(p, r, d === 4);
    const inMap = mapDistance(world, p.x, p.z) > 0;
    world.woods?.sweep(p, r * (1.12 + 0.56 * S(70, 192, d)), dir, fx);
    if (!pushed && drill && drill.at.distanceTo(p) < r + 1) {
      drill.repel(tmp.copy(dir), 1);
      pushed = true;
    }
    if (d % 8 === 0 && (world.bounds ? mapDistance(world, p.x, p.z) > 6 : Math.hypot(p.x, p.z) < 122)) ruin?.blast(p.clone(), r, 4.35);
    const ground = alt < r * 0.81,
      wet = y < waterLevel(world, p.x, p.z);
    if (ground && !wet && world.digs) {
      world.hills?.carve(p.x, p.z, r * .86, 5.1);
      if (scar) {
        if (!burning) {
          scar.set(last.x, last.z, p.x, p.z);
          burning = true;
        }
        scar.z = p.x;
        scar.w = p.z;
        heat.x = 1;
      }
    }
    if (inMap && ground && !wet && world.digs) {
      world.gash(
        [
          [last.x, last.z],
          [p.x, p.z],
        ],
        pathWidth(d),
        pathDepth,
        { lip: pathLip, later: true, plan },
      );
      world.tellDug(1, 2, true);
      if (d % 8 === 0)
        ruin?.heave(p.x, p.z, r * 0.59, { sods: d < 16 ? 1 : 6, clods: d < 16 ? 5 : 16, power: 1.48, up: 1.18 });
    }
    const random = Math.random;
    for (let i = 0; i < 48; i++) {
      let a = random() * TAU,
        s = 3 + random() * 17,
        dust = ground && i % 3 === 0;
      polar(tmp, p, a, random() * r * 0.7);
      const vx = tmp.x - p.x,
        vz = tmp.z - p.z;
      fx.spawn({
        x: tmp.x,
        y: dust ? y + 0.45 : tmp.y,
        z: tmp.z,
        kind: dust ? 2 : i % 4 ? 5 : 1,
        vx: vx * 3 + dir.x * s,
        vy: dust ? 3 + random() * 10 : (tmp.y - p.y) * 2 + 4,
        vz: vz * 3 + dir.z * s,
        colour: dust ? (wet ? [0.75, 0.8, 1] : [0.46, 0.34, 0.46]) : i % 3 ? [1.78, 0.16, 3] : [1.53, 0.84, 2.17],
        size: dust ? [0.72, 3 + random() * 4] : [0.05 + random() * 0.17, 0.008],
        alpha: dust ? 0.37 : 1,
        life: dust ? 1 + random() * 1.8 : 0.4 + random() * 1.37,
        drag: dust ? 2.5 : 1.7,
        grav: dust ? 1 : 6,
      });
    }
    last.copy(p);
    return dir.y < -0.14 && alt < -6;
  }
  const sample = V();
  function trajectory(p, d) {
    p.copy(start).addScaledVector(dir, d);
    // A grazing shot crests the hills beyond the meadow. A steep shot
    // still buries itself at the point aimed at.
    if (dir.y >= -0.14) {
      const y = world.ground(p.x, p.z);
      p.y = Math.max(p.y, y + S(6, 63, d) * 3.4 + S(60, 202, d) * 7.2);
    }
    return p;
  }
  // A grazing shot always travels its full 216 m. The crater noise depends
  // only on that point and its radius. Prepare it in short slices during
  // flight, keeping all contact, height, water and damage tests at impact.
  let crater = null;
  const endpoint = V();
  function planCrater(point, scale) {
    if (!world.digs || !world.digPlan || mapDistance(world, point.x, point.z) <= 0) return null;
    const radius = 43 * (0.52 + 0.48 * scale);
    return world.digPlan(point.x, point.z, radius * 0.67, 4.6, { lip: 0.68, rays: 1.36 });
  }
  function flight() {
    if (crater && !crater.done) crater.work(0.45);
    const d = Math.min(age * SPEED, REACH);
    while (travel + 4 <= d || (d === REACH && travel < REACH)) {
      travel = Math.min(travel + 4, REACH);
      trajectory(sample, travel);
      if (cut(sample, travel) || travel === REACH) {
        at.copy(sample);
        path.stop();
        fronts = 0;
        // Steep shots stop at the first deep sample. Work ahead of the
        // second shock front when the landing point is known. world.dig
        // validates every parameter if the camera moved before contact.
        if (!crater) crater = planCrater(at, T.MathUtils.clamp(camera.position.distanceTo(at) / 132, 0.3, 1));
        api.phase = 'after';
        age = 0;
        heard('purpleEnd', { x: at.x, z: at.z });
        return;
      }
    }
    trajectory(at, d);
    const r = blastSize(d),
      pulse = 1 - S(0.02, 0.61, age);
    api.radius = r;
    api.impulse = pulse;
    api.lens = 0.56 + 1.08 * pulse;
    api.wave = age * 1.56;
    star(2, at, r, 1, 0, 0.46 + pulse, 1);
    world.purpleWeather?.(dir, 0.93, 0.17 + 0.54 * S(0, 1.84, age), 0.25 + 0.68 * pulse + 0.12 * Math.sin(age * 9), t);
    if (d > 1) wake(d, r);
    storm(r, 1.31, 14, -r * 1.48);
    // The moving bow sweeps an expanding wall of light along both banks.
    for (const h of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const phase = (age * 2.3 + j * 0.1667) % 1;
        const path = (p, u) => {
          const w = r * (0.84 + 1.26 * phase + u * 0.85);
          p.copy(at)
            .addScaledVector(side, h * w)
            .addScaledVector(dir, -u * Math.min(51, d * 0.86));
          p.y += r * (Math.sin(u * 3.8 + phase * 4) * 0.48 + 0.36 * u + Math.sin(u * 27 + j) * 0.078);
        };
        line(path, violet, r * 0.17, 0, 1 - phase);
        line(path, hot, r * 0.022, 2, 0.74 * (1 - phase));
      }
    }
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + t * 1.86;
      const path = (p, u) =>
        polar(p, at, a + u * 4, r * (0.31 + 0.72 * u + 0.1 * Math.sin(u * 16)), -Math.min(64, d * 0.84) * u);
      line(path, j % 2 ? pink : ice, r * 0.22, 0, 0.9);
    }
    if (age < 0.82) lift(start, size, 1 - S(0.48, 0.82, age), 0, age);
    vortex(at, r, 1.3, t * 4, Math.min(22, d * 0.9));
    // Leave expanding, short-lived pressure fronts in world space behind the projectile.
    for (let i = 0; i < 14; i++) {
      const born = 0.055 + i * 0.258,
        life = age - born;
      if (life > 0 && life < 0.77) {
        tmp.copy(start).addScaledVector(dir, born * SPEED);
        ring(tmp, 2 + life * 42, 0.23 + life * 0.38, t * 0.7 + i, 1.67 * (1 - life / 0.77));
      }
    }
    for (let k = 0; k < 22; k++) {
      const phase = k * 2.4 + t * 3,
        tail = Math.min(d * 0.94, 21 + 27 * (0.5 + 0.5 * Math.sin(k * 7)));
      line(
        (p, u) => {
          const a = phase + u * (k % 3 ? 1.84 : -1.3);
          polar(p, at, a, r * (0.88 + 0.52 * u + 0.08 * Math.sin(u * 18 + phase)) * (1 - 0.31 * u), -tail * u);
        },
        k % 3 === 0 ? pink : k % 3 === 1 ? ice : violet,
        r * (k % 4 ? 0.039 : 0.23),
        k % 4 ? 2 : 0,
        0.68,
      );
    }
    for (let k = 0; k < 4; k++) {
      const wave = (age * 2.85 + k / 4) % 1;
      ring(at, r * (1 + wave * 0.78), r * 0.037, t + k, (1 - wave) * 1.6, -wave * Math.min(17, d));
    }
    ring(start, age * 31, 0.12, t, 2 * pulse);
    api.ink = age < 0.032 ? -1 : age < 0.066 ? 1 : 0;
    api.white = 0.44 * bell(age - 0.076, 0.042);
    api.dark = 0.41 * pulse + 0.4;
    api.light = 12 + 13 * pulse;
    api.shake = 0.25 + 1.13 * pulse;
    api.fov = 14 * pulse - 5 * S(0.25, 1.67, age);
    api.shockP = 0.32 + 0.86 * pulse;
    api.shockR = r * 1.69;
  }
  // The pressure runs ahead of the light. A delayed detonation rolls out
  // across the canopy, then a much slower lift of dust and ionised air.
  const cap = V(),
    column = V();
  let fronts = 0;
  // The returning stroke connects to the blast, not the screen. Each fork
  // keeps its shape for several frames, then trails off at its own speed.
  const forkAt = V(),
    forkTip = V();
  function crownStrike(k, power, scale) {
    if (power < 0.014) return;
    const seed = k * 23.1 + Math.floor(age * 13) * 4.7,
      sign = k % 2 === 0 ? -1 : 1;
    const reach = scale * (119 + k * 12);
    const path = (p, u, j) => {
      const jag = scale * (6 * Math.sin(seed + u * 16) + 3.6 * Math.sin(j * 2.63 + seed) + 1.7 * Math.sin(j * 47.13));
      p.copy(at).addScaledVector(side, sign * scale * (k * 7 + u * u * 52) + jag);
      p.y += u * reach + scale * 10;
      p.addScaledVector(dir, scale * Math.sin(u * 16 + k) * 9);
    };
    line(path, violet, scale * 5.1, 1, power);
    line(path, hot, scale * 1.32, 1, power * 2.45);
    for (let i = 0; i < 6; i++) {
      // The parent line jitters by vertex index. Snap each fork to a
      // sampled vertex so the branches stay connected at either density.
      const j = Math.round((8 + 4 * i) * segments / 36);
      path(forkAt, j / segments, j);
      forkTip.copy(forkAt).addScaledVector(side, (i % 2 ? 1 : -1) * scale * (21 + 4 * i));
      forkTip.y += scale * (14 + i * 5);
      line(
        (p, u, n) =>
          p
            .lerpVectors(forkAt, forkTip, u)
            .addScaledVector(
              side,
              scale * Math.sin(u * Math.PI) * (3.6 * Math.sin(14 * u + seed) + 1.1 * Math.cos(n * 8.11)),
            ),
        i % 2 ? hot : pink,
        0.57 * scale,
        1,
        power,
      );
    }
  }

  // Two pressure fronts buckle into the same point, then a bright seam
  // opens along their plane of contact. Reuse the native ribbon buffer.
  const PINCH = .38;
  function pinch() {
    const u = sat(age / PINCH), k = 1 - S(.03, .94, u), r = clash.scale * (1 + 4.6 * k);
    const bloom = bell(u - .33, .22);
    const safe = S(.35, r * 1.45, viewer.position.distanceTo(at));
    star(2, at, r, safe, 0, .8 + bloom, 1);
    for (const h of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + h * t * 4;
        const curl = (p, s) => polar(p, at, a - h * s * 3.8,
          r * (.22 + 1.6 * Math.sin(s * Math.PI)) + 6 * s * k,
          h * s * (4 + 20 * k));
        line(curl, h > 0 ? ice : pink, .66 * r, 0, .7 * k);
        line(curl, hot, .033 * r, 2, k);
      }
      ring(at, r * 1.3, .24, t, 1.65, h * k * k * 8);
    }
    ring(at, 2 + 22 * u, .42, t, 1 - u);
    storm(r, 1.15 * k, 10);
    world.purpleWeather?.(dir, .98, .81, bloom, t);
    api.radius = r;
    api.lens = 1.3;
    api.pinch = u;
    api.pull = -2.7;
    api.dark = .62 + .3 * u;
    api.light = 16 + 18 * bloom;
    api.shake = .28 + .53 * bloom;
    api.fov = -9 * u;
  }
  function detonate() {
    if (crater && !crater.done && age < 0.59) crater.work(1.2);
    const distance = camera.position.distanceTo(at);
    const scale = clash?.scale ?? T.MathUtils.clamp(distance / 132, 0.3, 1);
    const fade = 1 - S(0.43, 3.68, age),
      flash = bell(age - 0.38, 0.23),
      rise = S(0.21, 2.86, age);
    plume.draw(at, age, scale);
    crownStrike(0, bell(age - 0.46, 0.14), scale);
    crownStrike(1, bell(age - 0.61, 0.165), scale);
    crownStrike(2, bell(age - 1.29, 0.18), scale);
    crownStrike(3, 0.64 * bell(age - 1.84, 0.13), scale);
    world.purpleWeather?.(
      dir,
      0.93 * (1 - S(1.14, 4.33, age)),
      0.71 + 0.48 * S(0.21, 1.8, age),
      0.17 + 0.82 * flash,
      t,
    );
    const size0 = blastSize(travel),
      r = size0 * (1 - 0.51 * S(0, 0.22, age)) + scale * 39 * S(0.22, 0.89, age);
    while (fronts < 3 && age >= [0.27, 0.59, 1.09][fronts]) {
      const radius = [29, 43, 56][fronts] * (0.52 + 0.48 * scale);
      world.woods?.sweep(at, radius, dir, fx);
      if (fronts === 1 && world.digs && world.hills) {
        const floor = world.ground(at.x, at.z);
        if (floor > waterLevel(world, at.x, at.z) && at.y - floor < radius * .6) world.hills.carve(at.x, at.z, radius, 8);
      }
      if (fronts === 1 && mapDistance(world, at.x, at.z) > 0) {
        if (clash) clash.impact?.(at, radius);
        else api.onPass?.(at, radius, false);
        ruin?.blast(at.clone(), radius, 4.86);
        const y = world.ground(at.x, at.z);
        if (world.digs && at.y - y < radius * 0.6 && y > waterLevel(world, at.x, at.z)) {
          world.dig?.(at.x, at.z, radius * 0.67, 4.6, { lip: 0.68, rays: 1.36, plan: crater });
          ruin?.heave(at.x, at.z, radius * 0.55, { sods: 16, clods: 42, power: 2.4, up: 1.4 });
        }
      }
      if (fronts === 1) crater = null;
      for (let i = 0; i < 96; i++) {
        const a = i * 2.4 + fronts,
          b = Math.random(),
          x = Math.cos(a),
          z = Math.sin(a);
        const dust = i % 3 === 0,
          speed = (18 + 28 * b) * scale;
        fx.spawn({
          kind: dust ? 2 : 5,
          x: at.x + x * radius * 0.43,
          y: at.y + 2 + Math.random() * radius * 0.4,
          z: at.z + z * radius * 0.43,
          vx: x * speed,
          vy: (8 + 48 * Math.random()) * scale,
          vz: z * speed,
          grav: dust ? 1 : 14,
          drag: dust ? 1.1 : 0.65,
          size: dust ? [3 * scale, 19 * scale] : [scale * (0.38 + b), 0.05],
          colour: dust ? [0.32, 0.18, 0.44] : [2.3, 0.31, 3.9],
          alpha: dust ? 0.32 : 1,
          life: 1.8 + 2.8 * Math.random(),
        });
      }
      fronts++;
    }
    api.lens = (0.71 + 0.81 * flash) * fade;
    api.radius = r;
    api.impulse = flash + 0.19 * fade;
    api.wave = 0.11 + 0.66 * age;
    if (clash) {
      // Two shearing halos separate from the seam, visible even edge-on.
      const spread = S(0, .42, age), k = 1 - S(.2, 1.17, age);
      for (const sign of [-1, 1]) {
        const rim = (p, s) => polar(p, at, s * TAU, scale * (1 + 57 * spread),
          sign * spread * (3 + 12 * age + 6 * Math.cos(s * TAU * 3 + t * 7)));
        line(rim, sign > 0 ? ice : pink, 2.6, 0, k);
        line(rim, hot, .29, 2, k);
      }
    } else if (age < 2.32) wake(travel, 12, 1 - S(0.07, 2.32, age));
    cap.copy(at);
    cap.y += scale * (3 + 28 * rise);
    const visible = clash ? S(.25 * r, 1.16 * r, viewer.position.distanceTo(cap)) : 1;
    star(2, cap, r, visible * fade * (1 - 0.85 * rise), 0, flash * 1.7 + 0.21, flash);
    storm(Math.max(3, r * 0.67), fade, 11);
    vortex(cap, r, fade * (0.83 + flash), t * 2.3);
    // Anvil of violet filaments opening into the sky above the final crater.
    for (let k = 0; k < 17; k++) {
      const a = k * 2.4,
        spread = (17 + 22 * Math.sin(a) ** 2) * scale;
      const path = (p, u) => {
        const b = a + u * 4 + t * 0.83,
          w = (0.15 + u * u * u) * spread;
        p.copy(at);
        p.y += u * (48 + Math.sin(a) * 9) * scale * S(0.19, 0.99, age) + rise * scale * 15;
        p.addScaledVector(side, Math.cos(b) * w).addScaledVector(dir, Math.sin(b) * w);
      };
      line(path, k % 2 ? pink : violet, scale * (k % 3 ? 0.44 : 2.9), k % 3 ? 2 : 0, fade * S(0.26, 0.66, age) * 0.76);
    }
    for (let j = 0; j < 5; j++) {
      const life = age - 0.17 * j;
      if (life <= 0 || life > 2.94) continue;
      const wave = scale * (5 + life * 49),
        power = 1 - S(0.09, 2.94, life);
      column.copy(at);
      column.y += scale * (j * 5 + life * 9);
      const path = (p, u) => {
        const a = TAU * u + t + j;
        p.copy(column)
          .addScaledVector(side, wave * Math.sin(a))
          .addScaledVector(dir, wave * Math.cos(a) * 0.63);
        p.y += wave * (0.053 * Math.sin(a * 3) + 0.17 * Math.sin(a + j));
      };
      line(path, violet, scale * 2.9, 0, power);
      line(path, hot, scale * 0.33, 2, power);
    }
    api.dark = (0.33 + 0.41 * bell(age - 0.17, 0.12)) * fade;
    api.light = (14 + 28 * flash) * fade;
    api.shockR = 6 + age * 49 * scale;
    api.shockP = (0.46 + 0.68 * flash) * fade;
    api.shake = 0.18 * fade + 0.89 * bell(age - 0.46, 0.17) + 0.33 * bell(age - 1.32, 0.23);
    api.fov = (-5 + 7 * flash) * fade;
    if (age > 4.36) clear(true);
  }

  function update(dt, down, tip, look, hit) {
    blank();
    if (heat && heat.x > 0) {
      heat.x = Math.max(0, heat.x - dt / 9.6);
      heat.y += dt;
    }
    // The final shock has passed. Allow a fresh press during the visual tail.
    if (api.phase === 'after' && age > 1.13 && down) clear(true);
    if (api.phase === 'idle') {
      if (!down) return false;
      api.phase = 'wind';
      if (world.digs) path.warm();
      heard('purpleWind', { contact: CONTACT, fuse: FUSE });
    }
    let fired = false;
    t += dt;
    api.clock = t;
    age += dt;
    if (api.phase === 'wind' || api.phase === 'pin' || api.phase === 'snap') {
      side.crossVectors(look, camera.up).normalize();
      up.crossVectors(side, look);
      dir.copy(look);
      const third = S(2, 4, tip.distanceTo(camera.position));
      at.copy(tip)
        .addScaledVector(dir, 1.7)
        .addScaledVector(up, 0.38 + 0.32 * third)
        .addScaledVector(side, -0.41 - 0.12 * third);
      size = T.MathUtils.clamp(at.distanceTo(camera.position) * 0.103, 0.27, 0.58);
      if (!down) queued = true;
      if (t >= WIND && api.phase !== 'snap') {
        api.phase = 'pin';
        if (queued) {
          api.phase = 'snap';
          age = 0;
          heard('purpleSnap', {});
        }
      }
      if (api.phase !== 'snap') build(tip);
      else if (age < SNAP) {
        const u = age / SNAP;
        world.purpleWeather?.(dir, 0.89, 0.31 * (1 - u), 0, t);
        api.wave = (1 - u) * 0.68;
        api.radius = size * (1.45 - u);
        api.lens = 1 + u;
        api.impulse = 0.12;
        api.pinch = S(0.06, 0.88, u);
        api.pull = -2.8;
        star(2, at, size * (1 - 0.924 * S(0, 0.86, u)), 1, 0, u * 3, 1);
        lift(at, size, 1, 0.9 * S(0, 1, u));
        vortex(at, size * (1 - 0.95 * u), 1.2 * (1 - u), t * 5);
        ring(at, size * (3 - 2.96 * u), size * 0.05, t, 1);
        api.dark = 0.76 + 0.22 * u;
        api.fov = -4 - 10 * u;
        api.light = 2 - 1.97 * u;
      } else {
        start.copy(at);
        aim.copy(camera.position).addScaledVector(look, Math.max(6, hit.dist));
        dir.subVectors(aim, start).normalize();
        if (look.y > -0.14 && dir.y < -0.033) {
          dir.y = -0.033;
          dir.normalize();
        }
        up.crossVectors(side, dir).normalize();
        launch();
        fired = true;
      }
    }
    if (api.phase === 'flight') flight();
    if (api.phase === 'clash') {
      if (age < PINCH) pinch();
      else {
        age -= PINCH;
        api.phase = 'after';
        heard('purpleEnd', { x: at.x, z: at.z });
      }
    }
    if (api.phase === 'after') detonate();
    field.end(t);
    return fired;
  }
  return api;
}
