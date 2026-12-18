// The two halves of a landing runner share a pattern across the joist,
// but each half and its fringe disappear with its own walkable floor.
function tassels(a, floor, x, y, z, sign, width, dye) {
  a.trim(floor, x, y + .012, z + sign*.026, width-.027, .011, .068, dye, 'fringe', {
    yaw: sign < 0 ? Math.PI : 0, pitch: .133, detail: 2,
  });
}

export function marketCarpet(a) {
  const { trim, base, rug, style, trade, tall, variant, paint } = a;
  const flower = !tall || ['bread','fruit','herbs','dye','wax'].includes(trade);
  const mat = style === 'port' || trade === 'books' ? 'windrose' : flower ? 'blossom' : 'kilim';
  const dye = style === 'academy' ? '#51418a' : style === 'port'
    ? ['#3f6580', '#923e31', '#307377'][variant % 3] : paint.awning;
  trim(base, 0, .014, rug.z, rug.width, .026, rug.depth, dye, mat);
  for (const k of [-1,1]) tassels(a, base, 0, 0, rug.z+k*rug.depth/2, k, rug.width, dye);
}

const yarn = {
  baker: '#913734', tallow: '#457468', tailor: '#35617d', weaver: '#813452', dyer: '#2f646c',
  canary: '#805234', ferryman: '#295776', books: '#6d3b68', spicer: '#a34c38', candle: '#535580',
  grocer: '#526947', eastgate: '#683b45', inn: '#98492f', leather: '#8b4932',
  fellows: '#63325a', scholars: '#41417e', rectory: '#3c596c',
  rigger: '#36577b', importer: '#397575', spice: '#a34e34', ropewalk: '#325569',
  fishmonger: '#983e37', shipwright: '#387773',
};

export function landingCarpet(a) {
  const { style, trade, trim, rafters, variant } = a;
  const dye = yarn[a.id.split('/')[1]] ?? a.paint.awning;
  const college = style === 'academy' || trade === 'books';
  const maritime = style === 'port' || trade === 'rope';
  const floral = ['wax','herbs','bread','ale','fruit'].includes(trade);
  const mat = college ? 'astralRunner' : maritime ? 'marinerRunner' : floral ? 'roseRunner' : 'runner';
  const width = college ? 2.74 : maritime ? 2.29 : 2.52 - (variant%3)*.13;
  const length = college ? 2.22 : maritime ? 2.06 : 2.15 - (variant%2)*.185;
  for (const k of [-1,1]) {
    const floor = rafters[k < 0 ? 0 : 1];
    trim(floor, 0, a.upper+.014, k*length/2, width, .026, length, dye, mat,
      { yaw: k < 0 ? Math.PI : 0 });
    tassels(a, floor, 0, a.upper, length*k, k, width, dye);
  }
}

