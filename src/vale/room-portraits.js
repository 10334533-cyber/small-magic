// Local painted keepsakes. The atlas is generated once without a canvas,
// external files or a dependency on the renderer. Each panel is 320 by 200
// with a painted bleed of 8 pixels at either end and 6 above and below.
import * as T from 'three';
import { portraitPixels, W, H } from './room-portrait-pixels.js';
import { takePaint } from './paint-cache.js';

export const PORTRAIT_PAINT = /* glsl */ `
uniform sampler2D tPortraits;
vec3 paintPortrait(vec2 uv, float index){
  vec2 tile=vec2(mod(index,3.0),floor(index/3.0));
  vec2 face=clamp(vec2(uv.x,1.0-uv.y),0.0,1.0);
  vec2 px=tile*vec2(336.0,212.0)+vec2(8.5,6.5)+face*vec2(319.0,199.0);
  return texture2D(tPortraits,px/vec2(1008.0,424.0)).rgb;
}
`;

export function createPortraits(rgba = takePaint('portraits', W * H * 4) ?? portraitPixels()) {
  const texture = new T.DataTexture(rgba, W, H);
  texture.name = 'Vale • painted landscapes';
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
