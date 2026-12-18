// A tiny repeatable tile replaces per-pixel 3D noise and lets mipmaps keep the
// distant sea stable. The two noise channels travel together, the sharp ridges
// in blue and alpha break up the foam and glints.
import * as T from 'three';
import { AIR, GROUND, shadowed } from '../air.js';
import { REFLECT } from './water-reflections.js';
import { WATER_CUTS, WATER_FRONT } from './water-spells.js';
import { veilLight } from './veil-light.js';

export function waveTexture() {
  const N = 128,
    data = new Uint8Array(N * N * 4);
  let seed = 478632;
  for (let c = 0; c < 4; c++) {
    const period = [22, 24, 46, 63][c],
      lattice = new Float32Array(period * period);
    for (let i = 0; i < lattice.length; i++) lattice[i] = (seed = (seed * 16807) % 2147483647) / 2147483647;
    const blend = (t) => t * t * (3 - 2 * t);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const u = (i * period) / N,
          v = (j * period) / N,
          x = u | 0,
          y = v | 0;
        const a = blend(u - x),
          b = blend(v - y),
          x1 = (x + 1) % period,
          y1 = (y + 1) % period;
        const top = lattice[y * period + x] * (1 - a) + lattice[y * period + x1] * a;
        const base = lattice[y1 * period + x] * (1 - a) + lattice[y1 * period + x1] * a;
        data[(j * N + i) * 4 + c] = 255 * (top * (1 - b) + base * b);
      }
  }
  const t = new T.DataTexture(data, N, N, T.RGBAFormat);
  t.minFilter = T.LinearMipMapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const varyingData = /* glsl */ `
  varying vec3 vSurface;
  varying vec4 vRiver;
  varying vec2 vFetch;
  varying vec2 vGrade;
`;

const vertexPars =
  varyingData +
  WATER_FRONT +
  /* glsl */ `
  attribute vec4 aWater;
`;
const vertex = /* glsl */ `
  vec3 transformed = position;
  vRiver=aWater;
  vec2 mapWaterUv=mapUv(position.xz);
  float edge=1.0-smoothstep(.492,.5,max(abs(mapWaterUv.x-.5),abs(mapWaterUv.y-.5)));
  // Break up the repeating wave tile across open sea with a broad cross swell.
  vFetch=position.xz+aWater.z*edge*vec2(
    1.12*sin(dot(position.xz,vec2(.102,.166))+.26*uNow),
    .84*cos(dot(position.xz,vec2(-.126,.088))-.31*uNow));
  float wave=sin(dot(position.xz,vec2(.22,.15))+1.12*uNow)*.55
              + sin(dot(position.xz,vec2(-.11,.21))+.81*uNow)*.45;
  float crust=smoothstep(.2,.5,texture2D(tState,mapWaterUv).g);
  vGrade=vec2(position.y,waterFront(position.xz));
  transformed.y+=wave*mix(.014,.067,aWater.z)*edge*(1.0-crust)+vGrade.y;
  vSurface=transformed;
`;