// Room-local weaving in metres. The rug has a constant-width hem and
// braided guard even where the two ends have different aspect ratios.
export const RUG_PAINT = /* glsl */ `
  vec3 boundEdge(vec3 dye, vec2 uv, vec2 size, bool top, float aa) {
    vec3 flax=vec3(.86,.678,.408);
    vec2 p=uv/size+.5;
    float t=top?p.y:1.;
    float strand=uv.x*32.+.122*t*sin(uv.x*12.24)+.033*sin(t*6.+uv.x*8.3);
    float offset=houseRand(vec2(floor(strand+.5),.729));
    float tie=abs(fract(strand+.5)-.5);
    float tip=max(tie-.398+.185*t*t,t-.817-.163*offset+.236*tie);
    float seen=1.-smoothstep(.004,.026,aa);
    float twist=.864+.185*cos(18.85*strand-.988*t)+.097*offset;
    float thread=1.-smoothstep(-.038,.084,tip);
    vec3 reverse=mix(dye*.79,vec3(.136,.074,.039),.35+.54*t);
    vec3 colour=mix(reverse,flax*twist,thread);
    float knot=1.-smoothstep(.024,.081,abs(t-.22));
    return mix(flax*.46,mix(colour,mix(dye,flax,.43),knot),seen)*(top?1.:.64);
  }

  vec3 cutPile(vec3 dye, float m, vec2 uv, vec2 size, float aa) {
    float ink=max(.00096,aa*.52);
    vec3 flax=vec3(.824,.597,.311);
    bool runner=m<28.;
    bool garden=m==27.6875||m==28.375;
    bool sea=m==27.75||m==28.25;
    bool star=m==27.8125;
    vec2 q=abs(uv);
    if (runner) {
      q.y=uv.y+size.y*.5;
      size.y*=2.;
    }
    vec2 dist=.5*size-q;
    float edge=min(dist.x,dist.y);
    // Each mitre meets a whole knot even when the panels are unequal.
    float along=max(dist.x,dist.y)-.13;
    float span=(dist.x<dist.y?size.y:size.x)*.5-.13;
    float seam=abs(fract(along*(floor(span*6.8+.5)/span)+.5)-.5);
    float scallop=abs(edge-.13)+.126*seam;
    float braid=min(abs(scallop-.052)-.009,scallop-.014);
    float rim=min(abs(edge-.048)-.008,abs(edge-.216)-.009);
    float pin=min(abs(edge-.027),abs(edge-.233))-.004;
    float border=smoothstep(.051,.065,edge)*(1.-smoothstep(.193,.211,edge));

    float w=size.x;
    vec2 p=q/w;
    vec2 tip=vec2(p.x,abs(q.y-(size.y*.5-.193*w))/w);
    float tail=tip.x+tip.y;
    float sprig=min(abs(tail-.072)-.007,tail-.022);
    if (runner) p.y*=.916;
    float hi=max(p.x,p.y), lo=min(p.x,p.y), r=length(p);
    float diam=hi+lo;
    float ring=abs(diam-.297)-.007;
    float field=diam;
    float motif=1., petal=1.;
    if(garden) {
      // Four inward-facing tulips and a small wreath of almond leaves.
      float leaf=length(vec2(.584*(hi-.147),lo-.051))-.052;
      float bud=abs(hi-.205)+lo*.72;
      motif=min(abs(leaf)-.008,min(bud-.039,r-.043));
      petal=min(abs(bud-.073)-.007,abs(hi-.126)+abs(lo-.125)-.034);
      ring=min(ring,abs(r-.236)-.005);
    } else if (sea||star) {
      // A mariner's rose and a longer star inside the college octagon.
      float ray=hi*(star?.37:.231)+lo-(star?.085:.055);
      float diagonal=(star?.29:.204)*diam+hi-lo-(star?.096:.059);
      float compass=min(ray,diagonal);
      float arc=star?hi+.414*lo:r;
      motif=min(abs(arc-.247)-.007,max(compass,r-.271));
      motif=min(motif,abs(arc-.224)-.005);
      petal=min(abs(r-.055)-.009,max(r-.205,abs(compass+.03)-.018));
      field=arc*1.19;
      ring=abs(arc-.27)-.004;
    } else {
      // The stepped crosses are formed from the same knots as the hem.
      float crossbar=max(hi-.147,lo-.042);
      float v=abs(hi-.178)+lo;
      motif=min(abs(diam-.126)-.015,min(crossbar,v-.036));
      petal=min(abs(v-.069)-.009,abs(hi-.124)+abs(lo-.112)-.031);
      ring=min(ring,abs(hi+.754*lo-.234)-.008);
    }
    float corner=abs(p.x-.287)+abs(dist.y/w-.201)-.035;
    float g=max(min(min(motif,ring),min(corner,runner?sprig:1.)),.25/w-edge/w);
    vec3 wool=dye*vec3(.52,.666,.8);
    vec3 secondary=sea ? vec3(.138,.42,.41) : star ? vec3(.241,.144,.38) : vec3(.522,.144,.057);
    float body=1.-smoothstep(.234,.278,field);
    vec3 ground=mix(dye*1.11,wool,max(body,border));
    float f=1.-smoothstep(.014,.066,aa);
    float a=ink/w;
    ground=mix(ground,flax,(1.-smoothstep(-a,a,g))*f);
    ground=mix(ground,mix(secondary,dye,.19),(1.-smoothstep(-a,a,petal))*f);
    ground=mix(ground,flax,(1.-smoothstep(-ink,ink,min(braid,rim)))*f);
    ground=mix(ground,vec3(.756,.317,.076),(1.-smoothstep(-ink,ink,pin))*f);
    ground*=.832+.327*houseWash(q*vec2(3.1,18.4));
    ground*=.612+.388*smoothstep(.0,.027,edge);
    if (uValeFine) {
      float weave=1.-smoothstep(.003,.015,aa);
      float nap=sin(q.y*348.+.567*sin(q.x*41.));
      ground*=1.+weave*(.111*nap+.059*sin(q.x*292.));
    }
    return ground;
  }
`;
