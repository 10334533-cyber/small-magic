// The physical piece remains 'leaded' for breakage and replay. These
// patterns cover solid panes only, never the passable window beside them.
export function upperGlass(style, trade, variant, front) {
  if (style === 'academy' || trade === 'books') return 'rosePane';
  if (style === 'port' || trade === 'rope') return 'windPane';
  if (front || variant % 3 === 0) return 'bottlePane';
  return 'quarryPane';
}

export const PANE_PAINT = /* glsl */ `
  // All dimensions are in metres. Fade the fine lead first, then the
  // broader crosspieces. Preserve the light from the actual room and sky.
  vec3 quarries(vec3 base, vec2 uv, vec2 size, float glass, float aa) {
    bool scholar=glass==16.125, mariner=glass==16.25;
    bool bull=glass==16.375;
    bool seal=scholar||mariner;
    float a=max(.0021,.566*aa);
    // Hand-cut edges and a small amount of roughness in the painted enamel.
    vec3 ripple=vec3(0.);
    if (uValeFine) {
      ripple=trowel(uv*vec2(.69,.352)+.35,aa*.68).rgb;
      uv+=vec2(.0097,.0126)*ripple.xy;
    }
    vec2 q=abs(uv);
    vec2 edge=size*.5-q;
    float reveal=min(edge.x,edge.y);
    vec2 field=size*.5-.11;
    float rim=abs(reveal-.104)-.008;
    float joint=min(q.x,q.y)-.012;
    float frame=1.-smoothstep(.088,.121,reveal);
    vec3 border=scholar?vec3(.135,.14,.496):mariner?vec3(.098,.432,.442):vec3(.548,.142,.051);
    vec3 gold=vec3(1.079,.519,.128)*(.773+.616*base.g+ripple.x*.35);
    vec3 accent=mariner?vec3(.076,.384,.565):scholar?vec3(.56,.143,.247):vec3(.558,.121,.056);
    vec3 tint=mix(base,border*(.36+base.g),frame*.82);
    // Small golden corner quarries set in a differently coloured border.
    float corner=abs(edge.x-edge.y);
    float corners=max(max(edge.x,edge.y)-.102,corner-.088);
    float bead=min(abs(edge.x-.094)+abs(q.y-field.y*.62),
      abs(edge.y-.091)+abs(q.x-field.x*.61))-.083;
    float setting=min(corners,bead);
    vec3 jewel=mix(accent,gold,(bead>0.?1.:smoothstep(.0,.052,-bead)*.74));
    tint=mix(tint,jewel,1.-smoothstep(-a,a,setting));
    float fine=abs(setting)-.009;
    // A saddle bar meets each side of a diagonal quarry or a rectangular
    // bottle glass. Align the corners of the pattern to the oak mullion.
    vec2 tile=uv/field*vec2(2.,2.5);
    if (!bull) tile=vec2(tile.x+tile.y,tile.x-tile.y);
    vec2 cell=fract(tile+.5)-.5;
    float grid=min(abs(cell.x),abs(cell.y))*(bull?.30:.215)-.007;
    float scatter=houseRand(floor(tile)+vec2(13.,6.));
    vec3 pane=tint*(.914+.172*scatter);
    if (bull) {
      float d=length(abs(cell)-.5);
      float roundel=1.-smoothstep(.009,.093,abs(d-.327+.056*scatter));
      float refraction=.46-(cell.x-cell.y)*.613;
      pane+=vec3(.112,.061,.033)*refraction*(roundel+.43*(1.-smoothstep(.02,.133,d)));
      pane*=1.-.137*(1.-smoothstep(.05,.163,abs(d-.412)));
    }
    float insert=joint;
    if (seal) {
      float r=length(uv);
      float hi=max(q.x,q.y),lo=min(q.x,q.y);
      float oval=scholar?hi+lo*.414214:r;
      float circle=oval-.297;
      float inner=oval-.246;
      float cardinal=hi*(scholar?.286:.183)+lo-(scholar?.069:.044);
      float diagonal=.173*(hi+lo)+(hi-lo)*.7071-.044;
      float rose=min(cardinal,diagonal);
      float cut=mariner?min(q.x,q.y):min(abs(q.x-q.y)*.7071,min(q.x,q.y));
      float glimmer=mariner?step(0.,uv.x*uv.y):step(0.,(q.x-q.y)*uv.x*uv.y);
      vec3 azure=scholar?vec3(.188,.103,.537):vec3(.063,.217,.346);
      vec3 lightGem=mix(gold,vec3(1.764,1.016,.473),glimmer*(mariner?.66:.38));
      vec3 signal=mix(azure*(.964+.241*glimmer),lightGem,1.-smoothstep(-a,a,rose));
      signal=mix(signal,mariner?vec3(.12,.672,.622):vec3(2.26,1.423,.712),1.-smoothstep(.031,.043,r));
      float band=smoothstep(-a,a,inner);
      signal=mix(signal,mix(gold,base,.2),band);
      float medallion=1.-smoothstep(-a,a,circle);
      pane=mix(pane,signal*(.86+base.g*.31),medallion);
      float joinery=min(abs(circle)-.012,abs(inner)-.009);
      float hub=min(abs(r-.038)-.006,max(.038-r,min(abs(rose)-.006,cut-.004)));
      insert=min(joinery,mix(joint,max(hub,inner),medallion));
      grid=max(grid,-circle+.005);
    }
    float core=smoothstep(-a,a,reveal-.105);
    tint=mix(tint,pane,core);
    fine=min(fine,max(grid,.107-reveal));
    float bars=min(max(rim,-bead),min(insert,reveal-.019));
    float fade=1.-smoothstep(.011,.034,aa);
    float lead=max(fade*(1.-smoothstep(-a,a,fine)),1.-smoothstep(-a,a,bars));
    float glassLight=.438+.591*smoothstep(.007,.189,reveal)+.163*ripple.x+.224*ripple.y;
    float shine=smoothstep(.451,.496,uv.y-.52*uv.x+.132*ripple.g);
    vec3 gleam=vec3(.112,.146,.192)*shine*max(0.,1.-q.y)*scatter;
    vec3 came=(vec3(.016,.012,.026)+tint*.078)*(.89+.211*ripple.b);
    return mix(tint*glassLight+gleam,came,lead);
  }
`;
