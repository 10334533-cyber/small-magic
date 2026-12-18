import * as THREE from 'three';
import { noise, rng } from '../noise.js';
import { sstep } from '../shape.js';

// The sun and each active spell still shape the clouds in the sky shader.
// Prepaint only the drifting density. This replaces several dozen octaves
// of procedural noise per pixel with three filtered texture reads.
export function cloudBank() {
  const n = 512, field = new Float32Array(n * n), random = rng(15476);
  for (const [scale, weight] of [[16, 0.5], [32, 0.3], [64, 0.18], [128, 0.12], [256, 0.07]]) {
    const grid = new Float32Array(scale * scale);
    for (let i = 0; i < grid.length; i++) grid[i] = random() - 0.5;
    const step = scale / n;
    for (let j = 0; j < n; j++) {
      const z = (j + 0.5) * step, a = Math.floor(z);
      const row = a * scale, next = ((a + 1) % scale) * scale;
      const f = z - a, t = f * f * (3 - 2 * f);
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * step, l = Math.floor(x), r = (l + 1) % scale;
        const g = x - l, u = g * g * (3 - 2 * g);
        const p = grid[row + l] + (grid[row + r] - grid[row + l]) * u;
        const q = grid[next + l] + (grid[next + r] - grid[next + l]) * u;
        field[j * n + i] += weight * (p + (q - p) * t);
      }
    }
  }
  const data = new Uint8ClampedArray(field.length);
  for (let i = 0; i < field.length; i++) data[i] = (field[i] + 0.5) * 255;
  const tex = new THREE.DataTexture(new Uint8Array(data.buffer), n, n, THREE.RedFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// The strips are sampled once at 0.234° intervals. Keep the shelves
// several samples wide, even at their steepest exposed ends.
function spur(a, foot, rim, ledge, toe) {
  return sstep(foot, rim, a) * (1 - sstep(ledge, toe, a));
}

function seaCliffs(a, layer, height, grain) {
  if (a > -4 && a < 18) {
    // Stagger the two capes, cutting a saddle behind the lantern.
    if (layer === 2) {
      height += .82 * spur(a, -4, -.7, .1, 1.7)
        + .74 * spur(a, 3.1, 6.4, 6.9, 7.7)
        - 1.44 * spur(a, 8, 9.6, 11.7, 13)
        + .28 * spur(a, 12.4, 13.3, 13.7, 14.3);
    } else {
      height += .96 * spur(a, 1.1, 4.1, 5.2, 6.2)
        - 1.73 * spur(a, 6.9, 8.6, 10, 11.2)
        + .54 * spur(a, 11, 11.8, 12.1, 12.9)
        + .46 * spur(a, 13.8, 14.65, 15, 15.5);
      // A detached stack, with open sea beyond.
      height += 1.76 * spur(a, 15.7, 16.65, 16.9, 18);
    }
    return height + grain * spur(a, -4, 1, 16.9, 18);
  }
  if (a > 35 && a < 76) {
    // A lower shelf crosses in front of the islands on the southern bearing.
    height += layer === 2
      ? .54 * spur(a, 52, 54.6, 55.5, 57) - .56 * spur(a, 61, 63, 66, 68)
        + .32 * spur(a, 66.3, 67.7, 68.4, 69.1) - 1.16 * spur(a, 68, 70, 71.3, 74)
      : .75 * spur(a, 39, 40.3, 41.1, 43) - .54 * spur(a, 47, 49.6, 50, 51)
        + .68 * spur(a, 58, 60.2, 61.8, 62.5) + .6 * spur(a, 64.9, 66.4, 66.9, 67.8);
    return height + grain * spur(a, 35, 40, 72, 76);
  }
  return height;
}

// Lower headlands step down behind Saltwind and leave a clear sea horizon.
// Fine, broken silhouettes on the nearest two ridges suggest distant woods.
// These are scenic backdrops only, beyond the simulated map.
export function ridgeAngle(cos, sin, layer, degrees, wood) {
  const sea = Math.max(0.895 * sin + 0.445 * cos, 0.84 * sin - 0.32 * cos);
  const taper = sstep(0.15, 0.72, sea);
  const pines = noise(cos * 194 + layer * 7, sin * 194 + 5);
  const ridges = noise(cos * 19 + 0.5, sin * 19 + layer);
  const crest = .31 * noise(cos * 46 + layer, sin * 46 - 9)
    + .14 * noise(cos * 99 + layer, sin * 99 + 17);
  const headland = .78 * ridges + .39 * wood * pines + (1 - .54 * wood) * crest;
  const shore = (degrees + headland) * (1 - 0.95 * taper) - 2.6 * sstep(0.57, 0.75, sea);
  if (layer < 2) return shore;
  // A pair of low, blue isles on the bearing of the orchard lane, with
  // open water on either side when looking out from the harbour.
  const facing = layer === 2 ? 0.49 * cos + 0.872 * sin : 0.59 * cos + 0.807 * sin;
  const isle = sstep(layer === 2 ? 0.963 : 0.938, 0.997, facing);
  const height = shore + isle * (layer * 1.23 + degrees * 0.23 + 0.66 * ridges);
  if (cos < 0 || sin < -.1) return height;
  // Restore a little of the rock grain lost when tapering the ranges.
  const grain = .42 * crest + .17 * pines + .26 * ridges;
  return seaCliffs(Math.atan2(sin, cos) * 180 / Math.PI, layer, height, grain);
}

// Paint successive ridges with folded slopes, thin rock courses and a
// snowline that follows the gullies. The existing cloud tile provides all
// the grain. Circular coordinates keep the east seam closed at every LOD.
export const RANGES = /* glsl */ `
  varying vec3 vCol;
  varying vec4 vDat;
  varying vec3 vWorld;
  uniform sampler2D uCloudField;
  void main() {
    float top = vDat.z;
    float snowRange = step(5., vDat.w);
    float woods = clamp(vDat.w - 10. * snowRange, 0., 1.);
    float radial = length(vWorld.xz);
    vec2 unit = vWorld.xz / radial;
    vec2 tangent = vec2(-unit.y, unit.x);
    float elev = vWorld.y / radial;
    float down = (top - vWorld.y) / max(.058 * radial, top);
    // Fold broad forms towards the sun and carve a few finer channels
    // along them. Centre each range's texture so they do not line up.
    vec2 uv = unit * (2.41 + .00031 * radial) + radial * .00093;
    float bluff = smoothstep(.086,.242,top/radial);
    vec2 along = tangent * (elev * .823 + down * mix(.112, .035, bluff));
    vec2 face = uv - along + unit * (.74 * elev);
    float massif = texture2D(uCloudField, face * .52).r;
    vec2 rock = face + (.067*massif + .076*elev)*tangent;
    float rib = texture2D(uCloudField, rock*1.85).r;
    float facet = texture2D(uCloudField, rock*4.33 + unit*elev*2.16).r;
    float brush = texture2D(uCloudField, uv*9.23+unit*(elev*42.6+rib*.22)).r;
    float bank = dot(-unit,uSun.xz);
    float side = dot(tangent,uSun.xz);
    // Across adjacent spurs the lit plane changes sides with the sun.
    float plane = (massif-.5)*1.06 + (rib-.5)*.73 + (facet-.5)*.221;
    float light = smoothstep(-.173,.193,.058*bank + .022 + plane*(.884+.458*side));
    light = mix(.367+.16*bluff,light,.55+.345*bluff);
    float ledge = smoothstep(.41,.61,brush*.57+facet*.43);
    vec3 shade = vCol*vec3(.48,.65,.91);
    vec3 sun = vCol*vec3(1.28,1.22,1.07) + vec3(.053,.052,.038);
    vec3 col = mix(shade,sun,.113*ledge+.887*light);
    float tree = smoothstep(.45,.58, .43*massif + .36*facet + .21*brush);
    col *= 1. - woods * (.13 + .41*tree);
    // Snow at altitude, with chipped cornices and exposed slate.
    float rockLine = elev + .047*(rib-.5) + .081*(massif-.5)
      - .073*(facet-.5) + .024*(brush-.5);
    float snow = snowRange * smoothstep(.273, .341, rockLine);
    vec3 blueIce = mix(vec3(.29,.458,.753), vec3(1.16,1.34,1.48), light*.81+ledge*.19);
    col = mix(col, blueIce, snow);
    col = mix(col,uHaze,.255 * (1.-bluff) + .184*smoothstep(.22,.78,down));
    // The planes are outside the playable world. Establish an optical
    // depth for each layer and leave the valleys full of cooler air.
    vec3 ray = vWorld - cameraPosition;
    float d = length(ray);
    float optical = min(d, 156. + .104 * d + smoothstep(.04,.84,down)*106.);
    vec3 view = cameraPosition + ray*(optical/max(.001,d));
    vec3 illum = uSunCol*(.635+.16*light) + uSkyCol*.71;
    gl_FragColor = vec4(air(col * illum, view), 1.);
  }
`;
