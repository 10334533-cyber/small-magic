// A roadstead beyond the south headland. All three vessels stay at least
// 67 m outside the travel limit. Even the longest reflection stays on
// the flat sea outside the terrain grid. One draw covers the convoy.
import * as T from 'three';
import { AIR } from '../air.js';

const convoy = [
  // x, z, angle, scale, phase, paint, pennant
  [-12, 367, 0.715, 1, 0.6, 0x30827b, 0xad3823],
  [-90, 388, 0.331, 0.611, 3.9, 0x853322, 0xe7a444],
  [32, 388, -0.603, 0.729, 2.2, 0x2e5369, 0x237375],
];
const oak = 0x69412d,
  tar = 0x3b2e2b,
  honey = 0xc18a46,
  hemp = 0x694a36;
const cream = 0xffe4b3,
  ochre = 0xe5a853,
  brick = 0xb1442c;
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function ships(sea) {
  const positions = [],
    inks = [],
    rigs = [],
    tex = [],
    main = [],
    fine = [];
  const pigment = new T.Color();
  for (let i = 0; i < convoy.length; i++) {
    const [x, z, yaw, size, phase, band, flag] = convoy[i];
    const c = size * Math.cos(yaw),
      s = size * Math.sin(yaw);
    // The fourth rig channel distinguishes reflection (-2), foam (-1),
    // timber (0), plain, marked and triangular canvas (1–3), and flags (4).
    function vertex(point, col, kind = 0, u = 0, v = 0) {
      const dx = point[0] * c + point[2] * s;
      const dz = point[2] * c - point[0] * s;
      positions.push(x + dx, sea + size * point[1], z + dz);
      pigment.set(col);
      inks.push(pigment.r, pigment.g, pigment.b);
      rigs.push(dx, dz, phase, kind);
      tex.push(u, v);
      return positions.length / 3 - 1;
    }
    function panel(a, b, d, e, col, detail = false, kind = 0) {
      const k = vertex(a, col, kind, 0, 0);
      vertex(b, col, kind, 1, 0);
      vertex(d, col, kind, 1, 1);
      vertex(e, col, kind, 0, 1);
      (detail ? fine : main).push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    // Lines are thin ribbons in the plane of the masts. Solid spars get
    // a square cut and a tapered end so they also read from the headland.
    function line(a, b, w, col = hemp, detail = true, spar = false) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1];
      const f = (w * 0.5) / Math.max(0.001, Math.hypot(dx, dy));
      const at = (p, r, t) => [p[0] - r * dy * f, p[1] + r * dx * f, p[2] + t * w * 0.5];
      if (!spar) {
        panel(at(a, 1, 0), at(b, 1, 0), at(b, -1, 0), at(a, -1, 0), col, detail);
        return;
      }
      for (const sign of [-1, 1]) {
        panel(at(a, 1, sign), at(b, 0.78, sign), at(b, -0.78, sign), at(a, -1, sign), col, detail);
        panel(at(a, sign, -1), at(b, 0.78 * sign, -1), at(b, 0.78 * sign, 1), at(a, sign, 1), col, detail);
      }
    }
    const spar = (a, b, w, col = oak) => line(a, b, w, col, false, true);

    // The lower strakes carry on below the water. The chine widens out
    // under the deck and draws back to a slim, swept stem at the bow.
    const frames = [
      [-11.4, 1.69, 4.29],
      [-9.1, 2.81, 4.11],
      [-6.31, 3.24, 3.91],
      [-5.49, 3.3, 2.74],
      [3.99, 3.3, 2.58],
      [7.36, 2.85, 2.86],
      [10.18, 2.18, 3.47],
      [12.91, 0.065, 4.173],
    ];
    const plank = ([a, r, y], side, h, out = 0) => [a, y + h, side * (r + out)];
    for (let j = 1; j < frames.length; j++) {
      const a = frames[j - 1],
        b = frames[j];
      panel(plank(a, -1, 0), plank(a, 1, 0), plank(b, 1, 0), plank(b, -1, 0), 0xad7847);
      for (const side of [-1, 1]) {
        const lift = ([u, r]) => [u * 0.957, 0.782, side * r * 0.93];
        const low = ([u, r]) => [u * 0.846, -1.34, side * r * 0.624];
        const pa = lift(a),
          pb = lift(b);
        panel(low(a), low(b), pb, pa, tar);
        panel(pa, pb, plank(b, side, 0), plank(a, side, 0), j % 3 === 0 ? 0x75442b : 0x815136);
        panel(plank(a, side, 0), plank(b, side, 0), plank(b, side, 0.57), plank(a, side, 0.57), band);
        const strake = (top, h, col, detail = false) => {
          panel(
            plank(a, side, top, 0.042),
            plank(b, side, top, 0.042),
            plank(b, side, top + h, 0.042),
            plank(a, side, top + h, 0.042),
            col,
            detail,
          );
        };
        strake(-0.19, 0.19, tar);
        strake(0.506, 0.137, honey);
        strake(0.033, 0.089, ochre, true);
        panel(
          lerp(pa, plank(a, side, 0), 0.22),
          lerp(pb, plank(b, side, 0), 0.22),
          lerp(pb, plank(b, side, 0, 0.144), 0.305),
          lerp(pa, plank(a, side, 0, 0.144), 0.305),
          0xa16532,
          true,
        );
      }
    }
    // Follow the same chine across the transom so the hull stays closed
    // even when seen obliquely from the east or from flight.
    for (const frame of [frames[0], frames[frames.length - 1]]) {
      const [a, r] = frame;
      const base = (side) => [a * 0.846, -1.34, side * r * 0.624];
      const chine = (side) => [a * 0.957, 0.782, side * r * 0.93];
      panel(base(-1), base(1), chine(1), chine(-1), tar);
      panel(chine(-1), chine(1), plank(frame, 1, 0), plank(frame, -1, 0), oak);
      panel(plank(frame, -1, 0), plank(frame, 1, 0), plank(frame, 1, 0.57), plank(frame, -1, 0.57), band);
    }
    // Rigging anchors share the curved gunwale, including the raised
    // stern. No strands end over empty water near the narrow bow.
    function railAt(a, side) {
      const hi = frames.findIndex((p) => p[0] >= a);
      const rear = frames[hi - 1],
        fore = frames[hi];
      return plank(lerp(rear, fore, (a - rear[0]) / (fore[0] - rear[0])), side, 0.499);
    }
    for (const side of [-1, 1]) {
      // Dark openings in the aft gallery, with a run of tarred ports
      // under the gold gunwale. Keep them flush to the hull's rake.
      for (let j = 0; j < 4; j++) {
        const a = lerp(frames[1], frames[2], 0.055 + 0.245 * j);
        const b = lerp(frames[1], frames[2], 0.235 + 0.245 * j);
        panel(
          plank(a, side, -0.997, -0.018),
          plank(b, side, -0.997, -0.018),
          plank(b, side, -0.34, 0.028),
          plank(a, side, -0.34, 0.028),
          j === 2 ? 0xc78a44 : 0x332930,
          true,
        );
      }
      for (let j = 0; j < 6; j++) {
        const a = -4.77 + 1.477 * j;
        panel(
          [a, 1.45, side * 3.21],
          [a + 0.565, 1.45, side * 3.21],
          [a + 0.565, 1.9, side * 3.272],
          [a, 1.9, side * 3.272],
          0x30242a,
          true,
        );
      }
      for (const at of [frames[0], frames[1], frames[2], frames[3], frames[4], frames[6]]) {
        line(plank(at, side, -0.163, 0.068), plank(at, side, 0.778, 0.068), 0.163, tar);
      }
    }
    spar([10.6, 3.91, 0], [16.79, 6.046, 0], 0.241);
    spar([11.94, 1.1, 0], [13.05, 4.99, 0], 0.281, tar);
    line([16.56, 6, 0], [12.2, 1.68, 0], 0.091, hemp);
    line([-10.9, 4.64, 0], [-12.4, -0.463, 0], 0.253, tar, false);
    // A broken wash of hull colour on the sea. The vertex stage
    // lengthens this strip towards the eye at grazing angles.
    panel([-11.6, 0.018, 0], [12.31, 0.018, 0], [12.31, 0.018, -0.12], [-11.6, 0.018, -0.12], i === 1 ? brick : cream, false, -2);
    // A thin strip on the actual sea plane follows the loaded waterline.
    // Its horizontal positions interpolate the same frames as the keel.
    for (const side of [-1, 1]) {
      let prior;
      for (const [a, r] of frames) {
        const u = (a + 11.4) / 24.31,
          width = r * 0.818;
        const k = vertex([a * 0.916, 0.03, side * (width - 0.38)], 0xffffff, -1, u, 0);
        vertex([a * 0.916, 0.03, side * (width + 2.93)], 0xffffff, -1, u, 1);
        if (prior != null) main.push(prior, k, k + 1, prior, k + 1, prior + 1);
        prior = k;
      }
    }
    // Cut cloth into panels. The corners remain on the lines while the
    // unrestrained centre bows out under the wind. The outer triangular
    // sails use one shared head and an open lower sweep.
    function sail(bl, br, tl, tr, col, kind, panels) {
      const rows = 4,
        triangle = tl === tr;
      for (let row = 0; row <= rows; row++) {
        const v = row / rows;
        for (let j = 0; j <= panels; j++) {
          const u = j / panels;
          const p = lerp(lerp(bl, br, u), lerp(tl, tr, u), v);
          const shape = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
          p[2] -= shape * (1.48 + 0.164 * (j % 2));
          p[1] -= 0.327 * Math.sin(Math.PI * u) * (1 - v);
          const k = vertex(p, col, kind, u, v);
          if (row && j) {
            const h = k - panels - 1;
            main.push(h - 1, h, k);
            if (!triangle || row !== rows) main.push(h - 1, k, k - 1);
          }
        }
      }
    }
    function mast(a, h, span, tint) {
      const tip = [a, h, 0];
      spar([a, 2.48, 0], tip, 0.315, tar);
      if (span) {
        // A swallow-tail flies from the top. Pair the shorter pennant
        // with contrasting signal colours on the smaller merchants.
        let last;
        for (let step = 0; step <= 4; step++) {
          const u = step / 4;
          const tail = step === 4 ? 0.199 : 0;
          const point = (v) => [
            a + span * (v === 0.5 ? u - tail : u),
            h - 0.06 - 0.37 * u - span * (1 - v) * (0.31 - 0.055 * u),
            0.44 * u,
          ];
          const k = vertex(point(0), tint, 4, u, 0);
          vertex(point(0.5), tint, 4, u, 0.5);
          vertex(point(1), tint, 4, u, 1);
          if (step) main.push(last, k, k + 1, last, k + 1, last + 1, last + 1, k + 1, k + 2, last + 1, k + 2, last + 2);
          last = k;
        }
        line([a - 0.158, h + 0.06, 0], [a + 0.141, h + 0.06, 0], 0.194, ochre);
      }
      const shroud = [a, h - 0.98, 0];
      for (const side of [-1, 1]) {
        if (i === 0 && a < 0 && side < 0) {
          // Lead the shrouds aft of the great sail so they never thread
          // through the painted face as it fills with wind.
          const start = railAt(a - 8.91, side),
            end = railAt(a - 6.84, side);
          line(shroud, start, 0.092, tar);
          line(shroud, end, 0.092, tar);
          for (let k = 1; k <= 6; k++) {
            const t = k * 0.053;
            line(lerp(start, shroud, t), lerp(end, shroud, t), 0.061, hemp);
          }
        } else {
          line(shroud, railAt(a - 2.06, side), 0.094, tar);
          line(shroud, railAt(a + 0.12, side), 0.081, tar);
        }
      }
    }
    function square(a, foot, head, span, tint, kind, rake, lowerYard) {
      const edge = (s, h, k) => [a + s * span * k, h, -0.314 + s * span * rake * k];
      const bl = edge(-1, foot, 1),
        br = edge(1, foot, 1),
        tl = edge(-1, head, 0.932),
        tr = edge(1, head, 0.932);
      sail(bl, br, tl, tr, tint, kind, 10);
      spar(edge(-1, head, 1.032), edge(1, head, 1.032), 0.195);
      for (const side of [-1, 1]) {
        line([a, head + 1.12, 0], edge(side, head, 0.98), 0.082, hemp);
        line(
          edge(side, foot, 1),
          lowerYard ? lowerYard(side) : railAt(a + side * 2.35, Math.sign(rake) * side),
          0.092,
          hemp,
          false,
        );
      }
    }
    if (i === 0) {
      // Canvas-covered consignments sit in the waist beneath the mast.
      // The close colour accents break up the broad deck from above.
      for (const [a, r, h, tint] of [
        [1.986, 1.44, 3.72, 0x997247],
        [0.37, 1.44, 3.534, 0x335e67],
        [0.37, -1.27, 3.816, 0x99542e],
      ]) {
        const p = (u, v, height) => [a + u * 0.731, height, r + v * 0.616];
        panel(p(-1, -1, h), p(1, -1, h), p(1, 1, h), p(-1, 1, h), tint, true);
        for (const sign of [-1, 1]) {
          panel(p(-1, sign, 2.471), p(1, sign, 2.471), p(1, sign, h), p(-1, sign, h), oak, true);
          panel(p(sign, -1, 2.471), p(sign, 1, 2.471), p(sign, 1, h), p(sign, -1, h), oak, true);
        }
      }
      mast(-1.48, 20.9, 3.92, flag);
      square(-1.48, 5.82, 16.21, 5.13, cream, 2, 0.572);
      square(-1.48, 16.52, 19.29, 3.406, 0xefc786, 1, 0.61, (s) => [-1.48 + s * 3.58, 16.21, -0.314 + s * 3.58 * 0.572]);
      mast(5.81, 14.24, 2.18, band);
      const fore = [5.81, 13.443, 0];
      sail([5.81, 5.765, 0], [15.75, 5.84, 0], fore, fore, 0xefcb8f, 3, 7);
      line(fore, [16.58, 5.971, 0], 0.116, hemp, false);
      line([15.75, 5.84, 0], [16.45, 5.943, 0], 0.089, hemp, false);
      line(fore, [-1.48, 19.86, 0], 0.093, hemp);
      line([-1.48, 19.75, 0], [-10.91, 4.69, 0], 0.101, tar, false);
    } else if (i === 1) {
      mast(-3.86, 19.1, 4.11, flag);
      spar([-10.37, 10.79, 0], [-1.91, 18.28, 0], 0.204);
      sail([-9.73, 5.492, -0.06], [9.28, 4.881, -0.06], [-10.28, 10.807, 0], [-1.94, 18.18, 0], brick, 1, 9);
      line([-3.86, 18.55, 0], [16.31, 5.896, 0], 0.112, tar, false);
      line([9.28, 4.881, -0.06], [10.173, 3.74, 0], 0.104, hemp, false);
      line([-9.73, 5.492, -0.06], [-10.98, 4.699, 0], 0.114, hemp);
    } else {
      mast(-5.36, 13.95, 2.6, flag);
      mast(2.13, 17.96, 3.21, brick);
      square(-5.36, 5.26, 11.99, 3.47, 0xd89243, 1, -0.245);
      square(2.13, 5.09, 15.98, 3.381, 0xf8d8a6, 1, -0.469);
      line([-5.36, 13.519, 0], [2.13, 17.18, 0], 0.112, tar);
      line([2.13, 17.296, 0], [16.561, 5.936, 0], 0.114, hemp, false);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aInk', new T.Float32BufferAttribute(inks, 3));
  geo.setAttribute('aRig', new T.Float32BufferAttribute(rigs, 4));
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
  geo.setIndex(main.concat(fine));
  geo.computeBoundingSphere();
  // Include the full reach of the elongated wash, even when the last
  // hull is just out of the frustum at a shallow angle.
  geo.boundingSphere.radius += 30;
  return { geo, plain: main.length };
}

const vary = /* glsl */ `
  varying vec3 vPoint;
  varying vec4 vPaint;
  varying vec2 vCut;
`;
const vertex =
  vary +
  /* glsl */ `
  uniform float uNow, uTide;
  attribute vec3 aInk;
  attribute vec4 aRig;
  void main() {
    vec3 p = position;
    float phase = uNow*.849 + aRig.z;
    float kind = aRig.w;
    if (kind < -1.5) {
      vec2 ray = cameraPosition.xz - (p.xz - aRig.xy);
      float dist = max(.01,length(ray));
      float above = max(.5,cameraPosition.y-uTide);
      float stretch = min(29., 3.86*dist/above);
      p.xz += ray/dist * (uv.y*stretch);
    } else if (kind >= 0.) {
      // Small pitch and roll about the waterline. A ship's spars and
      // all their attached lines use the same instantaneous rotation.
      vec2 tilt = vec2(.0067*sin(phase),.0165*cos(.87*phase));
      p.xz -= (p.y-uTide)*tilt;
      p.y += dot(tilt,aRig.xy) + .072*sin(phase*.768);
      if (kind > 3.5) {
        float wave = uv.x*sin(phase*3.81-uv.x*4.6);
        p.z += .379*wave;
        p.y += .127*wave;
      } else if (kind > .5) {
        p.z -= .137*sin(3.142*uv.y)*sin(3.142*uv.x)*sin(phase*1.534-uv.y*3.);
      }
    }
    vPoint=p; vCut=uv;
    vPaint=vec4(aInk,kind);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;

const fragment =
  AIR +
  vary +
  /* glsl */ `
  uniform float uCoastFade, uTide;
  // Saltwind's anchor against the main canvas.
  float device(vec2 p) {
    float ring = abs(length(p)-.325)-.012;
    float crown = max(abs(length(p-vec2(0.,.013))-.218)-.032,p.y+.028);
    float eye = abs(length(p-vec2(0.,.187))-.071)-.023;
    float stock=max(abs(p.x)-.142,abs(p.y-.088)-.024);
    float shank=max(abs(p.x)-.028,abs(p.y+.042)-.19);
    return min(ring,min(crown,min(eye,min(stock,shank))));
  }
  void main() {
    vec3 n = normalize(cross(dFdx(vPoint),dFdy(vPoint)));
    vec2 pixel = fwidth(vCut);
    float detail = clamp(pixel.x+pixel.y,.001,.15);
    float kind = vPaint.w;
    vec3 ink = vPaint.rgb;
    // The Veil reads world depth after the colour pass. Fade distant
    // silhouettes by coverage so vanishing sails cannot cut clear
    // windows through the storm behind them.
    if(uCoastFade<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>uCoastFade) discard;
    float alpha = 1.;
    if (kind < -1.5) {
      float t=vCut.y;
      // Filter ripples at low angles where the whole reflection is
      // sometimes only a few pixels high.
      float crests=sin(t*35.+uNow*1.23+vCut.x*4.34)*(1.-smoothstep(.084,.192,pixel.y));
      float ripple=sin(79.*t-uNow*1.74+vCut.x*6.94+crests*1.23)*(1.-smoothstep(.028,.086,pixel.y));
      float u=vCut.x+.027*crests+.017*ripple;
      float side=smoothstep(.01,.144,min(u,1.-u));
      float glint=smoothstep(.53,.93,ripple+.42*crests);
      float cloth=1.-smoothstep(.088,.211,abs(u-.387));
      float light=smoothstep(.31,.63,t)*glint*cloth;
      ink=mix(vec3(.018,.037,.064),ink,light);
      alpha=side*(.6+.26*crests+.14*ripple)*(1.-smoothstep(.14,1.,t));
      if(alpha<.008) discard;
    } else if (kind < -.5) {
      // A soft cast of tarred timber and broken, moving lips of foam.
      // The sea is flat outside the editable map. Only a thin strip
      // on each side of the hull goes through this branch.
      float u=vCut.x, t=vCut.y;
      float wave=sin(51.*u+.93*uNow)+.43*sin(115.*u-1.29*uNow);
      float fringe=abs(t-.26-.073*wave);
      float lace=(1.-smoothstep(.022,.079+detail*.49,fringe))
        * (.52+.35*sin(67.*u+.864*uNow));
      float shade=1.-smoothstep(.064,.954,t);
      alpha*=smoothstep(.0,.125,min(u,1.-u))*max(.72*shade,lace);
      if(alpha<.004)discard;
      ink=mix(vec3(.016,.064,.078),vec3(.79,.93,.94),lace);
    } else {
      float facing=dot(n,uSun);
      float warm=.226+.879*max(0.,facing);
      if(kind>.5){
        warm=.37+.38*max(facing,0.)+.42*abs(facing);
        float edge = min(vCut.y,1.-vCut.y);
        if(kind>3.5) {
          ink=mix(ink,vec3(.82,.49,.112),1.-smoothstep(.028,.109+detail,edge));
        } else {
          float seam=abs(fract(vCut.x*8.+.5)-.5);
          ink *= 1.-.18*(1.-smoothstep(.014,.101+detail,seam));
          float trim=1.-smoothstep(.02,.037+detail,edge);
          if(kind>1.5 && kind<2.5){
            float mark=device(vCut-.5);
            trim=max(trim,1.-smoothstep(-detail*.46,detail*.46,mark));
          }
          ink=mix(ink,vec3(.466,.055,.023),trim*.836);
        }
      }
      ink=lit(ink,warm,.715+.235*n.y);
      // A broken foam edge rises a hand above the sea at the bow.
      // The water's own glints still show through the gaps.
      if(vPoint.y < uTide+.32) {
        float phase=dot(vPoint.xz,vec2(1.617,.728));
        float puff=.5+.31*sin(phase+uNow)+.189*sin(phase*2.6-uNow*.743);
        float froth=1.-smoothstep(.016,.072+.173*puff,abs(vPoint.y-uTide));
        ink=mix(ink,vec3(.571,.812,.884),froth*puff*.82);
      }
    }
    gl_FragColor=vec4(air(ink,vPoint),alpha);
  }`;

export function createCoastmarks(ctx) {
  if (ctx.headless) return {};
  const { scene, world, air } = ctx;
  const { geo, plain } = ships(world.water);
  const fade = { value: 1 };
  const material = new T.ShaderMaterial({
    name: 'Saltwind canvas and timber',
    uniforms: { ...air.uniforms, uCoastFade: fade, uTide: { value: world.water } },
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: true,
  });
  const mesh = new T.Mesh(geo, material);
  mesh.name = 'Saltwind roadstead';
  // The sea writes depth at -5. Drawing immediately after it clips the
  // keels and leaves the correct depth for weather along every sail.
  mesh.renderOrder = -4;
  mesh.raycast = () => {};
  scene.add(mesh);
  function update(dt, camera = ctx.camera) {
    const d = camera.position.distanceTo(geo.boundingSphere.center);
    const low = ctx.quality === 'low';
    const reach = low ? 355 : 461;
    mesh.visible = d < reach;
    if (!mesh.visible) return;
    fade.value = 1 - T.MathUtils.smoothstep(d, reach - 111, reach);
    geo.setDrawRange(0, low ? plain : geo.index.count);
  }
  update();
  return {
    update,
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      material.dispose();
    },
  };
}
