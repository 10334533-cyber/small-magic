import * as T from 'three';

// Broken columns of runoff. The current climbs from below the fault, loses
// cohesion at its tip, then falls back through the gap under gravity.
export function risingWater(parent) {
  const time = { value: 0 },
    height = { value: 0 },
    collapse = { value: 0 };
  const geo = new T.SphereGeometry(1, 9, 7);
  const water = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { time, height, collapse },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float time,height,collapse;varying vec3 waterN;
    void main(){
      vec4 seed=instanceMatrix[3];
      float side=sign(seed.x),a=seed.y,b=seed.z;
      float f=fract(a+time*(.122+.033*b));
      float u=f*(2.-f);
      float phase=seed.x*7.+u*3.8+.57*time;
      float lift=height*(17.+7.*sin(seed.x*53.));
      float x=side*(abs(seed.x)-u*3.+1.33*sin(phase)+b*(.18+u*u*1.55));
      float z=instanceMatrix[0][0]+cos(phase*1.3)*1.42+b*u;
      float y=-3.+u*lift-collapse*collapse*(22.+7.*b);
      float size=(.062+.202*seed.w)*height*(1.-smoothstep(.78,1.,f));
      vec3 p=position*size*vec3(1.,1.+(1.-u)*4.5,1.);
      p.x+=p.y*side*(.36*cos(phase)-.19);
      p.z-=p.y*.29*sin(phase*1.3);
      vec4 view=modelViewMatrix*vec4(vec3(x,y,z)+p,1.);
      waterN=mat3(modelViewMatrix)*normal;
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: `varying vec3 waterN;
    void main(){
      vec3 N=normalize(waterN);
      float edge=1.-abs(N.z);
      float sun=clamp(dot(N,normalize(vec3(-.41,.57,.83))),.0,1.);
      vec3 waterColor=vec3(.018,.21,.32)+vec3(.39,.44,.46)*(sun*.62+edge*edge);
      waterColor+=vec3(1.4)*pow(sun,14.);
      gl_FragColor=vec4(waterColor,.43+.28*edge);
    }`,
    }),
    720,
  );
  const m = new T.Matrix4();
  for (let i = 0; i < water.count; i++) {
    const band = i % 6;
    const x = (band % 2 ? 1 : -1) * [14, 16, 19, 12, 9, 10][band];
    m.elements[0] = [27, 37, 53, 21, 42, 58][band];
    m.elements[12] = x;
    m.elements[13] = (i * 0.618034) % 1;
    m.elements[14] = Math.sin(i * 341.61);
    m.elements[15] = 0.5 + 0.5 * Math.sin(i * 234.18);
    water.setMatrixAt(i, m);
  }
  water.frustumCulled = false;
  water.renderOrder = 5;
  parent.add(water);
  // Broken sections of turf, with a torn, tapered lower face. One batch
  // shares the fault's local coordinates, including during mouse steering.
  const shelf = new T.DodecahedronGeometry(1, 1);
  const xyz = shelf.attributes.position,
    colors = [];
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i),
      y = xyz.getY(i),
      z = xyz.getZ(i);
    const ragged = 0.12 * Math.sin(11 * x + 3 * z) + 0.09 * Math.sin(8 * z - 4 * y);
    const width = 0.78 + 0.25 * y + ragged;
    xyz.setXYZ(i, x * width, y > 0.26 ? 0.44 + 0.075 * y + ragged * 0.38 : y * 0.91 + ragged, z * width);
  }
  shelf.computeVertexNormals();
  for (let i = 0; i < xyz.count; i++) {
    const ny = shelf.attributes.normal.getY(i);
    const c = new T.Color(ny > 0.74 && xyz.getY(i) > 0.36 ? 0x83a637 : xyz.getY(i) > 0.08 ? 0x92613b : 0x624b46);
    c.multiplyScalar(0.73 + 0.45 * ny + 0.16 * shelf.attributes.normal.getX(i));
    colors.push(c.r, c.g, c.b + 0.017);
  }
  shelf.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const slabs = new T.InstancedMesh(shelf, new T.MeshBasicMaterial({ vertexColors: true }), 64);
  parent.add(slabs);
  slabs.frustumCulled = false;
  const pose = new T.Object3D();
  const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  return (t, age) => {
    const clock = age < 0 ? t : t - age + Math.min(age, 0.18);
    time.value = clock;
    collapse.value = ease(0.18, 0.83, age);
    height.value = ease(2.22, 4.86, t);
    water.visible = height.value > 0.02 && age < 0.86;
    slabs.visible = height.value > 0.005 && age < 1.39;
    if (!slabs.visible) return;
    for (let i = 0; i < 64; i++) {
      const side = i % 2 ? 1 : -1,
        seed = i * 75.14;
      const d = (i * 0.61803) % 1,
        z = 15 + 41 * d;
      const lift = ease(1.96 + d, 4.31 + 0.62 * d, clock);
      const release = Math.max(0, age - 0.28 - 0.24 * d);
      const drift = clock * 0.73 + seed;
      const x = side * (7 + 9 * d + 5 * Math.sin(seed * 0.43) + 1.1 * Math.cos(drift) - release * release * 27);
      const y = -3 + lift * (8 + 11 * d + 4.7 * Math.sin(seed) + 1.16 * Math.cos(drift)) - release * release * 37;
      const size = (i % 7 === 0 ? 1.6 + 1.33 * d : 0.27 + 0.74 * d) * lift * (1 - ease(-1, 3, -y));
      pose.position.set(x, y, z + Math.sin(drift * 0.8) * 1.2);
      pose.scale.set(size * 1.33, size * 0.87, size);
      pose.rotation.set(
        0.23 * Math.sin(drift) + release * side,
        seed + 0.18 * clock,
        side * (0.42 * Math.sin(seed + clock * 0.42) + release * 2.7),
      );
      pose.updateMatrix();
      slabs.setMatrixAt(i, pose.matrix);
    }
    slabs.instanceMatrix.needsUpdate = true;
  };
}
