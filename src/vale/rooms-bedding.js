import { BufferGeometry, Float32BufferAttribute } from 'three';

// The visible cloth uses shared indexed surfaces, separate from the original
// rectangular support. Each trim is removed together with that bed.
function surface(points, faces) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  const uv = [];
  for (let i = 0; i < points.length; i += 3) uv.push(points[i] + 0.5, points[i + 2] + 0.5);
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}
const band = (i, n) => Math.sin(Math.PI * (i / n - 0.5));

// Two puffy panels pinched together around a narrow piping seam. Short folds
// taper inward from the stitched edges, with a little lift at the corners.
function pillow(nx, nz) {
  const p = [],
    f = [],
    stride = nx + 1,
    count = stride * (nz + 1);
  for (const side of [1, -1]) {
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const u = band(i, nx),
          v = band(j, nz);
        const a = u * u,
          b = v * v,
          gather = a * b;
        const bulge = Math.pow(Math.max(0, (1 - a) * (1 - b)), 0.39);
        const wrinkle = 0.106 * (a * a * Math.sin(v * 18 + 2 * u) + b * b * Math.cos(u * 24 + v * 4));
        const lift = 0.066 * gather + 0.024 * Math.sin(3.7 * u + 1.4 * v);
        const y = lift + side * (0.014 + bulge * (0.445 + wrinkle - 0.037 * Math.cos(u * 5.13) * Math.cos(v * 4.1)));
        p.push(u * (0.497 - 0.038 * b), y, v * (0.497 - 0.043 * a));
        if (i < nx && j < nz) {
          const k = j * stride + i + (side > 0 ? 0 : count);
          if (side > 0) f.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
          else f.push(k, k + 1, k + stride, k + 1, k + stride + 1, k + stride);
        }
      }
  }
  function seam(a, b) {
    f.push(a, b, a + count, b, b + count, a + count);
  }
  for (let i = 0; i < nx; i++) {
    seam(i, i + 1);
    seam(nz * stride + i + 1, nz * stride + i);
  }
  for (let j = 0; j < nz; j++) {
    seam((j + 1) * stride, j * stride);
    seam(j * stride + nx, (j + 1) * stride + nx);
  }
  return surface(p, f);
}

// A rolled edge curls under the sides. The wide part is slightly rumpled
// with a shallow stitched channel and loosely gathered corners. The same
// shape is cut shorter for the folded runner at the foot of the bed.
function drape(level) {
  const ribs = [
    [
      [0, 0.468],
      [0.419, 0.403],
      [0.493, 0.285],
      [0.497, -0.468],
    ],
    [
      [0, 0.472],
      [0.235, 0.459],
      [0.409, 0.422],
      [0.475, 0.334],
      [0.494, 0.108],
      [0.498, -0.456],
      [0.479, -0.491],
    ],
    [
      [0, 0.473],
      [0.237, 0.437],
      [0.332, 0.465],
      [0.415, 0.421],
      [0.458, 0.382],
      [0.488, 0.293],
      [0.495, 0.097],
      [0.499, -0.452],
      [0.48, -0.484],
    ],
  ][level];
  const path = [
    ...ribs
      .slice(1)
      .reverse()
      .map(([x, h]) => [-x, h]),
    ...ribs,
  ];
  const p = [],
    f = [],
    rows = [6, 8, 12][level],
    stride = path.length;
  for (let j = 0; j <= rows; j++) {
    const v = band(j, rows),
      z = 0.5 * v;
    const end = 0.51 - 0.938 * Math.exp(-19 * (1 - Math.abs(v)));
    for (let i = 0; i < stride; i++) {
      const [x, h] = path[i];
      const r = Math.abs(x) * 2;
      const fold = 0.018 * Math.sin(15.6 * x + 9.6 * v) + 0.008 * Math.cos(22.41 * v - 7.8 * x);
      const skirt = Math.max(0, 0.33 - h);
      const y = Math.min(h, end) + fold * (0.59 + skirt);
      const hem = x * (1 + 0.006 * skirt * Math.cos(14 * v + 2 * x) - 0.009 * Math.pow(Math.abs(v) * r, 9));
      const gather = 0.0019 * r * Math.sin(18 * x + 9 * v);
      p.push(hem, y, z * (1 - 0.026 * Math.pow(r, 10)) + gather);
      if (i + 1 < stride && j < rows) {
        const k = j * stride + i;
        f.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
      }
    }
  }
  return surface(p, f);
}

