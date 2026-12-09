// Lize's body: modelled in Blender (tools/lize-model.py), brought out light for the game (tools/lize-export.py →
// public/models/lize.bin, and her face's painting beside it), and stood up here.
//
// She is one skin: every piece of her (her face and hands, her white hair with its red lengths, the black robe, ashen
// and red at its hem, the hood drawn over her eyes and its long veil, her boots), each point with its colour, its stuff
// and the bones that move it. Her bones stand as bones do in this game (straight, each where its joint is: she is posed
// a frame at a time, her arms and legs reached where they are wanted, as the others are: mahoraga-body.js); and beside
// them, chains of small bones for what swings of itself: each long lock of her hair, her veil, her skirt. Those are not
// posed: each is thrown about by how she moves, falls, comes back to how it hangs, and is kept out of her (her legs
// under the skirt, her arms under the veil), hair lightly and quick, cloth heavier and slow.
import * as THREE from 'three';
import { AIR } from './air.js';

/** Made in metres (1.78 to the top of her hood, on her heels); stood SCALE times that. */
export const SCALE = 1.1, TALL = 1.78;
/** How high her ankle is over the ground she stands on, on her heels (m, as she is made). */
export const ANKLE = 0.131;
const D2R = Math.PI / 180;
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp;
const SIDES = ['L', 'R'];

