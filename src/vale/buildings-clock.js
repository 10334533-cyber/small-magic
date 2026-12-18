// Clockhouse at the head of the market. Every fitting here is a skin or
// child of the original wall, pier, yoke or bell. +V faces the passerby.
import { CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2 } from 'three';
import { PI, TAU, drum, orb, trim, wood, oak, iron, lantern } from './buildings-kit.js';

const dark = 0x3d2930, bronze = 0xa66336, brass = 0xeaae54, butter = 0xfadb95;
const wine = 0xa03739, peacock = 0x194455, pale = 0xdac9a8;
const signs = [-1,1];
const coin = { geometry:drum, pitch:PI/2 };
const round = { geometry:drum };

let dial, bell, wheel, pinion;

function castBell(sides) {
  // Cut section from the centre of the inside to the sound bow and up to
  // the crown. The expanded lip matches the radius of the old brass ring.
  const section = [
    [0,.293],[.25,.261],[.277,.084],[.337,-.185],[.49,-.456],
    [.536,-.49],[.592,-.49],[.592,-.442],[.48,-.348],[.389,-.175],
    [.317,.155],[.306,.261],[.322,.287],[.322,.31],[.305,.318],
    [.268,.38],[.134,.428],[.128,.49],[0,.49],
  ];
  return new LatheGeometry(section.map(p=>new Vector2(...p)),sides);
}

export function bellProfile() {
  if (!bell) {
    bell = castBell(24);
    bell.qualityVariants = { low:castBell(12), medium:castBell(16) };
  }
  return bell;
}