function variants(low, medium, full) {
  full.qualityVariants = { medium, low };
  return full;
}
let pad, spread;
function padding() {
  return (pad ??= variants(pillow(4, 4), pillow(6, 4), pillow(8, 6)));
}
function blanket() {
  return (spread ??= variants(drape(0), drape(1), drape(2)));
}

const shades = {
  merchant: [0xc18439, 0x6e5264, 0xa44339, 0xaa6234, 0x38788a, 0x618157],
  port: [0x386a83, 0x6c3935, 0x8d4a3a, 0x40766d, 0x937645, 0x356882],
  academy: [0x705379, 0x9a6740, 0x675289, 0x694458, 0x70597f],
  cabin: [0xb58448, 0x5e7450, 0x91623d, 0x91613b, 0x706f3a],
  farm: [0xbf7131, 0x41766b, 0x9a5140, 0x9f4436],
};
const ivory = 0xffe8c5,
  walnut = 0x653824,
  oak = 0x9b5832,
  bronze = 0xbb7335;
const low = { detail: 1 },
  high = { detail: 3 };
const paddingTrim = {
  detail: 1,
  get visualGeometry() {
    return padding();
  },
};
const drapeTrim = {
  detail: 1,
  get visualGeometry() {
    return blanket();
  },
};

// All dimensions are local to the existing bed. Edges and caps stay just
// proud of its original timber, including the shallow posts in the cabins.
export function bedstead(a, id, x, y, z) {
  const { paint, style, variant, trim, stairSide: k } = a;
  const wool = shades[style]?.[variant] ?? paint.awning;
  function f(u, h, v, w, t, d, color, mat = 'wood', opts = { detail: 2 }) {
    trim(id, x + u, y + h, z + v, w, t, d, color, mat, opts);
  }
  f(0, 0.079, 0, 1.212, 0.121, 2.179, walnut, 'moulding', low);
  // The turned lip sits just above the 480 mm bed frame under the mattress.
  f(0, 0.445, 0, 1.192, 0.082, 2.174, paint.beam, 'moulding', low);
  f(0, 0.49, -1.05, 1.22, 0.98, 0.14, paint.beam, 'panel', low);
  f(0, 0.928, -1.051, 1.237, 0.097, 0.168, oak, 'moulding', low);
  f(0, 0.29, 1.074, 1.005, 0.223, 0.033, walnut, 'moulding');
  f(0, 0.284, 1.091, 0.885, 0.156, 0.018, oak, 'wood', high);
  for (const s of [-1, 1]) {
    f(s * 0.548, 0.492, -1.04, 0.129, 0.977, 0.159, walnut, 'wood');
    f(s * 0.23, 0.731, -0.977, 0.44, 0.275, 0.033, oak, 'moulding');
    f(s * 0.539, 0.278, 1.017, 0.135, 0.556, 0.134, walnut, 'wood', low);
    f(s * 0.539, 0.553, 1.017, 0.15, 0.051, 0.145, oak, 'moulding');
    f(s * 0.539, 0.483, 1.017, 0.14, 0.026, 0.139, bronze, 'metal', high);
    f(s * 0.587, 0.282, 0, 0.03, 0.235, 1.895, walnut, 'moulding');
    f(s * 0.601, 0.281, 0, 0.015, 0.166, 1.776, oak, 'wood', high);
    for (const end of [-1, 1])
      f(s * 0.609, 0.31, 0.849 * end, 0.015, 0.045, 0.045, bronze, 'metal', { ...high, pitch: Math.PI / 4 });
  }
  f(0, 0.523, 0, 1.177, 0.158, 2.048, ivory, 'linen', paddingTrim);
  f(0, 0.542, 0.306, 1.207, 0.294, 1.47, wool, 'patchwork', drapeTrim);
  f(0, 0.624, -0.3, 1.221, 0.195, 0.177, ivory, 'ticking', {
    detail: 2,
    get visualGeometry() {
      return blanket();
    },
  });
  f(k * 0.018, 0.682, -0.749, 0.913, 0.297, 0.447, ivory, 'linen', {
    detail: 1,
    pitch: 0.129,
    yaw: k * 0.038,
    get visualGeometry() {
      return padding();
    },
  });
}