// ---- how she is lit: in two soft tones, as she is drawn; and what burns in her ----
function material(air, own) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    air.share(s);
    Object.assign(s.uniforms, own);
    s.vertexShader = 'attribute vec3 aCol; attribute vec2 aInfo; attribute vec2 aFuv; varying vec3 vCol; varying vec2 vInfo; varying vec2 vFuv; varying vec3 vWorld; varying vec3 vNw; varying vec3 vRest;\n' + s.vertexShader
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  vNw = normalize((vec4(transformedNormal, 0.0) * viewMatrix).xyz); vCol = aCol; vInfo = aInfo; vFuv = aFuv; vRest = position;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = AIR + /* glsl */ `
      uniform float uHit; uniform float uBurn; uniform float uGone; uniform float uFuse; uniform float uAnger; uniform float uEmber; uniform vec3 uEmberCol; uniform float uEmberOwn; uniform vec4 uWink; uniform float uArm; uniform sampler2D uFace; uniform vec3 uLight; uniform vec3 uGlow; uniform vec4 uDye;
      varying vec3 vCol; varying vec2 vInfo; varying vec2 vFuv; varying vec3 vWorld; varying vec3 vNw; varying vec3 vRest;
      ` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = directionalLights[0].direction;')
      .replace('#include <opaque_fragment>', /* glsl */ `
  float kind = floor(vInfo.x + 0.5);
  // (what gives light of itself: as it is painted, or, a crystal, as it is told)
  float glow = 0.0; vec3 glowCol = vec3(0.0);
  if (kind > 6.5) { glow = 1.0; glowCol = uLight; kind = 4.0; } else if (kind > 5.5) { glow = 1.0; glowCol = vCol; kind = 1.0; }
  float n1 = aNoise3(vRest * 31.0), n2 = aNoise3(vRest * 77.0 + 5.0), n3 = aNoise3(vRest * 11.0 - 3.0);
  // (going: eaten away into ash)
  if (uGone > 0.0 && uGone * 1.2 - (n3 * 0.6 + n1 * 0.4) > 0.0) discard;
  vec3 a = vCol;
  // (dyed: what it is painted in, gone to shades of one colour: the rival is your own figure, in red)
  if (uDye.a > 0.0) a = mix(a, uDye.rgb * (0.2 + 2.7 * dot(a, vec3(0.3, 0.59, 0.11))), uDye.a);
  float painted = 0.0, eyes = 0.0;
  if (kind > 4.5) {
    // (her face: what is painted on it, where it faces forward; her eyes are the red in it, at their height)
    vec4 tx = texture2D(uFace, vFuv);
    float k = tx.a * vInfo.y;
    vec3 skin = a;
    a = mix(a, tx.rgb, k); painted = k;
    eyes = k * smoothstep(0.2, 0.5, tx.r - max(tx.g, tx.b)) * smoothstep(0.03, 0.016, abs(vRest.y - 1.568));
    // (a wink: one eye shut (uWink: how far, which side, where her eyes are on her painted face, across from its
    // middle and up, as the paint itself is laid: so it is where the eye is painted, however she stands). Its lid comes
    // down over it, skin, and a dark line of lashes under the lid's edge. Measured in metres: the face's picture is 0.17 across)
    if (uWink.x > 0.001) {
      float ex = (vFuv.x - 0.5 - uWink.y * uWink.z) * 0.17, ey = (vFuv.y - uWink.w) * 0.17, edge = 0.0135 - 0.032 * uWink.x;
      float inEye = smoothstep(0.026, 0.021, abs(ex)) * smoothstep(0.017, 0.0135, abs(ey)) * k;
      // (the lid: of her cheek's own colour, a little in shade)
      // (taken from the paint below the eye only where there is paint there: a face painted only where its features are
      // (Carmilla's, 6bc3400) is clear there, and its clear black made the lid a black patch; her own skin under it then)
      vec4 cheek = texture2D(uFace, vec2(vFuv.x, uWink.w - 0.17));
      vec3 lid = mix(skin, cheek.rgb, k * cheek.a) * 0.93;
      a = mix(a, lid, inEye * step(edge, ey));
      // (its lashes: a dark line where the lids meet, low in the middle and lifted at its ends, as an eye shut in a smile is)
      float lashY = mix(edge, -0.0065, smoothstep(0.55, 1.0, uWink.x)) + 0.0045 * (ex * ex) / 0.00045 - 0.002;
      a = mix(a, vec3(0.03, 0.008, 0.012), smoothstep(0.027, 0.02, abs(ex)) * k * smoothstep(0.0042, 0.0018, abs(ey - lashY)) * smoothstep(0.1, 0.5, uWink.x));
      eyes *= 1.0 - inEye * uWink.x;
    }
    kind = 0.0;
  }
  vec3 N = normalize(vNw); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld), L = uSun, H = normalize(L + V);
  float shade = outgoingLight.g, nl = dot(N, L), fres = pow(1.0 - abs(dot(N, V)), 3.0), sky = N.y * 0.5 + 0.5;
  vec3 amb = mix(uSkyCol, vec3(dot(uSkyCol, vec3(0.3333))), 0.5) * (0.55 + 0.45 * sky) + vec3(0.33, 0.3, 0.24) * (1.0 - sky) * 0.5;
  // (lit as a drawing is: a soft step from light into shade)
  float lit = smoothstep(0.0, 0.2, nl) * shade;
  vec3 c;
  if (kind < 0.5) {
    // skin: pale, warm and a little rose in its shade
    c = a * (uSunCol * lit + amb);
    c = mix(c, c * vec3(0.94, 0.76, 0.76) + a * vec3(0.06, 0.0, 0.01), (1.0 - lit) * 0.45 * (1.0 - painted));
    c += uSunCol * pow(max(dot(N, H), 0.0), 30.0) * 0.06 * shade * (1.0 - painted);
  } else if (kind < 1.5) {
    // cloth: dull, a little uneven
    c = a * (0.92 + 0.12 * n1) * (uSunCol * lit + amb);
  } else if (kind < 2.5) {
    // hair: white, lilac in its shade, a soft band of light on it
    c = a * (uSunCol * lit + amb);
    c = mix(c, c * vec3(0.84, 0.82, 1.0), (1.0 - lit) * 0.55);
    c += vec3(1.0, 0.98, 1.0) * pow(max(dot(N, H), 0.0), 22.0) * 0.16 * shade;
  } else {
    // leather and metal: a hard light in them, the sky along their edges
    float spec = pow(max(dot(N, H), 0.0), kind > 3.5 ? 36.0 : 50.0);
    c = a * (uSunCol * lit + amb) + uSunCol * spec * (kind > 3.5 ? 0.9 : 0.45) * shade + amb * fres * 0.5;
  }
  c += a * uSunCol * fres * 0.25 * shade + vec3(0.5, 0.53, 0.58) * fres * 0.1;
  c += a * lamps(vWorld) * (0.35 + 0.65 * max(dot(N, normalize(uLamp[1].xyz - vWorld)), 0.0));
  // the red of her (the hem of her robe, the lengths of her hair) alight as embers are, breathing; her eyes with it
  float red = smoothstep(0.1, 0.35, a.r - max(a.g, a.b) * 1.5) * step(0.5, kind) * step(kind, 2.5);
  // (fire's, as Lize's is: a flicker. For one with no fire in her (uEmberOwn), what is red at her hems is wet and
  // alive instead: a slow swell of it going down the cloth, in its own colour, never a flame)
  float flick = (0.5 + 0.5 * sin(uNow * 6.0 + n1 * 9.0)) * (0.5 + 0.9 * n2), swell = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(vRest.y * 21.0 + uNow * 1.7 + n3 * 5.0), 3.0);
  c += uEmberCol * red * uEmber * mix(flick, swell, uEmberOwn);
  c += vec3(2.8, 0.4, 0.3) * eyes * (0.35 + 0.65 * uEmber);
  // her right forearm and hand, when she strikes with them: fire through them, in cracks
  if (uArm > 0.01) {
    float inArm = smoothstep(-0.26, -0.31, vRest.x) * step(vRest.y, 1.22);
    float cr = abs(aNoise3(vRest * vec3(24.0, 24.0, 24.0) + vec3(0.0, uNow * 0.6, 0.0)) - 0.5);
    float crack = 1.0 - smoothstep(0.0, 0.07 + 0.08 * uArm, cr);
    c = mix(c, vec3(2.6, 1.05, 0.28) * (0.75 + 0.25 * sin(uNow * 11.0 + n1 * 7.0)), inArm * uArm * (0.3 + 0.7 * crack));
  }
  // scorched: soot, and embers in it a while
  float burn = (1.0 - smoothstep(uBurn * 1.2 - 0.2, uBurn * 1.2, n3 * 0.7 + n1 * 0.3)) * step(0.01, uBurn);
  c = mix(c, vec3(0.05, 0.04, 0.035) + vec3(1.6, 0.5, 0.1) * pow(max(n2 - 0.6, 0.0) * 2.5, 2.0) * min(uBurn, 1.0), burn * 0.85);
  // brought low: the edges of her lit, as if she were about to go up
  c += vec3(1.6, 0.6, 0.15) * fres * uAnger * (0.6 + 0.4 * sin(uNow * 9.0));
  // burning down, at the last: sparks in all of her, rising
  c += vec3(2.2, 0.8, 0.22) * uFuse * pow(aNoise3(vRest * 46.0 - vec3(0.0, uNow * 1.1, 0.0)), 4.0) * 3.0;
  c += uGlow * 0.75 * smoothstep(-0.08, 0.0, uGone * 1.2 - (n3 * 0.6 + n1 * 0.4)) * step(0.001, uGone) * 2.0;
  c = mix(c, glowCol * (2.3 + 0.4 * sin(uNow * 2.3)), glow);
  c = mix(c, vec3(1.0, 0.95, 0.86), uHit * 0.7);
  // (0.75: a figure's mark in the picture's alpha, by which the frames of an impact know her from what stands about her and fill her in: page.js inkWho)
  gl_FragColor = vec4(air(c, vWorld), 0.75);`);
  };
  m.customProgramCacheKey = () => 'lize';
  return m;
}