// Use a single rim with open webbing instead of one box per tooth or spoke.
function gear(teeth,spokes) {
  const path = new Shape(), points = [[-.45,-1.11],[-.279,-1.11],[-.122,1],[.122,1],[.279,-1.11]];
  function at(p,t,r,move=false) {
    const x=r*Math.cos(t), y=r*Math.sin(t);
    if(move) p.moveTo(x,y);
    else p.lineTo(x,y);
  }
  for(let i=0;i<teeth;i++) {
    for(const [a,b] of points) at(path,(i+a)*TAU/teeth,(teeth*.5+b)/(teeth+2),!i&&a===-.45);
  }
  path.closePath();
  const r1=.155, r2=teeth>24?.367:.31;
  for (let j=0;j<spokes;j++) {
    const gap = new Path(), step=TAU/spokes;
    const s=j*step;
    at(gap,s+.26,r1,true);
    for (let i=0;i<=6;i++) at(gap,s+.094+(step-.188)*i/6,r2);
    at(gap,s+step-.26,r1);
    gap.closePath();
    path.holes.push(gap);
  }
  return new ExtrudeGeometry(path,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateX(-PI/2);
}

export function clock(q, parent, f, side=false) {
  if (q.ctx.headless) return;
  if (!dial) {
    dial=new CylinderGeometry(.5,.5,1,40);
    dial.qualityVariants={low:new CylinderGeometry(.5,.5,1,24)};
  }
  const {add,beam}=q;
  const point=(u,y,v)=>side?[f*(3+v),6.52+y,-f*u]:[f*u,6.52+y,f*(3+v)];
  const yaw=side?f*PI/2:f>0?0:PI;
  const put=(u,y,v,w,h,d,color,mat,opt={})=>
    add(...point(u,y,v),w,h,d,color,mat,'trim',trim(parent,{yaw,...opt}));
  function plate(z,r,h,color,mat,detail) {
    put(0,0,z,r,h,r,color,mat,{ geometry:dial,pitch:PI/2,detail });
  }
  plate(-.014,3.376,.282,dark,'wood');
  plate(.085,3.29,.168,bronze,'copper',2);
  plate(.171,3.144,.045,brass,'metal');
  plate(.196,3.013,.051,peacock,'dial');
  // A brass lozenge points to each quarter. The two hands are fixed at
  // 2:18, the version of the spellbook from which this world began.
  for(let i=0;i<12;i++) {
    const a=i*PI/6;
    const quarter=i%3===0;
    put(1.277*Math.sin(a),1.277*Math.cos(a),.232,quarter?.133:.084,quarter?.161:.153,.041,
      quarter?bronze:dark,'metal',{roll:quarter?PI/4-a:-a});
    if(quarter) put(1.277*Math.sin(a),1.277*Math.cos(a),.258,.077,.082,.023,peacock,'metal',{roll:PI/4-a, detail:2});
  }
  for(const [a,len,v,width] of [[PI*2.3/6,.806,.278,.094],[PI*18/30,1.133,.342,.069]]) {
    const end=t=>point(t*Math.sin(a),t*Math.cos(a),v);
    beam(end(-.213),end(len),width,butter,'metal','trim',trim(parent));
    put(len*Math.sin(a),len*Math.cos(a),v,.146,.23,.062,brass,'metal',{roll:PI/4-a});
    put(-.206*Math.sin(a),-.206*Math.cos(a),v,.143,.084,.143,bronze,'metal',{...coin,detail:2});
  }
  put(0,0,.313,.32,.266,.32,bronze,'metal',coin);
  put(0,0,.455,.23,.066,.23,brass,'metal',coin);
  put(0,0,.496,.104,.044,.104,wine,'glass',{...coin,detail:2});
  // Spandrels wrap the case and seat it in the actual masonry.
  for(const k of signs) {
    put(0,k*1.834,.007,side?5.37:4.37,.191,.23,oak,'wood');
    put(0,k*1.727,.033,side?5.39:4.33,.058,.234,brass,'metal',{detail:2});
    for (const s of signs) {
      beam(point(k*1.059,s*1.718,.012),point(k*2.10,s*.601,.012),.158,oak,'wood','trim',trim(parent));
      put(k*1.869,s*1.46,.012,.423,.468,.16,dark,'wood',{roll:PI/4});
      put(k*1.869,s*1.46,.108,.212,.218,.065,brass,'metal',{roll:PI/4,detail:2});
      put(k*1.869,s*1.46,.155,.13,.133,.056,peacock,'metal',{roll:PI/4,detail:2});
    }
  }
}

// A timber headstock with diagonal braces takes the weight of the bronze.
export function bellFrame(q, top, yoke, owner) {
  if(q.ctx.headless) return;
  const {add,beam}=q;
  const t=(id,x,y,z,w,h,d,col,mat,opts)=>add(x,y,z,w,h,d,col,mat,'trim',trim(id,opts));
  t(yoke,0,10.788,0,3.816,.296,.39,oak,'wood');
  t(yoke,0,10.586,0,.891,.188,.45,bronze,'metal');
  for(const f of signs) {
    t(top,1.663*f,10.084,0,.285,2.51,.317,wood,'wood');
    t(top,1.663*f,8.91,0,.406,.392,2.861,oak,'wood');
    t(top,1.663*f,10.792,0,.387,.423,.469,iron,'metal');
    t(yoke,1.814*f,10.792,0,.192,.221,.197,brass,'metal',{geometry:orb,detail:2});
    t(yoke,.231*f,10.719,0,.131,.505,.462,iron,'metal');
    for (const s of signs) {
      beam([1.663*f,9.057,1.247*s],[1.663*f,10.532,0],.17,oak,'wood','trim',trim(top));
      t(top,f*2.387,10.92,2.39*s,.94,.21,.93,oak,'wood');
    }
  }
  for(const [y,w,h] of [[9.224,1.846,.059],[9.39,1.471,.044],[10.4,1.019,.057]]) {
    t(owner,0,y,0,w,h,w,brass,'metal',round);
  }
  t(owner,0,9.412,0,.117,1.012,.117,dark,'metal',round);
  t(owner,0,8.963,0,.322,.405,.322,bronze,'metal',{geometry:orb});
}


// A narrow cabinet, shallower than the jambs, exposes two meshing wheels.
// Slots, pulley cords and an annotated survey on the facing wall give the
// four-metre passage some depth without taking away the centre route.
export function clockPassage(q, wall, side) {
  if(q.ctx.headless) return;
  const yaw=-side*PI/2;
  const put=(u,y,v,w,h,d,col,mat='wood',opt={})=>
    q.add(side*(2.117-v),y,side*u,w,h,d,col,mat,'trim',trim(wall,{yaw,...opt}));
  put(0,.181,.045,5.947,.309,.116,0x9c896e,'stone');
  put(0,.352,.07,5.947,.075,.143,pale,'stone');
  put(0,3.637,.05,5.996,.169,.155,oak);
  for (const s of signs) {
    const u=s*2.088;
    put(s*2.637,1.634,.037,.416,3.286,.105,0xb49a75,'stone');
    put(s*2.637,2.846,.066,.491,.175,.162,pale,'stone');
    put(s*2.637,2.718,.056,.462,.068,.149,0xbca889,'stone');
    put(u,2.014,.035,.125,1.217,.104,oak,'wood',{detail:2});
    put(u,2.257,.085,.182,.605,.119,iron,'metal');
    put(u,2.33,.154,.247,.437,.125,0xffc15d,'lantern',{light:true});
    for(const k of signs){
      put(u,2.33+k*.234,.135,.298,.053,.17,bronze,'metal');
    }
    put(u,1.623,.095,.088,.482,.093,brass,'metal',{detail:2});
    put(u,1.358,.101,.154,.153,.15,bronze,'metal',{geometry:orb,detail:2});
  }
  put(0,1.881,.021,3.122,2.533,.057,dark,'panel');
  put(0,1.881,.061,2.957,2.36,.037,side<0?peacock:0x694034,'plaster');
  for(const k of signs) {
    put(k*1.524,1.869,.099,.163,2.566,.133,oak,'moulding');
    put(k*1.416,1.877,.09,.036,2.529,.058,brass,'metal',{detail:2});
    put(0,1.869+k*1.267,.122,3.373,.164,.196,oak,'moulding');
    put(0,1.869+k*1.176,.117,3.079,.06,.128,brass,'metal',{detail:2});
    for (const s of signs) put(k*1.517,1.867+s*1.256,.219,.102,.102,.04,brass,'metal',{roll:PI/4,detail:2});
  }
  if(side<0) {
    // 43 mm module, 32 teeth driving the 16-tooth pinion. The pitch
    // circles touch 1.032 m apart and run at opposite angular speeds.
    wheel ??= gear(32,7);
    pinion ??= gear(16,5);
    const y=2.157;
    for (const [x,teeth,cog,mat,hue] of [[-.396,32,wheel,'gear',brass],[.636,16,pinion,'pinion',0xc27742]]) {
      const d=.043*(teeth+2);
      put(x,y,.14,d,.072,d,hue,mat,{ geometry:cog,pitch:PI/2 });
      put(x,y,.137,d*.211,.146,d*.211,dark,'metal',coin);
      put(x,y,.202,d*.141,.048,d*.141,brass,'metal',coin);
      put(x,y,.236,.074,.085,.032,iron,'metal',{roll:PI/4,detail:2});
    }
    // Brass weights and winding keys.
    for(const [u,h] of [[-1.237,1.317],[.455,1.119],[.836,1.347],[1.211,1.656]]) {
      const top=Math.abs(u)>1.1?2.962:2.095, dh=top-h;
      put(u,top-dh*.5,.103,.025,dh,.029,brass,'metal');
      put(u,h,.135,.137,.341,.114,bronze,'metal',round);
      for(const v of signs) put(u,h+v*.145,.135,.148,.044,.127,brass,'metal',{...round,detail:2});
      put(u,top,.103,.125,.104,.122,brass,'metal',{...coin,detail:2});
    }
    put(-.486,1.059,.099,.886,.298,.042,bronze,'metal');
    put(-.486,1.059,.127,.807,.228,.024,butter,'vellum',{detail:2});
  } else {
    // The surveyor's case. Red seals pin the duty rota beside the plan.
    put(-.354,1.912,.08,1.726,1.94,.079,0x4a3938,'wood');
    put(-.354,1.926,.13,1.542,1.784,.031,0xecc381,'vellum');
    for(const [x,y,roll] of [[.935,2.394,-.051],[.938,1.36,.064]]) {
      put(x,y,.109,.614,.845,.066,butter,'vellum',{roll});
      put(x-.063,y-.24,.163,.128,.047,.128,wine,'cloth',{...coin,detail:2});
    }
    for(const k of signs) {
      put(-.354,1.918+k*.889,.156,1.741,.043,.041,bronze,'metal',{detail:2});
      for(const s of signs) put(-.354+s*.694,1.912+k*.836,.163,.086,.043,.086,brass,'metal',{...coin, detail:2});
    }
  }
}

export function clockArch(q,owner,f) {
  if(q.ctx.headless) return;
  // Give the flat lintel a darker inner reveal and a light keystone.
  const put=(x,y,z,w,h,d,c,mat='stone',opt={})=>q.add(x,y,z*f,w,h,d,c,mat,'trim',trim(owner,opt));
  put(0,3.354,3.041,.405,.673,.217,pale);
  put(0,3.556,3.152,.218,.027,.218,bronze,'metal',{...coin,detail:2});
  put(0,3.941,2.841,4.231,.113,.242,0xb79669);
  for(const x of signs) {
    put(x*1.808,3.679,2.934,.486,.086,.45,0xb15330,'emblem',{...coin,detail:2});
    put(x*2.203,2.613,2.863,.63,.264,.454,pale);
    put(x*2.203,2.418,2.85,.529,.122,.362,0xba9d7a);
  }
  put(0,3.317,2.309,4.182,.218,.276,oak,'wood');
  for(const x of signs)put(1.74*x,3.018,2.309,.87,.172,.207,wood,'wood',{roll:.743*x});
}

export function vaultedCeiling(q, parent) {
  if(q.ctx.headless)return;
  for(const s of signs) {
    const spec=trim(parent);
    q.add(1.356*s,4.049,0,.22,.216,4.463,oak,'wood','trim',spec);
    q.add(0,4.014,1.118*s,4.212,.256,.194,oak,'wood','trim',spec);
    for (const x of signs) q.add(x*1.782,3.71,s*1.118,.891,.159,.178,oak,'wood','trim',trim(parent,{roll:-.731*x}));
  }
  q.add(0,4.024,0,4.226,.264,.232,oak,'wood','trim',trim(parent));
  q.add(0,3.803,0,.123,.468,.123,iron,'metal','trim',trim(parent));
  lantern(q,0,3.427,0,parent);
}
