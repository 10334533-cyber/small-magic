// Four kinds of paint at one sampling cost. R is a trowelled surface,
// G is a larger patch of pigment, B is growth rings, A is grit and chips.
// The chip channel is scalar data. No transparency or premultiplication.
import { rng } from '../noise.js';

export const BRUSH_SIZE = 512;
const n = BRUSH_SIZE, mask = n - 1;
const clamp = (x) => Math.max(0,Math.min(1,x));
const pixel = (x,y) => ((y & mask)*n + (x & mask))*4;

// Use broad strokes with a loaded edge and a cut-off toe. The pressure,
// slope and a few dry bristles are shared along the length of each stroke.
function plaster(p,random) {
  function layer(channel,count,radius,rise,variation,opacity) {
    for(let i=0;i<count;i++) {
      const x=random()*n, y=random()*n;
      const w=radius*(.45+random()), h=rise*(.45+random()*.85);
      const skew=(random()-.45)*.94, cut=(random()-.5)*.61, paint=128+variation*(random()-.5);
      const feather=.35+random()*.65;
      for(let py=Math.ceil(y-h);py<=y+h;py++) {
        const dy=(py-y)/h, pressure=(1-dy*dy);
        const left=x-w*(.7+.29*pressure+cut*dy+random()*.039);
        const right=x+w*(.62+.38*pressure+cut*dy+random()*.1);
        const alpha=opacity*clamp(pressure*2.81)*(.87+.16*random());
        const tone=paint+dy*feather*24;
        for(let px=Math.ceil(left);px<=right;px++) {
          const j=pixel(px,py+Math.round((px-x)*skew))+channel;
          const edge=clamp(Math.min(px-left,right-px)*(5.2/w));
          p[j]+=(tone-p[j])*edge*alpha;
        }
      }
    }
  }
  layer(1,114,66,32,235,.82);
  layer(1,385,29,15,169,.52);
  layer(0,788,23,10,164,.78);
  layer(0,2547,11,3.6,207,.69);
  layer(0,7203,4.6,1.9,161,.54);
  layer(3,3200,6.1,3.2,192,.86);
  layer(3,6700,2.3,1.5,253,.94);
  // Nicks in the plaster. A chalky lip sits above the darker undercoat.
  for(let i=0;i<1850;i++) {
    const x=random()*n|0, y=random()*n|0;
    const w=1+(random()*random()*6|0);
    for(let k=0;k<w;k++){
      p[pixel(x+k,y)+3]=37;
      p[pixel(x+k,y+1)+3]=245;
    }
  }
}

// Bend the grain around elliptical knots. Run individual bristles through
// the resulting coordinates once, so floors never need to evaluate these
// curves per pixel and the mip chain suppresses distant shimmer.
function timber(p,random) {
  const wave=new Float32Array(n), grain=new Float32Array(n);
  for(let i=0;i<n;i++){
    wave[i]=Math.sin(i*2*Math.PI/n);
    grain[i]=109+random()*53;
  }
  for(let i=0;i<96;i++){
    const y=random()*n|0;
    grain[y]-=19+62*random();
    grain[(y+1)&mask]+=17+26*random();
  }
  const warp=new Float32Array(n*n);
  for(let i=0;i<14;i++){
    const x0=random()*n|0, y0=random()*n|0;
    const scale=.43+random()*.81;
    for(let y=-41;y<42;y++){
      const b=y/(41*scale);
      for(let x=-58;x<59;x++){
        const a=(x-y*.39)/(58*scale);
        const t=a*a+b*b;
        if(t>=1)continue;
        const k=pixel(x0+x,y0+y);
        const push=1-t;
        warp[k/4]+=(-y*1.6-1.24)*push**3;
        if(t<.127){
          const knot=Math.sqrt(t)*4;
          p[k+2]+=clamp((.127-t)*23)*(knot<.34?-102:77*wave[Math.floor(923*knot)&mask]-29);
        }
      }
    }
  }
  for(let y=0;y<n;y++){
    const ly=47*wave[y];
    for(let x=0;x<n;x++){
      const k=(x+n*y)*4;
      const offset=warp[k/4]+4.3*wave[(x+y)&mask]+2.6*wave[(2*x-y)&mask]+1.1*wave[(4*x+ly)&mask];
      const u=y+offset, v=Math.floor(u);
      const fibre=grain[v&mask]+(grain[(v+1)&mask]-grain[v&mask])*(u-v);
      p[k+2]+=fibre-128+16*wave[(v*9+ly+x)&mask]+.17*(p[k+1]-128)+.19*(p[k]-128);
    }
  }
}

export function brushPixels() {
  const data=new Uint8ClampedArray(n*n*4).fill(128);
  const random=rng(241174);
  plaster(data,random);
  timber(data,random);
  return new Uint8Array(data.buffer);
}
