import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';
import { brushPixels, BRUSH_SIZE } from './surface-pixels.js';
import { takePaint } from './paint-cache.js';

export function surfaceBrush() {
  const data = takePaint('brush', BRUSH_SIZE * BRUSH_SIZE * 4) ?? brushPixels();
  const tex = new DataTexture(data, BRUSH_SIZE, BRUSH_SIZE);
  tex.name='Bellwater · timber and limewash';
  tex.wrapS=tex.wrapT=RepeatWrapping;
  tex.magFilter=LinearFilter;
  tex.minFilter=LinearMipmapLinearFilter;
  tex.generateMipmaps=tex.needsUpdate=true;
  return tex;
}

// The mill and district share a shader. Load one copy across both owners.
let paint, users=0;
export function bindBrush(material,shader) {
  paint ??= surfaceBrush();
  users++;
  material.addEventListener('dispose',function release(){
    material.removeEventListener('dispose',release);
    if(!--users) {
      paint.dispose();
      paint=null;
    }
  });
  const compile=material.onBeforeCompile;
  material.onBeforeCompile=(program,renderer)=>{
    compile(program,renderer);
    program.uniforms.tValeBrush={value:paint};
    shader?.(program);
  };
  return material;
}
