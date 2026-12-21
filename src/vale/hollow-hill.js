// Meadow, turf and earthwork share one continuous contour. The collision
// pieces retain their individual IDs: opening a breach removes just that
// volume and the exposed section is sealed by the same contouring pass.
import * as THREE from 'three';
import { shadowed } from '../air.js';
import { bankBase, bankHeight } from './hollow-supports.js';
import { selectHollowView } from './hollow-distance.js';
import { performanceDetail } from './environment-quality.js';

const { sin, cos, abs, min, max, sqrt } = Math;
function blend(a, b, width) {
  const t = max(0, width - abs(a - b));
  return max(a, b) + t * t / (4 * width);
}

// The top and underside of the living sod in the inn's local coordinates.
// It continues below the ground to the actual bases of the four banks:
// digging away the meadow reveals earth instead of a floating edge.
function column(x, z, alive, grade, out) {
  const u = abs(x), v = abs(z);
  const side = x < 0 ? -1 : 1, i = x < 0 ? 0 : 1;
  const wing = u >= 7.22 && (alive & (1 << i)) ? bankHeight(x, z, side) : null;
  const back = z <= -5.37 && (alive & (4 << i)) ? bankHeight(x, z, side, true) : null;
  let mask = (wing == null ? 0 : 1 << i) | (back == null ? 0 : 4 << i);
  let y = -99, base = 99, owner = -1;
  if (wing != null || back != null) {
    y = max(wing ?? -99, back ?? -99);
    owner = back == null || (wing != null && u + z > 2.02) ? i : i + 2;
    base = bankBase;
  }
  if (alive & 16 && u < 8.25 && v < 6.51) {
    // Roll the sod down over the edge of the ceiling. Each arch has
    // a shallower return so the crown of the stonework stays visible.
    const lip = .086 * sin(x * 1.42 + z * .27) + .061 * sin(3.1 * x + z);
    const corner = max(u - 7.54, 0);
    if (v < 6.351 + lip - corner * corner * .35 && u < 8.162 + .064 * sin(z * 1.6)) {
      mask |= 16;
      const roof = 4.58 + .067 * cos(.67 * x + z * .4) - .064 * max(v - 5.3, 0);
      if (roof > y) owner = 4;
      y = blend(y, roof, .32);
      const rim = max(0, min(1, (v - 5.19) * 1.6));
      base = min(base, 4.044 - rim * (.48 + lip - .23 * max(0, 1 - .34 * u)));
    }
  }
  if (alive & 32) {
    const r = 1 - (x / 7.83) ** 2 - (z / 5.97) ** 2;
    if (r > 0) {
      mask |= 32;
      const dome = 4.14 + 1.84 * sqrt(r);
      if (dome > y) owner = 5;
      y = blend(y, dome, .48);
      base = min(base, 4.14);
    }
  }
  if (owner < 0) return false;
  const swell = .068 * sin(.87 * x + .46 * z) + .051 * sin(1.59 * z - .37 * x);
  const fold = .03 * cos(2.49 * x + 1.49 * z) + .018 * sin(3.31 * z - 1.36 * x);
  const flank = max(0, min(1, (4.32 - y) * .67));
  y += swell + fold + flank * (.081 * sin(1.61 * x + .77 * z) + .052 * cos(2.04 * z - .49 * x));
  // An uneven lap of short turf softens the last stride down to the
  // field. Keep the original grade even after a spell digs underneath.
  if (y < 2.5) {
    const toe = max(0, .92 - abs(y - grade(x, z) + .07));
    y += (.066 + .129 * sin(1.14 * x + .58 * z) + .061 * cos(.86 * x - 1.3 * z)) * toe * toe;
  }
  out.mask = mask;
  out.top = y;
  out.base = base;
  out.owner = owner;
  return out.top > base;
}

