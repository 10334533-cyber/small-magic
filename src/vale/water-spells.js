import { crestShader } from '../air.js';

// Water, foam and spray share the native terrain's dry faults. Use the
// local river grade here, independent of waves and airborne spray height.
export const WATER_BED = /* glsl */ `
  uniform float uRiftCount;
  bool dryFault(vec2 xz, vec2 bed, float level) {
    if (uRiftCount>0. && bed.g < -1. && bed.r < level+.74) return true;
    if (uFold.w>.01) {
      vec2 q=xz-uAxis.xy;
      if (dot(q,uAxis.zw)>5. && dot(q,q)<14400.) return true;
    }
    return false;
  }
  // Meadow's 1.3 m drop drains shallow water first. The last part of
  // the boil also clears deep pools and the sea, including a wave crest.
  float liquidDepth(float depth, float boiled) {
    return depth-1.3*boiled-max(0.,depth-1.16)*smoothstep(.42,.95,boiled);
  }
`;
export const WATER_CUTS = 'uniform vec4 uAxis, uFold;\n' + WATER_BED;

export const WATER_FRONT = crestShader + /* glsl */ `
  float waterFront(vec2 xz) {
    // After the hinge releases, use the exact same crest and trough as
    // the bed. While it is open, the native Fold exposes dry ground.
    float height=0.;
    if (uRiftPhase.z>0. && uFold.w<=0.) {
      vec2 q=xz-uAxis.xy;
      height=riftCrest(dot(q,vec2(-uAxis.w,uAxis.z)),dot(q,uAxis.zw));
    }
    return height;
  }
`;

// The authored pose no longer describes a fitting once native ruins take
// it away. The model also flags a clipped piece before it starts to move.
export function displaced(part) {
  return !!(part?.broken || part?.detached || part?.clipped);
}
