// Lens and light scattering, in the existing scene resolve. xy is projected
// centre, z is the apparent radius in screen heights and w drives the lens.
// The second uniform carries time, impulse, inversion and the outgoing wave.
export const refraction = `
  vec2 pq = (vUv-uPurple.xy)*asp0;
  float pdist = max(.0001,length(pq));
  vec2 pn = pq/pdist;
  float pr = pdist/max(.001,uPurple.z);
  float pSplit = 0.;
  if(uPurple.w>.001){
    float pit = uPurpleBeat.x;
    float pl = exp(-abs(pr-1.37)*1.6);
    float wr = sin(pr*7.+pit*9.)*.5+.5;
    float wave = exp(-abs(pdist-uPurpleBeat.w)*24.);
    float roll = (.009*pl+.0025*wr*pl+.007*wave)*uPurple.w;
    at += (pn+vec2(-pn.y,pn.x)*.4)/asp0*roll;
    pSplit = (.003*pl+.002*wave+.001*uPurpleBeat.y*smoothstep(.2,.82,pdist))*uPurple.w;
  }
`;
export const spectrum = `
  if(pSplit>.00012){
    vec2 delta=pn/asp0*pSplit;
    c.r=textureLod(tDrawn,at+delta,cLod).r;
    c.b=textureLod(tDrawn,at-delta,cLod).b;
  }
`;
export const radiance = `
  if(uPurple.w>.001){
    float ptime=uPurpleBeat.x, pk=uPurpleBeat.y;
    float pa=atan(pq.y,pq.x);
    float spoke=pa*21.00845+sin(ptime*1.6)*.44;
    float beam=hash(vec2(floor(spoke),2.));
    float pencil=pow(max(0.,1.-2.*abs(fract(spoke)-.5)),9.);
    float edge=smoothstep(.18,.93,pdist);
    float shadow=smoothstep(.13,.68,pdist);
    float flow=fract(beam*13.+ptime*(.34+beam*.78)+pdist*.82);
    float wisps=pencil*pow(flow,5.)*smoothstep(.62,.95,beam);
    float falloff=exp(-pdist*4.);
    float shell=exp(-abs(pr-1.3)*3.);
    float lens=exp(-abs(pdist-uPurpleBeat.w)*75.);
    float crossRay=exp(-abs(pq.y+pq.x*.043)*410.)*exp(-abs(pq.x)*4.);
    vec3 amethyst=vec3(.46,.085,.98);
    c*=1.-min(.65,uPurple.w*(.19*shadow+.21*edge+.19*pk*shadow));
    c+=uPurple.w*(amethyst*(.08*shell+.18*falloff+.14*lens*pk)
       +vec3(.9,.52,1.3)*crossRay*(.07+pk*.91)
       +vec3(.53,.35,.97)*wisps*(.8+pk)*smoothstep(.09,.38,pdist));
    // Negative exposure at compression. Keep the residual star razor thin.
    if(uPurpleBeat.z>.001){
      float pinch=uPurpleBeat.z;
      vec3 night=vec3(.006,.002,.023)+amethyst*.18*dot(c,vec3(.21,.72,.07));
      float star=exp(-pdist*76.)+crossRay*.83;
      c=mix(c,night+vec3(1.25,.94,1.6)*star,pinch);
    }
  }
`;