// Surface nets. A single shared vertex per crossing cell joins the bank,
// roof and the undersides of the two arches without skirts or coplanar faces.
// Each packed entry stores the cell address, sign of corner zero and
// the three crossing edges there. Only cells on joins have alternatives.
const strideY = .4, firstY = -3.623, layers = 26;
function contour(step, grade) {
  const x0 = -Math.round(26 / step) * step, z0 = -Math.round(24 / step) * step;
  const nx = Math.ceil(50 / step) + 1, nz = Math.ceil(36.6 / step) + 1;
  const area = nx * nz;
  const owners = new Uint8Array(area), ground = new Float32Array(area), roof = new Float32Array(area);
  const sample = {};
  for (let j = 0, k = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++, k++) {
      if (!column(i * step + x0, j * step + z0, 63, grade, sample)) continue;
      ground[k] = sample.base;
      roof[k] = sample.top;
      owners[k] = sample.mask;
    }
  }

  // Bake the local cuts, not a separate hill per damage combination.
  // Most cells touch just one owner and therefore have a single contour.
  const vertices = [], addresses = [], variants = [];
  const d = new Float32Array(8), t = new Float32Array(4), b = new Float32Array(4);
  for (let k = 0; k < area - nx - 1; k++) {
    const mask = owners[k] | owners[k+1] | owners[k+nx] | owners[k+nx+1];
    for (let subset = mask; subset; subset = (subset-1) & mask) {
      for (let i = 0; i < 4; i++) {
        const j = k + (i & 1) + ((i >> 1) * nx);
        if (!(owners[j] & subset)) t[i] = -99;
        else if (!(owners[j] & ~subset)) {
          t[i] = roof[j];
          b[i] = ground[j];
        } else if (column((j % nx)*step+x0, ((j/nx)|0)*step+z0, subset, grade, sample)) {
          t[i] = sample.top;
          b[i] = sample.base;
        } else t[i] = -99;
      }
      d.fill(firstY - bankBase,4);
      for (let layer = 0; layer < layers; layer++) {
        const y = firstY + (layer+1) * strideY;
        d[0]=d[4]; d[1]=d[5]; d[2]=d[6]; d[3]=d[7];
        d[4]=max(-strideY,min(strideY,t[0]-y,y-b[0]));
        d[5]=max(-strideY,min(strideY,t[1]-y,y-b[1]));
        d[6]=max(-strideY,min(strideY,t[2]-y,y-b[2]));
        d[7]=max(-strideY,min(strideY,t[3]-y,y-b[3]));
        const inside = d[0] > 0;
        if ((d[1]>0)===inside && (d[2]>0)===inside && (d[3]>0)===inside &&
            (d[4]>0)===inside && (d[5]>0)===inside && (d[6]>0)===inside && (d[7]>0)===inside) continue;
        let sx=0, sy=0, sz=0, n=0;
        for (let c=0;c<7;c++) {
          for (let axis=1;axis<=4;axis*=2) {
            if (c & axis) continue;
            const p=d[c], q=d[c|axis];
            if ((p>0)===(q>0)) continue;
            const f=p/(p-q);
            sx += c & 1 ? 1 : axis===1 ? f : 0;
            sy += c & 4 ? 1 : axis===4 ? f : 0;
            sz += c & 2 ? 1 : axis===2 ? f : 0;
            n++;
          }
        }
        const key = layer * area + k;
        const flags = (inside ? 8 : 0) | ((d[1]>0)!==inside ? 1 : 0)
          | ((d[2]>0)!==inside ? 2 : 0) | ((d[4]>0)!==inside ? 4 : 0);
        variants.push((mask << 6) | subset);
        addresses.push((key << 4) | flags);
        vertices.push((k % nx + sx/n) * step + x0, y + (sy/n - 1) * strideY,
          (((k/nx)|0) + sz/n) * step + z0);
      }
    }
  }
  const packed = Uint32Array.from(addresses);
  const solve = prepareCuts(packed, variants, vertices, owners, nx, area);
  function sculpt(alive) {
    const { xyz, cells, keys, normals } = solve(alive);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    if (alive !== 63) {
      // A cut follows the surviving contour, not the original roof line.
      // Only columns adjoining a lost support can expose a fresh face.
      const lip = new Float32Array(area).fill(-Infinity);
      const paint = new Uint8Array(cells.length * 2);
      for (let i = 0; i < cells.length; i++) {
        const k = (cells[i] >>> 4) % area;
        if (!((owners[k] | owners[k+1] | owners[k+nx] | owners[k+nx+1]) & ~alive)) continue;
        lip[k] = max(lip[k], xyz[i*3+1]);
        paint[i*2] = 255;
      }
      for (let i = 0; i < cells.length; i++) if (paint[i*2]) {
        const k = (cells[i] >>> 4) % area;
        paint[i*2+1] = min(255, (lip[k] - xyz[i*3+1]) * 50);
      }
      geometry.setAttribute('aCut', new THREE.BufferAttribute(paint, 2, true));
    }
    geometry.setIndex(new THREE.BufferAttribute(join(cells, keys, nx, area), 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(-1,1.3,-5.7),31);
    geometry.userData.roots = { owners, cells, nx, step, x0, z0, alive };
    return geometry;
  }
  return { intact: sculpt(63), sculpt };
}