// (the dark line round her, as she is drawn: her own shape again, a hair larger, seen from inside)
function lineMaterial(air, own) {
  const m = new THREE.MeshBasicMaterial({ color: 0x0c080c, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    air.share(s);
    Object.assign(s.uniforms, own);
    s.vertexShader = 'uniform float uLine; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * uLine; vRest = position;');
    s.fragmentShader = AIR + 'uniform float uGone; varying vec3 vRest;\n' + s.fragmentShader
      .replace('#include <opaque_fragment>', 'if (uGone > 0.0 && uGone * 1.2 - (aNoise3(vRest * 11.0 - 3.0) * 0.6 + aNoise3(vRest * 31.0) * 0.4) > 0.0) discard;\n#include <opaque_fragment>\ngl_FragColor.a = 0.75;');
  };
  m.customProgramCacheKey = () => 'lize-line';
  return m;
}

// (what is left of her where she was: her shape in ash, its edges alight, burning away upward)
function ghostMaterial(air, age, glow) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    air.share(s);
    s.uniforms.uAge = age; s.uniforms.uGlow = glow;
    s.vertexShader = 'uniform float uAge; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.012 * uAge + vec3(0.0, 0.1 * uAge * uAge, 0.0); vRest = position;');
    s.fragmentShader = AIR + 'uniform float uAge; uniform vec3 uGlow; varying vec3 vRest;\n' + s.fragmentShader.replace('#include <opaque_fragment>', /* glsl */ `
  // (eaten from its edges inward and from its feet up, the eating alight)
  float n = aNoise3(vRest * 13.0) * 0.6 + aNoise3(vRest * 37.0 + 2.0) * 0.4, gone = uAge * 1.25 - 0.12 + (1.0 - vRest.y / 1.8) * 0.12 * uAge;
  if (n < gone) discard;
  float edge = 1.0 - smoothstep(0.0, 0.1, n - gone);
  vec3 c = mix(vec3(0.13, 0.12, 0.13), uGlow, edge) + uGlow * 0.4 * pow(aNoise3(vRest * 60.0 - vec3(0.0, uNow * 1.5, 0.0)), 5.0) * 2.0;
  gl_FragColor = vec4(c, mix(0.5 * (1.0 - 0.6 * uAge), 1.0, edge));`);
  };
  m.customProgramCacheKey = () => 'lize-ghost';
  return m;
}

