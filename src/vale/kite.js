import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, Vector3, Vector4 } from 'three';
import { shadowed } from '../air.js';

// The road from Bellbridge turns towards the coast here. A branch of the
// big pine has caught one wing of a kite. Its faces look up and down the road.
const along = new Vector3(1, 0, 0.3).normalize();
const out = new Vector3(along.z, 0, -along.x);
const up = new Vector3(0, 1, 0);

function makeKite(tree) {
  const positions = [],
    colours = [],
    rig = [],
    indices = [];
  const tone = new Color();
  function vertex(p, colour, u = 0, v = 0, kind = 0, t = 0) {
    const i = positions.length / 3;
    positions.push(p.x, p.y, p.z);
    tone.set(colour);
    colours.push(tone.r, tone.g, tone.b);
    rig.push(u, v, kind, t);
    return i;
  }
  function strip(a, b, c, d) {
    indices.push(a, b, c, b, d, c);
  }
  // Tapered lengths of wood, bamboo and fibre. Buried ends need no caps.
  function stick(a, b, r, s, colour, sides = 4) {
    const axis = b.clone().sub(a).normalize();
    const x = new Vector3().crossVectors(axis, Math.abs(axis.y) < 0.96 ? up : out).normalize();
    const y = new Vector3().crossVectors(axis, x);
    const first = positions.length / 3;
    for (let i = 0; i < sides; i++) {
      const angle = (2 * Math.PI * i) / sides;
      const n = x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(y, Math.sin(angle));
      vertex(a.clone().addScaledVector(n, r), colour);
      vertex(b.clone().addScaledVector(n, s), colour);
      const j = first + 2 * i,
        k = first + 2 * ((i + 1) % sides);
      strip(j, k, j + 1, k + 1);
    }
  }
  const { h, r } = tree;
  const limb = (reach, lift, offset) =>
    out
      .clone()
      .multiplyScalar(r * reach)
      .addScaledVector(along, r * offset)
      .setY(lift * h);
  // Through the third whorl of the generated pine, then into a fork that
  // straddles the left-hand cane. The snag is shared by the twig and sail.
  const elbow = limb(0.913, 0.41, -0.026),
    snag = limb(1.083, 0.37, -0.007);
  const fork = elbow.clone().lerp(snag, 0.55);
  const spur = limb(1.08, 0.409, -0.075);
  stick(limb(0, 0.342, 0), elbow, 0.104, 0.065, 0x654128, 5);
  stick(elbow, snag, 0.065, 0.036, 0x975532, 5);
  stick(fork, spur, 0.038, 0.009, 0xa06737);
  stick(snag, limb(1.115, 0.353, 0.014), 0.036, 0.008, 0x8f502e);
  stick(snag, limb(1.121, 0.375, 0.041), 0.025, 0.006, 0xad6936);
  // A few sprays curl over the fork. Keep them on the actual wood so a
  // sparser version of the parent canopy still has an unbroken silhouette.
  function needles(a, b, size) {
    for (let i = 0; i < 9; i++) {
      const t = i / 9,
        side = i % 2 ? 1 : -1;
      const stem = a.clone().lerp(b, t);
      const edge = stem
        .clone()
        .lerp(b, 0.29)
        .addScaledVector(out, 0.041 * size);
      const tip = stem
        .clone()
        .addScaledVector(out, side * (0.105 + 0.097 * t) * size)
        .addScaledVector(up, (0.087 + 0.139 * t) * size)
        .addScaledVector(along, 0.193 * size * Math.sin(i * 4.8));
      indices.push(vertex(stem, 0x20462e), vertex(edge, 0x3a734f), vertex(tip, side > 0 ? 0x6f9048 : 0x477456));
    }
  }
  needles(fork, spur, 0.9);
  needles(fork, elbow, 1.17);

  const tilt = 0.36;
  const across = out.clone().applyAxisAngle(along, tilt);
  const spine = up.clone().applyAxisAngle(along, tilt).applyAxisAngle(across, -0.139);
  const face = new Vector3().crossVectors(across, spine);
  const center = snag.clone().addScaledVector(across, 0.89).addScaledVector(face, -0.068);
  // The bowed spars keep the edges under tension. Four linen panels fill
  // independently with wind. UV coordinates follow the cloth, including tears.
  const sail = (u, v, z = 0) =>
    center
      .clone()
      .addScaledVector(across, 0.89 * u)
      .addScaledVector(spine, v * (v < 0 ? 1.33 : 0.844))
      .addScaledVector(face, 0.068 * u * u + z);
  const red = 0xf63321,
    faded = 0xd42519,
    linen = 0xffefc7,
    straw = 0xf4c473;
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const colour = side === end ? linen : end > 0 ? red : faded;
      const cloth = (u, v) => {
        const air = 27 * u * v * Math.max(0, 1 - u - v);
        return vertex(sail(side * u, end * v, air * 0.119), colour, side * u, end * v, 1, air);
      };
      const rows = [];
      const steps = 5;
      for (let i = 0; i <= steps; i++) {
        const row = [];
        for (let j = 0; j <= steps - i; j++) row.push(cloth(i / steps, j / steps));
        rows.push(row);
      }
      for (let i = 0; i < steps; i++)
        for (let j = 0; j < steps - i; j++) {
          const a = rows[i][j],
            b = rows[i + 1][j],
            c = rows[i][j + 1];
          if (i + j < steps - 1) strip(a, b, c, rows[i + 1][j + 1]);
          else if (end < 0 && i === (side < 0 ? 3 : 1)) {
            // Lost stitches at the hem. Each split is cut into the silhouette.
            const u = (i + 0.494) / steps,
              v = 1 - u;
            const notch = side > 0 ? 0.091 : 0.052;
            const lip = cloth(u + 0.022, v - 0.022),
              snip = cloth(u - notch, v - 0.005),
              edge = cloth(u - 0.022, v + 0.022);
            indices.push(a, b, lip, a, lip, snip, a, snip, edge, a, edge, c);
            stick(sail(side * (u + 0.022), -v + 0.022), sail(side * (u + 0.057), -v - 0.068), 0.008, 0.002, straw, 3);
          } else indices.push(a, b, c);
        }
    }

  const cane = 0xcd8539,
    wrap = 0x8c3920;
  stick(sail(0, -1.025, -0.029), sail(0, 1.043, -0.029), 0.023, 0.015, cane, 5);
  for (let i = -2; i < 2; i++) stick(sail(i * 0.52, 0, -0.029), sail((i + 1) * 0.52, 0, -0.029), 0.02, 0.02, cane, 5);
  stick(sail(0.013, -0.088, -0.052), sail(-0.013, 0.138, -0.052), 0.037, 0.036, straw, 6);
  for (const side of [-1, 1]) {
    stick(sail(0.924 * side, 0, -0.014), sail(1.035 * side, 0, -0.014), 0.03, 0.028, wrap, 5);
    stick(sail(0.967 * side, 0, -0.014), sail(0.998 * side, 0, -0.014), 0.032, 0.032, linen, 5);
  }
  // A slack bridle loops over the twig. The two strands meet behind the sail.
  const loop = sail(-0.513, 0.129, -0.245);
  stick(sail(-0.98, 0), loop, 0.009, 0.008, straw, 3);
  stick(loop, sail(0, 0.56, -0.02), 0.008, 0.009, straw, 3);
  stick(loop, sail(0.021, -0.529, -0.019), 0.008, 0.009, straw, 3);

  // Narrow twisted ribbon. Each scrap uses exactly the motion of its knot.
  const root = sail(0, -1, -0.011);
  const tail = (t, x = 0, y = 0, z = 0) =>
    root
      .clone()
      .addScaledVector(out, x)
      .addScaledVector(along, z)
      .addScaledVector(up, -2.32 * t + y);
  const count = 18;
  // Store complete knots with their part of the ribbon. If a spell cuts
  // a pit under the tree, trailing fragments can come away in one draw.
  const hems = [indices.length];
  function scrap(j) {
    const t = j / count;
    for (const side of [-1, 1]) {
      const bend = (j === 6 ? 1 : -1) * side;
      const rag = (x, y, z) => vertex(tail(t, side * x, y + 0.32 * x * bend, z), j === 6 ? linen : straw, x * 2, y * 2, 3, t);
      const a = rag(0, -0.026, 0),
        b = rag(0, 0.026, 0),
        c = rag(0.157, -0.078, 0.067),
        d = rag(0.139, 0.073, 0.039);
      const e = rag(0.294, -0.119, -0.021),
        f = rag(0.238, 0.006, 0.014),
        g = rag(0.313, 0.104, 0.066);
      strip(a, b, c, d);
      indices.push(c, e, f, c, f, d, d, f, g);
    }
  }

  for (let j = 0; j <= count; j++) {
    const t = j / count,
      turn = 1.1 * Math.sin(7.93 * t + 0.177);
    const w = 0.059 - 0.021 * t;
    for (const side of [-1, 1]) {
      const p = tail(t, side * w * Math.cos(turn), 0, side * w * Math.sin(turn));
      const i = vertex(p, j % 6 === 3 ? faded : red, side, t, 2, t);
      if (side === 1 && j) strip(i - 3, i - 2, i - 1, i);
    }
    if (j === 6 || j === 13) scrap(j);
    if (j > 0) hems.push(indices.length);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('dyed', new Float32BufferAttribute(colours, 3));
  g.setAttribute('sewn', new Float32BufferAttribute(rig, 4));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.boundingSphere.radius += 1.68;
  return { geometry: g, hems };
}