// Two rounds of vertex smoothing and one for shading. A change farther
// than three cells away cannot change the surface or normal at this point.
function nearCells(owners, nx, radius) {
  const area = owners.length;
  const output = new Uint8Array(area), row = new Uint8Array(area);
  for (let k = 0; k < area; k++) {
    const x = k % nx, end = k + min(radius+1,nx-x-1);
    for (let p = k - min(x,radius); p <= end; p++) row[k] |= owners[p];
  }
  for (let k = 0; k < area; k++) {
    const end = min(area-1,k+(radius+1)*nx);
    for (let p = k - min((k/nx)|0,radius)*nx; p <= end; p+=nx) output[k] |= row[p];
  }
  return output;
}

// The two wings are farther apart than a neighborhood, as are the two
// rear banks. Their cut variants can be solved together without sharing
// an ID at runtime. Only keep data at the actual joins.
function prepareCuts(packed, variants, vertices, owners, nx, area) {
  const n = packed.length;
  const near = nearCells(owners, nx, 3);
  const halo = nearCells(owners, nx, 6);
  const offset = new Uint32Array(n);
  const pairs = new Uint8Array(64);
  for (let m = 0; m < 64; m++) pairs[m] = (m & 3 ? 1 : 0) | (m & 12 ? 2 : 0) | ((m & 48) >> 2);
  let capacity = 0;
  for (let i = 0; i < n; i++) {
    const mask = near[(packed[i] >>> 4) % area];
    offset[i] = capacity;
    let extra = mask & ~(variants[i] >> 6);
    let copies = 1;
    while (extra) { extra &= extra-1; copies *= 2; }
    capacity += copies;
  }
  const rules = new Uint16Array(capacity);
  const tags = new Uint32Array(capacity);
  const coords = new Float32Array(capacity*3), normals = new Float32Array(capacity*3);
  const raw = new Float32Array(n*3), cells = new Uint32Array(n);
  const Index = n < 65536 ? Uint16Array : Uint32Array;
  const active = new Index(n), keys = new Index(area * layers);
  const triangles = new Index(n*8), sums = new Float32Array(n*3), degree = new Uint8Array(n);
  const scope = new Uint8Array(n), surrounding = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const k = (packed[i] >>> 4) % area;
    scope[i] = near[k];
    surrounding[i] = pairs[halo[k]];
  }
  for (let state = 15; state; state--) {
    const alive = (state & 1 ? 3 : 0) | (state & 2 ? 12 : 0) | ((state & 12) << 2);
    const broken = state ^ 15;
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (((variants[i] >> 6) & alive) !== (variants[i] & 63)) continue;
      const key = packed[i] >>> 4;
      if ((surrounding[i] & broken) !== broken) continue;
      keys[key] = count+1;
      active[count] = i;
      cells[count] = packed[i];
      raw[count*3] = vertices[i*3]; raw[count*3+1] = vertices[i*3+1]; raw[count*3+2] = vertices[i*3+2];
      count++;
    }
    const faces = join(cells.subarray(0,count), keys, nx, area, triangles);
    const normal = relax(raw.subarray(0,count*3), faces, sums.subarray(0,count*3), degree.subarray(0,count));
    for (let j = 0; j < count; j++) {
      const i = active[j], key = packed[i] >>> 4, mask = scope[i];
      keys[key] = 0;
      if ((pairs[mask] & broken) !== broken) continue;
      const idx = offset[i]++;
      tags[idx] = packed[i];
      rules[idx] = (mask << 6) | (mask & alive);
      for (let c = 0; c < 3; c++) {
        coords[idx*3+c] = raw[j*3+c];
        normals[idx*3+c] = normal[j*3+c];
      }
    }
  }
  return (alive) => {
    let count = 0;
    for (let i = 0; i < capacity; i++) if (((rules[i] >> 6) & alive) === (rules[i] & 63)) count++;
    const xyz = new Float32Array(count*3), vn = new Float32Array(count*3);
    const cells = new Uint32Array(count), keys = new Index(area * layers);
    for (let i = 0, k = 0; i < capacity; i++) {
      if (((rules[i] >> 6) & alive) !== (rules[i] & 63)) continue;
      keys[tags[i] >>> 4] = k+1;
      cells[k] = tags[i];
      const a = k*3, b = i*3;
      xyz[a] = coords[b]; xyz[a+1] = coords[b+1]; xyz[a+2] = coords[b+2];
      vn[a] = normals[b]; vn[a+1] = normals[b+1]; vn[a+2] = normals[b+2];
      k++;
    }
    return { xyz, cells, keys, normals: vn };
  };
}

