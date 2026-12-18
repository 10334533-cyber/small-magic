// The longitude closes at an integral rib. The pattern is filtered in
// screen space, including the small cuts in the brass at the top.
export const GLASS_PAINT = /* glsl */ `
  vec3 shadeCollar(vec3 albedo, vec3 xyz, float aa, float size, vec3 normal, vec3 view) {
    float softness=clamp(aa/size,.003,.29);
    float v=1.-smoothstep(.051,.198,softness);
    // Fluted bronze. Concentric channels and a wick pin in the foot.
    float r=length(xyz.xz);
    float spin=atan(xyz.x,xyz.z+.00001);
    float rim=.43-abs(xyz.y);
    float circle=min(abs(r-.386)-.023,abs(r-.142)-.014);
    float line=abs(normal.y)>.96 ? min(circle,r-.064) : min(abs(rim-.062)-.062,rim+.027);
    float gilt=1.-smoothstep(-softness,softness,line);
    float flutes=1.+.076*v*cos(18.*spin);
    vec3 bronze=mix(albedo*.53,vec3(.91,.484,.088),gilt*v);
    float patina=dot(normal,vec3(.448,.55,-.694))*.45+.5;
    float sheen=pow(max(.0,dot(normal,normalize(view+vec3(.65,.59,.48)))),11.);
    return bronze*flutes*(.314+1.13*patina)+(.033+.22*sheen)*vec3(1.,.48,.17);
  }
  vec3 shadeGlass(vec3 albedo, float code, vec3 xyz, float aa, float size, vec3 normal, vec3 view) {
    float softness=clamp(aa/size,.003,.29);
    float v=1.-smoothstep(.051,.198,softness);
    bool globe=code==40.25;
    bool paper=code==40.375;
    bool sea=code==40.125;
    float turns=globe?5.:paper?8.:6.;
    float az=atan(xyz.x,xyz.z+.00001)*.159154943;
    float px=abs(fract(turns*az)-.5);
    float y=xyz.y;
    float ay=abs(y);
    float rim=globe?.369:paper?.384:.431;
    float rail=min(.5-px-.044,rim-ay);
    float core=1.-smoothstep(.04,.452,abs(y+.043));
    vec3 metal=mix(vec3(.071,.036,.018),vec3(.395,.207,.048),.54+.46*normal.y);
    float lead=rail;
    if(globe){
      // A little brass compass suspended around the milk glass.
      float diamond=px+.967*abs(y)*1.69;
      float star=min(px*.91+ay*3.1-.225,px+ay*.25-.064);
      lead=min(min(rail+.023,star),abs(diamond-.47)-.025);
      metal*=vec3(.69,.77,1.45);
    }else if(sea){
      // Cool bottle-glass shoulders behind crossing copper wires.
      float tie=abs(px-.246);
      float crosswire=abs(tie+.94*abs(ay-.185)-.219)-.022;
      lead=min(min(rail,crosswire),abs(ay-.331)-.03);
      albedo=mix(albedo,vec3(.081,.473,.473),smoothstep(.168,.353,ay));
      metal*=vec3(.73,1.13,1.37);
    }else if(paper){
      // Folded paper over split-cane ribs.
      float pin=abs(fract(y*8.+.5)-.5);
      lead=min(rail+.029,abs(ay-.303)-.014);
      albedo*=1.-v*(.13*smoothstep(.28,.49,pin)+.28*px*px);
      albedo*=mix(vec3(1.0,.52,.41),vec3(1.),core);
    }else{
      // Scalloped crown and a single brass lozenge at each foot.
      float scoop=.397-.54*px*px-y;
      float gem=px*1.09+abs(y+.219)*1.64;
      lead=min(rail,min(scoop,abs(gem-.23)-.036));
    }
    float light=.653+.943*core;
    vec3 pane=albedo*light;
    pane+=vec3(1.29,.861,.355)*core*(.617-.813*px);
    float glint=1.-abs(dot(view,normal));
    pane+=vec3(.31,.187,.102)*glint*glint;
    float patina=.5+.5*dot(normal,vec3(.485,.49,-.726));
    metal*=.63+.82*patina;
    float band=1.-smoothstep(-.025,.01,abs(ay-rim)-.024);
    metal+=vec3(.497,.237,.043)*band*patina;
    return mix(albedo*1.51,mix(metal,pane,smoothstep(-softness,softness,lead)),v);
  }
`;
