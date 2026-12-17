import * as T from 'three';

// Everything here is in the same local frame as the moving banks.
export const slides = [
  [2.4, -1, 25],
  [3.83, 1, 34],
  [5.54, -1, 19],
  [7.09, 1, 21],
  [8.02, -1, 39],
];
export function fallout(root, sun, rand) {
  const haze = new T.Group();
  root.add(haze);
  const time = { value: 0 },
    strength = { value: 0 },
    light = { value: new T.Vector3() };
  const shared = { time, strength, light };
  function material(vertexShader, fragmentShader, add = true) {
    return new T.ShaderMaterial({
      uniforms: shared,
      transparent: true,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
      side: T.DoubleSide,
      vertexShader: 'uniform float time,strength;uniform vec3 light;' + vertexShader,
      fragmentShader: 'uniform float time,strength;' + fragmentShader,
    });
  }
  const shafts = new T.InstancedMesh(
    new T.PlaneGeometry(),
    material(
      `
    varying vec2 st;
    void main(){
      st=uv;
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      p.xz+=light.xz*(p.y+3.)/max(.25,light.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      `
    varying vec2 st;
    void main(){
      float across=st.x+.016*sin(time*.72+st.y*1.4);
      float f=sin(3.14159*st.y)*smoothstep(.0,.4,min(across,1.-across));
      float stripe=.7+.2*sin(22.*across+time*.31)+.1*cos(61.*across);
      gl_FragColor=vec4(1.,.81,.48,.078*f*stripe*strength);
    }`,
    ),
    8,
  );
  const temp = new T.Object3D();
  for (let i = 0; i < 8; i++) {
    temp.position.set(-12 + i * 3.7, 4, 18 + rand() * 21);
    temp.scale.set(i % 2 ? 2.4 : 8, 27, 1);
    temp.updateMatrix();
    shafts.setMatrixAt(i, temp.matrix);
  }
  const geo = new T.BufferGeometry(),
    grains = [];
  for (let i = 0; i < 950; i++) grains.push(rand() * 38 - 19, rand() * 15 - 5, 4 + rand() * 40);
  geo.setAttribute('position', new T.Float32BufferAttribute(grains, 3));
  const motes = new T.Points(
    geo,
    material(
      `
    varying float shine;
    void main(){
      float seed=position.x*47.+position.z;
      vec3 p=position+vec3(.75*time+sin(seed+.84*time),cos(seed+.9*time)-.48*(time-5.),sin(time+seed));
      vec4 view=modelViewMatrix*vec4(p,1.);
      shine=pow(.5+.5*sin(time*2.3+seed),4.)*smoothstep(1.,7.,-view.z);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(66./max(1.,-view.z),1.,9.);
    }`,
      `
    varying float shine;
    void main(){
      vec2 v=gl_PointCoord-.5;
      gl_FragColor=vec4(1.,.84,.5,strength*shine*exp(-16.*dot(v,v)));
    }`,
    ),
  );
  const dust = new T.InstancedMesh(
    new T.PlaneGeometry(),
    material(
      `
    varying vec2 st;varying float opacity;
    void main(){
      st=uv*2.-1.;
      float f=clamp((time-instanceMatrix[3].y)*.59,0.,1.);
      opacity=sin(f*3.14159);
      vec3 p=vec3(instanceMatrix[3].x,instanceMatrix[1].y,instanceMatrix[3].z);
      p.x-=sign(p.x)*f*3.;
      p.y+=f*3.-f*f*instanceMatrix[2].z;
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.xy+=position.xy*instanceMatrix[0].x*(.22+f);
      gl_Position=projectionMatrix*v;
    }`,
      `
    varying vec2 st;varying float opacity;
    void main(){
      float r=dot(st,st)+.065*sin(13.*st.x+time)*cos(st.y*9.);
      gl_FragColor=vec4(mix(vec3(.31,.229,.16),vec3(.86,.7,.46),st.y*.5+.5),.19*opacity*pow(max(0.,1.-r),3.));
    }`,
      false,
    ),
    slides.length * 22,
  );
  const puffs = Array.from({ length: dust.count }, (_, i) => {
    const [start, side, z] = slides[Math.floor(i / 22)];
    return [side * (10.5 + rand() * 2), start + rand() * 0.68, z + rand() * 6 - 3, 4 + rand() * 6, rand() * 9];
  });
  for (const m of [dust, shafts, motes]) {
    m.frustumCulled = false;
    haze.add(m);
  }
  haze.visible = false;
  return function update(age, ground) {
    if (age < 1.4 || age > 10.65) {
      haze.visible = false;
      return;
    }
    if (!haze.visible) {
      light.value.copy(sun.value).applyAxisAngle(new T.Vector3(0, 1, 0), -root.rotation.y);
      light.value.z *= -1;
      puffs.forEach(([x, start, z, size, drop], i) => {
        temp.position.set(x, start, z);
        temp.scale.set(size, ground(x, z) + 1, drop);
        temp.updateMatrix();
        dust.setMatrixAt(i, temp.matrix);
      });
      dust.instanceMatrix.needsUpdate = true;
    }
    haze.visible = true;
    time.value = age;
    strength.value = T.MathUtils.smoothstep(age, 1.45, 3.8) * (1 - T.MathUtils.smoothstep(age, 7, 10.6));
  };
}
