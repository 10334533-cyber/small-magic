// Small pools of sunlight in the library well. Opaque objects cover the
// light naturally. Only intact floor tiles receive the projection.
import * as T from 'three';

function sunPattern() {
  const n = 256;
  const pixels = new Uint8Array(n * n);
  let seed = 375619;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  // Clusters of irregular leaves and a little of the surrounding glow.
  // Bake them once instead of evaluating noise over the floor every frame.
  function patch(u, v, w, h, angle, intensity, sharpness) {
    const c = Math.cos(angle),
      s = Math.sin(angle),
      size = Math.ceil(Math.max(w, h));
    for (let j = Math.max(0, Math.floor(v) - size); j < Math.min(n, Math.ceil(v) + size + 1); j++) {
      for (let i = Math.max(0, Math.floor(u) - size); i < Math.min(n, Math.ceil(u) + size + 1); i++) {
        const a = ((i - u) * c + (j - v) * s) / w;
        const b = ((j - v) * c - (i - u) * s) / h;
        const f = Math.max(0, Math.min(1, (1 - a * a - b * b) * sharpness));
        if (f === 0) continue;
        const k = j * n + i;
        pixels[k] += Math.round((255 - pixels[k]) * f * f * (3 - 2 * f) * intensity);
      }
    }
  }
  for (let i = 0; i < 43; i++) {
    const angle = i * 2.4 + 0.43 * random(),
      r = 46 + random() * 44;
    const u = 128 + Math.cos(angle) * r - 8,
      v = 128 + Math.sin(angle) * r - 3;
    const k = (random() * 0.51 + 0.49) * (i % 4 === 0 ? 0.48 : 1);
    patch(u, v, 16 + 8 * random(), 10 + 12 * random(), angle, k * 0.38, 1);
    for (let j = 0; j < 10; j++) {
      const x = u + 11 * (random() + random() - 1),
        y = v + 14 * (random() + random() - 1);
      patch(x, y, 1.7 + 5.1 * random(), 1.45 + 2.69 * random(), angle + random() * 3, k * (0.36 + random() * 0.44), 1.4);
    }
  }
  const map = new T.DataTexture(pixels, n, n, T.RedFormat);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function sunPatches(q, oak) {
  const { ctx, l } = q;
  const map = sunPattern();
  // The 22m floor resolves into 8x8 supports. Keep the outermost strip
  // unlit beneath the stacks, with the centre tied to the main support.
  const size = 22 / 8,
    ids = [],
    points = [];
  for (let j = 1; j <= 6; j++)
    for (let i = 1; i <= 6; i++) {
      const x = (i - 4) * size,
        z = (j - 4) * size;
      const tile = i === 4 && j === 4 ? '' : '/tile-' + i + '-' + j;
      ids.push(l.id + '/foundation' + tile);
      points.push(x, 0.004, z, x, 0.004, z + size, x + size, 0.004, z + size, x + size, 0.004, z);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  const index = new T.BufferAttribute(new Uint16Array(ids.length * 6), 1);
  g.setIndex(index);
  const strength = { value: 0 };
  const mat = new T.ShaderMaterial({
    uniforms: {
      uPattern: { value: map },
      uNow: ctx.air.uniforms.uNow,
      uSunCol: ctx.air.uniforms.uSunCol,
      uStrength: strength,
    },
    depthTest: true,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 vLight;
      uniform float uNow;
      void main(){
        vec2 p=position.xz;
        vec2 bend=vec2(sin(p.y*1.18+uNow*.89),cos(p.x*.96+uNow*.74));
        vLight=(p+.069*bend)/16.5+.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 vLight;
      uniform sampler2D uPattern;
      uniform vec3 uSunCol;
      uniform float uStrength;
      void main(){
        float light=texture2D(uPattern,vLight).r;
        gl_FragColor=vec4(uSunCol*vec3(.53,.314,.113),light*uStrength);
      }
    `,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.name = 'Spellhouse · canopy light';
  mesh.visible = false;
  oak.add(mesh);
  let revision = -1, nativeRevision = -1;
  function update(range, living, tree) {
    mesh.visible = !!living && tree.burnt < 0.84 && ctx.quality !== 'low' && range < 23 * 23;
    if (!mesh.visible) return;
    strength.value = Math.min(1, (23 - Math.sqrt(range)) * 0.25) * (1 - tree.burnt) * (1 - 0.42 * Math.min(1, tree.frost));
    if (revision === ctx.destruction.revision && nativeRevision === ctx.destruction.nativeRevision) return;
    revision = ctx.destruction.revision;
    nativeRevision = ctx.destruction.nativeRevision;
    let n = 0;
    for (let j = 0; j < ids.length; j++) {
      if (!ctx.destruction.atHome(ids[j])) continue;
      const k = 4 * j;
      index.array[n++] = k;
      index.array[n++] = k + 1;
      index.array[n++] = k + 2;
      index.array[n++] = k;
      index.array[n++] = k + 2;
      index.array[n++] = k + 3;
    }
    g.setDrawRange(0, n);
    index.needsUpdate = true;
  }
  return {
    update,
    dispose() {
      oak.remove(mesh);
      g.dispose();
      mat.dispose();
      map.dispose();
    },
  };
}
