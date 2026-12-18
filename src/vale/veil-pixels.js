// One seamless panorama for Bellwater's storm front. R covers the sky,
// G stores the light on the lobes, B the branching filaments, and A
// loose, wind-blown sparks. Generated once at load, no per-frame uploads.
import { rng } from '../noise.js';

export const STORM_W = 2048, STORM_H = 144;
const clamp = t => t <= 0 ? 0 : t >= 1 ? 1 : t;
const fade = t => t*t*(3-2*t);

// Build the heads out of overlapping, wind-sheared lobes. Store their
// relief rather than a colour, so the small wind texture and the big
// shapes receive one continuous lighting pass. X wraps around the valley.
function stormRelief(w,h) {
  const d = new Float32Array(w*h).fill(-.9);
  const dice = rng(83146);
  const mask = w-1;
  function lobe(x,y,rx,ry,tilt) {
    const top=Math.min(h-1,Math.ceil(y+ry*1.3));
    const scale=Math.min(rx,ry)*.031;
    for (let v=Math.max(0,Math.floor(y-ry*1.3)); v<=top; v++) {
      const dy=(v-y)/ry;
      const cx=x+(v-y)*tilt;
      const stop=cx+1.33*rx;
      const high=1.-dy*dy;
      for (let u=Math.floor(cx-rx*1.33); u<=stop; u++) {
        const dx=(u-cx)/rx;
        const k=v*w+(u&mask);
        const f=high-dx*dx;
        const depth=scale*f/(.53+Math.sqrt(Math.max(.03,f)));
        const shoulder=Math.max(.072-Math.abs(d[k]-depth),0.);
        d[k]=Math.max(d[k],depth)+shoulder*shoulder*3.4722;
      }
    }
  }
  // Unequal groups leave low stretches between anvil tops.
  for (let s=0;s<23;s++) {
    const x=w*(s+.21+.61*dice())/23;
    const rise=dice()**1.24, height=h*(.38+.369*rise);
    const radius=27+30*dice();
    const lean=.08+.354*dice();
    const count=3+Math.floor(4*dice());
    for(let j=0;j<count;j++){
      const f=(j+.5)/count-.5;
      const wisp=radius*(.512+.274*dice());
      const peak=height+5.1*dice()-2.-height*(.71+.314*dice())*f*f;
      const y=peak-h*(.117+dice()*.064);
      const u=x+f*2.47*radius;
      lobe(u, y-3, wisp*1.216, peak-y+3, lean);
      for(let i=0;i<4;i++){
        const a=(i+dice())*.7854, dx=Math.cos(a), dy=Math.sin(a);
        const r=5.3+wisp*(.176+.238*dice());
        const v=y+dy*(peak-y)*.84-.319*r;
        lobe(u+dx*wisp*.837+(v-y)*lean, v, r, r*(.73+dice()*.467), lean);
      }
    }
  }
  return d;
}