/** Her shape, read from the file. */
function parse(buf) {
  const dv = new DataView(buf);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LIZ1') throw new Error('not Lize');
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let at = 8 + hl; const part = {};
  head.arrays.forEach((name, i) => { part[name] = buf.slice(at, at + head.sizes[i]); at += head.sizes[i]; });
  const N = head.verts;
  const nb = new Int8Array(part.normal), nf = new Uint8Array(part.normal), cb = new Uint8Array(part.colour), ub = new Uint16Array(part.uv, 0, N * 2), wb = new Uint8Array(part.weights, 0, N * 4);
  const normal = new Float32Array(N * 3), col = new Float32Array(N * 3), info = new Float32Array(N * 2), fuv = new Float32Array(N * 2), weight = new Float32Array(N * 4);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = nb[i * 4 + k] / 127;
    c.setRGB(cb[i * 4] / 255, cb[i * 4 + 1] / 255, cb[i * 4 + 2] / 255, THREE.SRGBColorSpace);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    info[i * 2] = cb[i * 4 + 3]; info[i * 2 + 1] = nf[i * 4 + 3] / 255;
    fuv[i * 2] = ub[i * 2] / 65535; fuv[i * 2 + 1] = ub[i * 2 + 1] / 65535;
    for (let k = 0; k < 4; k++) weight[i * 4 + k] = wb[i * 4 + k] / 255;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(part.position, 0, N * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 2));
  g.setAttribute('aFuv', new THREE.BufferAttribute(fuv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(new Uint8Array(part.bones, 0, N * 4)), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  g.setIndex(new THREE.BufferAttribute(head.index === 16 ? new Uint16Array(part.index, 0, head.tris * 3) : new Uint32Array(part.index, 0, head.tris * 3), 1));
  g.boundingSphere = new THREE.Sphere(v3(0, 0.9, 0), 1.6);
  return { head, geo: g };
}

/**
 * What swings of itself. Each small bone has a point at its end that is thrown about and comes back: it keeps most of
 * how it was going, is drawn toward how it hangs when she is still, falls, is kept its length from its joint and out of
 * her; and the bone is turned to point at it.
 */
function createSprings(joints, bones, B, settings, rig, { legs = 'skirt', tune = null } = {}) {
  const REST = joints.map((j) => v3(...j.head));
  // (how each kind swings: her hair as it was given; her veil held more to its shape, lying on her; her skirt between)
  const TUNE = { hair: {}, cape: { stiffness: 1.15, gravity: 0.45, drag: 0.5 }, skirt: { stiffness: 0.6, gravity: 0.7 }, ...(tune ?? {}) };
  const items = joints.map((j, i) => (j.spring ? {
    bone: bones[i], parent: bones[j.parent], group: j.name.replace(/\d.*$/, ''), set: { ...settings[j.spring], ...TUNE[j.name.replace(/\d.*$/, '')] },
    rest: v3(...j.tail).sub(REST[i]).normalize(), len: v3(...j.tail).distanceTo(REST[i]),
    cur: v3(), prev: v3(), live: false,
  } : null)).filter(Boolean);
  // ---- what they are kept out of: balls carried by her bones (m, as she is made) ----
  const idx = Object.fromEntries(joints.map((j, i) => [j.name, i]));
  const ball = (bone, toward, k, r, groups) => ({ bone: B[bone], off: toward ? REST[idx[toward]].clone().sub(REST[idx[bone]]).multiplyScalar(k) : v3(...k), r, groups, at: v3() });
  const balls = [];
  for (const S of SIDES) {
    // (her legs, under the skirt)
    balls.push(ball(`${S}UpLeg`, `${S}Leg`, 0.3, 0.092, legs), ball(`${S}UpLeg`, `${S}Leg`, 0.65, 0.082, legs), ball(`${S}UpLeg`, `${S}Leg`, 1, 0.07, legs),
      ball(`${S}Leg`, `${S}Foot`, 0.4, 0.064, legs), ball(`${S}Leg`, `${S}Foot`, 0.8, 0.055, legs));
    // (her arms, under the veil and beside her hair)
    balls.push(ball(`${S}Arm`, `${S}Fore`, 0, 0.062, 'cape hair'), ball(`${S}Arm`, `${S}Fore`, 0.5, 0.055, 'cape'), ball(`${S}Arm`, `${S}Fore`, 1, 0.052, 'cape'), ball(`${S}Fore`, `${S}Hand`, 0.5, 0.045, 'cape'));
  }
  // (her breast, under her veil and her hair)
  for (const k of [1, -1]) balls.push(ball('Chest', null, [0.05 * k, 0.045, 0.04], 0.05, 'cape hair'));
  balls.push(ball('Chest', null, [0, 0.08, 0.02], 0.105, 'hair'), ball('Chest', null, [0, 0.06, 0], 0.085, 'cape'), ball('Spine', null, [0, 0.06, 0], 0.08, 'cape'), ball('Neck', null, [0, 0.04, 0], 0.046, 'hair'));
  const head = v3(), restW = v3(), next = v3(), d = v3(), last = v3(), moved = v3(), pq = new THREE.Quaternion(), m4 = new THREE.Matrix4(), down = v3(0, -1, 0);
  let fresh = true;
  return {
    /** As she hangs, at once (she has been set down somewhere else). */
    settle() { fresh = true; },
    /** A gust through all of it (m/s, the world). */
    gust(v, only = null) { for (const it of items) if (!only || only.includes(it.group)) it.prev.addScaledVector(v, -1 / 60); },
    step(dt) {
      const sc = rig.getWorldScale(d).x;
      // (she carries most of it with her as she goes: only some of her going is felt as wind)
      rig.getWorldPosition(head); moved.copy(head).sub(last);
      if (fresh || moved.length() > 3) { for (const it of items) it.live = false; moved.set(0, 0, 0); }
      last.copy(head); fresh = false;
      for (const b of balls) b.at.copy(b.off).applyMatrix4(b.bone.matrixWorld);
      const n = clamp(Math.round(dt * 60), 1, 3), h = dt / n;
      for (const it of items) {
        const P = it.parent.matrixWorld, s = it.set, rad = (s.radius ?? 0.015) * sc, L = it.len * sc;
        pq.setFromRotationMatrix(m4.extractRotation(P));
        head.copy(it.bone.position).applyMatrix4(P);
        restW.copy(it.rest).applyQuaternion(pq);
        if (!it.live) { it.cur.copy(head).addScaledVector(restW, L); it.prev.copy(it.cur); it.live = true; }
        else { const follow = it.group === 'hair' ? 0.7 : 0.8; it.cur.addScaledVector(moved, follow); it.prev.addScaledVector(moved, follow); }
        for (let k = 0; k < n; k++) {
          const keep = (1 - s.drag) ** (h * 60);
          next.copy(it.cur).addScaledVector(d.copy(it.cur).sub(it.prev), keep).addScaledVector(restW, s.stiffness * h * sc).addScaledVector(down, s.gravity * h * sc);
          it.prev.copy(it.cur);
          next.sub(head).setLength(L).add(head);
          for (const b of balls) {
            if (!b.groups.includes(it.group)) continue;
            const R = b.r * sc + rad;
            if (d.copy(next).sub(b.at).lengthSq() < R * R) { next.copy(b.at).addScaledVector(d.normalize(), R).sub(head).setLength(L).add(head); }
          }
          it.cur.copy(next);
        }
        // (never bent back on itself: not more than so far from how it hangs)
        d.copy(it.cur).sub(head).normalize();
        const cosMax = it.group === 'hair' ? -0.2 : 0.1;
        if (d.dot(restW) < cosMax) { d.addScaledVector(restW, cosMax - d.dot(restW) + 0.02).normalize(); it.cur.copy(head).addScaledVector(d, L); }
        it.bone.quaternion.setFromUnitVectors(it.rest, d.applyQuaternion(pq.invert()));
        it.bone.updateMatrix(); it.bone.matrixWorld.multiplyMatrices(P, it.bone.matrix);
      }
    },
  };
}

/** Her bident (tools/lize-bident.py → public/models/lize-bident.bin): it lies along y, held at 0, its points up. */
export function parseBident(buf, air, own) {
  const dv = new DataView(buf);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LIZB') throw new Error('not her bident');
  const hl = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hl)));
  let at = 8 + hl; const part = {};
  head.arrays.forEach((name, i) => { part[name] = buf.slice(at, at + head.sizes[i]); at += head.sizes[i]; });
  const N = head.verts, nb = new Int8Array(part.normal), cb = new Uint8Array(part.colour);
  const normal = new Float32Array(N * 3), col = new Float32Array(N * 3), info = new Float32Array(N * 2), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = nb[i * 4 + k] / 127;
    c.setRGB(cb[i * 4] / 255, cb[i * 4 + 1] / 255, cb[i * 4 + 2] / 255, THREE.SRGBColorSpace);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; info[i * 2] = cb[i * 4 + 3];
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(part.position, 0, N * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aInfo', new THREE.BufferAttribute(info, 2)); g.setAttribute('aFuv', new THREE.BufferAttribute(new Float32Array(N * 2), 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(part.index, 0, head.tris * 3), 1));
  const mesh = new THREE.Mesh(g, material(air, own));
  mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, tip: head.tip, foot: head.foot };
}

