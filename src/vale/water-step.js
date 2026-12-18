// A footfall is one instance. The wash, its curling lip and five beads
// stay at the point of impact while the wizard and camera move on.
import * as T from 'three';
import { createFootfalls } from './footfalls.js';
import { AIR, GROUND } from '../air.js';
import { WATER_CUTS, WATER_FRONT } from './water-spells.js';

const LIFE = .52, LIMIT = 3;
const vertexShader = AIR + WATER_FRONT + /* glsl */ `
  attribute float piece;
  attribute vec4 contact, direction;
  attribute vec3 grade;
  varying vec4 mark;
  varying vec3 bedPoint;
  void main(){
    float age=contact.w, power=direction.w;
    vec2 along=direction.xy, side=direction.z*vec2(-along.y,along.x);
    vec2 offset;
    float y=0., alpha=0.;
    if(piece<-.5){
      float u=age/${LIFE};
      float size=.14+(.27+.15*power)*u*(2.-u);
      offset=size*(along*position.x+side*.84*position.y);
      alpha=.52*(1.-u)*(1.-u);
    }else if(piece<.5){
      // An asymmetrical curl rolls out from the outside of the boot.
      float a=position.x, edge=position.y;
      float t=min(1.,age/.205);
      float arc=1.22*a+.34+.28*t;
      float crest=(1.-a*a)*(.8+.17*sin(12.*a+grade.z)+.1*cos(21.*a));
      float curl=4.*t*(1.-t);
      float radius=.083+.12*t+edge*curl*.046;
      offset=radius*(side*cos(arc)+along*sin(arc))+.044*along;
      y=edge*crest*curl*(.069+.063*power);
      alpha=(.2+.63*edge*edge)*curl*crest;
    }else{
      // Ballistic droplets. The seed changes once per landing.
      float n=piece+grade.z;
      float a=fract(n*.618034), b=fract(n*.414214);
      float arc=2.6*a-1.;
      float lift=1.04+.53*b+.37*power;
      float size=(.007+.006*a+.004*power);
      offset=(side*cos(arc)+along*sin(arc))*(.082+age*(.32+.57*a+.25*power))
             +.043*along+size*position.xz;
      y=age*(lift-4.905*age)+position.y*size*(1.18+.53*abs(lift-9.81*age));
      alpha=(.58+.34*position.y)*smoothstep(.0,.026,y);
    }
    vec2 xz=contact.xz+offset;
    float level=contact.y+dot(grade.xy,offset);
    bedPoint=vec3(xz,level).xzy;
    // Follow the same sea swell and Rift displacement as the existing eddies.
    if(level<.001) y+=.012+.067*(.55*sin(dot(xz,vec2(.22,.15))+1.12*uNow)
                               +.45*sin(dot(xz,vec2(-.11,.21))+.81*uNow));
    mark=vec4(position.xy,alpha,piece);
    vec3 p=bedPoint+vec3(0.,.018+y+waterFront(xz),0.);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;

const fragmentShader = AIR + GROUND + WATER_CUTS + /* glsl */ `
  uniform sampler2D tBoil, tWave;
  varying vec4 mark;
  varying vec3 bedPoint;
  void main(){
    float alpha=mark.z;
    if(alpha<.007 || (mark.w>.5 && !gl_FrontFacing))discard;
    if(mark.w<-.5){
      vec2 foam=texture2D(tWave,bedPoint.xz*.37-uNow*.023).rg;
      float rim=abs(length(mark.xy)-.8-.12*(foam.r-.5));
      alpha*=smoothstep(.31,.68,foam.g)*(1.-smoothstep(.015,.114,rim));
      if(alpha<.007) discard;
    }
    vec2 uv=mapUv(bedPoint.xz);
    vec2 bed=texture2D(tHeight,uv).rg;
    if(dryFault(bedPoint.xz,bed,bedPoint.y)) discard;
    float wet=liquidDepth(bedPoint.y-bed.r,texture2D(tBoil,uv).r);
    alpha*=smoothstep(.017,.083,wet)*(1.-smoothstep(.15,.50,stateAt(bedPoint.xz).g));
    vec3 c=mark.w>.5 ? vec3(1.42,1.5,1.54) : vec3(.91,1.,1.04);
    gl_FragColor=vec4(air(c,bedPoint),alpha);
  }
