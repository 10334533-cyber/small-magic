// The hands and case stand out in relief. Keep the dial's fine engraved
// lines in the material so we do not render 240 separate minute marks.
export const ENAMEL = /* glsl */ `
vec3 paintedDial(vec2 p, float aa) {
  float r=length(p);
  float t=atan(p.x,p.y+.00001)*.159154943+.5;
  float minute=abs(fract(t*60.+.5)-.5);
  float tick=abs(fract(t*12.+.5)-.5);
  float noon=abs(fract(t*4.+.5)-.5);
  float twelve=1.-smoothstep(.040,.059+aa,noon);
  vec3 gold=vec3(.864,.407,.074);
  vec3 midnight=vec3(.029,.067,.119);
  float band=smoothstep(.76,.775+aa,r)*(1.-smoothstep(.945,.952+aa,r));
  vec3 ivory=mix(vec3(.58,.315,.126),vec3(.958,.754,.39),.40+.60*(.45+p.y*.42));
  vec3 color=mix(midnight*.84,ivory,band);
  float minuteHand=1.-smoothstep(.076,.125+9.*aa,minute);
  color=mix(color,midnight,.71*minuteHand*band*smoothstep(.892,.908+aa,r));
  float border=min(abs(r-.969),min(abs(r-.751),abs(r-.677)));
  float gilt=1.-smoothstep(.009,.017+aa,border);
  color=mix(color,gold,gilt);
  // Gold sunburst in midnight enamel. The four large diamonds correspond
  // to the cardinal directions of the smaller compass on the market floor.
  float ray=(1.-tick*1.36)*(.402+.225*twelve);
  color=mix(color,gold,.75*(1.-smoothstep(ray-.02,ray+aa,r)));
  float jewel=abs(r-.547)+tick*.37;
  color=mix(color,ivory,(1.-smoothstep(.017,.03+twelve*.083+aa,jewel))*step(.416,r));
  return color*(.854+.265*p.y+.218*smoothstep(.064,.42,1.-r));
}
`;

// Cog teeth are cut through the rim. Rotate about the axle before placement
// so individual cogs can disappear with their wall without a JS update.
export const ESCAPEMENT = /* glsl */ `
  if(aMat>=53. && aMat<53.5) {
    float shift=uNow*.3183;
    if(aMat>53.01) shift=.19635-2.*shift;
    float c=cos(shift), s=sin(shift);
    mat2 rotation=mat2(c,s,-s,c);
    transformed.xz=rotation*transformed.xz;
    vec3 cogNormal=normal;
    cogNormal.xz=rotation*cogNormal.xz;
    vHouseN=mat3(modelMatrix)*mat3(instanceMatrix)*(cogNormal/(vHouseSize.xyz*vHouseSize.xyz));
    vHouseColor.w=10.;
  }
`;