function join(cells, keys, nx, area, triangles) {
  const n = cells.length;
  triangles ??= n < 65536 ? new Uint16Array(n*8) : new Uint32Array(n*8);
  let end = 0;
  function quad(p,q,r,s) {
    if (!q || !r || !s) return;
    q--; r--; s--;
    triangles[end++]=p; triangles[end++]=q; triangles[end++]=r;
    triangles[end++]=p; triangles[end++]=r; triangles[end++]=s;
  }
  for (let p=0;p<n;p++) {
    const c=cells[p], k=c>>>4;
    if (c & 1) {
      const a=keys[k-area], b=keys[k-nx];
      quad(p,c&8?a:b,keys[k-area-nx],c&8?b:a);
    }
    if (c & 2) {
      const a=keys[k-1], b=keys[k-area];
      quad(p,c&8?a:b,keys[k-1-area],c&8?b:a);
    }
    if (c & 4) {
      const a=keys[k-nx], b=keys[k-1];
      quad(p,c&8?a:b,keys[k-1-nx],c&8?b:a);
    }
  }
  return triangles.subarray(0,end);
}

// Round off the last planar cuts. Give every quad's sides equal weight.
function relax(xyz, triangles, sums, count) {
  function edge(a,b) {
    count[a]++;
    sums[a*3] += xyz[b*3]; sums[a*3+1] += xyz[b*3+1]; sums[a*3+2] += xyz[b*3+2];
  }
  for (let pass=0;pass<2;pass++) {
    sums.fill(0); count.fill(0);
    for (let i=0;i<triangles.length;i+=6) {
      const a=triangles[i], b=triangles[i+1], c=triangles[i+2], d=triangles[i+5];
      edge(a,b); edge(b,c); edge(c,d); edge(d,a);
    }
    for (let i = 0; i < xyz.length; i++) {
      const n = count[(i/3)|0];
      if (n) xyz[i] += .70 * (sums[i] / n - xyz[i]);
    }
  }
  sums.fill(0);
  for (let i=0;i<triangles.length;i+=6) {
    const a=triangles[i]*3, b=triangles[i+1]*3, c=triangles[i+2]*3, d=triangles[i+5]*3;
    const ax=xyz[c]-xyz[a], ay=xyz[c+1]-xyz[a+1], az=xyz[c+2]-xyz[a+2];
    const bx=xyz[d]-xyz[b], by=xyz[d+1]-xyz[b+1], bz=xyz[d+2]-xyz[b+2];
    const x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx;
    sums[a]+=x; sums[a+1]+=y; sums[a+2]+=z;
    sums[b]+=x; sums[b+1]+=y; sums[b+2]+=z;
    sums[c]+=x; sums[c+1]+=y; sums[c+2]+=z;
    sums[d]+=x; sums[d+1]+=y; sums[d+2]+=z;
  }
  for(let i=0;i<sums.length;i+=3){
    const x=sums[i], y=sums[i+1], z=sums[i+2], s=1/(sqrt(x*x+y*y+z*z) || 1);
    sums[i]*=s; sums[i+1]*=s; sums[i+2]*=s;
  }
  return sums;
}