export const gates = new Map();
/**
 * She is stood up from her file. (Another made as she is may be: `url` its file; `face` its face's painting, or none;
 * `held` what it holds, made as her bident is, or none; `scale` how large it stands; `legs` what its legs keep out of
 * them; `tune` how each kind of what swings on it does; `outline` how thick the dark line round it is drawn, m;
 * `glow` the colour it is alight in where it goes to ash, and of what it leaves behind it: fire's, unless it is given.)
 */
export async function loadBody({ air, url = './models/lize.bin', face = './models/lize-face.png', held = './models/lize-bident.bin', scale = SCALE, legs = 'skirt', tune = null, outline = 0.0034, dye = null, glow = null, ember = null, eye = null }) {
  const blank = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); t.needsUpdate = true; return t; };
  if (gates.has(url)) await gates.get(url);
  const [buf, tex] = await Promise.all([fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.arrayBuffer(); }), face ? new THREE.TextureLoader().loadAsync(face) : blank()]);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const { head, geo } = parse(buf);
  const own = { uHit: { value: 0 }, uBurn: { value: 0 }, uGone: { value: 0 }, uFuse: { value: 0 }, uAnger: { value: 0 }, uEmber: { value: 0 }, uEmberCol: { value: new THREE.Vector3(...(ember ?? [2.4, 0.5, 0.16])) }, uEmberOwn: { value: ember ? 1 : 0 }, uWink: { value: new THREE.Vector4(0, 1, (eye?.[0] ?? 0.035) / 0.17, ((eye?.[1] ?? 1.545) - 1.44) / 0.17) }, uArm: { value: 0 }, uFace: { value: tex }, uGlow: { value: new THREE.Vector3(...(glow ?? [2.4, 0.85, 0.2])) }, uLight: { value: new THREE.Color(0.56, 0.82, 1.0) }, uLine: { value: outline }, uDye: { value: new THREE.Vector4(...(dye ?? [1, 1, 1, 0])) } };

  // (her bident, if it is here: with a light of its own, so that it is alight whatever she is)
  let bident = null;
  if (held) try { const bb = await fetch(held).then((r) => (r.ok ? r.arrayBuffer() : null)); if (bb) bident = parseBident(bb, air, { ...own, uEmber: { value: 1 }, uArm: { value: 0 } }); } catch (e) { console.info('Lize has no bident:', e?.message ?? e); }

  // ---- the skeleton: each bone where its joint is, turned no way ----
  const J = head.joints, REST = {}, B = {};
  const bones = J.map((j) => { const b = new THREE.Bone(); b.name = j.name; return b; });
  J.forEach((j, i) => { REST[j.name] = v3(...j.head); B[j.name] = bones[i]; if (j.parent >= 0) { bones[j.parent].add(bones[i]); bones[i].position.copy(REST[j.name]).sub(v3(...J[j.parent].head)); } else bones[i].position.copy(REST[j.name]); });
  // (the ends of her head, her hands and her feet: to be asked where they are)
  for (const [end, of] of [['HeadEnd', 'Head'], ...SIDES.flatMap((S) => [[`${S}HandEnd`, `${S}Hand`], [`${S}Toe`, `${S}Foot`]])]) {
    const j = J.find((x) => x.name === of), o = new THREE.Object3D();
    REST[end] = v3(...j.tail); o.position.copy(REST[end]).sub(REST[of]); B[of].add(o); B[end] = o;
  }
  // ---- her hands: which way each lies as she stands (along its fingers; across its palm toward her thumb; out of its
  // palm), and the middle of its palm, to be asked for ----
  const HANDS = {};
  for (const S of SIDES) {
    const u = REST[`${S}HandEnd`].clone().sub(REST[`${S}Hand`]).normalize();
    const w = v3(0, 0, 1).addScaledVector(u, -u.z).normalize();
    const n = v3().crossVectors(u, w).normalize(); if ((S === 'L' ? -1 : 1) * n.x < 0) n.negate();
    const palm = new THREE.Object3D(); palm.position.copy(u).multiplyScalar(0.062).addScaledVector(n, 0.024); B[`${S}Hand`].add(palm);
    HANDS[S] = { u, w, n, palm, bone: B[`${S}Hand`] };
  }
  const LIMB = { arm: REST.LFore.distanceTo(REST.LArm), fore: REST.LHand.distanceTo(REST.LFore), thigh: REST.LLeg.distanceTo(REST.LUpLeg), shin: REST.LFoot.distanceTo(REST.LLeg) };
  const rig = new THREE.Group(); rig.add(bones[0]);
  const mesh = new THREE.SkinnedMesh(geo, material(air, own));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const line = new THREE.SkinnedMesh(geo, lineMaterial(air, own));
  line.frustumCulled = false;
  rig.add(mesh, line);
  rig.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton); line.bind(skeleton, mesh.bindMatrix);
  const root = new THREE.Group();
  root.add(rig); rig.scale.setScalar(scale);
  root.visible = false;
  const springs = createSprings(J, bones, B, head.springs, rig, { legs, tune });

  // ---- what she leaves where she was: her shape as she stood then, in ash, burning away ----
  const GHOST_LIFE = 0.5, ghostRoot = new THREE.Group();
  const ghosts = Array.from({ length: 8 }, () => {
    const frozen = bones.map(() => { const o = new THREE.Bone(); o.matrixAutoUpdate = false; o.matrixWorldAutoUpdate = false; return o; });
    const skel = new THREE.Skeleton(frozen, skeleton.boneInverses.map((m) => m.clone()));
    const age = { value: 1 }, skin = new THREE.SkinnedMesh(geo, ghostMaterial(air, age, own.uGlow));
    skin.bindMode = 'detached'; skin.bind(skel, mesh.bindMatrix); skin.bindMatrixInverse.identity();
    skin.matrixAutoUpdate = false; skin.matrixWorldAutoUpdate = false; skin.matrixWorld.identity();
    skin.frustumCulled = false; skin.visible = false; skin.renderOrder = 3; skin.raycast = () => {};
    ghostRoot.add(skin);
    return { skin, frozen, skel, age, t: 9 };
  });
  let ghostAt = 0;

  // ---- posing (as the Divine General is posed: mahoraga-body.js) ----
  const posed = J.map((j, i) => (j.spring ? null : bones[i])).filter(Boolean);
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const a = v3(), b = v3(), c = v3(), T = v3(), S = v3(), E = v3(), dir = v3(), pole = v3(), tgt = v3(), bendW = v3();
  const turnLocal = (bone, deg) => { if (!deg) return; e.set((deg[0] ?? 0) * D2R, (deg[1] ?? 0) * D2R, (deg[2] ?? 0) * D2R, 'YXZ'); bone.quaternion.multiply(q.setFromEuler(e)); };
  const aim = (bone, child, target) => {
    bone.getWorldPosition(a); child.getWorldPosition(b);
    const from = b.sub(a).normalize(), to = c.copy(target).sub(a);
    if (to.lengthSq() < 1e-10) return;
    to.normalize(); q.setFromUnitVectors(from, to);
    bone.parent.getWorldQuaternion(pq); bone.getWorldQuaternion(q2);
    bone.quaternion.copy(pq.invert().multiply(q.multiply(q2)));
    bone.updateMatrixWorld(true);
  };
  const reach = (upper, lower, end, target, bend, L1, L2) => {
    upper.getWorldPosition(S);
    dir.copy(target).sub(S);
    const d = clamp(dir.length(), Math.abs(L1 - L2) + 1e-3, (L1 + L2) * 0.999);
    dir.normalize();
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    pole.copy(bend).addScaledVector(dir, -bend.dot(dir));
    if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1).addScaledVector(dir, -dir.z);
    pole.normalize();
    E.copy(S).addScaledVector(dir, L1 * cosA).addScaledVector(pole, L1 * Math.sqrt(1 - cosA * cosA));
    aim(upper, lower, E);
    aim(lower, end, T.copy(S).addScaledVector(dir, d));
  };
  const toWorld = (p, out) => out.set(p[0], p[1], p[2]).applyMatrix4(rig.matrixWorld);
  const wayWorld = (p, out) => out.set(p[0], p[1], p[2]).transformDirection(rig.matrixWorld);
  const footQ = new THREE.Quaternion();

  const api = {
    root, rig, mesh, bones: B, own, rest: REST, limb: LIMB, triangles: head.tris, bident,
    size: 1,
    /** The height of the top of her hood above her feet (m). */
    get tall() { return (head.tall ?? TALL) * scale * api.size; },
    /** How high its ankle is over the ground it stands on (m, as it is made). */
    ankle: head.ankle ?? ANKLE,
    /** How much the red of her is alight (0 to 1); and her right forearm and hand afire (0 to 1). */
    set ember(k) { own.uEmber.value = k; },
    /** One eye shut so far (0 to 1): her left, or with a second number below nought her right. */
    set wink(k) { own.uWink.value.x = k; },
    set arm(k) { own.uArm.value = k; },
    /** What swings, as it hangs, at once; and a gust through it (m/s; `only`: 'hair', 'cape', 'skirt'). */
    settle() { springs.settle(); },
    /** What she leaves behind her (to be put in the world, not carried by her): `ghost()` leaves her shape as she is now; `ghostsFrame(dt)` burns them away. */
    ghosts: ghostRoot,
    ghost() {
      const g = ghosts[ghostAt++ % ghosts.length];
      for (let i = 0; i < bones.length; i++) g.frozen[i].matrixWorld.copy(bones[i].matrixWorld);
      g.skel.update(); g.t = 0; g.age.value = 0; g.skin.visible = true;
    },
    ghostsFrame(dt) { for (const g of ghosts) { if (!g.skin.visible) continue; g.t += dt; g.age.value = Math.min(1, g.t / GHOST_LIFE); if (g.t >= GHOST_LIFE) g.skin.visible = false; } },
    ghostsClear() { for (const g of ghosts) { g.skin.visible = false; g.t = 9; } },
    gust(v, only) { springs.gust(v, only); },
    /**
     * Stands her. `at` the ground under her and `yaw` the way she faces; `hips` [x, y, z] how her hips are moved (m)
     * and `hipTurn` [pitch, yaw, roll] (degrees); `spine`, `chest`, `neck`, `head` how each is turned; `armL`, `armR`
     * { at: [x, y, z] as she faces (m), bend, clav, hand }; `legL`, `legR` { at: a point in the world for the ankle,
     * bend (as she faces), pitch, yaw }; `dt` how long since the last (s), for what swings. `lean`: all of her turned
     * so (a quaternion, in the world), about her middle, `pivot` (m) over `at`: head over heels, or over on her side.
     */
    pose(p) {
      root.position.set(p.at.x, p.at.y, p.at.z); root.rotation.set(0, p.yaw, 0); rig.scale.setScalar(scale * api.size);
      if (p.lean) { const h = p.pivot ?? 1; root.quaternion.premultiply(p.lean); a.set(0, h, 0).applyQuaternion(p.lean); root.position.set(p.at.x - a.x, p.at.y + h - a.y, p.at.z - a.z); }
      for (const bn of posed) bn.quaternion.identity();
      B.Hips.position.set(REST.Hips.x + (p.hips?.[0] ?? 0), REST.Hips.y + (p.hips?.[1] ?? 0), REST.Hips.z + (p.hips?.[2] ?? 0));
      turnLocal(B.Hips, p.hipTurn); turnLocal(B.Spine, p.spine); turnLocal(B.Chest, p.chest); turnLocal(B.Neck, p.neck); turnLocal(B.Head, p.head);
      turnLocal(B.LClav, p.armL?.clav); turnLocal(B.RClav, p.armR?.clav);
      root.updateMatrixWorld(true);
      const sc = scale * api.size;
      for (const [S2, arm] of [['L', p.armL], ['R', p.armR]]) {
        if (!arm) continue;
        reach(B[S2 + 'Arm'], B[S2 + 'Fore'], B[S2 + 'Hand'], toWorld(arm.at, tgt), wayWorld(arm.bend ?? [0, -0.3, -1], bendW), LIMB.arm * sc, LIMB.fore * sc);
        if (arm.hand) { turnLocal(B[S2 + 'Hand'], arm.hand); B[S2 + 'Hand'].updateMatrixWorld(true); }
      }
      // (and whatever other limbs it has, each reached as an arm is: `limbs`, each { upper, lower, end: its bones' names; at, bend })
      for (const x of p.limbs ?? []) reach(B[x.upper], B[x.lower], B[x.end], toWorld(x.at, tgt), wayWorld(x.bend ?? [0, -0.3, -1], bendW), REST[x.lower].distanceTo(REST[x.upper]) * sc, REST[x.end].distanceTo(REST[x.lower]) * sc);
      for (const [S2, leg] of [['L', p.legL], ['R', p.legR]]) {
        if (!leg) continue;
        reach(B[S2 + 'UpLeg'], B[S2 + 'Leg'], B[S2 + 'Foot'], leg.at, wayWorld(leg.bend ?? [0, 0, 1], bendW), LIMB.thigh * sc, LIMB.shin * sc);
        const foot = B[S2 + 'Foot'];
        foot.parent.getWorldQuaternion(pq);
        footQ.setFromEuler(e.set((leg.pitch ?? 0) * D2R, (p.yaw ?? 0) + (leg.yaw ?? 0) * D2R, 0, 'YXZ'));
        foot.quaternion.copy(pq.invert().multiply(footQ));
        foot.updateMatrixWorld(true);
      }
      root.updateMatrixWorld(true);
      springs.step(clamp(p.dt ?? 1 / 60, 1 / 240, 1 / 20));
    },
    /**
     * A hand ('L', 'R') turned, after she is posed, to what it holds: 'grip', closed round something lying along `dir`
     * (the world: a shaft across her palm); 'palm', her palm turned to face along `dir`. Gives the middle of her palm.
     */
    hand(side, kind, dir, out = v3()) {
      const h = HANDS[side], bone = h.bone;
      bone.getWorldQuaternion(q2);
      const cur = a.copy(kind === 'grip' ? h.w : h.n).applyQuaternion(q2).normalize(), to = b.copy(dir).normalize();
      if (kind === 'grip' && cur.dot(to) < 0) to.negate();
      q.setFromUnitVectors(cur, to);
      bone.parent.getWorldQuaternion(pq);
      bone.quaternion.copy(pq.invert().multiply(q.multiply(q2)));
      bone.updateMatrixWorld(true);
      return h.palm.getWorldPosition(out);
    },
    /** The middle of a palm, in the world. */
    palmAt(side, out = v3()) { return HANDS[side].palm.getWorldPosition(out); },
    /** Where a joint is in the world. */
    at(name, out = v3()) { return B[name].getWorldPosition(out); },
  };
  return api;
}
