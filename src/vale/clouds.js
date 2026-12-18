import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGFormat, RepeatWrapping } from 'three';
import { cloudPixels, CLOUD_WIDTH, CLOUD_HEIGHT } from './cloud-pixels.js';
import { takePaint } from './paint-cache.js';

export function cumulus() {
  const data = takePaint('clouds', CLOUD_WIDTH * CLOUD_HEIGHT * 2) ?? cloudPixels();
  const texture = new DataTexture(data, CLOUD_WIDTH, CLOUD_HEIGHT, RGFormat);
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.wrapS=RepeatWrapping;
  texture.needsUpdate=true;
  return texture;
}
export const LOW_CLOUDS = /* glsl */ `
  if (d.y > 0.0 && d.y < 0.57 && toSun < 0.976) {
    // Explicit level keeps the longitude wrap from picking the coarsest
    // mip level at the southern seam. The strip is empty at the cap.
    float x = atan(d.x,-d.z) * .15915494 + .5 + .00044*uNow;
    vec2 puff = textureLod(tCumulus,vec2(x,d.y*1.69765),0.).rg;
    float light = puff.y/max(.008,puff.x);
    float show = puff.x * (1. - smoothstep(.81,.976,toSun))
      * smoothstep(.028,.169,d.y) * (1. - smoothstep(.08,.55,uGiant.z));
    if (uBlowK > 0.) show *= 1. - uBlowK * (1. - smoothstep(uBlow.w-.16,uBlow.w,acos(clamp(dot(d,uBlow.xyz),-1.,1.))));
    show *= 1. - uEclipse.x*smoothstep(.7,.95,toSun);
    vec3 cotton = mix(uCloudShade*.92,uCloudMid,smoothstep(.08,.58,light));
    cotton = mix(cotton,uCloud,smoothstep(.52,.93,light));
    col = mix(col,cotton,show*.91);
  }
`;