function soil(air) {
  const vary = 'varying vec3 vSod; varying vec3 vUp; varying vec3 vSite; varying vec2 vCut;';
  const material = shadowed(air, {
    key: 'hollow-turf',
    vertexPars: vary + 'attribute vec2 aCut;',
    vertex: /* glsl */ `
      #include <begin_vertex>
      vSite = transformed;
      vCut = aCut;
      vSod = (modelMatrix * vec4(transformed, 1.)).xyz;
      vUp = mat3(modelMatrix) * normal;`,
    fragmentPars: vary + 'uniform sampler2D tValeBrush; uniform sampler2D tValePasture;',
    fragment: /* glsl */ `
      vec3 hN = normalize(vUp);
      vec2 hXZ = vSod.xz;
      float hHeight = vSod.y - texture2D(tHeight, mapUv(hXZ)).r;
      float hRise = smoothstep(-0.07, 0.78, hHeight);
      vec2 hUV = hXZ + hRise * vSite.y * vec2(.19, -.11);
      vec4 hInk = texture2D(tValeBrush, hUV / 7.7);
      vec2 hWash = texture2D(tValeBrush, mat2(.028, -.011, .011, .028) * hXZ).rg;
      vec2 hWeft = texture2D(tValePasture, mat2(.013, -.019, .016, .015) * hUV).rg;
      vec3 hRoot, hTip;
      meadow(hXZ, hRoot, hTip);
      float hDistance = distance(cameraPosition,vSod);
      float hFar = smoothstep(5.,44.,hDistance);
      vec3 hGrass = mix(hRoot * 1.2, hTip * .935, max(.67 * hRise, hFar));
      hGrass *= 1. + .55 * (hWash.r - .5) + .48 * (hInk.r - .5) + .47 * (hWeft.g - .5);
      // A second projection runs around the cut faces, not down them.
      // Paint soft moss over the lip and leave dark pockets of torn soil.
      vec2 hWall = vec2(abs(vSite.x) + .76*vSite.z + .14*vSite.y, vSite.y);
      vec2 hFleck = texture2D(tValeBrush, hWall / 5.2).rg - .5;
      vec2 hClod = texture2D(tValePasture, hWall * vec2(.164, .218)).rg - .5;
      float hDapple = dot(hClod, vec2(.5,.34)) + dot(hFleck, vec2(.24,.17));
      float hEdge = smoothstep(3.49,4.29,vSite.y + hDapple) * smoothstep(4.7,5.9,abs(vSite.z));
      float hMoss = smoothstep(-.25,.36,hN.y + .32*hEdge + .86*hDapple);
      vec3 hSoil = vec3(.202,.098,.041) * (.94 + hDapple + .7*hFleck.g);
      float hSlope = smoothstep(.03,.63,hN.y);
      hGrass *= mix(vec3(.69,.71,.48)*(1. + hDapple), vec3(1.), hSlope);
      vec3 hCol = mix(hSoil, hGrass, hMoss);
      // The actual meadow blades hide the bright turf below them. Match
      // their shadowed roots and painterly seed heads at the irregular toe.
      vec2 hField = texture2D(tValePasture,hUV * vec2(.172,.228)).rg;
      vec2 hSeed = texture2D(tValeBrush,mat2(.337,.111,-.157,.261)*hUV).rg;
      float hFlecked = dot(hSeed - .5,vec2(.78,.54));
      float hVerge = .53 * (hWeft.g - .5) + .76 * (hWash.r - .5) + .84 * (hInk.r - .5);
      float hFoot = 1. - smoothstep(.12,2.21,hHeight + hVerge + .52*hFlecked);
      hFoot *= smoothstep(.12,.66,hN.y) * (1. - smoothstep(43.,67.,hDistance));
      vec3 hRoots = hRoot * vec3(1.22,.96,.95) * (.61 + hInk.g*.32 + hField.g*.42 + hVerge*.34);
      hRoots *= 1. + 1.16*hFlecked;
      hRoots = mix(hRoots,hTip*.91,smoothstep(.62,.96,hField.g + .51*(hInk.g-.5) + .52*hFlecked));
      // Keep broken, tilted marks in the sunlit gaps between taller tufts.
      float hStrokes = dot(hField-.5,vec2(.23,.34)) + hFlecked*.55;
      hCol *= 1. + hStrokes*hMoss;
      hCol = mix(hCol,hRoots,hFoot);
      // The diagonal joins run along |x| + z. Project across that cut
      // and down its face, keeping the turf pattern off vertical banks.
      if (vCut.x > 0. && hN.y < .74) {
        float cut = vCut.x * (1. - smoothstep(.16,.74,hN.y));
        vec2 face = vec2(abs(vSite.x) - .81*vSite.z, vSite.y);
        vec2 wash = texture2D(tValePasture,face * vec2(.098,.161)).rg - .5;
        vec4 ink = texture2D(tValeBrush,mat2(.214,.071,-.046,.316)*face + .019*wash);
        float grain = dot(ink.rg-.5,vec2(.48,.39)) + dot(wash,vec2(.32,.31));
        float depth = 5.1*vCut.y + .34*grain + .38*wash.g;
        // Topsoil, cinnamon loam, ochre clay and the slate below, as
        // on a freshly opened meadow bank. Broken flakes catch the sun.
        vec3 earth = mix(vec3(.088,.053,.031),vec3(.217,.118,.054),smoothstep(.09,.52,depth));
        earth = mix(earth,vec3(.353,.202,.096),smoothstep(.75,1.44,depth));
        earth = mix(earth,vec3(.168,.121,.089),smoothstep(1.76,2.53,depth));
        float seam = min(abs(depth-1.),abs(depth-2.));
        earth *= (.86 + .14*smoothstep(.0,.14,seam)) * (1. + .83*grain + .42*wash.x);
        vec3 flint = mix(vec3(.206,.150,.116),vec3(.184,.162,.157),smoothstep(.45,1.95,depth));
        earth = mix(earth,flint*(.22+1.32*ink.a),smoothstep(.66,.95,ink.b)*.84);
        float moss = 1. - smoothstep(.09,.43,depth + .33*wash.r - .19*hN.y);
        vec3 green = mix(hRoot*.78,hTip*.46,.44+.55*wash.g) * (1. + grain);
        float root = texture2D(tValeBrush,face*vec2(.37,.042)+vec2(.021*wash.r,0.)).r;
        float strand = smoothstep(.68,.84,root) * (1.-smoothstep(.34,1.04,depth+.51*wash.g));
        earth = mix(earth,vec3(.329,.197,.091),strand*.78);
        hCol = mix(hCol,mix(earth,green,moss),cut);
        hMoss = mix(hMoss,moss,cut);
      }
      vec4 hState = stateAt(hXZ);
      hCol = mix(hCol, uAsh * (.6 + hInk.r), max(hState.r, min(1., hState.b * 1.7)) * .92);
      hCol = mix(hCol, uFrost * (.78 + .21 * hInk.g), hState.g * .85);
      float hDay = smoothstep(-.1,.55,dot(hN, uSun)) * outgoingLight.g;
      vec3 hLight = lit(hCol,hDay * mix(.96,.67,hMoss),.56+.44*hN.y) + hCol * lamps(vSod);
      hLight += sealLight(hXZ) * (1. - hRise);
      gl_FragColor = vec4(air(hLight, vSod), 1.);`,
  });
  // Intact and distant meshes keep their original buffers. Share the
  // program so a first breach doesn't trigger a shader compilation.
  material.defaultAttributeValues = { aCut: [0, 0] };
  return material;
}

