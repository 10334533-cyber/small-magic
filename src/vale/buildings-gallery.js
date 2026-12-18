// The covered trading walk over Lantern Row. Thin decoration is owned by
// the sill, pier or bridge directly beneath it, never by a neighbouring lot.
import { PlaneGeometry } from 'three';
import { PI, drum, orb, trim } from './buildings-kit.js';

const sides=[-1,1], oak=0x663b2a, pitch=0x472b28, copper=0xbd7042, gold=0xd7a650;
const bronze=0x986337, claret=0x9d353a, indigo=0x2e4768, teal=0x377879, parchment=0xf1d599;
const regular={detail:2}, fine={detail:3};
const cylinder={geometry:drum};
const point=(q,parent)=>(x,y,z,w,h,d,color=oak,mat='wood',opts={})=>
  q.add(x,y,z,w,h,d,color,mat,'trim',trim(parent,opts));
let tails;
function cloth() {
  if(tails) return tails;
  const plane=tails=new PlaneGeometry(1,1,10,4);
  const p=plane.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), v=.5-y;
    const folds=.18*Math.sin(14.5*x)+.076*Math.sin(24.9*x);
    // A raised V at the foot and deep folds below the tied header.
    p.setXYZ(i,x,y+v*v*.214*(1.-2.*Math.abs(x)),folds*(.36+.64*v)+v*.187);
  }
  plane.computeVertexNormals();
  return plane;
}

export function walkFloor(q, deck, len) {
  if(q.ctx.headless)return;
  const put=point(q,deck);
  // Two panels meet at the central medallion. The outer edges of the
  // runner stop short of the raised thresholds on the two shops.
  for(const f of sides) {
    put(0,3.613,1.828*f,1.399,.026,3.656,claret,'runner',{yaw:f<0?PI:0});
    put(0,3.257,2.006*f,2.944,.191,.234,oak);
    put(.923*f,3.248,0,.145,.157,len,oak,'wood',regular);
    for(const s of sides) {
      put(1.079*f,3.245,3.56*s,.285,.24,1.171,oak,'wood',regular);
      put(1.267*f,2.473,3.984*s,.295,.811,.232,oak,'wood',regular);
      put(1.267*f,2.156,3.942*s,.375,.221,.331,copper,'wood',regular);
      put(1.267*f,2.182,3.931*s,.382,.056,.356,gold,'metal',fine);
    }
  }
  put(0,3.19,0,3.041,.241,.317,pitch);
  put(0,3.078,0,2.79,.055,.212,oak,'moulding',regular);
}

export function walkRail(q, owner, side, bay) {
  if(q.ctx.headless)return;
  const put=point(q,owner);
  put(side*1.304,4.597,0,.158,.097,8.317,pitch,'moulding');
  put(side*1.281,4.521,0,.089,.061,8.291,copper,'wood',regular);
  put(side*1.287,3.71,0,.124,.151,8.378,oak,'moulding');
  for(let j=-2;j<=2;j++){
    const z=j*bay;
    put(side*1.299,4.122,z,.138,.882,.137,oak,'wood',regular);
    put(side*1.548,4.086,z,.07,.93,.119,oak,'moulding',regular);
    for(const y of [3.831,4.316]) put(side*1.584,y,z,.06,.057,.056,gold,'metal',fine);
    if(j===2)continue;
    const center=z+bay/2;
    // Panels on the inside of the rail. No extra layer against the sky.
    put(side*1.292,4.136,center,.077,.337,.337,teal,'wood',{detail:2,pitch:PI/4});
    put(side*1.247,4.136,center,.037,.183,.183,copper,'metal',{detail:2,pitch:PI/4});
    put(side*1.213,4.136,center,.046,.104,.104,gold,'metal',{detail:3,geometry:orb});
    for(const k of sides) put(side*1.295,4.136,center+k*.592,.074,.037,.633,0xb98241,'metal',fine);
  }
}

