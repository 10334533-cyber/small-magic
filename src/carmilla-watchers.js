// Those who watch Carmilla's Court from its seats, drawn: 354 of them in three rows round her floor, in one draw. They
// were a lathe for a body, a ball for a head, a disc for a mask and two boxes for hands, all clapping on one sine; now
// each is a person of her ball, made of her dancers' cloth (tools/carmilla-dancer-model.py, STAGE 'watcher', brought
// out by tools/carmilla-dancer-export.py as public/models/carmilla-watcher.bin): a cloak behind, a mantle edged in dull
// gold, a doublet, sleeves and gloves, breeches and boots, a cowl about a dark head and her mask on it, sat on a low
// stool cushioned in wine.
//
// The file holds ONE shape, sat upright, and twelve joints; this vertex shader poses it, each joint turned about its
// own head in its parent's posed frame (Ry * Rx * Rz, as `pose_points` in the model's script), two joints a point:
//   - which way it sits (upright, looking down to the floor; leant back, the right leg crossed over the left; leant
//     forward, eager, knees apart, a foot drawn back): chosen by its own `aPh`;
//   - its clap (the forearms turned in until the palms meet), in its own time, some of them resting a while;
//   - the cheer (`uCheer`): on their feet, arms up, clapping over their heads; which of them, as today (a little under
//     half, by `aPh`), and, when `uWave.z` is above 0, only those near a front running round the ring: `uWave` is
//     (the angle round the ring where it began, how far round the front has run each way, how wide it is), radians,
//     the angle as atan2(z, x) about the stands' middle. Left at (0, 0, 0) it is today's cheer, everyone at once.
//     The cheer's motion (when the front runs, how fast) is combat's: it writes `uWave`, nothing else is needed.
// What src/carmilla.js writes for each is as it was: the instance matrix (its seat), `aCol` (its colour) and `aPh` (its
// own number, 0 to 1); `uCheer`, `uK` (the Court rising: they take their seats in a wave) and `uGo` are hers.
import * as THREE from 'three';

function parse(buf) {
  const dv = new DataView(buf), magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'LIZW') throw new Error('not a watcher file: ' + magic);
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  const A = {}; let o = 8 + hl;
  head.arrays.forEach((n, i) => { A[n] = o; o += head.sizes[i]; });
  return { head, A };
}
const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const v3 = (a) => `vec3(${a.map((x) => (+x).toFixed(5)).join(', ')})`;

