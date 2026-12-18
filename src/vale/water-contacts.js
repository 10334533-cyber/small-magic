// Eddies are cosmetic. A single batch reads the same broken IDs as the bridges.
import * as T from 'three';
import { AIR, GROUND, MAP } from '../air.js';

import { RIVER, BROOK } from './layout.js';
import { waterAt as y } from './terrain.js';
import { displaced, WATER_CUTS, WATER_FRONT } from './water-spells.js';

// Only sampled once per static obstacle. Where the bed levels out (especially
// below the falls), the channel still provides a downstream direction.
function current(x, z) {
  let best = 18 * 18,
    dx = 0,
    dz = 0;
  for (const path of [RIVER, BROOK]) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [c, d] = path[i];
      const ex = c - a,
        ez = d - b,
        len = ex * ex + ez * ez;
      const k = T.MathUtils.clamp(((x - a) * ex + (z - b) * ez) / len, 0, 1);
      const d2 = (x - a - ex * k) ** 2 + (z - b - ez * k) ** 2;
      if (d2 >= best) continue;
      best = d2;
      const r = 1 / Math.sqrt(len);
      dx = ex * r;
      dz = ez * r;
    }
  }
  return [dx, dz];
}

function stoneRadius(stone, level) {
  const depth = (level - stone.y) / stone.h;
  if (stone.hide || depth >= 1.05 || depth <= -0.86) return 0;
  return stone.r * Math.sqrt(Math.max(0, 1 - (depth / 1.08) ** 2)) * 0.95;
}