const fragmentPars =
  varyingData +
  WATER_CUTS +
  REFLECT +
  /* glsl */ `
  uniform sampler2D tWave;
  #ifdef VALE_CLOUDS
    uniform sampler2D uCloudField;
  #endif
  #ifdef VALE_STORM
    uniform vec4 uVeil, uVeilWeather;
    uniform int uVeilTier;
    uniform sampler2D tVeilSky;
    ${veilLight}
    // Reflect the same distant cloud shelf as the weather pass. Only deep
    // water facing the front picks up its colour. Keep the shore and inland
    // reaches clear even if a late circle closes across the harbour.
    vec3 stormReflection(vec3 water,vec3 view,float range,float sea,float depth,vec2 ripple){
      float width=min(78.,9.+.24*uVeil.z);
      if(uVeilTier<2 || uVeil.z<=.1 || sea<.65 || depth<=.21 || range<max(1.2,uVeilWeather.x-width)) return water;
      vec2 rel=vSurface.xz-uVeil.xy;
      float r=length(rel), inside=uVeil.z-r;
      float band=smoothstep(-32.,-3.,inside)*(1.-smoothstep(1.,width,inside));
      band*=smoothstep(1.2,6.,range)*smoothstep(-.09,.48,-dot(rel,view.xz)/max(.1,r));
      band*=smoothstep(.65,.99,sea)*smoothstep(.21,1.24,depth);
      if(band<.002) return water;
      float inv=1./max(.001,length(view.xz));
      vec2 dir=-view.xz*inv;
      float along=dot(dir,rel);
      float path=sqrt(max(0.,uVeilWeather.y-dot(rel,rel)+along*along))-along;
      vec2 shelf=rel+dir*path;
      float az=atan(shelf.y,shelf.x+.00001)*.159154943;
      float high=(vSurface.y+1.8+max(0.,path*view.y)*inv)*uVeilWeather.z;
      band*=1.-smoothstep(.52,.85,high);
      // Keep the clock and longitude of the actual forks. Only the
      // painted surface shifts their blurred reflection from wave to wave.
      vec2 uv=vec2(az+.000918*uVeil.w+.005*ripple.x,clamp(high+.06+.18*ripple.x,.04,.9));
      vec3 cloud=textureLod(tVeilSky,uv,3.).rgb;
      vec3 dusk=mix(vec3(.055,.062,.211),vec3(.245,.229,.541),smoothstep(.04,.58,cloud.g));
      vec3 tint=mix(water,dusk,band*(.30+.33*cloud.r));
      float fork=veilCharge(az,uVeil.w)*smoothstep(.009,.195,cloud.b);
      return tint+band*(.27*ripple.y+fork*(.59+1.53*ripple.y))*vec3(.482,.544,.91);
    }
  #endif
  uniform sampler2D tBoil;
  uniform vec3 uWaterDeep;
  uniform vec3 uWaterBlue;
  uniform vec3 uWaterLight;
  uniform vec3 uWaterSky;
  uniform vec4 uWake;
  uniform vec4 uMill;
  uniform vec4 uLip[VALE_CASCADES];
  uniform vec2 uDrop[VALE_CASCADES];
  // A surface cell moves downstream, then dissolves into the next so the
  // texture does not stretch at a bend or pop when its coordinates wrap.
  vec4 streamNoise(vec2 p, vec2 drift) {
    vec2 st=vec2(.073,.135);
    float a=fract(uNow*.27), b=fract(a+.5);
    vec4 f=texture2D(tWave, (p-drift*a/.27)*st);
    vec4 g=texture2D(tWave, (p-drift*b/.27)*st+vec2(.31,.67));
    return mix(f,g,abs(a*2.-1.));
  }
  float frostSplits(vec2 p) {
    // Crack paths change cell direction at uneven intervals.
    p += (texture2D(tWave,p*.028).rg-.5)*.36;
    float c=0.;
    for(int k=0;k<3;k++){
      float e=float(k);
      float f=p.x*(.41+.08*e), id=floor(f);
      float stripe=abs(fract(f)-(.21+.58*aHash(vec2(id,e*25.))))*2.;
      c=max(c,(1.-smoothstep(0.,.025,stripe))*smoothstep(.35,.58,aNoise(vec2(id,e+p.y*.52))));
      p=mat2(.5,.866,-.866,.5)*p;
    }
    return c;
  }
`;

