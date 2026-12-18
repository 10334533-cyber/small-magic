// The long edge of a book is local to the box, including on a rotated desk.
// All line widths and filter footprints below are in metres.
export const BOOK_PAINT = /* glsl */ `
float bindLine(float distanceToLine,float radius,float aa){
  return clamp(min(2.0*radius,radius+0.5*aa-abs(distanceToLine))/aa,0.0,1.0);
}

// p.x runs from tail to head, p.y across the rounded back.
vec3 bindSpine(vec3 leather,vec2 p,vec2 s,float aa,float tint){
  vec2 q=p/s;
  float shop=fract(tint*9.417+0.153);
  float shoulder=0.391+0.052*shop;
  float band=0.099+0.058*tint;
  float cord=min(abs(abs(q.x)-shoulder),abs(abs(q.x)-band))*s.x;
  float width=clamp((0.013+0.008*shop)*s.x,0.004,0.011);
  float arch=1.0-3.79*q.y*q.y;
  vec3 gold=mix(vec3(0.611,0.275,0.071),vec3(0.964,0.646,0.227),shop)*(0.47+0.64*arch);
  leather*=0.45+0.69*arch;
  leather*=1.0-0.59*bindLine(cord,width*1.65,aa);
  float gilt=bindLine(cord,width*0.69,aa);
  float panel=shop<0.3?0.0:(band+shoulder)*0.5;
  float offset=q.x-panel;
  float label=max((abs(offset)-0.059-0.036*shop)*s.x,abs(p.y)-(0.32+shop*0.055)*s.y);
  float inside=clamp(0.5-label/aa,0.0,1.0);
  leather=mix(leather,shop<0.21?vec3(0.62,0.388,0.174):leather*0.39,inside);
  gilt=max(gilt,(shop<0.46?0.22:0.85)*bindLine(label,0.0026,aa));
  if (uValeFine) {
    // Short title rules, a stamped lozenge or a medallion on the lower back.
    vec2 stamp=vec2(p.x+0.27*s.x,p.y);
    float seal=shop<0.54?length(stamp):abs(stamp.x)+1.14*abs(stamp.y);
    float insignia=bindLine(seal-min(0.258*s.y,0.074*s.x),0.0034,aa);
    gilt=max(gilt,(shop<0.32?0.0:0.86)*insignia);
    float title=max(abs(abs(offset)-0.024)*s.x-0.0027,abs(p.y)-s.y*(0.213+0.076*sign(offset)));
    vec3 letters=shop<0.21?vec3(0.092,0.032,0.015):vec3(0.863,0.533,0.216);
    leather=mix(leather,letters,0.79*clamp(0.5-title/aa,0.0,1.0));
    leather+=vec3(0.098,0.049,0.023)*bindLine(p.y-0.23*s.y,0.081*s.y,aa);
  }
  return mix(leather,gold,gilt);
}

vec3 bindVolume(vec3 base,vec2 uv,vec2 size,bool top,bool endFace,float aa,float m){
  bool upright=vHouseSize.y>max(vHouseSize.x,vHouseSize.z);
  bool alongX=vHouseSize.x>=vHouseSize.z;
  vec2 p=upright?vHouseLocal.yz:alongX?vHouseLocal.xz:vHouseLocal.zx;
  vec2 s=upright?vHouseSize.yz:alongX?vHouseSize.xz:vHouseSize.zx;
  vec2 crossSection=upright?vec2(vHouseLocal.x,vHouseSize.x):vec2(vHouseLocal.y,vHouseSize.y);
  if(fract(m)>0.2) p.y=-p.y;
  // The pale middle book on some desks is honey-coloured calfskin.
  vec3 leather=mix(base,vec3(0.462,0.188,0.048),smoothstep(0.38,0.65,min(base.r,base.g)));
  float tint=fract(dot(leather,vec3(1.62,2.87,1.17)));
  if (uValeFine) {
    leather*=0.83+0.32*houseWash(uv*vec2(22.6,32.1));
  }
  float hinge=0.5*s.y-p.y;
  vec3 outColor=leather;
  bool shortEdge=upright?top:endFace==alongX;
  if(upright?endFace:top){
    vec2 edge=0.5*s-abs(p);
    float rim=min(edge.x,edge.y);
    leather*=0.54+0.46*smoothstep(0.0,0.022,rim);
    leather*=1.0-0.67*bindLine(hinge-0.029,0.005,aa);
    vec2 c=abs(p+vec2(0.0,0.014));
    vec2 gap=0.5*s-vec2(0.031,0.044)-c;
    float frame=min(gap.x,gap.y);
    float gilt=bindLine(frame,0.0034,aa);
    float gem=c.x+1.25*c.y;
    gilt=max(gilt,bindLine(gem-0.211*s.y,0.005,aa));
    if (uValeFine) {
      // Pressed surround, quarter-circle tools cut into each corner and a
      // four-point star in the lozenge. The darker groove sits under the foil.
      leather*=1.0-0.47*bindLine(frame-0.005,0.009,aa);
      float fan=length(gap);
      float scroll=max(abs(fan-0.044),-frame);
      gilt=max(gilt,max(bindLine(scroll,0.0038,aa),0.74*bindLine(frame-0.014,0.0019,aa)));
      float ray=max(c.x,c.y)+2.73*min(c.x,c.y);
      gilt=max(gilt,clamp(0.5+(s.y*0.118-ray)/aa,0.0,1.0));
      gilt=max(gilt,bindLine(rim<0.02?edge.x+edge.y-0.011:1.0,0.015,aa));
    }
    outColor=mix(leather,vec3(0.911,0.524,0.151),gilt);
  }else if(!shortEdge && p.y>0.0){
    outColor=bindSpine(leather,vec2(p.x,crossSection.x),vec2(s.x,crossSection.y),aa,tint);
  }else{
    // The head and tail show the leather turning around the folded gatherings.
    float height=crossSection.y;
    float y=crossSection.x/height;
    float inset=(0.353-abs(y))*height;
    float page=min(inset,shortEdge?min(hinge-0.024+0.043*y*y,s.y-hinge-0.006):s.x*0.5-abs(p.x)-0.006);
    vec3 vellum=vec3(0.812,0.584,0.317)*(0.61+0.35*smoothstep(0.0,0.017,page));
    if (uValeFine) {
      float leaf=fract(y*9.0+0.132*uv.x)-0.5;
      vellum*=1.0-0.33*bindLine(leaf*height/9.0,0.0013,aa)*(1.0-smoothstep(0.003,0.009,aa));
      vellum*=1.0-0.25*bindLine(abs(y*height)-0.174*height,0.002,aa);
    }
    leather*=1.0-0.64*bindLine(page,0.005,aa);
    outColor=mix(leather,vellum,clamp(0.5+page/aa,0.0,1.0));
  }
  return outColor;
}

// Paired volumes share a sliding boundary. Their headcaps, colour and label
// placement vary by shelf, without allocating meshes for the individual books.
vec3 bindTomes(vec3 base,vec2 uv,vec2 size,bool top,float aa,float m){
  if(top && size.y>size.x){uv=uv.yx;size=size.yx;}
  float span=max(vHouseSize.x,vHouseSize.z);
  bool cover=!top && size.x<span;
  float count=clamp(floor(span/0.094+0.5),1.0,42.0);
  float pitch=span/count;
  float axis=cover?(vHouseSize.x>=vHouseSize.z?vHouseLocal.x:vHouseLocal.z):uv.x;
  float cell=clamp(axis/pitch+0.5*count,0.0,count-0.0001);
  float seed=fract(m)*39.7;
  float key=floor(cell), across=fract(cell);
  if (uValeFine) {
    float start=2.0*floor(0.5*cell);
    float split=start+1.0;
    if(split<count) split+=0.50*(houseRand(vec2(start,seed))-0.5);
    key=start+step(split,cell);
    float lo=key==start?start:split, hi=key==start?split:min(count,start+2.0);
    across=(cell-lo)/(hi-lo);
    pitch*=hi-lo;
  }
  float tint=houseRand(vec2(key+5.8,seed));
  vec3 dye=tint<0.22?vec3(0.308,0.047,0.037):tint<0.46?vec3(0.028,0.158,0.171):
           tint<0.66?vec3(0.371,0.179,0.068):tint<0.85?vec3(0.114,0.052,0.164):vec3(0.059,0.136,0.061);
  dye*=0.74+0.54*fract(tint*5.17);
  float height=size.y*(0.793+0.196*fract(tint*3.312));
  float along=uv.y+0.5*size.y;
  if(top){
    float pages=min(min(across,1.0-across)*pitch,0.5*size.y-abs(uv.y));
    dye=mix(dye,vec3(0.493,0.314,0.141),smoothstep(0.004,0.016,pages));
  }else{
    // The row ends on one leather board. Its tint matches the last spine.
    if(cover){
      across=0.5;
      float rim=min(size.x*0.5-abs(uv.x),min(along,height-along));
      dye*=0.48+0.44*smoothstep(0.0,0.017,rim);
      dye=mix(dye,vec3(0.817,0.407,0.121),0.72*bindLine(rim-0.022,0.0026,aa));
    }else{
      dye=bindSpine(dye,vec2(along-0.5*height,(across-0.5)*pitch),vec2(height,pitch),aa,tint);
    }
    dye=mix(dye,vec3(0.034,0.013,0.009),smoothstep(-0.5*aa,0.5*aa,along-height));
  }
  dye*=0.48+0.52*smoothstep(0.0,0.113,min(across,1.0-across));
  return mix(dye,mix(vec3(0.139,0.077,0.053),base,0.12),smoothstep(0.21,0.82,aa/pitch));
}

// A writing face is the largest face of the sheet, whether pinned to a wall
// or lying open across a desk. The narrower faces show layered paper.
vec3 bindManuscript(vec3 base,vec2 uv,vec2 size,bool top,float aa,float m){
  vec3 outColor=base;
  float edge=min(size.x,size.y);
  if(edge<=min(vHouseSize.x,min(vHouseSize.y,vHouseSize.z))){
    float offset=size.x<size.y?uv.x:uv.y;
    float gather=fract(offset/0.012)-0.5;
    outColor=base*(0.69-0.24*bindLine(gather*0.012,0.0014,aa)*(1.0-smoothstep(0.004,0.009,aa)));
  }else{
    vec2 p=vec2(uv.x,top?uv.y:-uv.y)+size*0.5;
    vec2 gap=min(p,size-p);
    float margin=min(gap.x,gap.y);
    base*=0.66+0.34*smoothstep(0.0,edge*0.139,margin);
    float rows=clamp(floor(size.y*19.0+0.5),4.0,18.0);
    float leading=size.y*0.756/rows;
    float y=(p.y-0.108*size.y)/leading;
    float row=floor(y);
    float key=fract(m)*72.3+size.x*21.71+size.y*3.46;
    float tail=houseRand(vec2(row+3.7,key));
    float extent=row>=rows-1.0?0.42:row==0.0?0.49:0.73;
    float initial=min(2.28*leading,size.x*0.196);
    float start=0.124*size.x+(row<2.0?initial+0.023*size.x:0.0);
    float stop=(extent+0.163*tail)*size.x;
    float textArea=min(min(p.x-start,stop-p.x),min(y,rows-y)*leading);
    float stroke=(fract(y)-0.55)*leading;
    float pen=bindLine(stroke,0.123*leading,aa);
    vec3 ink=row==0.0?vec3(0.465,0.052,0.023):vec3(0.084,0.032,0.017);
    vec2 cap=p-vec2(0.122*size.x,0.1*size.y)-0.5*initial;
    float square=max(abs(cap.x),abs(cap.y))-0.5*initial;
    if (uValeFine) {
      float wash=houseWash(uv*vec2(14.7,19.6));
      base*=0.893+0.192*wash;
      float frame=margin-0.066*edge;
      base=mix(base,vec3(0.479,0.111,0.044),0.6*bindLine(frame,0.0017,aa));
      // Nib marks lean with each stroke. Blend to the average weight of the
      // line before a single letter becomes smaller than one screen pixel.
      float period=leading*0.49;
      float glyph=(p.x+0.223*stroke)/period+row*1.81;
      float hand=houseRand(vec2(floor(glyph),row+key));
      float t=fract(hand*9.731);
      vec2 point=vec2((fract(glyph)-0.5)*period,stroke+(0.06*t-0.03)*leading);
      float stem=max(abs(point.x+0.233*period)-0.086*period,
                     abs(point.y+leading*(0.226*hand-0.074))-leading*(0.111+0.097*t));
      float nib=clamp(0.5-stem/aa,0.0,1.0);
      float bowl=length(point-vec2(0.071*period,0.015*leading))-(0.078+0.062*t)*leading;
      float joiner=point.y-0.068*leading+point.x*(0.58*t-0.374);
      nib=max(nib,bindLine(hand>0.56?bowl:joiner,leading*0.047,aa));
      pen=mix(pen*0.77,nib*smoothstep(0.062,0.16,hand),1.0-smoothstep(0.21,0.84,aa/period));
    }
    base=mix(base,ink,pen*clamp(0.5+textArea/aa,0.0,1.0));
    vec3 rubric=vec3(0.435,0.034,0.012);
    float lozenge=abs(cap.x)+abs(cap.y)-0.31*initial;
    float gold=max(bindLine(lozenge,0.058*initial,aa),bindLine(square,0.048*initial,aa));
    base=mix(base,rubric,clamp(0.5-square/aa,0.0,1.0));
    outColor=mix(base,vec3(0.873,0.482,0.094),gold);
  }
  return outColor;
}
`;
