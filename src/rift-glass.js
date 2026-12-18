// Radial panes pinned separately to each moving hand, evaluated in screen heights.
export const glass = /* glsl */ `
uniform vec4 uGrips, uRift;
float rfHash(float x){return fract(sin(x*127.1+47.31)*43758.5453);}
vec4 panes(vec2 v, float side, float growth){
  v.x*=side;
  float d=length(v), a=atan(v.y,v.x);
  float radial=smoothstep(-.01,.08,d);
  float r=log2(1.+d*14.);
  float segment=floor(r*3.3),w=fract(r*3.3);
  float turn=mix(rfHash(segment+12.*side),rfHash(segment+1.+12.*side),w)-.5;
  float u=(a+.18*turn+.053*sin(a*4.+side))*2.86479+side*.29;
  float k=floor(u),g=rfHash(k+side*27.);
  float fork=fract(u);
  float along=min(fork,1.-fork)*max(.012,d)*.43;
  float mask=smoothstep(-.025,.018,growth*(.28+g*.84)-d)*smoothstep(-.48,.0,v.y/max(d,.005))
             *smoothstep(-.52,.28,v.x/max(d,.005));
  float branch=abs(fork-(r-.8-g)*1.3)*d*.4;
  branch=min(branch,abs(fork-(3.19-g*.6-r)*1.17)*d*.49);
  branch+=max(0.,r-3.1)*.06;
  float edge=min(along,branch*1.32);
  float width=.00063+.00067*g;
  float aa=.8/uSize.y;
  float seam=(1.-smoothstep(width*.2,width+aa,edge))*mask;
  float split=max(0.,1.-abs(r-(1.86+.72*g))*1.58);
  float gap=(1.-smoothstep(.0,.001+aa,along-.014*split*step(.44,g)*radial))*mask;
  float shine=exp(-edge*230.)*mask;
  seam+=.9*mask*step(.44,g)*(1.-smoothstep(.0001,aa+.00085,abs(along-.014*split*radial)));
  return vec4(seam+shine*.22,gap,mask*(g-.5),mask*step(.5,fork)*.6);
}
// The crease travels out from each fist, with a slower return current.
vec2 gatherSky(vec2 p,float side,float time,float grip){
  float d=length(p);
  float phase=time*3.378+side*.55;
  float ripple=sin(43.*d-2.*phase+1.4*sin(18.*p.x+phase));
  vec2 flow=vec2(-p.y,p.x)*side;
  float drape=sin(7.*atan(p.y,p.x)+ripple*.5+phase*.42);
  return grip*exp(-4.5*d)*(.63*p+flow*(.26+.18*sin(phase)+.13*drape)+
         vec2(0.,.48*d)+normalize(p+.00001)*(.012*ripple+.017*drape)*smoothstep(0.,.055,d));
}
// Ink contact frame cut from the live scene, followed by a radiating pressure front.
vec3 crush(vec3 c,vec2 uv,vec2 sc,float age,float m){
  float t=age-.68;
  vec2 v=(uv-vec2(.5,.444))*sc;
  float d=length(v), a=atan(v.y,v.x);
  float edge=smoothstep(.06,.71,d);
  float grain=rfHash(floor(a*103.));
  float streak=pow(grain,13.)*smoothstep(.08,.46,d+.12*grain);
  float lift=smoothstep(-.37,-.04,t);
  float wave=exp(-abs(d-2.12*(t-.315))*27.);
  float punch=lift*(1.-smoothstep(.16,.71,t));
  vec3 col=c;
  if(t<.82){
    float line=abs(v.x-.22*v.y+.011*sin(v.y*33.)+.004*sin(v.y*103.));
    float seam=exp(-line*86.)*(1.-smoothstep(.28,.57,abs(v.y)));
    if(t>=-.067 && t<.367 && m>.8){
      // Thirteen exposures on the collision clock. Coarse ink changes with
      // each drawing while the wizard and landscape follow the live depth.
      float beat=floor(t*30.)+2.;
      float paper=rfHash(dot(floor(uv*uSize*.67),vec2(1.,821.))+beat*43.);
      vec2 delta=vec2(1.75/uSize.x,1.75/uSize.y);
      vec3 luma=vec3(.24,.68,.08);
      float lum=dot(c,luma);
      float dx=dot(textureLod(tDrawn,uv+delta,0.).rgb-textureLod(tDrawn,uv-delta,0.).rgb,luma);
      delta.y=-delta.y;
      float dy=dot(textureLod(tDrawn,uv+delta,0.).rgb-textureLod(tDrawn,uv-delta,0.).rgb,luma);
      float outline=smoothstep(.12,.54,length(vec2(dx,dy)));
      float farMask=smoothstep(.981,.989,textureLod(tDepth,uv,0.).r);
      float hatch=step(.65,fract((v.x-.74*v.y)*167.+.18*paper));
      vec3 ink=vec3(.002,.003,.012),ice=vec3(.42,.9,1.51);
      vec3 rust=vec3(.72,.061,.012), gold=vec3(1.64,.58,.052), white=vec3(1.58,1.43,1.18);
      vec2 p=mat2(.973,.23,-.23,.973)*v;
      float u=clamp((beat-2.)*.1,0.,1.);
      float nick=.014*(grain-.5)+.006*(paper-.5);
      float slit=abs(p.x+.008*sin(23.*p.y)+.004*sin(87.*p.y)+nick*.49);
      float fissure=1.-smoothstep(.002,.006,slit);
      float fan=(a+.022*sin(6.*a+.5*u)+.019*d)*32.;
      float id=floor(fan);
      float seed=rfHash(id+47.*beat);
      float spear=step(abs(fract(fan)-.5),(.015+.29*d)*seed)*step(.09+.38*seed,d);
      float scratch=step(.92,rfHash(floor(fan*5.)+beat*13.))*step(.06+.49*grain,d);
      float rays=max(spear,scratch);
      float shade=step(lum,.21+.12*paper+.063*hatch);
      float mass=max(shade,outline*.94);
      float ring=.044+.59*u*u;
      float r=length(p*vec2(.86,1.26))+nick+.013*sin(7.*a+u*6.);
      float stroke=1.-smoothstep(.002,.009,abs(r-ring)-.036*pow(seed,9.));
      float echo=1.-smoothstep(.001,.005,abs(r-ring*.78-.013*sin(5.*a)));
      float shear=abs(p.y+.007*sin(36.*p.x+u)+nick*.52);
      float flare=1.-smoothstep(.001,.012+.03*u,shear);
      if(beat<2.){
        // A wedge of daylight squeezed between two black banks.
        float gap=.098-.072*beat;
        col=mix(ink,ice,step(slit,gap)*(.86+.14*hatch));
        col+=ice*(.47*outline+.23*rays+fissure);
      }else if(beat<4.){
        col=mix(white,ink,max(mass,rays));
        col=mix(col,ink,step(slit,.02+.036*grain));
        col+=gold*(fissure+flare+stroke)+white*step(d,.069);
      }else if(beat<7.){
        // The contact collapses to a dark core crossed by a white-hot shear.
        col=ink+ice*(outline*.76+.24*rays)+rust*step(.32,lum);
        col=mix(col,ink,step(r,ring));
        col+=white*(stroke+flare+fissure*.69)+ice*(echo+scratch);
        col+=gold*exp(-abs(r-ring)*25.);
      }else{
        // Fire runs out along the torn strata and overtakes the camera.
        float surge=step(r,ring+.11*pow(grain,7.));
        col=mix(ink,rust,step(.16,lum));
        col=mix(col,gold,step(.36,lum+.09*hatch));
        col=mix(col,white,step(.68,lum));
        col=mix(col,white,surge*(1.-.88*mass));
        col=mix(col,ink,max(rays,mass*.86)*(1.-.49*surge));
        col+=gold*echo+white*(stroke+flare*.43);
        col=mix(col,c+vec3(.92,.51,.16)*(1.-edge),smoothstep(.27,.383,t));
      }
      col=mix(ink+outline*gold*.42,col,farMask);
    }else{
    vec2 dir=v/sc;
    vec2 disp=dir*(.09*wave+.12*punch*edge*(.27+.64*grain));
    vec3 blur=vec3(0.);
    for(int i=1;i<=6;i++) blur+=textureLod(tDrawn,clamp(uv-disp*float(i)/6.,.001,.999),0.).rgb;
    col=mix(c,blur/6.,.8);
    if(t<0.) col*=1.-lift*(.2+.61*edge);
      col+=vec3(1.,.76,.46)*(wave*.57+seam*punch*(t<0.?.18:.69)+streak*punch*.44);
      if(t>.34)col+=vec3(.98,.68,.36)*exp(-11.*(t-.34))*(1.-.83*edge);
    }
  }
  return mix(c,col,m);
}
vec3 splitAir(vec3 original,vec2 uv){
  vec2 sc=vec2(uSize.x/uSize.y,1.);
  vec2 a=(uv-uGrips.xy)*sc,b=(uv-uGrips.zw)*sc;
  float f=uRift.x, age=uRift.y;
  if(age>1.5)return original;
  if(age>=.61)return crush(original,uv,sc,age,uRift.z);
  float grip=smoothstep(1.32,1.81,f)*(1.-smoothstep(.36,.65,age));
  vec2 bend=(gatherSky(a,-1.,f-4.82,grip)+gatherSky(b,1.,f-4.82,grip));
  float depth=textureLod(tDepth,uv,0.).r;
  bend*=smoothstep(.976,.989,depth)*(1.-smoothstep(.34,.5,abs(uv.y-.5)))*.78;
  vec4 v=panes(a+bend*.31,-1.,smoothstep(1.35,1.79,f))+panes(b+bend*.31,1.,smoothstep(1.46,1.92,f));
  float m=uRift.z;
  float d=min(length(a),length(b));
  vec2 dir=normalize((length(a)<length(b)?a:b)+.00001);
  float l=mix(1.,.48+.115*sin(3.378*(f-4.82)),smoothstep(2.15,4.3,f))*(1.-smoothstep(.47,.63,age));
  vec2 shift=(dir*(v.z*.045+v.w*.008)+vec2(v.z,v.w)*.009)*m*l;
  shift+=bend*m;
  // Don't refract a second pair of arms into the background.
  float nearGrip=smoothstep(.981,.987,textureLod(tDepth,clamp(uv+shift/sc,.001,.999),0.).r);
  shift*=nearGrip*smoothstep(.981,.987,depth);
  vec3 col=original;
  if(dot(shift,shift)>1.e-10){
    col=textureLod(tDrawn,uv+shift/sc,0.).rgb;
    col.r=textureLod(tDrawn,uv+shift*1.062/sc,0.).r;
    col.b=textureLod(tDrawn,uv+shift*.942/sc,0.).b;
    col+=v.z*.11*l;
  }
  float stars=step(.986,fract(sin(dot(floor(uv*uSize*.65),vec2(127.1,318.1)))*43758.5));
  col=mix(col,vec3(.002,.005,.042)+stars*1.8,clamp(v.y*l*m,0.,1.));
  col+=vec3(1.56,1.72,1.97)*v.x*m*l*1.64;
  col+=m*vec3(1.3,1.55,1.9)*(.000063/(.000012+d*d)+.48*exp(-abs(dir.y*d)*750.-d*15.));
  float ripple=cos(109.*d-9.*f+5.*sin(dir.y*4.+f));
  col+=vec3(.53,.78,1.)*pow(max(0.,ripple),8.)*exp(-d*10.)*grip*m*smoothstep(.981,.988,depth);
  return age>.31?crush(col,uv,sc,age,m):col;
}
`;