// One opaque draw, including the sticks and trailing thread. The same wind
// phase, root and shake used by the pine move the complete fitting together.
function kiteMaterial(air, weather) {
  const shared = /* glsl */ `
    uniform vec4 uKiteWeather;
    varying vec3 vInk;
    varying vec4 vSeam;
    varying vec3 vKitePos;
  `;
  const m = shadowed(air, {
    key: 'vale-kite-v1',
    side: DoubleSide,
    vertexPars: shared + 'attribute vec3 dyed; attribute vec4 sewn;\n',
    fragmentPars: shared,
    vertex: /* glsl */ `
      vec3 transformed=position;
      vec3 origin=modelMatrix[3].xyz;
      float k=dot(origin.xz,vec2(.31,.15))+uNow*1.7;
      float breeze=.78*sin(k)+.22*sin(6.1*k+position.x*3.);
      float sway=breeze*uWind.z*.0935+uKiteWeather.w*cos(k*14.)*.53;
      transformed.xz+=uWind.xy*sway*mix(.342,.37,smoothstep(0.,2.8,length(position.xz)));
      float gust=min(uWind.z*1.36,1.25)*(1.-clamp(uKiteWeather.y,0.,1.)*.88);
      if(sewn.z==1.) {
        float puff=sewn.w*gust*(.047*sin(k+sewn.y*2.3)+.018*sin(k*3.1-sewn.x*3.));
        transformed.xz+=puff*vec2(.958,.287);
      } else if(sewn.z>=2.) {
        float t=sewn.w;
        // Integrate a turning unit tangent along 2.5 m of ribbon. When
        // the wind lifts a loop it takes up slack instead of stretching.
        float phase=-2.08*uNow;
        float wave=phase+5.76*t;
        vec2 crosswind=vec2(.287,-.958);
        vec2 drift=uWind.xy*(.13+.215*gust)+crosswind*(.191+.063*gust*sin(k));
        vec3 pull=normalize(vec3(drift.x,-1.,drift.y));
        vec3 bend=normalize(vec3(crosswind.x,dot(crosswind,drift),crosswind.y));
        vec3 twist=cross(pull,bend);
        float swing=.256+.77*gust;
        transformed.y+=2.32*t;
        transformed+=t*pull*sqrt(6.25-swing*swing)+swing/5.76*(
          bend*(sin(wave)-sin(phase))+twist*(cos(wave)-cos(phase)));
        if(sewn.z==3.)transformed.y+=.09*gust*sewn.x*sin(wave*2.38);
      }
      vKitePos=origin+transformed;
      vInk=dyed;
      vSeam=sewn;
    `,
    fragment: /* glsl */ `
      // The free camera and airborne players can move inside a leaf.
      if(distance(vKitePos,cameraPosition)<.89)discard;
      vec3 paper=vInk;
      vec2 st=vSeam.xy;
      float kind=vSeam.z;
      float fade=aNoise(5.4*st+vec2(2.41,4.3));
      float edge=abs(st.x)+abs(st.y);
      float aa=max(.001,fwidth(edge)*.61);
      vec3 n=normalize(cross(dFdx(vKitePos),dFdy(vKitePos)));
      if(kind>.5 && kind<1.5) {
        // Rolled red hem, flax piping and a small four-point wind rose.
        vec3 flax=vec3(1.,.718,.297);
        vec3 dye=vec3(.76,.024,.009);
        float pipe=smoothstep(.787-aa,.787+aa,edge)-smoothstep(.833-aa,.833+aa,edge);
        paper=mix(paper,flax,pipe);
        paper=mix(paper,dye,smoothstep(.833-aa,.833+aa,edge));
        paper*=1.-.42*smoothstep(.952-aa,.952+aa,edge);
        float seam=abs(edge-.899);
        float thread=sin((st.x-st.y)*98.);
        paper=mix(paper,flax,(1.-smoothstep(.003,.012+aa,seam))*smoothstep(-.16,.21,thread)
          *(1.-smoothstep(.009,.042,aa)));
        vec2 q=abs(st*vec2(1.,st.y>0. ? .89 : 1.33));
        float rose=max(q.x,q.y)+2.44*min(q.x,q.y);
        paper=mix(paper,dye,1.-smoothstep(.394-aa,.394+aa,rose));
        paper=mix(paper,vec3(1.,.855,.493),1.-smoothstep(.296-aa,.296+aa,rose));
        // The cross binding stays on the reed side. Just its short
        // diagonal stitches and the red centre patch show through.
        float seamLine=min(q.x,q.y);
        float stitch=sin(102.*max(q.x,q.y));
        paper*=.81+.19*smoothstep(.0,.027+aa,seamLine);
        paper=mix(paper,flax,.47*(1.-smoothstep(.005,.015+aa,seamLine))*smoothstep(.1,.4,stitch)
          *(1.-smoothstep(.012,.035,aa)));
        paper=mix(paper,dye,1.-smoothstep(.061-aa,.061+aa,q.x+q.y));
        paper*=.86+.23*vSeam.w+.17*fade;
      } else if(kind>1.5 && kind<2.5) {
        paper*=.86+.27*fade;
        paper=mix(paper,vec3(.99,.597,.213),smoothstep(.53,.91,abs(st.x))*.76);
      }
      // Sun bleaching at the folds and broken fibres around the old seams.
      float fleck=aNoise(44.*st+fade);
      if(kind>.5) {
        paper*=.88+.17*fleck;
        paper=mix(paper,vec3(.81,.488,.235),.19*smoothstep(.61,.87,fade+.17*fleck));
      }
      float burn=clamp(uKiteWeather.x,0.,1.);
      float coal=smoothstep(.12,.87,burn+.22*(fleck-.5));
      if(kind>.5 && burn>.24 && burn+.44*fade+.17*fleck>1.05)discard;
      paper=mix(paper,vec3(.052,.024,.013),coal);
      paper=mix(paper,uFrost,min(1.,uKiteWeather.y*(.79+.21*n.y)));
      float sun=kind>.5 ? .39+.56*abs(dot(n,uSun)) : max(0.,dot(n,uSun));
      vec3 result=lit(paper,clamp(outgoingLight.g,0.,1.)*sun,.76+.23*n.y);
      if(kind>.5)result+=paper*.149;
      result+=paper*lamps(vKitePos)+uKiteWeather.z*vec3(1.37,.26,.019)*(.56+.41*sin(uNow*11.+fade*6.));
      gl_FragColor=vec4(air(result,vKitePos),1.);
    `,
  });
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.uKiteWeather = { value: weather };
  };
  return m;
}

