// Diffuse daylight on interior surfaces, independent of direct sun, shadow
// maps, portable lights and the far-away sky. Keep the envelope in the same
// frame as the doors, sills and the alternating left/right stair wall.
import { InstancedBufferAttribute } from 'three';

export function roomFrames(geometry, n) {
  const frames = new InstancedBufferAttribute(new Int16Array(4 * n), 4);
  geometry.setAttribute('aInterior', frames);
  return frames;
}

export function frameRoom({ room }, frames, i) {
  if (!room || room.halfW !== 4 || room.halfD !== 5 || !room.stairSide) return;
  // Centimetres are sufficient for broad gradients across a room. The last
  // component packs window orientation and yaw so all instances share a draw.
  const layout = !room.tall ? 1 : room.stairSide > 0 ? 2 : 3;
  const yaw = (room.yaw + 2 * Math.PI) % (2 * Math.PI);
  frames.setXYZW(i, Math.round(room.x * 100), Math.round(room.y * 100), Math.round(room.z * 100),
    8192 * layout + Math.round(yaw * 1024));
}

export const ROOM_VERTEX = /* glsl */ `
  vRoom = vec4(0.);
  if (aInterior.w > 0.) {
    float layoutId=floor(aInterior.w/8192.);
    float h=(aInterior.w-layoutId*8192.)/1024.;
    vec3 r=vHousePos-aInterior.xyz*.01;
    vec2 pivot=vec2(cos(h),sin(h));
    vRoom=vec4(dot(r.xz,pivot*vec2(1.,-1.)),r.y,dot(r.zx,pivot),layoutId);
  }
`;

// Low's wide map offset suits a hillside. It can move a sample all the
// way through the skirting of an enclosed room. A level floor needs
// much less offset. Keep sampling the real shadow map after a breach.
export const FLOOR_SHADOW = /* glsl */ `
  #include <shadowmap_vertex>
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if (vRoom.w>.5 && vRoom.y<3.67 && normal.y>.98 && (aMat==1.25 || aMat==7.25)) {
      float coarse=1.-smoothstep(1024.,2048.,directionalLightShadows[0].shadowMapSize.x);
      vDirectionalShadowCoord[0].z-=coarse*.75*directionalLightShadows[0].shadowBias;
    }
  #endif
`;

export const ROOM_PAINT = /* glsl */ `
  if (vRoom.w>.5) {
    bool tall=vRoom.w>1.5;
    bool upstairs=tall && vRoom.y>3.53;
    vec2 wall=vec2(4.,5.)-abs(vRoom.xz);
    float depth=min(wall.x,wall.y);
    float height=vRoom.y-(upstairs?3.6:0.);
    float ceiling=upstairs?3.10:3.34;
    float inside=smoothstep(-.038,.215,depth)*smoothstep(-.13,.005,height)
      *(1.-smoothstep(ceiling+.03,ceiling+.28,height));

    // Bounce from the open yard. Each end has a central opening flanked
    // by windows. Only the side opposite the stairs has a low window.
    float across=abs(vRoom.x);
    float front=min(abs(across-2.56),across*.76);
    float side=abs(vRoom.z);
    bool shuttered=tall && (vRoom.w<2.5?vRoom.x>0.:vRoom.x<0.);
    float d2=front*front*.84+wall.y*wall.y*.207;
    if (!shuttered) d2=min(d2,side*side*.83+wall.x*wall.x*.207);
    float window=1./(1.+d2*2.31+.7*(height-1.38)*(height-1.38));
    float floorEdge=(1.-smoothstep(.16,.88,depth))*(1.-smoothstep(.06,.73,height));
    // Both ground-floor doors are open to the yard. Let that light spill
    // through to the first rows of stone, with no skirting shadow across
    // an open threshold. Only the ambient term changes after direct light.
    float doorway=upstairs?0.:(1.-smoothstep(.87,1.64,across))*(1.-smoothstep(.26,2.72,wall.y));
    floorEdge*=1.-doorway;
    float eave=1.-smoothstep(.03,.81,ceiling-height);
    float corner=(1.-smoothstep(.16,1.04,wall.x))*(1.-smoothstep(.16,1.04,wall.y));

    // Blocked skylight falls away between the beams and along the
    // skirting. Soft amber reflected off the boards lifts the shadow side.
    float openSky=1.-.39*floorEdge-.16*eave-.28*corner;
    vec3 bounced=vec3(.61,.55,.47)+window*vec3(.92,1.18,1.58);
    bounced+=doorway*max(hN.y,0.)*vec3(.42,.51,.69);
    vec3 reflected=vec3(.112,.068,.033)*(.72-.52*hN.y);
    vec3 roomLight=(hAmbient*bounced+reflected)*openSky;
    hAmbient=mix(hAmbient,roomLight,inside);
    // The outside plinth has its own cooler bottom edge, independent of
    // building orientation and with no dark seams on clipped wall slabs.
    float foot=(1.-smoothstep(.0,.58,vRoom.y))*(1.-smoothstep(0.,.40,-depth));
    hAmbient*=1.-.32*foot*(1.-inside);
  }
`;
