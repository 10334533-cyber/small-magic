import { SITES } from './layout.js';

// All daytime surfaces share one sun direction and color palette. The same
// direction drives the shadow map, painted crowns, glass and water glints.
export const skylight = {
  // Meadow from 2.18.2. Retained for control captures outside the valley.
  meadow: { direction:[-.5,.56,-.66], sun:['#fff0d2',1.22], sky:['#7c92ff',.72], haze:'#8fbdf6', gold:'#e9e2d2', density:.0044 },
  original: { direction:[-.5,.56,-.66], sun:['#fff0d2',1.22], sky:['#7c92ff',.72], haze:'#8fbdf6', gold:'#e9e2d2', density:.0032 },
  // West light rakes the shop fronts and catches the underside of the orchard.
  vale: { direction:[-.73,.72,.52], sun:['#ffe7bd',1.49], sky:['#a8b5f2',.59], haze:'#8daddc', gold:'#f9cbab', density:.0027 },
};

export function daylight(vale, search) {
  if(!vale) return skylight.meadow;
  const key = new URLSearchParams(search).get('light');
  return Object.hasOwn(skylight, key) ? skylight[key] : skylight.vale;
}


// Air along the river is clearest near the eye. As the ground recedes,
// more light is scattered across the valleys than above the treetops.
// The far mountain planes use their own, shorter optical paths.
export const VALLEY_MIST = /* glsl */ `
  float nearAir = smoothstep(21., 172., d);
  float above = smoothstep(9., 57., .32 * cameraPosition.y + .68 * world.y);
  float layer = .44 + nearAir * (.875 - .23 * above);
  float f = (1. - exp(-d * uAirK * layer)) * .956;
  float front = clamp(dot(v / max(d, .001), uSun), 0., 1.);
  vec3 sky = uHaze * mix(vec3(.86,1.047,1.09),vec3(.97,.999,1.124),above);
  vec3 haze = mix(sky, uHazeSun, front*front*(.19+.54*front));
`;

// The observatory sits above the valley haze. Ease in the colours of its
// painted evening over the approach, without changing shadow direction,
// time, spell light or the actors' visibility. No extra texture or pass.
export function createOrchardSky(air, sky) {
  const { x, z } = SITES.star;
  const evening = sky.uOrchard = {value: 0};
  const channels = [
    [sky.uZenith, '#445ead'], [sky.uHorizon, '#f1a1c8', 1.1],
    [sky.uCloud, '#ffdbc8', 1.36], [sky.uCloudMid, '#ffabb6'],
    [sky.uCloudShade, '#bb8aca'], [air.uHaze, '#a69be2'],
    [air.uHazeSun, '#ffc390'], [air.uSunCol, '#ffdbab', 1.08],
    [air.uSkyCol, '#a29ef5', .67],
  ].map(([uniform, color, intensity = 1])=>{
    const out = uniform.value;
    return {out, morning: out.clone(), evening: out.clone().set(color).multiplyScalar(intensity)};
  });
  let last = 0;
  return (eye) => {
    // End the gradient before the lower court and the edge of Hushwood.
    const d2 = (eye.x-x)**2 + (eye.z-z)**2;
    const t = d2 >= 94**2 ? 0 : Math.min(1,(94-Math.sqrt(d2))/(94-30));
    if (t === last) return;
    const blend = t*t*(3-2*t);
    evening.value = blend;
    for (const channel of channels) channel.out.lerpColors(channel.morning,channel.evening,blend);
    last = t;
  };
}
