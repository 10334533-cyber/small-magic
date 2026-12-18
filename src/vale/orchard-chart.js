import { DataTexture, RGFormat, LinearFilter, LinearMipmapLinearFilter } from 'three';
import { takePaint } from './paint-cache.js';
import { chartPixels, CHART_WIDTH as width, CHART_HEIGHT as height } from './orchard-chart-pixels.js';

export function bindOrchardChart(material) {
  const pixels = takePaint('chart', width * height * 2) ?? chartPixels();
  const texture = new DataTexture(pixels, width, height, RGFormat);
  texture.name = 'Orchard • the nine lights';
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  material.uniforms.tOrchardChart = { value: texture };
  material.addEventListener('dispose', function release() {
    material.removeEventListener('dispose', release);
    texture.dispose();
  });
}

// Chart basis from the telescope's azimuth 0.949 + 0.24 and inclination
// 1.042 radians from vertical. It remains fixed when the viewer turns.
export const ORCHARD_CHART = /* glsl */ `
  uniform sampler2D tOrchardChart;
  vec3 orchardChart(vec3 dir) {
    vec3 light = vec3(0.);
    if (cameraPosition.z < -120. && cameraPosition.x > -8. && cameraPosition.x < 245.) {
      float facing = dot(dir, vec3(.80124634,.50449444,.32169809));
      if (facing > .87 && dir.y > .217) {
        vec2 side = vec2(dot(dir,vec3(-.37258806,0.,.92799684)),
                         dot(dir,vec3(-.46816925,.86341494,-.18796860)));
        vec2 uv = .5 + vec2(1.,2.57142857)*side/facing;
        if (max(abs(uv.x-.5),abs(uv.y-.5)) < .5) {
          float road = smoothstep(-8.,56.,cameraPosition.x) * (1.-smoothstep(158.,228.,cameraPosition.x))
                     * smoothstep(159.,211.,-cameraPosition.z) * (1.-smoothstep(250.,287.,-cameraPosition.z));
          float appear = max(road*.58,uOrchard);
          vec2 mask = texture2D(tOrchardChart,uv).rg;
          float t = fract(uNow*.051+.19)*1.62-.31;
          float sweep = 1.-smoothstep(.01,.166,abs(uv.x-t));
          float wind = sin(uv.x*13. - uv.y*3. - uNow*.46);
          float rose = clamp(.518+(uv.y-.485)*(14.8-22.*uv.x)+.13*wind,0.,1.);
          vec3 dye = mix(vec3(.08,.205,.151),vec3(.20,.06,.114),rose);
          vec3 mist = dye * (mask.g * (1.+(rose-.5)*.58*wind));
          float hint = 1.42-.79*min(1.,1.6*mask.r);
          vec3 stars = vec3(1.198,.917,.60) * (mask.r * (1.+hint*sweep));
          light = (stars + mist) * appear;
        }
      }
    }
    return light;
  }
`;