`;

function packet(){
  const g=new T.InstancedBufferGeometry();
  const pos=[], pieces=[], ids=[];
  function strip(part,n){
    for(let i=0;i<=n;i++){
      const j=pieces.length, x=2*i/n-1;
      pos.push(x,part<0?-1:0,0, x,1,0);
      pieces.push(part,part);
      if(i) ids.push(j-2,j-1,j, j,j-1,j+1);
    }
  }
  strip(-1,1);
  strip(0,22);
  const bead=new T.IcosahedronGeometry(1,0);
  for(let i=1;i<=5;i++){
    for(let j=0;j<bead.attributes.position.count;j++){
      ids.push(pieces.length);
      pieces.push(i);
    }
    pos.push(...bead.attributes.position.array);
  }
  bead.dispose();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('piece',new T.Float32BufferAttribute(pieces,1));
  g.setIndex(ids);
  for(const [name,n] of [['contact',4],['direction',4],['grade',3]]){
    g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(n*LIMIT),n).setUsage(T.DynamicDrawUsage));
  }
  g.instanceCount=0;
  return g;
}

export function addFootSpray(ctx, group, uniforms) {
  const { world } = ctx;
  const geometry = packet();
  const { contact, direction, grade } = geometry.attributes;
  const material = new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true,
    depthWrite: false, side: T.DoubleSide, forceSinglePass: true,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Bellwater · boot spray';
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = -2;
  group.add(mesh);

  const events = Array.from({ length: LIMIT }, () => ({ age: LIFE }));
  const falls = ctx.footfalls = createFootfalls(ctx);
  let next = 0;
  function reset() {
    falls.reset();
    clear();
  }
  function clear() {
    if (!mesh.visible && !next) return;
    mesh.visible = false;
    geometry.instanceCount = next = 0;
    for (const hit of events) hit.age = LIFE;
  }

  function splash(foot, root, speed) {
    const { X, Z } = foot;
    // Sample the support under this boot. Decking, frozen water and nearby
    // banks can be dry even when the centre of the walker is in the stream.
    const y = world.waterAt(X, Z);
    if (y - root.y < .012 || y - root.y > .57) return;
    const floor = world.walk(X, Z, root.y);
    if (Math.abs(floor - root.y) > .22 || y - floor <= .025 + 1.3 * (world.boiled?.(X, Z) ?? 0)) return;
    const gx = world.waterAt(X + .5, Z) - world.waterAt(X - .5, Z);
    const gz = world.waterAt(X, Z + .5) - world.waterAt(X, Z - .5);
    if (Math.abs(gx) + Math.abs(gz) >= .17) return;
    const hit = events[next++ % LIMIT];
    hit.x = X; hit.y = y; hit.z = Z; hit.age = foot.age;
    hit.dx = foot.dx; hit.dz = foot.dz; hit.side = foot.side;
    hit.power = Math.min(1, speed / 6.6);
    hit.gx = gx; hit.gz = gz; hit.seed = next % 17;
  }

  function update(dt, camera) {
    if (!falls.update(dt, camera)) return clear();
    if (!dt || (!falls.wet && !mesh.visible)) return;
    for (const hit of events) hit.age += dt;
    if (falls.wet) for (const foot of falls.feet) {
      if (foot.splash) splash(foot, ctx.walker.feet, ctx.walker.speed);
    }

    let n = 0;
    for (const hit of events) {
      if (hit.age >= LIFE) continue;
      contact.setXYZW(n, hit.x, hit.y, hit.z, hit.age);
      direction.setXYZW(n, hit.dx, hit.dz, hit.side, hit.power);
      grade.setXYZ(n++, hit.gx, hit.gz, hit.seed);
    }
    geometry.instanceCount = n;
    mesh.visible = n > 0;
    if (n) contact.needsUpdate = direction.needsUpdate = grade.needsUpdate = true;
  }
  return { update, reset };
}
