import * as T from 'three';
import { materialID } from './architecture-materials.js';
import { TAU } from './buildings-kit.js';

// One tooth and its sector of the blade. The two bevels and the concentric
// grooves are in the steel itself. Share this geometry round the spindle.
export function sawBlade(ctx, material, position) {
  const count = 24;
  const pitch = TAU / count;
  const vertices = [],
    shades = [];
  function point(side, angle, profile) {
    const [radius, width, shade] = profile;
    return [side * width, radius * Math.cos(pitch * angle), radius * Math.sin(pitch * angle), shade];
  }
  function quad(a, b, c, d) {
    for (const [x, y, z, shade] of [a, b, c, a, c, d]) {
      vertices.push(x, y, z);
      shades.push(shade, shade, shade, shade);
    }
  }
  // Radius, half thickness and light returned by each machined band.
  // The cutting edge stays within the old disc and tooth envelope.
  const rings = [
    [0.214, 0.18, 134],
    [0.498, 0.179, 144],
    [0.566, 0.135, 221],
    [0.923, 0.107, 246],
    [0.951, 0.091, 161],
    [0.996, 0.107, 252],
    [1.193, 0.092, 211],
  ];
  const edge = [
    [0, rings.at(-1)],
    [0.122, [1.427, 0.032, 255]],
    [0.764, [1.278, 0.068, 231]],
    [1, rings.at(-1)],
  ];
  for (const side of [-1, 1]) {
    const face = (a, b, c, d) => (side > 0 ? quad(a, b, c, d) : quad(d, c, b, a));
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1],
        b = rings[i];
      face(point(side, 0, a), point(side, 0, b), point(side, 1, b), point(side, 1, a));
    }
    face(...edge.map(([angle, r]) => point(side, angle, r)));
  }
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1],
      b = edge[i];
    quad(point(1, ...a), point(-1, ...a), point(-1, ...b), point(1, ...b));
  }
  quad(point(-1, 0, rings[0]), point(1, 0, rings[0]), point(1, 1, rings[0]), point(-1, 1, rings[0]));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  // Use the mill wheel's architecture material and baked-light channels.
  const shade = new T.Uint8BufferAttribute(shades, 4, true);
  g.setAttribute('aAOLow', shade);
  g.setAttribute('aAOHigh', shade);
  g.setAttribute('aScale', new T.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3));
  g.setAttribute('aMat', new T.InstancedBufferAttribute(new Float32Array(count).fill(materialID('metal')), 1));
  g.setAttribute('aLantern', new T.InstancedBufferAttribute(new Float32Array(count * 4), 4));
  const blade = new T.InstancedMesh(g, material, count);
  const rotation = new T.Matrix4();
  const steel = new T.Color(0xfbf0df);
  for (let i = 0; i < count; i++) {
    blade.setMatrixAt(i, rotation.makeRotationX(pitch * i));
    blade.setColorAt(i, steel);
  }
  blade.name = 'Copper Falls · circular saw';
  blade.position.copy(position);
  blade.castShadow = blade.receiveShadow = true;
  ctx.scene.add(blade);
  return blade;
}