export function createHollowHill(q, { wings, banks, turf, mound }) {
  const { ctx, l, point, floor } = q;
  const sun = performanceDetail && ctx.scene?.children?.find(o => o.isDirectionalLight && o.castShadow)?.shadow;
  const ids = [...wings, ...banks, turf, mound];
  const parts = ids.map(id => ctx.destruction.parts.get(id));
  const c = cos(l.yaw), s = sin(l.yaw);
  const sample = {};
  const gradeMap = new Float32Array(51 * 38);
  for (let z = -24, i = 0; z <= 13; z++)
    for (let x = -26; x <= 24; x++) gradeMap[i++] = floor(x,z);
  function grade(x, z) {
    const i = Math.floor(x), j = Math.floor(z);
    const a = x-i, b = z-j, k = i + 26 + (j+24) * 51;
    return (1-b) * ((1-a) * gradeMap[k] + a * gradeMap[k+1])
      + b * ((1-a) * gradeMap[k+51] + a * gradeMap[k+52]);
  }
  let alive = -1, revision = 0, mesh, surface;
  let low = ctx.quality === 'low';
  function visible(x, z) {
    return column(x, z, alive, grade, sample) && sample.top > floor(x,z);
  }
  function height(x, z) {
    return visible(x,z) ? sample.top : null;
  }
  function worldHeight(x, z) {
    const dx = x - l.x, dz = z - l.z;
    const h = height(c * dx - s * dz, s * dx + c * dz);
    return h == null ? null : h + l.y;
  }
  function parent(x, z) {
    return visible(x,z) ? ids[sample.owner] : null;
  }
  function update(dt, camera) {
    let mask = 0;
    for (let i = 0; i < parts.length; i++) if (parts[i] && !parts[i].broken) mask |= 1 << i;
    // Every contour continues down to the base. tHeight and the real meadow
    // mesh expose or bury it during digging, without any global rebuild.
    const regrade = low !== (ctx.quality === 'low');
    if (mask === alive && !regrade) {
      if (mask === 63 && mesh && camera?.position) selectHollowView(mesh, surface, l, camera, low && sun);
      return;
    }
    // The garden always reads the full planted surface. A breach can
    // interrupt preparation, but never patches a simplified contour.
    if (surface) {
      surface.pending = null;
      // A breach must immediately cast its real, newly sculpted silhouette.
      if (surface.caster) {
        surface.caster.removeFromParent();
        surface.caster = null;
        mesh.castShadow = true;
      }
      if (mesh.geometry === surface.far) mesh.geometry = surface.intact;
    }
    revision++;
    alive = mask;
    low = ctx.quality === 'low';
    if (ctx.headless) return;
    // Auto quality can settle after the first frame. Only keep the final
    // lattice and its intact mesh. Reuse the shader across transitions.
    if (regrade && surface) {
      if (!alive) return dispose();
      surface.far?.dispose();
      if (mesh.geometry !== surface.intact) surface.intact.dispose();
      surface = undefined;
    }
    if (!alive) {
      if (mesh) {
        mesh.visible = false;
        if (mesh.geometry !== surface.intact) mesh.geometry.dispose();
        mesh.geometry = surface.intact;
      }
      return;
    }
    surface ??= contour(low ? .42 : .35, grade);
    const geometry = alive === 63 ? surface.intact : surface.sculpt(alive);
    if (!mesh) {
      mesh = new THREE.Mesh(geometry, soil(ctx.air));
      mesh.name = 'Hollow Inn earthwork';
      mesh.userData.primeOnLoad = true;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.set(l.x, l.y, l.z);
      mesh.rotation.y = l.yaw;
      ctx.scene.add(mesh);
    } else {
      if (mesh.geometry !== surface.intact) mesh.geometry.dispose();
      mesh.geometry = geometry;
      mesh.visible = true;
    }
    if (alive === 63 && camera?.position && surface.far) selectHollowView(mesh, surface, l, camera, low && sun);
  }
  function dispose() {
    if (!mesh) return;
    mesh.removeFromParent();
    surface.far?.dispose();
    surface.intact.dispose();
    if (mesh.geometry !== surface.intact && mesh.geometry !== surface.far) mesh.geometry.dispose();
    mesh.material.dispose();
    mesh = surface = undefined;
  }
  update();
  return {
    l, point, height, worldHeight, parent, update, reset: update, dispose,
    get revision() { return revision; },
    get surface() { return mesh?.visible ? (alive === 63 ? surface.intact : mesh.geometry) : null; },
  };
}
