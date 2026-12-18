// Bellbridge's working landing. These are fittings on the six original
// quay blocks and their bollards. No ropes span a walking or swimming lane.
import { drum, gold, hoop, iron, oak, PI, trim } from './buildings-kit.js';

const verdigris = 0x437068, bronze = 0x996337;
const wetOak = 0x544033;
const small = { detail: 2 };

// One wall socket. The cast ring turns on a pin let into the masonry,
// beneath the coping stone and clear of the vines above the waterline.
function socket(q, wall, z, n) {
  const yaw = -PI / 2;
  const y = -.888 + .026 * Math.cos(n * 1.6);
  const plate = (x,dy,w,h,d,col,ge,extra={}) => q.add(x,y+dy,z,w,h,d,col,'metal','trim',
    trim(wall,{ geometry:ge, ...extra }));
  plate(-2.525,0,.365,.174,.365,verdigris,drum,{roll:PI/2});
  plate(-2.639,0,.149,.148,.203,bronze,drum,{roll:PI/2, ...small});
  plate(-2.662,-.174,.474,.464,.089,iron,hoop,{ yaw, pitch:.118*n-.284 });
  plate(-2.681,.023,.187,.063,.142,bronze,drum,{roll:PI/2, detail:3});
}

export function quayWall(q, wall, z, i) {
  if (q.ctx.headless) return;
  // End the two horizontal courses with a dark reveal. Alternate length
  // and tone to avoid a succession of identical beams along the water.
  const depth = 3.4;
  const put = (x,y,dz,w,h,d,c,m='limestone',options=small) =>
    q.add(x,y,z+dz,w,h,d,c,m,'trim',trim(wall,options));
  put(-2.54,-.194,0,.162,.062,depth-.045,0x736555);
  for (const k of [-1,1]) {
    const u = k*1.517;
    put(-2.569,-.257,u,.243,.158,.393,0xbca887);
    put(-2.527,-.405,u,.258,.229,.292,0x95846a);
    put(-2.561,-1.348,u,.188,.193,.292,0x746a59);
  }
  if (i === 2 || i === 3) return;
  const eye = [.972,.277,0,0,-.594,.085][i];
  socket(q,wall,z+eye,i);
  // The harness pin and rubbed timber are independently let into a single
  // wall. Losing a bay never leaves a suspended section on its neighbour.
  if (i === 1 || i === 5) {
    const u = i === 1 ? .925 : 1.111;
    put(-2.58,-1.224,u,.287,1.544,.231,wetOak,'wood',{detail:1});
    put(-2.58,-.552,u,.326,.109,.285,iron,'metal');
    put(-2.58,-1.463,u,.326,.136,.285,verdigris,'metal');
    put(-2.58,-.412,u,.312,.103,.262,0xb9885c,'wood');
    put(-2.732,-.552,u,.077,.05,.064,bronze,'metal',{detail:3});
  }
  // Short, discontinuous ledges on the damp, shaded course.
  for (let j=0; j<3; j++) {
    const v = i*.73 + 2.1*j;
    const dx = (j-1)*.78+.197*Math.sin(v);
    put(-2.476,-1.57+.074*Math.sin(v*2.23),dx,.175,.122+.071*Math.cos(v),.571+.213*Math.sin(v),
      j === 1 ? 0x6d7739 : 0x687046,'grass',{geometry:drum,detail:2,yaw:v});
  }
}

export function bollard(q, post, z, hasLine) {
  if(q.ctx.headless) return;
  const x = -2.07;
  const part = (y,w,h,col,detail=1) =>
    q.add(x,y,z,w,h,w,col,'metal','trim',trim(post,{geometry:drum,detail}));
  part(.093,.578,.152,0x393944);
  part(.202,.454,.088,verdigris,2);
  part(.648,.471,.122,iron,2);
  part(.752,.568,.061,bronze,2);
  part(.849,.398,.044,verdigris,2);
  for(const k of [-1,1])q.add(x,.861,z+.147*k,.069,.033,.069,gold,'metal','trim',trim(post,{geometry:drum,detail:3}));
  if(!hasLine) return;
  // Ochre coils and a short hitch around the neck. The loose end falls
  // over the exposed side rather than reaching across the landing.
  for (let i=0; i<3; i++) {
    const width = .484 + i*.005;
    q.add(x,.322+.069*i,z,width,width,.079,i===1?0xbc894e:0xd6ad6b,
      'wood','trim',trim(post,{geometry:hoop,pitch:PI*.5+.069*i-.057,detail:2}));
  }
  const hand = Math.sign(z);
  const points = [
    [x-.156,.483,z-.129*hand], [x-.272,.322,z-.186*hand],
    [x-.583,.121,z-.297*hand], [x-.666,.047,z-.304*hand],
    [x-.716,-.273,z-.279*hand], [x-.696,-.729,z-.231*hand],
  ];
  for(let i=1;i<points.length;i++)
    q.beam(points[i-1],points[i],.067,0xca9a5e,'wood','trim',trim(post,small));
  const [u,y,v] = points.at(-1);
  q.add(u,y,v,.101,.127,.102,oak,'wood','trim',trim(post,{geometry:drum,detail:2}));
}

export function stoneTread(q,tread,x,y,z,i,step) {
  // Corners of the risers are dressed with a harder buff stone.
  const sunk = i < 2, light = i%2 ? 0xc3ae90 : 0xcbb796;
  for(const k of [-1,1]) {
    q.add(x-step*.51,y-.054,z+k*1.39,.071,.114,.347,
      sunk?0x746959:light,'limestone','trim',trim(tread,small));
    if(i===1 || i===4 || i===7)
      q.add(x-.063,y+.012,z+k*1.542,.207,.053,.167,
        sunk ? 0x54633c : 0x7c843c,'grass','trim',trim(tread,{geometry:drum,detail:2}));
  }
}
