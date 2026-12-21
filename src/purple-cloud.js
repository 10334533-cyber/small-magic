import * as T from 'three';

// A local density field inside the explosion. Sample a seamless 3D texture
// along the viewing ray. The torus rises, rolls back on itself and sheds a
// column of cooler dust. Its lower lip is lit by the flare beneath it.
export function cloud(scene, camera, level = null) {
  const n = 48,
    bytes = new Uint8Array(n * n * n);
  let seed = 4741;
  for (let i = 0; i < bytes.length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    bytes[i] = seed >>> 24;
  }
  const tex = new T.Data3DTexture(bytes, n, n, n);
  tex.format = T.RedFormat;
  tex.wrapR = tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  const uniforms = { volume: { value: tex }, life: { value: 0 }, opacity: { value: 0 }, glow: { value: 0 } };
  if (level) uniforms.steps = { value: 22 };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.FrontSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 localP, localEye;
      void main(){
        localP=position;
        localEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      precision highp sampler3D;
      uniform sampler3D volume;
      uniform float life,opacity,glow;${level ? ' uniform int steps;' : ''}
      varying vec3 localP,localEye;
      float smoke(vec3 p){
        float a=texture(volume,p*.096).r;
        float b=texture(volume,p.yzx*.232+a*.046).r;
        float c=texture(volume,p.zxy*.57+b*.031).r;
        return a*.52+b*.31+c*.17;
      }
      void main(){
        vec3 ray=normalize(localP-localEye);
        float b=dot(ray,localEye);
        float rad=b*b-dot(localEye,localEye)+1.;
        if(rad<=0.)discard;
        float h=sqrt(rad);
        float stepLen=2.*h/${level ? 'float(steps)' : '22.'};
        float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 p=localEye+ray*(-b-h+stepLen*noise);
        float T=1.;vec3 result=vec3(0.);
        for(int j=0;j<${level ? 'steps' : '22'};j++){
          float r=length(p.xz);
          float ringR=.39+.21*life;
          vec2 q=vec2(r-ringR,(p.y-.19)*1.36);
          float torus=length(q)-.215;
          float stem=r-.104-.32*pow(max(.0,p.y+.36),2.)+max(0.,abs(p.y+.2)-.49);
          float wall=length(vec2(r-.74,(p.y+.39)*1.9))-.088;
          float d=min(min(torus,stem),wall);
          if(d<.25){
            vec3 curl=p;
            curl.y-=.76*life;
            curl.xz*=1.4-.6*life+.22*sin(p.y*11.-life*5.);
            float f=smoke(curl);
            d+=(.53-f)*.76;
            float rho=(1.-smoothstep(-.13,.08,d))*(1.-smoothstep(.80,.984,length(p)));
            float hot=exp(-2.8*length(p-vec3(0.,-.17,0.)))*glow;
            vec3 ash=mix(vec3(.027,.01,.066),vec3(.44,.29,.53),clamp(.46+1.1*p.y+.55*(f-.5),0.,1.));
            vec3 rim=vec3(1.46,.24,2.4)*exp(-14.*abs(d))*(.11+glow*.44);
            vec3 light=ash+rim+hot*vec3(2.6,.42,3.6);
            float a=1.-exp(-rho*stepLen*8.);
            result+=T*a*light;
            T*=1.-a;
            if(T<.02)break;
          }
          p+=ray*stepLen;
        }
        gl_FragColor=vec4(result/max(.001,1.-T),opacity*(1.-T));
      }`,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(1, 36, 22), material);
  mesh.renderOrder = 32;
  mesh.visible = false;
  scene.add(mesh);
  return {
    hide() {
      mesh.visible = false;
    },
    draw(at, age, scale) {
      const s = T.MathUtils.smoothstep;
      const age01 = s(age, 0.28, 3.7),
        size = scale * (9 + 75 * s(age, 0.28, 2.24));
      mesh.position.copy(at);
      mesh.position.y += size * (0.27 + 0.16 * age01);
      mesh.scale.set(size, size * 0.88, size);
      const near = s(camera.position.distanceTo(mesh.position) / size, 1.12, 1.8);
      uniforms.life.value = age01;
      if (level) uniforms.steps.value = 16 + 2 * level();
      uniforms.glow.value = 1 - s(age, 0.4, 2.87);
      uniforms.opacity.value = near * 0.94 * s(age, 0.28, 0.89) * (1 - s(age, 2.36, 4.34));
      mesh.visible = uniforms.opacity.value > 0.001;
    },
  };
}