export function addEddies(ctx, group, uniforms) {
  const pilings = [...(ctx.roads?.pilings ?? [])];
  const known = new Set(pilings.map((p) => p.id));
  // The port can move as it is built. Pick up its submerged supports directly
  // from collision data instead of keeping another list of wharf coordinates.
  for (const p of ctx.destruction?.parts?.values() ?? []) {
    if (p.role !== 'pillar' || known.has(p.id) || p.px > 0.6 || p.pz > 0.6) continue;
    const level = y(p.x, p.z);
    if (p.bottom >= level || p.top <= level || ctx.world.ground(p.x, p.z) >= level) continue;
    pilings.push({ x: p.x, z: p.z, r: Math.max(p.px, p.pz), id: p.id });
  }
  // The ship publishes short waterline segments owned by its breakable
  // hull sections. Their narrow quads join the eddies in this same batch.
  const fixed = pilings.slice();
  for (const { a, b, id } of ctx.buildings?.waterline ?? []) {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.07) continue;
    fixed.push({
      x: (a.x + b.x) * 0.5,
      z: (a.z + b.z) * 0.5,
      id,
      r: 0.044,
      yaw: Math.atan2(dx, dz),
      line: length * 0.5,
    });
  }
  // Rocks share the eddy batch. Skip dry faces, buried pebbles and the
  // steep cascade itself, where a surface-aligned contact would poke out.
  const contacts = fixed.slice();
  for (const stone of ctx.vegetation?.stones ?? []) {
    const { x, z, r } = stone;
    if (stone.omit || r < 0.14 || r > 2.8) continue;
    // Distant scenery sits beyond the editable height mask used by eddies.
    if (x < MAP.x0 || x > MAP.x0 + MAP.size || z < MAP.z0 || z > MAP.z0 + MAP.size) continue;
    const radius = stoneRadius(stone, y(x, z));
    if (!radius) continue;
    if (Math.abs(y(x + 0.5, z) - y(x - 0.5, z)) + Math.abs(y(x, z + 0.5) - y(x, z - 0.5)) > 0.17) continue;
    contacts.push({ x, z, stone, r: radius });
  }
  const capacity = 8;
  const geometry = new T.InstancedBufferGeometry();
  const spot = [],
    gradient = [],
    shape = [];
  geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  for (const { x, z, r, stone, line, yaw } of contacts) {
    spot.push(x, y(x, z), z, r);
    const [dx, dz] = line ? [0, 0] : current(x, z);
    gradient.push(0.5 * (y(x + 1, z) - y(x - 1, z)), 0.5 * (y(x, z + 1) - y(x, z - 1)), dx, dz);
    // A fist-sized pebble needs only a thin strip of foam. Size its actual
    // quad to that wake to keep dense shorelines cheap even under the camera.
    const reach = stone ? Math.min(1.1, 0.16 + r * (dx || dz ? 0.65 : 0.46)) : 1.1;
    shape.push(stone?.yaw ?? yaw ?? 0, stone?.width ?? 1, line ? 0.57 : reach, line ?? 0);
  }
  for (let i = 0; i < capacity; i++) {
    spot.push(0, 0, 0, 0);
    gradient.push(0, 0, 0, 0);
    shape.push(0, 1, 1.1, 0);
  }
  const coords = new T.InstancedBufferAttribute(new Float32Array(spot), 4);
  const slopes = new T.InstancedBufferAttribute(new Float32Array(gradient), 4);
  coords.setUsage(T.DynamicDrawUsage);
  slopes.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('aPier', coords);
  geometry.setAttribute('aSlope', slopes);
  geometry.setAttribute('aShape', new T.InstancedBufferAttribute(new Float32Array(shape), 4));
  geometry.instanceCount = contacts.length;
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader:
      AIR +
      WATER_FRONT +
      /* glsl */ `
      attribute vec4 aPier;
      attribute vec4 aSlope;
      attribute vec4 aShape;
      varying vec3 vAxis;
      varying vec3 vPos;
      varying vec4 vOffset;
      varying float vLevel;
      void main(){
        float r=max(0.,aPier.w);
        vec2 local=position.xy*(r+aShape.z)*max(1.,aShape.y);
        float c=cos(aShape.x),s=sin(aShape.x);
        vec2 q=mat2(c,s,-s,c)*local;
        if(aShape.w>0.){
          q=position.xy*vec2(r+aShape.z,aShape.w);
          local=mat2(c,-s,s,c)*q;
          q.y=0.;
        }
        vOffset=vec4(q/vec2(1.,aShape.y),aPier.w,aShape.w);
        vAxis=vec3(dot(local,aSlope.zw),dot(local,vec2(-aSlope.w,aSlope.z)),aShape.z);
        vLevel=aPier.y+dot(local,aSlope.xy);
        vPos=vec3(aPier.xz+local,vLevel+.026).xzy;
        if(aPier.y<.001){
          float swell=sin(dot(vPos.xz,vec2(.22,.15))+1.12*uNow)*.55
                    + sin(dot(vPos.xz,vec2(-.11,.21))+.81*uNow)*.45;
          vPos.y+=.012+.067*swell;
        }
        vec4 p=viewMatrix*vec4(vPos+vec3(0.,waterFront(vPos.xz),0.),1.);
        if (aPier.w==0. || distance(cameraPosition,aPier.xyz)>51.+aShape.z*36.) p=vec4(0.,0.,10.,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:
      AIR +
      GROUND +
      WATER_CUTS +
      /* glsl */ `
      uniform sampler2D tWave;
      uniform sampler2D tBoil;
      varying vec3 vAxis;
      varying vec3 vPos;
      varying vec4 vOffset;
      varying float vLevel;
      void main(){
        vec2 xz=vPos.xz;
        float edge=length(vOffset.xy)-max(0.,vOffset.z);
        if(edge>=vAxis.z) discard;
        vec2 uv=mapUv(xz);
        vec2 bed=texture2D(tHeight,uv).rg;
        if(dryFault(xz,bed,vLevel)) discard;
        float boiled=texture2D(tBoil,uv).r;
        float wet=liquidDepth(vPos.y-bed.r,boiled);
        if(wet<.017) discard;
        vec4 noise=texture2D(tWave,xz*.11-vec2(.021,.064)*uNow);
        float ring=.5+.5*cos(22.*edge-6.*uNow+noise.r*5.);
        float foam=smoothstep(.21,.63,noise.g*.7+noise.b*.3);
        float core=1.-smoothstep(.05,.33,edge+.06*noise.a);
        float alpha;
        // Flecks break away at the upstream waterline and trail in a V.
        if(vAxis.x!=0. && vOffset.z>0.){
          float r=vOffset.z;
          vec2 st=vec2(vAxis.y,vAxis.x-uNow*.93);
          vec4 wash=texture2D(tWave, st*vec2(.14,.076));
          float fleck=smoothstep(.44,.58,wash.a*.56+wash.g*.44);
          float trail=abs(abs(vAxis.y)-r*.89-max(0.,vAxis.x)*.21+.15*(wash.r-.5));
          float fork=(1.-smoothstep(.065,.32,trail))*smoothstep(-.45,.24,vAxis.x);
          float crest=1.-smoothstep(.055,.37,edge+.2*(wash.b-.45));
          alpha=max(crest,fork)*(.33+fleck*.67)+ring*.15*foam;
        }else if(vOffset.w>0.){
          // Long, broken reflections lap against a stationary hull.
          float patchy=smoothstep(.36,.66,noise.r*.28+noise.b*.72);
          alpha=core*(.09+.59*patchy)+ring*(.14+.25*patchy)*foam;
        }else if(vOffset.z<0.){
          float ripple=.5+.5*cos(edge*21.-uNow*11.+noise.r*3.5+noise.b*1.6);
          alpha=(-vOffset.z)*ripple*(.34+.44*foam);
        }else{
          // The same passing wave catches only part of each still pile.
          // Keep a thin wet rim even between the broken arcs of foam.
          float lap=smoothstep(.33,.67,noise.r*.56+noise.a*.28+noise.g*.16);
          alpha=mix(ring*foam*(.12+.21*lap),.14+.57*lap,core);
        }
        alpha*=1.-smoothstep(.09,vAxis.z,edge);
        alpha*=1.-smoothstep(.15,.55,stateAt(xz).g);
        alpha*=smoothstep(.017,.082,wet);
        alpha*=1.-smoothstep(.25,.9,boiled);
        alpha*=1.-smoothstep(26.+18.*vAxis.z,46.+35.*vAxis.z,distance(cameraPosition,vPos));
        gl_FragColor=vec4(air(vec3(.88,1.,1.09),vPos),alpha);
      }`,
  });
  const mesh = new T.Mesh(geometry, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -3;
  mesh.name = 'Bellwater · eddies';
  group.add(mesh);
  // Static contacts precede the small dynamic tail. A moving wizard never
  // needs to re-upload the riverbank. Preserve any pending structural change
  // when a wizard steps in water in the same frame as a blast.
  function fixedChanged() {
    coords.clearUpdateRanges();
    coords.addUpdateRange(0, coords.array.length);
    coords.needsUpdate = true;
  }
  function moved(attribute) {
    if (!attribute.updateRanges.length) attribute.addUpdateRange(contacts.length * 4, capacity * 4);
    attribute.needsUpdate = true;
  }
  let nativeRevision = -1;
  function syncFixed() {
    nativeRevision = ctx.destruction?.nativeRevision;
    let dirty = false;
    for (let i = 0; i < fixed.length; i++) {
      const { id, r } = fixed[i];
      const value = displaced(ctx.destruction?.parts.get(id)) ? 0 : r;
      if (Math.abs(coords.getW(i) - value) > 0.0001) {
        coords.setW(i, value);
        dirty = true;
      }
    }
    if (dirty) fixedChanged();
  }
  const detach = ctx.destruction?.onChange?.(syncFixed);

  // Static bridge contacts and nearby wizards share this one draw call.
  // Keep a fixed number of nearest wakes, even in a large remote lobby.
  const nearest = new Array(capacity),
    speeds = new Float32Array(capacity),
    distances = new Float32Array(capacity);
  // The practice wizard publishes its animated feet but no Walker speed.
  // Track only such actors, suppressing teleports and replay seeks.
  let tracked = new WeakMap();
  function wakeSpeed(w, dt) {
    if (Number.isFinite(w.speed)) return w.speed;
    const { x, z } = w.feet;
    const last = tracked.get(w);
    if (!last) {
      tracked.set(w, { x, z, speed: 0 });
      return 0;
    }
    const distance = Math.hypot(x - last.x, z - last.z);
    last.x = x;
    last.z = z;
    if (dt > 0 || distance > 0) {
      last.speed = dt > 0 && distance <= Math.min(3, 24 * dt) ? distance / dt : 0;
    }
    return last.speed;
  }
  // Digs move the decorative boulders along with the ground. Refresh
  // exposed radii when the terrain texture changes, avoiding a per-frame scan.
  const terrainStamp = () => uniforms.tHeight?.value?.userData?.terrainRevision ?? uniforms.tHeight?.value?.version;
  let terrainVersion = terrainStamp();
  function update(camera, dt) {
    // Native bodies can leave or regain an authored pose without breaking.
    if (nativeRevision !== ctx.destruction?.nativeRevision) syncFixed();
    const version = terrainStamp();
    if (version !== terrainVersion) {
      terrainVersion = version;
      let dirty = false;
      for (let i = fixed.length; i < contacts.length; i++) {
        const radius = stoneRadius(contacts[i].stone, coords.getY(i));
        if (Math.abs(coords.getW(i) - radius) > 0.001) {
          coords.setW(i, radius);
          dirty = true;
        }
      }
      if (dirty) fixedChanged();
    }
    const limit = ctx.quality === 'low' ? 4 : capacity;
    let count = 0;
    if (ctx.players)
      for (const a of ctx.players) {
        if (!a.hp || !a.w?.feet || a.w === ctx.walker) continue;
        const speed = wakeSpeed(a.w, dt);
        if (!(speed >= .35) || a.model?.body?.visible === false || a.id === ctx.hideActor) continue;
        const p = a.w.feet;
        const d = camera.position.distanceToSquared(p);
        if (d > 55 * 55 || (count === limit && d >= distances[count - 1])) continue;
        const level = ctx.world.waterAt(p.x, p.z);
        if (p.y > level + 0.015 || ctx.world.ground(p.x, p.z) >= level - 0.03) continue;
        let slot = Math.min(count, limit - 1);
        while (slot > 0 && d < distances[slot - 1]) {
          distances[slot] = distances[slot - 1];
          nearest[slot] = nearest[slot - 1];
          speeds[slot] = speeds[slot - 1];
          slot--;
        }
        distances[slot] = d;
        nearest[slot] = a.w;
        speeds[slot] = speed;
        if (count < limit) count++;
      }
    geometry.instanceCount = contacts.length + count;
    if (!count) return;
    for (let i = 0; i < count; i++) {
      const { x, z } = nearest[i].feet;
      const slot = contacts.length + i;
      coords.setXYZW(slot, x, y(x, z), z, -Math.min(1, speeds[i] * 0.25));
      // A neighbouring sample may be inside an open fault. Keep the
      // ripple aligned to the natural grade and clip the dry pixels above.
      slopes.setXY(slot, 0.5 * (y(x + 1, z) - y(x - 1, z)), 0.5 * (y(x, z + 1) - y(x, z - 1)));
    }
    moved(coords);
    moved(slopes);
  }
  function reset() {
    terrainVersion = -1;
    nativeRevision = -1;
    tracked = new WeakMap();
    geometry.instanceCount = contacts.length;
  }
  return {
    dispose: detach,
    update,
    reset,
    pilings: pilings.length,
    stones: contacts.length - fixed.length,
    waterline: fixed.length - pilings.length,
    get wakes() {
      return geometry.instanceCount - contacts.length;
    },
  };
}