// Local origin stays at the bed centre even when the home is mirrored.
export function bedCoverlet(f, dye, trim, forest = false) {
  const depth = forest ? 0.623 : 0.427;
  f(0, 0.525, forest ? 0.594 : 0.692, 1.248, 0.428, depth, dye, 'coverlet', drapeTrim);
  f(-0.038, 0.715, -0.492, 0.579, 0.245, 0.267, dye, 'ticking', {
    detail: 2,
    pitch: 0.205,
    yaw: -0.094,
    get visualGeometry() {
      return padding();
    },
  });
  // Four short tufts at the turned edge, out of the walking lane.
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const z = (forest ? 0.594 : 0.692) + end * depth * 0.388;
      f(0.614 * s, 0.321, z, 0.014, 0.056, 0.018, trim, 'cloth', high);
    }
}

// Four fabric finishes share the house shader. Body coordinates keep the
// warp continuous where the quilt turns down the side of the mattress.
// AA is already measured in metres by the material's texture projection.
export const BED_PAINT = /* glsl */ `
    vec3 fPos = vHouseLocal;
    vec3 fSize = vHouseSize.xyz;
    vec3 local = fPos / fSize;
    float edge = abs(local.x);
    float drop = max(0.,.31-local.y)*fSize.y;
    vec2 yarn = vec2(fPos.x+sign(fPos.x)*drop*smoothstep(.422,.488,edge),fPos.z);
    float filterWidth = max(.00065,.55*aa);
    float along = abs(yarn.y);
    vec3 thread = vec3(.90,.586,.248);
    if (m == 11.0625) {
      // A raised cord around the pillow, with a few shallow gathering lines.
      float welt=abs(fPos.y-.006*sin(7.*yarn.x));
      float seam=1.-smoothstep(.002,.006+filterWidth,welt);
      base*=.96+.14*local.y-.25*seam;
      base=mix(base,thread,.31*seam);
    } else if (m == 11.125) {
      // Alternating pieces of dyed wool, quilted on the bias.
      yarn.y+=sign(fPos.z)*drop*smoothstep(.446,.488,abs(local.z));
      vec2 diag=vec2(yarn.x+yarn.y,yarn.x-yarn.y)*3.77;
      vec2 stepEdge=abs(fract(diag+.5)-.5);
      float inset=min(stepEdge.x,stepEdge.y)*.188;
      float seam=1.-smoothstep(.003,.013+filterWidth,inset);
      float light=1.-smoothstep(.002,.006+filterWidth,abs(inset-.012));
      float patchTint=mod(floor(diag.x)+floor(diag.y),2.);
      base*=.964+.122*patchTint+.084*light-.247*seam;
      if (uValeFine) {
        float t=stepEdge.x<stepEdge.y?diag.y:diag.x;
        float dash=1.-smoothstep(.19,.315+filterWidth*8.,abs(fract(t*6.)-.5));
        float stitch=(1.-smoothstep(.001,.004+filterWidth,inset))*dash;
        base=mix(base,thread,.59*stitch*(1.-smoothstep(.003,.016,aa)));
      }
    } else if (m == 11.1875) {
      // Woven ticking on the bolster. The white turned sheet has two hems.
      bool bolster=fSize.x<.8;
      float axis=bolster?abs(yarn.x):along;
      float stripe=abs(axis-(bolster ? .174 : .047));
      float border=min(abs(stripe-.019)-.002,stripe-.009);
      float line=1.-smoothstep(-filterWidth,filterWidth,border);
      base=mix(base,bolster?thread:vec3(.416,.213,.144),line*.88);
      if(bolster)base*=.93+.13*cos(yarn.x*143.);
    } else {
      // A handwoven diamond border continues down the hanging ends.
      float side=abs(local.z);
      vec2 cell=vec2(abs(fract(yarn.x*6.+.5)-.5),side*2.48);
      float lozenge=abs(cell.x+cell.y-.352)-.04;
      float blossom=cell.x+cell.y-.126;
      float band=min(abs(side-.398)-.012,abs(side-.293)-.009);
      float motif=min(min(lozenge,blossom)*.16,band*fSize.z);
      float hem=abs(side-.347);
      float dash=abs(fract(32.*yarn.x)-.5);
      float stitch=(1.-smoothstep(.014,.022+filterWidth,hem))*(1.-smoothstep(.19,.27+filterWidth,dash));
      base*=.85+.18*smoothstep(.285,.33,side);
      base=mix(base,thread,max(.69*stitch,1.-smoothstep(-filterWidth,filterWidth,motif)));
    }
    if (uValeFine) {
      float weave=1.-smoothstep(.003,.012,aa);
      base*=1.+weave*(.049*sin(yarn.x*422.)+.058*sin(yarn.y*518.));
    }
`;
