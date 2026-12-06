// The dancers of Carmilla's masked ball, drawn: forty-four in her hall, seventy-two under the Court's night, and the
// one who partners her outside it. They were cones with a ball for a head; now each is a person in dress, masked,
// made in Blender by script (tools/carmilla-dancer-model.py, brought out by tools/carmilla-dancer-export.py as
// public/models/carmilla-dancer.bin): he who leads in a cloak behind him, a mantle edged in old gold, a doublet and
// boots; she who follows in a fitted bodice, a full skirt in folds to the ground, a hooded capelet, a thread of gold at
// her waist and hem; both cowled close about the head, gloved, a blade kept in the right sleeve. One topology holds
// both (two shapes, point for point), so that one instanced draw carries them all and each dancer's `aKind` chooses.
//
// What src/carmilla.js writes for each dancer is as it was: the instance matrix (where, which way, how big), `aFx`
// (x: how far out of mist, y: how far the blade is drawn, z: the glint of her eyes when it is she, w: the cloak thrown
// by the turning), `aCol` (its colour), `aKind` (0 he leads, 1 she follows). The mask is hers (`maskGeo`, painted by
// `MASK_GLSL`), laid where it was.
//
// They stand in the waltz's hold as made, rigid: the dance is written here later (fight-animator), on the joints the
// file holds (`head.joints`: 14 a figure, two a point, his and hers: `aRig` below) and in the vertex shader, at the
// place marked "the dance". Until the file has come nothing of them is drawn: never a cone.
import * as THREE from 'three';
import { HALL_LIGHT, HALL_LIGHT_U } from './carmilla-hall.js';

/** Reads the file: 'LIZD', a u32 header length, the JSON header, then the arrays it names, each padded to four. */
function parse(buf) {
  const dv = new DataView(buf), magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== 'LIZD') throw new Error('not a dancer file: ' + magic);
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  const A = {}; let o = 8 + hl;
  head.arrays.forEach((n, i) => { A[n] = o; o += head.sizes[i]; });
  return { head, A };
}

const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };

/**
 * The dancers' draw. Returns at once (meshes made, hidden, empty) and fills them when the file has come.
 * { mesh, aFx, aCol, aKind, partnerM, pFx, ready, head }: the same names src/carmilla.js used for its own.
 */
