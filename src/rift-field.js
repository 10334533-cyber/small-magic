import { risingWater } from './rift-rise.js';
import { cascade } from './rift-cascade.js';
import * as T from 'three';
const S = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const V = () => new T.Vector3(),
  TAU = 2 * Math.PI;
export function field(scene, world, worldWave) {
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  const transform = new T.Object3D(),
    color = new T.Color();
  let seed = 731;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function add(geo, mat, count = 0) {
    const obj = count ? new T.InstancedMesh(geo, mat, count) : new T.Mesh(geo, mat);
    if (count) obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    obj.frustumCulled = false;
    group.add(obj);
    return obj;
  }
  const rise = risingWater(group);
  const falls = cascade(group, world);
  const water = falls.group;
  const stream = falls.update;
  const spray = add(new T.PlaneGeometry(1, 1), dustMat(), 34);
  // These shaders read instanceColor. Allocate the attribute before the
  // renderer compiles the still-hidden spell, as it will be used in play.
  spray.setColorAt(0, color);
  function dustMat() {
    return new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 p;varying float a;
      void main(){p=uv*2.-1.;a=instanceColor.r;
        vec4 v=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        v.xy+=position.xy*instanceMatrix[0][0];gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 p;varying float a;
        void main(){float d=dot(p,p);gl_FragColor=vec4(.68,.83,1.,a*(1.-smoothstep(.05,.98,d)));}`,
    });
  }
  spray.material.forceSinglePass = true;
  function foam(t, floor) {
    for (let i = 0; i < 34; i++) {
      const u = (t * 0.45 + i * 0.618) % 1;
      transform.rotation.set(0, 0, 0);
      transform.position.set(
        falls.origin.x + 7.5 + Math.cos(i * 21) * (1.6 + u * 6),
        floor - 16 + u * (11 + 4 * Math.sin(i)),
        30 + Math.sin(i * 34) * 5,
      );
      transform.scale.setScalar(3 + 10 * u);
      transform.updateMatrix();
      spray.setMatrixAt(i, transform.matrix);
      spray.setColorAt(i, color.setRGB(0.144 * Math.sin(Math.PI * u), 0, 0));
    }
    spray.instanceMatrix.needsUpdate = spray.instanceColor.needsUpdate = true;
  }
  let warming = false;
  let waterClock = 0,
    last = null;
  function mark(spring) {
    floor = falls.anchor(spring);
    last = { position: group.position.clone(), angle: group.rotation.y, floor, outlet: falls.origin.clone() };
  }
  function settle(dt, remain) {
    if (warming) return;
    if (!remain || !last) {
      group.visible = false;
      last = null;
      return;
    }
    if (!group.visible) {
      group.position.copy(last.position);
      group.rotation.y = last.angle;
      falls.origin.copy(last.outlet);
      stream(9, waterClock, last.floor);
    }
    group.visible = true;
    for (const m of group.children) m.visible = m === water || m === spray;
    waterClock += dt;
    foam(waterClock, last.floor);
    falls.time.value = waterClock;
  }
  // A low curling sheet of compressed air, thrown out across the poppies.
  const collar = add(
    new T.CylinderGeometry(1.2, 0.62, 1, 152, 14, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { force: { value: 0 } },
      vertexShader: `varying vec2 q;
        void main(){q=uv;vec3 p=position;float a=q.x*6.283185;
          p.y+=q.y*(.16*sin(17.*a)+.13*sin(31.*a)+.05*cos(72.*a));
          p.xz*=1.+.037*sin(24.*a+q.y*3.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 q;uniform float force;
        void main(){
          float a=q.x*6.283185;
          float u=q.y+.054*sin(15.*a)+.021*cos(53.*a+q.y*11.);
          float arc=exp(-abs(u-.67)*44.)+.48*exp(-abs(u-.53)*56.);
          float jet=pow(.5+.5*sin(142.*a+sin(61.*a)*5.+u*6.),5.);
          float veil=sin(q.y*3.14159);
          gl_FragColor=vec4(vec3(1.25,1.02,.71),force*veil*(arc+.11+.54*jet));
        }`,
    }),
  );
  collar.material.forceSinglePass = true;
  collar.renderOrder = 15;
  const count = 1630;
  const shards = add(new T.IcosahedronGeometry(1), new T.MeshBasicMaterial({ vertexColors: true }), count);
  shards.setColorAt(0, color);
  const face = shards.geometry.attributes.normal;
  const shades = [];
  for (let i = 0; i < face.count; i++) {
    const f = 0.55 + 0.37 * face.getY(i) + 0.2 * face.getX(i);
    shades.push(f, f, f + 0.04);
  }
  shards.geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3));
  const splinter = new T.BufferGeometry();
  splinter.setAttribute('position', new T.Float32BufferAttribute([-1, -0.48, 0, 0.86, -0.22, 0, 0.17, 1, 0], 3));
  splinter.setAttribute('bary', new T.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1], 3));
  const panes = add(
    splinter,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 bary;varying vec3 edge;
    void main(){edge=bary;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 edge;
    void main(){
     float rim=min(edge.x,min(edge.y,edge.z));
     vec2 p=gl_FragCoord.xy;
     float s=fract(sin(dot(floor(p*.85),vec2(147.4,53.8)))*18473.);
     float light=exp(-abs(edge.y-.74+.09*sin(edge.x*12.))*9.);
     vec3 c=mix(vec3(.009,.026,.11),vec3(.12,.34,.84),light);
     c+=vec3(2.,2.6,3.4)*(1.-smoothstep(0.,max(.017,fwidth(rim)*1.4),rim));
     c+=step(.989,s)*1.7;
     gl_FragColor=vec4(c,.87);
    }`,
    }),
    120,
  );
  panes.material.forceSinglePass = true;
  const seeds = Array.from({ length: count }, (_, i) => [
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
    rand(),
  ]);
  // Seed-derived tint never changes as a fragment tumbles.
  const shardColors = seeds.map((seed, i) => {
    const petal = i < 1420 && (i % 5 === 0 || i >= 1024);
    const hex = i >= 1420 ? (i % 3 === 0 ? 0x8b6552 : 0x443838)
      : petal ? 0xff2514 : i % 7 === 0 ? 0x76ad21 : i % 3 === 0 ? 0xc0936f : 0x695551;
    return new T.Color(hex).multiplyScalar(0.74 + 0.53 * seed[5]);
  });
  const dust = add(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { clock: { value: 0 } },
      vertexShader: `varying vec2 q; varying vec3 tint;
    void main(){q=uv*2.-1.;tint=instanceColor;
    vec4 mv=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    mv.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
    gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `varying vec2 q;varying vec3 tint;uniform float clock;
    void main(){float d=dot(q,q);if(d>1.)discard;
    float a=.65+.13*sin(q.x*14.+sin(q.y*9.+clock)*3.+clock)+.06*cos(q.y*33.-clock*2.+sin(q.x*17.));
    gl_FragColor=vec4(mix(vec3(.58,.71,.88),vec3(.84,.61,.36),tint.x)*(1.+q.y*.31+tint.z),tint.y*(1.-smoothstep(.0,.94,d))*a);}`,
    }),
    390,
  );
  dust.setColorAt(0, color);
  dust.material.forceSinglePass = true;
  dust.renderOrder = 12;
  const rings = [0, 1, 2].map(() =>
    add(
      new T.RingGeometry(0.989, 1, 124).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: 0xfff3d5,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
    ),
  );
  const flash = add(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { power: { value: 0 } },
      vertexShader: `varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float power;void main(){
    float r=length(q);float shaft=exp(-abs(q.x-.24*q.y)*22.)*max(0.,1.-abs(q.y));
    gl_FragColor=vec4(vec3(1.76,1.02,.39)*power*(shaft*1.6+1.42*pow(max(0.,1.-r),4.)+.47*exp(-abs(q.y)*35.)),1.);
   }`,
    }),
  );
  flash.renderOrder = 16;
  let floor = 0;
  const strikeRing = add(
    new T.RingGeometry(0.85, 1, 96).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xffebbd,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  let soil = 0;
  function turn(forward) {
    group.rotation.y = Math.atan2(forward.x, forward.z) + Math.PI;
  }
  function begin(pos, forward, plant) {
    soil = plant.y - pos.y - 1.22;
    group.position.copy(pos);
    group.rotation.y = Math.atan2(forward.x, forward.z);
    // Local +X is player-right, forward is -Z.
    group.rotation.y += Math.PI;
    group.scale.z = -1;
    const edge = pos.clone().addScaledVector(forward, 32);
    edge.x += 10 * forward.z;
    edge.z -= 10 * forward.x;
    floor = world.ground(edge.x, edge.z) - pos.y;
  }
  function update(t, q, age, active) {
    group.visible = active;
    if (!active) return;
    rise(t, age);
    const plantAge = t - 0.424;
    strikeRing.visible = plantAge >= 0 && plantAge < 0.48;
    if (strikeRing.visible) {
      strikeRing.position.set(0.735, soil + 0.14, 0.24);
      strikeRing.scale.setScalar(0.13 + 2.9 * (1 - (1 - plantAge / 0.48) ** 3));
      strikeRing.material.opacity = 1 - S(0.02, 0.45, plantAge);
    }
    waterClock = t;
    water.visible = true;
    stream(age, t, floor);
    spray.visible = age > 1.8;
    if (spray.visible) foam(t, floor);
    const wave = S(0.51, 1.39, age);
    collar.visible = wave > 0 && wave < 1;
    if (collar.visible) {
      const r = 3 + wave * 21;
      collar.scale.set(r, 2 + wave * 5, r);
      collar.position.set(0, 0.95 + wave, 15);
      collar.material.uniforms.force.value = 1.33 * (1 - S(0.83, 1.36, age));
    }
    const weight = S(0.42, 1.63, t) * (1 - S(0.18, 0.45, age)),
      fade = 1 - S(2.4, 6, age);
    const lift = S(1.42, 3.63, t) * (1 - S(0.12, 0.46, age));
    let n = 0,
      np = 0,
      nd = 0;
    for (let i = 0; i < count; i++) {
      const [a, b, c, d, e, f, g, h] = seeds[i],
        s = i % 2 ? 1 : -1;
      const petal = i < 1420 && (i % 5 === 0 || i >= 1024);
      let x, y, z, scale;
      // The pebbles suspended around the grip fall away before the crushed soil erupts.
      const travel = age - 0.47 - d * 0.58;
      if (i < 1024 && travel > 0 && i % 3 === 1) continue;
      if (i >= 1420) {
        // Soil and rock torn out along the seam fly across one another in converging fans.
        const u = age - 0.448 - 0.43 * d;
        if (u <= 0) continue;
        x = s * (3.2 + 8 * a - u * (6 + 15 * b));
        y = -1.3 + u * (13 + 16 * c) - 13 * u * u;
        z = 10 + d * 47 + u * (f - 0.65) * 13;
        if (y < -2 || z < 0) continue;
        scale = (0.09 + 0.66 * h ** 3) * S(0, 0.115, u) * (1 - S(-0.7, 2, -y));
      } else if (i < 156 && t < 1.55) {
        const u = plantAge - 0.086 * a;
        if (u < 0) continue;
        const r = 0.11 + u * (1.3 + 3 * b);
        x = 0.735 + Math.cos(c * TAU) * r;
        z = 0.24 + Math.sin(c * TAU) * r;
        y = soil + 0.04 + u * (1.6 + 4.4 * e) - 7.5 * u * u;
        if (y < soil) continue;
        scale = (0.015 + 0.052 * f) * (1 - S(0.42, 0.83, u));
      } else if (i >= 1024) {
        const u = age - 0.57 - 0.24 * c;
        if (u < 0 || u > 1.65) continue;
        const r = 1 + u * (7 + 13 * e);
        x = s * (0.18 + r * (0.22 + 0.83 * a)) + 0.32 * Math.sin(8 * u + 6 * b) * u;
        z = 5 + 3 * b - (1 - Math.exp(-1.7 * u)) * (6 + 7 * f);
        y = 0.19 + u * (1 + 8 * d) - 4.6 * u * u + 0.1 * Math.sin(13 * u + 5 * d);
        if (z < -6 || y < 0) continue;
        scale = (0.021 + 0.076 * h) * S(0, 0.09, u) * (1 - S(0.82, 1.65, u)) * S(-4.9, -2.3, z);
      } else if (travel > 0) {
        if (fade <= 0) break;
        const radius = travel * (3 + 12 * e);
        x = s * (a * 10 + radius);
        y = travel * (6 + 16 * c) - 8.1 * travel * travel + b * 1.7;
        z = 10 + d * 63 + travel * (g - 0.59) * 18;
        if (y < -0.8 || z < -4) continue;
        scale = (petal ? 0.11 : 0.049 + 0.49 * h ** 4) * fade * S(0, 0.13, travel) * S(-0.8, 0.1, y) * S(-2, 3, z);
      } else if (i < 250) {
        x = s * (0.6 + a * 5.1);
        y = weight * (b * 0.91 + 0.33 * Math.sin(3 * t + 32 * d) + lift * 2 * e);
        z = c * 7 - 1.7;
        scale = (0.012 + h * 0.066) * weight;
      } else {
        if (lift <= 0) continue;
        let u = 1 - ((b + t * (0.12 + 0.12 * a)) % 1);
        x = s * (1.4 + e * 12 + 5 * Math.cos(u * 3.14159));
        y = (1 - u * u) * (0.34 + 0.66 * c) * lift * (s > 0 ? 18 : 28) - 2;
        z = 10 + 54 * g;
        scale = (petal ? 0.16 : 0.061 + 0.83 * h ** 6) * lift * Math.sin(u * Math.PI);
      }
      if (scale < 0.003) continue;
      transform.position.set(x, y, z);
      const spin = t * (petal ? 1.25 : 0.61 + 0.32 * b);
      transform.rotation.set(spin * (2 + 4 * b) + a * 40, d * 39 + spin * 3, h * 4 + spin);
      transform.scale.set(scale, scale * (petal ? 0.13 : 0.38 + e), scale * (0.4 + c));
      transform.updateMatrix();
      shards.setColorAt(n, shardColors[i]);
      shards.setMatrixAt(n++, transform.matrix);
    }
    for (let i = 0; i < 120; i++) {
      const [a, b, c, d, e, f] = seeds[i],
        u = age - 0.13 - d * 0.26;
      if (u <= 0 || u > 2.5) continue;
      const h = 8 + c * 23 + 5 * u - 4.9 * u * u;
      if (h < -1) continue;
      const size = (0.11 + e ** 7 * 4.1) * S(0, 0.19, u) * (1 - S(0.54 + 0.34 * b, 1.22 + 0.41 * b, u));
      transform.position.set((a - 0.5) * (16 + u * 29), h, 12 + 23 * b - u * 3);
      transform.rotation.set(d + u, c * 2 + u * 1.35, f * 6 + u);
      transform.scale.set(size * 1.68, size, 1);
      transform.updateMatrix();
      panes.setMatrixAt(np++, transform.matrix);
    }
    transform.rotation.set(0, 0, 0);
    for (let i = 0; i < 150; i++) {
      const [a, b, c, d, e, f] = seeds[i];
      const smoke = age > 0.45 + d * 0.56;
      const u = smoke ? age - 0.45 - d * 0.56 : (a + 0.23 * t) % 1;
      const alpha = smoke ? S(0, 0.17, u) * (1 - S(0.65, 3.4, u)) * 0.27 : lift * 0.17 * Math.sin(u * Math.PI);
      if (alpha < 0.001) continue;
      const radius = smoke ? 4 + Math.sqrt(u) * (4 + 6 * b) : 6 + 10 * u;
      transform.position.set(
        smoke ? (i % 2 ? 1 : -1) * (1 + b * 9 + u * (4 + 10 * c)) : (b - 0.5) * 24,
        smoke ? u * (0.8 + c * 3.8) : u * 5 - 2,
        15 + d * 49,
      );
      transform.scale.set(radius, radius * (0.65 + 0.35 * e), 1);
      transform.updateMatrix();
      dust.setColorAt(nd, color.setRGB(smoke ? 1 : 0, alpha, f * 0.42));
      dust.setMatrixAt(nd++, transform.matrix);
    }
    // Dust breaks free just behind the advancing ground crest. The field
    // clock is delayed for the initial impact; recover the actual wave radius.
    const radius = worldWave();
    if (radius > 0)
      for (let i = 0; i < 240; i++) {
        const [a, b, c, d, e, f] = seeds[i];
        const x = (i % 2 ? 1 : -1) * (13 + 67 * b),
          z = 19 + 82 * a;
        const dist = Math.hypot(x * 0.85, z - 12);
        const u = (radius - dist + 4) / 28;
        if (u < 0 || u > 1.13) continue;
        const size = 6 + 6 * c + u * 8;
        transform.position.set(x, 2 + u * (4 + 5 * e) + 4 * Math.exp(-18 * u * u), z);
        transform.scale.set(size, size * (0.49 + 0.35 * d), 1);
        transform.updateMatrix();
        dust.setColorAt(nd, color.setRGB(0.79, 0.46 * Math.sin(u * 2.77) * (1 - S(82, 111, dist)), 0.21 * f));
        dust.setMatrixAt(nd++, transform.matrix);
      }
    dust.material.uniforms.clock.value = t;
    for (const [m, k] of [
      [dust, nd],
      [shards, n],
      [panes, np],
    ]) {
      m.count = k;
      m.visible = k > 0;
      if (k) {
        // The pools can be much bigger than the current draw. Only the
        // active prefix has been filled. Three consumes the ranges on upload.
        m.instanceMatrix.clearUpdateRanges();
        m.instanceMatrix.addUpdateRange(0, k * 16);
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) {
          m.instanceColor.clearUpdateRanges();
          m.instanceColor.addUpdateRange(0, k * 3);
          m.instanceColor.needsUpdate = true;
        }
      }
    }
    rings.forEach((m, i) => {
      const u = age - 0.49 - i * 0.22;
      m.visible = u > 0 && u < 1.5;
      if (!m.visible) return;
      m.position.set(0, 1.4 + i * 1.9, 25 + i * 5);
      m.scale.setScalar(1 + u * (60 + i * 11));
      m.material.opacity = 0.47 * (1 - S(0.05, 1.22, u));
      m.rotation.z = (i - 1) * 0.11;
    });
    flash.position.set(0, 6, 13);
    flash.rotation.y = Math.PI;
    flash.material.side = T.DoubleSide;
    flash.scale.set(56, 53, 1);
    flash.visible = age > 0.31 && age < 2.1;
    flash.material.uniforms.power.value = 0.73 * S(0.47, 0.66, age) * (1 - S(0.76, 1.47, age));
  }
  return {
    // Draw the pool, rock faces and spray once during loading. Their first use
    // would otherwise compile three new programs in the middle of the blast.
    warm(on) {
      if (warming === on) return;
      warming = on;
      if (on) {
        falls.anchor();
        group.position.y = -5000;
        update(7, 0, 1.9, true);
        rise(5, -1);
        // These materials are otherwise first drawn during plant, lift and contact.
        strikeRing.visible = collar.visible = true;
        panes.visible = true;
        if (!panes.count) panes.count = 1;
      } else {
        group.visible = false;
        group.position.y = 0;
      }
    },
    settle,
    turn,
    mark,
    begin,
    update,
    clear() {
      group.visible = false;
    },
  };
}