/** The vertex shader, written for the joints the file names: each joint's matrix made in order, parents first. */
function vertexShader(head) {
  const J = head.joints, hips = head.names.indexOf('Hips'), headJ = head.names.indexOf('Head'), chest = head.names.indexOf('Chest');
  const lines = J.map((j, i) => {
    const life = i === headJ ? ' + vec3(0.0, 0.42 * look, 0.0)' : i === chest ? ' + vec3(0.025 * breath, 0.0, 0.0)' : '';
    const e = `mix(uSit[k * ${J.length} + ${i}], uCheerP[${i}], up) + uClapP[${i}] * clap${life}`;
    const m = `jm(${v3(j.head)}, ${e}, ${i === hips ? 'uLift * up' : 'vec3(0.0)'})`;
    return `        M[${i}] = ${j.parent < 0 ? m : `M[${j.parent}] * ${m}`};`;
  }).join('\n');
  return /* glsl */ `attribute vec4 aDye; attribute vec4 aRig; attribute vec2 aUv; attribute vec3 aCol; attribute float aPh;
      uniform float uT; uniform float uCheer; uniform float uK; uniform float uGo; uniform vec3 uWave; uniform vec3 uRing;
      uniform vec3 uSit[${3 * J.length}]; uniform vec3 uClapP[${J.length}]; uniform vec3 uCheerP[${J.length}]; uniform vec3 uLift;
      varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCol; varying float vPh; varying vec2 vUv;
      mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
      mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
      mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
      // (a joint: turned about its own head, and moved by off)
      mat4 jm(vec3 h, vec3 e, vec3 off) { mat3 r = ry(e.y) * rx(e.x) * rz(e.z); return mat4(vec4(r[0], 0.0), vec4(r[1], 0.0), vec4(r[2], 0.0), vec4(h + off - r * h, 1.0)); }
      void main() {
        // (which way it sits: its own, for good)
        int k = int(floor(fract(aPh * 5.37) * 2.999));
        // (on its feet for the cheer: as many as before; and, when a wave is asked, only those its front is passing)
        float wave = 1.0;
        if (uWave.z > 0.0) {
          vec2 d = instanceMatrix[3].xz - uRing.xz; float a = atan(d.y, d.x);
          float da = abs(mod(a - uWave.x + 3.14159265, 6.2831853) - 3.14159265);
          wave = 1.0 - smoothstep(0.0, uWave.z, abs(da - uWave.y));
        }
        float up = uCheer * step(0.55, fract(aPh * 7.3)) * wave;
        // (its clap, in its own time; now and then it rests its hands a while; on its feet it claps whatever)
        float clap = smoothstep(-0.2, 0.9, sin(uT * (7.0 + 4.0 * fract(aPh * 3.7)) + aPh * 40.0));
        clap *= max(smoothstep(-0.35, 0.25, sin(uT * 0.37 + aPh * 17.0)), up);
        float look = sin(uT * 0.23 + aPh * 31.0) * smoothstep(0.2, 0.8, sin(uT * 0.11 + aPh * 9.0)), breath = sin(uT * 1.7 + aPh * 20.0);
        mat4 M[${J.length}];
${lines}
        int b1 = int(aRig.y + 0.5), b2 = int(aRig.z + 0.5); float w = aRig.w;
        vec4 p4 = vec4(position, 1.0);
        vec3 p = (M[b1] * p4).xyz * w + (M[b2] * p4).xyz * (1.0 - w);
        vec3 nn = mat3(M[b1]) * normal * w + mat3(M[b2]) * normal * (1.0 - w);
        // (they take their seats as her Court rises, each a moment after the last; and are gone with it)
        p *= clamp(uK * 2.2 - 0.9 - fract(aPh * 9.1) * 0.25, 0.0, 1.0) * (1.0 - uGo);
        vL = position; vPart = aRig.x; vPh = aPh; vUv = aUv;
        vCol = aDye.a > 0.5 ? aCol * aDye.r : aDye.rgb;
        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0); vW = wp.xyz;
        vN = normalize(mat3(modelMatrix * instanceMatrix) * nn);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`;
}

/**
 * The watchers' draw. Returns at once (the mesh made, hidden, empty: nothing drawn before the file has come, never a
 * lathe) and fills it when the file has come. { mesh, aCol, aPh, uWave, uRing, ready, head }.
 */
