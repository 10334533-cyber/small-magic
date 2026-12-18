import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshBasicMaterial, SRGBColorSpace } from 'three';
import { SITES } from './layout.js';
import { BRASS, IRON, OAK, PI, SIDES } from './roads-kit.js';

// Arrows point down the next road segment rather than directly at a far
// destination on the other side of a river or a ridge.
const POSTS = [
  ['orchard', -96, 144, ['cider', -123, 139], ['saltwind', -81, 149]],
  ['inn-fork', -46.1, 143.88, ['inn', -39, 134], ['saltwind', -30, 156], ['cider', -60, 153]],
  ['market', 39, -14, ['bellbridge', 12, -10], ['academy', 79, -51]],
  ['river', 59, 18.9, ['bellbridge', 22, 21], ['inn', 53, 68], ['academy', 97, 30]],
  ['east', 167.6, 58.5, ['saltwind', 176, 102], ['academy', 180, 29], ['bellbridge', 132, 50]],
  ['falls', -107.4, -143, ['copper', -143, -145], ['hushwood', -68, -156], ['bellbridge', -92, -86]],
  ['mill', -88.3, -90.52, ['copper', -124, -86], ['hushwood', -108, -116], ['bellbridge', -65, -77]],
  ['bend', 13.5, 94.8, ['inn', -17, 86], ['bellbridge', 49, 89]],
];
const PAINT = {
  cider: '#884538',
  inn: '#477053',
  academy: '#405385',
  saltwind: '#845025',
  bellbridge: '#814236',
  copper: '#855038',
  hushwood: '#315347',
};

export function waypoints(ctx, kit) {
  for (const [name, x, z, ...routes] of POSTS) {
    const f = kit.fixture('sign/' + name, x, z);
    const y = f.level(),
      top = y + 1.99 + 0.48 * routes.length;
    const pole = f.box('stake', 'pillar', 0, (top + y - 0.37) / 2, 0, 0.19, top - y + 0.37, 0.19, OAK, 'wood', {
      anchor: true,
    });
    f.reserve(0, 0, 0.45, 0.45);
    f.trim(pole, 0, top, 0, 0.28, 0.084, 0.28, IRON, 'metal');
    f.trim(pole, 0, top + 0.09, 0, 0.16, 0.12, 0.16, BRASS, 'metal');
    f.trim(pole, 0, y + 0.35, 0, 0.217, 0.12, 0.217, IRON, 'metal');
    for (const [i, [site, u, v]] of routes.entries()) {
      const a = Math.atan2(z - v, u - x),
        dx = Math.cos(a),
        dz = -Math.sin(a),
        level = y + 2.17 + i * 0.48;
      const p = f.box('board-' + i, 'wall', dx * 0.94, level, dz * 0.94, 1.82, 0.416, 0.12, PAINT[site], 'wood', {
        yaw: a,
        parent: pole,
      });
      f.trim(p, dx * 1.846, level, dz * 1.846, 0.295, 0.295, 0.108, PAINT[site], 'wood', { yaw: a, roll: PI / 4 });
      for (const s of SIDES)
        f.trim(p, dx * 0.995, level + s * 0.171, dz * 0.995, 1.673, 0.021, 0.124, '#d4ad68', 'wood', { yaw: a });
      f.trim(p, dx * 1.835, level, dz * 1.835, 0.083, 0.083, 0.136, BRASS, 'metal', { yaw: a, roll: PI / 4 });
      kit.labels.push({ id: p, x: x + dx * 0.995, y: level, z: z + dz * 0.995, dx, dz, text: SITES[site].name });
    }
  }
  if (!ctx.headless && ctx.scene && typeof document !== 'undefined') return lettering(ctx, kit.labels);
}

// One small local atlas and at most one draw call for every painted name.
// Winding and UVs reverse together on the back, so arrows work both ways.
// Visible names follow their owner through a collapse or a round reset.
function lettering({ scene, destruction, camera: defaultCamera }, labels) {
  const names = [...new Set(labels.map((l) => l.text))];
  const panel = document.createElement('canvas');
  panel.width = 384;
  panel.height = 64 * names.length;
  const brush = panel.getContext('2d');
  if (!brush) return;
  brush.font = 'bold 49px Georgia, serif';
  brush.textAlign = 'center';
  brush.textBaseline = 'middle';
  brush.fillStyle = '#ffefbd';
  names.forEach((text, i) => brush.fillText(text, 192, 64 * i + 34, 369));
  const atlas = new CanvasTexture(panel);
  atlas.colorSpace = SRGBColorSpace;
  const positions = [],
    uv = [],
    indices = [],
    byID = new Map();
  for (const { id, x, y, z, dx, dz, text } of labels) {
    byID.set(id, positions.length);
    const row = names.indexOf(text);
    for (const s of SIDES) {
      const offset = positions.length / 3;
      for (const [u, v] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const along = (u - 0.5) * 1.586 * s;
        positions.push(x + dx * along - dz * 0.066 * s, y + (v - 0.5) * 0.347, z + dz * along + dx * 0.066 * s);
        uv.push(u, 1 - (row + 1 - v) / names.length);
      }
      indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
    }
  }
  const geo = new BufferGeometry(),
    pos = new Float32BufferAttribute(positions, 3);
  geo.setAttribute('position', pos);
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  // A far-away sign may be destroyed before these letters are first drawn.
  // Preserve the full bounds so its paint can come back on round reset.
  geo.computeBoundingSphere();
  const paint = new MeshBasicMaterial({ map: atlas, alphaTest: 0.43, depthWrite: false });
  const mesh = new Mesh(geo, paint);
  mesh.name = 'Bellwater — painted directions';
  mesh.visible = false;
  scene.add(mesh);
  const off = destruction.onHomeChange((ids) => {
    for (const id of ids) {
      const offset = byID.get(id);
      if (offset == null) continue;
      const show = destruction.atHome(id);
      for (let i = offset; i < offset + 24; i++) pos.array[i] = show ? positions[i] : 0;
      pos.needsUpdate = true;
    }
  });
  return {
    update(dt, camera = defaultCamera) {
      if (!camera?.position) return;
      let visible = false;
      for (const [, x, z] of POSTS) {
        if ((camera.position.x - x) ** 2 + (camera.position.z - z) ** 2 < 42 ** 2) {
          visible = true;
          break;
        }
      }
      mesh.visible = visible;
    },
    dispose() {
      off();
      scene.remove(mesh);
      geo.dispose();
      paint.dispose();
      atlas.dispose();
    },
  };
}