export function stormPixels() {
  const w = STORM_W, h = STORM_H, mask = w-1;
  const data = new Uint8ClampedArray(w*h*4);
  const dice = rng(61219);

  // A low rolling shelf behind the falling rain. Draw the lit curls
  // into a height field, then estimate light and shelter along the upper
  // edge at four scales. The noise grid wraps at both longitude seams.
  function octave(n) {
    const r = new Float32Array(n*n);
    for (let i=0;i<r.length;i++) r[i]=dice()*2-1;
    return (x,y)=>{
      const u = x*n, v = y*n;
      const a = Math.floor(u), b = Math.floor(v);
      const s = fade(u-a), t = fade(v-b);
      const i=a&(n-1), j=(a+1)&(n-1), k=(b&(n-1))*n, l=((b+1)&(n-1))*n;
      return (r[i+k]*(1-s)+r[j+k]*s)*(1-t)+(r[i+l]*(1-s)+r[j+l]*s)*t;
    };
  }
  const broad = octave(8), high = octave(16), lump=octave(32);
  const curl = octave(64), puff = octave(128), fine=octave(256);
  const fog = new Float32Array(w*h);
  const relief = stormRelief(w,h);
  const edge = new Float32Array(w);
  function form(x,y) {
    // Larger rolls break into wisps, tilted by the wind towards the east.
    const drift = broad(x+.014,y+.331);
    const tide = high(x+.039,y*.92+.621);
    const rx = x + .009*tide + y*.19;
    const ry = y + .013*drift + .004*tide;
    const billow = lump(rx,ry);
    const ridge = 1-Math.abs(curl(rx-.002*drift,ry+.005*billow));
    const rim = puff(rx+.004*billow,ry-.002*ridge);
    const grain = fine(rx-.0015*rim,ry+.001*billow);
    return .26*drift+.26*tide+.221*billow+.176*ridge+.106*rim+.079*grain;
  }
  for(let i=0;i<w;i++) {
    const x=i/w;
    const hill=.52 + .096*broad(x,.621) + .098*high(x,.743) + .035*lump(x,.484);
    for(let j=0;j<h;j++) {
      const y=j/h;
      const life = .92*form(x,y*.123);
      const bottom = .005+.79*life-(y-hill)*1.92-.66*Math.abs(y-.36);
      const dx = Math.round(2.8*life);
      const dy = Math.round(4.4*life);
      const roll = relief[Math.max(0,Math.min(h-1,j+dy))*w+((i+dx)&mask)] + .451*life;
      const shoulder = Math.max(.093-Math.abs(roll-bottom),0.);
      const d = Math.max(roll,bottom)+shoulder*shoulder*2.69;
      fog[j*w+i]=d;
      if(d>0)edge[i]=j;
    }
  }
  // Rain shafts under the shelf. The long fall and the fine streaks
  // slant together. Broad gaps along the coast admit the evening light.
  function showers(x,y) {
    const u = x - y*(.025+.008*high(x,.713)) + .0005*Math.sin(21*y);
    const bank = .491+.402*lump(u,.619)+.335*curl(u,.311)+.263*puff(u,.201);
    const fall = .516+.214*puff(u,.15)+.286*fine(u,.111)+.263*fine(u*2,.34)+.23*fine(u*4,.15);
    return fade(clamp(bank))*(.09+.864*fade(clamp(fall)));
  }
  for(let j=0;j<h;j++) {
    const y=j/h;
    for(let i=0;i<w;i++) {
      const k=j*w+i, d=fog[k];
      if (d<=-.099)continue;
      const lightRay=(dx,dy)=>fog[Math.min(h-1,j+dy)*w+((i+dx)&mask)];
      const near=.52*(d-lightRay(1,2))+.48*(d-lightRay(-2,6));
      const far=.46*(d-lightRay(-2,11))+.54*(d-lightRay(4,22));
      const crest=fade(clamp(1.-(d+.01)*4.65));
      const canopy=fade(clamp(.346+far*.913+near*1.72));
      const lit=fade(clamp(.452+near*2.591));
      const sun = .028+.225*lit+.286*canopy+.344*crest*canopy+.182*fade(clamp(y*1.26));
      const cover = fade(clamp(.442+d*5.26));
      const base = sun*fade(clamp(y*5.46+.302));
      const fall = y>.403 ? 0 : showers(i/w,y)*fade(clamp(1.18-3.54*y+near*.91));
      data[k*4] = 255*cover;
      data[k*4+1] = 255*cover*(base*(1-.717*fall)+fall*.463);
    }
  }
  const tops=[];
  for(let i=0;i<19;i++) {
    const x= Math.round(w*(i+.23+dice()*.66)/19);
    tops.push([x,edge[x]*(.704+.136*dice())]);
  }

  function filament(x,y,x1,y1,strength,type) {
    const n = Math.ceil(Math.hypot(x1-x,y1-y));
    for(let i=0;i<=n;i++) {
      const t = i/Math.max(1,n);
      const cx=x+t*(x1-x), cy=y+t*(y1-y);
      for(let v=-5;v<=5;v++)for(let u=-4;u<=4;u++) {
        const xx=Math.floor(cx)+u, yy=Math.floor(cy)+v;
        if(yy<0||yy>=h)continue;
        const k=4*(yy*w+(xx&mask))+type;
        const d2=(xx-cx)**2 + (yy-cy)**2*(type===2 ? .684 : .375);
        const intensity=.73/(1+d2*2.34)+.27/(1+d2*.211);
        data[k]=Math.max(data[k],255*strength*intensity*clamp(.23*(18.-d2)));
      }
    }
  }
  function strike(x,y,dx,dy,energy,fork) {
    const n=Math.ceil(-dy/2.89);
    for(let j=1;j<=n;j++) {
      const v=y+dy/n, u=x+dx/n+(dice()-.53)*4.46;
      filament(x,y,u,v,energy*(1-.63*(j/n)**2),2);
      if(fork && j>1 && j<n*.8 && dice()<.133)
        strike(u,v,(dice()<.5?-1:1)*(11+dice()*19),-6.6-dice()*11,energy*.57,false);
      x=u;y=v;
    }
  }
  for(let i=0;i<tops.length;i++) {
    const [x,base]=tops[i];
    if(i%5===2)continue;
    strike(x,base,(dice()-.5)*26,-base*(.41+dice()*.36),1.36,true);
  }
  for(let i=0;i<233;i++) {
    const x=dice()*w, y=dice()*h;
    filament(x,y,x+.44,y+dice()*3,.37+dice()*.72,3);
  }
  return new Uint8Array(data.buffer);
}
