import { noise, rng } from '../noise.js';
// Keep the painter independent of Three.js and geometry utilities.
export const CLOUD_WIDTH = 3072, CLOUD_HEIGHT = 288;
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Low clouds gather over the rim of the valley. Keep their volume in a
// cylindrical strip so the puffs build upwards instead of flattening out
// against the horizon. Red is coverage, green is premultiplied sunlight.
// The sky mixes the two with the same palette as the overhead cloud layer.
export function cloudPixels() {
  const n = CLOUD_WIDTH, h = CLOUD_HEIGHT, res = n / 360;
  const data = new Uint8ClampedArray(n * h * 2);
  const R = rng(70315);
  function puff(x, y, rx, ry, opacity, bounce, side, base, top) {
    const x0 = Math.floor(x - rx), x1 = Math.ceil(x + rx);
    const y0 = Math.max(0, Math.floor(y - ry)), y1 = Math.min(h - 1, Math.ceil(y + ry));
    for (let j = y0; j <= y1; j++) {
      const v = (j - y) / ry;
      const rise = sstep(base - 0.15 * top, base + top, j);
      const edge = 0.98 * sstep(base - 0.19 * top, base + 0.25 * top, j);
      if (!edge) continue;
      for (let i = x0; i <= x1; i++) {
        const u = (i - x) / rx;
        const d = 1 - u*u - v*v;
        if (d <= 0) continue;
        const k = (j * n + (i + n) % n) * 2;
        const t = sstep(0.016, 0.24, d) * opacity * edge;
        // Rounded tops catch the light. Across the base, slivers of blue
        // remain between the masses in front and the ones behind them.
        const lit = 0.60*v + 0.62*side*u + 0.23*Math.sqrt(d);
        const light = 0.029 + 0.25*rise + bounce + 0.69*sstep(.09,.76,lit)
          + 0.12*sstep(.44,.92,lit) * (1 - d);
        data[k] = data[k] * (1-t) + 255*t;
        data[k+1] = data[k+1] * (1-t) + 255*t*Math.min(1,light);
      }
    }
  }
  function bank(angle, elevation, width, height, opacity = 1) {
    const x = (angle + 180) * res, z = elevation * res;
    const w = width * res, tall = height * res;
    const side = Math.sin((-119 - angle) * Math.PI / 180);
    const count = Math.max(4,Math.round(w / tall * 2.15));
    const peak = R() * .36 + .32;
    for (let j = 0; j < count; j++) {
      const f = (j + .25 + R() * .5) / count;
      const s = 1 - Math.abs(f - peak) / (f < peak ? peak : 1-peak);
      const cx = x + (f-.5)*w;
      const r = w/count * (.78+R()*.48);
      const m = tall * (.19 + .76*Math.pow(s,.72)) * (.67 + R()*.49);
      puff(cx,z+m*.32,r,m*.66,opacity,.08,side,z,tall);
      // Bright crowns and softer, smaller tufts seated into their sides.
      for(let k=0;k<8;k++) {
        const a = R()*3.9 - .45, radius = r * (.20 + .42*R());
        const sy = Math.sin(a), sx = Math.cos(a);
        puff(cx + sx*r*.68, z + m*(.39+.53*sy),
          radius, Math.min(radius*(.72+R()*.37),m*.33),
          opacity*(.68+R()*.3), .018+.09*R(),side,z,tall);
      }
    }
    for(let j=0;j<count*2;j++) {
      const f=R()-.5, r=w/count*(.35+.78*R());
      puff(x+f*w,z+tall*(.04+.21*R()),r,r*(.17+.38*R()),opacity*.66,.018,side,z,tall);
    }
  }
  // Compass bearing, base elevation, span and height in degrees. Leave
  // broad areas of clear sky around the sun and above the open sea.
  bank(-102,7,36,9,.72);
  bank(-63,10,29,8,.88);
  bank(-43,10.5,33,12.5);
  bank(-9,13,31,14.1);
  bank(26,12,20,10.4,.91);
  bank(58,7.1,31,8.3,.76);
  bank(88,5,17,4.5,.84);
  bank(135,6,39,9.5,.9);
  bank(163,7,14,5,.8);
  bank(192,9,33,11);
  bank(-20,12,16,8,.86);
  bank(5,13.5,13,9.8,.89);
  bank(42,9,14,6,.74);
  bank(147,10,19,8,.85);
  // Bend the edges with two scales of brush grain. Disturb the merged
  // silhouette just once, keeping the cloud texture still as it drifts.
  const ink = new Uint8ClampedArray(data.length);
  for(let j=0;j<h;j++) for(let i=0;i<n;i++){
    const k=(j*n+i)*2;
    if(!data[k] && !data[k+8] && !data[k-8] && !data[k+n*8] && !data[k-n*8])continue;
    const a=noise(i/12,j/11), b=noise(i/4+9,j/3+18);
    const x=(i+Math.round(2.26*a+.92*b)+n)%n;
    const y=Math.min(h-1,Math.max(0,j+Math.round(-2.04*a+.86*b)));
    const src=(y*n+x)*2;
    ink[k]=data[src];
    ink[k+1]=data[src+1]*(1+.044*b);
  }
  return new Uint8Array(ink.buffer);
}