export function walkStud(q, stud, side, end) {
  if(q.ctx.headless)return;
  const put=point(q,stud), z=end*3.044;
  // Sun catches a deep sill under the stained glass, with a narrow shelf
  // on the walkway for letters passing between the chandler and dyer.
  put(side*1.294,4.665,z,.319,.078,1.816,oak,'moulding');
  put(side*1.268,4.579,z,.206,.118,1.793,pitch,'wood',regular);
  put(side*1.291,5.879,z,.191,.08,1.856,oak,'moulding',regular);
  for(const f of sides) {
    put(side*1.48,5.287,z+f*.471,.083,1.289,.07,oak,'wood',regular);
    put(side*1.37,5.283,z+f*.924,.231,1.402,.184,oak,'moulding');
    put(side*1.428,5.875,z+f*.805,.201,.373,.156,copper,'wood',{detail:2,pitch:f*.811});
  }
  if(side===end){
    // Folded bolts on one sill. Letter packets and a seal on the other.
    for(let i=0;i<3;i++) {
      const c=side<0?[claret,teal,indigo][i]:parchment;
      put(side*1.24,4.762+i*.085,z+(.27-.027*i)*end,.206,.105,.394-i*.013,c,
        side<0?'cloth':'bindingBack',{yaw:side*.072*(i-1),detail:2});
    }
    put(side*1.246,4.769,z-.414*end,.153,.122,.156,0x185961,'glass',{...cylinder,detail:2});
    put(side*1.246,4.837,z-.414*end,.113,.039,.113,gold,'metal',{...cylinder,detail:3});
    return;
  }
  for(let i=0;i<3;i++){
    const u=z+(.282+.158*i)*end,h=.186+[.121,.263,.0][i];
    put(side*1.236,4.724,u,.151,.043,.159,bronze,'metal',{...cylinder,detail:2});
    put(side*1.236,4.735+.5*h,u,.097,h,.097,parchment,'plain',{...cylinder,detail:2});
    if(i===1)put(side*1.236,4.803+h,u,.081,.148,.081,0xffaa37,'glow',{...cylinder,light:true,detail:2});
  }
}

export function walkFrame(q, parent, side, len) {
  if(q.ctx.headless)return;
  const put=point(q,parent),x=side*1.382;
  // Small canted brackets, completely above the open firing windows.
  for(const f of sides){
    put(x,5.939,.136*f,.203,.402,.136,oak,'wood',{pitch:-f*.764});
    put(x,5.939,1.859*f,.203,.402,.136,oak,'wood',{pitch:f*.764});
    put(x,5.961,1.006*f,.203,.106,1.969,pitch,'moulding');
    put(x,5.956,3.01*f,.171,.115,1.941,oak,'moulding',regular);
    put(side*1.497,5.346,f*2.028,.102,1.441,.125,oak,'moulding',regular);
    put(side*1.517,5.977,f*2.021,.179,.263,.281,copper,'wood',regular);
  }
  put(side*1.455,6.118,0,.234,.223,len,pitch);
  put(side*1.562,6.079,0,.093,.075,len,copper,'moulding',regular);
}

export function walkRoof(q,owner,side) {
  if(q.ctx.headless)return;
  const put=point(q,owner);
  // Keep the high rope clear of both heads and cameras.
  for(const z of [-2.04,0,2.04]) {
    put(side*.706,6.227,z,1.51,.153,.161,oak,'wood');
    put(side*1.136,5.99,z,.136,.736,.147,oak,'wood',{roll:-side*.781});
    put(side*1.116,5.965,z,.152,.139,.202,copper,'metal',{detail:2});
  }
  if(side===1) return;
  for(const z of [-2.04,2.04]){
    put(0,6.093,z,.061,.258,.061,pitch,'metal');
    put(0,5.907,z,.34,.375,.34,0xffb45a,'paperlamp',{geometry:orb,light:true});
    put(0,5.723,z,.111,.066,.111,copper,'metal',regular);
    put(0,5.635,z,.026,.166,.026,claret,'cloth',fine);
  }
}

// Twin swallowtail liveries hang down from the ends of the walk.
// They stay close to the wall and leave the full gateway clear.
export function walkStandard(q, owner, side, end) {
  if(q.ctx.headless)return;
  const put=point(q,owner);
  const u=side*1.819, z=end*3.747;
  put(side*1.627,3.532,z,.633,.087,.105,pitch,'wood');
  put(u,3.531,z,.088,.087,.934,bronze,'metal');
  put(u,3.539,z-end*.469,.149,.152,.15,gold,'metal',{geometry:orb,detail:2});
  const dye=end===side?0xa63433:0x245d67;
  for (const s of sides) put(u+s*.012,2.85,z,.673,1.298,.063,dye,'livery',{geometry:cloth(),yaw:s*PI/2,detail:2});
  for (const s of sides) put(u,3.466,z+s*.236,.071,.216,.089,gold,'cloth',{detail:2});
}
