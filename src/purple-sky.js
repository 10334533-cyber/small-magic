// Directional break in the weather. Both banks use the same world-space
// turbulence so the edges stay on the horizon when the player looks away.
export const purpleSky = /* glsl */ `
if(uPurpleSky.w>.001){
  float amount=uPurpleSky.w, swell=uPurpleFront.x, hit=uPurpleFront.y;
  vec3 target=uPurpleSky.xyz;
  vec3 sideP=normalize(cross(target,vec3(0.,1.,0.)));
  vec3 upP=cross(sideP,target);
  float front=max(0.,dot(d,target));
  vec2 p=vec2(dot(d,sideP),dot(d,upP));
  float nearSky=smoothstep(.04,.86,front);
  float pt=uPurpleFront.z;
  vec2 uvp=vec2(p.x,p.y-.16)*vec2(3.6,5.8);
  float n=fbm(uvp+vec2(.07*pt,-.17*pt));
  float m=fbm(uvp*3.5+vec2(n*1.8,-pt*.24));
  float grit=(m-.5)*.081+(n-.5)*.22;
  float arc=abs(p.x+.067*sin(p.y*6.+pt*.36))-.37*p.y;
  float edgeP=arc+grit-.24*swell+.067;
  float distP=length(p*vec2(.87,1.0));
  float bank=1.-smoothstep(.015,.22,abs(edgeP));
  float border=exp(-45.*abs(edgeP));
  float roll=exp(-24.*abs(distP-.09-.87*swell+grit*.33));
  vec3 hue=mix(vec3(.18,.15,1.25),vec3(1.08,.08,.57),smoothstep(-.3,.24,-p.x+n*.19-.1));
  vec3 horizon=mix(vec3(.19,.046,.32),vec3(.007,.003,.053),smoothstep(-.06,.51,d.y));
  vec3 skyNight=horizon+col*vec3(.12,.048,.22)*(.5+1.46*c);
  skyNight+=vec3(.38,.06,.65)*smoothstep(.42,.78,n)*m;
  float inside=1.-smoothstep(-.084,.13,edgeP);
  skyNight=mix(skyNight,vec3(.013,.003,.049)+hue*(.13*n+.25*m*m),nearSky*inside);
  float pxP=1./1200.;
  skyNight+=nStars(d,132.,.28,.15,pxP,.6)*(.55+inside);
  float clouds=bank*(.25+1.12*m*m)+border*(.25+1.77*m*m);
  skyNight+=nearSky*(hue*(clouds*(.39+.78*hit)+.32*roll)+vec3(.79,.37,1.1)*hit*roll);
  skyNight+=exp(-distP*4.)*nearSky*vec3(1.18,.25,1.44)*(.48+hit);
  col=mix(col,skyNight,amount);
}
`;