// Incoming terrain is already drawn; alpha leaves the bed, rocks and wet feet
// visible in clear water. Writing depth keeps the later glow passes in place.
const fragment = /* glsl */ `{
  vec2 xz=vSurface.xz;
  vec2 wUv=mapUv(xz);
  // Blend for just over one terrain texel. A longer overlap projects the
  // clamped bed too far along steep shores and leaves a thin gap in the foam.
  float border=(max(abs(wUv.x-.5),abs(wUv.y-.5))-.5)*uMap.w;
  float inSheet=1.-smoothstep(0.,.65,border);
  vec2 bed=texture2D(tHeight,wUv).rg;
  if(inSheet>0. && dryFault(xz,bed,vGrade.x)) discard;
  // The travelling front lifts the ground too. Keep the water column
  // relative to its bed so the crest never floods dry terrain.
  float depth=mix(vRiver.w+8.,vSurface.y-vGrade.y-bed.r,inSheet);
  float boiled=texture2D(tBoil,wUv).r*inSheet;
  depth=liquidDepth(depth,boiled);
  if (depth < -.04) discard;
  float sea=vRiver.z;
  float rapid=max(0.,vRiver.w);
  if(rapid>.001) {
    // The interpolated riverbed gets steep here. Trim the sheet to the lip
    // so it cannot poke through a pixel of rock beside the falling curtain.
    for(int i=0;i<VALE_CASCADES;i++){
      vec2 rel=xz-uLip[i].xy;
      float along=dot(rel,uLip[i].zw),side=abs(dot(rel,vec2(uLip[i].w,-uLip[i].z)));
      float edge=max(0.,max(-along-.65,along-uDrop[i].y-.4));
      if(edge<3.2 && side>uDrop[i].x+edge*.46 && side<uDrop[i].x+5.)discard;
    }
  }
  float wSun=clamp(outgoingLight.g,0.,1.);
  vec3 offset=cameraPosition-vSurface;
  float vdist=max(.02,length(offset));
  vec3 view=offset/vdist;
  float clearView=1.-smoothstep(60.,170.,vdist);
  vec4 a=streamNoise(vFetch,vRiver.xy);
  vec4 f=a;
  #ifndef VALE_SIMPLE
    vec2 twist=mat2(.84,.54,-.54,.84)*vFetch;
    f=texture2D(tWave,twist*vec2(.038,.078)+vec2(.009,-.018)*uNow);
  #endif
  float curl=sin(dot(xz,vec2(-1.6,2.4)) + uNow*.95+f.b*5.)*(1.-smoothstep(20.,65.,vdist));
  // West light rakes the river. Long, slightly broken strokes run across
  // the wind. The current bends the tips without distorting the shoreline.
  vec2 wind=vec2(.798,-.603);
  vec2 strokes=vec2(dot(vFetch,vec2(.603,.798)),dot(vFetch,wind));
  strokes+=vec2(.20,.094)*(a.rg-.5)+vec2(.13,.067)*(f.rg-.5);
  vec4 brush=texture2D(tWave,strokes*vec2(.064,.192)+vec2(.003,.019)*uNow,-.13);
  vec2 slope=(a.rg-.5)*.063+(f.rg-.5)*.044+vec2(.009,.013)*curl;
  slope+=wind*(.203*(brush.r-.5)+.099*(brush.b-.5));
  slope*=1.-.67*smoothstep(38.,160.,vdist);
  float flash=min(.58,.25*max(0.,vGrade.y));
  if(uShock.w>.001) {
    vec2 centre=xz-uShock.xy;
    float r=length(centre),u=r-uShock.z;
    float impact=(1.-smoothstep(0.,3.,abs(u)))*min(1.,uShock.w);
    slope += centre/max(r,.1)*impact*sin(u*4.)*.37;
    flash+=impact*.63;
  }
  float wake=0.;
  if(max(uWake.w,uWake.z)>.001) {
    vec2 wakeOffset=xz-uWake.xy;
    float r2=dot(wakeOffset,wakeOffset);
    if(r2<1.65*1.65) {
      float r=sqrt(r2);
      if(uWake.w>.001) wake=(.5+.5*cos(r*19.-uNow*10.))*uWake.w*(1.-smoothstep(.2,1.65,r));
      if(uWake.z>.001 && r2<.44*.44) {
        // A few small interrupted glints at the coat, never a travelling
        // ring on still water. Reuse the same ripple strokes as the sky.
        float dist=abs(r-.263-.085*(a.g-.5)-.06*(brush.r-.5));
        float arc=smoothstep(.34,.66,.56*brush.g+.44*a.b);
        wake+=.59*uWake.z*arc*(1.-smoothstep(.012,.094,dist))
              *smoothstep(.025,.13,depth)*(1.-smoothstep(.09,.7,boiled));
      }
      slope+=wakeOffset/max(r,.15)*wake*.18;
    }
  }
  if(uMill.w>0. && abs(xz.x-uMill.x)<3. && abs(xz.y-uMill.y)<6.) {
    vec2 local=xz-uMill.xy;
    float r=length((local-vec2(0.,.49))*vec2(1.,.62));
    float churn=1.-smoothstep(.87,uMill.w,r);
    float trough=1.-smoothstep(1.12,2.11,abs(local.x)+a.r*.21);
    float tail=(1.-smoothstep(2.1,5.74,local.y))*smoothstep(.87,1.95,local.y);
    rapid=max(rapid,max(churn,tail*trough));
  }
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 R=reflect(-view,N);
  float grazing=pow(clamp(1.-dot(view,N),0.,1.),3.);
  float deep=smoothstep(.052,.95+1.54*sea,depth);
  vec3 base=mix(uWaterLight,mix(uWaterDeep,uWaterBlue,sea),deep);
  base*=.86+f.g*.14+brush.r*.13+(1.-deep)*a.g*.17;
  vec3 sky=mix(uHaze*.57,uWaterSky,clamp(1.6*R.y,0.,1.));
  #ifdef VALE_CLOUDS
    // Sample the same periodic field and wind as the sky in one texture tap.
    vec3 skyR=reflect(-view,normalize(vec3(slope.x*.33,1.,slope.y*.33)));
    vec2 uvCloud=skyR.xz/(max(0.,skyR.y)+.24)*1.69+vec2(uNow*.006,0.);
    float mCloud=texture2D(uCloudField,uvCloud*.0625+.42).r;
    float clouds=smoothstep(.6,.76,mCloud)*smoothstep(0.,.14,skyR.y);
    clouds*=1.-smoothstep(.84,.98,dot(skyR,uSun));
    sky=mix(sky,vec3(.84,.87,.98),clouds*.34);
  #endif
  #ifndef VALE_SIMPLE
    // A soft horizon on the view-facing banks. Two terrain taps keep this
    // local approximation independent of resolution and avoid a reflection pass.
    vec2 reflected=xz+slope*.47;
    float bank=texture2D(tHeight,mapUv(reflected+R.xz*4.)).r-(vSurface.y+R.y*4.);
    float hill=texture2D(tHeight,mapUv(reflected+R.xz*11.)).r-(vSurface.y+R.y*11.);
    float land=smoothstep(-.28,.55,max(bank,hill*.57))*inSheet;
    sky=mix(sky,vec3(.09,.23,.18)+f.b*.085,land*.68);
  #endif
  vec3 water=mix(lit(base,wSun*.70,.87),sky*(.65+.35*wSun),.115+.49*grazing);
  #ifdef VALE_REFLECT
    if(vdist<120. && inSheet>0.){
      vec2 bend=.199*(brush.ab-.5)+.106*(brush.gr-.5);
      vec4 reflectedBank=mirroredBanks(vSurface,view,slope+.036*(brush.ab-.5),bend);
      // Leave a quiet foundation of reflected colour. The ripples open
      // narrow windows onto blue water instead of erasing the whole facade.
      float pigment=smoothstep(.18,.48,max(reflectedBank.r,reflectedBank.g));
      float stroke=.53*brush.g+.34*brush.a+.13*a.b;
      float wash=.17+.78*smoothstep(.399,.594,stroke);
      float amount=wash*min(.9,.35+grazing)*(.76+.24*pigment);
      amount*=inSheet*reflectedBank.a*(1.-smoothstep(70.,120.,vdist));
      water=mix(water,reflectedBank.rgb*vec3(.99,.94,.85)+vec3(.01,.017,.042),amount);
    }
  #endif
  float sunAlign=max(dot(R,uSun),0.);
  float gleam=pow(sunAlign,10.);
  // Only the tips of broad ripples catch the sky. The same soft ridges
  // read as a few ivory strokes where the sun grazes them.
  float crest=.54*brush.g+.32*brush.b+.14*a.r;
  float glimmer=smoothstep(.588,.758,crest);
  float sparkle=smoothstep(.656,.797,.68*brush.a+.32*brush.r)*smoothstep(.42,.74,f.r);
  vec3 shine=mix(vec3(.59,.82,1.),uSunCol,smoothstep(.2,.78,sunAlign));
  water+=shine*wSun*(gleam*.12+(.089*glimmer+sparkle*(.41+gleam*3.1))*clearView);
  #ifdef VALE_STORM
    vec2 ripple=vec2(brush.g-.5,.39*glimmer+sparkle);
  #endif
  if(sea>.01 && vdist>22.){
    // Offshore the finer wave tile averages away. A long, low swell
    // carries a second scale of painted crests through to the skyline.
    vec2 openUV=vec2(dot(vFetch,vec2(.17,.985)),dot(vFetch,vec2(.985,-.17)));
    openUV.y+=1.14*sin(openUV.x*.097+uNow*.18);
    vec4 swell=texture2D(tWave,openUV*vec2(.0051,.0114)+uNow*vec2(.0021,.0045),-.5);
    float farSea=sea*smoothstep(22.,114.,vdist);
    float wave=.47*swell.r+.36*swell.b+.17*swell.g;
    vec3 bay=mix(vec3(.019,.285,.443),vec3(.087,.452,.91),smoothstep(55.,249.,vdist));
    bay+=vec3(.028,.186,.336)*(wave-.5);
    water=mix(water,bay,farSea*.81);
    float skim=smoothstep(.49,.78,.76*swell.g+.24*swell.r);
    float tip=smoothstep(.629,.797,.72*swell.a+.28*swell.g)*(.10+.90*smoothstep(.34,.78,swell.r));
    water+=shine*farSea*(.18*skim+tip*(1.27+gleam*2.8));
    #ifdef VALE_STORM
      ripple=mix(ripple,vec2(wave-.5,.52*skim+tip),farSea);
    #endif
  }
  #ifdef VALE_STORM
    water=stormReflection(water,view,vdist,sea,depth,ripple);
  #endif
  // The leading wash thins to clear water on wet sand. Its brightest
  // strokes gather just offshore, following the live bed even after digs.
  float lap=depth-(.025+.015*sea+.054*(a.g-.5));
  float waterline=1.-smoothstep(.005,.056+.028*sea,abs(lap));
  float fleck=smoothstep(.35,.67,.54*a.b+.30*f.r+.16*brush.b);
  float line=1.-smoothstep(.009,.036,abs(depth-(.105+sea*.1+.079*f.g)*(.81+.21*curl)));
  float white=waterline*(.11+.59*fleck)+line*smoothstep(.39,.71,a.b)*.67;
  if(rapid>.008){
    // Distinct, hard-edged islands of froth in the backwash. Reuse the
    // current and its finer texture so they peel off at the flow velocity.
    float shear=.39*a.r+.39*a.a+.22*f.b;
    float islands=smoothstep(.51,.59,shear+.17*rapid);
    float bubble=1.-smoothstep(.018,.054,abs(shear+.15*rapid-.42));
    white+=rapid*(.27+.79*islands+.34*bubble);
  }
  white+=wake*.54+flash;
  white=clamp(white,0.,1.);
  vec3 foam=lit(vec3(.91,1.,1.02),.80*wSun,.92);
  // Bubbles below the plunge pool catch light even under the cliff.
  foam+=vec3(.21,.27,.31)*rapid+vec3(.42,.45,.48)*rapid*(1.-wSun);
  water=mix(water,foam,white);
  // A shallow ford still has a long optical path at a grazing angle.
  // Looking down from the bank leaves the bed and stepping stones visible.
  float alpha=mix(.28,1.,smoothstep(.01,.174+.61*max(0.,view.y),depth));
  alpha=clamp(alpha+grazing*.43+white*.56+sparkle*.29,.14,1.);
  // Fade only the liquid film, before the opaque ice and lamp passes.
  alpha*=mix(.08,1.,smoothstep(-.018,.036+.008*sea,depth));
  float frozen=stateAt(xz).g*inSheet;
  float ice=smoothstep(.28,.52,frozen);
  if (ice>.001){
    float drift=aNoise(xz*.68+71.);
    float crack=frostSplits(xz);
    vec3 icy=mix(vec3(.18,.49,.8),vec3(.67,.90,.98),drift);
    #ifndef VALE_SIMPLE
      vec2 under=xz-view.xz/max(.23,view.y)*.16;
      icy+=vec3(.27,.47,.51)*frostSplits(under+31.);
      // Trapped air seen just below the cracks. Fade before the tiny
      // highlights become subpixel on the far bank.
      if (vdist<19.) {
        vec2 bubble=under*9.;
        float speck=step(.9,aHash(floor(bubble)))*(1.-smoothstep(.1,.36,length(fract(bubble)-.5)));
        icy+=vec3(.31,.42,.5)*speck*(1.-smoothstep(9.,19.,vdist))*smoothstep(.32,.75,drift);
      }
    #endif
    icy=mix(icy,vec3(.95,.98,1.),max(crack,1.-smoothstep(.44,.83,frozen)));
    icy=lit(icy,.75*wSun,.95);
    icy+=pow(max(dot(reflect(-view,vec3(0.,1.,0.)),uSun),0.),55.)*uSunCol*wSun;
    water=mix(water,icy,ice);
    alpha=mix(alpha,1.,ice);
  }
  if (vdist < 230.) {
    vec3 glow=lamps(vSurface)*mix(base,vec3(1.),.55)+sealLight(xz)*.93+cutSeam(vSurface);
    water+=glow;
    alpha=clamp(alpha+length(glow)*.45,.0,1.);
  }
  vec3 surfaceColor=air(water,vSurface);
  surfaceColor+=vec3(.155,.222,.28)*sea*smoothstep(181.,800.,vdist);
  // Fade beyond the last ridge in every direction. Otherwise a high
  // view over Saltwind can see the square boundary tilt as it pans.
  alpha*=1.-smoothstep(3072.,3960.,vdist);
  gl_FragColor=vec4(surfaceColor,alpha);
}`;

