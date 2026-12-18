// Storm longitude advances with the cloud shelf. veil-pixels assigns one
// branching channel to each of nineteen sectors, separated by clear air.
// Phase and period vary with sector. The sky and the sea use the same clock.
export const veilLight = /* glsl */ `
  float veilCharge(float az, float t) {
    float along=19.*fract(az+.000918*t);
    float k=floor(along);
    float hz=.171+.085*fract(k*(.7163+.15839*k));
    float phase=fract(k*(.18992+.4982048*k)+.17904+t*hz);
    float edge=1.-smoothstep(.446,.5,abs(fract(along)-.5));
    float surge=smoothstep(0.,.023,phase)*(1.-smoothstep(.03,.141,phase));
    float tail=smoothstep(.072,.096,phase)*(1.-smoothstep(.096,.197,phase));
    return edge*(surge+.246*tail);
  }
`;