export function createDancers({ scene, uSun, clock, count, cloak, maskGeo, MASK_GLSL, compile = null, url = './models/carmilla-dancer.bin' }) {
  const geo = new THREE.BufferGeometry();
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3), aFx = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4), aKind = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
  aFx.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aCol', aCol); geo.setAttribute('aFx', aFx); geo.setAttribute('aKind', aKind);
  // (each figure's blade: kept along its forearm, its grip at the elbow's end, and drawn out of the cuff to its hand)
  const uHilt = { value: [new THREE.Vector3(), new THREE.Vector3()] }, uBack = { value: [new THREE.Vector3(), new THREE.Vector3()] };
  const mat = new THREE.ShaderMaterial({
    uniforms: { uSun, uT: clock, uHilt, uBack, ...HALL_LIGHT_U }, side: THREE.DoubleSide, transparent: true, depthWrite: true,
    vertexShader: /* glsl */ `attribute vec3 aPos2; attribute vec3 aNor2; attribute vec4 aDye; attribute vec4 aDye2; attribute vec2 aUv;
      // (aRig: x its part; y his two joints and how much of the first, z hers: floor = first * 16 + second, fraction = weight of the first / 256.
      //  Packed so: a WebGL draw has sixteen attributes, the instance's matrix takes four, and one is left)
      attribute vec4 aRig; attribute vec3 aCol; attribute vec4 aFx; attribute float aKind;
      uniform vec3 uHilt[2]; uniform vec3 uBack[2];
      varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCol; varying vec4 vFx; varying vec2 vUv; varying float vKind;
      void main() {
        bool f = aKind > 0.5; float aPart = aRig.x;
        vec3 p = f ? aPos2 : position, nn = f ? aNor2 : normal;
        vec4 dye = f ? aDye2 : aDye;
        // (its blade, out of the sleeve along the forearm as aFx.y goes from 0 to 1: kept, it lies within the forearm at half its length)
        if (aPart > 1.5 && aPart < 2.5) { vec3 H = f ? uHilt[1] : uHilt[0], B = f ? uBack[1] : uBack[0]; p = mix(B + (p - H) * 0.5, p, aFx.y); }
        // (the dance: here each point will be carried by its two joints, read from f ? aRig.z : aRig.y; rigid for now)
        // (its cloak or her skirt: thrown out and left behind by the turning, the more the lower; hers the more)
        if (aPart < 0.5 || (aPart > 4.5 && aPart < 5.5)) {
          float low = 1.0 - smoothstep(0.1, 1.0, p.y);
          float sw = aFx.w * mix(0.55, 1.25, aKind), tw = sw * low * 0.9, c = cos(tw), s = sin(tw);
          p.xz = mat2(c, -s, s, c) * p.xz * (1.0 + 0.32 * abs(sw) * low);
          nn.xz = mat2(c, -s, s, c) * nn.xz;
        }
        vL = p; vPart = aPart; vFx = aFx; vUv = aUv; vKind = aKind;
        vCol = dye.a > 0.5 ? aCol * dye.r : dye.rgb;
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix * instanceMatrix) * nn); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT;
      varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCol; varying vec4 vFx; varying vec2 vUv; varying float vKind;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }` + MASK_GLSL + HALL_LIGHT + /* glsl */ `
      void main() {
        // (coming out of mist, or going to it: as a mist)
        if (vFx.x < 0.995 && hash(floor(gl_FragCoord.xy * 0.5) + floor(vL.y * 37.0)) > vFx.x) discard;
        if (vPart > 1.5 && vPart < 2.5 && vFx.y < 0.03) discard;
        vec3 n = normalize(vN); bool inside = !gl_FrontFacing; if (inside) n = -n;
        vec3 e = normalize(cameraPosition - vW);
        float l = dot(n, normalize(uSun)), f = pow(1.0 - abs(dot(n, e)), 2.5), lit = 0.42 + 0.9 * smoothstep(-0.15, 0.3, l);
        float spec = pow(max(dot(reflect(-normalize(uSun), n), e), 0.0), 24.0);
        // (the hall's own light (src/carmilla-hall.js): in it, the day's light on them is let down by more than half and the light of
        // the lights hung given where they stand, so that one under the great light is brighter than one by the wall)
        vec3 hl = hallLight(vW, n); lit *= 1.0 - 0.55 * uHallOn;
        vec3 c;
        if (vPart < 0.5 || vPart > 7.5 || (vPart > 3.5 && vPart < 4.5)) {
          // (cloth: its cloak or skirt darker toward the hem; its inside, and the inside of the cowl, in shadow)
          float hem = vPart < 0.5 ? 0.62 + 0.38 * smoothstep(0.0, 0.8, vL.y) : 1.0;
          c = vCol * lit * hem + vCol * f * 1.4 + vec3(0.1, 0.012, 0.03) * f;
          if (inside) c = vCol * (0.11 + 0.12 * lit);
        } else if (vPart < 1.5) {
          vec4 m = maskPaint(vUv, 0.0, l, vFx.z);
          if (m.a < 0.5) discard;
          c = m.rgb;
        } else if (vPart < 2.5) c = vCol * (0.6 + 0.7 * smoothstep(-0.2, 0.4, l)) + vec3(0.9) * spec + vec3(1.8, 0.1, 0.2) * vFx.z;
        else if (vPart < 3.5) c = vCol * lit + vec3(0.05) * f;
        else if (vPart < 5.5) c = vCol * (0.6 + 0.6 * smoothstep(-0.2, 0.4, l)) + vCol * 1.6 * spec;
        else if (vPart < 6.5) c = vCol + vec3(0.02, 0.005, 0.01) * f;
        else c = vCol * lit + vec3(0.08) * spec;
        if (vPart < 0.5 || vPart > 1.5) c += vCol * hl * 2.1;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count); mesh.count = count; mesh.frustumCulled = false; mesh.visible = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = 5; scene.add(mesh);
  // (one more of them, for when she dances with a partner outside her hall: the same shape, colours of its own)
  const geoP = new THREE.BufferGeometry(), pFx = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); pFx.setUsage(THREE.DynamicDrawUsage);
  geoP.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(cloak), 3)); geoP.setAttribute('aFx', pFx); geoP.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array([0]), 1));
  const partnerM = new THREE.InstancedMesh(geoP, mat, 1); partnerM.frustumCulled = false; partnerM.visible = false; partnerM.renderOrder = 5; partnerM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(partnerM);

  const made = { mesh, aFx, aCol, aKind, partnerM, pFx, head: null, ready: null };
  made.ready = fetch(url).then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }).then((buf) => {
    const { head, A } = parse(buf), N = head.verts;
    const f32 = (o, n) => new Float32Array(buf.slice(o, o + n * 4));
    const nor = (o) => { const b = new Int8Array(buf, o, N * 4), out = new Float32Array(N * 3); for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = b[i * 4 + k] / 127; return out; };
    const dye = (o) => { const b = new Uint8Array(buf, o, N * 4), out = new Float32Array(N * 4); for (let i = 0; i < N; i++) { if (b[i * 4 + 3] > 127) { out[i * 4] = (b[i * 4] / 255) * 2; out[i * 4 + 3] = 1; } else for (let k = 0; k < 3; k++) out[i * 4 + k] = lin(b[i * 4 + k]); } return out; };
    // (the mask, laid where it was, on the head; one more piece of the same geometry)
    const mg = maskGeo().translate(...head.mask), M = mg.attributes.position.count, T = N + M;
    const P1 = new Float32Array(T * 3), P2 = new Float32Array(T * 3), N1 = new Float32Array(T * 3), N2 = new Float32Array(T * 3), D1 = new Float32Array(T * 4), D2 = new Float32Array(T * 4);
    const rig = new Float32Array(T * 4), uv = new Float32Array(T * 2);
    P1.set(f32(A.position, N * 3)); P2.set(f32(A.position2, N * 3)); N1.set(nor(A.normal)); N2.set(nor(A.normal2)); D1.set(dye(A.colour)); D2.set(dye(A.colour2));
    const pt = new Uint8Array(buf, A.part, N), bn = [new Uint8Array(buf, A.bones, N * 4), new Uint8Array(buf, A.bones2, N * 4)], wt = [new Uint8Array(buf, A.weights, N * 4), new Uint8Array(buf, A.weights2, N * 4)];
    for (let i = 0; i < N; i++) { rig[i * 4] = pt[i]; for (const s of [0, 1]) rig[i * 4 + 1 + s] = bn[s][i * 4] * 16 + bn[s][i * 4 + 1] + wt[s][i * 4] / 256; }
    const head3 = head.names.indexOf('Head');
    for (let j = 0; j < M; j++) {
      const i = N + j;
      for (let k = 0; k < 3; k++) { P1[i * 3 + k] = P2[i * 3 + k] = mg.attributes.position.array[j * 3 + k]; N1[i * 3 + k] = N2[i * 3 + k] = mg.attributes.normal.array[j * 3 + k]; }
      D1[i * 4] = D2[i * 4] = 1; rig[i * 4] = 1; rig[i * 4 + 1] = rig[i * 4 + 2] = head3 * 17 + 255 / 256; uv[i * 2] = mg.attributes.aUv.getX(j); uv[i * 2 + 1] = mg.attributes.aUv.getY(j);
    }
    const idx = new Uint16Array(head.tris * 3 + mg.index.count);
    idx.set(new Uint16Array(buf.slice(A.index, A.index + head.tris * 6)));
    for (let k = 0; k < mg.index.count; k++) idx[head.tris * 3 + k] = mg.index.array[k] + N;
    const index = new THREE.BufferAttribute(idx, 1);
    const per = { position: [P1, 3], normal: [N1, 3], aPos2: [P2, 3], aNor2: [N2, 3], aDye: [D1, 4], aDye2: [D2, 4], aRig: [rig, 4], aUv: [uv, 2] };
    for (const g of [geo, geoP]) { for (const [k, [a, n]] of Object.entries(per)) g.setAttribute(k, new THREE.BufferAttribute(a, n)); g.setIndex(index); }
    mg.dispose();
    for (const [s, k] of [[0, 'lead'], [1, 'follow']]) { uHilt.value[s].fromArray(head.blade[k].hilt); uBack.value[s].fromArray(head.blade[k].back); }
    made.head = head;
    // (warmed now: its shader made while nothing is asked of the frame, on one of them stood far below)
    if (!compile) return made;
    const warm = new THREE.InstancedMesh(geo, mat, 1); warm.frustumCulled = false; warm.position.set(0, -500, 0); scene.add(warm);
    return Promise.resolve(compile(warm)).catch(() => {}).then(() => { scene.remove(warm); warm.dispose?.(); return made; });
  }).catch((e) => { console.warn('Carmilla\'s dancers could not be made:', e); return null; });
  return made;
}
