// Sigils: circles of runes written in the air or on the ground as a spell is cast, for any spell. Each is a ring of
// light with runes round its rim, spokes, and a figure turning within, in the spell's colour; it opens out from nothing,
// turns, and goes out. One may follow something as it moves (Blue: the circle under it).
import * as THREE from 'three';

const POOL = 96;

export function createSigils({ scene }) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(POOL * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const aC = A(4), aR = A(3), aU = A(3), aS = A(4), aK = A(3);
  g.setAttribute('aC', aC); g.setAttribute('aR', aR); g.setAttribute('aU', aU); g.setAttribute('aS', aS); g.setAttribute('aK', aK);
  g.instanceCount = POOL;
  aS.array.fill(-99);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uNow: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec4 aC; attribute vec3 aR; attribute vec3 aU; attribute vec4 aS; attribute vec3 aK; uniform float uNow;
      varying vec2 vP; varying vec4 vS; varying vec3 vK; varying float vAge;
      void main() {
        // (aC: middle, and radius; aR, aU: its plane; aS: when written, how long it lasts, its seed, how fast it turns; aK: its colour)
        vS = aS; vK = aK; vAge = uNow - aS.x; vP = position.xy;
        // (one not written, or gone out: nothing of it is drawn, not even a pixel thrown away: it is put out of the view)
        if (aS.x < -50.0 || vAge < 0.0 || vAge > aS.y) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
        float open = 1.0 - pow(1.0 - clamp(vAge / 0.16, 0.0, 1.0), 3.0);
        vec3 p = aC.xyz + (aR * position.x + aU * position.y) * aC.w * mix(0.35, 1.0, open);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNow; varying vec2 vP; varying vec4 vS; varying vec3 vK; varying float vAge;
      float hash(float x) { return fract(sin(x * 91.7 + vS.z) * 43758.5); }
      void main() {
        if (vS.x < -50.0 || vAge < 0.0 || vAge > vS.y) discard;
        float r = length(vP); if (r > 1.0) discard;
        float turn = vAge * vS.w, a = atan(vP.y, vP.x) + turn;
        float line = 1.0 - smoothstep(0.0, 0.022, abs(r - 0.96)) + 1.0 - smoothstep(0.0, 0.016, abs(r - 0.78)) + 1.0 - smoothstep(0.0, 0.014, abs(r - 0.34));
        // runes round the rim, between the two outer rings
        float n = 32.0, fa = (a + 3.14159) / 6.28318 * n, slot = floor(fa), u = fract(fa);
        float band = step(0.81, r) * step(r, 0.93), h = hash(slot), v = (r - 0.81) / 0.12;
        float rune = band * step(0.25, u) * step(u, 0.75) * (step(0.5, h) * (1.0 - smoothstep(0.0, 0.12, abs(u - 0.5))) + step(h, 0.7) * (1.0 - smoothstep(0.0, 0.14, abs(v - 0.5 + 0.3 * (h - 0.5)))) + step(0.8, hash(slot + 3.0)) * (1.0 - smoothstep(0.0, 0.12, abs(v - u))));
        // a figure within, turning the other way: two squares, a star of eight points
        float b2 = -vAge * vS.w * 1.6;
        vec2 q = mat2(cos(b2), -sin(b2), sin(b2), cos(b2)) * vP, q2 = mat2(0.7071, -0.7071, 0.7071, 0.7071) * q;
        float sq = (1.0 - smoothstep(0.0, 0.014, abs(max(abs(q.x), abs(q.y)) - 0.54))) + (1.0 - smoothstep(0.0, 0.014, abs(max(abs(q2.x), abs(q2.y)) - 0.54)));
        float spokes = (1.0 - smoothstep(0.0, 0.02, abs(fract((a * 8.0) / 6.28318 + 0.5) - 0.5) * r * 6.0)) * step(0.34, r) * step(r, 0.78) * 0.5;
        float m = clamp(line + rune + sq * step(r, 0.78) + spokes, 0.0, 1.4);
        float life = vAge / vS.y, on = smoothstep(0.0, 0.1, vAge) * (1.0 - smoothstep(0.7, 1.0, life));
        float flash = exp(-vAge * 9.0);
        vec3 col = vK * m * (1.0 + 2.0 * flash) + vK * 0.12 * (1.0 - r) + vec3(1.0) * pow(m, 3.0) * 0.6 * flash;
        gl_FragColor = vec4(col * on, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false; mesh.renderOrder = 11;
  scene.add(mesh);

  let clock = 0, next = 0;
  const live = [], R = new THREE.Vector3(), Uv = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function plane(n, i) {
    R.crossVectors(Math.abs(n.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : UP, n).normalize(); Uv.crossVectors(n, R).normalize();
    aR.array.set([R.x, R.y, R.z], i * 3); aU.array.set([Uv.x, Uv.y, Uv.z], i * 3);
  }
  const api = {
    /**
     * A circle written: at p, facing n (it lies square to n), so wide (radius, m), in colour (r, g, b, may be over 1),
     * for so long (s), turning so fast (rad/s). `follow`: fn() giving where it is now, each frame, while it lasts.
     */
    add(p, n, r, colour, { life = 0.6, spin = 1.5, follow = null } = {}) {
      const i = next++ % POOL;
      aC.array.set([p.x, p.y, p.z, r], i * 4); plane(n.clone().normalize(), i);
      aS.array.set([clock, life, Math.random() * 50, spin * (Math.random() < 0.5 ? -1 : 1)], i * 4);
      aK.array.set(colour, i * 3);
      aC.needsUpdate = aR.needsUpdate = aU.needsUpdate = aS.needsUpdate = aK.needsUpdate = true;
      for (let k = live.length - 1; k >= 0; k--) if (live[k].i === i) live.splice(k, 1);
      if (follow) live.push({ i, follow, until: clock + life });
      return i;
    },
    clear() { aS.array.fill(-99); aS.needsUpdate = true; live.length = 0; },
    update(realDt) {
      clock += realDt; mat.uniforms.uNow.value = clock;
      for (let k = live.length - 1; k >= 0; k--) {
        const L = live[k];
        if (clock > L.until) { live.splice(k, 1); continue; }
        const p = L.follow(); if (!p) continue;
        aC.array[L.i * 4] = p.x; aC.array[L.i * 4 + 1] = p.y; aC.array[L.i * 4 + 2] = p.z; aC.needsUpdate = true;
      }
    },
  };
  return api;
}