export function waterMaterial(ctx, wave, properties) {
  const U = {
    ...ctx.air.uniforms,
    tWave: { value: wave },
    tBoil: { value: ctx.world.boilTex },
    uWaterDeep: { value: new T.Color('#165379') },
    uWaterBlue: { value: new T.Color('#16838e') },
    uWaterLight: { value: new T.Color('#48a4bd') },
    uWaterSky: { value: new T.Color('#4997dc') },
    ...properties,
  };
  // Avoid a full shadow-map sample per water pixel in the inexpensive tier.
  const m =
    ctx.quality === 'low'
      ? new T.ShaderMaterial({
          uniforms: U,
          defines: { VALE_SIMPLE: 1 },
          vertexShader:
            AIR +
            GROUND +
            vertexPars +
            'void main(){' +
            vertex +
            'gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);}',
          fragmentShader: AIR + GROUND + fragmentPars + 'void main(){vec3 outgoingLight=vec3(.9);' + fragment + '}',
        })
      : shadowed(
          {
            share(s) {
              Object.assign(s.uniforms, U);
            },
          },
          {
            key: 'vale-water-v1',
            vertexPars,
            vertex,
            fragmentPars,
            fragment,
          },
        );
  m.defines = { ...m.defines, VALE_CASCADES: properties.uLip.value.length };
  const weather = ctx.veil?.uniforms;
  if (weather && ctx.quality !== 'low') {
    const { uVeil, uVeilWeather, uVeilTier, tVeilSky } = weather;
    Object.assign(U, { uVeil, uVeilWeather, uVeilTier, tVeilSky });
    m.defines.VALE_STORM = 1;
  }
  if (properties.tBanks) m.defines.VALE_REFLECT = 1;
  if (properties.tBanks && U.uCloudField?.value) m.defines.VALE_CLOUDS = 1;
  m.name = 'Bellwater currents';
  m.transparent = true;
  m.depthWrite = true;
  m.side = T.DoubleSide;
  m.forceSinglePass = true;
  return m;
}