// Use the living root at the turn in the road. A different layout can omit
// the pine without silently transferring the kite to another owner.
export function createKite(ctx) {
  const empty = { update() {}, reset() {}, dispose() {} };
  if (ctx.headless) return empty;
  const tree = ctx.world.trees.find((t) => t?.kind === 'pine' && Math.abs(t.x - 135.83) < 0.01 && Math.abs(t.z - 56.56) < 0.01);
  if (!tree) return empty;
  const weather = new Vector4();
  const { geometry, hems } = makeKite(tree);
  const home = tree.y;
  const mesh = new Mesh(geometry, kiteMaterial(ctx.air, weather));
  mesh.name = 'Bellwater / roadside kite';
  mesh.receiveShadow = true;
  mesh.visible = false;
  ctx.scene.add(mesh);
  let disposed = false;
  function update(dt, camera = ctx.camera) {
    if (disposed) return;
    const radius = ctx.quality === 'low' ? 79 : ctx.quality === 'high' ? 133 : 104;
    const drop = home - tree.y;
    if (tree.y !== mesh.position.y) {
      // The moving ribbon clears the lane by over 2.5 m. A narrow dig under
      // the trunk can leave the ground below the kite at its old height.
      const lost = Math.ceil((Math.max(0, drop - 0.05) * (hems.length - 1)) / 2.5);
      geometry.setDrawRange(0, hems[Math.max(0, hems.length - 1 - lost)]);
    }
    mesh.position.set(tree.x, tree.y, tree.z);
    mesh.visible =
      !!camera &&
      !tree.down &&
      !tree.gone &&
      drop < 2.43 &&
      tree.burnt < 0.9 &&
      camera.position.distanceToSquared(mesh.position) < radius * radius;
    if (mesh.visible) weather.set(tree.burnt, tree.frost, tree.burning, tree.shake);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    ctx.scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  update(0);
  return { update, reset: () => update(0), dispose };
}