export function createWatchers({ scene, uSun, clock, count, maskGeo, MASK_GLSL, uCheer, uK, uGo, stands = null, compile = null, url = './models/carmilla-watcher.bin' }) {
  const geo = new THREE.BufferGeometry();
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3), aPh = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  geo.setAttribute('aCol', aCol); geo.setAttribute('aPh', aPh);
  const uWave = { value: new THREE.Vector3() }, uRing = { value: new THREE.Vector3() };
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), count); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  // (the ring's middle is where her stands are laid)
  if (stands) mesh.onBeforeRender = () => uRing.value.copy(stands.position);
  const made = { mesh, aCol, aPh, uWave, uRing, head: null, ready: null };
  made.ready = fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then((buf) => {
    const { head, A } = parse(buf), N = head.verts, J = head.joints.length;
    const mg = maskGeo(4).translate(...head.mask), MN = mg.attributes.position.count, T = N + MN;
    const P = new Float32Array(T * 3), NO = new Float32Array(T * 3), D = new Float32Array(T * 4), rig = new Float32Array(T * 4), uv = new Float32Array(T * 2);
    P.set(new Float32Array(buf.slice(A.position, A.position + N * 12)));
    const nb = new Int8Array(buf, A.normal, N * 4), cb = new Uint8Array(buf, A.colour, N * 4), pt = new Uint8Array(buf, A.part, N), bn = new Uint8Array(buf, A.bones, N * 4), wt = new Uint8Array(buf, A.weights, N * 4);
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 3; k++) NO[i * 3 + k] = nb[i * 4 + k] / 127;
      if (cb[i * 4 + 3] > 127) { D[i * 4] = (cb[i * 4] / 255) * 2; D[i * 4 + 3] = 1; } else for (let k = 0; k < 3; k++) D[i * 4 + k] = lin(cb[i * 4 + k]);
      rig[i * 4] = pt[i]; rig[i * 4 + 1] = bn[i * 4]; rig[i * 4 + 2] = bn[i * 4 + 1]; rig[i * 4 + 3] = wt[i * 4] / 255;
    }
    // (her mask, made as hers is but with fewer points (it is painted, its outline is the paint's), on the head)
    const hj = head.names.indexOf('Head');
    for (let j = 0; j < MN; j++) {
      const i = N + j;
      for (let k = 0; k < 3; k++) { P[i * 3 + k] = mg.attributes.position.array[j * 3 + k]; NO[i * 3 + k] = mg.attributes.normal.array[j * 3 + k]; }
      D[i * 4] = 1; rig[i * 4] = 1; rig[i * 4 + 1] = rig[i * 4 + 2] = hj; rig[i * 4 + 3] = 1; uv[i * 2] = mg.attributes.aUv.getX(j); uv[i * 2 + 1] = mg.attributes.aUv.getY(j);
    }
    const idx = new Uint16Array(head.tris * 3 + mg.index.count);
    idx.set(new Uint16Array(buf.slice(A.index, A.index + head.tris * 6)));
    for (let k = 0; k < mg.index.count; k++) idx[head.tris * 3 + k] = mg.index.array[k] + N;
    mg.dispose();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(NO, 3));
    geo.setAttribute('aDye', new THREE.BufferAttribute(D, 4)); geo.setAttribute('aRig', new THREE.BufferAttribute(rig, 4)); geo.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const vec = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uSun, uT: clock, uCheer, uK, uGo, uWave, uRing,
        uSit: { value: head.pose.sit.flat().map(vec) }, uClapP: { value: head.pose.clap.map(vec) }, uCheerP: { value: head.pose.cheer.map(vec) }, uLift: { value: vec(head.pose.lift) },
      },
      vertexShader: vertexShader(head),
      fragmentShader: /* glsl */ `uniform vec3 uSun;
        varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCol; varying float vPh; varying vec2 vUv;` + MASK_GLSL + /* glsl */ `
        void main() {
          vec3 n = normalize(vN); bool inside = !gl_FrontFacing; if (inside) n = -n;
          vec3 e = normalize(cameraPosition - vW);
          float l = dot(n, normalize(uSun)), f = pow(1.0 - abs(dot(n, e)), 2.5), lit = 0.42 + 0.9 * smoothstep(-0.15, 0.3, l);
          // (the hall's own light, when there is one for the Court, comes in here: added to lit, by where vW stands)
          vec3 c;
          if (vPart > 0.5 && vPart < 1.5) {
            // (its mask: hers; whole or half, pale or (one in five) of gold)
            vec4 m = maskPaint(vUv, step(0.7, fract(vPh * 23.1)), l, 0.0);
            if (m.a < 0.5) discard;
            c = m.rgb * mix(vec3(1.0), vec3(0.95, 0.66, 0.28), step(0.8, fract(vPh * 13.7)));
          } else if (vPart < 0.5 || vPart > 7.5 && vPart < 8.5 || (vPart > 3.5 && vPart < 4.5)) {
            float hem = vPart < 0.5 ? 0.62 + 0.38 * smoothstep(0.0, 0.7, vL.y) : 1.0;
            c = vCol * lit * hem + vCol * f * 1.4 + vec3(0.1, 0.012, 0.03) * f;
            if (inside) c = vCol * (0.11 + 0.12 * lit);
          } else if (vPart < 3.5) c = vCol * lit + vec3(0.05) * f;
          else if (vPart < 5.5) c = vCol * (0.6 + 0.6 * smoothstep(-0.2, 0.4, l)) + vCol * 1.6 * pow(max(dot(reflect(-normalize(uSun), n), e), 0.0), 24.0);
          else if (vPart < 6.5) c = vCol + vec3(0.02, 0.005, 0.01) * f;
          else c = vCol * lit;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    mesh.material.dispose(); mesh.material = mat;
    made.head = head;
    if (!compile) return made;
    const warm = new THREE.InstancedMesh(geo, mat, 1); warm.frustumCulled = false; warm.position.set(0, -500, 0); scene.add(warm);
    return Promise.resolve(compile(warm)).catch(() => {}).then(() => { scene.remove(warm); warm.dispose?.(); return made; });
  }).catch((e) => { console.warn('Carmilla\'s watchers could not be made:', e); return null; });
  return made;
}
